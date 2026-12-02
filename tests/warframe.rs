use app::models::{WarframeItem, WarframeUserItem};
use app::services::alecaframe_import::import_alecaframe_payload;
use app::services::alecaframe_parser::{encrypt_alecaframe_json, parse_alecaframe_bytes};
use app::services::wfcd_catalog_sync::sync_wfcd_catalog;
use laravel::testing::prelude::*;
use serde_json::json;

#[laravel::test]
fn alecaframe_parser_decrypts_and_merges_nested_inventory_json() {
    let inner = json!({
        "RegularCredits": 9_000_000,
        "Suits": [{ "ItemType": "/Lotus/Powersuits/Volt/Volt", "XP": 300_000 }]
    })
    .to_string();

    let outer = json!({
        "AccountInfo": { "MasteryRank": 28 },
        "InventoryJson": inner,
    })
    .to_string();

    let encrypted = encrypt_alecaframe_json(&outer);
    let parsed = parse_alecaframe_bytes(&encrypted).expect("valid decrypted AlecaFrame payload");

    assert!(!parsed.contains_key("InventoryJson"));
    assert_eq!(parsed.get("RegularCredits").and_then(|v| v.as_i64()), Some(9_000_000));
    assert!(parsed.get("Suits").and_then(|v| v.as_array()).is_some());
}

#[laravel::test]
async fn wfcd_sync_and_alecaframe_import_pipeline_populates_public_inventory(app: Application) -> laravel::Result<()> {
    let mock_catalog = vec![
        json!({
            "uniqueName": "/Lotus/Powersuits/Excalibur/Excalibur",
            "name": "Excalibur Prime",
            "category": "Warframes",
            "type": "Warframe",
            "description": "A master of gun and blade.",
            "imageName": "excalibur-prime.png"
        }),
        json!({
            "uniqueName": "/Lotus/Weapons/Tenno/Rifle/HeavyRifle",
            "name": "Gorgon",
            "category": "Primary",
            "type": "Rifle",
            "description": "Heavy assault rifle.",
            "imageName": "gorgon.png"
        }),
    ];

    let synced = sync_wfcd_catalog(Some(mock_catalog)).await?;
    assert_eq!(synced, 2);

    let catalog_count = WarframeItem::query().count().await?;
    assert_eq!(catalog_count, 2);

    let payload = json!({
        "ActiveAvatarImageType": "/Lotus/Types/StoreItems/AvatarImages/ImageExcaliburPrimeDark",
        "RegularCredits": 15_500_200,
        "PremiumCredits": 4_200,
        "VoidTraces": 1_250,
        "Endo": 85_000,
        "MasteryRank": 30,
        "Boosters": [
            { "ItemType": "/Lotus/Types/Boosters/AffinityBooster", "ExpiryDate": 1784046140 }
        ],
        "Suits": [
            {
                "ItemType": "/Lotus/Powersuits/Excalibur/Excalibur",
                "XP": 300_000,
                "Features": 3
            }
        ],
        "LongGuns": [
            {
                "ItemType": "/Lotus/Weapons/Tenno/Rifle/HeavyRifle",
                "XP": 300_000,
                "Features": 5
            }
        ],
        "Upgrades": [
            {
                "ItemType": "/Lotus/Upgrades/Mods/Rifle/WeaponDamageAmountMod",
                "ItemCount": 2,
                "Rank": 10,
                "FusionLimit": 10
            }
        ],
        "RivenMods": [
            {
                "ItemType": "/Lotus/Upgrades/Mods/Randomized/LotusRivenMod",
                "ItemName": "Gorgon Crita-ata",
                "Rerolls": 12,
                "MasteryReq": 14
            }
        ],
        "LevelKeys": [
            {
                "ItemType": "/Lotus/Types/Game/Projections/LithA1Projection",
                "ItemCount": 15,
                "Rank": 3
            }
        ]
    });

    let encrypted = encrypt_alecaframe_json(&payload.to_string());
    let account = import_alecaframe_payload(&encrypted, None, "TennoPrime").await?;

    assert_eq!(account.account_name, "TennoPrime");
    assert_eq!(account.mastery_rank, 30);
    assert_eq!(account.credits, 15_500_200);
    assert_eq!(account.platinum, 4_200);
    assert_eq!(account.void_traces, 1_250);
    assert_eq!(account.endo, 85_000);
    assert_eq!(account.total_warframes, 1);
    assert_eq!(account.total_weapons, 1);
    assert_eq!(account.total_mods, 2);
    assert_eq!(account.total_relics, 15);

    let relic = WarframeUserItem::query()
        .filter(WarframeUserItem::category.eq("Relic"))
        .first()
        .await?
        .expect("imported relic");
    assert_eq!(relic.refinement.as_deref(), Some("Radiant"));
    assert_eq!(relic.item_count, 15);

    let riven = WarframeUserItem::query()
        .filter(WarframeUserItem::category.eq("Riven"))
        .first()
        .await?
        .expect("imported riven");
    assert_eq!(
        riven
            .riven_stats
            .as_ref()
            .and_then(|j| j.0.get("rerolls"))
            .and_then(|v| v.as_i64()),
        Some(12)
    );

    let res = app.get("/inventory").await;
    res.assert_ok();
    res.assert_inertia()
        .component("Inventory")
        .equals("warframeData.account_name", "TennoPrime")
        .equals("warframeData.mastery_rank", 30)
        .equals("warframeData.items.0.name", "Excalibur Prime")
        .equals(
            "warframeData.items.0.image_url",
            "https://cdn.warframestat.us/img/excalibur-prime.png",
        );

    Ok(())
}
