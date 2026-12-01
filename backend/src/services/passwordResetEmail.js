const translations = {
  de: {
    subject: 'Passwort für ZahnarztPraxen zurücksetzen',
    action: 'Passwort zurücksetzen',
    intro: 'Für Ihr ZahnarztPraxen-Konto wurde ein neues Passwort angefordert. Über den folgenden Link können Sie ein neues Passwort festlegen.',
    expires: (minutes) => `Dieser Link ist ${minutes} Minuten gültig und kann nur einmal verwendet werden.`,
    unexpected: 'Wenn Sie diese Anfrage nicht gestellt haben, ignorieren Sie diese E-Mail. Ihr Passwort bleibt unverändert.',
  },
  en: {
    subject: 'Reset your ZahnarztPraxen password',
    action: 'Reset password',
    intro: 'A password reset was requested for your ZahnarztPraxen account. Use the link below to set a new password.',
    expires: (minutes) => `This link expires in ${minutes} minutes and can be used once.`,
    unexpected: 'If you did not request a reset, ignore this email. Your password will stay unchanged.',
  },
};

export function passwordResetEmail({ to, locale, origin, minutes, token }) {
  const lang = locale === 'de' ? 'de' : 'en';
  const copy = translations[lang];
  const url = new URL('/reset-password', origin);
  url.hash = new URLSearchParams({ token }).toString();
  const expiry = copy.expires(minutes);
  return {
    to,
    subject: copy.subject,
    text: [copy.subject, copy.intro, `${copy.action}\n${url.href}`, expiry, copy.unexpected].join('\n\n'),
    html: `<!doctype html>
<html lang="${lang}" dir="ltr">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${copy.subject}</title></head>
<body style="margin:0;background:#eff6f5;color:#182b2a;font:16px/1.6 Arial,sans-serif">
  <div lang="${lang}" dir="ltr" style="padding:24px 12px">
    <div style="box-sizing:border-box;max-width:560px;margin:0 auto;background:#fff;padding:24px;border:1px solid #c9dedb;border-radius:12px">
      <p style="margin:0 0 12px;color:#245a54;font-weight:bold">ZahnarztPraxen</p>
      <h1 style="margin:0;font-size:24px;line-height:1.3">${copy.action}</h1>
      <p>${copy.intro}</p>
      <p><a href="${url.href}" rel="noreferrer" style="display:inline-block;padding:12px 20px;background:#065b52;color:#fff;border-radius:6px;font-weight:bold">${copy.action}</a></p>
      <p>${expiry}</p>
      <p style="margin-bottom:0;color:#435654">${copy.unexpected}</p>
    </div>
  </div>
</body>
</html>`,
  };
}
