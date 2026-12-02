use laravel::prelude::*;

use crate::services::todoticket_calculator::{self, TodoticketStatement};

#[laravel::query]
pub struct CalculateQuery {
    #[default]
    pub total: f64,
}

pub async fn show(Query(query): Query<CalculateQuery>) -> Json<TodoticketStatement> {
    Json(todoticket_calculator::calculate(query.total))
}
