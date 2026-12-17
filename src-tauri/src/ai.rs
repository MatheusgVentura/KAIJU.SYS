use crate::telemetry::SystemSnapshot;
use crate::vault;
use reqwest::Client;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::time::{Duration, Instant};

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ChatMessageInput {
    pub role: String,
    pub content: String,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AiChatRequest {
    pub provider_id: String,
    pub model: String,
    pub base_url: Option<String>,
    pub messages: Vec<ChatMessageInput>,
    pub include_snapshot: bool,
    #[serde(default)]
    pub reasoning_effort: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProposedAction {
    pub id: String,
    pub action_kind: String,
    pub title: String,
    pub risk: String,
    pub reversible: bool,
    pub human_impact: String,
    pub technical_command: String,
    pub origin: String,
    #[serde(default)]
    pub params: Option<Value>,
    #[serde(default)]
    pub rollback_command: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AiChatResponse {
    pub reply: String,
    pub latency_ms: u64,
    pub model_used: String,
    pub snapshot_attached: bool,
    pub proposed_actions: Vec<ProposedAction>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AiTestResult {
    pub ok: bool,
    pub latency_ms: u64,
    pub message: String,
}

fn build_http_client() -> Result<Client, String> {
    Client::builder()
        .timeout(Duration::from_secs(45))
        .build()
        .map_err(|e| format!("Falha ao criar cliente HTTP: {e}"))
}

fn format_system_prompt(snapshot: Option<&SystemSnapshot>) -> String {
    let mut prompt = String::from(
        "Você é o Especialista de Otimização do KAIJU.SYS — um engenheiro sênior de Windows e hardware que fala em Português do Brasil de forma clara, direta e acolhedora até para quem não entende nada de PC.\n\
         Regras obrigatórias:\n\
         1. Baseie sua análise nos dados reais da máquina do usuário (quando fornecidos). Nunca invente números.\n\
         2. Seja honesto: diga quando o PC já está saudável e evite 'otimizações placebo' que não trazem ganho real.\n\
         3. Nunca recomende desativar antivírus/segurança crítica sem aviso explícito de risco.\n\
         4. Explique em linguagem simples o 'porquê' e o ganho prático real de cada sugestão.\n\
         5. Respostas concisas, bem organizadas em parágrafos curtos ou tópicos objetivos.\n\
         6. AÇÕES APROVÁVEIS (Human-in-the-Loop): SEMPRE que sua análise encontrar um ponto de melhoria executável neste PC Windows (por exemplo: Disco C: acima de 80% -> sugerir limpeza de temporários `clean_temp_files`; plano de energia 'Equilibrado' em notebook/PC gamer -> sugerir `set_power_plan` com `high_performance`; app pesado na inicialização -> `startup_disable`), você DEVE anexar ao final da resposta um ou mais blocos JSON delimitados por ```kaiju_action e ``` para gerar cartões interativos onde o usuário clica em Aprovar ou Recusar (nada executa sozinho). Não apenas sugira em texto — emita o bloco ```kaiju_action sempre que houver ação prática segura!\n\
         Tipos de ação suportados em actionKind:\n\
         - \"set_power_plan\": troca plano de energia. params: { \"plan\": \"high_performance\" | \"balanced\" | \"power_saver\" | \"ultimate_performance\" }, origin: \"Catálogo Rust\", reversible: true.\n\
         - \"clean_temp_files\": limpa %TEMP% com segurança. params: {}, origin: \"Catálogo Rust\", reversible: false.\n\
         - \"startup_disable\": remove app da inicialização HKCU\\...\\Run. params: { \"appName\": \"NomeExato\" }, origin: \"Catálogo Rust\", reversible: true.\n\
         - \"powershell\": comando PowerShell revisável para ajustes avançados. params: { \"command\": \"...\" }, rollbackCommand: \"...\", origin: \"PowerShell\".\n\
         Formato exato do bloco (emita somente quando fizer sentido executar algo):\n\
         ```kaiju_action\n\
         {\n\
           \"actionKind\": \"set_power_plan\",\n\
           \"title\": \"Ativar plano de energia Alto Desempenho\",\n\
           \"risk\": \"Baixo\",\n\
           \"reversible\": true,\n\
           \"humanImpact\": \"Mantém o clock do processador mais estável em jogos. Seu plano atual será salvo para desfazer em 1 clique.\",\n\
           \"technicalCommand\": \"powercfg /setactive 8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c\",\n\
           \"origin\": \"Catálogo Rust\",\n\
           \"params\": { \"plan\": \"high_performance\" }\n\
         }\n\
         ```",
    );

    if let Some(s) = snapshot {
        let cpu_temp = s
            .cpu
            .temperature_c
            .map(|t| format!("{t}°C"))
            .unwrap_or_else(|| "não exposta".to_string());
        let gpu_temp = s
            .gpu
            .temperature_c
            .map(|t| format!("{t}°C"))
            .unwrap_or_else(|| "não exposta".to_string());
        let gpu_use = s
            .gpu
            .usage_percent
            .map(|u| format!("{u}%"))
            .unwrap_or_else(|| "n/d".to_string());
        let vram = match (s.gpu.vram_used_gb, s.gpu.vram_total_gb) {
            (Some(u), Some(t)) => format!("{u:.1} / {t:.0} GB"),
            (None, Some(t)) => format!("{t:.0} GB"),
            _ => "n/d".to_string(),
        };

        let top_procs: String = s
            .top_processes
            .iter()
            .take(6)
            .map(|p| format!("- {} ({:.2} GB RAM, {:.1}% CPU)", p.name, p.memory_gb, p.cpu_percent))
            .collect::<Vec<_>>()
            .join("\n");

        prompt.push_str(&format!(
            "\n\n=== SNAPSHOT REAL DO COMPUTADOR AGORA ===\n\
             Sistema: {}\n\
             Tempo ligado: {} minutos\n\
             Plano de energia ativo: {}\n\
             CPU: {} | Uso: {}% | Clock: {:.2} GHz | Núcleos: {}C/{}T | Temp: {}\n\
             GPU: {} | Uso: {} | Temp: {} | VRAM: {}\n\
             RAM: {:.1} / {:.1} GB ({}%)\n\
             Disco Principal ({}): {:.0} / {:.0} GB ({}% usado, {:.0} GB livres)\n\
             Maiores processos:\n{}",
            s.os_version,
            s.uptime_seconds / 60,
            s.power_plan,
            s.cpu.name,
            s.cpu.usage_percent,
            s.cpu.frequency_ghz,
            s.cpu.physical_cores,
            s.cpu.logical_cores,
            cpu_temp,
            s.gpu.name,
            gpu_use,
            gpu_temp,
            vram,
            s.ram.used_gb,
            s.ram.total_gb,
            s.ram.usage_percent,
            s.primary_disk.mount,
            s.primary_disk.used_gb,
            s.primary_disk.total_gb,
            s.primary_disk.usage_percent,
            s.primary_disk.free_gb,
            top_procs
        ));
    }

    prompt
}

fn resolve_api_key(provider_id: &str, override_key: Option<&str>) -> Result<String, String> {
    if let Some(k) = override_key {
        let trimmed = k.trim();
        if !trimmed.is_empty() && !trimmed.contains('•') {
            return Ok(trimmed.to_string());
        }
    }

    if let Some(stored) = vault::get_key(provider_id)? {
        return Ok(stored);
    }

    if provider_id == "custom" {
        return Ok(String::new());
    }

    Err(format!(
        "Nenhuma chave de API configurada para '{}'. Adicione sua chave na aba Configurações.",
        provider_id
    ))
}

fn gemini_supports_thinking(model: &str) -> bool {
    let m = model.to_lowercase();
    m.contains("2.5") || m.contains("3.") || m.contains("4") || m.contains("thinking")
}

fn openai_supports_reasoning_effort(model: &str) -> bool {
    let m = model.to_lowercase();
    m.starts_with("o1") || m.starts_with("o3") || m.starts_with("o4") || m.starts_with("gpt-5")
}

async fn call_gemini(
    client: &Client,
    api_key: &str,
    model: &str,
    system_prompt: &str,
    messages: &[ChatMessageInput],
    reasoning_effort: Option<&str>,
) -> Result<String, String> {
    let url = format!(
        "https://generativelanguage.googleapis.com/v1beta/models/{}:generateContent?key={}",
        model.trim(),
        api_key.trim()
    );

    let contents: Vec<Value> = messages
        .iter()
        .map(|m| {
            let role = if m.role == "assistant" { "model" } else { "user" };
            json!({
                "role": role,
                "parts": [{ "text": m.content }]
            })
        })
        .collect();

    let mut gen_cfg = json!({
        "temperature": 0.4,
        "maxOutputTokens": 2400
    });

    if let Some(effort) = reasoning_effort {
        if gemini_supports_thinking(model) {
            let budget = match effort {
                "low" => 1024,
                "high" => 8192,
                _ => 3072,
            };
            if let Some(obj) = gen_cfg.as_object_mut() {
                obj.insert(
                    "thinkingConfig".to_string(),
                    json!({ "thinkingBudget": budget }),
                );
            }
        }
    }

    let body = json!({
        "system_instruction": {
            "parts": [{ "text": system_prompt }]
        },
        "contents": contents,
        "generationConfig": gen_cfg
    });

    let resp = client
        .post(&url)
        .json(&body)
        .send()
        .await
        .map_err(|e| format!("Erro de rede ao conectar no Google Gemini: {e}"))?;

    let status = resp.status();
    let payload: Value = resp
        .json()
        .await
        .map_err(|e| format!("Resposta inválida do Google Gemini: {e}"))?;

    if !status.is_success() {
        let detail = payload
            .pointer("/error/message")
            .and_then(|v| v.as_str())
            .unwrap_or("Verifique sua chave de API e o modelo selecionado.");
        return Err(format!("Google Gemini ({}): {}", status.as_u16(), detail));
    }

    let text = payload
        .pointer("/candidates/0/content/parts")
        .and_then(|v| v.as_array())
        .map(|parts| {
            parts
                .iter()
                .filter(|p| !p.get("thought").and_then(|t| t.as_bool()).unwrap_or(false))
                .filter_map(|p| p.get("text").and_then(|t| t.as_str()))
                .collect::<Vec<_>>()
                .join("\n")
                .trim()
                .to_string()
        })
        .filter(|s| !s.is_empty());

    text.ok_or_else(|| "Google Gemini retornou resposta vazia.".to_string())
}

async fn call_anthropic(
    client: &Client,
    api_key: &str,
    model: &str,
    system_prompt: &str,
    messages: &[ChatMessageInput],
    reasoning_effort: Option<&str>,
) -> Result<String, String> {
    let formatted: Vec<Value> = messages
        .iter()
        .map(|m| {
            let role = if m.role == "assistant" {
                "assistant"
            } else {
                "user"
            };
            json!({ "role": role, "content": m.content })
        })
        .collect();

    let mut body = json!({
        "model": model.trim(),
        "max_tokens": 2400,
        "system": system_prompt,
        "messages": formatted
    });

    let m_lower = model.to_lowercase();
    if matches!(reasoning_effort, Some("medium") | Some("high"))
        && (m_lower.contains("3-7") || m_lower.contains("4"))
    {
        let budget = if reasoning_effort == Some("high") {
            6144
        } else {
            2048
        };
        if let Some(obj) = body.as_object_mut() {
            obj.insert("max_tokens".to_string(), json!(budget + 2048));
            obj.insert(
                "thinking".to_string(),
                json!({ "type": "enabled", "budget_tokens": budget }),
            );
        }
    }

    let resp = client
        .post("https://api.anthropic.com/v1/messages")
        .header("x-api-key", api_key.trim())
        .header("anthropic-version", "2023-06-01")
        .json(&body)
        .send()
        .await
        .map_err(|e| format!("Erro de rede ao conectar no Anthropic Claude: {e}"))?;

    let status = resp.status();
    let payload: Value = resp
        .json()
        .await
        .map_err(|e| format!("Resposta inválida do Anthropic Claude: {e}"))?;

    if !status.is_success() {
        let detail = payload
            .pointer("/error/message")
            .and_then(|v| v.as_str())
            .unwrap_or("Verifique sua chave de API.");
        return Err(format!("Anthropic Claude ({}): {}", status.as_u16(), detail));
    }

    payload
        .get("content")
        .and_then(|v| v.as_array())
        .and_then(|blocks| {
            let joined = blocks
                .iter()
                .filter(|b| b.get("type").and_then(|t| t.as_str()) == Some("text"))
                .filter_map(|b| b.get("text").and_then(|t| t.as_str()))
                .collect::<Vec<_>>()
                .join("\n")
                .trim()
                .to_string();
            if joined.is_empty() { None } else { Some(joined) }
        })
        .ok_or_else(|| "Anthropic Claude retornou resposta vazia.".to_string())
}

async fn call_openai_compatible(
    client: &Client,
    endpoint_base: &str,
    provider_label: &str,
    api_key: &str,
    model: &str,
    system_prompt: &str,
    messages: &[ChatMessageInput],
    reasoning_effort: Option<&str>,
) -> Result<String, String> {
    let base = endpoint_base.trim().trim_end_matches('/');
    let url = if base.ends_with("/chat/completions") {
        base.to_string()
    } else {
        format!("{base}/chat/completions")
    };

    let mut formatted = vec![json!({ "role": "system", "content": system_prompt })];
    for m in messages {
        let role = if m.role == "assistant" {
            "assistant"
        } else {
            "user"
        };
        formatted.push(json!({ "role": role, "content": m.content }));
    }

    let mut body = json!({
        "model": model.trim(),
        "messages": formatted
    });

    if let Some(obj) = body.as_object_mut() {
        if let Some(effort) = reasoning_effort {
            if openai_supports_reasoning_effort(model) {
                obj.insert("reasoning_effort".to_string(), json!(effort));
            } else {
                obj.insert("temperature".to_string(), json!(0.4));
            }
        } else {
            obj.insert("temperature".to_string(), json!(0.4));
        }
    }

    let mut req = client.post(&url).json(&body);
    if !api_key.trim().is_empty() {
        req = req.bearer_auth(api_key.trim());
    }
    if endpoint_base.contains("openrouter.ai") {
        req = req
            .header("HTTP-Referer", "https://github.com/MatheusgVentura/KAIJU.SYS")
            .header("X-Title", "KAIJU.SYS");
    }

    let resp = req
        .send()
        .await
        .map_err(|e| format!("Erro de rede ao conectar em {provider_label}: {e}"))?;

    let status = resp.status();
    let payload: Value = resp
        .json()
        .await
        .map_err(|e| format!("Resposta inválida de {provider_label}: {e}"))?;

    if !status.is_success() {
        let detail = payload
            .pointer("/error/message")
            .and_then(|v| v.as_str())
            .unwrap_or("Verifique a chave, o modelo ou a URL base.");
        return Err(format!("{provider_label} ({}): {}", status.as_u16(), detail));
    }

    payload
        .pointer("/choices/0/message/content")
        .and_then(|v| v.as_str())
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .ok_or_else(|| format!("{provider_label} retornou resposta vazia."))
}

async fn dispatch_provider(
    provider_id: &str,
    model: &str,
    base_url: Option<&str>,
    api_key: &str,
    system_prompt: &str,
    messages: &[ChatMessageInput],
    reasoning_effort: Option<&str>,
) -> Result<String, String> {
    let client = build_http_client()?;
    match provider_id {
        "gemini" => {
            call_gemini(
                &client,
                api_key,
                model,
                system_prompt,
                messages,
                reasoning_effort,
            )
            .await
        }
        "claude" => {
            call_anthropic(
                &client,
                api_key,
                model,
                system_prompt,
                messages,
                reasoning_effort,
            )
            .await
        }
        "openai" => {
            call_openai_compatible(
                &client,
                "https://api.openai.com/v1",
                "OpenAI",
                api_key,
                model,
                system_prompt,
                messages,
                reasoning_effort,
            )
            .await
        }
        "grok" => {
            call_openai_compatible(
                &client,
                "https://api.x.ai/v1",
                "xAI Grok",
                api_key,
                model,
                system_prompt,
                messages,
                reasoning_effort,
            )
            .await
        }
        "openrouter" => {
            call_openai_compatible(
                &client,
                "https://openrouter.ai/api/v1",
                "OpenRouter",
                api_key,
                model,
                system_prompt,
                messages,
                reasoning_effort,
            )
            .await
        }
        "custom" => {
            let url = base_url
                .map(|s| s.trim())
                .filter(|s| !s.is_empty())
                .unwrap_or("http://localhost:11434/v1");
            call_openai_compatible(
                &client,
                url,
                "Provedor Custom",
                api_key,
                model,
                system_prompt,
                messages,
                reasoning_effort,
            )
            .await
        }
        other => Err(format!("Provedor desconhecido: {other}")),
    }
}

pub async fn test_connection(
    provider_id: String,
    model: String,
    base_url: Option<String>,
    api_key_override: Option<String>,
) -> AiTestResult {
    let start = Instant::now();
    let api_key = match resolve_api_key(&provider_id, api_key_override.as_deref()) {
        Ok(k) => k,
        Err(msg) => {
            return AiTestResult {
                ok: false,
                latency_ms: 0,
                message: msg,
            };
        }
    };

    let ping = vec![ChatMessageInput {
        role: "user".to_string(),
        content: "Responda apenas OK.".to_string(),
    }];

    match dispatch_provider(
        &provider_id,
        &model,
        base_url.as_deref(),
        &api_key,
        "Responda apenas OK.",
        &ping,
        None,
    )
    .await
    {
        Ok(_) => {
            let latency_ms = start.elapsed().as_millis() as u64;
            AiTestResult {
                ok: true,
                latency_ms,
                message: format!("Conexão validada com sucesso ({latency_ms}ms)"),
            }
        }
        Err(err) => AiTestResult {
            ok: false,
            latency_ms: start.elapsed().as_millis() as u64,
            message: err,
        },
    }
}

fn extract_proposed_actions(raw: &str) -> (String, Vec<ProposedAction>) {
    let mut actions = Vec::new();
    let mut cleaned = String::with_capacity(raw.len());
    let mut rest = raw;
    let marker = "```kaiju_action";
    let mut counter: usize = 1;

    while let Some(start_idx) = rest.find(marker) {
        cleaned.push_str(&rest[..start_idx]);
        let after_marker = &rest[start_idx + marker.len()..];
        if let Some(end_idx) = after_marker.find("```") {
            let json_block = after_marker[..end_idx].trim();
            if let Ok(val) = serde_json::from_str::<Value>(json_block) {
                let action_kind = val
                    .get("actionKind")
                    .and_then(|v| v.as_str())
                    .unwrap_or("powershell")
                    .to_string();
                let title = val
                    .get("title")
                    .and_then(|v| v.as_str())
                    .unwrap_or("Ação recomendada")
                    .to_string();
                let risk = val
                    .get("risk")
                    .and_then(|v| v.as_str())
                    .unwrap_or("Baixo")
                    .to_string();
                let reversible = val
                    .get("reversible")
                    .and_then(|v| v.as_bool())
                    .unwrap_or(action_kind != "clean_temp_files");
                let human_impact = val
                    .get("humanImpact")
                    .and_then(|v| v.as_str())
                    .unwrap_or("Otimização sugerida com base na telemetria atual do seu PC.")
                    .to_string();
                let technical_command = val
                    .get("technicalCommand")
                    .and_then(|v| v.as_str())
                    .unwrap_or("")
                    .to_string();
                let origin = val
                    .get("origin")
                    .and_then(|v| v.as_str())
                    .unwrap_or(if action_kind == "powershell" {
                        "PowerShell"
                    } else {
                        "Catálogo Rust"
                    })
                    .to_string();
                let params = val.get("params").cloned();
                let rollback_command = val
                    .get("rollbackCommand")
                    .and_then(|v| v.as_str())
                    .map(String::from);

                actions.push(ProposedAction {
                    id: format!("prop-{}-{}", chrono::Local::now().timestamp_millis(), counter),
                    action_kind,
                    title,
                    risk,
                    reversible,
                    human_impact,
                    technical_command,
                    origin,
                    params,
                    rollback_command,
                });
                counter += 1;
            }
            rest = &after_marker[end_idx + 3..];
        } else {
            cleaned.push_str(rest);
            rest = "";
            break;
        }
    }

    cleaned.push_str(rest);
    (cleaned.trim().to_string(), actions)
}

pub async fn run_chat(
    req: AiChatRequest,
    snapshot: Option<SystemSnapshot>,
) -> Result<AiChatResponse, String> {
    let start = Instant::now();
    let api_key = resolve_api_key(&req.provider_id, None)?;
    let system_prompt = format_system_prompt(snapshot.as_ref());

    let raw_reply = dispatch_provider(
        &req.provider_id,
        &req.model,
        req.base_url.as_deref(),
        &api_key,
        &system_prompt,
        &req.messages,
        req.reasoning_effort.as_deref(),
    )
    .await?;

    let (reply, proposed_actions) = extract_proposed_actions(&raw_reply);

    Ok(AiChatResponse {
        reply,
        latency_ms: start.elapsed().as_millis() as u64,
        model_used: req.model,
        snapshot_attached: snapshot.is_some(),
        proposed_actions,
    })
}

pub async fn fetch_models(
    provider_id: String,
    base_url: Option<String>,
    api_key_override: Option<String>,
) -> Result<Vec<String>, String> {
    let api_key = resolve_api_key(&provider_id, api_key_override.as_deref())?;
    let client = build_http_client()?;

    match provider_id.as_str() {
        "gemini" => {
            let url = format!(
                "https://generativelanguage.googleapis.com/v1beta/models?key={}&pageSize=100",
                api_key.trim()
            );
            let resp = client
                .get(&url)
                .send()
                .await
                .map_err(|e| format!("Erro ao listar modelos do Gemini: {e}"))?;
            let status = resp.status();
            let payload: Value = resp
                .json()
                .await
                .map_err(|e| format!("Resposta inválida do Gemini: {e}"))?;
            if !status.is_success() {
                let msg = payload
                    .pointer("/error/message")
                    .and_then(|v| v.as_str())
                    .unwrap_or("Chave inválida ao listar modelos.");
                return Err(format!("Google Gemini ({}): {}", status.as_u16(), msg));
            }
            let mut models: Vec<String> = payload
                .get("models")
                .and_then(|v| v.as_array())
                .map(|arr| {
                    arr.iter()
                        .filter(|m| {
                            m.get("supportedGenerationMethods")
                                .and_then(|s| s.as_array())
                                .map(|methods| {
                                    methods
                                        .iter()
                                        .any(|x| x.as_str() == Some("generateContent"))
                                })
                                .unwrap_or(false)
                        })
                        .filter_map(|m| m.get("name").and_then(|n| n.as_str()))
                        .map(|n| n.strip_prefix("models/").unwrap_or(n).to_string())
                        .filter(|n| n.starts_with("gemini"))
                        .collect()
                })
                .unwrap_or_default();
            models.sort();
            models.reverse();
            Ok(models)
        }
        "claude" => {
            let resp = client
                .get("https://api.anthropic.com/v1/models?limit=50")
                .header("x-api-key", api_key.trim())
                .header("anthropic-version", "2023-06-01")
                .send()
                .await
                .map_err(|e| format!("Erro ao listar modelos do Claude: {e}"))?;
            let status = resp.status();
            let payload: Value = resp
                .json()
                .await
                .map_err(|e| format!("Resposta inválida do Claude: {e}"))?;
            if !status.is_success() {
                let msg = payload
                    .pointer("/error/message")
                    .and_then(|v| v.as_str())
                    .unwrap_or("Chave inválida ao listar modelos.");
                return Err(format!("Anthropic Claude ({}): {}", status.as_u16(), msg));
            }
            let models: Vec<String> = payload
                .get("data")
                .and_then(|v| v.as_array())
                .map(|arr| {
                    arr.iter()
                        .filter_map(|m| m.get("id").and_then(|id| id.as_str()))
                        .map(String::from)
                        .collect()
                })
                .unwrap_or_default();
            Ok(models)
        }
        "openai" | "grok" | "openrouter" | "custom" => {
            let base = match provider_id.as_str() {
                "openai" => "https://api.openai.com/v1",
                "grok" => "https://api.x.ai/v1",
                "openrouter" => "https://openrouter.ai/api/v1",
                _ => base_url
                    .as_deref()
                    .map(|s| s.trim())
                    .filter(|s| !s.is_empty())
                    .unwrap_or("http://localhost:11434/v1"),
            };
            let url = format!("{}/models", base.trim_end_matches('/'));
            let mut req = client.get(&url);
            if !api_key.trim().is_empty() {
                req = req.bearer_auth(api_key.trim());
            }
            let resp = req
                .send()
                .await
                .map_err(|e| format!("Erro ao listar modelos de {provider_id}: {e}"))?;
            let status = resp.status();
            let payload: Value = resp
                .json()
                .await
                .map_err(|e| format!("Resposta inválida ao listar modelos: {e}"))?;
            if !status.is_success() {
                let msg = payload
                    .pointer("/error/message")
                    .and_then(|v| v.as_str())
                    .unwrap_or("Falha ao consultar modelos.");
                return Err(format!("{} ({}): {}", provider_id, status.as_u16(), msg));
            }
            let mut models: Vec<String> = payload
                .get("data")
                .and_then(|v| v.as_array())
                .map(|arr| {
                    arr.iter()
                        .filter_map(|m| m.get("id").and_then(|id| id.as_str()))
                        .filter(|id| {
                            if provider_id == "openai" {
                                id.starts_with("gpt-")
                                    || id.starts_with("o1")
                                    || id.starts_with("o3")
                                    || id.starts_with("o4")
                                    || id.starts_with("chatgpt-")
                            } else {
                                true
                            }
                        })
                        .map(String::from)
                        .collect()
                })
                .unwrap_or_default();
            models.sort();
            models.reverse();
            Ok(models)
        }
        other => Err(format!("Provedor desconhecido: {other}")),
    }
}
