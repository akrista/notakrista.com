use std::collections::HashMap;

use laravel::model::model;
use laravel::time::Timestamp;

use crate::models::LanguageLine;

#[model]
pub struct Category {
    pub id: String,
    pub slug: String,
    pub icon: Option<String>,
    pub color_token: Option<String>,
    #[default]
    pub position: i32,
    pub created_at: Option<Timestamp>,
    pub updated_at: Option<Timestamp>,
    pub deleted_at: Option<Timestamp>,
}

impl Category {
    pub fn name_from_map(&self, category_lines: &HashMap<String, HashMap<String, String>>, locale: &str) -> String {
        if self.slug.is_empty() {
            return String::new();
        }

        LanguageLine::resolve_from_map(category_lines, &self.slug, locale)
    }
}
