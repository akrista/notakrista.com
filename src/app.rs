use laravel::config::mail::MailerConfig;
use laravel::foundation::ApplicationBuilder;
use laravel::{Application, inertia, model};
use laravel_passkey::{PasskeysConfig, PasskeysServiceProvider};

use crate::config::services::SmtpConfig;
use crate::http::middleware::HandleInertiaRequests;
use crate::models::{Role, User};
use crate::routes;
use crate::services::smtp_transport::SmtpMailer;

pub fn configure() -> ApplicationBuilder {
    Application::configure()
        .with_providers(|providers| {
            providers.add(spatie_permission::service_provider::<User, Role>());
            providers.add(
                PasskeysServiceProvider::<User>::new()
                    .ignore_routes()
                    .authorize_login_using(|_request, user, _passkey| Ok(user.deleted_at.is_none())),
            );
        })
        .with_config(|config, _env| {
            config.mail.add_mailer("smtp", MailerConfig::custom("smtp"));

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
        .with_migrations(laravel::db::migrations!("database/migrations"))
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
                    web.append(inertia::middleware(HandleInertiaRequests));
                });
        })
}

pub fn create() -> Application {
    configure().create()
}
