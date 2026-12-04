use laravel::auth::{Auth, Authenticated, EmailVerification, MustVerifyEmail, RememberToken};
use laravel::hash::{self, Password};
use laravel::http::UploadedFile;
use laravel::inertia::{self, Inertia, Page, props};
use laravel::model::update;
use laravel::prelude::*;
use laravel::time::Timestamp;
use laravel::validation::invalid;
use laravel_passkey::Passkey;
use serde::Serialize;

use crate::http::handlers::auth::verify_argon2_hash;
use crate::models::User;
use crate::services::media_uploads::store_uploaded_image;
use crate::services::totp::{
    build_otpauth_uri, build_qr_svg, generate_recovery_codes, generate_totp_secret, verify_totp_code,
};

const USER_2FA_REVEALED_CODES_KEY: &str = "user_2fa_revealed_codes";
const USER_2FA_SETUP_ACTIVE_KEY: &str = "user_2fa_setup_active";

#[laravel::input]
#[validate(authenticated)]
pub struct UserProfileForm {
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
    pub avatar_file: Option<UploadedFile>,
    #[serde(default)]
    pub remove_avatar: bool,
}

#[laravel::input]
#[validate(authenticated)]
pub struct DeleteAccountForm {
    #[validate(required)]
    pub current_password: Password,
}

#[laravel::input]
#[validate(authenticated)]
pub struct UserUpdatePasswordForm {
    #[validate(required)]
    pub current_password: Password,
    #[validate(required, password, confirmed)]
    pub password: Password,
}

#[laravel::input]
#[validate(authenticated)]
pub struct UserConfirmTotpForm {
    #[validate(required, max_length(16))]
    pub code: String,
}

pub async fn redirect_to_profile() -> Redirect {
    Redirect::to("/settings/profile")
}

pub async fn show_profile(Authenticated(user): Authenticated<User>) -> Page {
    inertia::render(
        "settings/Profile",
        props! {
            profile => user.to_shared(),
            mustVerifyEmail => true,
            canDeleteAccount => user.has_verified_email(),
        },
    )
}

pub async fn update_profile(
    Authenticated(mut user): Authenticated<User>,
    verification: EmailVerification<User>,
    Valid(form): Valid<UserProfileForm>,
) -> laravel::Result<Redirect> {
    let uname = form.username.trim().to_lowercase();
    if uname.is_empty() {
        invalid!(username => "A username is required.");
    }

    let conflict_email = User::query()
        .filter(User::email.eq(&form.email) & User::id.ne(user.id))
        .first()
        .await?;
    if conflict_email.is_some() {
        invalid!(email => "That email address is already in use.");
    }

    let conflict_uname = User::query()
        .filter(User::username.eq(&uname) & User::id.ne(user.id))
        .first()
        .await?;
    if conflict_uname.is_some() {
        invalid!(username => "That username is already in use.");
    }

    let first = form.firstname.trim().to_string();
    let last = form.lastname.trim().to_string();
    let full_name = format!("{first} {last}").trim().to_string();
    let email_changed = !user.email.eq_ignore_ascii_case(&form.email);

    let next_avatar = if let Some(ref file) = form.avatar_file {
        Some(store_uploaded_image(file, "avatars", "avatar_file").await?)
    } else if form.remove_avatar {
        None
    } else {
        user.avatar_url.clone()
    };

    if email_changed {
        update!(user {
            name: full_name,
            username: Some(uname),
            firstname: Some(first),
            lastname: Some(last),
            email: form.email,
            avatar_url: next_avatar,
            email_verified_at: None::<Timestamp>,
        })
        .await?;

        verification.send_link(&user).await?;
    } else {
        update!(user {
            name: full_name,
            username: Some(uname),
            firstname: Some(first),
            lastname: Some(last),
            email: form.email,
            avatar_url: next_avatar,
        })
        .await?;
    }

    Ok(Redirect::to("/settings/profile").with("status", "Profile saved."))
}

