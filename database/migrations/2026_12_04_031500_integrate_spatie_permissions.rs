use laravel::db::{self, AnyTransaction, col, values};
use laravel::model::Model;

use crate::models::User;
use crate::services::permissions_catalog::all_permission_names;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("roles", |table| {
            table.drop_unique(["name"]);
            table.unique(["name", "guard_name"]);
        })
        .await?;

    tx.schema()
        .create("permissions", |table| {
            table.id();
            table.string("name");
            table.string("guard_name").default("web");
            table.timestamps();
            table.unique(["name", "guard_name"]);
        })
        .await?;

    tx.schema()
        .create("role_has_permissions", |table| {
            table.big_integer("permission_id").unsigned();
            table.big_integer("role_id").unsigned();

            table
                .foreign(["permission_id"])
                .references("permissions", ["id"])
                .cascade_on_delete();
            table
                .foreign(["role_id"])
                .references("roles", ["id"])
                .cascade_on_delete();

            table.primary(["permission_id", "role_id"]);
        })
        .await?;

    tx.schema()
        .create("model_has_roles", |table| {
            table.big_integer("role_id").unsigned();
            table.string("model_type");
            table.big_integer("model_id").unsigned();

            table
                .foreign(["role_id"])
                .references("roles", ["id"])
                .cascade_on_delete();

            table.index(["model_id", "model_type"]);
            table.primary(["role_id", "model_id", "model_type"]);
        })
        .await?;

    tx.schema()
        .create("model_has_permissions", |table| {
            table.big_integer("permission_id").unsigned();
            table.string("model_type");
            table.big_integer("model_id").unsigned();

            table
                .foreign(["permission_id"])
                .references("permissions", ["id"])
                .cascade_on_delete();

            table.index(["model_id", "model_type"]);
            table.primary(["permission_id", "model_id", "model_type"]);
        })
        .await?;

    let now = laravel::now();

    db::table("roles")
        .insert_or_ignore([values! {
            name: "admin",
            guard_name: "web",
            created_at: now.clone(),
            updated_at: now.clone(),
        }])
        .await?;

    for perm_name in all_permission_names() {
        db::table("permissions")
            .insert_or_ignore([values! {
                name: perm_name,
                guard_name: "web",
                created_at: now.clone(),
                updated_at: now.clone(),
            }])
            .await?;
    }

    let admin_role_ids: Vec<i64> = db::table("roles")
        .filter(col("name").eq("admin") & col("guard_name").eq("web"))
        .pluck("id")
        .await?;

    if let Some(&admin_role_id) = admin_role_ids.first() {
        let permission_ids: Vec<i64> = db::table("permissions")
            .filter(col("guard_name").eq("web"))
            .pluck("id")
            .await?;

        for permission_id in permission_ids {
            db::table("role_has_permissions")
                .insert_or_ignore([values! {
                    permission_id: permission_id,
                    role_id: admin_role_id,
                }])
                .await?;
        }

        let legacy_pairs: Vec<(i64, i64)> = db::table("role_user")
            .select(("role_id", "user_id"))
            .get()
            .await?;

        for (role_id, user_id) in legacy_pairs {
            db::table("model_has_roles")
                .insert_or_ignore([values! {
                    role_id: role_id,
                    model_type: User::META.morph,
                    model_id: user_id,
                }])
                .await?;
        }

        let admin_user_ids: Vec<i64> = db::table("users")
            .filter(col("is_admin").eq(true))
            .pluck("id")
            .await?;

        for user_id in admin_user_ids {
            db::table("model_has_roles")
                .insert_or_ignore([values! {
                    role_id: admin_role_id,
                    model_type: User::META.morph,
                    model_id: user_id,
                }])
                .await?;
        }
    }

    tx.schema().drop_if_exists("role_user").await?;

    Ok(())
}
