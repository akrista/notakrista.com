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

#[derive(Debug, Clone, Section)]
pub struct SmtpConfig {
    #[env("MAIL_SCHEME")]
    pub scheme: Option<String>,

    #[env("MAIL_URL")]
    pub url: Option<String>,

    #[env("MAIL_HOST")]
    pub host: Option<String>,

    #[env("MAIL_PORT")]
    pub port: Option<u16>,

    #[env("MAIL_USERNAME")]
    pub username: Option<String>,

    #[env("MAIL_PASSWORD")]
    pub password: Option<String>,

    #[env("MAIL_EHLO_DOMAIN")]
    pub ehlo_domain: Option<String>,
}