pub async fn destroy_account(
    auth: Auth<User>,
    Authenticated(mut user): Authenticated<User>,
    inertia: Inertia,
    Valid(form): Valid<DeleteAccountForm>,
) -> laravel::Result<Redirect> {
    if !user.has_verified_email() {
        return Err(laravel::abort(403));
    }

    let matches = if user.password.as_str().starts_with("$argon2") {
        verify_argon2_hash(form.current_password.as_str(), user.password.as_str())
    } else {
        hash::check(&form.current_password, &user.password).await
    };

    if !matches {
        invalid!(current_password => "The provided password does not match your current password.");
    }

    auth.logout().await?;
    inertia.clear_history();

    update!(user {
        remember_token: None::<RememberToken>,
        deleted_at: Some(laravel::now().timestamp()),
    })
    .await?;

    Ok(Redirect::to("/"))
}

#[derive(Serialize)]
struct SecurityPasskeyRow {
    id: i64,
    name: String,
    authenticator: Option<String>,
    created_at_diff: String,
    last_used_at_diff: Option<String>,
}

fn format_relative_time(ts: &Timestamp) -> String {
    let now_secs = laravel::now().timestamp().as_second();
    let diff = (now_secs - ts.as_second()).max(0);

    if diff < 60 {
        "just now".to_string()
    } else if diff < 3_600 {
        let mins = diff / 60;
        if mins == 1 {
            "1 minute ago".to_string()
        } else {
            format!("{mins} minutes ago")
        }
    } else if diff < 86_400 {
        let hours = diff / 3_600;
        if hours == 1 {
            "1 hour ago".to_string()
        } else {
            format!("{hours} hours ago")
        }
    } else if diff < 2_592_000 {
        let days = diff / 86_400;
        if days == 1 {
            "1 day ago".to_string()
        } else {
            format!("{days} days ago")
        }
    } else if diff < 31_536_000 {
        let months = diff / 2_592_000;
        if months == 1 {
            "1 month ago".to_string()
        } else {
            format!("{months} months ago")
        }
    } else {
        let years = diff / 31_536_000;
        if years == 1 {
            "1 year ago".to_string()
        } else {
            format!("{years} years ago")
        }
    }
}

pub async fn show_security(Authenticated(mut user): Authenticated<User>, session: Session) -> laravel::Result<Page> {
    let setup_active = session.pull::<bool>(USER_2FA_SETUP_ACTIVE_KEY).unwrap_or(false);

    if !user.has_confirmed_two_factor() && !setup_active && user.two_factor_secret.is_some() {
        update!(user {
            two_factor_secret: None::<String>,
            two_factor_recovery_codes: None::<Vec<String>>,
            two_factor_confirmed_at: None::<Timestamp>,
        })
        .await?;
    }

    let has_confirmed = user.has_confirmed_two_factor();
    let pending_secret = if !has_confirmed {
        user.two_factor_secret.as_ref().map(|s| (**s).clone())
    } else {
        None
    };

    let otpauth_uri = pending_secret
        .as_deref()
        .map(|sec| build_otpauth_uri("notakrista.com", &user.email, sec));
    let qr_code_svg = otpauth_uri.as_deref().and_then(build_qr_svg);

    let recovery_count = user
        .two_factor_recovery_codes
        .as_ref()
        .map(|codes| codes.len())
        .unwrap_or(0);

    let revealed_codes: Option<Vec<String>> = session.pull(USER_2FA_REVEALED_CODES_KEY);
    let existing_codes: Vec<String> = if has_confirmed {
        user.two_factor_recovery_codes
            .as_ref()
            .map(|c| (**c).clone())
            .unwrap_or_default()
    } else {
        Vec::new()
    };

    let passkeys: Vec<SecurityPasskeyRow> = Passkey::query()
        .filter(Passkey::user_id.eq(user.id))
        .order_by(Passkey::id.desc())
        .get()
        .await?
        .into_iter()
        .map(|pk| SecurityPasskeyRow {
            id: pk.id,
            name: pk.name.clone(),
            authenticator: pk.authenticator().map(str::to_owned),
            created_at_diff: pk
                .created_at
                .as_ref()
                .map(format_relative_time)
                .unwrap_or_else(|| "recently".to_string()),
            last_used_at_diff: pk.last_used_at.as_ref().map(format_relative_time),
        })
        .collect();

    Ok(inertia::render(
        "settings/Security",
        props! {
            twoFactor => serde_json::json!({
                "enabled": has_confirmed,
                "pendingSecret": pending_secret,
                "otpauthUri": otpauth_uri,
                "qrCodeSvg": qr_code_svg,
                "recoveryCount": recovery_count,
                "revealedRecoveryCodes": revealed_codes,
                "recoveryCodes": existing_codes,
            }),
            passkeys => passkeys,
        },
    ))
}

