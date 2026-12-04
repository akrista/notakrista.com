use std::collections::HashMap;

use laravel::inertia::{self, Page, props};
use serde::{Serialize, Serializer};

use crate::models::{Category, Item, LanguageLine};

#[derive(Clone, Debug, Serialize)]
pub struct CategoryDto {
    pub id: String,
    pub slug: String,
    pub name: String,
    pub name_es: String,
    pub icon: Option<String>,
    pub color_token: Option<String>,
    pub position: i32,
}

#[derive(Clone, Debug, Serialize)]
pub struct ItemDto {
    pub id: String,
    pub slug: String,
    pub name: String,
    pub name_es: String,
    pub desc: String,
    pub desc_es: String,
    #[serde(rename = "type")]
    pub item_type: String,
    pub type_es: String,
    pub rarity: String,
    pub category: Option<CategoryDto>,
    pub loadout: Option<String>,
    pub equipment_slot: Option<String>,
    pub icon: Option<String>,
    pub image_url: Option<String>,
    pub stats: Vec<String>,
    pub position: i32,
}

#[derive(Clone, Debug)]
pub struct OrderedMap<V>(pub Vec<(String, V)>);

impl<V: Serialize> Serialize for OrderedMap<V> {
    fn serialize<S: Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        serializer.collect_map(self.0.iter().map(|(k, v)| (k, v)))
    }
}

pub async fn load_item_dtos(only_equipped: bool) -> laravel::Result<Vec<(Item, ItemDto)>> {
    let items = if only_equipped {
        Item::query()
            .filter(Item::deleted_at.is_null() & Item::loadout.is_not_null() & Item::equipment_slot.is_not_null())
            .order_by(Item::position.asc())
            .get()
            .await?
    } else {
        Item::query().filter(Item::deleted_at.is_null()).get().await?
    };

    if items.is_empty() {
        return Ok(Vec::new());
    }

    let categories = Category::query().filter(Category::deleted_at.is_null()).get().await?;
    let category_lines = LanguageLine::group_map(LanguageLine::CATEGORIES_GROUP).await;
    let item_lines = LanguageLine::group_map(LanguageLine::ITEMS_GROUP).await;

    let categories_by_id: HashMap<String, CategoryDto> = categories
        .into_iter()
        .map(|cat| {
            let name_en = cat.name_from_map(&category_lines, "en");
            let name_es_raw = cat.name_from_map(&category_lines, "es");
            let name_es = if name_es_raw.is_empty() {
                name_en.clone()
            } else {
                name_es_raw
            };
            (
                cat.id.clone(),
                CategoryDto {
                    id: cat.id,
                    slug: cat.slug,
                    name: name_en,
                    name_es,
                    icon: cat.icon,
                    color_token: cat.color_token,
                    position: cat.position,
                },
            )
        })
        .collect();

    let mut resolved = Vec::with_capacity(items.len());
    for item in items {
        let name_en = item.resolve_field_from_map(&item_lines, "name", "en");
        let name_es_raw = item.resolve_field_from_map(&item_lines, "name", "es");
        let desc_en = item.resolve_field_from_map(&item_lines, "desc", "en");
        let desc_es_raw = item.resolve_field_from_map(&item_lines, "desc", "es");
        let type_en = item.resolve_field_from_map(&item_lines, "type", "en");
        let type_es_raw = item.resolve_field_from_map(&item_lines, "type", "es");

        let category_dto = item
            .category_id
            .as_ref()
            .and_then(|cid| categories_by_id.get(cid).cloned());

        let formatted_type = if type_es_raw.is_empty() || type_es_raw == type_en {
            type_en.clone()
        } else {
            format!("{type_en} / {type_es_raw}")
        };

        let dto = ItemDto {
            id: item.id.clone(),
            slug: item.slug.clone(),
            name: name_en.clone(),
            name_es: if name_es_raw.is_empty() { name_en } else { name_es_raw },
            desc: desc_en.clone(),
            desc_es: if desc_es_raw.is_empty() { desc_en } else { desc_es_raw },
            item_type: formatted_type,
            type_es: if type_es_raw.is_empty() { type_en } else { type_es_raw },
            rarity: item.rarity.label().to_string(),
            category: category_dto,
            loadout: item.loadout.map(|l| l.as_str().to_string()),
            equipment_slot: item.equipment_slot.map(|s| s.as_str().to_string()),
            icon: item.icon.clone(),
            image_url: crate::services::media_uploads::resolve_public_media_url(item.image_url.as_deref()),
            stats: item.stat_list(),
            position: item.position,
        };

        resolved.push((item, dto));
    }

    Ok(resolved)
}

pub async fn show() -> laravel::Result<Page> {
    let equipped = load_item_dtos(true).await?;
    let mut entries = Vec::with_capacity(equipped.len());

    for (item, dto) in equipped {
        if let Some(slot_key) = item.composite_slot_key() {
            entries.push((slot_key, dto));
        }
    }

    let initial_slot = entries.first().map(|(key, _)| key.clone());

    Ok(inertia::render(
        "Character",
        props! {
            items => OrderedMap(entries),
            initialSlot => initial_slot,
        },
    ))
}
