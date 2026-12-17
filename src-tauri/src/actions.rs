use crate::audit::{now_timestamps, AuditLogRecord, AuditStore};
use chrono::Local;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::fs;
use std::path::Path;
use std::process::Command;

#[cfg(target_os = "windows")]
use std::os::windows::process::CommandExt;

#[cfg(target_os = "windows")]
const CREATE_NO_WINDOW: u32 = 0x08000000;

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ExecuteActionRequest {
    pub action_kind: String,
    pub title: String,
    pub origin: String,
    pub technical_command: String,
    pub params: Option<Value>,
    pub rollback_command: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RejectActionRequest {
    pub action_kind: String,
    pub title: String,
    pub origin: String,
    pub technical_command: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ActionExecutionResult {
    pub ok: bool,
    pub message: String,
    pub entry: AuditLogRecord,
}

fn hidden_command(program: &str) -> Command {
    let mut cmd = Command::new(program);
    #[cfg(target_os = "windows")]
    {
        cmd.creation_flags(CREATE_NO_WINDOW);
    }
    cmd
}

fn run_powershell(script: &str) -> Result<(bool, String), String> {
    let output = hidden_command("powershell")
        .args([
            "-NoProfile",
            "-NonInteractive",
            "-ExecutionPolicy",
            "Bypass",
            "-Command",
            script,
        ])
        .output()
        .map_err(|e| format!("Falha ao iniciar PowerShell: {e}"))?;

    let stdout = String::from_utf8_lossy(&output.stdout).trim().to_string();
    let stderr = String::from_utf8_lossy(&output.stderr).trim().to_string();
    let combined = match (stdout.is_empty(), stderr.is_empty()) {
        (false, false) => format!("{stdout}\nstderr: {stderr}"),
        (false, true) => stdout,
        (true, false) => stderr,
        (true, true) => format!("Concluido (exit code {}).", output.status.code().unwrap_or(0)),
    };

    Ok((output.status.success(), combined))
}

fn get_active_power_scheme() -> Option<(String, String)> {
    let output = hidden_command("powercfg")
        .args(["/getactivescheme"])
        .output()
        .ok()?;
    let text = String::from_utf8_lossy(&output.stdout);
    // Ex: "Power Scheme GUID: 381b4222-f694-41f0-9685-ff5bb260df2e  (Equilibrado)"
    let guid = text
        .split_whitespace()
        .find(|tok| tok.len() == 36 && tok.chars().filter(|&c| c == '-').count() == 4)?
        .to_string();
    let name = text
        .split('(')
        .nth(1)
        .and_then(|s| s.split(')').next())
        .map(|s| s.trim().to_string())
        .unwrap_or_else(|| "Plano anterior".to_string());
    Some((guid, name))
}

fn target_power_guid(plan_key: &str) -> (&'static str, &'static str) {
    match plan_key.trim().to_lowercase().as_str() {
        "high_performance" | "alto_desempenho" | "high" => (
            "8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c",
            "Alto Desempenho",
        ),
        "power_saver" | "economia" => (
            "a1841308-3541-4fab-bc81-f71556f20b4a",
            "Economia de Energia",
        ),
        "ultimate_performance" | "desempenho_maximo" => (
            "e9a42b02-d5df-448d-aa00-03f14749eb61",
            "Desempenho Máximo",
        ),
        _ => ("381b4222-f694-41f0-9685-ff5bb260df2e", "Equilibrado"),
    }
}

fn clean_dir_recursive(dir: &Path, removed_files: &mut u64, freed_bytes: &mut u64) {
    let entries = match fs::read_dir(dir) {
        Ok(it) => it,
        Err(_) => return,
    };
    for entry in entries.flatten() {
        let path = entry.path();
        let meta = match entry.metadata() {
            Ok(m) => m,
            Err(_) => continue,
        };
        if meta.is_dir() {
            clean_dir_recursive(&path, removed_files, freed_bytes);
            let _ = fs::remove_dir(&path);
        } else if meta.is_file() {
            let size = meta.len();
            if fs::remove_file(&path).is_ok() {
                *removed_files += 1;
                *freed_bytes += size;
            }
        }
    }
}

fn format_bytes(bytes: u64) -> String {
    if bytes >= 1024 * 1024 * 1024 {
        format!("{:.2} GB", bytes as f64 / (1024.0 * 1024.0 * 1024.0))
    } else if bytes >= 1024 * 1024 {
        format!("{:.1} MB", bytes as f64 / (1024.0 * 1024.0))
    } else if bytes >= 1024 {
        format!("{:.0} KB", bytes as f64 / 1024.0)
    } else {
        format!("{bytes} B")
    }
}

fn read_hkcu_run_value(app_name: &str) -> Option<String> {
    let escaped = app_name.replace('\'', "''");
    let script = format!(
        "(Get-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run' -Name '{escaped}' -ErrorAction Stop).'{escaped}'"
    );
    let (ok, out) = run_powershell(&script).ok()?;
    if ok && !out.is_empty() {
        Some(out)
    } else {
        None
    }
}

pub fn execute_action(
    store: &AuditStore,
    req: ExecuteActionRequest,
) -> Result<ActionExecutionResult, String> {
    let (id, created_at, time) = now_timestamps();
    let kind = req.action_kind.trim().to_lowercase();

    match kind.as_str() {
        "set_power_plan" => {
            let plan_key = req
                .params
                .as_ref()
                .and_then(|v| v.get("plan"))
                .and_then(|v| v.as_str())
                .unwrap_or("high_performance");

            let previous = get_active_power_scheme();
            let (mut target_guid, target_label) = target_power_guid(plan_key);
            let mut active_guid_owned = target_guid.to_string();

            // Tenta ativar o plano desejado; se for High/Ultimate oculto no notebook Modern Standby,
            // tenta duplicar o esquema padrão antes de ativar.
            let mut out = hidden_command("powercfg")
                .args(["/setactive", &active_guid_owned])
                .output()
                .map_err(|e| format!("Falha ao executar powercfg: {e}"))?;

            if !out.status.success() && plan_key != "balanced" {
                if let Ok(dup) = hidden_command("powercfg")
                    .args(["/duplicatescheme", target_guid])
                    .output()
                {
                    let dup_text = String::from_utf8_lossy(&dup.stdout);
                    if let Some(new_guid) = dup_text
                        .split_whitespace()
                        .find(|t| t.len() == 36 && t.chars().filter(|&c| c == '-').count() == 4)
                    {
                        active_guid_owned = new_guid.to_string();
                        if let Ok(retry) = hidden_command("powercfg")
                            .args(["/setactive", &active_guid_owned])
                            .output()
                        {
                            out = retry;
                        }
                    }
                }
            }

            let ok = out.status.success();
            let stdout_str = String::from_utf8_lossy(&out.stdout).trim().to_string();
            let stderr_str = String::from_utf8_lossy(&out.stderr).trim().to_string();
            let combined = if ok {
                format!(
                    "Plano alterado para {target_label} ({active_guid_owned}). {}",
                    stdout_str
                )
                .trim()
                .to_string()
            } else {
                format!(
                    "O Windows recusou a troca para {target_label} (exit code {}): {stderr_str} {stdout_str}",
                    out.status.code().unwrap_or(-1)
                )
                .trim()
                .to_string()
            };

            let (prev_guid, prev_name) = previous
                .unwrap_or_else(|| ("381b4222-f694-41f0-9685-ff5bb260df2e".to_string(), "Equilibrado".to_string()));
            let reversible = ok && prev_guid != active_guid_owned;
            let rollback_payload = if reversible {
                Some(
                    json!({
                        "kind": "power_plan",
                        "previousGuid": prev_guid,
                        "previousName": prev_name,
                    })
                    .to_string(),
                )
            } else {
                None
            };

            let _ = &mut target_guid;
            let record = AuditLogRecord {
                id,
                time,
                created_at,
                title: req.title,
                summary: if ok {
                    format!("Antes: {prev_name} → Depois: {target_label}")
                } else {
                    "Não foi possível aplicar este plano neste hardware".to_string()
                },
                origin: "Catálogo Rust".to_string(),
                status: if ok { "Aplicada" } else { "Erro" }.to_string(),
                reversible,
                action_kind: "set_power_plan".to_string(),
                command: format!("powercfg /setactive {active_guid_owned}"),
                stdout: combined.clone(),
                rollback_note: if reversible {
                    format!("Snapshot salvo em SQLite. Ao clicar em Desfazer, o Windows volta para '{prev_name}'.")
                } else {
                    "Nenhuma alteração reversível pendente.".to_string()
                },
                rollback_payload,
            };

            store.insert_entry(&record)?;
            Ok(ActionExecutionResult {
                ok,
                message: if ok {
                    format!("Plano de energia alterado para {target_label}.")
                } else {
                    combined
                },
                entry: record,
            })
        }

        "clean_temp_files" => {
            let temp_dir = std::env::temp_dir();
            let mut removed_files: u64 = 0;
            let mut freed_bytes: u64 = 0;
            clean_dir_recursive(&temp_dir, &mut removed_files, &mut freed_bytes);

            let freed_label = format_bytes(freed_bytes);
            let record = AuditLogRecord {
                id,
                time,
                created_at,
                title: req.title,
                summary: format!("{freed_label} liberados ({removed_files} arquivos temporários)"),
                origin: "Catálogo Rust".to_string(),
                status: "Aplicada".to_string(),
                reversible: false,
                action_kind: "clean_temp_files".to_string(),
                command: format!(
                    "kaiju::actions::clean_temp_files --dir \"{}\"",
                    temp_dir.to_string_lossy()
                ),
                stdout: format!(
                    "Removidos {removed_files} arquivos temporários ({freed_label} liberados). Arquivos em uso foram preservados com segurança."
                ),
                rollback_note:
                    "Arquivos temporários de cache não requerem restauração; nenhum documento pessoal foi alterado."
                        .to_string(),
                rollback_payload: None,
            };

            store.insert_entry(&record)?;
            Ok(ActionExecutionResult {
                ok: true,
                message: format!(
                    "Limpeza concluída: {freed_label} liberados ({removed_files} arquivos removidos)."
                ),
                entry: record,
            })
        }

        "startup_disable" => {
            let app_name = req
                .params
                .as_ref()
                .and_then(|v| v.get("appName"))
                .and_then(|v| v.as_str())
                .map(|s| s.trim().to_string())
                .filter(|s| !s.is_empty())
                .ok_or_else(|| "Nome do aplicativo de inicialização não informado.".to_string())?;

            let previous_value = read_hkcu_run_value(&app_name);
            let Some(prev_val) = previous_value else {
                let record = AuditLogRecord {
                    id,
                    time,
                    created_at,
                    title: req.title,
                    summary: format!("'{app_name}' não foi encontrado na inicialização do usuário"),
                    origin: "Catálogo Rust".to_string(),
                    status: "Erro".to_string(),
                    reversible: false,
                    action_kind: "startup_disable".to_string(),
                    command: format!(
                        "reg delete \"HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run\" /v \"{app_name}\" /f"
                    ),
                    stdout: format!(
                        "Entrada '{app_name}' não existe em HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run."
                    ),
                    rollback_note: "Nenhuma alteração foi realizada no registro.".to_string(),
                    rollback_payload: None,
                };
                store.insert_entry(&record)?;
                return Ok(ActionExecutionResult {
                    ok: false,
                    message: record.summary.clone(),
                    entry: record,
                });
            };

            let out = hidden_command("reg")
                .args([
                    "delete",
                    r"HKCU\Software\Microsoft\Windows\CurrentVersion\Run",
                    "/v",
                    &app_name,
                    "/f",
                ])
                .output()
                .map_err(|e| format!("Falha ao executar reg delete: {e}"))?;

            let ok = out.status.success();
            let stdout_str = String::from_utf8_lossy(&out.stdout).trim().to_string();
            let stderr_str = String::from_utf8_lossy(&out.stderr).trim().to_string();

            let rollback_payload = if ok {
                Some(
                    json!({
                        "kind": "startup_restore",
                        "name": app_name,
                        "value": prev_val,
                    })
                    .to_string(),
                )
            } else {
                None
            };

            let record = AuditLogRecord {
                id,
                time,
                created_at,
                title: req.title,
                summary: if ok {
                    format!("'{app_name}' removido da inicialização automática")
                } else {
                    format!("Falha ao desabilitar '{app_name}'")
                },
                origin: "Catálogo Rust".to_string(),
                status: if ok { "Aplicada" } else { "Erro" }.to_string(),
                reversible: ok,
                action_kind: "startup_disable".to_string(),
                command: format!(
                    "reg delete \"HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run\" /v \"{app_name}\" /f"
                ),
                stdout: if ok {
                    format!("Entrada removida com backup salvo ({stdout_str}).")
                } else {
                    format!("{stderr_str} {stdout_str}").trim().to_string()
                },
                rollback_note: if ok {
                    format!("Backup do valor original salvo em SQLite. Ao clicar em Desfazer, '{app_name}' volta a iniciar com o Windows.")
                } else {
                    "Nenhuma alteração aplicada.".to_string()
                },
                rollback_payload,
            };

            store.insert_entry(&record)?;
            Ok(ActionExecutionResult {
                ok,
                message: record.summary.clone(),
                entry: record,
            })
        }

        "powershell" => {
            let script = req
                .params
                .as_ref()
                .and_then(|v| v.get("command"))
                .and_then(|v| v.as_str())
                .map(|s| s.trim().to_string())
                .filter(|s| !s.is_empty())
                .unwrap_or_else(|| req.technical_command.trim().to_string());

            if script.is_empty() {
                return Err("Comando PowerShell vazio.".to_string());
            }

            let (ok, output) = run_powershell(&script)?;
            let rollback_cmd = req
                .rollback_command
                .as_deref()
                .map(|s| s.trim())
                .filter(|s| !s.is_empty())
                .map(|s| s.to_string());

            let reversible = ok && rollback_cmd.is_some();
            let rollback_payload = if let Some(ref rcmd) = rollback_cmd {
                if ok {
                    Some(
                        json!({
                            "kind": "powershell",
                            "rollbackCommand": rcmd,
                        })
                        .to_string(),
                    )
                } else {
                    None
                }
            } else {
                None
            };

            let record = AuditLogRecord {
                id,
                time,
                created_at,
                title: req.title,
                summary: if ok {
                    "Comando PowerShell executado após aprovação manual".to_string()
                } else {
                    "Comando retornou erro durante a execução".to_string()
                },
                origin: if req.origin.trim().is_empty() {
                    "PowerShell".to_string()
                } else {
                    req.origin
                },
                status: if ok { "Aplicada" } else { "Erro" }.to_string(),
                reversible,
                action_kind: "powershell".to_string(),
                command: script,
                stdout: output.clone(),
                rollback_note: if let Some(rcmd) = rollback_cmd {
                    format!("Comando reverso salvo em SQLite: {rcmd}")
                } else {
                    "Ação sem comando de rollback automático associado.".to_string()
                },
                rollback_payload,
            };

            store.insert_entry(&record)?;
            Ok(ActionExecutionResult {
                ok,
                message: if ok {
                    "Comando executado com sucesso.".to_string()
                } else {
                    output
                },
                entry: record,
            })
        }

        other => Err(format!("Tipo de ação desconhecido no catálogo: {other}")),
    }
}

pub fn record_rejected_action(
    store: &AuditStore,
    req: RejectActionRequest,
) -> Result<AuditLogRecord, String> {
    let (id, created_at, time) = now_timestamps();
    let record = AuditLogRecord {
        id,
        time,
        created_at,
        title: req.title,
        summary: "Recusada manualmente pelo usuário antes da execução".to_string(),
        origin: req.origin,
        status: "Recusada".to_string(),
        reversible: false,
        action_kind: req.action_kind,
        command: req.technical_command,
        stdout: "Ação cancelada pelo usuário. Nenhuma alteração foi feita no Windows.".to_string(),
        rollback_note: "Nenhuma alteração foi aplicada ao sistema operacional.".to_string(),
        rollback_payload: None,
    };
    store.insert_entry(&record)?;
    Ok(record)
}

pub fn rollback_action(
    store: &AuditStore,
    entry_id: &str,
) -> Result<ActionExecutionResult, String> {
    let Some(entry) = store.get_entry(entry_id)? else {
        return Err("Registro de auditoria não encontrado.".to_string());
    };

    if !entry.reversible || entry.status != "Aplicada" {
        return Err("Esta ação não possui rollback disponível.".to_string());
    }

    let payload_str = entry
        .rollback_payload
        .as_deref()
        .ok_or_else(|| "Snapshot de reversão ausente neste registro.".to_string())?;
    let payload: Value = serde_json::from_str(payload_str)
        .map_err(|e| format!("Snapshot de reversão inválido: {e}"))?;

    let kind = payload
        .get("kind")
        .and_then(|v| v.as_str())
        .unwrap_or("");

    let (ok, rollback_out, new_summary) = match kind {
        "power_plan" => {
            let prev_guid = payload
                .get("previousGuid")
                .and_then(|v| v.as_str())
                .ok_or_else(|| "GUID anterior ausente no snapshot.".to_string())?;
            let prev_name = payload
                .get("previousName")
                .and_then(|v| v.as_str())
                .unwrap_or("Plano anterior");

            let out = hidden_command("powercfg")
                .args(["/setactive", prev_guid])
                .output()
                .map_err(|e| format!("Falha ao reverter powercfg: {e}"))?;
            let ok = out.status.success();
            let msg = if ok {
                format!("Plano restaurado para {prev_name} ({prev_guid}).")
            } else {
                String::from_utf8_lossy(&out.stderr).trim().to_string()
            };
            (ok, msg, format!("Revertida para {prev_name}"))
        }
        "startup_restore" => {
            let name = payload
                .get("name")
                .and_then(|v| v.as_str())
                .ok_or_else(|| "Nome do app ausente no snapshot.".to_string())?;
            let val = payload
                .get("value")
                .and_then(|v| v.as_str())
                .ok_or_else(|| "Valor anterior do registro ausente no snapshot.".to_string())?;

            let out = hidden_command("reg")
                .args([
                    "add",
                    r"HKCU\Software\Microsoft\Windows\CurrentVersion\Run",
                    "/v",
                    name,
                    "/t",
                    "REG_SZ",
                    "/d",
                    val,
                    "/f",
                ])
                .output()
                .map_err(|e| format!("Falha ao restaurar registro: {e}"))?;
            let ok = out.status.success();
            let msg = if ok {
                format!("'{name}' restaurado em HKCU\\...\\Run.")
            } else {
                String::from_utf8_lossy(&out.stderr).trim().to_string()
            };
            (ok, msg, format!("'{name}' restaurado na inicialização"))
        }
        "powershell" => {
            let cmd = payload
                .get("rollbackCommand")
                .and_then(|v| v.as_str())
                .ok_or_else(|| "Comando de rollback ausente no snapshot.".to_string())?;
            let (ok, out) = run_powershell(cmd)?;
            (
                ok,
                out,
                "Alteração revertida via comando de rollback".to_string(),
            )
        }
        other => return Err(format!("Tipo de rollback não suportado: {other}")),
    };

    if !ok {
        return Err(format!("Falha ao reverter ação: {rollback_out}"));
    }

    store.mark_reverted(entry_id, &new_summary, &rollback_out)?;
    let updated = store
        .get_entry(entry_id)?
        .ok_or_else(|| "Registro não encontrado após rollback.".to_string())?;

    Ok(ActionExecutionResult {
        ok: true,
        message: rollback_out,
        entry: updated,
    })
}

pub fn create_windows_restore_point(
    store: &AuditStore,
) -> Result<(ActionExecutionResult, Option<String>), String> {
    let (id, created_at, time) = now_timestamps();
    let label = format!("KAIJU.SYS {}", Local::now().format("%d/%m %H:%M"));
    let script = format!(
        "Checkpoint-Computer -Description '{label}' -RestorePointType 'MODIFY_SETTINGS' -ErrorAction Stop"
    );

    let (ok, output) = run_powershell(&script)?;
    let friendly_msg = if ok {
        format!("Ponto de restauração '{label}' criado no Windows.")
    } else if output.to_lowercase().contains("access")
        || output.to_lowercase().contains("acesso")
        || output.to_lowercase().contains("privilege")
        || output.to_lowercase().contains("administrat")
    {
        "Execute o KAIJU.SYS como Administrador para criar Pontos de Restauração do Windows."
            .to_string()
    } else {
        format!("Windows não permitiu criar ponto agora: {output}")
    };

    let restore_timestamp = if ok {
        let now_str = format!("Hoje, {}", Local::now().format("%H:%M"));
        let _ = store.set_meta("last_restore_point", &now_str);
        Some(now_str)
    } else {
        store.get_meta("last_restore_point").ok().flatten()
    };

    let record = AuditLogRecord {
        id,
        time,
        created_at,
        title: "Criar Ponto de Restauração do Windows".to_string(),
        summary: if ok {
            format!("Snapshot '{label}' registrado no Windows")
        } else {
            friendly_msg.clone()
        },
        origin: "Catálogo Rust".to_string(),
        status: if ok { "Aplicada" } else { "Erro" }.to_string(),
        reversible: false,
        action_kind: "restore_point".to_string(),
        command: script,
        stdout: output,
        rollback_note: if ok {
            "Ponto de restauração disponível na Restauração do Sistema do Windows (rstrui.exe)."
                .to_string()
        } else {
            "Nenhum ponto novo foi criado.".to_string()
        },
        rollback_payload: None,
    };

    store.insert_entry(&record)?;

    Ok((
        ActionExecutionResult {
            ok,
            message: friendly_msg,
            entry: record,
        },
        restore_timestamp,
    ))
}
