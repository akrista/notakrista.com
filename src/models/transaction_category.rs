use laravel::model::model;
use laravel::time::Timestamp;

#[model]
pub struct TransactionCategory {
    pub id: String,
    pub slug: String,
    pub name: String,
    pub icon: Option<String>,
    pub color_token: Option<String>,
    #[default]
    pub position: i32,
    #[default]
    pub is_archived: bool,
    pub created_at: Option<Timestamp>,
    pub updated_at: Option<Timestamp>,
    pub deleted_at: Option<Timestamp>,
}
