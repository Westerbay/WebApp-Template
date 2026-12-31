mod dto;

use super::application::{
    ports::UsersReader,
    use_cases::{ListUsersError, list_users},
};
use crate::{
    infrastructure::auth::AuthState,
    shared::presentation::{
        rate_limit::{self, ApiQuota},
        session::AuthenticatedSession,
    },
};
use axum::{Extension, Json, Router, extract::Query, http::StatusCode, middleware, routing::get};
use dto::{UsersPage, UsersQuery};

pub(super) const REQUESTS_PER_MINUTE: i32 = 120;

pub(super) fn router<R: UsersReader + Clone + Send + Sync + 'static>(
    reader: R,
    quota: ApiQuota,
) -> Router<AuthState> {
    Router::new()
        .route("/api/users", get(list::<R>))
        .layer(Extension(reader))
        .layer(middleware::from_fn_with_state(quota, rate_limit::api_quota))
}

#[utoipa::path(get, path = "/api/users", tag = "users", params(UsersQuery), responses((status = 200, description = "Cursor page of users", body = UsersPage), (status = 400, description = "Invalid query"), (status = 401, description = "No valid session"), (status = 403, description = "Unverified email")))]
async fn list<R: UsersReader + Send + Sync>(
    session: AuthenticatedSession,
    Extension(reader): Extension<R>,
    Query(query): Query<UsersQuery>,
) -> Result<Json<UsersPage>, StatusCode> {
    list_users(&reader, session.into(), query.into())
        .await
        .map(|page| Json(page.into()))
        .map_err(|error| match error {
            ListUsersError::Unverified(_) => StatusCode::FORBIDDEN,
            ListUsersError::InvalidQuery => StatusCode::BAD_REQUEST,
            ListUsersError::ReadFailed(_) => StatusCode::INTERNAL_SERVER_ERROR,
        })
}

#[derive(utoipa::OpenApi)]
#[openapi(paths(list), components(schemas(UsersPage)))]
pub(crate) struct ApiDocument;
