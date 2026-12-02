use laravel::auth::RedirectIfAuthenticated;
use laravel::prelude::*;

use crate::http::handlers::{admin, auth, character, donations, inventory, pages, welcome};
use crate::http::middleware::require_admin;

pub fn routes(route: &mut Router) {
    route.get("/", welcome::show);
    route.get("/foundry", pages::foundry);
    route.get("/skills", pages::skills);
    route.get("/stats", pages::stats);
    route.get("/todoticket", pages::todoticket);
    route.get("/donations", donations::show);
    route.get("/character", character::show);
    route.get("/inventory", inventory::show);

    route.middleware(RedirectIfAuthenticated).group(|route| {
        route.get("/login", auth::redirect_to_admin_login);
        route.get("/admin/login", auth::show_login);
        route.post("/admin/login", auth::login);
        route.get("/admin/two-factor-challenge", auth::show_two_factor_challenge);
        route.post("/admin/two-factor-challenge", auth::verify_two_factor_challenge);
    });

    route.middleware(require_admin).group(|route| {
        route.post("/admin/logout", auth::logout);

        route.get("/admin", admin::dashboard::show);
        route.get("/admin/budget", admin::budget::show);
        route.post("/admin/budget/post-due", admin::budget::post_due);

        route.get("/admin/profile", admin::profile::show);
        route.post("/admin/profile", admin::profile::update_profile);
        route.post("/admin/profile/password", admin::profile::update_password);
        route.post("/admin/profile/two-factor/enable", admin::profile::begin_two_factor);
        route.post("/admin/profile/two-factor/confirm", admin::profile::confirm_two_factor);
        route.post(
            "/admin/profile/two-factor/recovery-codes",
            admin::profile::regenerate_recovery_codes,
        );
        route.post("/admin/profile/two-factor/disable", admin::profile::disable_two_factor);

        route.get("/admin/accounts", admin::finance::accounts_index);
        route.post("/admin/accounts", admin::finance::accounts_store);
        route.post("/admin/accounts/{id}", admin::finance::accounts_update);
        route.delete("/admin/accounts/{id}", admin::finance::accounts_destroy);

        route.get("/admin/transactions", admin::finance::transactions_index);
        route.post("/admin/transactions", admin::finance::transactions_store);
        route.post("/admin/transactions/{id}", admin::finance::transactions_update);
        route.post(
            "/admin/transactions/{id}/toggle-posted",
            admin::finance::transactions_toggle_posted,
        );
        route.delete("/admin/transactions/{id}", admin::finance::transactions_destroy);

        route.get("/admin/schedules", admin::finance::schedules_index);
        route.post("/admin/schedules", admin::finance::schedules_store);
        route.post("/admin/schedules/{id}", admin::finance::schedules_update);
        route.post("/admin/schedules/{id}/post-now", admin::finance::schedules_post_now);
        route.delete("/admin/schedules/{id}", admin::finance::schedules_destroy);

        route.get("/admin/transaction-categories", admin::finance::categories_index);
        route.post("/admin/transaction-categories", admin::finance::categories_store);
        route.post("/admin/transaction-categories/{id}", admin::finance::categories_update);
        route.delete("/admin/transaction-categories/{id}", admin::finance::categories_destroy);

        route.get("/admin/items", admin::inventory::items_index);
        route.post("/admin/items", admin::inventory::items_store);
        route.post("/admin/items/{id}", admin::inventory::items_update);
        route.delete("/admin/items/{id}", admin::inventory::items_destroy);

        route.get("/admin/categories", admin::inventory::categories_index);
        route.post("/admin/categories", admin::inventory::categories_store);
        route.post("/admin/categories/{id}", admin::inventory::categories_update);
        route.delete("/admin/categories/{id}", admin::inventory::categories_destroy);

        route.get("/admin/mtg-cards", admin::inventory::mtg_index);
        route.post("/admin/mtg-cards", admin::inventory::mtg_store);
        route.post("/admin/mtg-cards/sync", admin::inventory::mtg_sync);
        route.post("/admin/mtg-cards/{id}", admin::inventory::mtg_update);
        route.delete("/admin/mtg-cards/{id}", admin::inventory::mtg_destroy);

        route.get("/admin/yugioh-cards", admin::inventory::yugioh_index);
        route.post("/admin/yugioh-cards", admin::inventory::yugioh_store);
        route.post("/admin/yugioh-cards/sync", admin::inventory::yugioh_sync);
        route.post("/admin/yugioh-cards/{id}", admin::inventory::yugioh_update);
        route.delete("/admin/yugioh-cards/{id}", admin::inventory::yugioh_destroy);

        route.get("/admin/independencia-cards", admin::inventory::independencia_index);
        route.post("/admin/independencia-cards", admin::inventory::independencia_store);
        route.post(
            "/admin/independencia-cards/{id}",
            admin::inventory::independencia_update,
        );
        route.delete(
            "/admin/independencia-cards/{id}",
            admin::inventory::independencia_destroy,
        );

        route.get("/admin/warframe", admin::inventory::warframe_index);
        route.post("/admin/warframe/import", admin::inventory::warframe_import);
        route.post("/admin/warframe/sync-catalog", admin::inventory::warframe_sync_catalog);
        route.post("/admin/warframe/{id}", admin::inventory::warframe_update);

        route.get("/admin/home-phrases", admin::settings::home_phrases_index);
        route.post("/admin/home-phrases", admin::settings::home_phrases_store);
        route.post("/admin/home-phrases/{id}", admin::settings::home_phrases_update);
        route.delete("/admin/home-phrases/{id}", admin::settings::home_phrases_destroy);

        route.get("/admin/translations", admin::settings::translations_index);
        route.post("/admin/translations", admin::settings::translations_store);
        route.post("/admin/translations/{id}", admin::settings::translations_update);
        route.delete("/admin/translations/{id}", admin::settings::translations_destroy);

        route.get("/admin/locales", admin::settings::locales_index);
        route.post("/admin/locales", admin::settings::locales_store);
        route.post("/admin/locales/{id}", admin::settings::locales_update);
        route.delete("/admin/locales/{id}", admin::settings::locales_destroy);

        route.get("/admin/users", admin::settings::users_index);
        route.post("/admin/users", admin::settings::users_store);
        route.post("/admin/users/{id}", admin::settings::users_update);
        route.delete("/admin/users/{id}", admin::settings::users_destroy);

        route.get("/admin/roles", admin::settings::roles_index);
        route.post("/admin/roles", admin::settings::roles_store);
        route.delete("/admin/roles/{id}", admin::settings::roles_destroy);
    });

    route.fallback(async || laravel::abort(404));
}
