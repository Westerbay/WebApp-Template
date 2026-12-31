pub(crate) struct SessionUser {
    pub id: String,
    pub name: Option<String>,
    pub email: Option<String>,
    pub email_verified: bool,
}

#[derive(Debug, PartialEq)]
pub(crate) struct EmailNotVerified;

impl SessionUser {
    pub fn require_verified_email(&self) -> Result<(), EmailNotVerified> {
        if self.email_verified {
            Ok(())
        } else {
            Err(EmailNotVerified)
        }
    }
}

#[derive(Debug, PartialEq)]
pub(crate) struct UserProfile {
    pub id: String,
    pub name: String,
    pub email: String,
    pub email_verified: bool,
}
