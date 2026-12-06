use laravel::http::{Next, Request, Response, middleware};
use spatie_honeypot::{Honeypot, ProtectAgainstSpam, RedirectBackResponder};

#[middleware]
pub async fn protect_against_spam(request: Request, next: Next) -> laravel::Result<Response> {
    let honeypot = laravel::resolve::<Honeypot>().await?;
    let guard = ProtectAgainstSpam::new((*honeypot).clone()).respond_with(RedirectBackResponder);
    laravel::http::Middleware::handle(&guard, request, next).await
}

#[cfg(test)]
mod tests {
    use std::sync::{
        Arc,
        atomic::{AtomicUsize, Ordering},
    };

    use laravel::crypt::{Cipher, Encrypter};
    use laravel::http::Json;
    use laravel::testing::MakesHttpRequests;
    use serde_json::json;
    use spatie_honeypot::Honeypot;

    use super::protect_against_spam;

    #[tokio::test]
    async fn middleware_blocks_missing_or_filled_traps_and_allows_valid_token() -> laravel::Result<()> {
        let key = Encrypter::generate_key(Cipher::Aes256Cbc);
        let hits = Arc::new(AtomicUsize::new(0));
        let route_hits = Arc::clone(&hits);

        let app = crate::configure()
            .for_testing(env!("CARGO_MANIFEST_DIR"))
            .with_envs([
                ("HONEYPOT_ENABLED", "true"),
                ("HONEYPOT_SECONDS", "0"),
                ("SESSION_DRIVER", "memory"),
                ("CACHE_STORE", "memory"),
                ("MAIL_MAILER", "log"),
                ("QUEUE_CONNECTION", "sync"),
                ("BROADCAST_CONNECTION", "discard"),
                ("SMS_SENDER", "log"),
                ("OTEL_SDK_DISABLED", "true"),
            ])
            .with_config(move |config, _| {
                config.app.key = Some(key.clone());
            })
            .with_routing(move |routing, _| {
                routing.web(move |route| {
                    let get_hits = Arc::clone(&route_hits);
                    route.get("/probe-fields", || async {
                        let honeypot = laravel::resolve::<Honeypot>().await?;
                        Ok::<_, laravel::Error>(Json(honeypot.fields()?))
                    });
                    route
                        .post("/probe-submit", move || {
                            let h = Arc::clone(&get_hits);
                            async move {
                                h.fetch_add(1, Ordering::SeqCst);
                                Ok::<_, laravel::Error>(Json(json!({ "accepted": true })))
                            }
                        })
                        .middleware(protect_against_spam);
                });
            })
            .create();

        // Missing honeypot fields -> 303 redirect back without invoking handler
        app.post("/probe-submit")
            .json(json!({ "email": "bot@example.com" }))
            .await
            .assert_status(303);
        assert_eq!(hits.load(Ordering::SeqCst), 0);

        // Fetch fresh honeypot fields from GET endpoint
        let fields_res = app.get("/probe-fields").await;
        fields_res.assert_ok();
        let fields: serde_json::Value = fields_res.json();
        let name_field = fields["name_field"].as_str().expect("name_field").to_owned();
        let timing_field = fields["timing_field"].as_str().expect("timing_field").to_owned();
        let token = fields["token"].as_str().expect("token").to_owned();

        // Filled trap -> 303 redirect back without invoking handler
        app.post("/probe-submit")
            .with_cookies_from(&fields_res)
            .json(json!({
                "email": "bot@example.com",
                name_field.clone(): "spammer",
                timing_field.clone(): token.clone(),
            }))
            .await
            .assert_status(303);
        assert_eq!(hits.load(Ordering::SeqCst), 0);

        // Empty trap + valid encrypted timing token -> 200 OK and handler runs
        app.post("/probe-submit")
            .with_cookies_from(&fields_res)
            .json(json!({
                "email": "human@example.com",
                name_field: "",
                timing_field: token,
            }))
            .await
            .assert_ok();
        assert_eq!(hits.load(Ordering::SeqCst), 1);

        Ok(())
    }
}
