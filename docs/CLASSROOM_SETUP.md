# Gmail Classroom capture setup

This version uses a local Gmail page reader. It does **not** require Google Cloud, a Gmail API client, OAuth, or a Gmail password.

## Install or update
1. Open `chrome://extensions`.
2. Find VOID STUDY and press **Reload**. If it is not installed, enable Developer mode, choose **Load unpacked**, and select the repository's `extension` folder.
3. Open `https://mail.google.com` in the same Chrome profile. The extension scans up to 100 Classroom message rows currently rendered in the inbox without opening them, saving the visible sender, subject, date and preview.
4. Open a Classroom message/thread when you want the extension to inspect its full rendered body for possible grades and comments.
5. Open the VOID STUDY extension popup to see counts and export a JSON backup.

## How updates work
- Records are stored in Chrome extension local storage and survive closing Gmail, Chrome, or restarting the computer, as long as the Chrome profile and extension data remain.
- Whenever you open or return to Gmail, the extension runs a quick scan of currently rendered inbox rows. It does not keep polling in the background.
- Previously captured messages are deduplicated.
- The extension does not need to keep a Gmail tab open after a message has been captured.

## Important limitations
- The inbox scan is limited to up to 100 rows currently rendered by Gmail and captures only visible previews. It cannot read full bodies, hidden grades or comments from unopened messages. Open a message/thread for full-body parsing. This is not a 100% mailbox sync.
- Gmail's page structure can change, and grade/comment extraction is best-effort. Check the exported JSON.
- The current version stores a local archive in extension storage and exports it as JSON. It does **not yet automatically merge mail records into the website's gradebook**. The website's existing grade import is a separate workflow.
- The extension requests access to `https://mail.google.com/*` to inspect the visible Gmail page. It does not transmit message content to a server.
- Only use this with accounts and school data you are allowed to access. Avoid exporting private information about other students.

## Data safety
Clearing extension data, removing the extension, or deleting the Chrome profile may erase the local archive. Export backups regularly and keep them private.
