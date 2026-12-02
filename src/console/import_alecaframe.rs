use std::path::PathBuf;

use laravel::console::{Console, command};

use crate::services::alecaframe_import::import_alecaframe_payload;

/// Import an AlecaFrame lastData.dat export into warframe_accounts and warframe_user_items.
#[command("warframe:import-alecaframe")]
pub async fn import_alecaframe_command(
    /// Path to the encrypted AlecaFrame lastData.dat file.
    path: PathBuf,
    /// Account display name for the public profile.
    #[arg(long, default_value = "akrista")]
    account_name: String,
    console: &mut Console,
) -> laravel::Result<()> {
    let bytes = tokio::fs::read(&path).await?;
    let account = import_alecaframe_payload(&bytes, None, &account_name).await?;

    console.info(format!(
        "Imported Warframe account \"{}\" (MR {}, {} frames, {} weapons, {} mods, {} relics).",
        account.account_name,
        account.mastery_rank,
        account.total_warframes,
        account.total_weapons,
        account.total_mods,
        account.total_relics,
    ));

    Ok(())
}
