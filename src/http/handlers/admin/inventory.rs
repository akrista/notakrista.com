use std::collections::HashMap;
use std::time::Duration;

use laravel::auth::Authenticated;
use laravel::db::Json;
use laravel::http::UploadedFile;
use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::numeric::Decimal;
use laravel::prelude::*;
use laravel::validation::invalid;
use serde::Serialize;

use crate::http::handlers::character::load_item_dtos;
use crate::models::{
    Category, EquipmentSlot, IndependenciaCard, Item, ItemLoadout, ItemRarity, LanguageLine, MtgCard, User,
    WarframeAccount, YugiohCard,
};
use crate::services::alecaframe_import::import_alecaframe_payload;
use crate::services::csv_export::csv_download_response;
use crate::services::media_uploads::{resolve_public_media_url, store_uploaded_image};
use crate::services::scryfall::sync_mtg_cards;
use crate::services::wfcd_catalog_sync::sync_wfcd_catalog;
use crate::services::ygoprodeck::sync_yugioh_cards;

#[derive(Serialize)]
struct AdminCategoryRow {
    id: String,
    slug: String,
    name_en: String,
    name_es: String,
    icon: Option<String>,
    color_token: Option<String>,
    position: i32,
}

#[derive(Serialize)]
struct AdminItemRow {
    id: String,
    slug: String,
    category_id: Option<String>,
    category_name: Option<String>,
    rarity: String,
    icon: Option<String>,
    image_url: Option<String>,
    name_en: String,
    name_es: String,
    type_en: String,
    type_es: String,
    desc_en: String,
    desc_es: String,
    stats: Vec<String>,
    loadout: Option<String>,
    equipment_slot: Option<String>,
    position: i32,
}

#[laravel::input]
#[validate(authenticated)]
pub struct ItemForm {
    #[validate(required, max_length(255))]
    pub slug: String,
    pub category_id: Option<String>,
    pub rarity: ItemRarity,
    #[validate(max_length(16))]
    pub icon: Option<String>,
    pub image_url: Option<String>,
    pub image_file: Option<UploadedFile>,
    #[serde(default)]
    pub remove_image: bool,
    #[validate(required, max_length(255))]
    pub name_en: String,
    #[validate(required, max_length(255))]
    pub name_es: String,
    pub type_en: Option<String>,
    pub type_es: Option<String>,
    pub desc_en: Option<String>,
    pub desc_es: Option<String>,
    pub stats_text: Option<String>,
    pub loadout: Option<ItemLoadout>,
    pub equipment_slot: Option<EquipmentSlot>,
    #[serde(default)]
    pub position: i32,
}

#[laravel::input]
#[validate(authenticated)]
pub struct CategoryForm {
    #[validate(required, max_length(255))]
    pub slug: String,
    #[validate(max_length(16))]
    pub icon: Option<String>,
    #[validate(max_length(32))]
    pub color_token: Option<String>,
    #[serde(default)]
    pub position: i32,
    #[validate(required, max_length(255))]
    pub name_en: String,
    #[validate(required, max_length(255))]
    pub name_es: String,
}

#[laravel::input]
#[validate(authenticated)]
pub struct MtgCardForm {
    #[validate(required, max_length(10))]
    pub set: String,
    #[validate(required, max_length(10))]
    pub number: String,
    #[serde(default = "default_one")]
    pub quantity: i32,
    #[serde(default)]
    pub is_sold: bool,
    pub name: Option<String>,
    pub type_line: Option<String>,
    pub mana_cost: Option<String>,
    pub rarity: Option<String>,
    pub price: Option<String>,
    pub image_url: Option<String>,
}

#[laravel::input]
#[validate(authenticated)]
pub struct YugiohCardForm {
    #[validate(required, max_length(20))]
    pub setcode: String,
    #[serde(default = "default_one")]
    pub quantity: i32,
    #[serde(default)]
    pub is_sold: bool,
    pub name: Option<String>,
    #[serde(rename = "type")]
    pub card_type: Option<String>,
    pub frame_type: Option<String>,
    pub rarity: Option<String>,
    pub price: Option<String>,
    pub card_price: Option<String>,
    pub image_url: Option<String>,
}

