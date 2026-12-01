export function createResendProvider({ key, from }, fetchEmail = fetch) {
  return async ({ to, subject, html, text }) => {
    try {
      const response = await fetchEmail('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from, to: [to], subject, html, text }),
        redirect: 'error',
        signal: AbortSignal.timeout(5000),
      });
      await response.body?.cancel().catch(() => {});
      if (response.ok) return;
    } catch {
      // Provider exceptions can contain request headers and message contents.
    }
    throw new Error('Email delivery failed');
  };
}
