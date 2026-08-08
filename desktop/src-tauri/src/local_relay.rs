//! Localhost-relay desktop builds.
//!
//! When `BUZZ_BUILD_LOCALHOST_RELAY` is set at compile time, the binary is
//! intended to talk to a loopback relay (`ws://localhost:3000` by default) and
//! does not require a remote community. At startup we probe the local relay
//! and, if nothing is listening, try to spawn a bundled or PATH-resolved
//! `buzz-relay` sidecar. Dockerized Postgres/Redis still need to be available
//! for that sidecar to become healthy — see `just desktop-localhost-relay`.

use std::net::{SocketAddr, TcpStream, ToSocketAddrs};
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::Mutex;
use std::time::Duration;

const DEFAULT_LOCAL_RELAY_ADDR: &str = "127.0.0.1:3000";
const READY_POLL_ATTEMPTS: u32 = 40;
const READY_POLL_INTERVAL: Duration = Duration::from_millis(500);

/// Process handle for a relay we spawned ourselves (not one already running).
pub struct LocalRelaySupervisor {
    child: Mutex<Option<Child>>,
}

impl Default for LocalRelaySupervisor {
    fn default() -> Self {
        Self {
            child: Mutex::new(None),
        }
    }
}

impl LocalRelaySupervisor {
    pub fn shutdown(&self) {
        let Ok(mut guard) = self.child.lock() else {
            return;
        };
        if let Some(mut child) = guard.take() {
            let _ = child.kill();
            let _ = child.wait();
        }
    }
}

impl Drop for LocalRelaySupervisor {
    fn drop(&mut self) {
        self.shutdown();
    }
}

/// Whether this binary was compiled as a localhost-relay build.
#[tauri::command]
pub fn localhost_relay_build_enabled() -> bool {
    option_env!("BUZZ_DESKTOP_BUILD_LOCALHOST_RELAY").is_some()
}

/// Probe loopback and spawn `buzz-relay` when this is a localhost-relay build
/// and nothing is already serving the default port.
pub fn ensure_localhost_relay(supervisor: &LocalRelaySupervisor) {
    if !localhost_relay_build_enabled() {
        return;
    }

    if relay_port_open(DEFAULT_LOCAL_RELAY_ADDR) {
        eprintln!("buzz-desktop: localhost relay already listening on {DEFAULT_LOCAL_RELAY_ADDR}");
        return;
    }

    let Some(binary) = resolve_buzz_relay_binary() else {
        eprintln!(
            "buzz-desktop: localhost-relay build: nothing listening on {DEFAULT_LOCAL_RELAY_ADDR} \
             and no buzz-relay binary found (bundle sidecar or PATH). Start the relay with \
             `just desktop-localhost-relay` or `./scripts/start-relay-for-tests.sh`."
        );
        return;
    };

    match spawn_buzz_relay(&binary) {
        Ok(child) => {
            {
                let Ok(mut guard) = supervisor.child.lock() else {
                    let mut child = child;
                    let _ = child.kill();
                    return;
                };
                *guard = Some(child);
            }
            if wait_for_relay_ready(DEFAULT_LOCAL_RELAY_ADDR) {
                eprintln!(
                    "buzz-desktop: spawned localhost relay from {} on {DEFAULT_LOCAL_RELAY_ADDR}",
                    binary.display()
                );
            } else {
                eprintln!(
                    "buzz-desktop: spawned {} but {DEFAULT_LOCAL_RELAY_ADDR} did not become ready; \
                     check Postgres/Redis (`just _ensure-services`) and relay logs",
                    binary.display()
                );
            }
        }
        Err(error) => {
            eprintln!(
                "buzz-desktop: failed to spawn localhost relay {}: {error}",
                binary.display()
            );
        }
    }
}

fn relay_port_open(addr: &str) -> bool {
    let Ok(mut addrs) = addr.to_socket_addrs() else {
        return false;
    };
    let Some(socket) = addrs.next() else {
        return false;
    };
    TcpStream::connect_timeout(&socket, Duration::from_millis(200)).is_ok()
}

fn wait_for_relay_ready(addr: &str) -> bool {
    for _ in 0..READY_POLL_ATTEMPTS {
        if relay_port_open(addr) {
            return true;
        }
        std::thread::sleep(READY_POLL_INTERVAL);
    }
    false
}

