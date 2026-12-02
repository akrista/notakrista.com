use std::time::Duration;

use laravel::console::{Console, command};

use crate::models::YugiohCard;
use crate::services::ygoprodeck::sync_yugioh_cards;

/// Sync Yu-Gi-Oh card details and prices with YGOPRODeck.
#[command("yugioh:sync-cards")]
pub async fn sync_yugioh_cards_command(console: &mut Console) -> laravel::Result<()> {
    console.info("Fetching Yu-Gi-Oh cards from the database...");

    let cards = YugiohCard::query()
        .filter(YugiohCard::deleted_at.is_null())
        .get()
        .await?;

    if cards.is_empty() {
        console.warn("No Yu-Gi-Oh cards found in the database.");
        return Ok(());
    }

    console.info(format!("Syncing {} cards with YGOPRODeck...", cards.len()));
    let updated = sync_yugioh_cards(cards, Duration::from_millis(150)).await?;
    console.info(format!("Sync completed successfully ({} updated).", updated));

    Ok(())
}
