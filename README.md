# VOID STUDY

A personal study dashboard with a Chrome extension and a hosted website.

## Project layout
- `extension/` — Chrome Manifest V3 extension (local unpacked install).
- `website/` — static dashboard frontend for Render.
- `server/` — Node.js API service for future authorized sync.
- `docs/` — setup and security notes.

## Current status
- The website gradebook works locally and supports JSON backup import/export.
- The Chrome extension now contains a manual, read-only Google Classroom export flow.
- Classroom sync will not work until a Google OAuth client ID is configured in `extension/manifest.json` and the school account grants the requested scopes.
- The extension downloads a JSON backup; import it into the website gradebook. It does not silently upload grades to Render.
- School-managed Google accounts may require administrator approval. Do not bypass school restrictions.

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

### Configure Google Classroom access
Follow [the Classroom setup guide](docs/CLASSROOM_SETUP.md). Until a valid OAuth client ID is configured, the extension cannot connect.

For the extension, open `chrome://extensions`, enable Developer mode, choose **Load unpacked**, and select the `extension` folder. If Chrome is managed and blocks local extensions, ask the administrator; do not bypass school controls.

## Render
The `server/` folder is prepared for a future Render Web Service. The `website/` folder can be deployed as a Render Static Site with publish directory `website`.

## Next steps
1. Configure and test the read-only Classroom export using the setup guide.
2. Confirm the school account permits the Classroom API scopes.
3. Improve grade matching and duplicate handling after testing with real course data.
4. Keep private grades local unless a secure private-sync design is explicitly needed.
