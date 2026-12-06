use laravel::auth::{Authenticate, RedirectIfAuthenticated, RequireVerifiedEmail};
use laravel::prelude::*;

use crate::http::handlers::{
    admin, auth, character, donations, inventory, pages, user_auth, user_settings, user_teams, welcome,
};
use crate::http::middleware::{protect_against_spam, require_admin, require_password_confirmation};
use crate::models::User;

pub fn routes(route: &mut Router) {
    route.get("/", welcome::show);
    route.get("/foundry", pages::foundry);
    route.get("/skills", pages::skills);
    route.get("/stats", pages::stats);
    route.get("/todoticket", pages::todoticket);
    route.get("/donations", donations::show);
    route.get("/character", character::show);
    route.get("/inventory", inventory::show);
    route.get("/api/user", user_auth::api_user);
    route.get("/.well-known/passkey-endpoints", user_auth::passkey_endpoints);

    route.middleware(RedirectIfAuthenticated).group(|route| {
        route.get("/login", user_auth::show_login);
        route.post("/login", user_auth::login);
        route.get("/passkeys/login/options", laravel_passkey::http::login_options::<User>);
        route.post("/passkeys/login", user_auth::passkey_login);
        route.get("/register", user_auth::show_register);
        route
            .post("/register", user_auth::register)
            .middleware(protect_against_spam);
        route.get("/forgot-password", user_auth::show_forgot_password);
        route
            .post("/forgot-password", user_auth::send_reset_link)
            .middleware(protect_against_spam);
        route.get("/reset-password/{token}", user_auth::show_reset_password);
        route.post("/reset-password", user_auth::reset_password);
        route.get("/two-factor-challenge", user_auth::show_two_factor_challenge);
        route.post("/two-factor-challenge", user_auth::verify_two_factor_challenge);

        route.get("/admin/login", auth::show_login);
        route.post("/admin/login", auth::login);
        route.get("/admin/two-factor-challenge", auth::show_two_factor_challenge);
        route.post("/admin/two-factor-challenge", auth::verify_two_factor_challenge);
    });

    route.middleware(Authenticate).group(|route| {
        route.post("/logout", user_auth::logout);
        route.get("/dashboard", user_auth::redirect_to_current_team_dashboard);

        route.get("/email/verify", user_auth::verification_notice);
        route.get("/email/verify/{id}/{hash}", user_auth::verify_email);
        route.post("/email/verification-notification", user_auth::resend_verification);

        route.get("/user/confirm-password", user_auth::show_confirm_password);
        route.post("/user/confirm-password", user_auth::confirm_password);
        route.get(
            "/passkeys/confirm/options",
            laravel_passkey::http::confirm_options::<User>,
        );
        route.post("/passkeys/confirm", user_auth::passkey_confirm);

        route.get("/invitations/{invitation}/accept", user_teams::accept_invitation);
        route.post("/invitations/{invitation}/decline", user_teams::decline_invitation);

        route.get("/settings", user_settings::redirect_to_profile);
        route.get("/settings/profile", user_settings::show_profile);
        route.post("/settings/profile", user_settings::update_profile);
        route.post("/settings/profile/delete", user_settings::destroy_account);

        route.middleware(RequireVerifiedEmail).group(|route| {
            route.get("/team/{current_team}/dashboard", user_teams::dashboard);
            route.post("/teams/switch", user_teams::switch_team);
            route.post("/teams", user_teams::create_team);

            route.get("/settings/appearance", user_settings::show_appearance);
            route.get("/settings/teams", user_teams::teams_index);
            route.get("/settings/teams/{team}", user_teams::teams_edit);
            route.post("/settings/teams/{team}", user_teams::teams_update);
            route.post("/settings/teams/{team}/invitations", user_teams::teams_invite);
            route.delete(
                "/settings/teams/{team}/invitations/{id}",
                user_teams::teams_cancel_invitation,
            );
            route.post(
                "/settings/teams/{team}/members/{user_id}",
                user_teams::teams_update_member,
            );
            route.delete(
                "/settings/teams/{team}/members/{user_id}",
                user_teams::teams_remove_member,
            );
            route.post("/settings/teams/{team}/leave", user_teams::teams_leave);
            route.post("/settings/teams/{team}/delete", user_teams::teams_destroy);

            route.middleware(require_password_confirmation).group(|route| {
                route.get("/settings/security", user_settings::show_security);
                route.post("/settings/security/password", user_settings::update_password);
                route.post("/settings/security/two-factor/enable", user_settings::begin_two_factor);
                route.post(
                    "/settings/security/two-factor/confirm",
                    user_settings::confirm_two_factor,
                );
                route.post(
                    "/settings/security/two-factor/recovery-codes",
                    user_settings::regenerate_recovery_codes,
                );
                route.post(
                    "/settings/security/two-factor/disable",
                    user_settings::disable_two_factor,
                );
                route.get(
                    "/user/passkeys/options",
                    laravel_passkey::http::registration_options::<User>,
                );
                route.post("/user/passkeys", laravel_passkey::http::store::<User>);
                route.delete("/user/passkeys/{passkey}", laravel_passkey::http::destroy::<User>);
            });
        });
    });

    route.middleware(require_admin).group(|route| {
        route.post("/admin/logout", auth::logout);

        route.get("/admin", admin::dashboard::show);
        route.get("/admin/health", spatie_health::web::page);
        route.get("/admin/health.json", spatie_health::web::json);
        route.get("/admin/new", admin::dashboard::redirect_new_team);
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
        route.get(
            "/admin/transactions/export.csv",
            admin::finance::transactions_export_csv,
        );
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
        route.get("/admin/items/export.csv", admin::inventory::items_export_csv);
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
        route.post("/admin/roles/{id}", admin::settings::roles_update);
        route.delete("/admin/roles/{id}", admin::settings::roles_destroy);

        route.get("/admin/{tenant}", admin::dashboard::redirect_legacy_tenant_root);
        route.get(
            "/admin/{tenant}/{resource}",
            admin::dashboard::redirect_legacy_tenant_resource,
        );
        route.get(
            "/admin/{tenant}/{resource}/create",
            admin::dashboard::redirect_legacy_tenant_resource,
        );
        route.get(
            "/admin/{tenant}/{resource}/{record}/edit",
            admin::dashboard::redirect_legacy_tenant_subpath,
        );
    });

    route.fallback(async || laravel::abort(404));
}
