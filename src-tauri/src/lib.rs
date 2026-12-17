mod actions;
mod ai;
mod audit;
mod telemetry;
mod vault;

use actions::{ActionExecutionResult, ExecuteActionRequest, RejectActionRequest};
use ai::{AiChatRequest, AiChatResponse, AiTestResult};
use audit::{AuditLogRecord, AuditStateResponse, AuditStore};
use serde::Serialize;
use std::sync::Arc;
use tauri::State;
use telemetry::{SystemSnapshot, TelemetryState};
use vault::ProviderVaultStatus;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct RestorePointResult {
    execution: ActionExecutionResult,
    last_restore_point: Option<String>,
}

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

#[tauri::command]
async fn get_audit_state(
    audit_store: State<'_, Arc<AuditStore>>,
) -> Result<AuditStateResponse, String> {
    let store = Arc::clone(&audit_store);
    tauri::async_runtime::spawn_blocking(move || store.get_state())
        .await
        .map_err(|e| format!("falha ao ler auditoria SQLite: {e}"))?
}

#[tauri::command]
async fn execute_approved_action(
    req: ExecuteActionRequest,
    audit_store: State<'_, Arc<AuditStore>>,
) -> Result<ActionExecutionResult, String> {
    let store = Arc::clone(&audit_store);
    tauri::async_runtime::spawn_blocking(move || actions::execute_action(&store, req))
        .await
        .map_err(|e| format!("falha ao executar ação: {e}"))?
}

#[tauri::command]
async fn reject_proposed_action(
    req: RejectActionRequest,
    audit_store: State<'_, Arc<AuditStore>>,
) -> Result<AuditLogRecord, String> {
    let store = Arc::clone(&audit_store);
    tauri::async_runtime::spawn_blocking(move || actions::record_rejected_action(&store, req))
        .await
        .map_err(|e| format!("falha ao registrar recusa: {e}"))?
}

#[tauri::command]
async fn rollback_audit_entry(
    entry_id: String,
    audit_store: State<'_, Arc<AuditStore>>,
) -> Result<ActionExecutionResult, String> {
    let store = Arc::clone(&audit_store);
    tauri::async_runtime::spawn_blocking(move || actions::rollback_action(&store, &entry_id))
        .await
        .map_err(|e| format!("falha ao executar rollback: {e}"))?
}

#[tauri::command]
async fn create_windows_restore_point(
    audit_store: State<'_, Arc<AuditStore>>,
) -> Result<RestorePointResult, String> {
    let store = Arc::clone(&audit_store);
    let (execution, last_restore_point) =
        tauri::async_runtime::spawn_blocking(move || actions::create_windows_restore_point(&store))
            .await
            .map_err(|e| format!("falha ao criar ponto de restauração: {e}"))??;

    Ok(RestorePointResult {
        execution,
        last_restore_point,
    })
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(Arc::new(TelemetryState::new()))
        .manage(Arc::new(AuditStore::new()))
        .invoke_handler(tauri::generate_handler![
            app_info,
            get_system_snapshot,
            get_ai_vault_status,
            save_ai_key,
            test_ai_connection,
            fetch_provider_models,
            send_ai_chat,
            get_audit_state,
            execute_approved_action,
            reject_proposed_action,
            rollback_audit_entry,
            create_windows_restore_point
        ])
        .run(tauri::generate_context!())
        .expect("erro ao iniciar a aplicacao KAIJU.SYS");
}
