use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("users", |table| {
            table.big_integer("current_team_id").nullable();
            table
                .foreign(["current_team_id"])
                .references("teams", ["id"])
                .null_on_delete();
        })
        .await?;

    tx.schema()
        .create("team_invitations", |table| {
            table.id();
            table.string("code").length(64).unique();
            table.big_integer("team_id");
            table.string("email");
            table.string("role").length(32);
            table.big_integer("invited_by");
            table.timestamp("expires_at").nullable();
            table.timestamp("accepted_at").nullable();
            table.timestamps();

            table
                .foreign(["team_id"])
                .references("teams", ["id"])
                .cascade_on_delete();
            table
                .foreign(["invited_by"])
                .references("users", ["id"])
                .cascade_on_delete();
        })
        .await?;

    tx.schema()
        .create("password_reset_tokens", |table| {
            table.string("email").primary();
            table.string("token");
            table.timestamp("created_at").nullable();
        })
        .await
}
