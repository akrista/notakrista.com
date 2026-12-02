use std::collections::HashMap;
use std::time::Duration;

use laravel::db::Json;
use laravel::http::client;
use laravel::model::{create, update};
use serde_json::{Value, json};

use crate::models::WarframeItem;

pub async fn sync_wfcd_catalog(items_override: Option<Vec<Value>>) -> laravel::Result<usize> {
    let items_data = match items_override {
        Some(list) => list,
        None => {
            let response = client::get("https://api.warframestat.us/items")
                .accept_json()
                .timeout(Duration::from_secs(60))
                .await?;

            if !response.successful() {
                return Ok(0);
            }

            response.json::<Vec<Value>>().unwrap_or_default()
        }
    };

    if items_data.is_empty() {
        return Ok(0);
    }

    let existing_items = WarframeItem::query().get().await?;
    let mut existing_by_unique: HashMap<String, WarframeItem> = existing_items
        .into_iter()
        .map(|row| (row.unique_name.clone(), row))
        .collect();

    let mut count = 0_usize;

    for raw in items_data {
        let Some(obj) = raw.as_object() else {
            continue;
        };
        let Some(unique_name) = obj.get("uniqueName").and_then(Value::as_str) else {
            continue;
        };
        let Some(name) = obj.get("name").and_then(Value::as_str) else {
            continue;
        };

        let category = obj
            .get("category")
            .and_then(Value::as_str)
            .unwrap_or("Miscellaneous")
            .to_string();
        let item_type = obj.get("type").and_then(Value::as_str).map(ToString::to_string);
        let relic_era = obj.get("relicEra").and_then(Value::as_str).map(ToString::to_string);
        let vaulted = obj.get("vaulted").and_then(Value::as_bool).unwrap_or(false);
        let tradeable = obj.get("tradable").and_then(Value::as_bool).unwrap_or(true);
        let description = obj.get("description").and_then(Value::as_str).map(ToString::to_string);
        let image_name = obj.get("imageName").and_then(Value::as_str).map(ToString::to_string);
        let stats = Json(json!({
            "health": obj.get("health").cloned().unwrap_or(Value::Null),
            "shield": obj.get("shield").cloned().unwrap_or(Value::Null),
            "armor": obj.get("armor").cloned().unwrap_or(Value::Null),
            "power": obj.get("power").cloned().unwrap_or(Value::Null),
            "productCategory": obj.get("productCategory").cloned().unwrap_or(Value::Null),
        }));

        if let Some(mut existing) = existing_by_unique.remove(unique_name) {
            update!(existing {
                name: name.to_string(),
                category: category,
                item_type: item_type,
                relic_era: relic_era,
                vaulted: vaulted,
                tradeable: tradeable,
                description: description,
                image_name: image_name,
                stats: Some(stats),
            })
            .await?;
        } else {
            create!(WarframeItem {
                unique_name: unique_name.to_string(),
                name: name.to_string(),
                category: category,
                item_type: item_type,
                relic_era: relic_era,
                vaulted: vaulted,
                tradeable: tradeable,
                description: description,
                image_name: image_name,
                stats: Some(stats),
            })
            .await?;
        }

        count += 1;
    }

    Ok(count)
}
