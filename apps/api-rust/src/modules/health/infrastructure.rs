use super::application::ports::{ReadinessError, ReadinessProbe};
use better_auth::seaorm::{
    DatabaseConnection,
    sea_orm::{ConnectionTrait, DbErr},
};
use std::time::Duration;

#[derive(Clone)]
pub(super) struct DatabaseProbe(pub DatabaseConnection);

impl ReadinessProbe for DatabaseProbe {
    type Error = DbErr;

    async fn check(&self, timeout: Duration) -> Result<(), ReadinessError<DbErr>> {
        tokio::time::timeout(timeout, self.0.execute_unprepared("SELECT 1"))
            .await
            .map_err(|_| ReadinessError::TimedOut)?
            .map_err(ReadinessError::Unavailable)?;
        Ok(())
    }
}
