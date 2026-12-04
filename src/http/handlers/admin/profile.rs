use laravel::auth::{Auth, Authenticated};
use laravel::hash::Password;
use laravel::http::UploadedFile;
use laravel::inertia::{self, Page, props};
use laravel::model::update;
use laravel::prelude::*;
use laravel::time::Timestamp;
use laravel::validation::invalid;

use crate::models::User;
use crate::services::media_uploads::store_uploaded_image;
use crate::services::totp::{build_otpauth_uri, generate_recovery_codes, generate_totp_secret, verify_totp_code};

#[laravel::input]
#[validate(authenticated)]
pub struct UpdateProfileForm {
    #[validate(required, max_length(255))]
    pub name: String,
    #[validate(max_length(64))]
    pub username: Option<String>,
    #[validate(max_length(128))]
    pub firstname: Option<String>,
    #[validate(max_length(128))]
    pub lastname: Option<String>,
    #[transform(lowercase)]
    #[validate(required, email, max_length(255))]
    pub email: String,
    pub avatar_file: Option<UploadedFile>,
    #[serde(default)]
    pub remove_avatar: bool,
}

#[laravel::input]
#[validate(authenticated)]
pub struct UpdatePasswordForm {
    #[validate(required, current_password)]
    pub current_password: Password,
    #[validate(required, password, confirmed)]
    pub password: Password,
}

#[laravel::input]
#[validate(authenticated)]
pub struct ConfirmTotpForm {
    #[validate(required, max_length(16))]
    pub code: String,
}

pub async fn show(user: Authenticated<User>, session: Session) -> Page {
    let has_confirmed = user.has_confirmed_two_factor();
    let pending_secret = if !has_confirmed {
        user.two_factor_secret.as_ref().map(|s| (**s).clone())
    } else {
        None
    };

    let otpauth_uri = pending_secret
        .as_deref()
        .map(|sec| build_otpauth_uri("notakrista.com", &user.email, sec));

    let recovery_count = user
        .two_factor_recovery_codes
        .as_ref()
        .map(|codes| codes.len())
        .unwrap_or(0);

    let revealed_codes: Option<Vec<String>> = session.pull("2fa_revealed_codes");

    inertia::render(
        "admin/Profile",
        props! {
            profile => user.to_shared(),
            twoFactor => serde_json::json!({
                "enabled": has_confirmed,
                "pendingSecret": pending_secret,
                "otpauthUri": otpauth_uri,
                "recoveryCount": recovery_count,
                "revealedRecoveryCodes": revealed_codes,
            }),
        },
    )
}

pub async fn update_profile(
    Authenticated(mut user): Authenticated<User>,
    Valid(form): Valid<UpdateProfileForm>,
) -> laravel::Result<Redirect> {
    let conflict_email = User::query()
        .filter(User::email.eq(&form.email) & User::id.ne(user.id))
        .first()
        .await?;
    if conflict_email.is_some() {
        invalid!(email => "That email address is already in use.");
    }

    let normalized_username = form
        .username
        .as_deref()
        .map(|u| u.trim().to_lowercase())
        .filter(|u| !u.is_empty());

    if let Some(ref uname) = normalized_username {
        let conflict_uname = User::query()
            .filter(User::username.eq(uname) & User::id.ne(user.id))
            .first()
            .await?;
        if conflict_uname.is_some() {
            invalid!(username => "That username is already in use.");
        }
    }

    let next_avatar = if let Some(ref file) = form.avatar_file {
        Some(store_uploaded_image(file, "avatars", "avatar_file").await?)
    } else if form.remove_avatar {
        None
    } else {
        user.avatar_url.clone()
    };

    update!(user {
        name: form.name,
        username: normalized_username,
        firstname: form.firstname,
        lastname: form.lastname,
        email: form.email,
        avatar_url: next_avatar,
    })
    .await?;

    Ok(Redirect::to("/admin/profile").with("status", "Profile updated."))
}

pub async fn update_password(auth: Auth<User>, Valid(form): Valid<UpdatePasswordForm>) -> laravel::Result<Redirect> {
    auth.update_password(&form.password).await?;

    Ok(Redirect::to("/admin/profile").with("status", "Password updated and other sessions invalidated."))
}

pub async fn begin_two_factor(Authenticated(mut user): Authenticated<User>) -> laravel::Result<Redirect> {
    let secret = generate_totp_secret();
    let codes = generate_recovery_codes(8);

    update!(user {
        two_factor_secret: &secret,
        two_factor_recovery_codes: codes,
        two_factor_confirmed_at: None::<Timestamp>,
    })
    .await?;

    Ok(Redirect::to("/admin/profile").with(
        "status",
        "Scan or enter your setup key and confirm with a 6-digit code.",
    ))
}

pub async fn confirm_two_factor(
    Authenticated(mut user): Authenticated<User>,
    session: Session,
    Valid(form): Valid<ConfirmTotpForm>,
) -> laravel::Result<Redirect> {
    let Some(secret) = user.two_factor_secret.as_ref().map(|s| (**s).clone()) else {
        invalid!(code => "Generate a two-factor setup key first.");
    };

    let now_secs = laravel::now().timestamp().as_second().max(0) as u64;
    if !verify_totp_code(&secret, &form.code, now_secs) {
        invalid!(code => "Invalid authenticator code. Check your device clock and try again.");
    }

    let codes = user
        .two_factor_recovery_codes
        .as_ref()
        .map(|c| (**c).clone())
        .unwrap_or_else(|| generate_recovery_codes(8));

    update!(user {
        two_factor_recovery_codes: codes.clone(),
        two_factor_confirmed_at: Some(laravel::now().timestamp()),
    })
    .await?;

    session.put("2fa_revealed_codes", codes);

    Ok(Redirect::to("/admin/profile").with("status", "Two-factor authentication enabled."))
}

pub async fn regenerate_recovery_codes(
    Authenticated(mut user): Authenticated<User>,
    session: Session,
) -> laravel::Result<Redirect> {
    if !user.has_confirmed_two_factor() {
        return Ok(Redirect::to("/admin/profile"));
    }

    let codes = generate_recovery_codes(8);
    update!(user {
        two_factor_recovery_codes: codes.clone(),
    })
    .await?;

    session.put("2fa_revealed_codes", codes);

    Ok(Redirect::to("/admin/profile").with("status", "Recovery codes regenerated."))
}

pub async fn disable_two_factor(Authenticated(mut user): Authenticated<User>) -> laravel::Result<Redirect> {
    update!(user {
        two_factor_secret: None::<String>,
        two_factor_recovery_codes: None::<Vec<String>>,
        two_factor_confirmed_at: None::<Timestamp>,
    })
    .await?;

    Ok(Redirect::to("/admin/profile").with("status", "Two-factor authentication disabled."))
}
