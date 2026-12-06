use app::models::{Category, Schedule, Transaction, User};
use app::services::totp::totp_code_at;
use laravel::db::{self, values};
use laravel::model::create;
use laravel::testing::prelude::*;

#[laravel::test]
async fn guests_are_redirected_to_admin_login_and_non_admins_receive_forbidden(
    app: Application,
) -> laravel::Result<()> {
    app.get("/admin").await.assert_redirect_to("/admin/login");
    app.get("/admin/health").await.assert_redirect_to("/admin/login");
    app.get("/admin/budget").await.assert_redirect_to("/admin/login");
    app.get("/admin/transactions/export.csv")
        .await
        .assert_redirect_to("/admin/login");
    app.get("/admin/items/export.csv")
        .await
        .assert_redirect_to("/admin/login");
    app.get("/login")
        .await
        .assert_ok()
        .assert_inertia()
        .component("auth/Login");

    let regular_user = User::factory().create().await?;
    app.get("/admin").acting_as(&regular_user).await.assert_status(403);

    Ok(())
}

#[laravel::test]
async fn admin_can_sign_in_by_email_or_username_including_php_2y_bcrypt_hashes(
    app: Application,
) -> laravel::Result<()> {
    // Standard PHP password_hash('password', PASSWORD_BCRYPT) ($2y$ prefix) stored in DB
    let now = laravel::now();
    db::table("users")
        .insert([values! {
            name: "Jorge Thomas",
            username: "akrista",
            firstname: "Jorge",
            lastname: "Thomas",
            email: "info@notakrista.com",
            email_verified_at: now.clone(),
            password: "$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi",
            is_admin: true,
            created_at: now.clone(),
            updated_at: now,
        }])
        .await?;

    let admin = User::query()
        .filter(User::email.eq("info@notakrista.com"))
        .first()
        .await?
        .expect("inserted php-hashed admin");

    let by_username = app
        .post("/admin/login")
        .form([("login", "AKRISTA"), ("password", "password")])
        .await;
    by_username.assert_redirect_to("/admin").assert_authenticated_as(&admin);

    let logged_out = app.post("/admin/logout").with_cookies_from(&by_username).await;
    logged_out.assert_redirect_to("/admin/login").assert_guest();

    let by_email = app
        .post("/admin/login")
        .form([("login", "info@notakrista.com"), ("password", "password")])
        .await;
    by_email.assert_redirect_to("/admin").assert_authenticated_as(&admin);

    Ok(())
}

#[laravel::test]
async fn admin_migrated_with_php_argon2id_hash_can_sign_in_and_rehashes_to_bcrypt(
    app: Application,
) -> laravel::Result<()> {
    // Generate a valid PHC $argon2id$ string just like PHP password_hash(..., PASSWORD_ARGON2ID)
    use argon2::{Argon2, PasswordHasher};
    let phc = Argon2::default()
        .hash_password(b"secret-bench-pass")
        .expect("argon2id hash")
        .to_string();
    assert!(phc.starts_with("$argon2id$"));

    let now = laravel::now();
    db::table("users")
        .insert([values! {
            name: "Argon Admin",
            username: "argonadmin",
            email: "argon@notakrista.com",
            email_verified_at: now.clone(),
            password: phc,
            is_admin: true,
            created_at: now.clone(),
            updated_at: now,
        }])
        .await?;

    let login_res = app
        .post("/admin/login")
        .form([("login", "argonadmin"), ("password", "secret-bench-pass")])
        .await;
    login_res.assert_redirect_to("/admin").assert_authenticated();

    let reloaded = User::query()
        .filter(User::username.eq("argonadmin"))
        .first()
        .await?
        .expect("reloaded argon admin");
    assert!(reloaded.password.as_str().starts_with("$2"));

    Ok(())
}

#[laravel::test]
async fn totp_two_factor_enrollment_challenge_and_single_use_recovery_codes_work(
    app: Application,
) -> laravel::Result<()> {
    let mut admin = create!(User::factory().admin() {
        username: Some("studioadmin".to_string()),
        password: "password",
    })
    .await?;

    app.post("/admin/profile/two-factor/enable")
        .acting_as(&admin)
        .await
        .assert_redirect_to("/admin/profile");

    admin = User::query()
        .filter(User::id.eq(admin.id))
        .first()
        .await?
        .expect("reloaded admin");
    let secret = admin
        .two_factor_secret
        .as_ref()
        .expect("generated pending totp secret")
        .to_string();

    let now_secs = laravel::now().timestamp().as_second().max(0) as u64;
    let valid_otp = totp_code_at(&secret, now_secs).expect("totp code");

    app.post("/admin/profile/two-factor/confirm")
        .acting_as(&admin)
        .form([("code", valid_otp.as_str())])
        .await
        .assert_redirect_to("/admin/profile");

    admin = User::query()
        .filter(User::id.eq(admin.id))
        .first()
        .await?
        .expect("confirmed admin");
    assert!(admin.has_confirmed_two_factor());
    let recovery_code = admin
        .two_factor_recovery_codes
        .as_ref()
        .expect("encrypted recovery codes")[0]
        .clone();

    // Password step should NOT authenticate immediately when 2FA is enabled
    let step1 = app
        .post("/admin/login")
        .form([("login", "studioadmin"), ("password", "password")])
        .await;
    step1.assert_redirect_to("/admin/two-factor-challenge").assert_guest();

    // Complete 2FA using single-use recovery code
    let step2 = app
        .post("/admin/two-factor-challenge")
        .with_cookies_from(&step1)
        .form([("code", recovery_code.as_str())])
        .await;
    step2.assert_redirect_to("/admin").assert_authenticated_as(&admin);

    // Recovery code must be consumed (7 left out of 8)
    let after_use = User::query()
        .filter(User::id.eq(admin.id))
        .first()
        .await?
        .expect("admin after recovery login");
    assert_eq!(after_use.two_factor_recovery_codes.as_ref().map(|c| c.len()), Some(7));

    Ok(())
}

