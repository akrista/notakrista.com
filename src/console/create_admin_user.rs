use laravel::console::{Console, command};
use laravel::model::{create, update};

use crate::models::{Role, RoleUser, Team, TeamUser, User};

/// Create or update an administrator account for nk. studio.
#[command("admin:create-user")]
pub async fn create_admin_user(
    /// Administrator email address.
    #[arg(long)]
    email: String,
    /// Plain-text password (hashed with Bcrypt before storing).
    #[arg(long)]
    password: String,
    /// Optional username handle.
    #[arg(long, default_value = "admin")]
    username: String,
    /// Display name.
    #[arg(long, default_value = "Admin User")]
    name: String,
    console: &mut Console,
) -> laravel::Result<()> {
    let normalized_email = email.trim().to_lowercase();
    let normalized_username = username.trim().to_lowercase();

    let user = if let Some(mut existing) = User::query().filter(User::email.eq(&normalized_email)).first().await? {
        update!(existing {
            name: name.clone(),
            username: Some(normalized_username.clone()),
            password: password.as_str(),
            is_admin: true,
        })
        .await?;
        existing
    } else {
        create!(User {
            name: name.clone(),
            username: Some(normalized_username.clone()),
            firstname: Some("Admin".to_string()),
            lastname: Some("User".to_string()),
            email: normalized_email.clone(),
            email_verified_at: Some(laravel::now().timestamp()),
            password: password.as_str(),
            is_admin: true,
        })
        .await?
    };

    if let Some(admin_role) = Role::query().filter(Role::name.eq("admin")).first().await? {
        let has_role = RoleUser::query()
            .filter(RoleUser::role_id.eq(admin_role.id) & RoleUser::user_id.eq(user.id))
            .first()
            .await?
            .is_some();
        if !has_role {
            create!(RoleUser {
                role_id: admin_role.id,
                user_id: user.id,
            })
            .await?;
        }
    }

    let mut user = user;
    let slug = format!("{normalized_username}-team");
    let team = if let Some(existing_team) = Team::query().filter(Team::slug.eq(&slug)).first().await? {
        existing_team
    } else {
        let team = create!(Team {
            name: format!("{name}'s Team"),
            slug: slug,
            owner_id: Some(user.id),
            is_personal: true,
        })
        .await?;
        create!(TeamUser {
            team_id: team.id,
            user_id: user.id,
            role: "owner".to_string(),
        })
        .await?;
        team
    };

    if user.current_team_id.is_none() {
        update!(user {
            current_team_id: Some(team.id),
        })
        .await?;
    }

    console.info(format!(
        "Administrator ready: {} (@{})",
        user.email, normalized_username
    ));

    Ok(())
}
