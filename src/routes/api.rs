use laravel::prelude::*;
use serde_json::json;

use crate::http::handlers::todoticket_calculations;

pub fn routes(route: &mut Router) {
    route.get("/version", async || Json(json!({ "laravel": laravel::VERSION })));
    route.get("/todoticket/calculate", todoticket_calculations::show);
}
