use std::collections::{BTreeMap, HashMap};

use laravel::db::Json;
use laravel::model::model;
use laravel::time::Timestamp;

use crate::models::Locale;

#[model]
pub struct LanguageLine {
    pub id: i64,
    pub group: String,
    pub key: String,
    pub text: Json<HashMap<String, String>>,
    #[default]
    pub is_active: bool,
    pub created_at: Option<Timestamp>,
    pub updated_at: Option<Timestamp>,
}

impl LanguageLine {
    pub const HOME_PHRASES_GROUP: &'static str = "home_phrases";
    pub const CATEGORIES_GROUP: &'static str = "categories";
    pub const ITEMS_GROUP: &'static str = "items";

    pub async fn group_map(group: &str) -> HashMap<String, HashMap<String, String>> {
        let Ok(lines) = Self::query()
            .filter(Self::group.eq(group) & Self::is_active.eq(true))
            .get()
            .await
        else {
            return HashMap::new();
        };

        lines.into_iter().map(|line| (line.key, line.text.0)).collect()
    }

    pub fn resolve_from_map(map: &HashMap<String, HashMap<String, String>>, key: &str, locale: &str) -> String {
        let Some(entry) = map.get(key) else {
            return String::new();
        };

        entry
            .get(locale)
            .filter(|val| !val.trim().is_empty())
            .or_else(|| entry.get("en").filter(|val| !val.trim().is_empty()))
            .cloned()
            .unwrap_or_default()
    }

    pub async fn active_phrases_by_locale(group: &str) -> BTreeMap<String, Vec<String>> {
        let locales = Locale::available_codes().await;
        let mut grouped: BTreeMap<String, Vec<String>> =
            locales.iter().map(|code| (code.clone(), Vec::new())).collect();

        let Ok(lines) = Self::query()
            .filter(Self::group.eq(group) & Self::is_active.eq(true))
            .order_by(Self::id.asc())
            .get()
            .await
        else {
            return grouped;
        };

        for line in lines {
            for code in &locales {
                let resolved = line
                    .text
                    .0
                    .get(code)
                    .or_else(|| line.text.0.get("en"))
                    .map(|val| val.trim())
                    .unwrap_or("");

                if !resolved.is_empty()
                    && let Some(bucket) = grouped.get_mut(code)
                {
                    bucket.push(resolved.to_string());
                }
            }
        }

        grouped
    }
}
