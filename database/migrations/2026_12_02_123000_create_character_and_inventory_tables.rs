use laravel::db::{self, AnyTransaction, Json, values};
use laravel::numeric::Decimal;
use serde::Deserialize;
use serde_json::json;

struct SeedCategory {
    id: &'static str,
    slug: &'static str,
    icon: &'static str,
    color_token: &'static str,
    position: i32,
    en: &'static str,
    es: &'static str,
}

const DEFAULT_ITEM_CATEGORIES: &[SeedCategory] = &[
    SeedCategory {
        id: "01976b40-0000-7000-8000-000000000001",
        slug: "tech",
        icon: "💻",
        color_token: "blue",
        position: 1,
        en: "Tech",
        es: "Tecnología",
    },
    SeedCategory {
        id: "01976b40-0000-7000-8000-000000000002",
        slug: "clothing",
        icon: "👕",
        color_token: "accent",
        position: 2,
        en: "Clothing",
        es: "Ropa",
    },
    SeedCategory {
        id: "01976b40-0000-7000-8000-000000000003",
        slug: "book",
        icon: "📚",
        color_token: "primary",
        position: 3,
        en: "Book",
        es: "Libro",
    },
    SeedCategory {
        id: "01976b40-0000-7000-8000-000000000004",
        slug: "tool",
        icon: "🔧",
        color_token: "muted",
        position: 4,
        en: "Tool",
        es: "Herramienta",
    },
    SeedCategory {
        id: "01976b40-0000-7000-8000-000000000005",
        slug: "kitchenware",
        icon: "☕",
        color_token: "yellow",
        position: 5,
        en: "Kitchenware",
        es: "Cocina",
    },
    SeedCategory {
        id: "01976b40-0000-7000-8000-000000000006",
        slug: "stationery",
        icon: "✏️",
        color_token: "primary",
        position: 6,
        en: "Stationery",
        es: "Papelería",
    },
    SeedCategory {
        id: "01976b40-0000-7000-8000-000000000007",
        slug: "misc",
        icon: "📦",
        color_token: "muted",
        position: 99,
        en: "Misc",
        es: "Otros",
    },
];

#[derive(Deserialize)]
struct InventorySeeds {
    mtg_cards: Vec<SeedMtgCard>,
    yugioh_cards: Vec<SeedYugiohCard>,
    independencia_cards: Vec<SeedIndependenciaCard>,
}

#[derive(Deserialize)]
struct SeedMtgCard {
    id: String,
    set: String,
    number: String,
    name: Option<String>,
    type_line: Option<String>,
    mana_cost: Option<String>,
    rarity: Option<String>,
    price: Option<String>,
    image_url: Option<String>,
    scryfall_id: Option<String>,
    quantity: i32,
    is_sold: bool,
}

#[derive(Deserialize)]
struct SeedYugiohCard {
    id: String,
    setcode: String,
    quantity: i32,
    is_sold: bool,
    name: Option<String>,
    #[serde(rename = "type")]
    card_type: Option<String>,
    frame_type: Option<String>,
    rarity: Option<String>,
    price: Option<String>,
    card_price: Option<String>,
    image_url: Option<String>,
    ygoprodeck_id: Option<i64>,
}

#[derive(Deserialize)]
struct SeedIndependenciaCard {
    id: String,
    deck: String,
    card_id: String,
    name: String,
    #[serde(rename = "type")]
    card_type: String,
    stars: i32,
    monster_type: Option<String>,
    new_monster_type: Option<String>,
    attack: i32,
    defense: i32,
    description: Option<String>,
    effect: Option<String>,
}

