use std::collections::HashMap;

use laravel::auth::Authenticated;
use laravel::db::{self, col};
use laravel::inertia::{self, Page, props};
use laravel::mail;
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::str;
use laravel::time::{Dates, ToSpan};
use laravel::validation::invalid;
use serde::Serialize;

use crate::models::{Team, TeamInvitation, TeamRole, TeamUser, User};
use crate::services::teams::{
    TeamInvitationMail, ensure_current_team, generate_unique_team_slug, invitation_is_active,
    is_reserved_team_name, list_user_teams, membership_role, pending_invitations_for_email,
    personal_or_fallback_team,
};

#[laravel::input]
#[validate(authenticated)]
pub struct SwitchTeamForm {
    #[validate(required, max_length(255))]
    pub slug: String,
}

#[laravel::input]
#[validate(authenticated)]
pub struct TeamNameForm {
    #[validate(required, max_length(255))]
    pub name: String,
}

#[laravel::input]
#[validate(authenticated)]
pub struct InviteMemberForm {
    #[transform(lowercase)]
    #[validate(required, email, max_length(255))]
    pub email: String,
    #[validate(required, max_length(32))]
    pub role: String,
}

#[laravel::input]
#[validate(authenticated)]
pub struct UpdateMemberRoleForm {
    #[validate(required, max_length(32))]
    pub role: String,
}

#[laravel::input]
#[validate(authenticated)]
pub struct ConfirmDeleteTeamForm {
    #[validate(required, max_length(255))]
    pub name: String,
}

#[derive(Clone, Debug, Serialize)]
pub struct TeamMemberView {
    pub user_id: i64,
    pub name: String,
    pub email: String,
    pub initials: String,
    pub avatar_url: Option<String>,
    pub role: String,
    pub role_label: String,
    pub is_owner: bool,
}

#[derive(Clone, Debug, Serialize)]
pub struct SentInvitationView {
    pub id: i64,
    pub code: String,
    pub email: String,
    pub role: String,
    pub role_label: String,
}

pub async fn dashboard(
    Authenticated(mut user): Authenticated<User>,
    Params(team_slug): Params<String>,
) -> laravel::Result<Page> {
    let team = Team::query()
        .filter(Team::slug.eq(&team_slug))
        .first()
        .await?
        .or_abort(403)?;

    let role = membership_role(team.id, user.id).await?.or_abort(403)?;

    if user.current_team_id != Some(team.id) {
        update!(user {
            current_team_id: Some(team.id),
        })
        .await?;
    }

    let pending_invitations = pending_invitations_for_email(&user.email).await?;

    Ok(inertia::render(
        "user/Dashboard",
        props! {
            team => serde_json::json!({
                "id": team.id,
                "name": team.name,
                "slug": team.slug,
                "is_personal": team.is_personal,
                "role": role.as_str(),
                "role_label": role.label(),
            }),
            pendingInvitations => pending_invitations,
        },
    ))
}

pub async fn switch_team(
    Authenticated(mut user): Authenticated<User>,
    Valid(form): Valid<SwitchTeamForm>,
) -> laravel::Result<Redirect> {
    let target = Team::query()
        .filter(Team::slug.eq(form.slug.trim()))
        .first()
        .await?
        .or_abort(403)?;

    if membership_role(target.id, user.id).await?.is_none() {
        return Err(laravel::abort(403));
    }

    update!(user {
        current_team_id: Some(target.id),
    })
    .await?;

    Ok(Redirect::to(format!("/team/{}/dashboard", target.slug)))
}

pub async fn create_team(
    Authenticated(mut user): Authenticated<User>,
    Valid(form): Valid<TeamNameForm>,
) -> laravel::Result<Redirect> {
    let trimmed = form.name.trim();
    if trimmed.is_empty() {
        invalid!(name => "A team name is required.");
    }
    if is_reserved_team_name(trimmed) {
        invalid!(name => "This team name is reserved. Choose a different name.");
    }

    let slug = generate_unique_team_slug(trimmed, None).await?;
    let team = create!(Team {
        name: trimmed.to_string(),
        slug: slug,
        owner_id: Some(user.id),
        is_personal: false,
    })
    .await?;

    create!(TeamUser {
        team_id: team.id,
        user_id: user.id,
        role: TeamRole::Owner.as_str().to_string(),
    })
    .await?;

    update!(user {
        current_team_id: Some(team.id),
    })
    .await?;

    Ok(Redirect::to(format!("/settings/teams/{}", team.slug)).with("status", "Team created."))
}

