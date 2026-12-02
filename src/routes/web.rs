use laravel::prelude::*;

use crate::http::handlers::{donations, pages, welcome};

pub fn routes(route: &mut Router) {
    route.get("/", welcome::show);
    route.get("/foundry", pages::foundry);
    route.get("/skills", pages::skills);
    route.get("/stats", pages::stats);
    route.get("/todoticket", pages::todoticket);
    route.get("/donations", donations::show);
    route.get("/character", pages::character);
    route.get("/inventory", pages::inventory);

    route.fallback(async || laravel::abort(404));
}
