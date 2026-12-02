use laravel::http::{IntoResponse, Next, Redirect, Request, Response, middleware};

pub const PASSWORD_CONFIRMED_AT_KEY: &str = "auth.password_confirmed_at";
const PASSWORD_CONFIRM_TIMEOUT_SECS: i64 = 10_800;

#[middleware]
pub async fn require_password_confirmation(request: Request, next: Next) -> laravel::Result<Response> {
    let now_secs = laravel::now().timestamp().as_second();
    let is_confirmed = request
        .session()
        .ok()
        .and_then(|session| session.get::<i64>(PASSWORD_CONFIRMED_AT_KEY))
        .is_some_and(|confirmed_at| now_secs.saturating_sub(confirmed_at) <= PASSWORD_CONFIRM_TIMEOUT_SECS);

    if is_confirmed {
        return Ok(next.run(request).await);
    }

    if request.expects_json() {
        return Err(laravel::abort_with(423, "Password confirmation required."));
    }

    if request.method() == "GET"
        && let Ok(session) = request.session()
    {
        session.put("url.intended", request.full_url());
    }

    Ok(Redirect::to("/user/confirm-password").into_response())
}
