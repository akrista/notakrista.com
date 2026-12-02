use laravel::inertia::{self, Props, props};
use laravel::prelude::*;

use crate::config::services::Analytics;
use crate::models::{LanguageLine, User};

pub struct HandleInertiaRequests;

impl inertia::Middleware for HandleInertiaRequests {
    fn configure(&self, config: inertia::Config) -> inertia::Config {
        config.encrypt_history(true)
    }

    async fn share(&self, request: &Request) -> laravel::Result<Props> {
        let analytics = laravel::config().section::<Analytics>().clone();
        let home_phrases = LanguageLine::active_phrases_by_locale(LanguageLine::HOME_PHRASES_GROUP).await;
        let current_user = request.user::<User>().await.ok().flatten().map(|u| u.to_shared());

        Ok(props! {
            name => laravel::config().app.name.clone(),
            status => request.session().ok().and_then(|session| session.get::<String>("status")),
            errorBanner => request.session().ok().and_then(|session| session.get::<String>("error")),
            auth => serde_json::json!({
                "user": current_user,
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
