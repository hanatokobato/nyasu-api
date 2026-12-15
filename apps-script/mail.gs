// Mochi mail: sends Mochi's emails from the owner's Gmail.
// Setup steps and what the API sends: README.md next to this file.

// Web app entry. The API posts { secret, type: 'confirm-email', to, link }.
// Only Mochi's own confirmation email can go out, and only with a link to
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
    return json_({ success: false, error: 'Not a Mochi confirmation link.' });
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
    name: 'Mochi',
    subject: 'Xác nhận email cho Mochi',
    body:
      'Chào bạn! Bấm vào liên kết dưới đây để xác nhận email của bạn trên Mochi:\n' +
      req.link +
      '\n\nNếu bạn không đăng ký Mochi, hãy bỏ qua email này.',
  });
  return json_({ success: true });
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
