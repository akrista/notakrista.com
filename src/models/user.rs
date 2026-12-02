use laravel::auth::{Authenticatable, RememberToken, policy};
use laravel::crypt::Encrypted;
use laravel::hash::PasswordHash;
use laravel::model::{Faker, IntoCreate, create, factory, model};
use laravel::time::Timestamp;
use serde::Serialize;

#[model]
#[derive(Authenticatable)]
pub struct User {
    pub id: i64,
    pub name: String,
    pub username: Option<String>,
    pub firstname: Option<String>,
    pub lastname: Option<String>,
    pub email: String,
    pub avatar_url: Option<String>,
    #[default]
    pub is_admin: bool,
    pub email_verified_at: Option<Timestamp>,
    #[serde(skip)]
    pub password: PasswordHash,
    #[serde(skip)]
    pub remember_token: Option<RememberToken>,
    #[serde(skip)]
    pub two_factor_secret: Option<Encrypted<String>>,
    #[serde(skip)]
    pub two_factor_recovery_codes: Option<Encrypted<Vec<String>>>,
    pub two_factor_confirmed_at: Option<Timestamp>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
    pub deleted_at: Option<Timestamp>,
}

#[derive(Clone, Debug, Serialize)]
pub struct SharedAuthUser {
    pub id: i64,
    pub name: String,
    pub username: Option<String>,
    pub firstname: Option<String>,
    pub lastname: Option<String>,
    pub email: String,
    pub is_admin: bool,
    pub has_two_factor: bool,
}

impl User {
    pub fn has_confirmed_two_factor(&self) -> bool {
        self.two_factor_secret.is_some() && self.two_factor_confirmed_at.is_some()
    }

    pub fn display_name(&self) -> String {
        let first = self.firstname.as_deref().unwrap_or("").trim();
        let last = self.lastname.as_deref().unwrap_or("").trim();
        let combined = format!("{first} {last}").trim().to_string();
        if !combined.is_empty() {
            return combined;
        }
        if !self.name.trim().is_empty() {
            return self.name.clone();
        }
        if let Some(username) = self.username.as_deref().filter(|u| !u.trim().is_empty()) {
            return username.to_string();
        }
        self.email.clone()
    }

    pub fn to_shared(&self) -> SharedAuthUser {
        SharedAuthUser {
            id: self.id,
            name: self.display_name(),
            username: self.username.clone(),
            firstname: self.firstname.clone(),
            lastname: self.lastname.clone(),
            email: self.email.clone(),
            is_admin: self.is_admin,
            has_two_factor: self.has_confirmed_two_factor(),
        }
    }
}

pub struct AdminPolicy;

#[policy]
impl AdminPolicy {
    pub fn access(user: &User) -> bool {
        user.is_admin && user.deleted_at.is_none()
    }
}

#[factory(User)]
pub struct UserFactory;

impl UserFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<User> {
        create!(User {
            name: fake.name(),
            email: fake.unique().email(),
            email_verified_at: laravel::now(),
            password: "password",
            is_admin: false,
        })
    }

    pub fn admin(self) -> Self {
        self.state(|user, _| user.is_admin(true))
    }

    pub fn unverified(self) -> Self {
        self.state(|user, _| user.email_verified_at(None::<Timestamp>))
    }
}
