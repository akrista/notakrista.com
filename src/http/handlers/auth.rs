use argon2::{Argon2, PasswordHash as Argon2PasswordHash, PasswordVerifier};
use laravel::auth::Auth;
use laravel::hash::{self, Password};
use laravel::inertia::{self, Inertia, Page, props};
use laravel::model::update;
use laravel::prelude::*;
use laravel::rate_limit::{self, Limit};
use laravel::validation::{ValidRequest, invalid};

use crate::http::handlers::admin::dashboard;
use crate::models::User;
use crate::services::totp::verify_totp_code;

const PENDING_2FA_USER_KEY: &str = "auth.two_factor_user_id";
const PENDING_2FA_REMEMBER_KEY: &str = "auth.two_factor_remember";

#[laravel::input]
#[validate(anyone)]
pub struct LoginForm {
    #[transform(lowercase)]
    #[validate(required, max_length(255))]
    pub login: String,
    #[validate(required)]
    pub password: Password,
    #[serde(default)]
    pub remember: bool,
}

#[laravel::input]
#[validate(anyone)]
pub struct TwoFactorChallengeForm {
    #[validate(required, max_length(64))]
    pub code: String,
}

pub async fn show_login() -> Page {
    inertia::render("admin/auth/Login", props! {})
}

pub async fn login(auth: Auth<User>, session: Session, input: ValidRequest<LoginForm>) -> laravel::Result<Redirect> {
    let limit = Limit::per_minute(5);
    let key = format!("login:{}|{}", input.login, input.request().ip());
    rate_limit::check(&key, limit).await??;

    let matched_user = find_active_user_by_login(&input.login).await?;

    let Some(mut user) = matched_user else {
        let _ = hash::make(&input.password).await;
        rate_limit::hit(&key, limit).await?;
        invalid!(login => "These credentials do not match our records.");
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
        invalid!(login => "These credentials do not match our records.");
    }

    if !user.is_admin {
        rate_limit::hit(&key, limit).await?;
        invalid!(login => "This account does not have studio access.");
    }

    rate_limit::clear(&key).await?;

    if user.has_confirmed_two_factor() {
        session.put(PENDING_2FA_USER_KEY, user.id);
        session.put(PENDING_2FA_REMEMBER_KEY, input.remember);
        return Ok(Redirect::to("/admin/two-factor-challenge"));
    }

    auth.login(&user).remember(input.remember).await?;

    Ok(Redirect::intended(dashboard::show, ()))
}

pub async fn show_two_factor_challenge(session: Session) -> laravel::Result<Response> {
    let Some(_pending_id) = session.get::<i64>(PENDING_2FA_USER_KEY) else {
        return Ok(Redirect::to("/admin/login").into_response());
    };

    Ok(inertia::render("admin/auth/TwoFactorChallenge", props! {}).into_response())
}

pub async fn verify_two_factor_challenge(
    auth: Auth<User>,
    session: Session,
    input: ValidRequest<TwoFactorChallengeForm>,
) -> laravel::Result<Redirect> {
    let Some(user_id) = session.get::<i64>(PENDING_2FA_USER_KEY) else {
        return Ok(Redirect::to("/admin/login"));
    };
    let remember = session.get::<bool>(PENDING_2FA_REMEMBER_KEY).unwrap_or(false);

    let limit = Limit::per_minute(5);
    let key = format!("2fa:{user_id}|{}", input.request().ip());
    rate_limit::check(&key, limit).await??;

    let Some(mut user) = User::query()
        .filter(User::id.eq(user_id) & User::deleted_at.is_null() & User::is_admin.eq(true))
        .first()
        .await?
    else {
        session.forget(PENDING_2FA_USER_KEY);
        session.forget(PENDING_2FA_REMEMBER_KEY);
        return Ok(Redirect::to("/admin/login"));
    };

    let Some(secret) = user.two_factor_secret.as_ref() else {
        session.forget(PENDING_2FA_USER_KEY);
        session.forget(PENDING_2FA_REMEMBER_KEY);
        return Ok(Redirect::to("/admin/login"));
    };

    let now_secs = laravel::now().timestamp().as_second().max(0) as u64;
    let submitted = input.code.trim();

    let mut verified = verify_totp_code(secret, submitted, now_secs);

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
    session.forget(PENDING_2FA_USER_KEY);
    session.forget(PENDING_2FA_REMEMBER_KEY);

    auth.login(&user).remember(remember).await?;

    Ok(Redirect::intended(dashboard::show, ()))
}

pub async fn logout(auth: Auth<User>, inertia: Inertia) -> laravel::Result<Redirect> {
    auth.logout().await?;
    inertia.clear_history();

    Ok(Redirect::to("/admin/login").with("status", "Signed out of nk. studio."))
}

pub(crate) fn verify_argon2_hash(plain_password: &str, phc_hash: &str) -> bool {
    let Ok(parsed) = Argon2PasswordHash::new(phc_hash) else {
        return false;
    };

    Argon2::default()
        .verify_password(plain_password.as_bytes(), &parsed)
        .is_ok()
}

fn escape_like_literal(raw: &str) -> String {
    let mut escaped = String::with_capacity(raw.len());
    for ch in raw.chars() {
        if matches!(ch, '\\' | '%' | '_') {
            escaped.push('\\');
        }
        escaped.push(ch);
    }
    escaped
}

pub(crate) async fn find_active_user_by_login(login: &str) -> laravel::Result<Option<User>> {
    let normalized = login.trim().to_lowercase();
    if normalized.is_empty() {
        return Ok(None);
    }

    if let Some(exact) = User::query()
        .filter(User::deleted_at.is_null() & (User::email.eq(&normalized) | User::username.eq(&normalized)))
        .first()
        .await?
    {
        return Ok(Some(exact));
    }

    let escaped = escape_like_literal(&normalized);
    let candidate = User::query()
        .filter(User::deleted_at.is_null() & (User::email.like(&escaped) | User::username.like(&escaped)))
        .first()
        .await?;

    Ok(candidate.filter(|u| {
        u.email.eq_ignore_ascii_case(&normalized)
            || u.username
                .as_deref()
                .is_some_and(|uname| uname.eq_ignore_ascii_case(&normalized))
    }))
}

#[cfg(test)]
mod tests {
    use super::escape_like_literal;

    #[test]
    fn escapes_sql_like_wildcards_and_backslashes() {
        assert_eq!(escape_like_literal("akrista"), "akrista");
        assert_eq!(escape_like_literal("john_doe%1\\2"), "john\\_doe\\%1\\\\2");
    }
}
