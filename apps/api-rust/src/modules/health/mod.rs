mod application;
mod infrastructure;
mod presentation;

use axum::Router;
use better_auth::seaorm::DatabaseConnection;

pub(crate) fn router<S: Clone + Send + Sync + 'static>(database: DatabaseConnection) -> Router<S> {
    presentation::router(infrastructure::DatabaseProbe(database))
}
