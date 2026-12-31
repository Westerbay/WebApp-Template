use crate::{infrastructure::database::schema::AppSchema, shared::domain::SessionUser};
use better_auth::{integrations::axum::CurrentSession, prelude::AuthUser};

// The upstream extractor owns authentication and its existing 401 response.
pub(crate) type AuthenticatedSession = CurrentSession<AppSchema>;

impl From<AuthenticatedSession> for SessionUser {
    fn from(session: AuthenticatedSession) -> Self {
        Self {
            id: session.user.id().into_owned(),
            name: session.user.name().map(str::to_owned),
            email: session.user.email().map(str::to_owned),
            email_verified: session.user.email_verified(),
        }
    }
}
