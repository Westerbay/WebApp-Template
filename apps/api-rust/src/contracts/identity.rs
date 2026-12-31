use serde::Serialize;

#[derive(Serialize, utoipa::ToSchema)]
#[serde(rename_all = "camelCase")]
pub(crate) struct CurrentUser {
    pub(crate) id: String,
    pub(crate) name: String,
    #[schema(format = Email)]
    pub(crate) email: String,
    pub(crate) email_verified: bool,
}

impl From<crate::shared::domain::UserProfile> for CurrentUser {
    fn from(user: crate::shared::domain::UserProfile) -> Self {
        Self {
            id: user.id,
            name: user.name,
            email: user.email,
            email_verified: user.email_verified,
        }
    }
}
