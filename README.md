# VOID STUDY

A personal study dashboard with a Chrome extension and a hosted website.

## Current Gmail capture mode
- Open Gmail in Chrome and open a Google Classroom notification email.
- The extension reads only message content rendered in the open Gmail page and saves extracted information in `chrome.storage.local` on this device.
- Reopening Gmail and opening new Classroom messages adds them to the same local collection. Existing records are deduplicated.
- Use the extension popup to export a JSON backup. The existing website gradebook still has its own import flow; Gmail mail records are not yet automatically merged into the website gradebook.
- No Google Cloud project, Gmail API, OAuth client, Gmail password, server, or background polling is used by this capture mode.

## Important limitations
- Gmail does not expose the entire mailbox to a normal page content script. VOID STUDY can read full content only for Classroom messages that Gmail has rendered, typically after you open the message/thread. It does not silently crawl every old email or access unopened messages.
- The Gmail interface can change, which may require updating the message selectors/parser.
- Grade and comment formats vary by notification type. Review exported data before relying on it; parser extraction is best-effort.
- The extension works while Gmail is open. Saved data remains in Chrome extension storage after closing the tab/browser, but clearing extension data or removing the browser profile can erase it. Export backups regularly.
- The extension requests access to `https://mail.google.com/*` so its content script can inspect the rendered Gmail page. It does not send message content anywhere.
- Only use this with an account and school data you are permitted to access. Do not export or share classmates' private information.

## Install
1. Open `chrome://extensions`.
2. Enable Developer mode.
3. Choose **Load unpacked** and select the repository's `extension` folder.
4. Open Gmail, open a Classroom email, then open the VOID STUDY extension popup to see the saved count and export data.

## Website data
The website gradebook continues to store manually entered/imported grades in this browser's local storage. The Gmail reader currently keeps its own local message archive and export file; it does not upload grades to Render or automatically modify the website gradebook.
