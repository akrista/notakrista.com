use laravel::model::model;
use laravel::time::Timestamp;

#[model]
pub struct IndependenciaCard {
    pub id: String,
    pub deck: String,
    pub card_id: String,
    pub name: String,
    #[column("type")]
    pub card_type: String,
    #[default]
    pub stars: i32,
    pub monster_type: Option<String>,
    pub new_monster_type: Option<String>,
    #[default]
    pub attack: i32,
    #[default]
    pub defense: i32,
    pub description: Option<String>,
    pub effect: Option<String>,
    pub created_at: Option<Timestamp>,
    pub updated_at: Option<Timestamp>,
    pub deleted_at: Option<Timestamp>,
}