pub async fn update_password(
    auth: Auth<User>,
    Authenticated(user): Authenticated<User>,
    Valid(form): Valid<UserUpdatePasswordForm>,
) -> laravel::Result<Redirect> {
    let matches = if user.password.as_str().starts_with("$argon2") {
        verify_argon2_hash(form.current_password.as_str(), user.password.as_str())
    } else {
        hash::check(&form.current_password, &user.password).await
    };

    if !matches {
        invalid!(current_password => "The provided password does not match your current password.");
    }

    auth.update_password(&form.password).await?;

    Ok(Redirect::to("/settings/security").with("status", "Password updated."))
}

pub async fn begin_two_factor(
    Authenticated(mut user): Authenticated<User>,
    session: Session,
) -> laravel::Result<Redirect> {
    let secret = generate_totp_secret();
    let codes = generate_recovery_codes(8);

    update!(user {
        two_factor_secret: &secret,
        two_factor_recovery_codes: codes,
        two_factor_confirmed_at: None::<Timestamp>,
    })
    .await?;

    session.put(USER_2FA_SETUP_ACTIVE_KEY, true);

    Ok(Redirect::to("/settings/security").with(
        "status",
        "Scan or enter your setup key and confirm with a 6-digit code.",
    ))
}

pub async fn confirm_two_factor(
    Authenticated(mut user): Authenticated<User>,
    session: Session,
    Valid(form): Valid<UserConfirmTotpForm>,
) -> laravel::Result<Redirect> {
    let Some(secret) = user.two_factor_secret.as_ref().map(|s| (**s).clone()) else {
        invalid!(code => "Generate a two-factor setup key first.");
    };

    let now_secs = laravel::now().timestamp().as_second().max(0) as u64;
    if !verify_totp_code(&secret, &form.code, now_secs) {
        session.put(USER_2FA_SETUP_ACTIVE_KEY, true);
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

    session.put(USER_2FA_REVEALED_CODES_KEY, codes);

    Ok(Redirect::to("/settings/security").with("status", "Two-factor authentication enabled."))
}

pub async fn regenerate_recovery_codes(
    Authenticated(mut user): Authenticated<User>,
    session: Session,
) -> laravel::Result<Redirect> {
    if !user.has_confirmed_two_factor() {
        return Ok(Redirect::to("/settings/security"));
    }

    let codes = generate_recovery_codes(8);
    update!(user {
        two_factor_recovery_codes: codes.clone(),
    })
    .await?;

    session.put(USER_2FA_REVEALED_CODES_KEY, codes);

    Ok(Redirect::to("/settings/security").with("status", "Recovery codes regenerated."))
}

pub async fn disable_two_factor(Authenticated(mut user): Authenticated<User>) -> laravel::Result<Redirect> {
    update!(user {
        two_factor_secret: None::<String>,
        two_factor_recovery_codes: None::<Vec<String>>,
        two_factor_confirmed_at: None::<Timestamp>,
    })
    .await?;

    Ok(Redirect::to("/settings/security").with("status", "Two-factor authentication disabled."))
}

pub async fn show_appearance(Authenticated(_user): Authenticated<User>) -> Page {
    inertia::render("settings/Appearance", props! {})
}