#[laravel::input]
#[validate(authenticated)]
pub struct IndependenciaCardForm {
    #[validate(required, max_length(10))]
    pub deck: String,
    #[validate(required, max_length(10))]
    pub card_id: String,
    #[validate(required, max_length(255))]
    pub name: String,
    #[serde(rename = "type")]
    #[validate(required, max_length(64))]
    pub card_type: String,
    #[serde(default)]
    pub stars: i32,
    pub monster_type: Option<String>,
    pub new_monster_type: Option<String>,
    #[serde(default)]
    pub attack: i32,
    #[serde(default)]
    pub defense: i32,
    pub description: Option<String>,
    pub effect: Option<String>,
}

#[laravel::input]
#[validate(authenticated)]
pub struct WarframeProfileForm {
    #[validate(required, max_length(255))]
    pub account_name: String,
    #[serde(default)]
    pub mastery_rank: i32,
    pub active_avatar: Option<String>,
}

#[laravel::input]
#[validate(authenticated)]
pub struct AlecaFrameUploadForm {
    #[validate(required, max_kilobytes(16384))]
    pub file: UploadedFile,
    pub account_name: Option<String>,
}

fn default_one() -> i32 {
    1
}

async fn load_admin_categories() -> laravel::Result<Vec<AdminCategoryRow>> {
    let cats = Category::query()
        .filter(Category::deleted_at.is_null())
        .order_by(Category::position.asc())
        .get()
        .await?;
    let lines = LanguageLine::group_map(LanguageLine::CATEGORIES_GROUP).await;

    Ok(cats
        .into_iter()
        .map(|c| {
            let en = c.name_from_map(&lines, "en");
            let es = c.name_from_map(&lines, "es");
            AdminCategoryRow {
                id: c.id,
                slug: c.slug,
                name_en: en.clone(),
                name_es: if es.is_empty() { en } else { es },
                icon: c.icon,
                color_token: c.color_token,
                position: c.position,
            }
        })
        .collect())
}

async fn upsert_translation_line(group: &str, key: &str, en: &str, es: &str) -> laravel::Result<()> {
    let mut map = HashMap::new();
    map.insert("en".to_string(), en.trim().to_string());
    map.insert("es".to_string(), es.trim().to_string());

    if let Some(mut line) = LanguageLine::query()
        .filter(LanguageLine::group.eq(group) & LanguageLine::key.eq(key))
        .first()
        .await?
    {
        update!(line {
            text: Json(map),
            is_active: true,
        })
        .await?;
    } else {
        create!(LanguageLine {
            group: group.to_string(),
            key: key.to_string(),
            text: Json(map),
            is_active: true,
        })
        .await?;
    }

    Ok(())
}

pub async fn items_index() -> laravel::Result<Page> {
    let categories = load_admin_categories().await?;
    let item_lines = LanguageLine::group_map(LanguageLine::ITEMS_GROUP).await;
    let pairs = load_item_dtos(false).await?;

    let rows: Vec<AdminItemRow> = pairs
        .into_iter()
        .map(|(item, dto)| {
            let type_en = item.resolve_field_from_map(&item_lines, "type", "en");
            let type_es = item.resolve_field_from_map(&item_lines, "type", "es");
            AdminItemRow {
                id: item.id,
                slug: item.slug,
                category_id: item.category_id,
                category_name: dto.category.map(|c| c.name),
                rarity: item.rarity.as_str().to_string(),
                icon: item.icon,
                image_url: item.image_url,
                name_en: dto.name,
                name_es: dto.name_es,
                type_en,
                type_es,
                desc_en: dto.desc,
                desc_es: dto.desc_es,
                stats: dto.stats,
                loadout: dto.loadout,
                equipment_slot: dto.equipment_slot,
                position: item.position,
            }
        })
        .collect();

    Ok(inertia::render(
        "admin/InventoryAdmin",
        props! {
            section => "items",
            categories => categories,
            items => rows,
            mtgCards => Vec::<MtgCard>::new(),
            yugiohCards => Vec::<YugiohCard>::new(),
            independenciaCards => Vec::<IndependenciaCard>::new(),
            warframe => Option::<WarframeAccount>::None,
        },
    ))
}

