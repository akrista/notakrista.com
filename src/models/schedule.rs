use laravel::model::model;
use laravel::numeric::Decimal;
use laravel::prelude::*;
use laravel::time::Timestamp;
use laravel::time::civil::Date;
use serde::{Deserialize, Serialize};

use crate::models::TransactionDirection;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum BillCadence {
    Weekly,
    Biweekly,
    Monthly,
    Bimonthly,
    Quarterly,
    Yearly,
    Once,
}

impl BillCadence {
    pub fn advance(self, from: Date) -> Date {
        match self {
            Self::Weekly => from.plus(1.week()),
            Self::Biweekly => from.plus(2.weeks()),
            Self::Monthly => from.plus(1.month()),
            Self::Bimonthly => from.plus(2.months()),
            Self::Quarterly => from.plus(3.months()),
            Self::Yearly => from.plus(1.year()),
            Self::Once => from,
        }
    }
}

#[model]
pub struct Schedule {
    pub id: String,
    pub account_id: String,
    pub category_id: Option<String>,
    pub name: String,
    pub payee_name: Option<String>,
    pub memo: Option<String>,
    pub amount: Decimal,
    pub cadence: BillCadence,
    #[default]
    pub direction: TransactionDirection,
    pub next_run_on: Date,
    pub last_run_on: Option<Date>,
    #[default]
    pub auto_post: bool,
    #[default]
    pub is_public: bool,
    #[default]
    pub is_active: bool,
    pub created_at: Option<Timestamp>,
    pub updated_at: Option<Timestamp>,
    pub deleted_at: Option<Timestamp>,
}
