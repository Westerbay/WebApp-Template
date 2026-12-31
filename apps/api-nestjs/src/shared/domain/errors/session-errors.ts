export class SessionRequiredError extends Error {
  constructor() {
    super("A session is required")
  }
}

export class EmailNotVerifiedError extends Error {
  constructor() {
    super("The session email must be verified")
  }
}
