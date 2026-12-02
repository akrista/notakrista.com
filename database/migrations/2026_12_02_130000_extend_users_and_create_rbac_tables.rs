use laravel::db::{self, AnyTransaction, values};

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("users", |table| {
            table.string("username").nullable().unique();
            table.string("firstname").nullable();
            table.string("lastname").nullable();
            table.string("avatar_url").nullable();
            table.boolean("is_admin").default(false);
            table.text("two_factor_secret").nullable();
            table.text("two_factor_recovery_codes").nullable();
            table.timestamp("two_factor_confirmed_at").nullable();
            table.soft_deletes();
        })
        .await?;

    tx.schema()
        .create("teams", |table| {
            table.id();
            table.string("name");
            table.string("slug").unique();
            table.big_integer("owner_id").nullable();
            table.boolean("is_personal").default(true);
            table.timestamps();

            table
                .foreign(["owner_id"])
                .references("users", ["id"])
                .null_on_delete();
        })
        .await?;

    tx.schema()
        .create("team_user", |table| {
            table.id();
            table.big_integer("team_id");
            table.big_integer("user_id");
            table.string("role").length(32).default("owner");
            table.timestamps();

            table
                .foreign(["team_id"])
                .references("teams", ["id"])
                .cascade_on_delete();
            table
                .foreign(["user_id"])
                .references("users", ["id"])
                .cascade_on_delete();

            table.unique(["team_id", "user_id"]);
        })
        .await?;

    tx.schema()
        .create("roles", |table| {
            table.id();
            table.string("name").unique();
            table.string("guard_name").default("web");
            table.timestamps();
        })
        .await?;

    tx.schema()
        .create("role_user", |table| {
            table.id();
            table.big_integer("role_id");
            table.big_integer("user_id");
            table.timestamps();

            table
                .foreign(["role_id"])
                .references("roles", ["id"])
                .cascade_on_delete();
            table
                .foreign(["user_id"])
                .references("users", ["id"])
                .cascade_on_delete();

            table.unique(["role_id", "user_id"]);
        })
        .await?;

    let now = laravel::now();
    db::table("roles")
        .insert_or_ignore([values! {
            name: "admin",
            guard_name: "web",
            created_at: now.clone(),
            updated_at: now,
        }])
        .await?;

    Ok(())
}
