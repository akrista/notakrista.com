use std::collections::HashMap;

use laravel::inertia::{self, Page, props};
use laravel::time::Timestamp;
use serde::Serialize;
use serde_json::Value;

use crate::http::handlers::character::{OrderedMap, load_item_dtos};
use crate::models::{MtgCard, WarframeAccount, WarframeItem, WarframeUserItem, YugiohCard};

#[derive(Clone, Debug, Serialize)]
pub struct MtgCardDto {
    pub id: String,
    pub name: Option<String>,
    pub set: String,
    pub number: String,
    pub quantity: i32,
    pub mana_cost: Option<String>,
    pub mana_cost_html: Option<String>,
    pub mana_pips: Vec<String>,
    pub type_line: Option<String>,
    pub rarity: Option<String>,
    pub price: Option<String>,
    pub image_url: Option<String>,
    pub is_sold: bool,
}

#[derive(Clone, Debug, Serialize)]
pub struct YugiohCardDto {
    pub id: String,
    pub name: Option<String>,
    pub setcode: String,
    pub quantity: i32,
    #[serde(rename = "type")]
    pub card_type: Option<String>,
    pub frame_type: Option<String>,
    pub rarity: Option<String>,
    pub price: Option<String>,
    pub card_price: Option<String>,
    pub image_url: Option<String>,
    pub ygoprodeck_id: Option<i64>,
    pub is_sold: bool,
}

#[derive(Clone, Debug, Serialize)]
pub struct WarframeUserItemDto {
    pub id: i64,
    pub item_type: String,
    pub category: String,
    pub xp: i64,
    pub level: i32,
    pub formas: i32,
    pub refinement: Option<String>,
    pub fusion_rank: Option<i32>,
    pub max_fusion_rank: Option<i32>,
    pub riven_stats: Option<Value>,
    pub item_count: i32,
    pub name: String,
    pub description: Option<String>,
    pub image_url: Option<String>,
    pub relic_era: Option<String>,
}

#[derive(Clone, Debug, Serialize)]
pub struct WarframeAccountDto {
    pub id: i64,
    pub account_name: String,
    pub active_avatar: Option<String>,
    pub mastery_rank: i32,
    pub credits: i64,
    pub platinum: i64,
    pub void_traces: i32,
    pub endo: i32,
    pub total_warframes: i32,
    pub total_weapons: i32,
    pub total_mods: i32,
    pub total_relics: i32,
    pub boosters: Value,
    pub last_imported_at: Option<String>,
    pub last_imported_human: Option<String>,
    pub last_imported_human_es: Option<String>,
    pub items: Vec<WarframeUserItemDto>,
}

pub async fn show() -> laravel::Result<Page> {
    let mut item_pairs = load_item_dtos(false).await?;
    item_pairs.sort_by(|(_, a), (_, b)| {
        let cat_a = a.category.as_ref().map(|c| c.position).unwrap_or(0);
        let cat_b = b.category.as_ref().map(|c| c.position).unwrap_or(0);
        (cat_a, a.position, &a.slug).cmp(&(cat_b, b.position, &b.slug))
    });

    let ordered_items: Vec<_> = item_pairs.into_iter().map(|(_, dto)| (dto.slug.clone(), dto)).collect();
    let initial_item_id = ordered_items.first().map(|(slug, _)| slug.clone());

    let mtg_rows = MtgCard::query()
        .filter(MtgCard::deleted_at.is_null())
        .order_by(MtgCard::name.asc())
        .order_by(MtgCard::set_code.asc())
        .order_by(MtgCard::number.asc())
        .get()
        .await?;

    let mtg_cards: Vec<MtgCardDto> = mtg_rows
        .into_iter()
        .map(|card| {
            let mana_cost_html = MtgCard::format_mana_cost_html(card.mana_cost.as_deref());
            let mana_pips = MtgCard::parse_mana_pips(card.mana_cost.as_deref());
            MtgCardDto {
                id: card.id,
                name: card.name,
                set: card.set_code,
                number: card.number,
                quantity: card.quantity,
                mana_cost: card.mana_cost,
                mana_cost_html,
                mana_pips,
                type_line: card.type_line,
                rarity: card.rarity,
                price: card.price.map(|d| d.with_scale(2).to_string()),
                image_url: card.image_url,
                is_sold: card.is_sold,
            }
        })
        .collect();

    let ygo_rows = YugiohCard::query()
        .filter(YugiohCard::deleted_at.is_null())
        .order_by(YugiohCard::name.asc())
        .order_by(YugiohCard::setcode.asc())
        .get()
        .await?;

    let yugioh_cards: Vec<YugiohCardDto> = ygo_rows
        .into_iter()
        .map(|card| {
            let resolved_img = card.resolved_image_url();
            YugiohCardDto {
                id: card.id,
                name: card.name,
                setcode: card.setcode,
                quantity: card.quantity,
                card_type: card.card_type,
                frame_type: card.frame_type,
                rarity: card.rarity,
                price: card.price.map(|d| d.with_scale(2).to_string()),
                card_price: card.card_price.map(|d| d.with_scale(2).to_string()),
                image_url: resolved_img,
                ygoprodeck_id: card.ygoprodeck_id,
                is_sold: card.is_sold,
            }
        })
        .collect();

    let warframe_data = load_warframe_account_dto().await?;

    Ok(inertia::render(
        "Inventory",
        props! {
            items => OrderedMap(ordered_items),
            initialItemId => initial_item_id,
            mtgCards => mtg_cards,
            yugiohCards => yugioh_cards,
            warframeData => warframe_data,
        },
    ))
}

