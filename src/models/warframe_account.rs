use laravel::db::Json;
use laravel::model::model;
use laravel::time::Timestamp;
use serde_json::Value;

#[model]
pub struct WarframeAccount {
    pub id: i64,
    pub user_id: Option<i64>,
    pub account_name: String,
    pub active_avatar: Option<String>,
    #[default]
    pub credits: i64,
    #[default]
    pub platinum: i64,
    #[default]
    pub void_traces: i32,
    #[default]
    pub endo: i32,
    #[default]
    pub mastery_rank: i32,
    #[default]
    pub total_warframes: i32,
    #[default]
    pub total_weapons: i32,
    #[default]
    pub total_mods: i32,
    #[default]
    pub total_relics: i32,
    pub boosters: Option<Json<Value>>,
    pub last_imported_at: Option<Timestamp>,
    pub created_at: Option<Timestamp>,
    pub updated_at: Option<Timestamp>,
}
