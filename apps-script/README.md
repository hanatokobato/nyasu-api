# Mochi mail (Google Apps Script)

`mail.gs` sends Mochi's emails from your Gmail account, for free. Render's
free plan blocks SMTP, so the API asks this script to send instead.

What it does:

- **Confirmation emails.** The script is deployed as a web app. Right after
  signup, and when a learner presses "Gửi email xác nhận" on the Tài khoản
  page, the API posts to the web app, and the script sends the confirmation
  email.
- **Review reminders.** An hourly trigger runs `sendReminders`. It asks the
  API which learners have words due, emails each of them, then tells the API
  who got an email. Only learners who confirmed their address and turned on
  "Nhắc ôn tập qua email" on the Tài khoản page get one.
  - **One email per pile:** after a reminder, the next one comes only after
    the learner saves a review.
  - **Quiet hours:** nothing goes out between 22:00 and 07:00 Vietnam time.
    Words that come due at night get an email on the first run after 07:00.
  - **The email** has the subject `<n> từ cần ôn tập`, a link to
    `<APP_URL>/review`, and a turn-off link to `<APP_URL>/reminders/off`.

## Script properties

Set these under Project Settings → Script properties:

| name          | value                                                    |
| ------------- | -------------------------------------------------------- |
| `API_URL`     | the API's address, which the reminders call              |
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
secret leaks, the web app can only send Mochi's own confirmation email. The
secret also opens the API's reminder calls, though (next section).

## What the hourly run calls

Both calls send the header `X-Mail-Secret: <MAIL_SECRET>`. The API answers
401 when it is wrong or missing, and 503 when `MAIL_SECRET` isn't set on
Render.

Anyone with the secret can make these calls too: `/due` shows learners' email
addresses and turn-off tokens, and `/sent` can hold their reminders back. If
the secret leaks, make a new one and change `MAIL_SECRET` on Render and in the
script properties at the same time.

`GET <API_URL>/api/v1/reminders/due` lists who should get a reminder now. It
changes nothing:

```json
{
  "success": true,
  "data": {
    "as_of": "2026-12-15T03:00:00.000Z",
    "reminders": [
      {
        "user_id": "<user id>",
        "email": "learner@example.com",
        "due_count": 12,
        "unsubscribe_token": "<token>"
      }
    ]
  }
}
```

`POST <API_URL>/api/v1/reminders/sent` with the JSON body
`{ "user_ids": ["<user id>", ...], "as_of": "<as_of from /due>" }` marks
those learners as reminded and answers `{ "success": true }`. A learner who
isn't marked stays on the list for the next run.

Render's free plan sleeps when idle, and while it wakes up the API can fail
or answer with a web page. So the script tries `/due` up to 3 times and
`/sent` up to 2 times, 30 seconds apart. If that fails, it waits for the
next hour.

A learner whose email isn't recorded with `/sent` gets the same email on the
next run. So the script calls `/sent` even when a run fails partway, and it
stops sending 4 minutes into a run, because Google ends a run at 6 minutes.
The learners it didn't reach get their email on the next run.

## Limits

- Gmail lets a script send **100 emails a day**, shared by every kind of
  Mochi email. Reminders that don't fit go out on a later run.
- The API sends at most **20 confirmation emails a day** for the whole app
  (`CONFIRMATION_EMAIL_DAILY_LIMIT` on Render), so most of the quota stays
  free for reminders.
- To pause confirmation emails, set `CONFIRMATION_EMAIL_DAILY_LIMIT` to `0`
  on Render. Signup still works, and "Gửi email xác nhận" tells learners to
  try again tomorrow.
- Leaving `MAIL_SCRIPT_URL` unset is for local development. The API then
  only writes the links to its log, but still tells learners the email was
  sent.
- To stop all reminders, delete the trigger (Triggers → the trigger's ⋮
  menu → Delete trigger). Learners' settings stay as they are, so adding the
  trigger back starts the reminders again.
- Each hourly run wakes the API on Render. The 15 runs a day keep it awake
  for about 120 of Render's 750 free hours a month.

## One-time setup

1. Make a random secret, for example with `openssl rand -hex 32`.
2. At [script.google.com](https://script.google.com), create a new project
   named "Mochi mail" and paste the contents of `mail.gs`.
3. In Project Settings → Script properties, add `API_URL`, `APP_URL` and
   `MAIL_SECRET`.
4. In the editor, choose `sendReminders` in the function list and click
   Run. Google asks for permission to send email as you and to connect to an
   external service. If it warns that the app isn't verified, that's
   expected for your own script: choose Advanced → Go to the project. The run
   itself may send nothing; that's fine.
5. Deploy → New deployment → type Web app. Execute as: Me. Who has access:
   Anyone. Copy the web app URL.
6. On Render, under nyasu-api → Environment, add `MAIL_SECRET`,
   `MAIL_SCRIPT_URL` (the web app URL) and `APP_URL`, then save.
7. Once the front end with the Tài khoản page is live, open Triggers (the
   clock icon) → Add Trigger. Function: `sendReminders`. Event source:
   Time-driven. Type: Hour timer, every hour. Save.
8. In Mochi, open Tài khoản → Gửi email xác nhận, and click the link in the
   email. Then turn on "Nhắc ôn tập qua email". The next time words are due,
   a reminder comes within the hour (outside the quiet hours).

## After editing the script

Deploy → Manage deployments → edit the web app deployment → Version: New
version → Deploy. Until you do, the web app keeps running the old code.

If you set up the script before reminders existed, paste the new `mail.gs`,
run `sendReminders` once to allow the new permission (step 4), deploy a new
version, then add the trigger (step 7).

## When an email doesn't arrive

For confirmation emails, look in the API's log on Render (nyasu-api → Logs):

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

For reminders, open the script's Executions page at script.google.com. The
trigger's runs show as Time Driven; open one to see its log. A failed try or
two before a successful one is normal: Render takes a while to wake up.

- `Set the script properties API_URL, APP_URL and MAIL_SECRET.`: one of them
  is empty.
- `/api/v1/reminders/due answered 401`: `MAIL_SECRET` differs between Render
  and the script properties.
- `/api/v1/reminders/due answered 503` on every try: `MAIL_SECRET` isn't set
  on Render.
- `/api/v1/reminders/due answered 404`: `API_URL` is wrong, or the API on
  Render doesn't have reminders yet.
- `/api/v1/reminders/due failed: …` on every try: the API couldn't be
  reached. Check `API_URL`.
- `Reminder for user <id> failed: …`: Gmail refused that one email. The
  others still went out, and this learner gets another try on the next run.
- `Stopped after 4 minutes; the rest wait for the next run.`: the run was
  slow, usually because Render took long to wake up, so only some learners
  got an email. The others get theirs on the next run.
- `/api/v1/reminders/sent …` on both tries: the emails went out, but the API
  didn't record them, so those learners may get the same reminder again.

A run with no log lines and no email is normal when nobody is due: during
the quiet hours, or when every learner with reminders on has had one since
their last review.
