use crate::shared::domain::UserProfile;

#[derive(Debug, PartialEq)]
pub(crate) struct UsersFilter {
    pub limit: u16,
    pub cursor: Option<String>,
    pub search: String,
}

pub(crate) struct UsersWindow {
    pub items: Vec<UserProfile>,
    pub has_more: bool,
}

/// A page in ascending id order, strictly after the cursor, with literal substring search.
pub(crate) trait UsersReader {
    type Error;
    fn read(
        &self,
        filter: UsersFilter,
    ) -> impl Future<Output = Result<UsersWindow, Self::Error>> + Send;
}
