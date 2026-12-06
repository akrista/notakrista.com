use app::models::{Team, TeamInvitation, TeamUser, User};
use app::services::teams::TeamInvitationMail;
use laravel::auth::{ResetPasswordEmail, VerificationEmail};
use laravel::mail;
use laravel::model::create;
use laravel::testing::prelude::*;

#[laravel::test]
async fn guests_redirect_to_login_and_authenticated_users_reach_team_dashboard(
    app: Application,
) -> laravel::Result<()> {
    app.get("/team/admin-team/dashboard").await.assert_redirect_to("/login");
    app.get("/settings/profile").await.assert_redirect_to("/login");
    app.get("/settings").await.assert_redirect_to("/login");

    let owner = create!(User::factory().admin() {
        username: Some("akrista".to_string()),
        firstname: Some("Jorge".to_string()),
        lastname: Some("Thomas".to_string()),
        password: "password",
    })
    .await?;

    let admin_team = create!(Team {
        name: "Admin Team".to_string(),
        slug: "admin-team".to_string(),
        owner_id: Some(owner.id),
        is_personal: true,
    })
    .await?;

    create!(TeamUser {
        team_id: admin_team.id,
        user_id: owner.id,
        role: "owner".to_string(),
    })
    .await?;

    let login_res = app
        .post("/login")
        .form([("email", "akrista"), ("password", "password")])
        .await;
    login_res
        .assert_redirect_to("/team/admin-team/dashboard")
        .assert_authenticated_as(&owner);

    app.get("/team/admin-team/dashboard")
        .with_cookies_from(&login_res)
        .await
        .assert_ok()
        .assert_inertia()
        .component("user/Dashboard")
        .equals("team.slug", "admin-team")
        .equals("team.name", "Admin Team");

    Ok(())
}

#[laravel::test]
async fn registration_email_verification_and_profile_access_work_end_to_end(app: Application) -> laravel::Result<()> {
    let fake_mail = mail::fake();

    let reg = app
        .post("/register")
        .form([
            ("username", "newbuilder"),
            ("firstname", "Ada"),
            ("lastname", "Lovelace"),
            ("email", "ada@example.com"),
            ("password", "SuperSecret123!"),
            ("password_confirmation", "SuperSecret123!"),
        ])
        .await;

    reg.assert_redirect_to("/email/verify").assert_authenticated();

    let queued = fake_mail.queued::<VerificationEmail>();
    assert_eq!(queued.len(), 1);
    let verify_url = queued[0].mailable().url.clone();
    let verify_path = verify_url
        .split_once("://")
        .and_then(|(_, rest)| rest.find('/').map(|idx| &rest[idx..]))
        .expect("relative verification path");

    // Unverified user can edit /settings/profile, but /dashboard redirects to /email/verify
    app.get("/settings/profile")
        .with_cookies_from(&reg)
        .await
        .assert_ok()
        .assert_inertia()
        .component("settings/Profile");

    let user = User::query()
        .filter(User::email.eq("ada@example.com"))
        .first()
        .await?
        .expect("registered user");
    let personal_team = Team::query()
        .filter(Team::owner_id.eq(user.id))
        .first()
        .await?
        .expect("auto-created personal team");

    app.get(format!("/team/{}/dashboard", personal_team.slug))
        .with_cookies_from(&reg)
        .await
        .assert_redirect_to("/email/verify");

    // Opening signed verification URL verifies the email and redirects to team dashboard
    app.get(verify_path)
        .with_cookies_from(&reg)
        .await
        .assert_redirect_to(format!("/team/{}/dashboard?verified=1", personal_team.slug));

    app.get(format!("/team/{}/dashboard", personal_team.slug))
        .with_cookies_from(&reg)
        .await
        .assert_ok()
        .assert_inertia()
        .component("user/Dashboard");

    // 4 additional duplicate registration attempts reach the 5/min IP limit; the 6th returns 429
    for _ in 0..4 {
        app.post("/register")
            .form([
                ("username", "dupbuilder"),
                ("firstname", "Ada"),
                ("lastname", "Lovelace"),
                ("email", "ada@example.com"),
                ("password", "SuperSecret123!"),
                ("password_confirmation", "SuperSecret123!"),
            ])
            .await
            .assert_invalid(&["email"]);
    }
    app.post("/register")
        .form([
            ("username", "dupbuilder"),
            ("firstname", "Ada"),
            ("lastname", "Lovelace"),
            ("email", "ada@example.com"),
            ("password", "SuperSecret123!"),
            ("password_confirmation", "SuperSecret123!"),
        ])
        .await
        .assert_status(429);

    Ok(())
}

