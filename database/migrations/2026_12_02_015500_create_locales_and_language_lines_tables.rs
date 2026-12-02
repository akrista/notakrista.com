use laravel::db::{self, AnyTransaction, Json, values};
use serde_json::json;

const HOME_PHRASE_SEEDS: &[(&str, &str, &str)] = &[
    ("from_caracas", "from Caracas", "caraqueño"),
    ("gamer_since_93", "gaming since '93", "gamer desde el 93"),
    ("running_linux", "running on Linux", "corriendo en Linux"),
    ("living_docker", "living in Docker", "viviendo en Docker"),
    ("ssh_enjoyer", "and an SSH enjoyer", "amante de SSH"),
    ("sqlite_when_possible", "SQLite when possible", "SQLite cuando puedo"),
    ("postgres_fan", "and a Postgres fan", "fan de Postgres"),
    ("dba_heart", "and a DBA at heart", "DBA de corazón"),
    ("shipping_public", "shipping in public", "commiteando en vivo"),
    ("building_bizkit", "building BizKit", "construyendo BizKit"),
    ("writing_migrations", "writing migrations", "escribiendo migraciones"),
    ("tf2_loyalist", "and a TF2 loyalist", "fiel a TF2"),
    ("quake_veteran", "and a Quake veteran", "veterano de Quake"),
    ("warframe_loki", "and a main Loki in Warframe", "main Loki en Warframe"),
    ("warframe_translator", "and a Warframe translator", "y traductor de Warframe"),
    ("nin_diehard", "and a NIN diehard", "fanático de NIN"),
    ("limp_bizkit_fan", "and a Limp Bizkit fan", "fan de Limp Bizkit"),
    ("free_market_fan", "and a free market fan", "fan del libre mercado"),
    ("socialism_survivor", "and a socialism survivor", "sobreviviente del socialismo"),
];

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("locales", |table| {
            table.string("id").length(36).primary();
            table.string("code").length(12).unique();
            table.string("name").length(64);
            table.string("native_name").length(64);
            table.string("direction").length(3).default("ltr");
            table.boolean("is_active").default(true);
            table.boolean("is_default").default(false);
            table.integer("position").default(0);
            table.timestamps();
            table.soft_deletes();

            table.index(["is_active", "position"]);
        })
        .await?;

    let now = laravel::now();
    db::table("locales")
        .insert_or_ignore([
            values! {
                id: "01976b00-0000-7000-8000-000000000001",
                code: "en",
                name: "English",
                native_name: "English",
                direction: "ltr",
                is_active: true,
                is_default: true,
                position: 1_i32,
                created_at: now.clone(),
                updated_at: now.clone(),
            },
            values! {
                id: "01976b00-0000-7000-8000-000000000002",
                code: "es",
                name: "Spanish",
                native_name: "Español",
                direction: "ltr",
                is_active: true,
                is_default: false,
                position: 2_i32,
                created_at: now.clone(),
                updated_at: now.clone(),
            },
        ])
        .await?;

    tx.schema()
        .create("language_lines", |table| {
            table.id();
            table.string("group").index();
            table.string("key");
            table.jsonb("text");
            table.boolean("is_active").default(true);
            table.timestamps();

            table.unique(["group", "key"]);
            table.index(["group", "is_active"]);
        })
        .await?;

    let phrase_rows: Vec<_> = HOME_PHRASE_SEEDS
        .iter()
        .map(|(key, en, es)| {
            values! {
                group: "home_phrases",
                key: *key,
                text: Json(json!({ "en": en, "es": es })),
                is_active: true,
                created_at: now.clone(),
                updated_at: now.clone(),
            }
        })
        .collect();

    db::table("language_lines").insert_or_ignore(phrase_rows).await?;

    Ok(())
}
