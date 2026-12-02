use laravel::model::model;
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};

#[model]
pub struct Team {
    pub id: i64,
    pub name: String,
    pub slug: String,
    pub owner_id: Option<i64>,
    #[default]
    pub is_personal: bool,
    pub created_at: Option<Timestamp>,
    pub updated_at: Option<Timestamp>,
}

#[model(table = "team_user")]
pub struct TeamUser {
    pub id: i64,
    pub team_id: i64,
    pub user_id: i64,
    #[default]
    pub role: String,
    pub created_at: Option<Timestamp>,
    pub updated_at: Option<Timestamp>,
}

#[model(table = "team_invitations")]
pub struct TeamInvitation {
    pub id: i64,
    pub code: String,
    pub team_id: i64,
    pub email: String,
    pub role: String,
    pub invited_by: i64,
    pub expires_at: Option<Timestamp>,
    pub accepted_at: Option<Timestamp>,
    pub created_at: Option<Timestamp>,
    pub updated_at: Option<Timestamp>,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum TeamRole {
    Owner,
    Admin,
    Member,
}

impl TeamRole {
    pub fn from_db(value: &str) -> Self {
        match value.trim().to_ascii_lowercase().as_str() {
            "owner" => Self::Owner,
            "admin" => Self::Admin,
            _ => Self::Member,
        }
    }

    pub fn as_str(self) -> &'static str {
        match self {
            Self::Owner => "owner",
            Self::Admin => "admin",
            Self::Member => "member",
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            Self::Owner => "Owner",
            Self::Admin => "Admin",
            Self::Member => "Member",
        }
    }

    pub fn can_update_team(self) -> bool {
        matches!(self, Self::Owner | Self::Admin)
    }

    pub fn can_delete_team(self, is_personal: bool) -> bool {
        !is_personal && matches!(self, Self::Owner)
    }

    pub fn can_manage_members(self) -> bool {
        matches!(self, Self::Owner)
    }

    pub fn can_manage_invitations(self) -> bool {
        matches!(self, Self::Owner | Self::Admin)
    }

    pub fn can_leave_team(self, is_personal: bool) -> bool {
        !is_personal && !matches!(self, Self::Owner)
    }
}