#[laravel::test]
async fn team_creation_rename_invitations_roles_and_deletion_work(app: Application) -> laravel::Result<()> {
    let fake_mail = mail::fake();

    let owner = create!(User::factory() {
        username: Some("teamowner".to_string()),
        firstname: Some("Team".to_string()),
        lastname: Some("Owner".to_string()),
        email: "owner@example.com".to_string(),
    })
    .await?;

    let invitee = create!(User::factory() {
        username: Some("teammember".to_string()),
        firstname: Some("Team".to_string()),
        lastname: Some("Member".to_string()),
        email: "member@example.com".to_string(),
    })
    .await?;

    // Reserved team name is rejected
    app.post("/teams")
        .acting_as(&owner)
        .form([("name", "admin")])
        .await
        .assert_invalid(&["name"]);

    // Create a new workspace team
    app.post("/teams")
        .acting_as(&owner)
        .form([("name", "Foundry Ops")])
        .await
        .assert_redirect_to("/settings/teams/foundry-ops");

    // Rename regenerates slug
    app.post("/settings/teams/foundry-ops")
        .acting_as(&owner)
        .form([("name", "Foundry Guild")])
        .await
        .assert_redirect_to("/settings/teams/foundry-guild");

    // Invite member
    app.post("/settings/teams/foundry-guild/invitations")
        .acting_as(&owner)
        .form([("email", "member@example.com"), ("role", "member")])
        .await
        .assert_redirect_to("/settings/teams/foundry-guild");

    assert_eq!(fake_mail.queued::<TeamInvitationMail>().len(), 1);

    let invitation = TeamInvitation::query()
        .filter(TeamInvitation::email.eq("member@example.com"))
        .first()
        .await?
        .expect("stored invitation");

    // Invitee sees pending invitation on their dashboard and accepts it
    app.get(format!("/invitations/{}/accept", invitation.code))
        .acting_as(&invitee)
        .await
        .assert_redirect_to("/team/foundry-guild/dashboard");

    // Owner promotes member to admin
    app.post(format!("/settings/teams/foundry-guild/members/{}", invitee.id))
        .acting_as(&owner)
        .form([("role", "admin")])
        .await
        .assert_redirect_to("/settings/teams/foundry-guild");

    let updated_pivot = TeamUser::query()
        .filter(TeamUser::user_id.eq(invitee.id))
        .get()
        .await?
        .into_iter()
        .find(|p| p.role == "admin");
    assert!(updated_pivot.is_some());

    // Member can leave non-personal team
    app.post("/settings/teams/foundry-guild/leave")
        .acting_as(&invitee)
        .await
        .assert_redirect_to("/settings/teams");

    // Owner deletes non-personal team after typing exact name
    app.post("/settings/teams/foundry-guild/delete")
        .acting_as(&owner)
        .form([("name", "Foundry Guild")])
        .await
        .assert_redirect_to("/settings/teams");

    assert!(
        Team::query()
            .filter(Team::slug.eq("foundry-guild"))
            .first()
            .await?
            .is_none()
    );

    Ok(())
}

#[laravel::test]
async fn password_confirmation_gate_and_password_reset_flow_work(app: Application) -> laravel::Result<()> {
    let fake_mail = mail::fake();

    let user = create!(User::factory() {
        username: Some("secuser".to_string()),
        firstname: Some("Sec".to_string()),
        lastname: Some("User".to_string()),
        email: "sec@example.com".to_string(),
        password: "OldPassword123!",
    })
    .await?;

    // Unconfirmed session visiting /settings/security redirects to /user/confirm-password
    let gate = app.get("/settings/security").acting_as(&user).await;
    gate.assert_redirect_to("/user/confirm-password");

    let confirmed = app
        .post("/user/confirm-password")
        .with_cookies_from(&gate)
        .acting_as(&user)
        .form([("password", "OldPassword123!")])
        .await;
    confirmed.assert_redirect_to("/settings/security");

    app.get("/settings/security")
        .with_cookies_from(&confirmed)
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("settings/Security");

    // Password reset flow for guests
    app.post("/forgot-password")
        .form([("email", "sec@example.com")])
        .await
        .assert_redirect();

    let reset_emails = fake_mail.queued::<ResetPasswordEmail>();
    assert_eq!(reset_emails.len(), 1);
    let token = reset_emails[0].mailable().token.clone();

    app.post("/reset-password")
        .form([
            ("token", token.as_str()),
            ("email", "sec@example.com"),
            ("password", "NewPassword456!"),
            ("password_confirmation", "NewPassword456!"),
        ])
        .await
        .assert_redirect_to("/login");

    // User can now log in with the new password
    app.post("/login")
        .form([("email", "sec@example.com"), ("password", "NewPassword456!")])
        .await
        .assert_authenticated();

    // Burst attempts on POST /reset-password and POST /register hit 429 rate limits
    let guest_app = app;
    for _ in 0..5 {
        guest_app
            .post("/reset-password")
            .form([
                ("token", "bad-token"),
                ("email", "missing@example.com"),
                ("password", "AnotherSecret789!"),
                ("password_confirmation", "AnotherSecret789!"),
            ])
            .await
            .assert_invalid(&["email"]);
    }
    guest_app
        .post("/reset-password")
        .form([
            ("token", "bad-token"),
            ("email", "missing@example.com"),
            ("password", "AnotherSecret789!"),
            ("password_confirmation", "AnotherSecret789!"),
        ])
        .await
        .assert_status(429);

    Ok(())
}

