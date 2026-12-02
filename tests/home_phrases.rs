use laravel::testing::prelude::*;

#[laravel::test]
async fn home_phrases_are_seeded_and_shared_in_english_and_spanish(app: Application) {
    app.get("/")
        .await
        .assert_inertia()
        .has_count("homePhrases.en", 19)
        .has_count("homePhrases.es", 19)
        .contains("homePhrases.en", "from Caracas")
        .contains("homePhrases.es", "caraqueño");
}
