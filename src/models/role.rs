use laravel::model::model;
use laravel::time::Timestamp;

#[model]
pub struct Role {
    pub id: i64,
    pub name: String,
    #[default]
    pub guard_name: String,
    pub created_at: Option<Timestamp>,
    pub updated_at: Option<Timestamp>,
}

#[model(table = "role_user")]
pub struct RoleUser {
    pub id: i64,
    pub role_id: i64,
    pub user_id: i64,
    pub created_at: Option<Timestamp>,
    pub updated_at: Option<Timestamp>,
}
