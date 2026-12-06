use std::os::unix::process::CommandExt;
use std::process::{Command, ExitCode};

use app::services::runtime_probes::{probe_local_http_up, probe_pid1_cmdline};

// mimalloc handles a server's many small, short-lived allocations across threads faster than the system allocator.
#[global_allocator]
static GLOBAL: mimalloc::MiMalloc = mimalloc::MiMalloc;

fn exec_subcommand(subargs: &[&str]) -> ExitCode {
    let Ok(exe) = std::env::current_exe() else {
        eprintln!("failed to resolve current executable path");
        return ExitCode::FAILURE;
    };
    let err = Command::new(exe).args(subargs).exec();
    eprintln!("failed to exec {:?}: {err}", subargs);
    ExitCode::FAILURE
}

fn run_startup_migrations() -> bool {
    let Ok(exe) = std::env::current_exe() else {
        eprintln!("failed to resolve current executable path for migrations");
        return false;
    };
    match Command::new(exe).args(["migrate", "--force"]).status() {
        Ok(status) => status.success(),
        Err(err) => {
            eprintln!("failed to run startup migrations: {err}");
            false
        }
    }
}

fn main() -> ExitCode {
    let args: Vec<String> = std::env::args().collect();

    if args.get(1).map(String::as_str) == Some("--probe-http") {
        let port: u16 = std::env::var("SERVER_PORT")
            .ok()
            .and_then(|raw| raw.parse().ok())
            .unwrap_or(8000);
        return if probe_local_http_up(port) {
            ExitCode::SUCCESS
        } else {
            ExitCode::FAILURE
        };
    }

    if args.get(1).map(String::as_str) == Some("--probe-proc") {
        let Some(needle) = args.get(2).filter(|s| !s.is_empty()) else {
            return ExitCode::FAILURE;
        };
        return if probe_pid1_cmdline(needle) {
            ExitCode::SUCCESS
        } else {
            ExitCode::FAILURE
        };
    }

    if args.len() == 1 {
        match std::env::var("CONTAINER_MODE").as_deref() {
            Ok("queue") => return exec_subcommand(&["queue:work"]),
            Ok("scheduler") => return exec_subcommand(&["schedule:work"]),
            _ => {
                let auto_migrate =
                    std::env::var("AUTO_MIGRATE").is_ok_and(|val| val.eq_ignore_ascii_case("true") || val == "1");
                if auto_migrate && !run_startup_migrations() {
                    return ExitCode::FAILURE;
                }
            }
        }
    }

    app::configure().run()
}
