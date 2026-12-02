use laravel::db::Json;
use laravel::model::model;
use laravel::time::Timestamp;
use serde_json::Value;

#[model]
pub struct WarframeUserItem {
    pub id: i64,
    pub warframe_account_id: i64,
    pub warframe_item_id: Option<i64>,
    pub item_type: String,
    pub category: String,
    #[default]
    pub xp: i64,
    #[default]
    pub level: i32,
    #[default]
    pub formas: i32,
    pub refinement: Option<String>,
    pub fusion_rank: Option<i32>,
    pub max_fusion_rank: Option<i32>,
    pub riven_stats: Option<Json<Value>>,
    #[default]
    pub item_count: i32,
    pub item_data: Option<Json<Value>>,
    pub created_at: Option<Timestamp>,
    pub updated_at: Option<Timestamp>,
}

impl WarframeUserItem {
    pub fn fallback_name(&self) -> String {
        self.item_type
            .rsplit('/')
            .next()
            .filter(|seg| !seg.is_empty())
            .unwrap_or(&self.item_type)
            .to_string()
    }
}
