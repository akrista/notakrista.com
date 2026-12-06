use laravel::auth::{Auth, Authenticated, EmailVerification, MustVerifyEmail, Passwords};
use laravel::container::Inject;
use laravel::hash::{self, Password};
use laravel::inertia::{self, Inertia, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::rate_limit::{self, Limit};
use laravel::validation::{ValidRequest, invalid};
use spatie_honeypot::Honeypot;

use crate::http::handlers::auth::{find_active_user_by_login, verify_argon2_hash};
use crate::http::handlers::user_teams;
use crate::http::middleware::PASSWORD_CONFIRMED_AT_KEY;
use crate::models::{Team, TeamInvitation, User};
use crate::services::teams::{ensure_current_team, invitation_is_active};
use crate::services::totp::verify_totp_code;

const USER_PENDING_2FA_ID_KEY: &str = "user_auth.two_factor_user_id";
const USER_PENDING_2FA_REMEMBER_KEY: &str = "user_auth.two_factor_remember";
const USER_PENDING_2FA_INVITATION_KEY: &str = "user_auth.two_factor_invitation";

#[laravel::query]
pub struct InvitationQuery {
    pub invitation: Option<String>,
}

#[laravel::query]
pub struct ResetPasswordQuery {
    pub email: Option<String>,
}

#[laravel::input]
#[validate(anyone)]
pub struct UserLoginForm {
    #[transform(lowercase)]
    #[validate(required, max_length(255))]
    pub email: String,
    #[validate(required)]
    pub password: Password,
    #[serde(default)]
    pub remember: bool,
    pub invitation: Option<String>,
}

#[laravel::input]
#[validate(anyone)]
pub struct UserRegisterForm {
    #[transform(lowercase)]
    #[validate(required, max_length(64))]
    pub username: String,
    #[validate(required, max_length(128))]
    pub firstname: String,
    #[validate(required, max_length(128))]
    pub lastname: String,
    #[transform(lowercase)]
    #[validate(required, email, max_length(255))]
    pub email: String,
    #[validate(required, password, confirmed)]
    pub password: Password,
    pub invitation: Option<String>,
}

#[laravel::input]
#[validate(anyone)]
pub struct UserTwoFactorForm {
    #[validate(max_length(64))]
    pub code: Option<String>,
    #[validate(max_length(64))]
    pub recovery_code: Option<String>,
}

#[laravel::input]
#[validate(anyone)]
pub struct ForgotPasswordForm {
    #[transform(lowercase)]
    #[validate(required, email, max_length(255))]
    pub email: String,
}

#[laravel::input]
#[validate(anyone)]
pub struct ResetPasswordForm {
    #[validate(required)]
    pub token: String,
    #[transform(lowercase)]
    #[validate(required, email, max_length(255))]
    pub email: String,
    #[validate(required, password, confirmed)]
    pub password: Password,
}

#[laravel::input]
#[validate(authenticated)]
pub struct ConfirmPasswordForm {
    #[validate(required)]
    pub password: Password,
}

async fn resolve_invitation_banner(code_opt: Option<&str>) -> laravel::Result<Option<serde_json::Value>> {
    let Some(code) = code_opt.map(str::trim).filter(|c| !c.is_empty()) else {
        return Ok(None);
    };

    let Some(inv) = TeamInvitation::query()
        .filter(TeamInvitation::code.eq(code))
        .first()
        .await?
    else {
        return Ok(None);
    };

    if !invitation_is_active(&inv) {
        return Ok(None);
    }

    let Some(team) = Team::query().filter(Team::id.eq(inv.team_id)).first().await? else {
        return Ok(None);
    };

    Ok(Some(serde_json::json!({
        "code": inv.code,
        "teamName": team.name,
        "email": inv.email,
    })))
}

#[laravel::auth::page(home)]
pub async fn redirect_to_current_team_dashboard(
    Authenticated(mut user): Authenticated<User>,
) -> laravel::Result<Redirect> {
    let team = ensure_current_team(&mut user).await?;
    Ok(Redirect::to(format!("/team/{}/dashboard", team.slug)))
}

#[laravel::auth::page(login)]
pub async fn show_login(Query(query): Query<InvitationQuery>) -> laravel::Result<Page> {
    let invitation = resolve_invitation_banner(query.invitation.as_deref()).await?;

    Ok(inertia::render(
        "auth/Login",
        props! {
            teamInvitation => invitation,
        },
    ))
}

pub async fn login(
    auth: Auth<User>,
    session: Session,
    input: ValidRequest<UserLoginForm>,
) -> laravel::Result<Redirect> {
    let limit = Limit::per_minute(5);
    let key = format!("user-login:{}|{}", input.email, input.request().ip());
    rate_limit::check(&key, limit).await??;

    let matched_user = find_active_user_by_login(&input.email).await?;

    let Some(mut user) = matched_user else {
        let _ = hash::make(&input.password).await;
        rate_limit::hit(&key, limit).await?;
        invalid!(email => "These credentials do not match our records.");
    };

    let password_matches = if user.password.as_str().starts_with("$argon2") {
        let matched = verify_argon2_hash(input.password.as_str(), user.password.as_str());
        if matched {
            let upgraded = hash::make(&input.password).await?;
            update!(user { password: upgraded }).await?;
        }
        matched
    } else {
        hash::check(&input.password, &user.password).await
    };

    if !password_matches {
        rate_limit::hit(&key, limit).await?;
        invalid!(email => "These credentials do not match our records.");
    }

    rate_limit::clear(&key).await?;

    let inv_code = input
        .invitation
        .as_deref()
        .map(str::trim)
        .filter(|c| !c.is_empty())
        .map(str::to_owned);

    if user.has_confirmed_two_factor() {
        session.put(USER_PENDING_2FA_ID_KEY, user.id);
        session.put(USER_PENDING_2FA_REMEMBER_KEY, input.remember);
        if let Some(code) = inv_code {
            session.put(USER_PENDING_2FA_INVITATION_KEY, code);
        } else {
            session.forget(USER_PENDING_2FA_INVITATION_KEY);
        }
        return Ok(Redirect::to("/two-factor-challenge"));
    }

    auth.login(&user).remember(input.remember).await?;
    session.put(PASSWORD_CONFIRMED_AT_KEY, laravel::now().timestamp().as_second());

    let team = ensure_current_team(&mut user).await?;

    if let Some(code) = inv_code {
        return Ok(Redirect::to(format!("/invitations/{code}/accept")));
    }

    Ok(Redirect::intended(user_teams::dashboard, team.slug))
}

pub async fn show_register(honeypot: Inject<Honeypot>, Query(query): Query<InvitationQuery>) -> laravel::Result<Page> {
    let invitation = resolve_invitation_banner(query.invitation.as_deref()).await?;

    Ok(inertia::render(
        "auth/Register",
        props! {
            teamInvitation => invitation,
            honeypot => honeypot.fields()?,
        },
    ))
}

pub async fn register(
    auth: Auth<User>,
    session: Session,
    verification: EmailVerification<User>,
    input: ValidRequest<UserRegisterForm>,
) -> laravel::Result<Redirect> {
    let limit = Limit::per_minute(5);
    let key = format!("register:{}", input.request().ip());
    rate_limit::check(&key, limit).await??;
    rate_limit::hit(&key, limit).await?;

    let uname = input.username.trim().to_lowercase();
    if uname.is_empty() {
        invalid!(username => "A username is required.");
    }

    if User::query()
        .filter(User::email.eq(&input.email))
        .first()
        .await?
        .is_some()
    {
        invalid!(email => "That email address is already registered.");
    }

    if User::query().filter(User::username.eq(&uname)).first().await?.is_some() {
        invalid!(username => "That username is already taken.");
    }

    let first = input.firstname.trim().to_string();
    let last = input.lastname.trim().to_string();
    let full_name = format!("{first} {last}").trim().to_string();

    let mut user = create!(User {
        name: full_name,
        username: Some(uname),
        firstname: Some(first),
        lastname: Some(last),
        email: input.email.clone(),
        password: &input.password,
        is_admin: false,
    })
    .await?;

    let _team = ensure_current_team(&mut user).await?;
    auth.login(&user).await?;
    session.put(PASSWORD_CONFIRMED_AT_KEY, laravel::now().timestamp().as_second());

    verification.send_link(&user).await?;

    if let Some(code) = input.invitation.as_deref().map(str::trim).filter(|c| !c.is_empty()) {
        return Ok(Redirect::to(format!("/invitations/{code}/accept")));
    }

    Ok(Redirect::to("/email/verify").with("status", "verification-link-sent"))
}

pub async fn show_two_factor_challenge(session: Session) -> laravel::Result<Response> {
    let Some(_pending_id) = session.get::<i64>(USER_PENDING_2FA_ID_KEY) else {
        return Ok(Redirect::to("/login").into_response());
    };

    Ok(inertia::render("auth/TwoFactorChallenge", props! {}).into_response())
}

pub async fn verify_two_factor_challenge(
    auth: Auth<User>,
    session: Session,
    input: ValidRequest<UserTwoFactorForm>,
) -> laravel::Result<Redirect> {
    let Some(user_id) = session.get::<i64>(USER_PENDING_2FA_ID_KEY) else {
        return Ok(Redirect::to("/login"));
    };
    let remember = session.get::<bool>(USER_PENDING_2FA_REMEMBER_KEY).unwrap_or(false);
    let pending_invitation = session.get::<String>(USER_PENDING_2FA_INVITATION_KEY);

    let limit = Limit::per_minute(5);
    let key = format!("user-2fa:{user_id}|{}", input.request().ip());
    rate_limit::check(&key, limit).await??;

    let Some(mut user) = User::query()
        .filter(User::id.eq(user_id) & User::deleted_at.is_null())
        .first()
        .await?
    else {
        session.forget(USER_PENDING_2FA_ID_KEY);
        session.forget(USER_PENDING_2FA_REMEMBER_KEY);
        session.forget(USER_PENDING_2FA_INVITATION_KEY);
        return Ok(Redirect::to("/login"));
    };

    let Some(secret) = user.two_factor_secret.as_ref() else {
        session.forget(USER_PENDING_2FA_ID_KEY);
        session.forget(USER_PENDING_2FA_REMEMBER_KEY);
        session.forget(USER_PENDING_2FA_INVITATION_KEY);
        return Ok(Redirect::to("/login"));
    };

    let now_secs = laravel::now().timestamp().as_second().max(0) as u64;
    let submitted_code = input.code.as_deref().unwrap_or("").trim();
    let submitted_recovery = input.recovery_code.as_deref().unwrap_or("").trim();
    let submitted = if !submitted_recovery.is_empty() {
        submitted_recovery
    } else {
        submitted_code
    };

    if submitted.is_empty() {
        invalid!(code => "Please enter an authentication code or recovery code.");
    }

    let mut verified = if submitted_recovery.is_empty() {
        verify_totp_code(secret, submitted, now_secs)
    } else {
        false
    };

    if !verified && let Some(existing_codes) = user.two_factor_recovery_codes.as_ref() {
        let normalized = submitted.to_uppercase();
        if let Some(pos) = existing_codes
            .iter()
            .position(|code| code.eq_ignore_ascii_case(&normalized))
        {
            let mut remaining: Vec<String> = (**existing_codes).clone();
            remaining.remove(pos);
            update!(user {
                two_factor_recovery_codes: remaining,
            })
            .await?;
            verified = true;
        }
    }

    if !verified {
        rate_limit::hit(&key, limit).await?;
        invalid!(code => "The provided two-factor authentication code was invalid.");
    }

    rate_limit::clear(&key).await?;
    session.forget(USER_PENDING_2FA_ID_KEY);
    session.forget(USER_PENDING_2FA_REMEMBER_KEY);
    session.forget(USER_PENDING_2FA_INVITATION_KEY);

    auth.login(&user).remember(remember).await?;
    session.put(PASSWORD_CONFIRMED_AT_KEY, laravel::now().timestamp().as_second());

    let team = ensure_current_team(&mut user).await?;

    if let Some(code) = pending_invitation.filter(|c| !c.is_empty()) {
        return Ok(Redirect::to(format!("/invitations/{code}/accept")));
    }

    Ok(Redirect::intended(user_teams::dashboard, team.slug))
}

pub async fn show_forgot_password(honeypot: Inject<Honeypot>) -> laravel::Result<Page> {
    Ok(inertia::render(
        "auth/ForgotPassword",
        props! {
            honeypot => honeypot.fields()?,
        },
    ))
}

pub async fn send_reset_link(
    passwords: Passwords<User>,
    input: ValidRequest<ForgotPasswordForm>,
) -> laravel::Result<Redirect> {
    let limit = Limit::per_minute(5);
    let key = format!("forgot-password:{}|{}", input.email, input.request().ip());
    rate_limit::check(&key, limit).await??;
    rate_limit::hit(&key, limit).await?;

    let is_active = User::query()
        .filter(User::email.eq(&input.email) & User::deleted_at.is_null())
        .first()
        .await?
        .is_some();

    if is_active {
        passwords.send_reset_link(&input.email).await?;
    }

    Ok(Redirect::back().with(
        "status",
        "If an account exists for that email address, we have emailed a password reset link.",
    ))
}

#[laravel::auth::page(reset_password)]
pub async fn show_reset_password(Params(token): Params<String>, Query(query): Query<ResetPasswordQuery>) -> Page {
    inertia::render(
        "auth/ResetPassword",
        props! {
            token => token,
            email => query.email.unwrap_or_default(),
        },
    )
}

pub async fn reset_password(
    passwords: Passwords<User>,
    input: ValidRequest<ResetPasswordForm>,
) -> laravel::Result<Redirect> {
    let limit = Limit::per_minute(5);
    let key = format!("reset-password:{}|{}", input.email, input.request().ip());
    rate_limit::check(&key, limit).await??;
    rate_limit::hit(&key, limit).await?;

    let target = User::query()
        .filter(User::email.eq(&input.email) & User::deleted_at.is_null())
        .first()
        .await?;
    if target.is_none() {
        invalid!(email => "This password reset token is invalid.");
    }

    passwords.reset(&input.email, &input.token, &input.password).await?;
    rate_limit::clear(&key).await?;

    Ok(Redirect::to("/login").with("status", "Your password has been reset. You can now sign in."))
}

#[laravel::auth::page(verification_notice)]
pub async fn verification_notice(Authenticated(mut user): Authenticated<User>) -> laravel::Result<Response> {
    if user.has_verified_email() {
        let team = ensure_current_team(&mut user).await?;
        return Ok(Redirect::to(format!("/team/{}/dashboard", team.slug)).into_response());
    }

    Ok(inertia::render("auth/VerifyEmail", props! {}).into_response())
}

#[laravel::auth::page(verify_email)]
pub async fn verify_email(verification: EmailVerification<User>) -> laravel::Result<Redirect> {
    let mut user = verification.verify().await?;
    let team = ensure_current_team(&mut user).await?;

    Ok(Redirect::to(format!("/team/{}/dashboard?verified=1", team.slug)).with("status", "Email address verified."))
}

pub async fn resend_verification(
    Authenticated(user): Authenticated<User>,
    verification: EmailVerification<User>,
    request: Request,
) -> laravel::Result<Redirect> {
    let limit = Limit::per_minute(6);
    let key = format!("verify-email:{}|{}", user.id, request.ip());
    rate_limit::check(&key, limit).await??;
    rate_limit::hit(&key, limit).await?;

    verification.send_link(&user).await?;

    Ok(Redirect::back().with("status", "verification-link-sent"))
}

pub async fn show_confirm_password(Authenticated(_user): Authenticated<User>) -> Page {
    inertia::render("auth/ConfirmPassword", props! {})
}

pub async fn confirm_password(
    Authenticated(mut user): Authenticated<User>,
    session: Session,
    Valid(form): Valid<ConfirmPasswordForm>,
) -> laravel::Result<Redirect> {
    let matches = if user.password.as_str().starts_with("$argon2") {
        let ok = verify_argon2_hash(form.password.as_str(), user.password.as_str());
        if ok {
            let upgraded = hash::make(&form.password).await?;
            update!(user { password: upgraded }).await?;
        }
        ok
    } else {
        hash::check(&form.password, &user.password).await
    };

    if !matches {
        invalid!(password => "The provided password does not match your current password.");
    }

    session.put(PASSWORD_CONFIRMED_AT_KEY, laravel::now().timestamp().as_second());

    let team = ensure_current_team(&mut user).await?;
    Ok(Redirect::intended(user_teams::dashboard, team.slug))
}

pub async fn logout(auth: Auth<User>, inertia: Inertia) -> laravel::Result<Redirect> {
    auth.logout().await?;
    inertia.clear_history();

    Ok(Redirect::to("/"))
}

pub async fn api_user(request: Request) -> laravel::Result<Response> {
    let Some(user) = request.user::<User>().await?.filter(|u| u.deleted_at.is_none()) else {
        return Ok((
            laravel::http::StatusCode::UNAUTHORIZED,
            Json(serde_json::json!({ "message": "Unauthenticated." })),
        )
            .into_response());
    };

    Ok(Json(user.to_shared()).into_response())
}

pub async fn passkey_endpoints() -> Json<serde_json::Value> {
    let security_url = laravel::url::to("/settings/security");
    Json(serde_json::json!({
        "enroll": security_url,
        "manage": security_url,
    }))
}

fn parse_passkey_assertion(
    input: &serde_json::Map<String, serde_json::Value>,
) -> laravel::Result<(
    laravel_passkey::webauthn_proto::PublicKeyCredential,
    bool,
    Option<String>,
)> {
    let Some(raw_cred) = input.get("credential").filter(|v| !v.is_null()) else {
        invalid!(credential => "The credential field is required.");
    };

    let Ok(credential) =
        serde_json::from_value::<laravel_passkey::webauthn_proto::PublicKeyCredential>(raw_cred.clone())
    else {
        invalid!(credential => "Invalid credential format.");
    };

    let remember = match input.get("remember") {
        None | Some(serde_json::Value::Null) => false,
        Some(serde_json::Value::Bool(b)) => *b,
        Some(serde_json::Value::Number(n)) => n.as_i64() == Some(1),
        Some(serde_json::Value::String(s)) => matches!(s.as_str(), "1" | "true"),
        Some(_) => false,
    };

    let invitation = input
        .get("invitation")
        .and_then(serde_json::Value::as_str)
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(str::to_owned);

    Ok((credential, remember, invitation))
}

pub async fn passkey_login(auth: Auth<User>, session: Session, mut request: Request) -> laravel::Result<Response> {
    let limit = Limit::per_minute(6);
    let rate_key = format!("passkey-login:{}", request.ip());
    rate_limit::check(&rate_key, limit).await??;

    request.load_input().await?;
    let input = request
        .parse::<serde_json::Map<String, serde_json::Value>>()
        .unwrap_or_default();
    let (credential, remember, invitation) = parse_passkey_assertion(&input)?;

    let options = session
        .pull::<String>(laravel_passkey::http::VERIFICATION_OPTIONS)
        .filter(|serialized| !serialized.is_empty())
        .and_then(|serialized| laravel_passkey::VerificationOptions::from_json(&serialized).ok());

    let Some(options) = options else {
        rate_limit::hit(&rate_key, limit).await?;
        invalid!(credential => "Passkey verification session expired. Please try again.");
    };

    let passkey = match laravel_passkey::actions::verify_passkey::<User>(&credential, &options, None).await {
        Ok(pk) => pk,
        Err(err) => {
            rate_limit::hit(&rate_key, limit).await?;
            return Err(err);
        }
    };

    let Some(mut user) = passkey.user::<User>().await?.filter(|u| u.deleted_at.is_none()) else {
        rate_limit::hit(&rate_key, limit).await?;
        invalid!(credential => "Unable to sign in with this account.");
    };

    rate_limit::clear(&rate_key).await?;

    auth.login(&user).remember(remember).await?;
    session.put(PASSWORD_CONFIRMED_AT_KEY, laravel::now().timestamp().as_second());

    let team = ensure_current_team(&mut user).await?;
    let target = if let Some(code) = invitation {
        format!("/invitations/{code}/accept")
    } else if let Some(intended) = session.pull::<String>("url.intended").filter(|u| !u.is_empty()) {
        intended
    } else {
        format!("/team/{}/dashboard", team.slug)
    };

    if request.wants_json() {
        return Ok(Json(serde_json::json!({ "redirect": target })).into_response());
    }

    Ok(Redirect::to(target).into_response())
}

pub async fn passkey_confirm(
    Authenticated(mut user): Authenticated<User>,
    session: Session,
    mut request: Request,
) -> laravel::Result<Response> {
    let limit = Limit::per_minute(6);
    let rate_key = format!("passkey-confirm:{}|{}", user.id, request.ip());
    rate_limit::check(&rate_key, limit).await??;

    request.load_input().await?;
    let input = request
        .parse::<serde_json::Map<String, serde_json::Value>>()
        .unwrap_or_default();
    let (credential, _, _) = parse_passkey_assertion(&input)?;

    let options = session
        .pull::<String>(laravel_passkey::http::VERIFICATION_OPTIONS)
        .filter(|serialized| !serialized.is_empty())
        .and_then(|serialized| laravel_passkey::VerificationOptions::from_json(&serialized).ok());

    let Some(options) = options else {
        rate_limit::hit(&rate_key, limit).await?;
        invalid!(credential => "Passkey verification session expired. Please try again.");
    };

    if let Err(err) = laravel_passkey::actions::verify_passkey(&credential, &options, Some(&user)).await {
        rate_limit::hit(&rate_key, limit).await?;
        return Err(err);
    }

    rate_limit::clear(&rate_key).await?;
    session.put(PASSWORD_CONFIRMED_AT_KEY, laravel::now().timestamp().as_second());

    let team = ensure_current_team(&mut user).await?;
    let target = session
        .pull::<String>("url.intended")
        .filter(|u| !u.is_empty())
        .unwrap_or_else(|| format!("/team/{}/dashboard", team.slug));

    if request.wants_json() {
        return Ok(Json(serde_json::json!({ "redirect": target })).into_response());
    }

    Ok(Redirect::to(target).into_response())
}