fn parse_opt_decimal(raw: &Option<String>) -> Option<Decimal> {
    raw.as_deref()
        .and_then(|val| val.trim().parse::<Decimal>().ok())
}

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("categories", |table| {
            table.string("id").length(36).primary();
            table.string("slug").unique();
            table.string("icon").length(16).nullable();
            table.string("color_token").length(32).nullable();
            table.integer("position").default(0);
            table.timestamps();
            table.soft_deletes();
        })
        .await?;

    tx.schema()
        .create("items", |table| {
            table.string("id").length(36).primary();
            table.string("slug").unique();
            table.string("category_id").length(36).nullable();
            table.string("rarity").default("common");
            table.string("icon").length(16).nullable();
            table.string("image_url").nullable();
            table.json("stats").nullable();
            table.string("loadout").nullable();
            table.string("equipment_slot").nullable();
            table.integer("position").default(0);
            table.timestamp("acquired_at").nullable();
            table.timestamps();
            table.soft_deletes();

            table
                .foreign(["category_id"])
                .references("categories", ["id"])
                .null_on_delete();

            table.index(["category_id", "position"]);
            table.index(["loadout", "equipment_slot"]);
        })
        .await?;

    tx.schema()
        .create("mtg_cards", |table| {
            table.string("id").length(36).primary();
            table.string("set").length(10);
            table.string("number").length(10);
            table.string("name").nullable();
            table.string("type_line").nullable();
            table.string("mana_cost").nullable();
            table.string("rarity").nullable();
            table.decimal("price", 8, 2).nullable();
            table.string("image_url").length(2048).nullable();
            table.string("scryfall_id").length(36).nullable();
            table.integer("quantity").default(1);
            table.boolean("is_sold").default(false);
            table.timestamps();
            table.soft_deletes();

            table.unique(["set", "number"]);
            table.index(["set", "number"]);
        })
        .await?;

    tx.schema()
        .create("yugioh_cards", |table| {
            table.string("id").length(36).primary();
            table.string("setcode").length(20).unique();
            table.integer("quantity").default(1);
            table.boolean("is_sold").default(false);
            table.string("name").nullable();
            table.string("type").nullable();
            table.string("frame_type").nullable();
            table.string("rarity").nullable();
            table.decimal("price", 8, 2).nullable();
            table.decimal("card_price", 8, 2).nullable();
            table.string("image_url").length(2048).nullable();
            table.big_integer("ygoprodeck_id").nullable();
            table.timestamps();
            table.soft_deletes();

            table.index("setcode");
        })
        .await?;

    tx.schema()
        .create("independencia_cards", |table| {
            table.string("id").length(36).primary();
            table.string("deck").length(10);
            table.string("card_id").length(10);
            table.string("name");
            table.string("type");
            table.integer("stars").default(0);
            table.string("monster_type").nullable();
            table.string("new_monster_type").nullable();
            table.integer("attack").default(0);
            table.integer("defense").default(0);
            table.text("description").nullable();
            table.text("effect").nullable();
            table.timestamps();
            table.soft_deletes();

            table.index(["deck", "card_id"]);
        })
        .await?;

    tx.schema()
        .create("warframe_accounts", |table| {
            table.id();
            table.big_integer("user_id").nullable();
            table.string("account_name");
            table.string("active_avatar").nullable();
            table.big_integer("credits").default(0);
            table.big_integer("platinum").default(0);
            table.integer("void_traces").default(0);
            table.integer("endo").default(0);
            table.integer("mastery_rank").default(0);
            table.integer("total_warframes").default(0);
            table.integer("total_weapons").default(0);
            table.integer("total_mods").default(0);
            table.integer("total_relics").default(0);
            table.json("boosters").nullable();
            table.timestamp("last_imported_at").nullable();
            table.timestamps();

            table
                .foreign(["user_id"])
                .references("users", ["id"])
                .cascade_on_delete();
        })
        .await?;

    tx.schema()
        .create("warframe_items", |table| {
            table.id();
            table.string("unique_name").unique();
            table.string("name");
            table.string("category");
            table.string("type").nullable();
            table.string("relic_era").nullable();
            table.boolean("vaulted").default(false);
            table.boolean("tradeable").default(true);
            table.text("description").nullable();
            table.string("image_name").nullable();
            table.json("stats").nullable();
            table.timestamps();

            table.index("category");
        })
        .await?;

    tx.schema()
        .create("warframe_user_items", |table| {
            table.id();
            table.big_integer("warframe_account_id");
            table.big_integer("warframe_item_id").nullable();
            table.string("item_type");
            table.string("category");
            table.big_integer("xp").default(0);
            table.integer("level").default(0);
            table.integer("formas").default(0);
            table.string("refinement").nullable();
            table.integer("fusion_rank").nullable();
            table.integer("max_fusion_rank").nullable();
            table.json("riven_stats").nullable();
            table.integer("item_count").default(1);
            table.json("item_data").nullable();
            table.timestamps();

            table
                .foreign(["warframe_account_id"])
                .references("warframe_accounts", ["id"])
                .cascade_on_delete();
            table
                .foreign(["warframe_item_id"])
                .references("warframe_items", ["id"])
                .null_on_delete();

            table.index("item_type");
            table.index("category");
        })
        .await?;

    let now = laravel::now();

    let category_rows: Vec<_> = DEFAULT_ITEM_CATEGORIES
        .iter()
        .map(|row| {
            values! {
                id: row.id,
                slug: row.slug,
                icon: row.icon,
                color_token: row.color_token,
                position: row.position,
                created_at: now.clone(),
                updated_at: now.clone(),
            }
        })
        .collect();
    db::table("categories").insert_or_ignore(category_rows).await?;

    let category_line_rows: Vec<_> = DEFAULT_ITEM_CATEGORIES
        .iter()
        .map(|row| {
            values! {
                group: "categories",
                key: row.slug,
                text: Json(json!({ "en": row.en, "es": row.es })),
                is_active: true,
                created_at: now.clone(),
                updated_at: now.clone(),
            }
        })
        .collect();
    db::table("language_lines")
        .insert_or_ignore(category_line_rows)
        .await?;

    let seeds: InventorySeeds = serde_json::from_str(include_str!("../seeds/inventory_seeds.json"))
        .expect("valid inventory_seeds.json payload");

    for chunk in seeds.mtg_cards.chunks(50) {
        let rows: Vec<_> = chunk
            .iter()
            .map(|card| {
                values! {
                    id: card.id.clone(),
                    "set": card.set.clone(),
                    number: card.number.clone(),
                    name: card.name.clone(),
                    type_line: card.type_line.clone(),
                    mana_cost: card.mana_cost.clone(),
                    rarity: card.rarity.clone(),
                    price: parse_opt_decimal(&card.price),
                    image_url: card.image_url.clone(),
                    scryfall_id: card.scryfall_id.clone(),
                    quantity: card.quantity,
                    is_sold: card.is_sold,
                    created_at: now.clone(),
                    updated_at: now.clone(),
                }
            })
            .collect();
        db::table("mtg_cards").insert_or_ignore(rows).await?;
    }

    for chunk in seeds.yugioh_cards.chunks(50) {
        let rows: Vec<_> = chunk
            .iter()
            .map(|card| {
                values! {
                    id: card.id.clone(),
                    setcode: card.setcode.clone(),
                    quantity: card.quantity,
                    is_sold: card.is_sold,
                    name: card.name.clone(),
                    "type": card.card_type.clone(),
                    frame_type: card.frame_type.clone(),
                    rarity: card.rarity.clone(),
                    price: parse_opt_decimal(&card.price),
                    card_price: parse_opt_decimal(&card.card_price),
                    image_url: card.image_url.clone(),
                    ygoprodeck_id: card.ygoprodeck_id,
                    created_at: now.clone(),
                    updated_at: now.clone(),
                }
            })
            .collect();
        db::table("yugioh_cards").insert_or_ignore(rows).await?;
    }

    for chunk in seeds.independencia_cards.chunks(50) {
        let rows: Vec<_> = chunk
            .iter()
            .map(|card| {
                values! {
                    id: card.id.clone(),
                    deck: card.deck.clone(),
                    card_id: card.card_id.clone(),
                    name: card.name.clone(),
                    "type": card.card_type.clone(),
                    stars: card.stars,
                    monster_type: card.monster_type.clone(),
                    new_monster_type: card.new_monster_type.clone(),
                    attack: card.attack,
                    defense: card.defense,
                    description: card.description.clone(),
                    effect: card.effect.clone(),
                    created_at: now.clone(),
                    updated_at: now.clone(),
                }
            })
            .collect();
        db::table("independencia_cards").insert_or_ignore(rows).await?;
    }

    Ok(())
}
