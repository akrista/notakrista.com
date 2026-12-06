use std::sync::Arc;
use std::time::Duration;

use laravel::config::mail::MailerConfig;
use laravel::foundation::ApplicationBuilder;
use laravel::{Application, inertia, model};
use laravel_passkey::{PasskeysConfig, PasskeysServiceProvider};
use spatie_csp::{AddCspHeaders, Config as CspConfig};
use spatie_health::{
    Check, Health,
    checks::{
        DatabaseCheck, DatabaseDiagnostics, DatabaseSizeCheck, DebugModeCheck, EnvironmentCheck, LaravelDatabase,
        QueueCheck, ScheduleCheck, UsedDiskSpaceCheck,
    },
    config::{HealthConfig, StoreConfig},
    integration::HealthFactory,
    web::{EndpointOptions, Theme as HealthTheme},
};

use crate::config::services::SmtpConfig;
use crate::http::middleware::{HandleInertiaRequests, WorkbenchCspPreset};
use crate::models::{Role, User};
use crate::routes;
use crate::services::smtp_transport::SmtpMailer;

laravel::db::migrations!(fn migrations = "database/migrations");

pub fn configure() -> ApplicationBuilder {
    Application::configure()
        .with_providers(|providers| {
            providers.add(spatie_permission::service_provider::<User, Role>());
            providers.add(spatie_csp::service_provider());
            providers.add(spatie_honeypot::service_provider());
            providers.add(
                spatie_health::integration::service_provider(HealthFactory(Arc::new(|| {
                    let db_probe: Arc<dyn DatabaseDiagnostics> = Arc::new(LaravelDatabase);
                    let mut health = Health::configured()?;
                    health.checks([
                        DatabaseCheck::new(Arc::clone(&db_probe)).registered(),
                        DatabaseSizeCheck::new(db_probe)
                            .fail_when_size_above_gb(10.0)
                            .registered(),
                        UsedDiskSpaceCheck::new()
                            .warn_when_used_space_is_above_percentage(80)
                            .fail_when_used_space_is_above_percentage(92)
                            .registered(),
                        DebugModeCheck::new().registered(),
                        EnvironmentCheck::new().registered(),
                        ScheduleCheck {
                            heartbeat_max_age: Duration::from_secs(180),
                            ..ScheduleCheck::default()
                        }
                        .registered(),
                        QueueCheck::new().registered(),
                    ])?;
                    Ok(health)
                })))
                .without_migrations(),
            );
            providers.add(
                PasskeysServiceProvider::<User>::new()
                    .ignore_routes()
                    .authorize_login_using(|_request, user, _passkey| Ok(user.deleted_at.is_none())),
            );
        })
        .with_config(|config, _env| {
            config.mail.add_mailer("smtp", MailerConfig::custom("smtp"));

            let csp = config.section_mut::<CspConfig>();
            csp.policy.presets = vec![Arc::new(WorkbenchCspPreset)];

            let health = config.section_mut::<HealthConfig>();
            health.stores = vec![StoreConfig::Cache {
                store: None,
                key: "spatie_health_results_v1".into(),
                ttl: Duration::from_secs(7 * 86400),
            }];
            health.notifications_enabled = false;

            let health_endpoints = config.section_mut::<EndpointOptions>();
            health_endpoints.theme = HealthTheme::Dark;
            health_endpoints.application = "notakrista.com".into();

            let is_prod_domain = config.app.url.contains("notakrista.com");
            let passkeys = config.section_mut::<PasskeysConfig>();
            passkeys.redirect = "/dashboard".to_owned();
            passkeys.password_confirm_url = "/user/confirm-password".to_owned();
            if is_prod_domain {
                passkeys.relying_party_id = Some("notakrista.com".to_owned());
                passkeys.allowed_origins = vec![
                    "https://www.notakrista.com".to_owned(),
                    "https://notakrista.com".to_owned(),
                    "https://new.notakrista.com".to_owned(),
                ];
            }
        })
        .with_services(|app| {
            app.mail().extend("smtp", async |app, _definition| {
                let cfg = app.config().section::<SmtpConfig>().clone();
                SmtpMailer::from_config(&cfg)
            });
        })
        .with_migrations(migrations())
        .with_schema(laravel::db::schema!("database/schema"))
        .with_auth(|auth, _| {
            auth.session::<model::Users<User>>();
        })
        .with_routing(|routing, _| {
            routing
                .web(routes::web::routes)
                .api(routes::api::routes)
                .channels(routes::channels::routes)
                .health("/up");
        })
        .with_middleware(|middleware, _| {
            middleware
                .trust_proxies(["10.0.0.0/8", "172.16.0.0/12", "127.0.0.1/32"])
                .trust_hosts([
                    "www.notakrista.com",
                    "new.notakrista.com",
                    "notakrista.com",
                    "*.notakrista.com",
                    "localhost",
                    "127.0.0.1",
                    "notakrista-app",
                    "notakrista-rust-app",
                ])
                .web(|web| {
                    web.append(AddCspHeaders::new());
                    web.append(inertia::middleware(HandleInertiaRequests));
                });
        })
}

pub fn create() -> Application {
    configure().create()
}
