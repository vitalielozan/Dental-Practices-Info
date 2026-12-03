# Dentist verification proposal

Local registration lets the user choose the dentist role. Server-side checks enforce that role and record ownership. Locally, an account with the self-selected role can publish a synthetic practice and receive simulated requests. The role demonstrates authorization and carries no evidence of professional qualification. The production portfolio disables registration, publication and appointment requests. It displays no verified-practice badges.

A separate, approved project that handles real listings could keep professional verification separate from the authorization role. Proposed states are `unverified` by default, `pending` after an application, `verified` after an authorized decision, and `rejected` after a declined decision. Existing accounts would start unverified. Practice publication, request eligibility and public verification signals would require an explicit policy, a reviewed migration, moderator authorization and an auditable decision. An approved policy would need to define expiry, revocation, dispute handling and processing of any supporting information.

The portfolio excludes the verification workflow and collection of credentials, ID documents and professional certificates. The read-only showcase is the publication safeguard for the current scope.
