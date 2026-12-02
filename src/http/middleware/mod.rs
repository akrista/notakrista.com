#[path = "require_admin.rs"]
mod admin_gate;
mod handle_inertia_requests;

pub use admin_gate::require_admin;
pub use handle_inertia_requests::HandleInertiaRequests;
