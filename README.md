# Setup
1. Firebase Console: create project, add Web app, paste config in `js/firebase-config.js`.
2. Enable Firestore (production mode) and Authentication > Email/Password. Create your admin user (and verify its email).
3. Put your admin email in `firestore.rules`, then: `firebase deploy --only firestore:rules`.
4. Email notifications (Cloud Functions needs the Blaze plan):
   - Create a Gmail App Password (2-Step Verification on) for SMTP_PASS.
   - `firebase functions:secrets:set SMTP_USER` / `SMTP_PASS` / `ADMIN_EMAIL`
   - `cd functions && npm install && cd .. && firebase deploy --only functions`
5. Host with Firebase Hosting or any static host (ES modules need http(s), not file://). Dashboard: `/admin.html`.
Edit the letter in `js/letter.js`. Add gift photos via `img:` in `js/app.js`.
