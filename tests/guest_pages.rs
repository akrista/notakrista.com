use laravel::testing::prelude::*;

#[laravel::test]
async fn core_public_pages_render_expected_inertia_components(app: Application) {
    app.get("/").await.assert_inertia().component("Welcome");
    app.get("/foundry").await.assert_inertia().component("Foundry");
    app.get("/skills").await.assert_inertia().component("Skills");
    app.get("/stats").await.assert_inertia().component("Stats");
    app.get("/todoticket").await.assert_inertia().component("Todoticket");
    app.get("/character")
        .await
        .assert_inertia()
        .component("PendingSlice")
        .equals("prodPath", "/character");
    app.get("/inventory")
        .await
        .assert_inertia()
        .component("PendingSlice")
        .equals("prodPath", "/inventory");
    app.get("/donations")
        .await
        .assert_inertia()
        .component("PendingSlice")
        .equals("prodPath", "/donations");
}
