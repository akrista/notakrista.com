use laravel::console::{Console, command};

use crate::models::MtgCard;
use crate::services::scryfall::sync_mtg_cards;

/// Sync MTG card details and prices with Scryfall.
#[command("mtg:sync-cards")]
pub async fn sync_mtg_cards_command(console: &mut Console) -> laravel::Result<()> {
    console.info("Fetching MTG cards from the database...");

    let cards = MtgCard::query().filter(MtgCard::deleted_at.is_null()).get().await?;

    if cards.is_empty() {
        console.warn("No MTG cards found in the database.");
        return Ok(());
    }

    console.info(format!("Syncing {} cards with Scryfall...", cards.len()));
    let updated = sync_mtg_cards(cards).await?;
    console.info(format!("Sync completed successfully ({} updated).", updated));

    Ok(())
}
