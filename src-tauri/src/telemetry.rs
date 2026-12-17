use serde::Serialize;
use std::process::Command;
use std::sync::Mutex;
use std::time::{Duration, Instant};
use sysinfo::{Components, Disks, ProcessesToUpdate, System};

#[cfg(target_os = "windows")]
use std::os::windows::process::CommandExt;

#[cfg(target_os = "windows")]
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

#[cfg(target_os = "windows")]
#[repr(C)]
#[derive(Copy, Clone, Default)]
struct FileTime {
    low: u32,
    high: u32,
}

#[cfg(target_os = "windows")]
impl FileTime {
    fn as_u64(self) -> u64 {
        ((self.high as u64) << 32) | (self.low as u64)
    }
}

#[cfg(target_os = "windows")]
extern "system" {
    fn GetSystemTimes(
        lp_idle_time: *mut FileTime,
        lp_kernel_time: *mut FileTime,
        lp_user_time: *mut FileTime,
    ) -> i32;
}

#[cfg(target_os = "windows")]
fn read_windows_system_times() -> Option<(u64, u64, u64)> {
    let mut idle = FileTime::default();
    let mut kernel = FileTime::default();
    let mut user = FileTime::default();
    let ok = unsafe { GetSystemTimes(&mut idle, &mut kernel, &mut user) };
    if ok != 0 {
        Some((idle.as_u64(), kernel.as_u64(), user.as_u64()))
    } else {
        None
    }
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CpuSnapshot {
    pub name: String,
    pub usage_percent: u8,
    pub frequency_ghz: f32,
    pub physical_cores: usize,
    pub logical_cores: usize,
    pub temperature_c: Option<u32>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct GpuSnapshot {
    pub name: String,
    pub usage_percent: Option<u8>,
    pub temperature_c: Option<u32>,
    pub vram_used_gb: Option<f32>,
    pub vram_total_gb: Option<f32>,
    pub clock_mhz: Option<u32>,
    pub source: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RamSnapshot {
    pub used_gb: f32,
    pub total_gb: f32,
    pub usage_percent: u8,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DiskSnapshot {
    pub mount: String,
    pub name: String,
    pub fs_type: String,
    pub used_gb: f32,
    pub total_gb: f32,
    pub free_gb: f32,
    pub usage_percent: u8,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProcessSnapshot {
    pub pid: u32,
    pub name: String,
    pub memory_gb: f32,
    pub cpu_percent: f32,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SystemSnapshot {
    pub os_version: String,
    pub uptime_seconds: u64,
    pub power_plan: String,
    pub cpu: CpuSnapshot,
    pub gpu: GpuSnapshot,
    pub ram: RamSnapshot,
    pub primary_disk: DiskSnapshot,
    pub disks: Vec<DiskSnapshot>,
    pub top_processes: Vec<ProcessSnapshot>,
}

struct CachedSlowMetrics {
    last_power_check: Option<Instant>,
    power_plan: String,
    last_gpu_check: Option<Instant>,
    gpu: GpuSnapshot,
    has_nvidia_smi: Option<bool>,
    last_processes_check: Option<Instant>,
    top_processes: Vec<ProcessSnapshot>,
    last_disks_check: Option<Instant>,
    disks: Vec<DiskSnapshot>,
    primary_disk: DiskSnapshot,
    last_temp_check: Option<Instant>,
    cpu_temp: Option<u32>,
}

pub struct TelemetryState {
    sys: Mutex<System>,
    disks: Mutex<Disks>,
    components: Mutex<Option<Components>>,
    prev_cpu_times: Mutex<Option<(u64, u64, u64)>>,
    slow: Mutex<CachedSlowMetrics>,
}

impl TelemetryState {
    pub fn new() -> Self {
        // IMPORTANTE: não inicializar `Components` aqui (main thread), pois no Windows
        // ele inicia COM em modo MTA e conflita com `OleInitialize` (STA) da janela Tauri.
        #[cfg(target_os = "windows")]
        let initial_cpu_times = read_windows_system_times();
        #[cfg(not(target_os = "windows"))]
        let initial_cpu_times = None;

        Self {
            sys: Mutex::new(System::new()),
            disks: Mutex::new(Disks::new()),
            components: Mutex::new(None),
            prev_cpu_times: Mutex::new(initial_cpu_times),
            slow: Mutex::new(CachedSlowMetrics {
                last_power_check: None,
                power_plan: "Equilibrado".to_string(),
                last_gpu_check: None,
                gpu: GpuSnapshot {
                    name: "GPU do sistema".to_string(),
                    usage_percent: None,
                    temperature_c: None,
                    vram_used_gb: None,
                    vram_total_gb: None,
                    clock_mhz: None,
                    source: "detectando".to_string(),
                },
                has_nvidia_smi: None,
                last_processes_check: None,
                top_processes: Vec::new(),
                last_disks_check: None,
                disks: Vec::new(),
                primary_disk: DiskSnapshot {
                    mount: "C:\\".to_string(),
                    name: "Sistema".to_string(),
                    fs_type: "NTFS".to_string(),
                    used_gb: 0.0,
                    total_gb: 0.0,
                    free_gb: 0.0,
                    usage_percent: 0,
                },
                last_temp_check: None,
                cpu_temp: None,
            }),
        }
    }

    pub fn collect_snapshot(&self) -> SystemSnapshot {
        let now = Instant::now();
        let mut sys = self.sys.lock().expect("telemetry sys mutex poisoned");
        sys.refresh_cpu_frequency();
        sys.refresh_memory();

        // CPU (via Win32 GetSystemTimes — ultra leve e preciso)
        let cpus = sys.cpus();
        let cpu_name = cpus
            .first()
            .map(|c| c.brand().trim().to_string())
            .filter(|s| !s.is_empty())
            .unwrap_or_else(|| "Processador Windows".to_string());

        let cpu_usage = self
            .measure_windows_cpu_percent()
            .unwrap_or_else(|| sys.global_cpu_usage().clamp(0.0, 100.0).round() as u8);
        let avg_freq_mhz = if cpus.is_empty() {
            0.0
        } else {
            let sum: u64 = cpus.iter().map(|c| c.frequency()).sum();
            (sum as f32) / (cpus.len() as f32)
        };
        let frequency_ghz = ((avg_freq_mhz / 1000.0) * 100.0).round() / 100.0;
        let logical_cores = cpus.len().max(1);
        let physical_cores = sys.physical_core_count().unwrap_or(logical_cores);

        // RAM
        let total_mem = sys.total_memory() as f64;
        let used_mem = sys.used_memory() as f64;
        let bytes_per_gb = 1024.0 * 1024.0 * 1024.0;
        let total_gb = ((total_mem / bytes_per_gb) * 10.0).round() as f32 / 10.0;
        let used_gb = ((used_mem / bytes_per_gb) * 10.0).round() as f32 / 10.0;
        let ram_pct = if total_mem > 0.0 {
            ((used_mem / total_mem) * 100.0).clamp(0.0, 100.0).round() as u8
        } else {
            0
        };

        // Processos: atualiza a cada 3 segundos (evita reescanear ~250 processos todo segundo)
        let need_processes = {
            let slow = self.slow.lock().expect("telemetry slow mutex poisoned");
            slow.last_processes_check
                .map(|t| now.duration_since(t) >= Duration::from_secs(3))
                .unwrap_or(true)
        };

        let top_processes = if need_processes {
            sys.refresh_processes(ProcessesToUpdate::All, true);
            let mut grouped: std::collections::HashMap<String, (u32, u64, f32, usize)> =
                std::collections::HashMap::new();
            for (pid, proc_) in sys.processes() {
                let raw_name = proc_.name().to_string_lossy().to_string();
                if raw_name.is_empty()
                    || raw_name.eq_ignore_ascii_case("System Idle Process")
                    || raw_name.eq_ignore_ascii_case("Memory Compression")
                {
                    continue;
                }
                let clean = prettify_process_name(&raw_name);
                let mem = proc_.memory();
                let cpu = proc_.cpu_usage() / (logical_cores as f32);
                let entry = grouped.entry(clean).or_insert((pid.as_u32(), 0, 0.0, 0));
                entry.1 = entry.1.saturating_add(mem);
                entry.2 += cpu;
                entry.3 += 1;
            }

            let mut list: Vec<ProcessSnapshot> = grouped
                .into_iter()
                .map(|(name, (pid, mem_bytes, cpu, count))| {
                    let label = if count > 1 && !name.ends_with(".exe") {
                        format!("{name} ({count})")
                    } else {
                        name
                    };
                    ProcessSnapshot {
                        pid,
                        name: label,
                        memory_gb: ((mem_bytes as f64 / bytes_per_gb) * 100.0).round() as f32
                            / 100.0,
                        cpu_percent: (cpu.clamp(0.0, 100.0) * 10.0).round() / 10.0,
                    }
                })
                .collect();

            list.sort_by(|a, b| {
                b.memory_gb
                    .partial_cmp(&a.memory_gb)
                    .unwrap_or(std::cmp::Ordering::Equal)
            });
            list.truncate(16);

            let mut slow = self.slow.lock().expect("telemetry slow mutex poisoned");
            slow.top_processes = list.clone();
            slow.last_processes_check = Some(now);
            list
        } else {
            self.slow
                .lock()
                .expect("telemetry slow mutex poisoned")
                .top_processes
                .clone()
        };

        let os_version = System::long_os_version().unwrap_or_else(|| "Windows".to_string());
        let uptime_seconds = System::uptime();
        drop(sys);

        // Temperatura de CPU: atualiza a cada 3 segundos
        let cpu_temp = {
            let need_temp = {
                let slow = self.slow.lock().expect("telemetry slow mutex poisoned");
                slow.last_temp_check
                    .map(|t| now.duration_since(t) >= Duration::from_secs(3))
                    .unwrap_or(true)
            };
            if need_temp {
                let mut comps_guard = self
                    .components
                    .lock()
                    .expect("telemetry components mutex poisoned");
                let comps = comps_guard.get_or_insert_with(Components::new_with_refreshed_list);
                comps.refresh(false);
                let measured = comps
                    .iter()
                    .find(|c| {
                        let lbl = c.label().to_lowercase();
                        lbl.contains("cpu")
                            || lbl.contains("package")
                            || lbl.contains("tctl")
                            || lbl.contains("core")
                    })
                    .and_then(|c| c.temperature())
                    .filter(|t| *t > 5.0 && *t < 125.0)
                    .map(|t| t.round() as u32);
                let mut slow = self.slow.lock().expect("telemetry slow mutex poisoned");
                slow.cpu_temp = measured;
                slow.last_temp_check = Some(now);
                measured
            } else {
                self.slow
                    .lock()
                    .expect("telemetry slow mutex poisoned")
                    .cpu_temp
            }
        };

        // Discos: atualiza a cada 5 segundos
        let (disks_vec, primary_disk) = {
            let need_disks = {
                let slow = self.slow.lock().expect("telemetry slow mutex poisoned");
                slow.last_disks_check
                    .map(|t| now.duration_since(t) >= Duration::from_secs(5))
                    .unwrap_or(true)
            };
            if need_disks {
                let mut disks = self.disks.lock().expect("telemetry disks mutex poisoned");
                disks.refresh(true);
                let list: Vec<DiskSnapshot> = disks
                    .iter()
                    .filter(|d| d.total_space() > 0)
                    .map(|d| {
                        let total = d.total_space() as f64;
                        let avail = d.available_space() as f64;
                        let used = (total - avail).max(0.0);
                        let pct = ((used / total) * 100.0).clamp(0.0, 100.0).round() as u8;
                        DiskSnapshot {
                            mount: d.mount_point().to_string_lossy().to_string(),
                            name: d.name().to_string_lossy().to_string(),
                            fs_type: d.file_system().to_string_lossy().to_string(),
                            used_gb: (used / bytes_per_gb).round() as f32,
                            total_gb: (total / bytes_per_gb).round() as f32,
                            free_gb: (avail / bytes_per_gb).round() as f32,
                            usage_percent: pct,
                        }
                    })
                    .collect();

                let primary = list
                    .iter()
                    .find(|d| d.mount.to_uppercase().starts_with("C:"))
                    .or_else(|| list.first())
                    .cloned()
                    .unwrap_or(DiskSnapshot {
                        mount: "C:\\".to_string(),
                        name: "Sistema".to_string(),
                        fs_type: "NTFS".to_string(),
                        used_gb: 0.0,
                        total_gb: 0.0,
                        free_gb: 0.0,
                        usage_percent: 0,
                    });

                let mut slow = self.slow.lock().expect("telemetry slow mutex poisoned");
                slow.disks = list.clone();
                slow.primary_disk = primary.clone();
                slow.last_disks_check = Some(now);
                (list, primary)
            } else {
                let slow = self.slow.lock().expect("telemetry slow mutex poisoned");
                (slow.disks.clone(), slow.primary_disk.clone())
            }
        };

        // Métricas mais lentas (Plano de Energia a cada 15s, GPU a cada 3s)
        let (power_plan, gpu) = {
            let mut slow = self.slow.lock().expect("telemetry slow mutex poisoned");

            let need_power = slow
                .last_power_check
                .map(|t| now.duration_since(t) >= Duration::from_secs(15))
                .unwrap_or(true);
            if need_power {
                if let Some(plan) = query_windows_power_plan() {
                    slow.power_plan = plan;
                }
                slow.last_power_check = Some(now);
            }

            let need_gpu = slow
                .last_gpu_check
                .map(|t| now.duration_since(t) >= Duration::from_secs(3))
                .unwrap_or(true);
            if need_gpu {
                if slow.has_nvidia_smi != Some(false) {
                    if let Some(nv) = query_nvidia_gpu() {
                        slow.has_nvidia_smi = Some(true);
                        slow.gpu = nv;
                    } else {
                        slow.has_nvidia_smi = Some(false);
                        if let Some(fallback) = query_windows_gpu_fallback() {
                            slow.gpu = fallback;
                        }
                    }
                }
                slow.last_gpu_check = Some(now);
            }

            (slow.power_plan.clone(), slow.gpu.clone())
        };

        SystemSnapshot {
            os_version,
            uptime_seconds,
            power_plan,
            cpu: CpuSnapshot {
                name: cpu_name,
                usage_percent: cpu_usage,
                frequency_ghz,
                physical_cores,
                logical_cores,
                temperature_c: cpu_temp,
            },
            gpu,
            ram: RamSnapshot {
                used_gb,
                total_gb,
                usage_percent: ram_pct,
            },
            primary_disk,
            disks: disks_vec,
            top_processes,
        }
    }

    fn measure_windows_cpu_percent(&self) -> Option<u8> {
        #[cfg(target_os = "windows")]
        {
            let now = read_windows_system_times()?;
            let mut prev_guard = self
                .prev_cpu_times
                .lock()
                .expect("telemetry cpu_times mutex poisoned");
            let prev = match *prev_guard {
                Some(p) => p,
                None => {
                    *prev_guard = Some(now);
                    return None;
                }
            };
            *prev_guard = Some(now);

            let idle_delta = now.0.saturating_sub(prev.0);
            let kernel_delta = now.1.saturating_sub(prev.1);
            let user_delta = now.2.saturating_sub(prev.2);
            let total = kernel_delta.saturating_add(user_delta);
            if total == 0 {
                return Some(0);
            }
            let busy = total.saturating_sub(idle_delta);
            let pct = ((busy as f64 / total as f64) * 100.0)
                .clamp(0.0, 100.0)
                .round() as u8;
            Some(pct)
        }
        #[cfg(not(target_os = "windows"))]
        {
            None
        }
    }
}

fn prettify_process_name(raw: &str) -> String {
    let lower = raw.to_lowercase();
    match lower.as_str() {
        "chrome.exe" => "Google Chrome".to_string(),
        "msedge.exe" => "Microsoft Edge".to_string(),
        "firefox.exe" => "Mozilla Firefox".to_string(),
        "brave.exe" => "Brave Browser".to_string(),
        "opera.exe" | "opera_gx.exe" => "Opera".to_string(),
        "discord.exe" => "Discord".to_string(),
        "spotify.exe" => "Spotify".to_string(),
        "steam.exe" | "steamwebhelper.exe" => "Steam".to_string(),
        "code.exe" => "VS Code".to_string(),
        "msmpeng.exe" => "Windows Defender".to_string(),
        "explorer.exe" => "Windows Explorer".to_string(),
        "dwm.exe" => "Gerenciador de Janelas".to_string(),
        "svchost.exe" => "Serviços do Windows".to_string(),
        "kaiju-sys.exe" => "KAIJU.SYS".to_string(),
        _ => raw.strip_suffix(".exe").unwrap_or(raw).to_string(),
    }
}

fn hidden_command(program: &str) -> Command {
    let mut cmd = Command::new(program);
    #[cfg(target_os = "windows")]
    cmd.creation_flags(CREATE_NO_WINDOW);
    cmd
}

fn query_windows_power_plan() -> Option<String> {
    let output = hidden_command("powercfg")
        .arg("/getactivescheme")
        .output()
        .ok()?;
    if !output.status.success() {
        return None;
    }
    let text = String::from_utf8_lossy(&output.stdout);
    let start = text.rfind('(')?;
    let end = text.rfind(')')?;
    if end > start + 1 {
        let name = text[start + 1..end].trim();
        if !name.is_empty() {
            return Some(name.to_string());
        }
    }
    None
}

fn query_nvidia_gpu() -> Option<GpuSnapshot> {
    let output = hidden_command("nvidia-smi")
        .args([
            "--query-gpu=name,utilization.gpu,temperature.gpu,memory.used,memory.total,clocks.current.graphics",
            "--format=csv,noheader,nounits",
        ])
        .output()
        .ok()?;

    if !output.status.success() {
        return None;
    }

    let line = String::from_utf8_lossy(&output.stdout)
        .lines()
        .next()?
        .trim()
        .to_string();
    let parts: Vec<&str> = line.split(',').map(|s| s.trim()).collect();
    if parts.len() < 6 {
        return None;
    }

    let name = parts[0].to_string();
    let usage_percent = parts[1]
        .parse::<f32>()
        .ok()
        .map(|v| v.clamp(0.0, 100.0).round() as u8);
    let temperature_c = parts[2]
        .parse::<f32>()
        .ok()
        .map(|v| v.round() as u32);
    let vram_used_gb = parts[3]
        .parse::<f32>()
        .ok()
        .map(|mb| ((mb / 1024.0) * 10.0).round() / 10.0);
    let vram_total_gb = parts[4]
        .parse::<f32>()
        .ok()
        .map(|mb| ((mb / 1024.0) * 10.0).round() / 10.0);
    let clock_mhz = parts[5].parse::<u32>().ok();

    Some(GpuSnapshot {
        name,
        usage_percent,
        temperature_c,
        vram_used_gb,
        vram_total_gb,
        clock_mhz,
        source: "nvidia-smi".to_string(),
    })
}

fn query_windows_gpu_fallback() -> Option<GpuSnapshot> {
    let output = hidden_command("powershell")
        .args([
            "-NoProfile",
            "-Command",
            "Get-CimInstance Win32_VideoController | Select-Object -First 1 -Property Name,AdapterRAM | ConvertTo-Json -Compress",
        ])
        .output()
        .ok()?;

    if !output.status.success() {
        return None;
    }

    let val: serde_json::Value = serde_json::from_slice(&output.stdout).ok()?;
    let name = val
        .get("Name")
        .and_then(|v| v.as_str())
        .unwrap_or("GPU Integrada")
        .trim()
        .to_string();
    let vram_total_gb = val
        .get("AdapterRAM")
        .and_then(|v| v.as_f64())
        .filter(|b| *b > 0.0)
        .map(|b| ((b / (1024.0 * 1024.0 * 1024.0)) * 10.0).round() as f32 / 10.0);

    Some(GpuSnapshot {
        name,
        usage_percent: None,
        temperature_c: None,
        vram_used_gb: None,
        vram_total_gb,
        clock_mhz: None,
        source: "wmi".to_string(),
    })
}
