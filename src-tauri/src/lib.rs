#[tauri::command]
fn app_info() -> &'static str {
    "KAIJU.SYS v0.1.0"
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![app_info])
        .run(tauri::generate_context!())
        .expect("erro ao iniciar a aplicacao KAIJU.SYS");
}