fn resolve_buzz_relay_binary() -> Option<PathBuf> {
    if let Ok(explicit) = std::env::var("BUZZ_LOCALHOST_RELAY_BIN") {
        let path = PathBuf::from(explicit.trim());
        if path.is_file() {
            return Some(path);
        }
    }

    for dir in relay_search_dirs() {
        for candidate in sidecar_candidates(&dir) {
            if candidate.is_file() {
                return Some(candidate);
            }
        }
    }

    which("buzz-relay")
}

fn relay_search_dirs() -> Vec<PathBuf> {
    let mut dirs = Vec::new();
    let workspace = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../..");
    // Prefer fresh debug builds from `just desktop-localhost-relay` / `just dev`.
    if cfg!(debug_assertions) {
        dirs.push(workspace.join("target/debug"));
        dirs.push(workspace.join("target/release"));
    } else {
        dirs.push(workspace.join("target/release"));
        dirs.push(workspace.join("target/debug"));
    }
    dirs.push(PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("binaries"));
    if let Ok(exe) = std::env::current_exe() {
        if let Some(parent) = exe.parent() {
            dirs.push(parent.to_path_buf());
        }
    }
    dirs
}

fn sidecar_candidates(dir: &Path) -> Vec<PathBuf> {
    let mut out = vec![dir.join("buzz-relay")];
    #[cfg(windows)]
    out.push(dir.join("buzz-relay.exe"));

    // Tauri externalBin names look like `buzz-relay-<target-triple>[.exe]`.
    if let Ok(entries) = std::fs::read_dir(dir) {
        for entry in entries.flatten() {
            let name = entry.file_name();
            let name = name.to_string_lossy();
            if name == "buzz-relay" || name == "buzz-relay.exe" || name.starts_with("buzz-relay-") {
                out.push(entry.path());
            }
        }
    }
    out
}

fn which(name: &str) -> Option<PathBuf> {
    let path = std::env::var_os("PATH")?;
    for dir in std::env::split_paths(&path) {
        let candidate = dir.join(name);
        if candidate.is_file() {
            return Some(candidate);
        }
        #[cfg(windows)]
        {
            let candidate = dir.join(format!("{name}.exe"));
            if candidate.is_file() {
                return Some(candidate);
            }
        }
    }
    None
}

fn spawn_buzz_relay(binary: &Path) -> std::io::Result<Child> {
    let mut cmd = Command::new(binary);
    // Prefer an already-configured env (just recipes / .env). Fill loopback
    // defaults only when unset so a developer override still wins.
    if std::env::var_os("BUZZ_BIND_ADDR").is_none() {
        cmd.env("BUZZ_BIND_ADDR", "127.0.0.1:3000");
    }
    if std::env::var_os("RELAY_URL").is_none() {
        cmd.env("RELAY_URL", "ws://localhost:3000");
    }
    if std::env::var_os("DATABASE_URL").is_none() {
        cmd.env(
            "DATABASE_URL",
            "postgres://buzz:buzz_dev@localhost:5432/buzz",
        );
    }
    if std::env::var_os("REDIS_URL").is_none() {
        cmd.env("REDIS_URL", "redis://localhost:6379");
    }
    cmd.stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .spawn()
}

#[allow(dead_code)] // used by unit tests for the baked SocketAddr parse
fn parse_default_addr() -> SocketAddr {
    DEFAULT_LOCAL_RELAY_ADDR
        .parse()
        .expect("DEFAULT_LOCAL_RELAY_ADDR must parse")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    #[ignore]
    fn compiled_flag_matches_expected() {
        let expected = std::env::var("BUZZ_TEST_EXPECTED_LOCALHOST_RELAY")
            .expect("compiled-flag test requires an expected value");
        assert_eq!(
            localhost_relay_build_enabled(),
            expected == "true" || expected == "1"
        );
    }

    #[test]
    fn default_addr_parses() {
        let _ = parse_default_addr();
    }

    #[test]
    fn sidecar_candidates_include_plain_name() {
        let dir = std::env::temp_dir();
        let candidates = sidecar_candidates(&dir);
        assert!(candidates
            .iter()
            .any(|p| { p.file_name().and_then(|n| n.to_str()) == Some("buzz-relay") }));
    }

    #[test]
    fn relay_search_dirs_include_binaries() {
        let dirs = relay_search_dirs();
        assert!(dirs
            .iter()
            .any(|d| { d.file_name().and_then(|n| n.to_str()) == Some("binaries") }));
    }
}
