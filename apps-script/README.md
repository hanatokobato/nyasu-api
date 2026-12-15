# Mochi mail (Google Apps Script)

`mail.gs` sends Mochi's emails from your Gmail account, for free. Render's
free plan blocks SMTP, so the API asks this script to send instead.

What it does today:

- **Confirmation emails.** The script is deployed as a web app. Right after
  signup, and when a learner presses "Gửi email xác nhận" on the Tài khoản
  page, the API posts to the web app, and the script sends the confirmation
  email.

Review reminders (an hourly trigger) come in a later change.

## Script properties

Set these under Project Settings → Script properties:

| name          | value                                                    |
| ------------- | -------------------------------------------------------- |
| `API_URL`     | the API's address, used by the reminders (later change)  |
| `APP_URL`     | the front end's address, the same as `APP_URL` on Render |
| `MAIL_SECRET` | a random string, the same as `MAIL_SECRET` on Render     |

A trailing `/` in either address is fine.

## What the API posts

`POST <web app URL>` with this JSON body:

```json
{
  "secret": "<MAIL_SECRET>",
  "type": "confirm-email",
  "to": "learner@example.com",
  "link": "<APP_URL>/auth/confirm-email?user=<user id>&token=<token>"
}
```

The script answers `{ "success": true }`, or `{ "success": false, "error": "..." }`.

It refuses anything else: a wrong or missing secret, another `type`, or a
link that isn't a Mochi confirmation link under `APP_URL`. So even if the
secret leaks, the web app can only send Mochi's own confirmation email.

## Limits

- Gmail lets a script send **100 emails a day**, shared by every kind of
  Mochi email.
- The API sends at most **20 confirmation emails a day** for the whole app
  (`CONFIRMATION_EMAIL_DAILY_LIMIT` on Render), so most of the quota stays
  free for reminders.
- To pause confirmation emails, set `CONFIRMATION_EMAIL_DAILY_LIMIT` to `0`
  on Render. Signup still works, and "Gửi email xác nhận" tells learners to
  try again tomorrow.
- Leaving `MAIL_SCRIPT_URL` unset is for local development. The API then
  only writes the links to its log, but still tells learners the email was
  sent.

## One-time setup

1. Make a random secret, for example with `openssl rand -hex 32`.
2. At [script.google.com](https://script.google.com), create a new project
   named "Mochi mail" and paste the contents of `mail.gs`.
3. In Project Settings → Script properties, add `API_URL`, `APP_URL` and
   `MAIL_SECRET`.
4. Deploy → New deployment → type Web app. Execute as: Me. Who has access:
   Anyone. Google asks for permission to send email as you. If it warns
   that the app isn't verified, that's expected for your own script: choose
   Advanced → Go to the project. Copy the web app URL.
5. On Render, under nyasu-api → Environment, add `MAIL_SECRET`,
   `MAIL_SCRIPT_URL` (the web app URL) and `APP_URL`, then save.
6. In Mochi, open Tài khoản → Gửi email xác nhận, and click the link in the
   email.

## After editing the script

Deploy → Manage deployments → edit the web app deployment → Version: New
version → Deploy. Until you do, the web app keeps running the old code.

## When an email doesn't arrive

Look in the API's log on Render (nyasu-api → Logs):

- `Confirmation email to user <id> failed: …`: the email didn't go out. The
  end of the line says why:
  - `Wrong secret.`: `MAIL_SECRET` differs between Render and the script
    properties.
  - `Not a Mochi confirmation link.`: `APP_URL` differs between Render and
    the script properties.
  - `The daily email quota is used up.`: Gmail's 100 emails for today are
    used up.
  - `no success`: the answer wasn't the script's JSON. Either the script
    crashed (its Executions page at script.google.com shows the error), or
    the deployment isn't open to Anyone.
  - `fetch failed` or `The operation was aborted due to timeout`: the web app
    couldn't be reached. Check `MAIL_SCRIPT_URL`.
- `Confirmation email not sent to user <id>: daily limit reached`: the day's
  confirmation emails (`CONFIRMATION_EMAIL_DAILY_LIMIT`) are used up.
- `Mail script not set up; confirmation link: …`: `MAIL_SCRIPT_URL` isn't
  set, so nothing was sent.

Either way, the learner can ask for a new email on the Tài khoản page.
