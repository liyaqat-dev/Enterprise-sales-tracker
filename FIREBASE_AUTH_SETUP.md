# SAFA Enterprise Sales Tracker: Firebase login setup

The application now uses Firebase Authentication for password verification and a Firestore administrator profile for authorization. The login screen accepts one username only. It does not provide public registration or Google Sign-In.

## Firebase Console setup

1. Open the Firebase project `safa-payroll`.
2. In **Authentication → Sign-in method**, enable **Email/Password**.
3. In **Authentication → Users**, create the one authorized account using this internal email mapping:
   - Login username: `safafoods`
   - Firebase Auth email: `safafoods@safa.com`
   - Set the account password privately in Firebase Console. Do not put it in source code or Firestore.
4. Copy the new Firebase Authentication user's UID.
5. In **Firestore Database**, open the same database configured by `VITE_FIREBASE_DATABASE_ID`.
6. Create a document in the `admins` collection. Use the Authentication UID as the document ID.
7. Add these fields:
   - `username` (string): `safafoods`
   - `role` (string): `admin`
   - `active`: Boolean `true` or string `"true"` (both are accepted by the compatibility check; Boolean `true` is preferred)
   - `createdAt` (timestamp): current timestamp
8. Publish the rules from the repository's `firestore.rules` file to the Firestore database. Review them against any other collections your project uses before publishing.

## Required Vite environment variables

The existing app configuration must provide:

- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID` (must be `safa-payroll`)
- `VITE_FIREBASE_APP_ID`
- `VITE_FIREBASE_DATABASE_ID`

Set these in the hosting provider's environment settings for the deployment environment. These are Firebase web-app configuration values, not service-account credentials.

## Important

- Passwords are verified by Firebase Authentication. They are never stored in Firestore.
- Firestore authorization requires the signed-in user's `admins/{uid}` document to have `role: admin` and `active: true`.
- The app does not create accounts from the login screen.
- Do not remove or rename existing business-data collections as part of this login migration.
- The source changes are on the `firebase-auth-login` branch. They are not deployed by this change.
