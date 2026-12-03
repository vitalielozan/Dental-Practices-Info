// VITE_* values are public build inputs. Leave unconfirmed details unset.
const env = import.meta.env;
export const operatorFields = [
  ['name', env.VITE_LEGAL_OPERATOR_NAME],
  ['address', env.VITE_LEGAL_OPERATOR_ADDRESS],
  ['representative', env.VITE_LEGAL_REPRESENTATIVE],
  ['registration', env.VITE_LEGAL_REGISTRATION],
  ['vat', env.VITE_LEGAL_VAT_ID],
].filter(([, value]) => value?.trim());

const email = env.VITE_LEGAL_CONTACT_EMAIL?.trim();
export const operatorEmail = /^[\w.+-]+@[a-z\d.-]+\.[a-z]{2,}$/i.test(email ?? '') ? email : null;
