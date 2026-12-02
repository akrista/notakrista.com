use std::time::Duration;

use laravel::http::client;
use laravel::model::update;
use laravel::numeric::Decimal;
use laravel::storage;
use serde_json::{Value, json};
use tracing::warn;

use crate::models::YugiohCard;

pub async fn sync_yugioh_cards(cards: Vec<YugiohCard>, rate_limit_delay: Duration) -> laravel::Result<usize> {
    if cards.is_empty() {
        return Ok(0);
    }

    let mut updated_count = 0_usize;

    for (idx, mut card) in cards.into_iter().enumerate() {
        if idx > 0 && !rate_limit_delay.is_zero() {
            tokio::time::sleep(rate_limit_delay).await;
        }

        let normalized_setcode = card.setcode.trim().to_uppercase();

        let print_res = match client::get("https://db.ygoprodeck.com/api/v7/cardsetsinfo.php")
            .header(
                "User-Agent",
                "notakrista.com Yugioh Tracker/1.0 (contact@notakrista.com)",
            )
            .accept_json()
            .query([("setcode", normalized_setcode.as_str())])
            .await
        {
            Ok(res) => res,
            Err(err) => {
                warn!(
                    "Failed to fetch YGOPRODeck print info for {}: {}",
                    normalized_setcode, err
                );
                continue;
            }
        };

        if print_res.failed() {
            continue;
        }

        let Ok(print_data) = print_res.json::<Value>() else {
            continue;
        };

        let name = print_data.get("name").and_then(Value::as_str).map(ToString::to_string);
        let rarity = print_data
            .get("set_rarity")
            .and_then(Value::as_str)
            .map(ToString::to_string);
        let price = print_data.get("set_price").and_then(|v| {
            v.as_str()
                .and_then(|s| s.parse::<Decimal>().ok())
                .or_else(|| v.as_f64().and_then(|f| format!("{f:.2}").parse::<Decimal>().ok()))
        });
        let ygoprodeck_id = print_data
            .get("id")
            .and_then(|v| v.as_i64().or_else(|| v.as_str().and_then(|s| s.parse::<i64>().ok())));

        let mut card_type = None;
        let mut frame_type = None;
        let mut image_url = None;
        let mut card_price = None;

        if let Some(card_id) = ygoprodeck_id {
            if !rate_limit_delay.is_zero() {
                tokio::time::sleep(rate_limit_delay).await;
            }

            if let Ok(detail_res) = client::get("https://db.ygoprodeck.com/api/v7/cardinfo.php")
                .header(
                    "User-Agent",
                    "notakrista.com Yugioh Tracker/1.0 (contact@notakrista.com)",
                )
                .accept_json()
                .query(json!({ "id": card_id }))
                .await
                && detail_res.successful()
                && let Ok(detail_payload) = detail_res.json::<Value>()
                && let Some(detail) = detail_payload.pointer("/data/0")
            {
                card_type = detail
                    .get("type")
                    .and_then(Value::as_str)
                    .or_else(|| detail.get("humanReadableCardType").and_then(Value::as_str))
                    .map(ToString::to_string);
                frame_type = detail.get("frameType").and_then(Value::as_str).map(ToString::to_string);
                card_price = detail
                    .pointer("/card_prices/0/tcgplayer_price")
                    .and_then(Value::as_str)
                    .and_then(|s| s.parse::<Decimal>().ok());

                if let Some(remote_url) = detail.pointer("/card_images/0/image_url").and_then(Value::as_str) {
                    let filename = format!("yugioh/cards/{card_id}.jpg");
                    image_url = Some(cache_yugioh_image(&filename, remote_url).await);
                }
            }
        }

        update!(card {
            setcode: normalized_setcode,
            name: name,
            rarity: rarity,
            price: price,
            card_price: card_price,
            ygoprodeck_id: ygoprodeck_id,
            card_type: card_type,
            frame_type: frame_type,
            image_url: image_url,
        })
        .await?;

        updated_count += 1;
    }

    Ok(updated_count)
}

async fn cache_yugioh_image(filename: &str, remote_url: &str) -> String {
    let Ok(public_disk) = storage::disk("public") else {
        return remote_url.to_string();
    };

    if public_disk.exists(filename).await.unwrap_or(false) {
        return filename.to_string();
    }

    if let Ok(img_res) = client::get(remote_url)
        .header(
            "User-Agent",
            "notakrista.com Yugioh Tracker/1.0 (contact@notakrista.com)",
        )
        .await
        && img_res.successful()
        && public_disk.put(filename, img_res.bytes().to_vec()).await.is_ok()
    {
        return filename.to_string();
    }

    remote_url.to_string()
}
