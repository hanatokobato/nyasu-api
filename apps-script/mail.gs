// Nyasu mail: sends Nyasu's emails from the owner's Gmail.
// Setup steps and what the API sends: README.md next to this file.

// Web app entry. The API posts { secret, type: 'confirm-email', to, link }.
// Only Nyasu's own confirmation email can go out, and only with a link to
// APP_URL, so even a leaked secret can't send other mail.
function doPost(e) {
  let req;
  try {
    req = JSON.parse(e.postData.contents);
  } catch (err) {
    return json_({ success: false, error: 'The body is not JSON.' });
  }
  if (!req || typeof req !== 'object') {
    return json_({ success: false, error: 'The body is not a JSON object.' });
  }

  const props = props_();
  if (!props.MAIL_SECRET || req.secret !== props.MAIL_SECRET) {
    return json_({ success: false, error: 'Wrong secret.' });
  }
  if (req.type !== 'confirm-email') {
    return json_({ success: false, error: 'Unknown email type.' });
  }

  const linkPattern = new RegExp(
    '^' +
      escapeRegExp_(props.APP_URL) +
      '/auth/confirm-email\\?user=[0-9a-f]{24}&token=[A-Za-z0-9_-]+$'
  );
  if (typeof req.link !== 'string' || !linkPattern.test(req.link)) {
    return json_({ success: false, error: 'Not a Nyasu confirmation link.' });
  }
  if (
    typeof req.to !== 'string' ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(req.to)
  ) {
    return json_({ success: false, error: 'Not an email address.' });
  }
  if (MailApp.getRemainingDailyQuota() < 1) {
    return json_({
      success: false,
      error: 'The daily email quota is used up.',
    });
  }

  MailApp.sendEmail({
    to: req.to,
    name: 'Nyasu',
    subject: 'Xác nhận email cho Nyasu',
    body:
      'Chào bạn! Bấm vào liên kết dưới đây để xác nhận email của bạn trên Nyasu:\n' +
      req.link +
      '\n\nNếu bạn không đăng ký Nyasu, hãy bỏ qua email này.',
  });
  return json_({ success: true });
}

// Hourly trigger. Emails the learners whose words are due, then tells the API
// which of them got one; the others stay on the list for the next run.
function sendReminders() {
  // Google ends a run at 6 minutes; sending stops at 4 to leave time for /sent.
  const sendUntil = Date.now() + 4 * 60 * 1000;
  const hour = Number(
    Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'H')
  );
  if (hour >= 22 || hour < 7) return;

  const props = props_();
  if (!props.API_URL || !props.APP_URL || !props.MAIL_SECRET) {
    console.warn('Set the script properties API_URL, APP_URL and MAIL_SECRET.');
    return;
  }
  const due = callApi_(props, '/api/v1/reminders/due', undefined, 3);
  if (!due) return;

  const sentIds = [];
  // /sent runs even if this throws: a learner it doesn't record would get the
  // same email next hour.
  try {
    for (const reminder of due.data.reminders) {
      if (Date.now() >= sendUntil) {
        console.warn(
          'Stopped after 4 minutes; the rest wait for the next run.'
        );
        break;
      }
      if (MailApp.getRemainingDailyQuota() < 1) break;
      try {
        MailApp.sendEmail(reminderEmail_(props.APP_URL, reminder));
        sentIds.push(reminder.user_id);
      } catch (err) {
        console.warn(
          'Reminder for user ' + reminder.user_id + ' failed: ' + err
        );
      }
    }
  } finally {
    if (sentIds.length > 0) {
      callApi_(
        props,
        '/api/v1/reminders/sent',
        { user_ids: sentIds, as_of: due.data.as_of },
        2
      );
    }
  }
}

function reminderEmail_(appUrl, reminder) {
  const n = reminder.due_count;
  const offLink =
    appUrl +
    '/reminders/off?user=' +
    encodeURIComponent(reminder.user_id) +
    '&token=' +
    encodeURIComponent(reminder.unsubscribe_token);
  return {
    to: reminder.email,
    name: 'Nyasu',
    subject: n + ' từ cần ôn tập',
    body:
      'Đã đến thời điểm vàng! Bạn có ' +
      n +
      ' từ cần ôn tập.\nÔn tập ngay: ' +
      appUrl +
      '/review\n\nTắt nhắc nhở: ' +
      offLink,
  };
}

// Tries up to `attempts` times, 30 s apart, and returns the JSON answer or
// null. Render's free plan sleeps when idle and answers with a page while it
// wakes up, so only a 200 with JSON success: true counts.
function callApi_(props, path, payload, attempts) {
  const params = {
    method: payload === undefined ? 'get' : 'post',
    headers: { 'X-Mail-Secret': props.MAIL_SECRET },
    muteHttpExceptions: true,
  };
  if (payload !== undefined) {
    params.contentType = 'application/json';
    params.payload = JSON.stringify(payload);
  }
  for (let attempt = 1; attempt <= attempts; attempt++) {
    if (attempt > 1) Utilities.sleep(30000);
    try {
      const res = UrlFetchApp.fetch(props.API_URL + path, params);
      const body = parseJson_(res.getContentText());
      if (res.getResponseCode() === 200 && body && body.success === true) {
        return body;
      }
      console.warn(path + ' answered ' + res.getResponseCode());
    } catch (err) {
      console.warn(path + ' failed: ' + err);
    }
  }
  return null;
}

function parseJson_(text) {
  try {
    return JSON.parse(text);
  } catch (err) {
    return null;
  }
}

function props_() {
  const store = PropertiesService.getScriptProperties();
  const read = (key) => String(store.getProperty(key) || '').trim();
  return {
    API_URL: read('API_URL').replace(/\/+$/, ''),
    APP_URL: read('APP_URL').replace(/\/+$/, ''),
    MAIL_SECRET: read('MAIL_SECRET'),
  };
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function escapeRegExp_(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
