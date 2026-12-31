mod application;
mod presentation;

use crate::infrastructure::auth::AuthState;
use crate::shared::presentation::rate_limit::ApiQuota;
use axum::Router;
use better_auth::seaorm::DatabaseConnection;
pub(crate) use presentation::ApiDocument;

pub(crate) fn router(database: DatabaseConnection) -> Router<AuthState> {
    presentation::router(ApiQuota::new(database, presentation::REQUESTS_PER_MINUTE))
}
