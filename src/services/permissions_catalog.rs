use serde::Serialize;

pub const RESOURCE_MODELS: &[(&str, &str)] = &[
    ("account", "Accounts & Donations"),
    ("category", "Item Categories"),
    ("independencia_card", "Independencia Cards"),
    ("item", "RPG Items & Gear"),
    ("language_line", "Translations & Home Phrases"),
    ("locale", "Supported Locales"),
    ("mtg_card", "MTG Cards"),
    ("role", "Access Roles"),
    ("schedule", "Recurring Schedules"),
    ("transaction", "Transactions"),
    ("transaction_category", "Budget Categories"),
    ("user", "Studio Users"),
    ("warframe_account", "Warframe Profile"),
    ("yugioh_card", "Yu-Gi-Oh! Cards"),
];

pub const RESOURCE_ACTIONS: &[(&str, &str)] = &[
    ("view_any", "View Any"),
    ("view", "View"),
    ("create", "Create"),
    ("update", "Update"),
    ("delete", "Delete"),
    ("delete_any", "Delete Any"),
    ("force_delete", "Force Delete"),
    ("force_delete_any", "Force Delete Any"),
    ("restore", "Restore"),
    ("restore_any", "Restore Any"),
];

pub const CUSTOM_PERMISSIONS: &[(&str, &str)] = &[("view_horizon", "View Horizon"), ("view_pulse", "View Pulse")];

#[derive(Clone, Debug, Serialize)]
pub struct PermissionItemPayload {
    pub name: String,
    pub label: String,
}

#[derive(Clone, Debug, Serialize)]
pub struct PermissionGroupPayload {
    pub key: String,
    pub label: String,
    pub permissions: Vec<PermissionItemPayload>,
}

#[derive(Clone, Debug, Serialize)]
pub struct PermissionCatalogPayload {
    pub total: usize,
    pub resources: Vec<PermissionGroupPayload>,
    pub custom: Vec<PermissionItemPayload>,
}

pub fn all_permission_names() -> Vec<String> {
    let mut names = Vec::with_capacity(RESOURCE_MODELS.len() * RESOURCE_ACTIONS.len() + CUSTOM_PERMISSIONS.len());
    for (model, _) in RESOURCE_MODELS {
        for (action, _) in RESOURCE_ACTIONS {
            names.push(format!("{action}_{model}"));
        }
    }
    for (name, _) in CUSTOM_PERMISSIONS {
        names.push((*name).to_string());
    }
    names
}

pub fn build_permission_catalog(persisted_names: &[String]) -> PermissionCatalogPayload {
    let mut known = std::collections::BTreeSet::new();
    let resources: Vec<PermissionGroupPayload> = RESOURCE_MODELS
        .iter()
        .map(|(model, label)| {
            let permissions = RESOURCE_ACTIONS
                .iter()
                .map(|(action, action_label)| {
                    let full = format!("{action}_{model}");
                    known.insert(full.clone());
                    PermissionItemPayload {
                        name: full,
                        label: (*action_label).to_string(),
                    }
                })
                .collect();

            PermissionGroupPayload {
                key: (*model).to_string(),
                label: (*label).to_string(),
                permissions,
            }
        })
        .collect();

    let mut custom: Vec<PermissionItemPayload> = CUSTOM_PERMISSIONS
        .iter()
        .map(|(name, label)| {
            known.insert((*name).to_string());
            PermissionItemPayload {
                name: (*name).to_string(),
                label: (*label).to_string(),
            }
        })
        .collect();

    for extra in persisted_names {
        if !known.contains(extra) {
            custom.push(PermissionItemPayload {
                name: extra.clone(),
                label: extra.replace('_', " "),
            });
        }
    }

    let total = resources.iter().map(|g| g.permissions.len()).sum::<usize>() + custom.len();

    PermissionCatalogPayload {
        total,
        resources,
        custom,
    }
}
