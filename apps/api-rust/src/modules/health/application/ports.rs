use std::time::Duration;

#[derive(Debug)]
pub(crate) enum ReadinessError<E> {
    TimedOut,
    Unavailable(E),
}

pub(crate) trait ReadinessProbe {
    type Error;
    fn check(
        &self,
        timeout: Duration,
    ) -> impl Future<Output = Result<(), ReadinessError<Self::Error>>> + Send;
}
