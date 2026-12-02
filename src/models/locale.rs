use laravel::model::model;
use laravel::time::Timestamp;

#[model]
pub struct Locale {
    pub id: String,
    pub code: String,
    pub name: String,
    pub native_name: String,
    #[default]
    pub direction: String,
    #[default]
    pub is_active: bool,
    #[default]
    pub is_default: bool,
    #[default]
    pub position: i32,
    pub created_at: Option<Timestamp>,
    pub updated_at: Option<Timestamp>,
    pub deleted_at: Option<Timestamp>,
}

impl Locale {
    pub async fn available_codes() -> Vec<String> {
        let codes = Self::query()
            .filter(Self::is_active.eq(true) & Self::deleted_at.is_null())
            .order_by(Self::position.asc())
            .get()
            .await
            .map(|rows| rows.into_iter().map(|row| row.code).collect::<Vec<_>>())
            .unwrap_or_default();

        if codes.is_empty() {
            vec!["en".to_string(), "es".to_string()]
        } else {
            codes
        }
    }
}