pub async fn items_export_csv() -> laravel::Result<Response> {
    let item_lines = LanguageLine::group_map(LanguageLine::ITEMS_GROUP).await;
    let pairs = load_item_dtos(false).await?;

    let rows: Vec<Vec<String>> = pairs
        .into_iter()
        .map(|(item, dto)| {
            let type_en = item.resolve_field_from_map(&item_lines, "type", "en");
            let type_es = item.resolve_field_from_map(&item_lines, "type", "es");
            vec![
                item.id,
                item.slug,
                dto.category.map(|c| c.name).unwrap_or_default(),
                item.rarity.as_str().to_owned(),
                dto.loadout.unwrap_or_default(),
                dto.equipment_slot.unwrap_or_default(),
                item.position.to_string(),
                dto.name,
                dto.name_es,
                type_en,
                type_es,
                dto.desc,
                dto.desc_es,
                dto.stats.join(" | "),
                item.image_url.unwrap_or_default(),
            ]
        })
        .collect();

    Ok(csv_download_response(
        "items.csv",
        &[
            "id",
            "slug",
            "category",
            "rarity",
            "loadout",
            "equipment_slot",
            "position",
            "name_en",
            "name_es",
            "type_en",
            "type_es",
            "desc_en",
            "desc_es",
            "stats",
            "image_url",
        ],
        &rows,
    ))
}

pub async fn items_store(Valid(form): Valid<ItemForm>) -> laravel::Result<Redirect> {
    let slug = form.slug.trim().to_lowercase();
    if Item::query().filter(Item::slug.eq(&slug)).first().await?.is_some() {
        invalid!(slug => "An item with that slug already exists.");
    }

    let stats = parse_stats_lines(form.stats_text.as_deref());
    let slot = if form.loadout.is_some() {
        form.equipment_slot
    } else {
        None
    };

    let resolved_image = if let Some(ref file) = form.image_file {
        Some(store_uploaded_image(file, "items", "image_file").await?)
    } else {
        resolve_public_media_url(form.image_url.as_deref())
    };

    create!(Item {
        id: laravel::str::uuid7().to_string(),
        slug: slug.clone(),
        category_id: form.category_id.filter(|s| !s.is_empty()),
        rarity: form.rarity,
        icon: form.icon,
        image_url: resolved_image,
        stats: Some(Json(stats)),
        loadout: form.loadout,
        equipment_slot: slot,
        position: form.position,
        acquired_at: None,
    })
    .await?;

    upsert_translation_line(
        LanguageLine::ITEMS_GROUP,
        &format!("{slug}.name"),
        &form.name_en,
        &form.name_es,
    )
    .await?;
    upsert_translation_line(
        LanguageLine::ITEMS_GROUP,
        &format!("{slug}.type"),
        form.type_en.as_deref().unwrap_or(""),
        form.type_es.as_deref().unwrap_or(""),
    )
    .await?;
    upsert_translation_line(
        LanguageLine::ITEMS_GROUP,
        &format!("{slug}.desc"),
        form.desc_en.as_deref().unwrap_or(""),
        form.desc_es.as_deref().unwrap_or(""),
    )
    .await?;

    Ok(Redirect::to("/admin/items").with("status", "Item created."))
}

pub async fn items_update(Params(id): Params<String>, Valid(form): Valid<ItemForm>) -> laravel::Result<Redirect> {
    let mut item = Item::query()
        .filter(Item::id.eq(&id) & Item::deleted_at.is_null())
        .first()
        .await?
        .or_abort(404)?;

    let slug = form.slug.trim().to_lowercase();
    if Item::query()
        .filter(Item::slug.eq(&slug) & Item::id.ne(&id))
        .first()
        .await?
        .is_some()
    {
        invalid!(slug => "An item with that slug already exists.");
    }

    let stats = parse_stats_lines(form.stats_text.as_deref());
    let slot = if form.loadout.is_some() {
        form.equipment_slot
    } else {
        None
    };

    let resolved_image = if let Some(ref file) = form.image_file {
        Some(store_uploaded_image(file, "items", "image_file").await?)
    } else if form.remove_image {
        None
    } else {
        resolve_public_media_url(form.image_url.as_deref()).or_else(|| item.image_url.clone())
    };

    update!(item {
        slug: slug.clone(),
        category_id: form.category_id.filter(|s| !s.is_empty()),
        rarity: form.rarity,
        icon: form.icon,
        image_url: resolved_image,
        stats: Some(Json(stats)),
        loadout: form.loadout,
        equipment_slot: slot,
        position: form.position,
    })
    .await?;

    upsert_translation_line(
        LanguageLine::ITEMS_GROUP,
        &format!("{slug}.name"),
        &form.name_en,
        &form.name_es,
    )
    .await?;
    upsert_translation_line(
        LanguageLine::ITEMS_GROUP,
        &format!("{slug}.type"),
        form.type_en.as_deref().unwrap_or(""),
        form.type_es.as_deref().unwrap_or(""),
    )
    .await?;
    upsert_translation_line(
        LanguageLine::ITEMS_GROUP,
        &format!("{slug}.desc"),
        form.desc_en.as_deref().unwrap_or(""),
        form.desc_es.as_deref().unwrap_or(""),
    )
    .await?;

    Ok(Redirect::to("/admin/items").with("status", "Item updated."))
}

