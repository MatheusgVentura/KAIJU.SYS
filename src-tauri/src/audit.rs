use chrono::Local;
use rusqlite::{params, Connection, OptionalExtension};
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use std::sync::Mutex;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AuditLogRecord {
    pub id: String,
    pub time: String,
    pub created_at: String,
    pub title: String,
    pub summary: String,
    pub origin: String,
    pub status: String,
    pub reversible: bool,
    pub action_kind: String,
    pub command: String,
    pub stdout: String,
    pub rollback_note: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub rollback_payload: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AuditStateResponse {
    pub entries: Vec<AuditLogRecord>,
    pub last_restore_point: Option<String>,
    pub db_path: String,
}

pub struct AuditStore {
    db_path: PathBuf,
    lock: Mutex<()>,
}

impl AuditStore {
    pub fn new() -> Self {
        let base_dir = std::env::var_os("LOCALAPPDATA")
            .map(PathBuf::from)
            .unwrap_or_else(|| PathBuf::from("."));
        let app_dir = base_dir.join("KAIJU.SYS");
        let _ = fs::create_dir_all(&app_dir);
        let db_path = app_dir.join("audit.db");

        let store = Self {
            db_path,
            lock: Mutex::new(()),
        };
        let _ = store.init_schema();
        store
    }

    fn open_conn(&self) -> Result<Connection, String> {
        let conn = Connection::open(&self.db_path)
            .map_err(|e| format!("Falha ao abrir banco SQLite de auditoria: {e}"))?;
        let _ = conn.pragma_update(None, "journal_mode", "WAL");
        Ok(conn)
    }

    fn init_schema(&self) -> Result<(), String> {
        let _guard = self.lock.lock().map_err(|_| "Erro de lock no banco SQLite.")?;
        let conn = self.open_conn()?;
        conn.execute_batch(
            "
            CREATE TABLE IF NOT EXISTS audit_logs (
                id TEXT PRIMARY KEY,
                created_at TEXT NOT NULL,
                time_label TEXT NOT NULL,
                title TEXT NOT NULL,
                summary TEXT NOT NULL,
                origin TEXT NOT NULL,
                status TEXT NOT NULL,
                reversible INTEGER NOT NULL DEFAULT 0,
                action_kind TEXT NOT NULL,
                command TEXT NOT NULL,
                stdout TEXT NOT NULL,
                rollback_note TEXT NOT NULL,
                rollback_payload TEXT
            );

            CREATE TABLE IF NOT EXISTS app_meta (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            );
            ",
        )
        .map_err(|e| format!("Falha ao inicializar schema SQLite: {e}"))?;
        Ok(())
    }

    pub fn db_path_string(&self) -> String {
        self.db_path.to_string_lossy().to_string()
    }

    pub fn insert_entry(&self, record: &AuditLogRecord) -> Result<(), String> {
        let _guard = self.lock.lock().map_err(|_| "Erro de lock no banco SQLite.")?;
        let conn = self.open_conn()?;
        conn.execute(
            "INSERT INTO audit_logs (
                id, created_at, time_label, title, summary, origin, status,
                reversible, action_kind, command, stdout, rollback_note, rollback_payload
            ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13)",
            params![
                record.id,
                record.created_at,
                record.time,
                record.title,
                record.summary,
                record.origin,
                record.status,
                if record.reversible { 1 } else { 0 },
                record.action_kind,
                record.command,
                record.stdout,
                record.rollback_note,
                record.rollback_payload,
            ],
        )
        .map_err(|e| format!("Falha ao gravar registro de auditoria: {e}"))?;
        Ok(())
    }

    pub fn get_entry(&self, id: &str) -> Result<Option<AuditLogRecord>, String> {
        let _guard = self.lock.lock().map_err(|_| "Erro de lock no banco SQLite.")?;
        let conn = self.open_conn()?;
        let mut stmt = conn
            .prepare(
                "SELECT id, created_at, time_label, title, summary, origin, status,
                        reversible, action_kind, command, stdout, rollback_note, rollback_payload
                 FROM audit_logs WHERE id = ?1",
            )
            .map_err(|e| format!("Falha ao preparar consulta SQLite: {e}"))?;

        let row = stmt
            .query_row(params![id], |r| {
                Ok(AuditLogRecord {
                    id: r.get(0)?,
                    created_at: r.get(1)?,
                    time: r.get(2)?,
                    title: r.get(3)?,
                    summary: r.get(4)?,
                    origin: r.get(5)?,
                    status: r.get(6)?,
                    reversible: r.get::<_, i64>(7)? != 0,
                    action_kind: r.get(8)?,
                    command: r.get(9)?,
                    stdout: r.get(10)?,
                    rollback_note: r.get(11)?,
                    rollback_payload: r.get(12)?,
                })
            })
            .optional()
            .map_err(|e| format!("Falha ao ler registro SQLite: {e}"))?;

        Ok(row)
    }

    pub fn mark_reverted(
        &self,
        id: &str,
        new_summary: &str,
        rollback_stdout: &str,
    ) -> Result<(), String> {
        let _guard = self.lock.lock().map_err(|_| "Erro de lock no banco SQLite.")?;
        let conn = self.open_conn()?;
        conn.execute(
            "UPDATE audit_logs
             SET status = 'Revertida',
                 reversible = 0,
                 summary = ?2,
                 stdout = stdout || '\n[ROLLBACK] ' || ?3
             WHERE id = ?1",
            params![id, new_summary, rollback_stdout],
        )
        .map_err(|e| format!("Falha ao atualizar status de rollback no SQLite: {e}"))?;
        Ok(())
    }

    pub fn list_entries(&self) -> Result<Vec<AuditLogRecord>, String> {
        let _guard = self.lock.lock().map_err(|_| "Erro de lock no banco SQLite.")?;
        let conn = self.open_conn()?;
        let mut stmt = conn
            .prepare(
                "SELECT id, created_at, time_label, title, summary, origin, status,
                        reversible, action_kind, command, stdout, rollback_note, rollback_payload
                 FROM audit_logs
                 ORDER BY created_at DESC
                 LIMIT 200",
            )
            .map_err(|e| format!("Falha ao listar auditoria: {e}"))?;

        let rows = stmt
            .query_map([], |r| {
                Ok(AuditLogRecord {
                    id: r.get(0)?,
                    created_at: r.get(1)?,
                    time: r.get(2)?,
                    title: r.get(3)?,
                    summary: r.get(4)?,
                    origin: r.get(5)?,
                    status: r.get(6)?,
                    reversible: r.get::<_, i64>(7)? != 0,
                    action_kind: r.get(8)?,
                    command: r.get(9)?,
                    stdout: r.get(10)?,
                    rollback_note: r.get(11)?,
                    rollback_payload: r.get(12)?,
                })
            })
            .map_err(|e| format!("Falha ao ler linhas de auditoria: {e}"))?;

        let mut list = Vec::new();
        for item in rows {
            list.push(item.map_err(|e| format!("Erro ao decodificar linha SQLite: {e}"))?);
        }
        Ok(list)
    }

    pub fn set_meta(&self, key: &str, value: &str) -> Result<(), String> {
        let _guard = self.lock.lock().map_err(|_| "Erro de lock no banco SQLite.")?;
        let conn = self.open_conn()?;
        conn.execute(
            "INSERT INTO app_meta (key, value) VALUES (?1, ?2)
             ON CONFLICT(key) DO UPDATE SET value = excluded.value",
            params![key, value],
        )
        .map_err(|e| format!("Falha ao gravar metadado SQLite: {e}"))?;
        Ok(())
    }

    pub fn get_meta(&self, key: &str) -> Result<Option<String>, String> {
        let _guard = self.lock.lock().map_err(|_| "Erro de lock no banco SQLite.")?;
        let conn = self.open_conn()?;
        let mut stmt = conn
            .prepare("SELECT value FROM app_meta WHERE key = ?1")
            .map_err(|e| format!("Falha ao consultar metadado SQLite: {e}"))?;
        stmt.query_row(params![key], |r| r.get::<_, String>(0))
            .optional()
            .map_err(|e| format!("Falha ao ler metadado SQLite: {e}"))
    }

    pub fn get_state(&self) -> Result<AuditStateResponse, String> {
        let entries = self.list_entries()?;
        let last_restore_point = self.get_meta("last_restore_point")?;
        Ok(AuditStateResponse {
            entries,
            last_restore_point,
            db_path: self.db_path_string(),
        })
    }
}

pub fn now_timestamps() -> (String, String, String) {
    let now = Local::now();
    let id = format!("act-{}", now.timestamp_millis());
    let created_at = now.to_rfc3339();
    let time_label = now.format("%H:%M").to_string();
    (id, created_at, time_label)
}
