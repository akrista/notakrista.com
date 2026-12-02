use laravel::config::Section;

#[derive(Debug, Clone, Section)]
pub struct Sentry {
    #[env("SENTRY_DSN")]
    pub dsn: Option<String>,
}

#[derive(Debug, Clone, Section)]
pub struct Analytics {
    #[env("GOOGLE_ANALYTICS_ID")]
    pub google_analytics_id: Option<String>,

    #[env("CLARITY_PROJECT_ID")]
    pub clarity_project_id: Option<String>,
}
