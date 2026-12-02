use std::collections::HashMap;
use std::time::Duration;

use app::models::{
    Category, EquipmentSlot, IndependenciaCard, Item, ItemLoadout, ItemRarity, LanguageLine, MtgCard, YugiohCard,
};
use app::services::scryfall::sync_mtg_cards;
use app::services::ygoprodeck::sync_yugioh_cards;
use laravel::db::Json;
use laravel::http::client;
use laravel::model::create;
use laravel::testing::prelude::*;
use serde_json::json;

async fn insert_item_translations(slug: &str, name_en: &str, name_es: &str, type_en: &str) -> laravel::Result<()> {
    for (suffix, en, es) in [
        ("name", name_en, name_es),
        (
            "desc",
            "Battle-tested bench gear.",
            "Equipo probado en banco de trabajo.",
        ),
        ("type", type_en, type_en),
    ] {
        let mut map = HashMap::new();
        map.insert("en".to_string(), en.to_string());
        map.insert("es".to_string(), es.to_string());
        create!(LanguageLine {
            group: LanguageLine::ITEMS_GROUP.to_string(),
            key: format!("{slug}.{suffix}"),
            text: Json(map),
            is_active: true,
        })
        .await?;
    }
    Ok(())
}

#[laravel::test]
async fn character_page_groups_equipped_items_by_composite_slot_key(app: Application) -> laravel::Result<()> {
    let tech = Category::query()
        .filter(Category::slug.eq("tech"))
        .first()
        .await?
        .expect("seeded tech category");

    create!(Item {
        id: laravel::str::uuid7().to_string(),
        slug: "shield-of-devops".to_string(),
        category_id: Some(tech.id),
        rarity: ItemRarity::Legendary,
        icon: Some("🛡️".to_string()),
        image_url: None,
        stats: Some(Json(vec!["+25% Uptime".to_string()])),
        loadout: Some(ItemLoadout::Ranked),
        equipment_slot: Some(EquipmentSlot::Head),
        position: 1,
        acquired_at: None,
    })
    .await?;
    insert_item_translations("shield-of-devops", "Shield of DevOps", "Escudo DevOps", "Helm").await?;

    let res = app.get("/character").await;
    res.assert_ok();
    res.assert_inertia()
        .component("Character")
        .equals("initialSlot", "ranked_head")
        .equals("items.ranked_head.name", "Shield of DevOps")
        .equals("items.ranked_head.name_es", "Escudo DevOps")
        .equals("items.ranked_head.rarity", "Legendary");

    Ok(())
}

#[laravel::test]
async fn inventory_orders_items_by_category_and_excludes_independencia_cards(app: Application) -> laravel::Result<()> {
    let tech = Category::query()
        .filter(Category::slug.eq("tech"))
        .first()
        .await?
        .expect("seeded tech category");
    let book = Category::query()
        .filter(Category::slug.eq("book"))
        .first()
        .await?
        .expect("seeded book category");

    for (slug, category_id, pos) in [
        ("first-item", tech.id.clone(), 2),
        ("second-item", tech.id.clone(), 1),
        ("third-item", book.id.clone(), 5),
    ] {
        create!(Item {
            id: laravel::str::uuid7().to_string(),
            slug: slug.to_string(),
            category_id: Some(category_id),
            rarity: ItemRarity::Epic,
            icon: Some("💻".to_string()),
            image_url: None,
            stats: Some(Json(vec!["+10 Speed".to_string()])),
            loadout: None,
            equipment_slot: None,
            position: pos,
            acquired_at: None,
        })
        .await?;
        insert_item_translations(slug, slug, slug, "Tool").await?;
    }

    create!(IndependenciaCard {
        id: laravel::str::uuid7().to_string(),
        deck: "9".to_string(),
        card_id: "99".to_string(),
        name: "Excludeme Secret Card".to_string(),
        card_type: "magic".to_string(),
        stars: 0,
        monster_type: None,
        new_monster_type: None,
        attack: 0,
        defense: 0,
        description: None,
        effect: None,
    })
    .await?;

    create!(MtgCard {
        id: laravel::str::uuid7().to_string(),
        set_code: "lea".to_string(),
        number: "999".to_string(),
        name: Some("Counterspell".to_string()),
        type_line: Some("Instant".to_string()),
        mana_cost: Some("{U}{U}".to_string()),
        rarity: Some("uncommon".to_string()),
        price: None,
        image_url: None,
        scryfall_id: None,
        quantity: 2,
        is_sold: false,
    })
    .await?;

    let res = app.get("/inventory").await;
    res.assert_ok();
    res.assert_inertia()
        .component("Inventory")
        .equals("initialItemId", "second-item");

    let body = res.text();
    let idx_second = body.find("second-item").expect("second-item in response");
    let idx_first = body.find("first-item").expect("first-item in response");
    let idx_third = body.find("third-item").expect("third-item in response");
    assert!(idx_second < idx_first && idx_first < idx_third);

    assert!(body.contains("Counterspell"));
    assert!(body.contains("#c1d7e9"));
    assert!(!body.contains("Excludeme Secret Card"));
    assert!(!body.contains("El Bolívar de Plata"));

    Ok(())
}

