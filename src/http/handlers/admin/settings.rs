use std::collections::HashMap;

use laravel::auth::Authenticated;
use laravel::db::{self, Json, col};
use laravel::hash::Password;
use laravel::http::UploadedFile;
use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::validation::invalid;
use serde::Serialize;

use crate::models::{LanguageLine, Locale, Role, SharedAuthUser, User};
use crate::services::media_uploads::store_uploaded_image;

#[derive(Serialize)]
struct AdminLanguageLineRow {
    id: i64,
    group: String,
    key: String,
    en: String,
    es: String,
    is_active: bool,
}

#[laravel::input]
#[validate(authenticated)]
pub struct HomePhraseForm {
    #[validate(required, max_length(255))]
    pub key: String,
    #[validate(required, max_length(255))]
    pub en: String,
    #[validate(required, max_length(255))]
    pub es: String,
    #[serde(default)]
    pub is_active: bool,
}

#[laravel::input]
#[validate(authenticated)]
pub struct TranslationForm {
    #[validate(required, max_length(255))]
    pub group: String,
    #[validate(required, max_length(255))]
    pub key: String,
    #[validate(required)]
    pub en: String,
    pub es: Option<String>,
    #[serde(default)]
    pub is_active: bool,
}

#[laravel::input]
#[validate(authenticated)]
pub struct LocaleForm {
    #[validate(required, max_length(12))]
    pub code: String,
    #[validate(required, max_length(64))]
    pub name: String,
    #[validate(required, max_length(64))]
    pub native_name: String,
    #[validate(required, max_length(8))]
    pub direction: String,
    #[serde(default)]
    pub position: i32,
    #[serde(default)]
    pub is_active: bool,
    #[serde(default)]
    pub is_default: bool,
}

#[laravel::input]
#[validate(authenticated)]
pub struct AdminUserForm {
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
    pub password: Option<Password>,
    #[serde(default)]
    pub is_admin: bool,
    pub avatar_file: Option<UploadedFile>,
    #[serde(default)]
    pub remove_avatar: bool,
}

#[laravel::input]
#[validate(authenticated)]
pub struct RoleForm {
    #[validate(required, max_length(255))]
    pub name: String,
    pub guard_name: Option<String>,
}

pub async fn home_phrases_index() -> laravel::Result<Page> {
    let rows = LanguageLine::query()
        .filter(LanguageLine::group.eq(LanguageLine::HOME_PHRASES_GROUP))
        .order_by(LanguageLine::id.asc())
        .get()
        .await?;

    let formatted: Vec<AdminLanguageLineRow> = rows
        .into_iter()
        .map(|line| AdminLanguageLineRow {
            id: line.id,
            group: line.group,
            key: line.key,
            en: line.text.0.get("en").cloned().unwrap_or_default(),
            es: line.text.0.get("es").cloned().unwrap_or_default(),
            is_active: line.is_active,
        })
        .collect();

    Ok(inertia::render(
        "admin/SettingsAdmin",
        props! {
            section => "home-phrases",
            lines => formatted,
            locales => Vec::<Locale>::new(),
            users => Vec::<SharedAuthUser>::new(),
            roles => Vec::<Role>::new(),
        },
    ))
}

pub async fn home_phrases_store(Valid(form): Valid<HomePhraseForm>) -> laravel::Result<Redirect> {
    let key = form.key.trim().to_string();
    if LanguageLine::query()
        .filter(LanguageLine::group.eq(LanguageLine::HOME_PHRASES_GROUP) & LanguageLine::key.eq(&key))
        .first()
        .await?
        .is_some()
    {
        invalid!(key => "A home phrase with that key already exists.");
    }

    let mut map = HashMap::new();
    map.insert("en".to_string(), form.en);
    map.insert("es".to_string(), form.es);

    create!(LanguageLine {
        group: LanguageLine::HOME_PHRASES_GROUP.to_string(),
        key: key,
        text: Json(map),
        is_active: form.is_active,
    })
    .await?;

    Ok(Redirect::to("/admin/home-phrases").with("status", "Home phrase created."))
}

pub async fn home_phrases_update(
    Params(id): Params<i64>,
    Valid(form): Valid<HomePhraseForm>,
) -> laravel::Result<Redirect> {
    let mut line = LanguageLine::query()
        .filter(LanguageLine::id.eq(id))
        .first()
        .await?
        .or_abort(404)?;

    let mut map = HashMap::new();
    map.insert("en".to_string(), form.en);
    map.insert("es".to_string(), form.es);

    update!(line {
        key: form.key.trim().to_string(),
        text: Json(map),
        is_active: form.is_active,
    })
    .await?;

    Ok(Redirect::to("/admin/home-phrases").with("status", "Home phrase updated."))
}

pub async fn home_phrases_destroy(Params(id): Params<i64>) -> laravel::Result<Redirect> {
    db::table("language_lines").filter(col("id").eq(id)).delete().await?;

    Ok(Redirect::to("/admin/home-phrases").with("status", "Home phrase deleted."))
}

