use std::collections::HashMap;

use laravel::db::Json;
use laravel::model::model;
use laravel::prelude::*;
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};

use crate::models::LanguageLine;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum ItemRarity {
    Common,
    Rare,
    Epic,
    Legendary,
}

impl ItemRarity {
    pub fn label(self) -> &'static str {
        match self {
            Self::Common => "Common",
            Self::Rare => "Rare",
            Self::Epic => "Epic",
            Self::Legendary => "Legendary",
        }
    }

    pub fn as_str(self) -> &'static str {
        match self {
            Self::Common => "common",
            Self::Rare => "rare",
            Self::Epic => "epic",
            Self::Legendary => "legendary",
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum ItemLoadout {
    Ranked,
    Casual,
}

impl ItemLoadout {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Ranked => "ranked",
            Self::Casual => "casual",
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum EquipmentSlot {
    Head,
    Chest,
    MainHand,
    OffHand,
    #[serde(rename = "acc_1")]
    Acc1,
    #[serde(rename = "acc_2")]
    Acc2,
}

impl EquipmentSlot {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Head => "head",
            Self::Chest => "chest",
            Self::MainHand => "main_hand",
            Self::OffHand => "off_hand",
            Self::Acc1 => "acc_1",
            Self::Acc2 => "acc_2",
        }
    }
}

#[model]
pub struct Item {
    pub id: String,
    pub slug: String,
    pub category_id: Option<String>,
    #[default]
    pub rarity: ItemRarity,
    pub icon: Option<String>,
    pub image_url: Option<String>,
    pub stats: Option<Json<Vec<String>>>,
    pub loadout: Option<ItemLoadout>,
    pub equipment_slot: Option<EquipmentSlot>,
    #[default]
    pub position: i32,
    pub acquired_at: Option<Timestamp>,
    pub created_at: Option<Timestamp>,
    pub updated_at: Option<Timestamp>,
    pub deleted_at: Option<Timestamp>,
}

impl Item {
    pub fn stat_list(&self) -> Vec<String> {
        self.stats.as_ref().map(|json| json.0.clone()).unwrap_or_default()
    }

    pub fn composite_slot_key(&self) -> Option<String> {
        let loadout = self.loadout?;
        let slot = self.equipment_slot?;
        Some(format!("{}_{}", loadout.as_str(), slot.as_str()))
    }

    pub fn resolve_field_from_map(
        &self,
        item_lines: &HashMap<String, HashMap<String, String>>,
        field: &str,
        locale: &str,
    ) -> String {
        if self.slug.is_empty() {
            return String::new();
        }

        let key = format!("{}.{}", self.slug, field);
        LanguageLine::resolve_from_map(item_lines, &key, locale)
    }
}
