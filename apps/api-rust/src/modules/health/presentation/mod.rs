use super::application::{ports::ReadinessProbe, use_cases::check_readiness};
use axum::{Extension, Json, Router, http::StatusCode, routing::get};

pub(super) fn router<S, P>(probe: P) -> Router<S>
where
    S: Clone + Send + Sync + 'static,
    P: ReadinessProbe + Clone + Send + Sync + 'static,
{
    Router::new()
        .route("/health/live", get(live))
        .route("/health/ready", get(ready::<P>).layer(Extension(probe)))
}

async fn live() -> Json<serde_json::Value> {
    Json(serde_json::json!({"status":"ok"}))
}

async fn ready<P: ReadinessProbe + Send + Sync>(Extension(probe): Extension<P>) -> StatusCode {
    match check_readiness(&probe).await {
        Ok(()) => StatusCode::OK,
        Err(_) => StatusCode::SERVICE_UNAVAILABLE,
    }
}
