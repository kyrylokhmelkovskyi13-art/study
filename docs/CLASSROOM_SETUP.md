# Gmail Classroom capture setup

This version uses a local Gmail page reader. It does **not** require Google Cloud, a Gmail API client, OAuth, or a Gmail password.

## Install or update
1. Open `chrome://extensions`.
2. Find VOID STUDY and press **Reload**. If it is not installed, enable Developer mode, choose **Load unpacked**, and select the repository's `extension` folder.
3. Open `https://mail.google.com` in the same Chrome profile.
4. Open a Google Classroom notification email. The extension reads the message body rendered in Gmail and saves a local record.
5. Open the VOID STUDY extension popup to see counts and export a JSON backup.

## How updates work
- Records are stored in Chrome extension local storage and survive closing Gmail, Chrome, or restarting the computer, as long as the Chrome profile and extension data remain.
- When you later open Gmail and open new Classroom messages, those messages are added to the same archive.
- Previously captured messages are deduplicated.
- The extension does not need to keep a Gmail tab open after a message has been captured.

## Important limitations
- The reader can inspect only message bodies Gmail has rendered in the open page. It cannot read every unopened email in the mailbox automatically. To capture older notifications, search for Classroom emails in Gmail and open the relevant messages/threads.
- Gmail's page structure can change, and grade/comment extraction is best-effort. Check the exported JSON.
- The current version stores a local archive in extension storage and exports it as JSON. It does **not yet automatically merge mail records into the website's gradebook**. The website's existing grade import is a separate workflow.
- The extension requests access to `https://mail.google.com/*` to inspect the visible Gmail page. It does not transmit message content to a server.
- Only use this with accounts and school data you are allowed to access. Avoid exporting private information about other students.

## Data safety
Clearing extension data, removing the extension, or deleting the Chrome profile may erase the local archive. Export backups regularly and keep them private.
