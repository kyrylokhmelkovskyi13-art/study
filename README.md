# VOID STUDY

A personal study dashboard with a Chrome extension and a hosted website.

## Project layout
- `extension/` — Chrome Manifest V3 extension (local unpacked install).
- `website/` — static dashboard frontend for Render.
- `server/` — Node.js API service for future authorized sync.
- `docs/` — setup and security notes.

## Current status
This is the initial safe scaffold. The dashboard currently uses clearly marked demo data.
Google Classroom integration is **not connected yet**. It requires an approved Google Cloud OAuth client, supported Classroom API scopes, and (for a school-managed account) any administrator approval Google requires.

## Local data and Render
- The current gradebook saves grades in this browser's local storage. A Render restart or sleep does not erase that browser storage because the grades are not stored on Render.
- Clearing browser site data, using a different browser/profile/device, or losing the browser profile can remove local grades. Use **Export backup** regularly and keep the JSON file somewhere safe.
- A Render Static Site serves files and does not run a sleeping application process. A free Render Web Service is a different product and may spin down after inactivity; the current local gradebook does not depend on it.
- The gradebook stores each result as earned points / maximum points (for example, 12/12 or 8/10) and converts each item to a 12-point scale when calculating its simple average.
- Never commit Google client secrets, access tokens, refresh tokens, real grades, student names, or school account identifiers.
- The repository is currently public, so it must contain source code only.
- A Chrome extension ID is not authentication. Before syncing personal data, the server must require a short-lived enrollment code and a revocable device credential, and validate every request.
- The website must not contain real student data in public HTML or client-side demo files.
- Use HTTPS for all deployed services.

## Local preview
Open `website/index.html` in a browser.

For the extension, open `chrome://extensions`, enable Developer mode, choose **Load unpacked**, and select the `extension` folder. If Chrome is managed and blocks local extensions, ask the administrator; do not bypass school controls.

## Render
The `server/` folder is prepared for a future Render Web Service. The `website/` folder can be deployed as a Render Static Site with publish directory `website`.

## Next steps
1. Create a Google Cloud project and check Classroom API availability for the school account.
2. Configure OAuth consent and request only the minimum read-only scopes.
3. Implement secure OAuth on the server (never put a client secret in the extension).
4. Add encrypted token storage and a private database before syncing real data.
5. Connect the extension and website to the authenticated API.
