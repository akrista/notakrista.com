use laravel::model::model;
use laravel::numeric::Decimal;
use laravel::prelude::*;
use laravel::time::Timestamp;
use laravel::time::civil::Date;
use serde::{Deserialize, Serialize};

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum TransactionDirection {
    Inflow,
    #[default]
    Outflow,
}

#[model]
pub struct Transaction {
    pub id: String,
    pub account_id: String,
    pub category_id: Option<String>,
    pub memo: Option<String>,
    pub payee_name: Option<String>,
    pub amount: Decimal,
    #[default]
    pub direction: TransactionDirection,
    pub occurred_on: Date,
    pub posted_at: Option<Date>,
    #[default]
    pub is_public: bool,
    pub created_at: Option<Timestamp>,
    pub updated_at: Option<Timestamp>,
    pub deleted_at: Option<Timestamp>,
}
