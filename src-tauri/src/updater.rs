use reqwest::Client;
use serde::Serialize;
use serde_json::Value;
use std::fs;
use std::process::Command;
use std::time::Duration;

const CURRENT_VERSION: &str = env!("CARGO_PKG_VERSION");
const LATEST_RELEASE_API: &str =
    "https://api.github.com/repos/MatheusgVentura/KAIJU.SYS/releases/latest";

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateCheckResult {
    pub current_version: String,
    pub latest_version: String,
    pub has_update: bool,
    pub download_url: Option<String>,
    pub release_url: String,
    pub notes: Option<String>,
}

fn parse_semver(v: &str) -> (u32, u32, u32) {
    let clean = v.trim().trim_start_matches(['v', 'V']);
    let mut parts = clean.split('.');
    let major = parts
        .next()
        .and_then(|s| s.parse::<u32>().ok())
        .unwrap_or(0);
    let minor = parts
        .next()
        .and_then(|s| s.parse::<u32>().ok())
        .unwrap_or(0);
    let patch = parts
        .next()
        .and_then(|s| s.split('-').next())
        .and_then(|s| s.parse::<u32>().ok())
        .unwrap_or(0);
    (major, minor, patch)
}

pub async fn check_github_update() -> Result<UpdateCheckResult, String> {
    let client = Client::builder()
        .timeout(Duration::from_secs(12))
        .user_agent(format!("KAIJU.SYS/{CURRENT_VERSION}"))
        .build()
        .map_err(|e| format!("Falha ao inicializar cliente de atualização: {e}"))?;

    let resp = client
        .get(LATEST_RELEASE_API)
        .header("Accept", "application/vnd.github+json")
        .send()
        .await
        .map_err(|e| format!("Sem conexão para verificar atualizações: {e}"))?;

    if resp.status().as_u16() == 404 {
        return Ok(UpdateCheckResult {
            current_version: CURRENT_VERSION.to_string(),
            latest_version: CURRENT_VERSION.to_string(),
            has_update: false,
            download_url: None,
            release_url: "https://github.com/MatheusgVentura/KAIJU.SYS/releases".to_string(),
            notes: None,
        });
    }

    if !resp.status().is_success() {
        return Err(format!(
            "GitHub retornou status {} ao verificar atualizações.",
            resp.status().as_u16()
        ));
    }

    let payload: Value = resp
        .json()
        .await
        .map_err(|e| format!("Resposta inválida do GitHub Releases: {e}"))?;

    let tag = payload
        .get("tag_name")
        .and_then(|v| v.as_str())
        .unwrap_or(CURRENT_VERSION)
        .trim_start_matches(['v', 'V'])
        .to_string();

    let release_url = payload
        .get("html_url")
        .and_then(|v| v.as_str())
        .unwrap_or("https://github.com/MatheusgVentura/KAIJU.SYS/releases/latest")
        .to_string();

    let notes = payload
        .get("body")
        .and_then(|v| v.as_str())
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty());

    let download_url = payload
        .get("assets")
        .and_then(|v| v.as_array())
        .and_then(|assets| {
            // Prioriza instalador .exe (NSIS), depois .msi
            assets
                .iter()
                .find(|a| {
                    a.get("name")
                        .and_then(|n| n.as_str())
                        .map(|n| n.to_lowercase().ends_with("-setup.exe") || n.to_lowercase().ends_with(".exe"))
                        .unwrap_or(false)
                })
                .or_else(|| {
                    assets.iter().find(|a| {
                        a.get("name")
                            .and_then(|n| n.as_str())
                            .map(|n| n.to_lowercase().ends_with(".msi"))
                            .unwrap_or(false)
                    })
                })
                .and_then(|a| a.get("browser_download_url"))
                .and_then(|u| u.as_str())
                .map(String::from)
        });

    let has_update = parse_semver(&tag) > parse_semver(CURRENT_VERSION);

    Ok(UpdateCheckResult {
        current_version: CURRENT_VERSION.to_string(),
        latest_version: tag,
        has_update,
        download_url,
        release_url,
        notes,
    })
}

pub async fn download_and_launch_installer(download_url: String, version: String) -> Result<String, String> {
    if !download_url.starts_with("https://github.com/MatheusgVentura/KAIJU.SYS/")
        && !download_url.starts_with("https://objects.githubusercontent.com/")
    {
        return Err("URL de atualização não pertence ao repositório oficial KAIJU.SYS.".to_string());
    }

    let client = Client::builder()
        .timeout(Duration::from_secs(120))
        .user_agent(format!("KAIJU.SYS/{CURRENT_VERSION}"))
        .build()
        .map_err(|e| format!("Falha ao preparar download da atualização: {e}"))?;

    let resp = client
        .get(&download_url)
        .send()
        .await
        .map_err(|e| format!("Erro ao baixar instalador: {e}"))?;

    if !resp.status().is_success() {
        return Err(format!(
            "Falha ao baixar instalador (HTTP {}).",
            resp.status().as_u16()
        ));
    }

    let bytes = resp
        .bytes()
        .await
        .map_err(|e| format!("Erro ao ler dados do instalador: {e}"))?;

    let ext = if download_url.to_lowercase().ends_with(".msi") {
        "msi"
    } else {
        "exe"
    };
    let clean_ver = version.replace(|c: char| !c.is_ascii_alphanumeric() && c != '.', "");
    let installer_path = std::env::temp_dir().join(format!("KAIJU.SYS_{clean_ver}_update.{ext}"));

    fs::write(&installer_path, &bytes)
        .map_err(|e| format!("Não foi possível salvar o instalador temporário: {e}"))?;

    if ext == "msi" {
        Command::new("msiexec")
            .args(["/i", &installer_path.to_string_lossy()])
            .spawn()
            .map_err(|e| format!("Falha ao iniciar instalador MSI: {e}"))?;
    } else {
        Command::new(&installer_path)
            .spawn()
            .map_err(|e| format!("Falha ao iniciar instalador EXE: {e}"))?;
    }

    Ok(format!(
        "Instalador da v{clean_ver} iniciado. Siga as instruções na tela para concluir a atualização."
    ))
}
