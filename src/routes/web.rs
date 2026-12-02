use laravel::prelude::*;

use crate::http::handlers::{character, donations, inventory, pages, welcome};

pub fn routes(route: &mut Router) {
    route.get("/", welcome::show);
    route.get("/foundry", pages::foundry);
    route.get("/skills", pages::skills);
    route.get("/stats", pages::stats);
    route.get("/todoticket", pages::todoticket);
    route.get("/donations", donations::show);
    route.get("/character", character::show);
    route.get("/inventory", inventory::show);

    route.fallback(async || laravel::abort(404));
}
