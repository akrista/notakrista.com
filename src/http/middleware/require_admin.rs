use laravel::auth::Authorizable;
use laravel::http::{IntoResponse, Next, Redirect, Request, Response, middleware};

use crate::models::{AdminPolicy, User};

#[middleware]
pub async fn require_admin(request: Request, next: Next) -> laravel::Result<Response> {
    let Some(user) = request.user::<User>().await? else {
        if request.expects_json() {
            return Err(laravel::abort(401));
        }
        if request.method() == "GET"
            && let Ok(session) = request.session()
        {
            session.put("url.intended", request.full_url());
        }
        return Ok(Redirect::to("/admin/login").into_response());
    };

    user.authorize(AdminPolicy::access, ()).await?;
    Ok(next.run(request).await)
}