pub async fn accept_invitation(
    Authenticated(mut user): Authenticated<User>,
    Params(code): Params<String>,
) -> laravel::Result<Redirect> {
    let mut invitation = TeamInvitation::query()
        .filter(TeamInvitation::code.eq(&code))
        .first()
        .await?
        .or_abort(404)?;

    if !invitation_is_active(&invitation) {
        invalid!(invitation => "This invitation has expired or has already been accepted.");
    }

    if !invitation.email.eq_ignore_ascii_case(&user.email) {
        invalid!(invitation => "This invitation was sent to a different email address.");
    }

    let team = Team::query()
        .filter(Team::id.eq(invitation.team_id))
        .first()
        .await?
        .or_abort(404)?;

    if membership_role(team.id, user.id).await?.is_none() {
        let assigned = match invitation.role.as_str() {
            "admin" => TeamRole::Admin,
            _ => TeamRole::Member,
        };
        create!(TeamUser {
            team_id: team.id,
            user_id: user.id,
            role: assigned.as_str().to_string(),
        })
        .await?;
    }

    update!(invitation {
        accepted_at: Some(laravel::now().timestamp()),
    })
    .await?;

    update!(user {
        current_team_id: Some(team.id),
    })
    .await?;

    Ok(Redirect::to(format!("/team/{}/dashboard", team.slug)).with("status", "Invitation accepted."))
}

pub async fn decline_invitation(
    Authenticated(user): Authenticated<User>,
    Params(code): Params<String>,
) -> laravel::Result<Redirect> {
    let invitation = TeamInvitation::query()
        .filter(TeamInvitation::code.eq(&code))
        .first()
        .await?
        .or_abort(404)?;

    if !invitation.email.eq_ignore_ascii_case(&user.email) {
        return Err(laravel::abort(403));
    }

    db::table("team_invitations")
        .filter(col("id").eq(invitation.id))
        .delete()
        .await?;

    Ok(Redirect::back().with("status", "Invitation declined."))
}

pub async fn teams_index(Authenticated(mut user): Authenticated<User>) -> laravel::Result<Page> {
    let current = ensure_current_team(&mut user).await?;
    let teams = list_user_teams(user.id, Some(current.id)).await?;
    let pending_invitations = pending_invitations_for_email(&user.email).await?;

    Ok(inertia::render(
        "settings/Teams",
        props! {
            teams => teams,
            pendingInvitations => pending_invitations,
        },
    ))
}

pub async fn teams_edit(
    Authenticated(user): Authenticated<User>,
    Params(slug): Params<String>,
) -> laravel::Result<Page> {
    let team = Team::query()
        .filter(Team::slug.eq(&slug))
        .first()
        .await?
        .or_abort(403)?;

    let role = membership_role(team.id, user.id).await?.or_abort(403)?;

    let pivots = TeamUser::query()
        .filter(TeamUser::team_id.eq(team.id))
        .get()
        .await?;
    let users_by_id: HashMap<i64, User> = User::query()
        .filter(User::deleted_at.is_null())
        .get()
        .await?
        .into_iter()
        .map(|u| (u.id, u))
        .collect();

    let mut members: Vec<TeamMemberView> = pivots
        .into_iter()
        .filter_map(|pivot| {
            let member = users_by_id.get(&pivot.user_id)?;
            let member_role = TeamRole::from_db(&pivot.role);
            Some(TeamMemberView {
                user_id: member.id,
                name: member.display_name(),
                email: member.email.clone(),
                initials: member.initials(),
                avatar_url: member.avatar_url.clone(),
                role: member_role.as_str().to_string(),
                role_label: member_role.label().to_string(),
                is_owner: member_role == TeamRole::Owner,
            })
        })
        .collect();

    members.sort_by(|a, b| {
        b.is_owner
            .cmp(&a.is_owner)
            .then_with(|| a.name.to_ascii_lowercase().cmp(&b.name.to_ascii_lowercase()))
    });

    let sent_invitations: Vec<SentInvitationView> = TeamInvitation::query()
        .filter(TeamInvitation::team_id.eq(team.id) & TeamInvitation::accepted_at.is_null())
        .get()
        .await?
        .into_iter()
        .filter(invitation_is_active)
        .map(|inv| {
            let r = TeamRole::from_db(&inv.role);
            SentInvitationView {
                id: inv.id,
                code: inv.code,
                email: inv.email,
                role: r.as_str().to_string(),
                role_label: r.label().to_string(),
            }
        })
        .collect();

    Ok(inertia::render(
        "settings/TeamEdit",
        props! {
            team => serde_json::json!({
                "id": team.id,
                "name": team.name,
                "slug": team.slug,
                "is_personal": team.is_personal,
            }),
            permissions => serde_json::json!({
                "role": role.as_str(),
                "roleLabel": role.label(),
                "canUpdateTeam": role.can_update_team(),
                "canDeleteTeam": role.can_delete_team(team.is_personal),
                "canManageMembers": role.can_manage_members(),
                "canManageInvitations": role.can_manage_invitations(),
                "canLeaveTeam": role.can_leave_team(team.is_personal),
            }),
            members => members,
            invitations => sent_invitations,
        },
    ))
}

