use laravel::auth::{Authenticated, Authorizable};
use laravel::http::{Next, Request, Response, middleware};

use crate::models::{AdminPolicy, User};

#[middleware]
pub async fn require_admin(user: Authenticated<User>, request: Request, next: Next) -> laravel::Result<Response> {
    user.authorize(AdminPolicy::access, ()).await?;
    Ok(next.run(request).await)
}
