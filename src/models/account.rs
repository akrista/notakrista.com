use laravel::model::model;
use laravel::numeric::Decimal;
use laravel::prelude::*;
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum AccountType {
    Bank,
    Wallet,
    Exchange,
    Cash,
}

#[model]
pub struct Account {
    pub id: String,
    pub name: String,
    #[column("type")]
    pub account_type: AccountType,
    #[default]
    pub currency: String,
    #[default]
    pub opening_balance: Decimal,
    pub icon: Option<String>,
    pub color_token: Option<String>,
    pub donation_url: Option<String>,
    pub donation_address: Option<String>,
    pub donation_account_number: Option<String>,
    pub donation_aba: Option<String>,
    pub donation_swift: Option<String>,
    pub donation_id_cedula: Option<String>,
    pub donation_instructions: Option<String>,
    pub donation_qr_image: Option<String>,
    pub notes: Option<String>,
    #[default]
    pub is_active: bool,
    #[default]
    pub position: i32,
    pub created_at: Option<Timestamp>,
    pub updated_at: Option<Timestamp>,
    pub deleted_at: Option<Timestamp>,
}

impl Account {
    pub fn has_donation_details(&self) -> bool {
        self.donation_url.is_some()
            || self.donation_address.is_some()
            || self.donation_qr_image.is_some()
            || self.donation_account_number.is_some()
            || self.donation_aba.is_some()
            || self.donation_swift.is_some()
            || self.donation_id_cedula.is_some()
    }

    pub async fn active_donation_channels() -> laravel::Result<Vec<Self>> {
        let rows = Self::query()
            .filter(Self::is_active.eq(true) & Self::deleted_at.is_null())
            .order_by(Self::position.asc())
            .get()
            .await?;

        Ok(rows.into_iter().filter(Self::has_donation_details).collect())
    }
}
