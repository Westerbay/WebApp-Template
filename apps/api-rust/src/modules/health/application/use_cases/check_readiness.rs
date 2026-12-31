use super::super::ports::{ReadinessError, ReadinessProbe};
use std::time::Duration;

const READINESS_TIMEOUT: Duration = Duration::from_secs(2);

pub(crate) async fn check_readiness<P: ReadinessProbe>(
    probe: &P,
) -> Result<(), ReadinessError<P::Error>> {
    probe.check(READINESS_TIMEOUT).await
}
