use laravel::console::{Console, command};

use crate::services::wfcd_catalog_sync::sync_wfcd_catalog;

/// Sync static Warframe item catalog from the WFCD API.
#[command("warframe:sync-catalog")]
pub async fn sync_warframe_catalog_command(console: &mut Console) -> laravel::Result<()> {
    console.info("Fetching WFCD Warframe item catalog...");
    let synced = sync_wfcd_catalog(None).await?;
    console.info(format!("Synced {} Warframe catalog items.", synced));

    Ok(())
}