#[laravel::test]
async fn backoffice_pages_crud_and_schedule_actions_work_end_to_end(app: Application) -> laravel::Result<()> {
    let admin = User::factory().admin().create().await?;

    for route in [
        "/admin",
        "/admin/budget",
        "/admin/profile",
        "/admin/accounts",
        "/admin/transactions",
        "/admin/schedules",
        "/admin/transaction-categories",
        "/admin/items",
        "/admin/categories",
        "/admin/mtg-cards",
        "/admin/yugioh-cards",
        "/admin/independencia-cards",
        "/admin/warframe",
        "/admin/home-phrases",
        "/admin/translations",
        "/admin/locales",
        "/admin/users",
        "/admin/roles",
    ] {
        app.get(route).acting_as(&admin).await.assert_ok();
    }

    let tech = Category::query()
        .filter(Category::slug.eq("tech"))
        .first()
        .await?
        .expect("tech category");

    // Create equipped RPG item via backoffice and confirm it appears on public /character
    app.post("/admin/items")
        .acting_as(&admin)
        .form([
            ("slug", "ergodox-ez"),
            ("category_id", tech.id.as_str()),
            ("rarity", "legendary"),
            ("icon", "⌨️"),
            ("name_en", "ErgoDox EZ"),
            ("name_es", "ErgoDox EZ"),
            ("type_en", "Split Keyboard"),
            ("type_es", "Teclado Dividido"),
            ("desc_en", "Ortholinear mechanical keyboard."),
            ("desc_es", "Teclado mecánico ortolineal."),
            ("stats_text", "+40 WPM\n+100 Ergonomics"),
            ("loadout", "ranked"),
            ("equipment_slot", "main_hand"),
            ("position", "1"),
        ])
        .await
        .assert_redirect_to("/admin/items");

    app.get("/character")
        .await
        .assert_ok()
        .assert_inertia()
        .component("Character")
        .equals("items.ranked_main_hand.name", "ErgoDox EZ");

    // Trigger schedule Post Now action via backoffice
    let first_schedule = Schedule::query().first().await?.expect("seeded schedule");
    let before_tx = Transaction::query().count().await?;

    app.post(format!("/admin/schedules/{}/post-now", first_schedule.id))
        .acting_as(&admin)
        .await
        .assert_redirect_to("/admin/schedules");

    let after_tx = Transaction::query().count().await?;
    assert_eq!(after_tx, before_tx + 1);

    let items_csv = app.get("/admin/items/export.csv").acting_as(&admin).await;
    items_csv
        .assert_ok()
        .assert_header("content-type", "text/csv; charset=utf-8");
    let items_csv_body = items_csv.text();
    assert!(items_csv_body.starts_with("id,slug,category,rarity,loadout,equipment_slot,position,"));
    assert!(items_csv_body.contains("ergodox-ez"));

    let tx_csv = app.get("/admin/transactions/export.csv").acting_as(&admin).await;
    tx_csv
        .assert_ok()
        .assert_header("content-type", "text/csv; charset=utf-8");
    let tx_csv_body = tx_csv.text();
    assert!(tx_csv_body.starts_with("id,occurred_on,direction,amount,currency,account,category,"));

    // Verify media URL normalization helper for both Filament relative paths and absolute /storage paths
    use app::services::media_uploads::resolve_public_media_url;
    assert_eq!(
        resolve_public_media_url(Some("avatars/sample.png")).as_deref(),
        Some("/storage/avatars/sample.png")
    );
    assert_eq!(
        resolve_public_media_url(Some("/images/qr/binance.png")).as_deref(),
        Some("/images/qr/binance.png")
    );

    // Verify all 142 Spatie permissions are seeded and assigned to the core admin role
    let registrar = laravel::resolve::<spatie_permission::PermissionRegistrar>().await?;
    let admin_role = registrar.find_role("admin", "web", None).await?;
    let assigned_perms = registrar.role(&admin_role).await?.permissions().await?;
    assert_eq!(assigned_perms.len(), 142);

    // Verify creating a custom role with selected permissions via /admin/roles
    app.post("/admin/roles")
        .acting_as(&admin)
        .json(serde_json::json!({
            "name": "auditor",
            "guard_name": "web",
            "permissions": ["view_any_transaction", "view_pulse"],
        }))
        .await
        .assert_redirect_to("/admin/roles");

    let auditor = registrar.find_role("auditor", "web", None).await?;
    let auditor_perms = registrar.role(&auditor).await?.permissions().await?;
    assert_eq!(auditor_perms.len(), 2);

    Ok(())
}
