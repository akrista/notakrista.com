use laravel::testing::prelude::*;

#[laravel::test]
async fn the_welcome_page_renders(app: Application) {
    let response = app.get("/").await;
    assert!(response.headers().contains_key("content-security-policy"));
    response
        .assert_inertia()
        .component("Welcome")
        .has("laravelVersion")
        .has("environment");
}

#[laravel::test]
async fn the_health_endpoint_responds_ok(app: Application) {
    app.get("/up").await.assert_ok();
}
