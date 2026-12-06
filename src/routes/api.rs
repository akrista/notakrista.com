use laravel::prelude::*;

use crate::http::handlers::todoticket_calculations;

pub fn routes(route: &mut Router) {
    route.get("/todoticket/calculate", todoticket_calculations::show);
}
