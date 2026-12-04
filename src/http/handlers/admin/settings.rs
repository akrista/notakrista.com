use std::collections::HashMap;

use laravel::auth::Authenticated;
use laravel::container::Inject;
use laravel::db::{self, Json, col};
use laravel::hash::Password;
use laravel::http::UploadedFile;
use laravel::inertia::{self, Page, props};
use laravel::model::{Model, create, update};
use laravel::prelude::*;
use laravel::validation::invalid;
use serde::Serialize;
use spatie_permission::PermissionRegistrar;

use crate::models::{LanguageLine, Locale, Permission, Role, SharedAuthUser, User};
use crate::services::media_uploads::store_uploaded_image;
use crate::services::permissions_catalog::{PermissionCatalogPayload, build_permission_catalog};

#[derive(Serialize)]
struct AdminLanguageLineRow {
    id: i64,
    group: String,
    key: String,
    en: String,
    es: String,
    is_active: bool,
}

#[derive(Serialize)]
struct AdminUserRow {
    #[serde(flatten)]
    user: SharedAuthUser,
    roles: Vec<String>,
}

#[derive(Serialize)]
struct AdminRoleRow {
    id: i64,
    name: String,
    guard_name: String,
    permissions_count: usize,
    users_count: usize,
    permissions: Vec<String>,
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
    pub roles_csv: Option<String>,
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
    #[serde(default)]
    pub permissions: Vec<String>,
}

fn empty_catalog() -> PermissionCatalogPayload {
    PermissionCatalogPayload {
        total: 0,
        resources: Vec::new(),
        custom: Vec::new(),
    }
}

fn parse_roles_csv(raw: Option<&str>) -> Option<Vec<String>> {
    let csv = raw?;
    let parsed: Vec<String> = csv
        .split(',')
        .map(|part| part.trim().to_lowercase())
        .filter(|part| !part.is_empty())
        .collect();
    Some(parsed)
}

