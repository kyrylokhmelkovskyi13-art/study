# Security requirements

VOID STUDY handles personal educational records. Treat grades, course names, assignment details, and Google account identifiers as private data.

Before enabling sync:
- Confirm the school account is permitted to authorize the app and the required Google Classroom API scopes.
- Use OAuth authorization code flow on the server with state and PKCE where supported.
- Keep the Google client secret and refresh tokens on the server only.
- Request the minimum read-only Classroom scopes; never request permission to submit work or change grades.
- Encrypt refresh tokens at rest and provide a revoke/disconnect action.
- Enroll one device using a short-lived, single-use code. Store only a hash of the device credential server-side; support revocation and rotation.
- Do not trust a Chrome extension ID as proof of identity; it is public and can be copied.
- Require HTTPS, rate limits, input validation, and authorization on every private API route.
- Keep the repository free of personal grades, screenshots, tokens, and school identifiers.
- Make the website shell public if needed, but never embed private grade data in static assets or unauthenticated page responses.

The device credential should be stored using Chrome extension storage and be revocable. It is not a substitute for Google OAuth consent or school administrator approval.