pub async fn translations_index() -> laravel::Result<Page> {
    let rows = LanguageLine::query()
        .order_by(LanguageLine::group.asc())
        .order_by(LanguageLine::key.asc())
        .get()
        .await?;

    let formatted: Vec<AdminLanguageLineRow> = rows
        .into_iter()
        .map(|line| AdminLanguageLineRow {
            id: line.id,
            group: line.group,
            key: line.key,
            en: line.text.0.get("en").cloned().unwrap_or_default(),
            es: line.text.0.get("es").cloned().unwrap_or_default(),
            is_active: line.is_active,
        })
        .collect();

    Ok(inertia::render(
        "admin/SettingsAdmin",
        props! {
            section => "translations",
            lines => formatted,
            locales => Vec::<Locale>::new(),
            users => Vec::<SharedAuthUser>::new(),
            roles => Vec::<Role>::new(),
        },
    ))
}

pub async fn translations_store(Valid(form): Valid<TranslationForm>) -> laravel::Result<Redirect> {
    let group = form.group.trim().to_string();
    let key = form.key.trim().to_string();

    if LanguageLine::query()
        .filter(LanguageLine::group.eq(&group) & LanguageLine::key.eq(&key))
        .first()
        .await?
        .is_some()
    {
        invalid!(key => "That translation group + key pair already exists.");
    }

    let mut map = HashMap::new();
    map.insert("en".to_string(), form.en.clone());
    map.insert("es".to_string(), form.es.unwrap_or(form.en));

    create!(LanguageLine {
        group: group,
        key: key,
        text: Json(map),
        is_active: form.is_active,
    })
    .await?;

    Ok(Redirect::to("/admin/translations").with("status", "Translation line created."))
}

pub async fn translations_update(
    Params(id): Params<i64>,
    Valid(form): Valid<TranslationForm>,
) -> laravel::Result<Redirect> {
    let mut line = LanguageLine::query()
        .filter(LanguageLine::id.eq(id))
        .first()
        .await?
        .or_abort(404)?;

    let mut map = HashMap::new();
    map.insert("en".to_string(), form.en.clone());
    map.insert("es".to_string(), form.es.unwrap_or(form.en));

    update!(line {
        group: form.group.trim().to_string(),
        key: form.key.trim().to_string(),
        text: Json(map),
        is_active: form.is_active,
    })
    .await?;

    Ok(Redirect::to("/admin/translations").with("status", "Translation line updated."))
}

pub async fn translations_destroy(Params(id): Params<i64>) -> laravel::Result<Redirect> {
    db::table("language_lines").filter(col("id").eq(id)).delete().await?;

    Ok(Redirect::to("/admin/translations").with("status", "Translation line deleted."))
}

pub async fn locales_index() -> laravel::Result<Page> {
    let locales = Locale::query()
        .filter(Locale::deleted_at.is_null())
        .order_by(Locale::position.asc())
        .get()
        .await?;

    Ok(inertia::render(
        "admin/SettingsAdmin",
        props! {
            section => "locales",
            lines => Vec::<AdminLanguageLineRow>::new(),
            locales => locales,
            users => Vec::<SharedAuthUser>::new(),
            roles => Vec::<Role>::new(),
        },
    ))
}

pub async fn locales_store(Valid(form): Valid<LocaleForm>) -> laravel::Result<Redirect> {
    let code = form.code.trim().to_lowercase();
    if Locale::query().filter(Locale::code.eq(&code)).first().await?.is_some() {
        invalid!(code => "A locale with that code already exists.");
    }

    create!(Locale {
        id: laravel::str::uuid7().to_string(),
        code: code,
        name: form.name,
        native_name: form.native_name,
        direction: form.direction.to_lowercase(),
        is_active: form.is_active,
        is_default: form.is_default,
        position: form.position,
    })
    .await?;

    Ok(Redirect::to("/admin/locales").with("status", "Locale created."))
}

pub async fn locales_update(Params(id): Params<String>, Valid(form): Valid<LocaleForm>) -> laravel::Result<Redirect> {
    let mut loc = Locale::query()
        .filter(Locale::id.eq(&id) & Locale::deleted_at.is_null())
        .first()
        .await?
        .or_abort(404)?;

    update!(loc {
        code: form.code.trim().to_lowercase(),
        name: form.name,
        native_name: form.native_name,
        direction: form.direction.to_lowercase(),
        is_active: form.is_active,
        is_default: form.is_default,
        position: form.position,
    })
    .await?;

    Ok(Redirect::to("/admin/locales").with("status", "Locale updated."))
}

pub async fn locales_destroy(Params(id): Params<String>) -> laravel::Result<Redirect> {
    let mut loc = Locale::query()
        .filter(Locale::id.eq(&id) & Locale::deleted_at.is_null())
        .first()
        .await?
        .or_abort(404)?;

    if loc.is_default {
        return Ok(Redirect::to("/admin/locales").with("error", "Cannot delete the default locale."));
    }

    update!(loc {
        deleted_at: Some(laravel::now().timestamp()),
    })
    .await?;

    Ok(Redirect::to("/admin/locales").with("status", "Locale deleted."))
}

