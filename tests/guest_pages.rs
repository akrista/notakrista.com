use app::models::User;
use laravel::testing::prelude::*;

#[laravel::test]
async fn core_public_pages_render_expected_inertia_components(app: Application) {
    app.get("/").await.assert_inertia().component("Welcome");
    app.get("/foundry").await.assert_inertia().component("Foundry");
    app.get("/skills").await.assert_inertia().component("Skills");
    app.get("/stats").await.assert_inertia().component("Stats");
    app.get("/todoticket").await.assert_inertia().component("Todoticket");
    app.get("/donations").await.assert_inertia().component("Donations");
    app.get("/character").await.assert_inertia().component("Character");
    app.get("/inventory").await.assert_inertia().component("Inventory");
}

#[laravel::test]
async fn illustrated_error_pages_and_svg_assets_render_for_404_and_403(
    app: Application,
) -> laravel::Result<()> {
    app.get("/this-page-does-not-exist")
        .await
        .assert_status(404)
        .assert_inertia()
        .component("Error")
        .equals("error.status", 404);

    let regular_user = User::factory().create().await?;
    app.get("/admin")
        .acting_as(&regular_user)
        .await
        .assert_status(403)
        .assert_inertia()
        .component("Error")
        .equals("error.status", 403);

    for svg in ["/svg/403.svg", "/svg/404.svg", "/svg/500.svg", "/svg/503.svg"] {
        app.get(svg).await.assert_ok();
    }

    Ok(())
}
