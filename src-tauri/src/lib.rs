mod telemetry;

use tauri::State;
use telemetry::{SystemSnapshot, TelemetryState};

#[tauri::command]
fn app_info() -> &'static str {
    "KAIJU.SYS v0.1.0"
}

#[tauri::command]
fn get_system_snapshot(state: State<'_, TelemetryState>) -> SystemSnapshot {
    state.collect_snapshot()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(TelemetryState::new())
        .invoke_handler(tauri::generate_handler![app_info, get_system_snapshot])
        .run(tauri::generate_context!())
        .expect("erro ao iniciar a aplicacao KAIJU.SYS");
}
