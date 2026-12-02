use laravel::inertia::{self, Props, props};
use laravel::prelude::*;

use crate::config::services::Analytics;
use crate::models::{LanguageLine, User};
use crate::services::teams::{ensure_current_team, list_user_teams};

pub struct HandleInertiaRequests;

impl inertia::Middleware for HandleInertiaRequests {
    fn configure(&self, config: inertia::Config) -> inertia::Config {
        config.encrypt_history(true)
    }

    async fn share(&self, request: &Request) -> laravel::Result<Props> {
        let analytics = laravel::config().section::<Analytics>().clone();
        let home_phrases = LanguageLine::active_phrases_by_locale(LanguageLine::HOME_PHRASES_GROUP).await;

        let active_user = request
            .user::<User>()
            .await
            .ok()
            .flatten()
            .filter(|u| u.deleted_at.is_none());

        let (shared_user, current_team_json, teams) = if let Some(mut user) = active_user {
            let current_team = ensure_current_team(&mut user).await.ok();
            let current_team_id = current_team.as_ref().map(|t| t.id);
            let teams = list_user_teams(user.id, current_team_id).await.unwrap_or_default();
            let team_json = current_team.map(|t| {
                serde_json::json!({
                    "id": t.id,
                    "name": t.name,
                    "slug": t.slug,
                    "is_personal": t.is_personal,
                })
            });
            (Some(user.to_shared()), team_json, teams)
        } else {
            (None, None, Vec::new())
        };

        Ok(props! {
            name => laravel::config().app.name.clone(),
            status => request.session().ok().and_then(|session| session.get::<String>("status")),
            errorBanner => request.session().ok().and_then(|session| session.get::<String>("error")),
            auth => serde_json::json!({
                "user": shared_user,
                "currentTeam": current_team_json,
                "teams": teams,
            }),
            homePhrases => home_phrases,
            analytics => serde_json::json!({
                "googleAnalyticsId": analytics.google_analytics_id,
                "clarityProjectId": analytics.clarity_project_id,
            }),
        })
    }

    fn error_page(&self) -> Option<&str> {
        Some("Error")
    }
}