pub async fn items_destroy(Params(id): Params<String>) -> laravel::Result<Redirect> {
    let mut item = Item::query()
        .filter(Item::id.eq(&id) & Item::deleted_at.is_null())
        .first()
        .await?
        .or_abort(404)?;

    update!(item {
        deleted_at: Some(laravel::now().timestamp()),
    })
    .await?;

    Ok(Redirect::to("/admin/items").with("status", "Item deleted."))
}

pub async fn categories_index() -> laravel::Result<Page> {
    let categories = load_admin_categories().await?;

    Ok(inertia::render(
        "admin/InventoryAdmin",
        props! {
            section => "categories",
            categories => categories,
            items => Vec::<AdminItemRow>::new(),
            mtgCards => Vec::<MtgCard>::new(),
            yugiohCards => Vec::<YugiohCard>::new(),
            independenciaCards => Vec::<IndependenciaCard>::new(),
            warframe => Option::<WarframeAccount>::None,
        },
    ))
}

pub async fn categories_store(Valid(form): Valid<CategoryForm>) -> laravel::Result<Redirect> {
    let slug = form.slug.trim().to_lowercase();
    if Category::query()
        .filter(Category::slug.eq(&slug))
        .first()
        .await?
        .is_some()
    {
        invalid!(slug => "A category with that slug already exists.");
    }

    create!(Category {
        id: laravel::str::uuid7().to_string(),
        slug: slug.clone(),
        icon: form.icon,
        color_token: form.color_token,
        position: form.position,
    })
    .await?;

    upsert_translation_line(LanguageLine::CATEGORIES_GROUP, &slug, &form.name_en, &form.name_es).await?;

    Ok(Redirect::to("/admin/categories").with("status", "Category created."))
}

pub async fn categories_update(
    Params(id): Params<String>,
    Valid(form): Valid<CategoryForm>,
) -> laravel::Result<Redirect> {
    let mut cat = Category::query()
        .filter(Category::id.eq(&id) & Category::deleted_at.is_null())
        .first()
        .await?
        .or_abort(404)?;

    let slug = form.slug.trim().to_lowercase();
    if Category::query()
        .filter(Category::slug.eq(&slug) & Category::id.ne(&id))
        .first()
        .await?
        .is_some()
    {
        invalid!(slug => "A category with that slug already exists.");
    }

    update!(cat {
        slug: slug.clone(),
        icon: form.icon,
        color_token: form.color_token,
        position: form.position,
    })
    .await?;

    upsert_translation_line(LanguageLine::CATEGORIES_GROUP, &slug, &form.name_en, &form.name_es).await?;

    Ok(Redirect::to("/admin/categories").with("status", "Category updated."))
}

pub async fn categories_destroy(Params(id): Params<String>) -> laravel::Result<Redirect> {
    let mut cat = Category::query()
        .filter(Category::id.eq(&id) & Category::deleted_at.is_null())
        .first()
        .await?
        .or_abort(404)?;

    update!(cat {
        deleted_at: Some(laravel::now().timestamp()),
    })
    .await?;

    Ok(Redirect::to("/admin/categories").with("status", "Category deleted."))
}

