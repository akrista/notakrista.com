use laravel::model::model;
use laravel::numeric::Decimal;
use laravel::time::Timestamp;

#[model]
pub struct YugiohCard {
    pub id: String,
    pub setcode: String,
    #[default]
    pub quantity: i32,
    #[default]
    pub is_sold: bool,
    pub name: Option<String>,
    #[column("type")]
    pub card_type: Option<String>,
    pub frame_type: Option<String>,
    pub rarity: Option<String>,
    pub price: Option<Decimal>,
    pub card_price: Option<Decimal>,
    pub image_url: Option<String>,
    pub ygoprodeck_id: Option<i64>,
    pub created_at: Option<Timestamp>,
    pub updated_at: Option<Timestamp>,
    pub deleted_at: Option<Timestamp>,
}

impl YugiohCard {
    pub fn resolved_image_url(&self) -> Option<String> {
        let value = self.image_url.as_deref()?.trim();
        if value.is_empty() {
            return None;
        }
        if value.starts_with("http://") || value.starts_with("https://") || value.starts_with('/') {
            return Some(value.to_string());
        }

        Some(format!("/storage/{}", value.trim_start_matches('/')))
    }
}
