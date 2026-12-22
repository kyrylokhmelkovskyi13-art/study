# VOID STUDY

A personal study dashboard with a Chrome extension and a hosted website.

## Current Gmail capture mode
- Open Gmail in Chrome. The extension quickly scans up to 100 Classroom rows currently rendered in the inbox/list without opening each email, saving sender, subject, date and visible preview locally.
- When you open a Classroom message/thread, it also reads the rendered body and attempts to extract grades and comments.
- Returning to Gmail later triggers another scan; previously captured rows are deduplicated and refreshed locally.
- Open the deployed dashboard in the same Chrome profile. The dashboard requests the extension's local archive and imports messages and detected grades into that browser's local storage. You can also press **Sync from Gmail**. No mail data is uploaded to Render.
- No Google Cloud project, Gmail API, OAuth client, Gmail password, server, or background polling is used by this capture mode.

## Important limitations
- The inbox pass sees only the rows Gmail has currently rendered (up to 100 per scan), and only their visible previews. It cannot retrieve full hidden email bodies, every grade, or private comments from unopened messages. To extract those details, open the relevant message/thread. This is not a complete mailbox sync.
- The Gmail interface can change, which may require updating the message selectors/parser.
- Grade and comment formats vary by notification type. Review exported data before relying on it; parser extraction is best-effort.
- The extension works while Gmail is open. Saved data remains in Chrome extension storage after closing the tab/browser, but clearing extension data or removing the browser profile can erase it. Export backups regularly.
- The extension requests access to `https://mail.google.com/*` so its content script can inspect the rendered Gmail page. It does not send message content anywhere.
- Only use this with an account and school data you are permitted to access. Do not export or share classmates' private information.

## Install
1. Open `chrome://extensions`.
2. Enable Developer mode.
3. Choose **Load unpacked** and select the repository's `extension` folder.
4. Open Gmail inbox. VOID STUDY scans visible Classroom rows automatically; open individual messages only when you need full-body grade/comment extraction. Open the extension popup to see counts and export data.

## Website data
The website gradebook continues to store manually entered/imported grades in this browser's local storage. The Gmail reader currently keeps its own local message archive and export file; it does not upload grades to Render or automatically modify the website gradebook.


## Deploy the website on Render
1. In Render, choose **New → Blueprint** and connect this repository.
2. Render reads the root `render.yaml` and creates the static site `void-study-kyrylo`.
3. The expected site URL is `https://void-study-kyrylo.onrender.com`. If Render assigns a different URL, update the exact website origin in `extension/manifest.json` before reloading the extension.
4. After deployment, open the site in the same Chrome profile where VOID STUDY is installed. The dashboard will request a local sync automatically; you can also press **Sync from Gmail**.

The extension bridge is restricted to the configured site origin. Synced school data stays in Chrome local storage and is not sent to Render.


## Website features
- Ukrainian-language dashboard with subject summaries, gradebook, activity heatmap, and monthly calendar.
- Local task planner with due dates, optional times/subjects, completion status, and deletion. Tasks are stored in this browser and marked on the calendar.
- Full website backup includes grades, planner tasks, and the website's locally imported Classroom archive. The importer also accepts the older grades-only JSON format.
- The Chrome extension popup is available in Ukrainian in version 0.5.0.

## Privacy and sync boundaries
- Website grades, planner tasks, and imported Classroom archive stay in the website origin's browser local storage.
- Gmail message capture remains local to Chrome extension storage. The website bridge copies the archive into website local storage only when the user opens the dashboard in the same Chrome profile.
- The extension reads only Gmail rows and message bodies that Gmail has rendered. It cannot guarantee complete mailbox access or retrieve every unopened email.
