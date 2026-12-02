use laravel::inertia::{self, Props, props};
use laravel::prelude::*;

use crate::config::services::Analytics;
use crate::models::LanguageLine;

pub struct HandleInertiaRequests;

impl inertia::Middleware for HandleInertiaRequests {
    async fn share(&self, request: &Request) -> laravel::Result<Props> {
        let analytics = laravel::config().section::<Analytics>().clone();
        let home_phrases = LanguageLine::active_phrases_by_locale(LanguageLine::HOME_PHRASES_GROUP).await;

        Ok(props! {
            name => laravel::config().app.name.clone(),
            status => request.session().ok().and_then(|session| session.get::<String>("status")),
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