async fn load_admin_roles(registrar: &PermissionRegistrar) -> laravel::Result<Vec<AdminRoleRow>> {
    let roles = Role::query().order_by(Role::name.asc()).get().await?;
    let mut rows = Vec::with_capacity(roles.len());

    for role in roles {
        let assignments = registrar.role(&role).await?;
        let mut perm_names: Vec<String> = assignments.permissions().await?.into_iter().map(|p| p.name).collect();
        perm_names.sort();

        let assigned_users = assignments.models(User::META.morph, None).await?;
        rows.push(AdminRoleRow {
            id: role.id,
            name: role.name,
            guard_name: role.guard_name,
            permissions_count: perm_names.len(),
            users_count: assigned_users.len(),
            permissions: perm_names,
        });
    }

    Ok(rows)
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
            users => Vec::<AdminUserRow>::new(),
            roles => Vec::<AdminRoleRow>::new(),
            permissionCatalog => empty_catalog(),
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
            users => Vec::<AdminUserRow>::new(),
            roles => Vec::<AdminRoleRow>::new(),
            permissionCatalog => empty_catalog(),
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
            users => Vec::<AdminUserRow>::new(),
            roles => Vec::<AdminRoleRow>::new(),
            permissionCatalog => empty_catalog(),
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

pub async fn users_index(registrar: Inject<PermissionRegistrar>) -> laravel::Result<Page> {
    let users = User::query()
        .filter(User::deleted_at.is_null())
        .order_by(User::id.asc())
        .get()
        .await?;

    let mut rows = Vec::with_capacity(users.len());
    for user in &users {
        let assigned = registrar.for_model(user)?.get_role_names().await?;
        rows.push(AdminUserRow {
            user: user.to_shared(),
            roles: assigned,
        });
    }

    let roles = load_admin_roles(&registrar).await?;

    Ok(inertia::render(
        "admin/SettingsAdmin",
        props! {
            section => "users",
            lines => Vec::<AdminLanguageLineRow>::new(),
            locales => Vec::<Locale>::new(),
            users => rows,
            roles => roles,
            permissionCatalog => empty_catalog(),
        },
    ))
}

pub async fn users_store(
    registrar: Inject<PermissionRegistrar>,
    Valid(form): Valid<AdminUserForm>,
) -> laravel::Result<Redirect> {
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

    let created = create!(User {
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

    if let Some(desired_roles) = parse_roles_csv(form.roles_csv.as_deref()) {
        registrar.for_model(&created)?.sync_roles(desired_roles).await?;
    } else if form.is_admin {
        let _ = registrar.find_or_create_role("admin", "web", None).await?;
        registrar.for_model(&created)?.assign_role("admin").await?;
    }

    Ok(Redirect::to("/admin/users").with("status", "User created."))
}

pub async fn users_update(
    registrar: Inject<PermissionRegistrar>,
    Params(id): Params<i64>,
    Valid(form): Valid<AdminUserForm>,
) -> laravel::Result<Redirect> {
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

    if let Some(desired_roles) = parse_roles_csv(form.roles_csv.as_deref()) {
        registrar.for_model(&target)?.sync_roles(desired_roles).await?;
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

pub async fn roles_index(registrar: Inject<PermissionRegistrar>) -> laravel::Result<Page> {
    let roles = load_admin_roles(&registrar).await?;
    let persisted_permissions: Vec<String> = Permission::query()
        .filter(Permission::guard_name.eq("web"))
        .order_by(Permission::name.asc())
        .get()
        .await?
        .into_iter()
        .map(|p| p.name)
        .collect();
    let catalog = build_permission_catalog(&persisted_permissions);

    Ok(inertia::render(
        "admin/SettingsAdmin",
        props! {
            section => "roles",
            lines => Vec::<AdminLanguageLineRow>::new(),
            locales => Vec::<Locale>::new(),
            users => Vec::<AdminUserRow>::new(),
            roles => roles,
            permissionCatalog => catalog,
        },
    ))
}

pub async fn roles_store(
    registrar: Inject<PermissionRegistrar>,
    Valid(form): Valid<RoleForm>,
) -> laravel::Result<Redirect> {
    let name = form.name.trim().to_lowercase();
    let guard = form
        .guard_name
        .as_deref()
        .map(str::trim)
        .filter(|g| !g.is_empty())
        .unwrap_or("web")
        .to_string();

    if Role::query()
        .filter(Role::name.eq(&name) & Role::guard_name.eq(&guard))
        .first()
        .await?
        .is_some()
    {
        invalid!(name => "A role with that name already exists for this guard.");
    }

    let role = registrar.create_role(&name, &guard, None).await?;

    for perm_name in &form.permissions {
        let _ = registrar.find_or_create_permission(perm_name, &guard).await?;
    }
    registrar.role(&role).await?.sync_permissions(form.permissions).await?;

    Ok(Redirect::to("/admin/roles").with("status", "Role created."))
}

pub async fn roles_update(
    registrar: Inject<PermissionRegistrar>,
    Params(id): Params<i64>,
    Valid(form): Valid<RoleForm>,
) -> laravel::Result<Redirect> {
    let mut role = Role::query().filter(Role::id.eq(id)).first().await?.or_abort(404)?;

    let desired_name = if role.name == "admin" {
        "admin".to_string()
    } else {
        form.name.trim().to_lowercase()
    };

    if desired_name != role.name {
        if Role::query()
            .filter(Role::name.eq(&desired_name) & Role::guard_name.eq(&role.guard_name) & Role::id.ne(role.id))
            .first()
            .await?
            .is_some()
        {
            invalid!(name => "A role with that name already exists for this guard.");
        }

        update!(role { name: desired_name }).await?;
    }

    for perm_name in &form.permissions {
        let _ = registrar.find_or_create_permission(perm_name, &role.guard_name).await?;
    }
    registrar.role(&role).await?.sync_permissions(form.permissions).await?;

    Ok(Redirect::to("/admin/roles").with("status", "Role permissions updated."))
}

pub async fn roles_destroy(
    registrar: Inject<PermissionRegistrar>,
    Params(id): Params<i64>,
) -> laravel::Result<Redirect> {
    let role = Role::query().filter(Role::id.eq(id)).first().await?.or_abort(404)?;

    if role.name == "admin" {
        return Ok(Redirect::to("/admin/roles").with("error", "The core admin role cannot be deleted."));
    }

    registrar.delete_role(&role).await?;

    Ok(Redirect::to("/admin/roles").with("status", "Role deleted."))
}
