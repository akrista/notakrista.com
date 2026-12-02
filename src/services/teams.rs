use std::collections::HashMap;

use laravel::mail::{Mailable, Message};
use laravel::model::{create, update};
use laravel::str::Str;
use serde::Serialize;

use crate::models::{Team, TeamInvitation, TeamRole, TeamUser, User};

const RESERVED_TEAM_NAMES: &[&str] = &[
    "account",
    "accounts",
    "admin",
    "admins",
    "api",
    "app",
    "auth",
    "billing",
    "blog",
    "character",
    "config",
    "contact",
    "dashboard",
    "docs",
    "donations",
    "email",
    "explore",
    "forgot-password",
    "foundry",
    "help",
    "home",
    "horizon",
    "inventory",
    "invitation",
    "invitations",
    "login",
    "logout",
    "mail",
    "me",
    "member",
    "members",
    "new",
    "notifications",
    "null",
    "org",
    "organization",
    "owner",
    "passkeys",
    "password",
    "personal",
    "pricing",
    "privacy",
    "profile",
    "public",
    "pulse",
    "register",
    "reset-password",
    "roles",
    "root",
    "search",
    "security",
    "settings",
    "signin",
    "signout",
    "signup",
    "skills",
    "stats",
    "status",
    "storage",
    "studio",
    "support",
    "system",
    "team",
    "teams",
    "terms",
    "todoticket",
    "two-factor-challenge",
    "undefined",
    "up",
    "user",
    "users",
    "verify",
    "webhooks",
    "www",
];

#[derive(Clone, Debug, Serialize)]
pub struct UserTeamSummary {
    pub id: i64,
    pub name: String,
    pub slug: String,
    pub is_personal: bool,
    pub role: String,
    pub role_label: String,
    pub is_current: bool,
    pub can_update: bool,
    pub can_leave: bool,
}

#[derive(Clone, Debug, Serialize)]
pub struct PendingInvitationSummary {
    pub id: i64,
    pub code: String,
    pub team_id: i64,
    pub team_name: String,
    pub inviter_name: String,
    pub role: String,
    pub role_label: String,
}

#[derive(Clone, Debug)]
pub struct TeamInvitationMail {
    pub inviter_name: String,
    pub team_name: String,
    pub accept_url: String,
}

impl Mailable for TeamInvitationMail {
    fn build(&self) -> laravel::Result<Message> {
        let subject = format!("You have been invited to join {}", self.team_name);
        let text = format!(
            "{} invited you to join the \"{}\" team.\n\nSign in to accept your invitation:\n{}\n\nThis invitation expires in 3 days.",
            self.inviter_name, self.team_name, self.accept_url
        );
        let html = format!(
            "<div style=\"font-family:sans-serif;line-height:1.6;color:#282828;max-width:560px;margin:0 auto;padding:24px;\">\
                <h2 style=\"margin:0 0 12px;\">Team Invitation</h2>\
                <p><strong>{}</strong> invited you to join the <strong>{}</strong> team.</p>\
                <p style=\"margin:24px 0;\">\
                    <a href=\"{}\" style=\"display:inline-block;padding:10px 18px;background:#d79921;color:#1d2021;text-decoration:none;font-weight:600;border-radius:6px;\">View Invitation</a>\
                </p>\
                <p style=\"font-size:13px;color:#665c54;\">This invitation expires in 3 days.</p>\
            </div>",
            html_escape(&self.inviter_name),
            html_escape(&self.team_name),
            html_escape(&self.accept_url),
        );

        Ok(Message::new().subject(subject).text(text).html(html))
    }
}

fn html_escape(input: &str) -> String {
    input
        .replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
        .replace('"', "&quot;")
}

pub fn is_reserved_team_name(name: &str) -> bool {
    let normalized = name.trim().to_ascii_lowercase();
    let slugged = name.slug();
    RESERVED_TEAM_NAMES
        .iter()
        .any(|reserved| *reserved == normalized || *reserved == slugged)
}

pub async fn generate_unique_team_slug(name: &str, exclude_id: Option<i64>) -> laravel::Result<String> {
    let raw_slug = name.slug();
    let base = if raw_slug.is_empty() {
        "team".to_string()
    } else {
        raw_slug
    };

    let all_teams = Team::query().get().await?;
    let mut exact_taken = false;
    let mut max_suffix: u64 = 0;
    let prefix = format!("{base}-");

    for team in all_teams {
        if exclude_id == Some(team.id) {
            continue;
        }
        if team.slug.eq_ignore_ascii_case(&base) {
            exact_taken = true;
        } else if let Some(rest) = team.slug.strip_prefix(&prefix)
            && let Ok(num) = rest.parse::<u64>()
        {
            exact_taken = true;
            max_suffix = max_suffix.max(num);
        }
    }

    if !exact_taken {
        Ok(base)
    } else {
        Ok(format!("{base}-{}", max_suffix + 1))
    }
}

pub async fn membership_role(team_id: i64, user_id: i64) -> laravel::Result<Option<TeamRole>> {
    let pivot = TeamUser::query()
        .filter(TeamUser::team_id.eq(team_id) & TeamUser::user_id.eq(user_id))
        .first()
        .await?;

    Ok(pivot.map(|row| TeamRole::from_db(&row.role)))
}