#[laravel::test]
async fn scryfall_and_ygoprodeck_services_sync_metadata_via_faked_http(_app: Application) -> laravel::Result<()> {
    let _http = client::fake()
        .with(
            "api.scryfall.com/cards/collection",
            json!({
                "data": [
                    {
                        "id": "00000000-0000-4000-8000-000000000232",
                        "name": "Black Lotus",
                        "set": "lea",
                        "collector_number": "232",
                        "type_line": "Artifact",
                        "mana_cost": "{0}",
                        "rarity": "rare",
                        "prices": { "usd": "20000.00" },
                        "image_uris": { "normal": "https://cards.scryfall.io/black-lotus.jpg" }
                    }
                ]
            }),
        )
        .with(
            "db.ygoprodeck.com/api/v7/cardsetsinfo.php*",
            json!({
                "name": "Blue-Eyes White Dragon",
                "set_rarity": "Ultra Rare",
                "set_price": "50.00",
                "id": 89631139
            }),
        )
        .with(
            "db.ygoprodeck.com/api/v7/cardinfo.php*",
            json!({
                "data": [
                    {
                        "type": "Normal Monster",
                        "frameType": "normal",
                        "card_prices": [{ "tcgplayer_price": "45.00" }],
                        "card_images": [{ "image_url": "https://images.ygoprodeck.com/blue-eyes.jpg" }]
                    }
                ]
            }),
        )
        .with("images.ygoprodeck.com/*", "fake-jpeg-bytes");

    let mtg = create!(MtgCard {
        id: laravel::str::uuid7().to_string(),
        set_code: "lea".to_string(),
        number: "232".to_string(),
        name: None,
        type_line: None,
        mana_cost: None,
        rarity: None,
        price: None,
        image_url: None,
        scryfall_id: None,
        quantity: 1,
        is_sold: false,
    })
    .await?;

    let ygo = create!(YugiohCard {
        id: laravel::str::uuid7().to_string(),
        setcode: "lob-001".to_string(),
        quantity: 1,
        is_sold: false,
        name: None,
        card_type: None,
        frame_type: None,
        rarity: None,
        price: None,
        card_price: None,
        image_url: None,
        ygoprodeck_id: None,
    })
    .await?;

    let mtg_updated = sync_mtg_cards(vec![mtg.clone()]).await?;
    assert_eq!(mtg_updated, 1);

    let refreshed_mtg = MtgCard::query()
        .filter(MtgCard::id.eq(&mtg.id))
        .first()
        .await?
        .expect("synced mtg card");
    assert_eq!(refreshed_mtg.name.as_deref(), Some("Black Lotus"));
    assert_eq!(
        refreshed_mtg.price.map(|d| d.with_scale(2).to_string()),
        Some("20000.00".to_string())
    );

    let ygo_updated = sync_yugioh_cards(vec![ygo.clone()], Duration::ZERO).await?;
    assert_eq!(ygo_updated, 1);

    let refreshed_ygo = YugiohCard::query()
        .filter(YugiohCard::id.eq(&ygo.id))
        .first()
        .await?
        .expect("synced yugioh card");
    assert_eq!(refreshed_ygo.setcode, "LOB-001");
    assert_eq!(refreshed_ygo.name.as_deref(), Some("Blue-Eyes White Dragon"));
    assert_eq!(refreshed_ygo.ygoprodeck_id, Some(89631139));
    assert_eq!(
        refreshed_ygo.resolved_image_url().as_deref(),
        Some("/storage/yugioh/cards/89631139.jpg")
    );

    Ok(())
}
