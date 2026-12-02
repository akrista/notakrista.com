use laravel::testing::prelude::*;

#[laravel::test]
async fn donations_page_lists_seeded_channels_in_position_order(app: Application) {
    app.get("/donations")
        .await
        .assert_inertia()
        .component("Donations")
        .has_count("donationAccounts", 5)
        .equals("donationAccounts.0.name", "Facebank (Puerto Rico)")
        .equals("donationAccounts.1.name", "Binance")
        .equals("donationAccounts.2.name", "PayPal")
        .equals("donationAccounts.3.name", "Bancamiga")
        .equals("donationAccounts.4.name", "BDV")
        .has("snapshot")
        .has("targetGoal");
}
