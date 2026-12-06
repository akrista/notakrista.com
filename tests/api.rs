use laravel::testing::prelude::*;

#[laravel::test]
async fn api_omits_framework_version_fingerprinting(app: Application) {
    app.get("/api/version").await.assert_status(404);
}