pub async fn personal_or_fallback_team(
    user_id: i64,
    excluding_team_id: Option<i64>,
) -> laravel::Result<Option<Team>> {
    let memberships = TeamUser::query().filter(TeamUser::user_id.eq(user_id)).get().await?;
    if memberships.is_empty() {
        return Ok(None);
    }

    let member_team_ids: Vec<i64> = memberships
        .into_iter()
        .map(|m| m.team_id)
        .filter(|tid| Some(*tid) != excluding_team_id)
        .collect();

    if member_team_ids.is_empty() {
        return Ok(None);
    }

    let mut candidate_teams: Vec<Team> = Team::query()
        .get()
        .await?
        .into_iter()
        .filter(|t| member_team_ids.contains(&t.id))
        .collect();

    candidate_teams.sort_by(|a, b| {
        b.is_personal
            .cmp(&a.is_personal)
            .then_with(|| a.name.to_ascii_lowercase().cmp(&b.name.to_ascii_lowercase()))
    });

    Ok(candidate_teams.into_iter().next())
}

pub async fn ensure_current_team(user: &mut User) -> laravel::Result<Team> {
    if let Some(current_id) = user.current_team_id
        && membership_role(current_id, user.id).await?.is_some()
        && let Some(team) = Team::query().filter(Team::id.eq(current_id)).first().await?
    {
        return Ok(team);
    }

    if let Some(existing) = personal_or_fallback_team(user.id, None).await? {
        update!(user {
            current_team_id: Some(existing.id),
        })
        .await?;
        return Ok(existing);
    }

    let team_name = format!("{}'s Team", user.display_name());
    let slug = generate_unique_team_slug(&team_name, None).await?;
    let team = create!(Team {
        name: team_name,
        slug: slug,
        owner_id: Some(user.id),
        is_personal: true,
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

    Ok(team)
}

pub async fn list_user_teams(user_id: i64, current_team_id: Option<i64>) -> laravel::Result<Vec<UserTeamSummary>> {
    let memberships = TeamUser::query().filter(TeamUser::user_id.eq(user_id)).get().await?;
    if memberships.is_empty() {
        return Ok(Vec::new());
    }

    let role_by_team: HashMap<i64, TeamRole> = memberships
        .into_iter()
        .map(|m| (m.team_id, TeamRole::from_db(&m.role)))
        .collect();

    let mut summaries: Vec<UserTeamSummary> = Team::query()
        .get()
        .await?
        .into_iter()
        .filter_map(|team| {
            let role = *role_by_team.get(&team.id)?;
            Some(UserTeamSummary {
                id: team.id,
                name: team.name,
                slug: team.slug,
                is_personal: team.is_personal,
                role: role.as_str().to_string(),
                role_label: role.label().to_string(),
                is_current: current_team_id == Some(team.id),
                can_update: role.can_update_team(),
                can_leave: role.can_leave_team(team.is_personal),
            })
        })
        .collect();

    summaries.sort_by(|a, b| {
        b.is_personal
            .cmp(&a.is_personal)
            .then_with(|| a.name.to_ascii_lowercase().cmp(&b.name.to_ascii_lowercase()))
    });

    Ok(summaries)
}

pub fn invitation_is_active(inv: &TeamInvitation) -> bool {
    if inv.accepted_at.is_some() {
        return false;
    }
    if let Some(expires_at) = inv.expires_at {
        let now_ts = laravel::now().timestamp();
        if expires_at < now_ts {
            return false;
        }
    }
    true
}

pub async fn pending_invitations_for_email(email: &str) -> laravel::Result<Vec<PendingInvitationSummary>> {
    let all_invitations = TeamInvitation::query()
        .filter(TeamInvitation::accepted_at.is_null())
        .get()
        .await?;

    let matching: Vec<TeamInvitation> = all_invitations
        .into_iter()
        .filter(|inv| inv.email.eq_ignore_ascii_case(email) && invitation_is_active(inv))
        .collect();

    if matching.is_empty() {
        return Ok(Vec::new());
    }

    let teams: HashMap<i64, String> = Team::query()
        .get()
        .await?
        .into_iter()
        .map(|t| (t.id, t.name))
        .collect();
    let users: HashMap<i64, String> = User::query()
        .get()
        .await?
        .into_iter()
        .map(|u| (u.id, u.display_name()))
        .collect();

    Ok(matching
        .into_iter()
        .filter_map(|inv| {
            let team_name = teams.get(&inv.team_id)?.clone();
            let inviter_name = users
                .get(&inv.invited_by)
                .cloned()
                .unwrap_or_else(|| "A team admin".to_string());
            let role = TeamRole::from_db(&inv.role);
            Some(PendingInvitationSummary {
                id: inv.id,
                code: inv.code,
                team_id: inv.team_id,
                team_name,
                inviter_name,
                role: role.as_str().to_string(),
                role_label: role.label().to_string(),
            })
        })
        .collect())
}
