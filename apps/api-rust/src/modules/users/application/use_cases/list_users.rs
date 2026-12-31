use super::super::ports::{UsersFilter, UsersReader};
use crate::shared::domain::{EmailNotVerified, SessionUser, UserProfile};

#[derive(Default)]
pub(crate) struct ListUsersInput {
    pub limit: Option<u16>,
    pub search: Option<String>,
    pub cursor: Option<String>,
}

#[derive(Debug)]
pub(crate) enum ListUsersError<E> {
    Unverified(EmailNotVerified),
    InvalidQuery,
    ReadFailed(E),
}

pub(crate) struct Page {
    pub items: Vec<UserProfile>,
    pub next_cursor: Option<String>,
}

const DEFAULT_LIMIT: u16 = 20;
const MAX_LIMIT: u16 = 100;
const MAX_SEARCH_UTF16_UNITS: usize = 100;
const MAX_CURSOR_BYTES: usize = 256;

pub(crate) async fn list_users<R: UsersReader>(
    reader: &R,
    actor: SessionUser,
    input: ListUsersInput,
) -> Result<Page, ListUsersError<R::Error>> {
    actor
        .require_verified_email()
        .map_err(ListUsersError::Unverified)?;
    let limit = input.limit.unwrap_or(DEFAULT_LIMIT);
    let search = input.search.unwrap_or_default().trim().to_owned();
    if !(1..=MAX_LIMIT).contains(&limit)
        || search.encode_utf16().count() > MAX_SEARCH_UTF16_UNITS
        || input
            .cursor
            .as_ref()
            .is_some_and(|cursor| cursor.is_empty() || cursor.len() > MAX_CURSOR_BYTES)
    {
        return Err(ListUsersError::InvalidQuery);
    }

    let window = reader
        .read(UsersFilter {
            limit,
            cursor: input.cursor,
            search,
        })
        .await
        .map_err(ListUsersError::ReadFailed)?;
    let next_cursor = if window.has_more {
        window.items.last().map(|user| user.id.clone())
    } else {
        None
    };
    Ok(Page {
        items: window.items,
        next_cursor,
    })
}

#[cfg(test)]
mod tests {
    use super::super::super::ports::UsersWindow;
    use super::*;

    struct UnreachableReader;
    impl UsersReader for UnreachableReader {
        type Error = std::convert::Infallible;
        async fn read(&self, _: UsersFilter) -> Result<UsersWindow, Self::Error> {
            panic!("must not read any users before access and input checks")
        }
    }

    fn session(email_verified: bool) -> SessionUser {
        SessionUser {
            id: "reader".into(),
            name: Some("Alice".into()),
            email: Some("alice@example.test".into()),
            email_verified,
        }
    }

    #[tokio::test]
    async fn denies_unverified_actors_before_accessing_the_reader() {
        let result = list_users(
            &UnreachableReader,
            session(false),
            ListUsersInput::default(),
        )
        .await;
        assert!(matches!(result, Err(ListUsersError::Unverified(_))));
    }

    #[tokio::test]
    async fn validates_trimmed_search_in_utf16_units_before_lookup() {
        let input = ListUsersInput {
            search: Some("𐐀".repeat(51)),
            ..Default::default()
        };
        let result = list_users(&UnreachableReader, session(true), input).await;
        assert!(matches!(result, Err(ListUsersError::InvalidQuery)));
    }
}
