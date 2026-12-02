export const validateEmail = (email) => {
  const regex = /[!@#$%^&*(),._<>:|?{}]/;
  return regex.test(email);
};

export const validatePassword = (password) => {
  const minLength = 8;
  const hasUpperCase = /[A-Z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSpecialChar = /[!@#$%^&*/.,-=?]/.test(password);
  return (
    password.length >= minLength && hasUpperCase && hasNumber && hasSpecialChar
  );
};

export const maskEmail = (email) => {
  if (!email || typeof email !== 'string' || !email.includes('@'))
    return 'Anonymus';
  const [localPart, domain] = email.split('@');
  const maskedLocal =
    localPart.length > 1
      ? localPart[0] + '*'.repeat(localPart.length - 1)
      : '*';
  return `${maskedLocal}@${domain}`;
};

export function getInitials(name = '') {
  const parts = name?.trim().split(/\s+/).filter(Boolean) ?? [];
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
