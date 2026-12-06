#[path = "require_admin.rs"]
mod admin_gate;
mod csp;
mod handle_inertia_requests;
mod honeypot;
#[path = "require_password_confirmation.rs"]
mod password_confirm_gate;

pub use admin_gate::require_admin;
pub use csp::WorkbenchCspPreset;
pub use handle_inertia_requests::HandleInertiaRequests;
pub use honeypot::protect_against_spam;
pub use password_confirm_gate::{PASSWORD_CONFIRMED_AT_KEY, require_password_confirmation};