pub async fn mtg_index() -> laravel::Result<Page> {
    let cards = MtgCard::query()
        .filter(MtgCard::deleted_at.is_null())
        .order_by(MtgCard::name.asc())
        .order_by(MtgCard::set_code.asc())
        .get()
        .await?;

    Ok(inertia::render(
        "admin/InventoryAdmin",
        props! {
            section => "mtg-cards",
            categories => Vec::<AdminCategoryRow>::new(),
            items => Vec::<AdminItemRow>::new(),
            mtgCards => cards,
            yugiohCards => Vec::<YugiohCard>::new(),
            independenciaCards => Vec::<IndependenciaCard>::new(),
            warframe => Option::<WarframeAccount>::None,
        },
    ))
}

pub async fn mtg_store(Valid(form): Valid<MtgCardForm>) -> laravel::Result<Redirect> {
    let set = form.set.trim().to_lowercase();
    let number = form.number.trim().to_string();
    let price = parse_opt_decimal(form.price.as_deref())?;

    create!(MtgCard {
        id: laravel::str::uuid7().to_string(),
        set_code: set,
        number: number,
        quantity: form.quantity.max(0),
        is_sold: form.is_sold,
        name: form.name,
        type_line: form.type_line,
        mana_cost: form.mana_cost,
        rarity: form.rarity,
        price: price,
        image_url: form.image_url,
        scryfall_id: None,
    })
    .await?;

    Ok(Redirect::to("/admin/mtg-cards").with("status", "MTG card added."))
}

pub async fn mtg_update(Params(id): Params<String>, Valid(form): Valid<MtgCardForm>) -> laravel::Result<Redirect> {
    let mut card = MtgCard::query()
        .filter(MtgCard::id.eq(&id) & MtgCard::deleted_at.is_null())
        .first()
        .await?
        .or_abort(404)?;

    let price = parse_opt_decimal(form.price.as_deref())?;
    update!(card {
        set_code: form.set.trim().to_lowercase(),
        number: form.number.trim().to_string(),
        quantity: form.quantity.max(0),
        is_sold: form.is_sold,
        name: form.name,
        type_line: form.type_line,
        mana_cost: form.mana_cost,
        rarity: form.rarity,
        price: price,
        image_url: form.image_url,
    })
    .await?;

    Ok(Redirect::to("/admin/mtg-cards").with("status", "MTG card updated."))
}

pub async fn mtg_destroy(Params(id): Params<String>) -> laravel::Result<Redirect> {
    let mut card = MtgCard::query()
        .filter(MtgCard::id.eq(&id) & MtgCard::deleted_at.is_null())
        .first()
        .await?
        .or_abort(404)?;

    update!(card {
        deleted_at: Some(laravel::now().timestamp()),
    })
    .await?;

    Ok(Redirect::to("/admin/mtg-cards").with("status", "MTG card deleted."))
}

pub async fn mtg_sync() -> laravel::Result<Redirect> {
    let cards = MtgCard::query().filter(MtgCard::deleted_at.is_null()).get().await?;
    let updated = sync_mtg_cards(cards).await?;

    Ok(Redirect::to("/admin/mtg-cards").with("status", format!("Synced {updated} MTG card(s) with Scryfall.")))
}

pub async fn yugioh_index() -> laravel::Result<Page> {
    let cards = YugiohCard::query()
        .filter(YugiohCard::deleted_at.is_null())
        .order_by(YugiohCard::name.asc())
        .order_by(YugiohCard::setcode.asc())
        .get()
        .await?;

    Ok(inertia::render(
        "admin/InventoryAdmin",
        props! {
            section => "yugioh-cards",
            categories => Vec::<AdminCategoryRow>::new(),
            items => Vec::<AdminItemRow>::new(),
            mtgCards => Vec::<MtgCard>::new(),
            yugiohCards => cards,
            independenciaCards => Vec::<IndependenciaCard>::new(),
            warframe => Option::<WarframeAccount>::None,
        },
    ))
}

