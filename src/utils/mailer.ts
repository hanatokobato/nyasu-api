// Apps Script answers the POST with a 302 to googleusercontent.com; fetch
// follows it, so the final response is the script's JSON.
const sendConfirmationEmail = async (to: string, link: string) => {
  const url = process.env.MAIL_SCRIPT_URL;
  if (!url) {
    console.log(`Mail script not set up; confirmation link: ${link}`);
    return;
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      secret: process.env.MAIL_SECRET,
      type: 'confirm-email',
      to,
      link,
    }),
    signal: AbortSignal.timeout(15000),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok || body?.success !== true) {
    throw new Error(
      `Mail script answered ${res.status}: ${body?.error ?? 'no success'}`
    );
  }
};

export { sendConfirmationEmail };
