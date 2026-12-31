use crate::shared::domain::{EmailNotVerified, SessionUser, UserProfile};

#[derive(Debug, PartialEq)]
pub(crate) enum IdentityError {
    Unverified(EmailNotVerified),
    IncompleteProfile,
}

pub(crate) fn get_current_user(user: SessionUser) -> Result<UserProfile, IdentityError> {
    user.require_verified_email()
        .map_err(IdentityError::Unverified)?;
    Ok(UserProfile {
        id: user.id,
        name: user.name.ok_or(IdentityError::IncompleteProfile)?,
        email: user.email.ok_or(IdentityError::IncompleteProfile)?,
        email_verified: user.email_verified,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn verification_precedes_private_profile_checks() {
        let incomplete = |email_verified| SessionUser {
            id: "1".into(),
            name: None,
            email: None,
            email_verified,
        };
        assert_eq!(
            get_current_user(incomplete(false)),
            Err(IdentityError::Unverified(EmailNotVerified))
        );
        assert_eq!(
            get_current_user(incomplete(true)),
            Err(IdentityError::IncompleteProfile)
        );
    }
}
