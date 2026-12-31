//! API composition, feature modules and concrete infrastructure have separate owners.
mod bootstrap;
pub mod cli;
pub mod config;
mod contracts;
#[cfg(feature = "fixtures")]
pub mod fixtures;
mod modules;
pub mod openapi;
mod shared;

pub use bootstrap::app::Application;
pub use infrastructure::auth::AuthServices;
pub use shared::infrastructure;