async fn load_warframe_account_dto() -> laravel::Result<Option<WarframeAccountDto>> {
    let Some(account) = WarframeAccount::query()
        .order_by(WarframeAccount::id.asc())
        .first()
        .await?
    else {
        return Ok(None);
    };

    let user_items = WarframeUserItem::query()
        .filter(WarframeUserItem::warframe_account_id.eq(account.id))
        .order_by(WarframeUserItem::id.asc())
        .get()
        .await?;

    let catalog_ids: Vec<i64> = user_items.iter().filter_map(|item| item.warframe_item_id).collect();

    let catalog_by_id: HashMap<i64, WarframeItem> = if catalog_ids.is_empty() {
        HashMap::new()
    } else {
        WarframeItem::query()
            .filter(WarframeItem::id.is_in(&catalog_ids))
            .get()
            .await?
            .into_iter()
            .map(|row| (row.id, row))
            .collect()
    };

    let items: Vec<WarframeUserItemDto> = user_items
        .into_iter()
        .map(|item| {
            let catalog = item.warframe_item_id.and_then(|cid| catalog_by_id.get(&cid));
            let name = catalog.map(|c| c.name.clone()).unwrap_or_else(|| item.fallback_name());
            let description = catalog.and_then(|c| c.description.clone());
            let image_url = catalog.and_then(WarframeItem::cdn_image_url);
            let relic_era = catalog.and_then(|c| c.relic_era.clone());

            WarframeUserItemDto {
                id: item.id,
                item_type: item.item_type,
                category: item.category,
                xp: item.xp,
                level: item.level,
                formas: item.formas,
                refinement: item.refinement,
                fusion_rank: item.fusion_rank,
                max_fusion_rank: item.max_fusion_rank,
                riven_stats: item.riven_stats.map(|j| j.0),
                item_count: item.item_count,
                name,
                description,
                image_url,
                relic_era,
            }
        })
        .collect();

    let (last_iso, last_human_en, last_human_es) = match account.last_imported_at {
        Some(ts) => {
            let (en, es) = humanize_timestamp(ts);
            (Some(ts.to_string()), Some(en), Some(es))
        }
        None => (None, None, None),
    };

    Ok(Some(WarframeAccountDto {
        id: account.id,
        account_name: account.account_name,
        active_avatar: account.active_avatar,
        mastery_rank: account.mastery_rank,
        credits: account.credits,
        platinum: account.platinum,
        void_traces: account.void_traces,
        endo: account.endo,
        total_warframes: account.total_warframes,
        total_weapons: account.total_weapons,
        total_mods: account.total_mods,
        total_relics: account.total_relics,
        boosters: account
            .boosters
            .map(|j| j.0)
            .unwrap_or_else(|| Value::Array(Vec::new())),
        last_imported_at: last_iso,
        last_imported_human: last_human_en,
        last_imported_human_es: last_human_es,
        items,
    }))
}

fn humanize_timestamp(ts: Timestamp) -> (String, String) {
    let now_secs = laravel::now().timestamp().as_second();
    let target_secs = ts.as_second();
    let diff = now_secs - target_secs;

    if diff < 60 {
        return ("just now".to_string(), "justo ahora".to_string());
    }
    let mins = diff / 60;
    if mins < 60 {
        let en = if mins == 1 {
            "1 minute ago".to_string()
        } else {
            format!("{mins} minutes ago")
        };
        let es = if mins == 1 {
            "hace 1 minuto".to_string()
        } else {
            format!("hace {mins} minutos")
        };
        return (en, es);
    }
    let hours = mins / 60;
    if hours < 24 {
        let en = if hours == 1 {
            "1 hour ago".to_string()
        } else {
            format!("{hours} hours ago")
        };
        let es = if hours == 1 {
            "hace 1 hora".to_string()
        } else {
            format!("hace {hours} horas")
        };
        return (en, es);
    }
    let days = hours / 24;
    if days < 30 {
        let en = if days == 1 {
            "1 day ago".to_string()
        } else {
            format!("{days} days ago")
        };
        let es = if days == 1 {
            "hace 1 día".to_string()
        } else {
            format!("hace {days} días")
        };
        return (en, es);
    }
    let months = days / 30;
    if months < 12 {
        let en = if months == 1 {
            "1 month ago".to_string()
        } else {
            format!("{months} months ago")
        };
        let es = if months == 1 {
            "hace 1 mes".to_string()
        } else {
            format!("hace {months} meses")
        };
        return (en, es);
    }
    let years = days / 365;
    let en = if years <= 1 {
        "1 year ago".to_string()
    } else {
        format!("{years} years ago")
    };
    let es = if years <= 1 {
        "hace 1 año".to_string()
    } else {
        format!("hace {years} años")
    };
    (en, es)
}
