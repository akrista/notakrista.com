use laravel::testing::prelude::*;

fn app_with_ga() -> Application {
    app::testing::configure()
        .with_envs([("GOOGLE_ANALYTICS_ID", "G-TEST123456"), ("CLARITY_PROJECT_ID", "")])
        .create()
}

fn app_with_clarity() -> Application {
    app::testing::configure()
        .with_envs([("GOOGLE_ANALYTICS_ID", ""), ("CLARITY_PROJECT_ID", "clarity12345")])
        .create()
}

#[laravel::test]
async fn analytics_scripts_are_omitted_when_unconfigured(app: Application) {
    app.get("/")
        .await
        .assert_ok()
        .assert_dont_see("https://www.googletagmanager.com/gtag/js")
        .assert_dont_see("https://www.clarity.ms/tag/");
}

#[laravel::test(app = app_with_ga)]
async fn google_analytics_script_renders_when_configured(app: Application) {
    app.get("/")
        .await
        .assert_ok()
        .assert_see_html("https://www.googletagmanager.com/gtag/js?id=G-TEST123456")
        .assert_see_html("gtag('config', 'G-TEST123456');")
        .assert_dont_see("https://www.clarity.ms/tag/");
}

#[laravel::test(app = app_with_clarity)]
async fn clarity_script_renders_when_configured(app: Application) {
    app.get("/")
        .await
        .assert_ok()
        .assert_dont_see("https://www.googletagmanager.com/gtag/js")
        .assert_see_html("https://www.clarity.ms/tag/")
        .assert_see_html("clarity12345");
}
