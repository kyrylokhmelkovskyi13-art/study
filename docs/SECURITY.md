# Security requirements

VOID STUDY may process personal educational records. Treat grades, course names, assignment details, comments, sender addresses, and email excerpts as private data.

## Gmail page reader
- The optional Gmail reader runs only on `https://mail.google.com/*`.
- It reads Classroom-sender messages that Gmail has rendered in the open page; it does not use Gmail API, OAuth, passwords, cookies, or a server.
- Message records are stored in Chrome extension local storage. No message content is transmitted by this feature.
- The extension host permission for Gmail is necessary to inspect the rendered page. Users should review this permission before installing.
- The parser is best-effort and must not be treated as an authoritative school record.
- Do not export or share private comments or other students' information.

## General
- Never commit real grades, screenshots, access tokens, or school identifiers.
- Clearing extension data or deleting the Chrome profile may erase locally stored records. Keep private JSON backups in a safe location.
- If future versions add remote sync, require explicit consent, HTTPS, authentication, data minimization, and a clear revoke/delete path.