pub async fn teams_update(
    Authenticated(user): Authenticated<User>,
    Params(slug): Params<String>,
    Valid(form): Valid<TeamNameForm>,
) -> laravel::Result<Redirect> {
    let mut team = Team::query()
        .filter(Team::slug.eq(&slug))
        .first()
        .await?
        .or_abort(403)?;

    let role = membership_role(team.id, user.id).await?.or_abort(403)?;
    if !role.can_update_team() {
        return Err(laravel::abort(403));
    }

    let trimmed = form.name.trim();
    if trimmed.is_empty() {
        invalid!(name => "A team name is required.");
    }
    if is_reserved_team_name(trimmed) {
        invalid!(name => "This team name is reserved. Choose a different name.");
    }

    let new_slug = if team.name != trimmed {
        generate_unique_team_slug(trimmed, Some(team.id)).await?
    } else {
        team.slug.clone()
    };

    update!(team {
        name: trimmed.to_string(),
        slug: new_slug.clone(),
    })
    .await?;

    Ok(Redirect::to(format!("/settings/teams/{new_slug}")).with("status", "Team updated."))
}

pub async fn teams_invite(
    Authenticated(user): Authenticated<User>,
    Params(slug): Params<String>,
    Valid(form): Valid<InviteMemberForm>,
) -> laravel::Result<Redirect> {
    let team = Team::query()
        .filter(Team::slug.eq(&slug))
        .first()
        .await?
        .or_abort(403)?;

    let role = membership_role(team.id, user.id).await?.or_abort(403)?;
    if !role.can_manage_invitations() {
        return Err(laravel::abort(403));
    }

    let target_role = match form.role.trim().to_ascii_lowercase().as_str() {
        "admin" => TeamRole::Admin,
        "member" => TeamRole::Member,
        _ => invalid!(role => "Select a valid team role (Admin or Member)."),
    };

    let member_ids: Vec<i64> = TeamUser::query()
        .filter(TeamUser::team_id.eq(team.id))
        .get()
        .await?
        .into_iter()
        .map(|p| p.user_id)
        .collect();

    let already_member = User::query()
        .filter(User::deleted_at.is_null())
        .get()
        .await?
        .into_iter()
        .any(|u| member_ids.contains(&u.id) && u.email.eq_ignore_ascii_case(&form.email));

    if already_member {
        invalid!(email => "This user already belongs to the team.");
    }

    let already_invited = TeamInvitation::query()
        .filter(TeamInvitation::team_id.eq(team.id) & TeamInvitation::accepted_at.is_null())
        .get()
        .await?
        .into_iter()
        .any(|inv| inv.email.eq_ignore_ascii_case(&form.email) && invitation_is_active(&inv));

    if already_invited {
        invalid!(email => "An invitation has already been sent to this email address.");
    }

    let code = str::random(64);
    let expires_at = laravel::now().plus(3.days()).timestamp();

    create!(TeamInvitation {
        code: code.clone(),
        team_id: team.id,
        email: form.email.clone(),
        role: target_role.as_str().to_string(),
        invited_by: user.id,
        expires_at: Some(expires_at),
    })
    .await?;

    let accept_url = format!("{}/login?invitation={code}", laravel::config().app.url.trim_end_matches('/'));
    mail::to(form.email.as_str())
        .queue(TeamInvitationMail {
            inviter_name: user.display_name(),
            team_name: team.name.clone(),
            accept_url,
        })
        .await?;

    Ok(Redirect::to(format!("/settings/teams/{}", team.slug)).with("status", "Invitation sent."))
}

pub async fn teams_cancel_invitation(
    Authenticated(user): Authenticated<User>,
    Params((slug, inv_id)): Params<(String, i64)>,
) -> laravel::Result<Redirect> {
    let team = Team::query()
        .filter(Team::slug.eq(&slug))
        .first()
        .await?
        .or_abort(403)?;

    let role = membership_role(team.id, user.id).await?.or_abort(403)?;
    if !role.can_manage_invitations() {
        return Err(laravel::abort(403));
    }

    db::table("team_invitations")
        .filter(col("id").eq(inv_id) & col("team_id").eq(team.id))
        .delete()
        .await?;

    Ok(Redirect::to(format!("/settings/teams/{}", team.slug)).with("status", "Invitation cancelled."))
}