pub async fn yugioh_store(Valid(form): Valid<YugiohCardForm>) -> laravel::Result<Redirect> {
    let setcode = form.setcode.trim().to_uppercase();
    let price = parse_opt_decimal(form.price.as_deref())?;
    let card_price = parse_opt_decimal(form.card_price.as_deref())?;

    create!(YugiohCard {
        id: laravel::str::uuid7().to_string(),
        setcode: setcode,
        quantity: form.quantity.max(0),
        is_sold: form.is_sold,
        name: form.name,
        card_type: form.card_type,
        frame_type: form.frame_type,
        rarity: form.rarity,
        price: price,
        card_price: card_price,
        image_url: form.image_url,
        ygoprodeck_id: None,
    })
    .await?;

    Ok(Redirect::to("/admin/yugioh-cards").with("status", "Yu-Gi-Oh! card added."))
}

pub async fn yugioh_update(
    Params(id): Params<String>,
    Valid(form): Valid<YugiohCardForm>,
) -> laravel::Result<Redirect> {
    let mut card = YugiohCard::query()
        .filter(YugiohCard::id.eq(&id) & YugiohCard::deleted_at.is_null())
        .first()
        .await?
        .or_abort(404)?;

    let price = parse_opt_decimal(form.price.as_deref())?;
    let card_price = parse_opt_decimal(form.card_price.as_deref())?;

    update!(card {
        setcode: form.setcode.trim().to_uppercase(),
        quantity: form.quantity.max(0),
        is_sold: form.is_sold,
        name: form.name,
        card_type: form.card_type,
        frame_type: form.frame_type,
        rarity: form.rarity,
        price: price,
        card_price: card_price,
        image_url: form.image_url,
    })
    .await?;

    Ok(Redirect::to("/admin/yugioh-cards").with("status", "Yu-Gi-Oh! card updated."))
}

pub async fn yugioh_destroy(Params(id): Params<String>) -> laravel::Result<Redirect> {
    let mut card = YugiohCard::query()
        .filter(YugiohCard::id.eq(&id) & YugiohCard::deleted_at.is_null())
        .first()
        .await?
        .or_abort(404)?;

    update!(card {
        deleted_at: Some(laravel::now().timestamp()),
    })
    .await?;

    Ok(Redirect::to("/admin/yugioh-cards").with("status", "Yu-Gi-Oh! card deleted."))
}

pub async fn yugioh_sync() -> laravel::Result<Redirect> {
    let cards = YugiohCard::query()
        .filter(YugiohCard::deleted_at.is_null() & YugiohCard::name.is_null())
        .get()
        .await?;
    let target = if cards.is_empty() {
        YugiohCard::query()
            .filter(YugiohCard::deleted_at.is_null())
            .limit(25)
            .get()
            .await?
    } else {
        cards
    };

    let updated = sync_yugioh_cards(target, Duration::from_millis(150)).await?;

    Ok(Redirect::to("/admin/yugioh-cards")
        .with("status", format!("Synced {updated} Yu-Gi-Oh! card(s) with YGOPRODeck.")))
}

pub async fn independencia_index() -> laravel::Result<Page> {
    let cards = IndependenciaCard::query()
        .filter(IndependenciaCard::deleted_at.is_null())
        .order_by(IndependenciaCard::deck.asc())
        .order_by(IndependenciaCard::card_id.asc())
        .get()
        .await?;

    Ok(inertia::render(
        "admin/InventoryAdmin",
        props! {
            section => "independencia-cards",
            categories => Vec::<AdminCategoryRow>::new(),
            items => Vec::<AdminItemRow>::new(),
            mtgCards => Vec::<MtgCard>::new(),
            yugiohCards => Vec::<YugiohCard>::new(),
            independenciaCards => cards,
            warframe => Option::<WarframeAccount>::None,
        },
    ))
}

pub async fn independencia_store(Valid(form): Valid<IndependenciaCardForm>) -> laravel::Result<Redirect> {
    create!(IndependenciaCard {
        id: laravel::str::uuid7().to_string(),
        deck: form.deck,
        card_id: form.card_id,
        name: form.name,
        card_type: form.card_type,
        stars: form.stars.max(0),
        monster_type: form.monster_type,
        new_monster_type: form.new_monster_type,
        attack: form.attack.max(0),
        defense: form.defense.max(0),
        description: form.description,
        effect: form.effect,
    })
    .await?;

    Ok(Redirect::to("/admin/independencia-cards").with("status", "Independencia card created."))
}

