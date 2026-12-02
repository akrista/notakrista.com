use std::time::Duration;

use laravel::http::client;
use laravel::model::update;
use laravel::numeric::Decimal;
use serde_json::{Value, json};

use crate::models::MtgCard;

pub async fn sync_mtg_cards(cards: Vec<MtgCard>) -> laravel::Result<usize> {
    if cards.is_empty() {
        return Ok(0);
    }

    let mut updated_count = 0_usize;

    for (chunk_idx, chunk) in cards.chunks(75).enumerate() {
        if chunk_idx > 0 {
            tokio::time::sleep(Duration::from_millis(500)).await;
        }

        let identifiers: Vec<Value> = chunk
            .iter()
            .map(|card| {
                json!({
                    "set": card.set_code.to_lowercase(),
                    "collector_number": card.number,
                })
            })
            .collect();

        let response = client::post("https://api.scryfall.com/cards/collection")
            .header("User-Agent", "notakrista.com MTG Tracker/1.0 (contact@notakrista.com)")
            .accept_json()
            .json(json!({ "identifiers": identifiers }))
            .await?;

        if response.failed() {
            continue;
        }

        let Ok(payload) = response.json::<Value>() else {
            continue;
        };

        let Some(data) = payload.get("data").and_then(Value::as_array) else {
            continue;
        };

        for card_data in data {
            let Some(set) = card_data.get("set").and_then(Value::as_str) else {
                continue;
            };
            let Some(collector_number) = card_data.get("collector_number").and_then(Value::as_str) else {
                continue;
            };

            let image_url = card_data
                .pointer("/image_uris/normal")
                .and_then(Value::as_str)
                .or_else(|| {
                    card_data
                        .pointer("/card_faces/0/image_uris/normal")
                        .and_then(Value::as_str)
                })
                .map(ToString::to_string);

            let price = card_data
                .pointer("/prices/usd")
                .and_then(Value::as_str)
                .and_then(|s| s.parse::<Decimal>().ok());

            let name = card_data.get("name").and_then(Value::as_str).map(ToString::to_string);
            let type_line = card_data
                .get("type_line")
                .and_then(Value::as_str)
                .map(ToString::to_string);
            let mana_cost = card_data
                .get("mana_cost")
                .and_then(Value::as_str)
                .map(ToString::to_string);
            let rarity = card_data.get("rarity").and_then(Value::as_str).map(ToString::to_string);
            let scryfall_id = card_data.get("id").and_then(Value::as_str).map(ToString::to_string);

            for local in chunk {
                if local.set_code.eq_ignore_ascii_case(set) && local.number == collector_number {
                    let mut mutable_card = local.clone();
                    update!(mutable_card {
                        name: name.clone(),
                        type_line: type_line.clone(),
                        mana_cost: mana_cost.clone(),
                        rarity: rarity.clone(),
                        price: price.clone(),
                        image_url: image_url.clone(),
                        scryfall_id: scryfall_id.clone(),
                    })
                    .await?;
                    updated_count += 1;
                }
            }
        }
    }

    Ok(updated_count)
}
