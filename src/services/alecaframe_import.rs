use std::collections::HashMap;

use laravel::db::{self, Json, col, values};
use laravel::model::{create, update};
use serde_json::{Map, Value, json};

use crate::models::{WarframeAccount, WarframeItem};
use crate::services::alecaframe_parser::parse_alecaframe_bytes;

const ITEM_CATEGORY_MAPPINGS: &[(&str, &str)] = &[
    ("Suits", "Warframe"),
    ("SpaceSuits", "Archwing"),
    ("MechSuits", "Nechramech"),
    ("LongGuns", "Primary"),
    ("Pistols", "Secondary"),
    ("Melee", "Melee"),
    ("SpaceGuns", "ArchWeapon"),
    ("SpaceMelee", "ArchWeapon"),
    ("Sentinels", "Companion"),
    ("KubrowPet", "Companion"),
    ("Upgrades", "Mod"),
    ("RawMods", "Mod"),
    ("RivenMods", "Riven"),
    ("SpecialMods", "Riven"),
    ("LevelKeys", "Relic"),
    ("FlavourItems", "Cosmetic"),
    ("Consumables", "Resource"),
    ("Drones", "Gear"),
];

pub async fn import_alecaframe_payload(
    file_bytes: &[u8],
    user_id: Option<i64>,
    account_name: &str,
) -> laravel::Result<WarframeAccount> {
    let parsed = parse_alecaframe_bytes(file_bytes).unwrap_or_default();
    let account_name_owned = account_name.to_string();

    db::transaction(async |_tx| {
        let existing = if let Some(uid) = user_id {
            WarframeAccount::query()
                .filter(WarframeAccount::user_id.eq(uid))
                .first()
                .await?
        } else {
            WarframeAccount::query()
                .filter(WarframeAccount::account_name.eq(account_name_owned.as_str()))
                .first()
                .await?
        };

        let active_avatar = parsed
            .get("ActiveAvatarImageType")
            .and_then(Value::as_str)
            .map(ToString::to_string);
        let credits = extract_i64(&parsed, "RegularCredits");
        let platinum = extract_i64(&parsed, "PremiumCredits");
        let void_traces = extract_i32(&parsed, "VoidTraces")
            .or_else(|| extract_i32(&parsed, "Traces"))
            .unwrap_or(0);
        let endo = extract_i32(&parsed, "Endo").unwrap_or(0);
        let mastery_rank = extract_mastery_rank(&parsed);
        let boosters = Json(
            parsed
                .get("Boosters")
                .cloned()
                .unwrap_or_else(|| Value::Array(Vec::new())),
        );
        let imported_at = laravel::now().timestamp();

        let mut account = if let Some(mut acc) = existing {
            update!(acc {
                user_id: user_id,
                account_name: account_name_owned.clone(),
                active_avatar: active_avatar,
                credits: credits,
                platinum: platinum,
                void_traces: void_traces,
                endo: endo,
                mastery_rank: mastery_rank,
                boosters: Some(boosters),
                last_imported_at: Some(imported_at),
            })
            .await?;
            acc
        } else {
            create!(WarframeAccount {
                user_id: user_id,
                account_name: account_name_owned.clone(),
                active_avatar: active_avatar,
                credits: credits,
                platinum: platinum,
                void_traces: void_traces,
                endo: endo,
                mastery_rank: mastery_rank,
                boosters: Some(boosters),
                last_imported_at: Some(imported_at),
            })
            .await?
        };

        db::table("warframe_user_items")
            .filter(col("warframe_account_id").eq(account.id))
            .delete()
            .await?;

        let catalog_items = WarframeItem::query().get().await?;
        let catalog_by_unique: HashMap<String, i64> = catalog_items
            .into_iter()
            .map(|item| (item.unique_name, item.id))
            .collect();

        let now = laravel::now();
        let mut pending_rows = Vec::new();
        let mut total_warframes = 0_i32;
        let mut total_weapons = 0_i32;
        let mut total_mods = 0_i32;
        let mut total_relics = 0_i32;

        for &(json_key, category) in ITEM_CATEGORY_MAPPINGS {
            let Some(Value::Array(entries)) = parsed.get(json_key) else {
                continue;
            };

            for entry_val in entries {
                let Some(entry) = entry_val.as_object() else {
                    continue;
                };
                let Some(item_type) = entry.get("ItemType").and_then(Value::as_str) else {
                    continue;
                };

                let catalog_id = catalog_by_unique.get(item_type).copied();
                let xp = extract_i64(entry, "XP");
                let level = calculate_level(category, xp);
                let formas = extract_i32(entry, "Features").unwrap_or(0);
                let count = extract_i32(entry, "ItemCount").unwrap_or(1);
                let refinement = extract_refinement(category, entry);
                let fusion_rank = extract_i32(entry, "Rank");
                let max_fusion_rank = extract_i32(entry, "FusionLimit");
                let riven_stats = extract_riven_stats(category, entry).map(Json);
                let item_data = Json(Value::Object(entry.clone()));

                match category {
                    "Warframe" | "Archwing" | "Nechramech" => total_warframes += 1,
                    "Primary" | "Secondary" | "Melee" | "ArchWeapon" => total_weapons += 1,
                    "Mod" | "Riven" => total_mods += 1,
                    "Relic" => total_relics += count,
                    _ => {}
                }

                pending_rows.push(values! {
                    warframe_account_id: account.id,
                    warframe_item_id: catalog_id,
                    item_type: item_type.to_string(),
                    category: category.to_string(),
                    xp: xp,
                    level: level,
                    formas: formas,
                    refinement: refinement,
                    fusion_rank: fusion_rank,
                    max_fusion_rank: max_fusion_rank,
                    riven_stats: riven_stats,
                    item_count: count,
                    item_data: Some(item_data),
                    created_at: now.clone(),
                    updated_at: now.clone(),
                });

                if pending_rows.len() >= 100 {
                    let batch = std::mem::take(&mut pending_rows);
                    db::table("warframe_user_items").insert(batch).await?;
                }
            }
        }

        if !pending_rows.is_empty() {
            db::table("warframe_user_items").insert(pending_rows).await?;
        }

        update!(account {
            total_warframes: total_warframes,
            total_weapons: total_weapons,
            total_mods: total_mods,
            total_relics: total_relics,
        })
        .await?;

        Ok(account)
    })
    .await
}