pub async fn users_index() -> laravel::Result<Page> {
    let users = User::query()
        .filter(User::deleted_at.is_null())
        .order_by(User::id.asc())
        .get()
        .await?;
    let shared: Vec<SharedAuthUser> = users.iter().map(User::to_shared).collect();

    Ok(inertia::render(
        "admin/SettingsAdmin",
        props! {
            section => "users",
            lines => Vec::<AdminLanguageLineRow>::new(),
            locales => Vec::<Locale>::new(),
            users => shared,
            roles => Vec::<Role>::new(),
        },
    ))
}

pub async fn users_store(Valid(form): Valid<AdminUserForm>) -> laravel::Result<Redirect> {
    let Some(password) = form.password else {
        invalid!(password => "A password is required when creating a user.");
    };

    if User::query()
        .filter(User::email.eq(&form.email))
        .first()
        .await?
        .is_some()
    {
        invalid!(email => "A user with that email already exists.");
    }

    let uname = form
        .username
        .as_deref()
        .map(|u| u.trim().to_lowercase())
        .filter(|u| !u.is_empty());

    let avatar_url = if let Some(ref file) = form.avatar_file {
        Some(store_uploaded_image(file, "avatars", "avatar_file").await?)
    } else {
        None
    };

    create!(User {
        name: form.name,
        username: uname,
        firstname: form.firstname,
        lastname: form.lastname,
        email: form.email,
        avatar_url: avatar_url,
        email_verified_at: Some(laravel::now().timestamp()),
        password: &password,
        is_admin: form.is_admin,
    })
    .await?;

    Ok(Redirect::to("/admin/users").with("status", "User created."))
}

pub async fn users_update(Params(id): Params<i64>, Valid(form): Valid<AdminUserForm>) -> laravel::Result<Redirect> {
    let mut target = User::query()
        .filter(User::id.eq(id) & User::deleted_at.is_null())
        .first()
        .await?
        .or_abort(404)?;

    let uname = form
        .username
        .as_deref()
        .map(|u| u.trim().to_lowercase())
        .filter(|u| !u.is_empty());

    let next_avatar = if let Some(ref file) = form.avatar_file {
        Some(store_uploaded_image(file, "avatars", "avatar_file").await?)
    } else if form.remove_avatar {
        None
    } else {
        target.avatar_url.clone()
    };

    if let Some(password) = form.password {
        update!(target {
            name: form.name,
            username: uname,
            firstname: form.firstname,
            lastname: form.lastname,
            email: form.email,
            avatar_url: next_avatar,
            password: &password,
            is_admin: form.is_admin,
        })
        .await?;
    } else {
        update!(target {
            name: form.name,
            username: uname,
            firstname: form.firstname,
            lastname: form.lastname,
            email: form.email,
            avatar_url: next_avatar,
            is_admin: form.is_admin,
        })
        .await?;
    }

    Ok(Redirect::to("/admin/users").with("status", "User updated."))
}

pub async fn users_destroy(current: Authenticated<User>, Params(id): Params<i64>) -> laravel::Result<Redirect> {
    if current.id == id {
        return Ok(Redirect::to("/admin/users").with("error", "You cannot delete your active account."));
    }

    let mut target = User::query()
        .filter(User::id.eq(id) & User::deleted_at.is_null())
        .first()
        .await?
        .or_abort(404)?;

    update!(target {
        deleted_at: Some(laravel::now().timestamp()),
    })
    .await?;

    Ok(Redirect::to("/admin/users").with("status", "User archived."))
}

pub async fn roles_index() -> laravel::Result<Page> {
    let roles = Role::query().order_by(Role::name.asc()).get().await?;

    Ok(inertia::render(
        "admin/SettingsAdmin",
        props! {
            section => "roles",
            lines => Vec::<AdminLanguageLineRow>::new(),
            locales => Vec::<Locale>::new(),
            users => Vec::<SharedAuthUser>::new(),
            roles => roles,
        },
    ))
}

pub async fn roles_store(Valid(form): Valid<RoleForm>) -> laravel::Result<Redirect> {
    let name = form.name.trim().to_lowercase();
    if Role::query().filter(Role::name.eq(&name)).first().await?.is_some() {
        invalid!(name => "A role with that name already exists.");
    }

    create!(Role {
        name: name,
        guard_name: form.guard_name.unwrap_or_else(|| "web".to_string()),
    })
    .await?;

    Ok(Redirect::to("/admin/roles").with("status", "Role created."))
}

pub async fn roles_destroy(Params(id): Params<i64>) -> laravel::Result<Redirect> {
    let role = Role::query().filter(Role::id.eq(id)).first().await?.or_abort(404)?;

    if role.name == "admin" {
        return Ok(Redirect::to("/admin/roles").with("error", "The core admin role cannot be deleted."));
    }

    db::table("roles").filter(col("id").eq(id)).delete().await?;

    Ok(Redirect::to("/admin/roles").with("status", "Role deleted."))
}
