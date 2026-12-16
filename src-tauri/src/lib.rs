mod telemetry;

use std::sync::Arc;
use tauri::State;
use telemetry::{SystemSnapshot, TelemetryState};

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

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(Arc::new(TelemetryState::new()))
        .invoke_handler(tauri::generate_handler![app_info, get_system_snapshot])
        .run(tauri::generate_context!())
        .expect("erro ao iniciar a aplicacao KAIJU.SYS");
}
