use super::application::use_cases::{IdentityError, get_current_user};
use crate::{
    contracts::identity::CurrentUser,
    infrastructure::auth::AuthState,
    shared::presentation::{
        rate_limit::{self, ApiQuota},
        session::AuthenticatedSession,
    },
};
use axum::{Json, Router, http::StatusCode, middleware, routing::get};

pub(super) const REQUESTS_PER_MINUTE: i32 = 30;

pub(super) fn router(quota: ApiQuota) -> Router<AuthState> {
    Router::new()
        .route("/api/me", get(me))
        .layer(middleware::from_fn_with_state(quota, rate_limit::api_quota))
}

#[utoipa::path(get, path = "/api/me", tag = "identity", responses((status = 200, description = "Verified current user", body = CurrentUser), (status = 401, description = "No valid session"), (status = 403, description = "Unverified email")))]
async fn me(session: AuthenticatedSession) -> Result<Json<CurrentUser>, StatusCode> {
    get_current_user(session.into())
        .map(|profile| Json(profile.into()))
        .map_err(|error| match error {
            IdentityError::Unverified(_) => StatusCode::FORBIDDEN,
            IdentityError::IncompleteProfile => StatusCode::INTERNAL_SERVER_ERROR,
        })
}

#[derive(utoipa::OpenApi)]
#[openapi(paths(me), components(schemas(CurrentUser)))]
pub(crate) struct ApiDocument;
