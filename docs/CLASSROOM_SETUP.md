# Google Classroom setup (read-only)

The extension requests only these Google Classroom scopes:

- `classroom.courses.readonly` — list courses available to the signed-in student.
- `classroom.coursework.me.readonly` — read the student's coursework and own submissions/grades.

It does not request permission to create or edit courses, assignments, submissions, or grades.

## Before starting

1. Check that the school account is allowed to use the Classroom API and third-party OAuth apps. A school administrator may need to approve access.
2. Use a Chrome profile where the school Google account is the account signed in to Chrome. Chrome's extension identity API uses the Google account selected by the browser profile; signing in only to the Classroom website may not be enough.
3. If the school blocks this app or extension, stop and ask the school administrator. Do not work around managed-browser restrictions.

## Google Cloud configuration

1. In Google Cloud Console, create or select a project.
2. Enable **Google Classroom API** for the project.
3. Configure the OAuth consent screen with an accurate app name and contact details. Keep the app in testing while developing.
4. Create an OAuth client for a **Chrome Extension** and enter the extension ID shown at `chrome://extensions` after loading the unpacked extension.
5. Copy the client ID (it ends in `.apps.googleusercontent.com`) into the `oauth2.client_id` field in `extension/manifest.json`, replacing `REPLACE_WITH_GOOGLE_OAUTH_CLIENT_ID`.
6. Reload the extension at `chrome://extensions`.

The OAuth client ID is public configuration, not a password. Never put a client secret, password, or copied access token in the extension or GitHub.

## Use

1. Open the VOID STUDY extension.
2. Read the permission explanation and press **Connect & read grades** only if you want to authorize it.
3. Choose the school Google account and review the Google consent screen.
4. If access succeeds, press **Download grades backup**.
5. Open the VOID STUDY website and use **Import backup** to load the JSON file.

The extension makes requests only after the button is pressed. It does not poll in the background or upload grades to Render. The downloaded file contains personal education data: keep it private and do not commit it to GitHub.

## Limitations

- Only courses and grades that Google Classroom makes available to the authorized student account are returned.
- The extension includes graded items with a numeric assigned score and a positive maximum score. Ungraded work and items without a maximum score are skipped.
- The website's current import replaces its local grade list after confirmation. Export a website backup first if you need to keep existing entries.
- OAuth testing mode, school policies, Google API access, and account restrictions can prevent authorization. A visible grade in Classroom does not guarantee API access.
- This is a personal local-export workflow, not a deployed automatic background sync.
