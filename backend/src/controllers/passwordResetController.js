import { emailAddressPattern, passwordResetConfig } from '../config/passwordResetConfig.js';
import { hasOnlyFields } from '../middleware/authorization.js';
import { createResendProvider } from '../services/emailProvider.js';
import { validNewPassword } from '../services/passwordPolicy.js';
import { consumeResetToken, requestPasswordReset } from '../services/passwordResetService.js';

const unavailable = { message: 'Password reset is temporarily unavailable.' };
const accepted = { message: 'If an account exists, a reset link will be sent.' };

export function createPasswordResetHandlers({ testSend } = {}) {
  let pending = 0;
  function delivery() {
    const config = passwordResetConfig();
    if (!config) return null;
    const send = config.provider === 'test' ? testSend : createResendProvider(config);
    return typeof send === 'function' ? { config, send } : null;
  }

  function forgotPassword(req, res) {
    const provider = delivery();
    if (!provider) return res.status(503).json(unavailable);
    if (!req.is('application/json') || !hasOnlyFields(req.body, ['email', 'locale'])) {
      return res.status(400).json({ message: 'Invalid reset request' });
    }
    const { email, locale } = req.body;
    if (typeof email !== 'string' || email.length > 254 || !emailAddressPattern.test(email.trim()) ||
      (locale !== undefined && locale !== 'en' && locale !== 'de')) {
      return res.status(400).json({ message: 'Invalid reset request' });
    }

    res.status(202).json(accepted);
    // Both account lookup and email delivery happen after the same public response.
    if (pending >= 8) return;
    pending += 1;
    void requestPasswordReset(email.trim(), locale, provider.config, provider.send)
      .catch(() => {
        // Emit no exception, address, link or provider response to logs.
      })
      .finally(() => { pending -= 1; });
  }

  async function resetPassword(req, res) {
    if (!delivery()) return res.status(503).json(unavailable);
    if (!req.is('application/json') || !hasOnlyFields(req.body, ['resetToken', 'newPassword'])) {
      return res.status(400).json({ message: 'Invalid reset request' });
    }
    const { resetToken, newPassword } = req.body;
    if (!validNewPassword(newPassword)) {
      return res.status(400).json({ code: 'INVALID_PASSWORD', message: 'Password does not meet requirements' });
    }
    try {
      if (!await consumeResetToken(resetToken, newPassword)) {
        return res.status(400).json({ code: 'INVALID_RESET_LINK', message: 'Invalid or expired reset link' });
      }
      return res.json({ message: 'Password reset successfully' });
    } catch {
      return res.status(503).json(unavailable);
    }
  }

  return { forgotPassword, resetPassword };
}
