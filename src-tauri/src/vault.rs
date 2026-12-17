use keyring::Entry;
use serde::Serialize;

const SERVICE_NAME: &str = "kaiju-sys";
const KNOWN_PROVIDERS: [&str; 6] = ["gemini", "openai", "claude", "grok", "openrouter", "custom"];

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProviderVaultStatus {
    pub provider_id: String,
    pub has_key: bool,
    pub masked_key: String,
}

fn entry_for(provider_id: &str) -> Result<Entry, String> {
    let account = format!("api_key_{}", provider_id.trim().to_lowercase());
    Entry::new(SERVICE_NAME, &account).map_err(|e| format!("Erro ao acessar Cofre do Windows: {e}"))
}

pub fn mask_api_key(key: &str) -> String {
    let trimmed = key.trim();
    let chars: Vec<char> = trimmed.chars().collect();
    if chars.is_empty() {
        return String::new();
    }
    if chars.len() <= 8 {
        return "••••••••".to_string();
    }
    let prefix: String = chars.iter().take(4).collect();
    let suffix: String = chars.iter().rev().take(4).collect::<Vec<_>>().into_iter().rev().collect();
    format!("{prefix}••••••••••••••••{suffix}")
}

pub fn save_key(provider_id: &str, api_key: &str) -> Result<ProviderVaultStatus, String> {
    let entry = entry_for(provider_id)?;
    let trimmed = api_key.trim();

    if trimmed.is_empty() {
        let _ = entry.delete_credential();
        return Ok(ProviderVaultStatus {
            provider_id: provider_id.to_string(),
            has_key: false,
            masked_key: String::new(),
        });
    }

    entry
        .set_password(trimmed)
        .map_err(|e| format!("Falha ao salvar chave no Windows Credential Manager: {e}"))?;

    Ok(ProviderVaultStatus {
        provider_id: provider_id.to_string(),
        has_key: true,
        masked_key: mask_api_key(trimmed),
    })
}

pub fn get_key(provider_id: &str) -> Result<Option<String>, String> {
    let entry = entry_for(provider_id)?;
    match entry.get_password() {
        Ok(secret) if !secret.trim().is_empty() => Ok(Some(secret)),
        Ok(_) => Ok(None),
        Err(keyring::Error::NoEntry) => Ok(None),
        Err(e) => Err(format!("Falha ao ler chave do Windows Credential Manager: {e}")),
    }
}

pub fn list_vault_status() -> Vec<ProviderVaultStatus> {
    KNOWN_PROVIDERS
        .iter()
        .map(|provider_id| match get_key(provider_id) {
            Ok(Some(secret)) => ProviderVaultStatus {
                provider_id: (*provider_id).to_string(),
                has_key: true,
                masked_key: mask_api_key(&secret),
            },
            _ => ProviderVaultStatus {
                provider_id: (*provider_id).to_string(),
                has_key: false,
                masked_key: String::new(),
            },
        })
        .collect()
}
