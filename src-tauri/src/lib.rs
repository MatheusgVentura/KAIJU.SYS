mod ai;
mod telemetry;
mod vault;

use ai::{AiChatRequest, AiChatResponse, AiTestResult};
use std::sync::Arc;
use tauri::State;
use telemetry::{SystemSnapshot, TelemetryState};
use vault::ProviderVaultStatus;

#[tauri::command]
fn app_info() -> &'static str {
    "KAIJU.SYS v0.1.0"
}

#[tauri::command]
async fn get_system_snapshot(
    state: State<'_, Arc<TelemetryState>>,
) -> Result<SystemSnapshot, String> {
    let telemetry = Arc::clone(&state);
    tauri::async_runtime::spawn_blocking(move || telemetry.collect_snapshot())
        .await
        .map_err(|e| format!("falha ao coletar telemetria: {e}"))
}

#[tauri::command]
async fn get_ai_vault_status() -> Result<Vec<ProviderVaultStatus>, String> {
    tauri::async_runtime::spawn_blocking(vault::list_vault_status)
        .await
        .map_err(|e| format!("falha ao ler cofre: {e}"))
}

#[tauri::command]
async fn save_ai_key(
    provider_id: String,
    api_key: String,
) -> Result<ProviderVaultStatus, String> {
    tauri::async_runtime::spawn_blocking(move || vault::save_key(&provider_id, &api_key))
        .await
        .map_err(|e| format!("falha ao salvar no cofre: {e}"))?
}

#[tauri::command]
async fn test_ai_connection(
    provider_id: String,
    model: String,
    base_url: Option<String>,
    api_key_override: Option<String>,
) -> AiTestResult {
    ai::test_connection(provider_id, model, base_url, api_key_override).await
}

#[tauri::command]
async fn fetch_provider_models(
    provider_id: String,
    base_url: Option<String>,
    api_key_override: Option<String>,
) -> Result<Vec<String>, String> {
    ai::fetch_models(provider_id, base_url, api_key_override).await
}

#[tauri::command]
async fn send_ai_chat(
    req: AiChatRequest,
    state: State<'_, Arc<TelemetryState>>,
) -> Result<AiChatResponse, String> {
    let snapshot = if req.include_snapshot {
        let telemetry = Arc::clone(&state);
        tauri::async_runtime::spawn_blocking(move || telemetry.collect_snapshot())
            .await
            .ok()
    } else {
        None
    };

    ai::run_chat(req, snapshot).await
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(Arc::new(TelemetryState::new()))
        .invoke_handler(tauri::generate_handler![
            app_info,
            get_system_snapshot,
            get_ai_vault_status,
            save_ai_key,
            test_ai_connection,
            fetch_provider_models,
            send_ai_chat
        ])
        .run(tauri::generate_context!())
        .expect("erro ao iniciar a aplicacao KAIJU.SYS");
}
