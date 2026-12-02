export const origin = 'http://127.0.0.1:4177';
export const password = 'Synthetic-QA!26';

export function syntheticAccount(alias, fullName, role = 'patient') {
  return { fullName, email: `${alias}@example.test`, role };
}

export const accounts = {
  patient: syntheticAccount('qa-patient', 'QA Patient'),
  dentist: syntheticAccount('qa-dentist', 'QA Dentist', 'dentist'),
  otherDentist: syntheticAccount('qa-other-dentist', 'QA Other Dentist', 'dentist'),
  tabs: syntheticAccount('qa-tabs', 'QA Second Tab Account'),
  reset: syntheticAccount('qa-reset', 'QA Reset Account'),
  dashboardPatient: syntheticAccount('qa-dashboard-patient', 'QA Dashboard Patient'),
  dashboardDentist: syntheticAccount('qa-dashboard-dentist', 'QA Dashboard Dentist', 'dentist'),
};