pub async fn teams_update_member(
    Authenticated(user): Authenticated<User>,
    Params((slug, member_user_id)): Params<(String, i64)>,
    Valid(form): Valid<UpdateMemberRoleForm>,
) -> laravel::Result<Redirect> {
    let team = Team::query()
        .filter(Team::slug.eq(&slug))
        .first()
        .await?
        .or_abort(403)?;

    let actor_role = membership_role(team.id, user.id).await?.or_abort(403)?;
    if !actor_role.can_manage_members() {
        return Err(laravel::abort(403));
    }

    let mut pivot = TeamUser::query()
        .filter(TeamUser::team_id.eq(team.id) & TeamUser::user_id.eq(member_user_id))
        .first()
        .await?
        .or_abort(404)?;

    if TeamRole::from_db(&pivot.role) == TeamRole::Owner {
        return Err(laravel::abort(403));
    }

    let next_role = match form.role.trim().to_ascii_lowercase().as_str() {
        "admin" => TeamRole::Admin,
        "member" => TeamRole::Member,
        _ => invalid!(role => "Select a valid team role."),
    };

    update!(pivot {
        role: next_role.as_str().to_string(),
    })
    .await?;

    Ok(Redirect::to(format!("/settings/teams/{}", team.slug)).with("status", "Member role updated."))
}

pub async fn teams_remove_member(
    Authenticated(user): Authenticated<User>,
    Params((slug, member_user_id)): Params<(String, i64)>,
) -> laravel::Result<Redirect> {
    let team = Team::query()
        .filter(Team::slug.eq(&slug))
        .first()
        .await?
        .or_abort(403)?;

    let actor_role = membership_role(team.id, user.id).await?.or_abort(403)?;
    if !actor_role.can_manage_members() {
        return Err(laravel::abort(403));
    }

    let pivot = TeamUser::query()
        .filter(TeamUser::team_id.eq(team.id) & TeamUser::user_id.eq(member_user_id))
        .first()
        .await?
        .or_abort(404)?;

    if TeamRole::from_db(&pivot.role) == TeamRole::Owner {
        return Err(laravel::abort(403));
    }

    db::table("team_user")
        .filter(col("id").eq(pivot.id))
        .delete()
        .await?;

    if let Some(mut removed_user) = User::query().filter(User::id.eq(member_user_id)).first().await?
        && removed_user.current_team_id == Some(team.id)
    {
        let fallback_id = personal_or_fallback_team(removed_user.id, Some(team.id))
            .await?
            .map(|t| t.id);
        update!(removed_user {
            current_team_id: fallback_id,
        })
        .await?;
    }

    Ok(Redirect::to(format!("/settings/teams/{}", team.slug)).with("status", "Member removed."))
}

pub async fn teams_leave(
    Authenticated(mut user): Authenticated<User>,
    Params(slug): Params<String>,
) -> laravel::Result<Redirect> {
    let team = Team::query()
        .filter(Team::slug.eq(&slug))
        .first()
        .await?
        .or_abort(403)?;

    let role = membership_role(team.id, user.id).await?.or_abort(403)?;
    if !role.can_leave_team(team.is_personal) {
        return Err(laravel::abort(403));
    }

    db::table("team_user")
        .filter(col("team_id").eq(team.id) & col("user_id").eq(user.id))
        .delete()
        .await?;

    if user.current_team_id == Some(team.id) {
        let fallback_id = personal_or_fallback_team(user.id, Some(team.id))
            .await?
            .map(|t| t.id);
        update!(user {
            current_team_id: fallback_id,
        })
        .await?;
    }

    Ok(Redirect::to("/settings/teams").with("status", "You left the team."))
}

pub async fn teams_destroy(
    Authenticated(mut user): Authenticated<User>,
    Params(slug): Params<String>,
    Valid(form): Valid<ConfirmDeleteTeamForm>,
) -> laravel::Result<Redirect> {
    let team = Team::query()
        .filter(Team::slug.eq(&slug))
        .first()
        .await?
        .or_abort(403)?;

    let role = membership_role(team.id, user.id).await?.or_abort(403)?;
    if !role.can_delete_team(team.is_personal) {
        return Err(laravel::abort(403));
    }

    if form.name.trim() != team.name {
        invalid!(name => "The team name does not match.");
    }

    let affected_users = User::query()
        .filter(User::current_team_id.eq(team.id))
        .get()
        .await?;

    for mut affected in affected_users {
        let fallback_id = personal_or_fallback_team(affected.id, Some(team.id))
            .await?
            .map(|t| t.id);
        update!(affected {
            current_team_id: fallback_id,
        })
        .await?;
        if affected.id == user.id {
            user.current_team_id = fallback_id;
        }
    }

    db::table("team_invitations")
        .filter(col("team_id").eq(team.id))
        .delete()
        .await?;
    db::table("team_user")
        .filter(col("team_id").eq(team.id))
        .delete()
        .await?;
    db::table("teams").filter(col("id").eq(team.id)).delete().await?;

    let _ = ensure_current_team(&mut user).await?;

    Ok(Redirect::to("/settings/teams").with("status", "Team deleted."))
}