pub async fn independencia_update(
    Params(id): Params<String>,
    Valid(form): Valid<IndependenciaCardForm>,
) -> laravel::Result<Redirect> {
    let mut card = IndependenciaCard::query()
        .filter(IndependenciaCard::id.eq(&id) & IndependenciaCard::deleted_at.is_null())
        .first()
        .await?
        .or_abort(404)?;

    update!(card {
        deck: form.deck,
        card_id: form.card_id,
        name: form.name,
        card_type: form.card_type,
        stars: form.stars.max(0),
        monster_type: form.monster_type,
        new_monster_type: form.new_monster_type,
        attack: form.attack.max(0),
        defense: form.defense.max(0),
        description: form.description,
        effect: form.effect,
    })
    .await?;

    Ok(Redirect::to("/admin/independencia-cards").with("status", "Independencia card updated."))
}

pub async fn independencia_destroy(Params(id): Params<String>) -> laravel::Result<Redirect> {
    let mut card = IndependenciaCard::query()
        .filter(IndependenciaCard::id.eq(&id) & IndependenciaCard::deleted_at.is_null())
        .first()
        .await?
        .or_abort(404)?;

    update!(card {
        deleted_at: Some(laravel::now().timestamp()),
    })
    .await?;

    Ok(Redirect::to("/admin/independencia-cards").with("status", "Independencia card deleted."))
}

pub async fn warframe_index() -> laravel::Result<Page> {
    let account = WarframeAccount::query()
        .order_by(WarframeAccount::id.asc())
        .first()
        .await?;

    Ok(inertia::render(
        "admin/InventoryAdmin",
        props! {
            section => "warframe",
            categories => Vec::<AdminCategoryRow>::new(),
            items => Vec::<AdminItemRow>::new(),
            mtgCards => Vec::<MtgCard>::new(),
            yugiohCards => Vec::<YugiohCard>::new(),
            independenciaCards => Vec::<IndependenciaCard>::new(),
            warframe => account,
        },
    ))
}

pub async fn warframe_update(
    Params(id): Params<i64>,
    Valid(form): Valid<WarframeProfileForm>,
) -> laravel::Result<Redirect> {
    let mut account = WarframeAccount::query()
        .filter(WarframeAccount::id.eq(id))
        .first()
        .await?
        .or_abort(404)?;

    update!(account {
        account_name: form.account_name,
        mastery_rank: form.mastery_rank.max(0),
        active_avatar: form.active_avatar,
    })
    .await?;

    Ok(Redirect::to("/admin/warframe").with("status", "Warframe profile updated."))
}

pub async fn warframe_import(
    user: Authenticated<User>,
    Valid(form): Valid<AlecaFrameUploadForm>,
) -> laravel::Result<Redirect> {
    let bytes = form.file.bytes().await?;
    let name = form
        .account_name
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(ToString::to_string)
        .unwrap_or_else(|| user.username.clone().unwrap_or_else(|| user.display_name()));

    let account = import_alecaframe_payload(&bytes, Some(user.id), &name).await?;

    Ok(Redirect::to("/admin/warframe").with(
        "status",
        format!(
            "Imported AlecaFrame snapshot for {} (MR {}, {} frames, {} weapons).",
            account.account_name, account.mastery_rank, account.total_warframes, account.total_weapons,
        ),
    ))
}

pub async fn warframe_sync_catalog() -> laravel::Result<Redirect> {
    let synced = sync_wfcd_catalog(None).await?;

    Ok(Redirect::to("/admin/warframe").with("status", format!("Synced {synced} WFCD catalog items.")))
}

fn parse_stats_lines(raw: Option<&str>) -> Vec<String> {
    raw.unwrap_or("")
        .lines()
        .map(str::trim)
        .filter(|l| !l.is_empty())
        .map(ToString::to_string)
        .collect()
}

fn parse_opt_decimal(raw: Option<&str>) -> laravel::Result<Option<Decimal>> {
    let Some(s) = raw.map(str::trim).filter(|s| !s.is_empty()) else {
        return Ok(None);
    };
    let Ok(val) = s.parse::<Decimal>() else {
        invalid!(price => "Enter a valid decimal price.");
    };
    Ok(Some(val.round(2)))
}
