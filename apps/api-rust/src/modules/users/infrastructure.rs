use super::application::ports::{UsersFilter, UsersReader, UsersWindow};
use crate::shared::domain::UserProfile;
use better_auth::seaorm::{
    DatabaseConnection,
    sea_orm::{ConnectionTrait, DbErr, QueryResult, Statement},
};

#[derive(Clone)]
pub(super) struct SeaOrmUsersReader(pub DatabaseConnection);

fn user_profile(row: QueryResult) -> Result<UserProfile, DbErr> {
    Ok(UserProfile {
        id: row.try_get("", "id")?,
        name: row.try_get("", "name")?,
        email: row.try_get("", "email")?,
        email_verified: row.try_get("", "email_verified")?,
    })
}

impl UsersReader for SeaOrmUsersReader {
    type Error = DbErr;

    async fn read(&self, filter: UsersFilter) -> Result<UsersWindow, DbErr> {
        let UsersFilter {
            limit,
            cursor,
            search,
        } = filter;
        let pattern = format!(
            "%{}%",
            search
                .to_lowercase()
                .replace('\\', "\\\\")
                .replace('%', "\\%")
                .replace('_', "\\_")
        );
        let statement = Statement::from_sql_and_values(
            self.0.get_database_backend(),
            r"SELECT id,name,email,email_verified FROM users
          WHERE id > $1 AND (LOWER(name) LIKE $2 ESCAPE '\' OR LOWER(email) LIKE $2 ESCAPE '\')
          ORDER BY id ASC LIMIT $3",
            [
                cursor.unwrap_or_default().into(),
                pattern.into(),
                (i64::from(limit) + 1).into(),
            ],
        );
        let rows = self.0.query_all_raw(statement).await?;
        let has_more = rows.len() > usize::from(limit);
        let items = rows
            .into_iter()
            .take(usize::from(limit))
            .map(user_profile)
            .collect::<Result<_, _>>()?;
        Ok(UsersWindow { items, has_more })
    }
}
