use laravel::db::Json;
use laravel::model::model;
use laravel::time::Timestamp;
use serde_json::Value;

#[model]
pub struct WarframeItem {
    pub id: i64,
    pub unique_name: String,
    pub name: String,
    pub category: String,
    #[column("type")]
    pub item_type: Option<String>,
    pub relic_era: Option<String>,
    #[default]
    pub vaulted: bool,
    #[default]
    pub tradeable: bool,
    pub description: Option<String>,
    pub image_name: Option<String>,
    pub stats: Option<Json<Value>>,
    pub created_at: Option<Timestamp>,
    pub updated_at: Option<Timestamp>,
}

impl WarframeItem {
    pub fn cdn_image_url(&self) -> Option<String> {
        let name = self.image_name.as_deref()?.trim();
        if name.is_empty() {
            return None;
        }
        Some(format!("https://cdn.warframestat.us/img/{name}"))
    }
}