#[laravel::test]
async fn api_user_expired_invitation_pruning_legacy_redirects_and_smtp_qr_helpers_work(
    app: Application,
) -> laravel::Result<()> {
    use app::config::services::SmtpConfig;
    use app::console::prune_expired_team_invitations;
    use app::services::smtp_transport::SmtpMailer;
    use app::services::totp::{build_otpauth_uri, build_qr_svg};
    use laravel::time::{Dates, ToSpan};

    // GET /api/user returns 401 for guests and 200 JSON for authenticated users
    app.get("/api/user").await.assert_status(401);

    let admin = create!(User::factory().admin() {
        username: Some("apiadmin".to_string()),
        email: "apiadmin@example.com".to_string(),
    })
    .await?;

    app.get("/api/user")
        .acting_as(&admin)
        .await
        .assert_ok()
        .assert_json_path("email", "apiadmin@example.com");

    // Legacy Filament tenant-prefixed URLs redirect permanently to flat /admin/* routes
    app.get("/admin/new")
        .acting_as(&admin)
        .await
        .assert_status(301)
        .assert_header("location", "/settings/teams");
    app.get("/admin/admin-team")
        .acting_as(&admin)
        .await
        .assert_status(301)
        .assert_header("location", "/admin");
    app.get("/admin/admin-team/budget-page")
        .acting_as(&admin)
        .await
        .assert_status(301)
        .assert_header("location", "/admin/budget");
    app.get("/admin/admin-team/warframe-accounts")
        .acting_as(&admin)
        .await
        .assert_status(301)
        .assert_header("location", "/admin/warframe");
    app.get("/admin/admin-team/transactions/create")
        .acting_as(&admin)
        .await
        .assert_status(301)
        .assert_header("location", "/admin/transactions");

    // Daily cron prunes expired invitations while preserving active ones
    let team = create!(Team {
        name: "Cron Team".to_string(),
        slug: "cron-team".to_string(),
        owner_id: Some(admin.id),
        is_personal: false,
    })
    .await?;

    create!(TeamInvitation {
        code: laravel::str::random(64),
        team_id: team.id,
        email: "old@example.com".to_string(),
        role: "member".to_string(),
        invited_by: admin.id,
        expires_at: Some(laravel::now().minus(1.days()).timestamp()),
    })
    .await?;

    create!(TeamInvitation {
        code: laravel::str::random(64),
        team_id: team.id,
        email: "fresh@example.com".to_string(),
        role: "member".to_string(),
        invited_by: admin.id,
        expires_at: Some(laravel::now().plus(2.days()).timestamp()),
    })
    .await?;

    let pruned = prune_expired_team_invitations().await?;
    assert_eq!(pruned, 1);
    assert_eq!(TeamInvitation::query().count().await?, 1);

    // SMTP transport builder & TOTP QR SVG builder validate cleanly
    let smtp_cfg = SmtpConfig {
        scheme: Some("smtp".to_string()),
        url: None,
        host: Some("smtp.example.com".to_string()),
        port: Some(587),
        username: Some("mailer".to_string()),
        password: Some("secret".to_string()),
        ehlo_domain: Some("notakrista.com".to_string()),
    };
    assert!(SmtpMailer::from_config(&smtp_cfg).is_ok());

    let uri = build_otpauth_uri("notakrista.com", "apiadmin@example.com", "JBSWY3DPEHPK3PXP");
    let svg = build_qr_svg(&uri).expect("qr svg");
    assert!(svg.contains("<svg"));

    // Verify passkey discovery and WebAuthn login challenge endpoints
    let endpoints = app.get("/.well-known/passkey-endpoints").await;
    endpoints.assert_ok();
    let endpoints_body: serde_json::Value = endpoints.json();
    assert!(
        endpoints_body["enroll"]
            .as_str()
            .is_some_and(|u| u.ends_with("/settings/security"))
    );

    let login_opts = app.get("/passkeys/login/options").await;
    login_opts.assert_ok();
    let opts_body: serde_json::Value = login_opts.json();
    assert!(opts_body["options"]["challenge"].as_str().is_some());

    Ok(())
}
