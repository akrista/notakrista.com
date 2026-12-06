use laravel::console::{Console, command};

use crate::services::live_stats::sync_live_stats;

/// Sync public WakaTime, GitHub, and Steam telemetry into the application cache.
#[command("stats:sync")]
pub async fn sync_stats_command(console: &mut Console) -> laravel::Result<()> {
    console.info("Syncing WakaTime, GitHub, and Steam telemetry...");
    let snapshot = sync_live_stats().await?;
    console.info(format!(
        "Synced stats: WakaTime={}, GitHub repos={}, Steam LVL {}",
        snapshot.wakatime_total_hours, snapshot.github_public_repos, snapshot.steam_level
    ));

    Ok(())
}
