mod application;
mod infrastructure;
mod presentation;

use crate::infrastructure::auth::AuthState;
use crate::shared::presentation::rate_limit::ApiQuota;
use axum::Router;
use better_auth::seaorm::DatabaseConnection;
pub(crate) use presentation::ApiDocument;

pub(crate) fn router(database: DatabaseConnection) -> Router<AuthState> {
    let reader = infrastructure::SeaOrmUsersReader(database.clone());
    let quota = ApiQuota::new(database, presentation::REQUESTS_PER_MINUTE);
    presentation::router(reader, quota)
}