fn extract_i64(map: &Map<String, Value>, key: &str) -> i64 {
    map.get(key)
        .and_then(|v| {
            v.as_i64()
                .or_else(|| v.as_f64().map(|f| f as i64))
                .or_else(|| v.as_str().and_then(|s| s.parse::<i64>().ok()))
        })
        .unwrap_or(0)
}

fn extract_i32(map: &Map<String, Value>, key: &str) -> Option<i32> {
    map.get(key).and_then(|v| {
        v.as_i64()
            .map(|n| n as i32)
            .or_else(|| v.as_f64().map(|f| f as i32))
            .or_else(|| v.as_str().and_then(|s| s.parse::<i32>().ok()))
    })
}

fn extract_mastery_rank(parsed: &Map<String, Value>) -> i32 {
    for key in ["MasteryRank", "PlayerRank", "PlayerLevel", "Rank"] {
        if let Some(val) = extract_i32(parsed, key) {
            return val;
        }
    }
    if let Some(info) = parsed.get("AccountInfo").and_then(Value::as_object) {
        if let Some(val) = extract_i32(info, "MasteryRank") {
            return val;
        }
        if let Some(val) = extract_i32(info, "PlayerRank") {
            return val;
        }
    }
    if let Some(player) = parsed.get("Player").and_then(Value::as_object)
        && let Some(val) = extract_i32(player, "Rank")
    {
        return val;
    }

    0
}

fn extract_refinement(category: &str, entry: &Map<String, Value>) -> Option<String> {
    if category != "Relic" {
        return None;
    }

    let rank = extract_i32(entry, "Rank").unwrap_or(0);
    let label = match rank {
        1 => "Exceptional",
        2 => "Flawless",
        3 => "Radiant",
        _ => "Intact",
    };

    Some(label.to_string())
}

fn extract_riven_stats(category: &str, entry: &Map<String, Value>) -> Option<Value> {
    if category != "Riven" {
        return None;
    }

    let name = entry
        .get("ItemName")
        .or_else(|| entry.get("Name"))
        .cloned()
        .unwrap_or(Value::Null);
    let rerolls = extract_i32(entry, "Rerolls").unwrap_or(0);
    let mastery_req = extract_i32(entry, "MasteryReq").unwrap_or(8);
    let attributes = entry
        .get("Buffs")
        .or_else(|| entry.get("Stats"))
        .cloned()
        .unwrap_or_else(|| Value::Array(Vec::new()));

    Some(json!({
        "name": name,
        "rerolls": rerolls,
        "mastery_req": mastery_req,
        "attributes": attributes,
    }))
}

pub fn calculate_level(category: &str, xp: i64) -> i32 {
    if matches!(
        category,
        "Warframe" | "Archwing" | "Nechramech" | "Primary" | "Secondary" | "Melee" | "ArchWeapon" | "Companion"
    ) {
        if xp >= 300_000 {
            return 30;
        }
        if xp <= 0 {
            return 0;
        }

        let computed = ((xp as f64) / 333.33).sqrt().floor() as i32;
        return computed.min(30);
    }

    0
}
