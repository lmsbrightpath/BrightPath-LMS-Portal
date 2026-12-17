# BrightPath LMS

A responsive React + Vite learning portal for BrightPath LMS. The app uses Firebase Authentication and Cloud Firestore for app data; uploaded profile photos and payment receipts are hosted on Cloudinary, while book and lesson media use local assets, YouTube, and Google Drive.

## Run locally

1. Install dependencies with `npm install`.
2. Create a Firebase project, enable **Email/Password** and **Google** under Authentication → Sign-in method, and create a Cloud Firestore database.
3. Firebase Web app settings can be supplied through the `VITE_FIREBASE_*` variables in `.env.local`; the existing project settings remain as a backwards-compatible fallback. Add the local development URL to Authentication → Settings → Authorized domains if needed.
4. In Cloudinary, create an **unsigned image upload preset** for profile photos and payment receipts. Restrict its allowed formats and size, then configure `VITE_CLOUDINARY_CLOUD_NAME` and `VITE_CLOUDINARY_UPLOAD_PRESET` in `.env.local`. Unsigned image URLs are public to anyone who obtains the URL; do not upload sensitive receipts. Restart Vite after changing environment variables.
5. Deploy Firestore and Storage rules with `firebase deploy --only firestore:rules,storage`. The app does not require Firebase Cloud Functions and can use the Firebase Spark plan.
6. Start the app using `npm run dev`.

Without Firebase settings the sign-in page explains how to configure the app; there is no insecure demo login or client-side role bypass.

## Provision the first administrator

Public registration always creates a `role: "student"` profile. After the intended administrator signs up, use the Firebase Console or a trusted Admin SDK script to change that account's `users/{uid}.role` to `admin`. Firestore rules prevent students from elevating their own role.

## Firestore schema

| Collection | Document fields | Access |
| --- | --- | --- |
| `users/{uid}` | `name`, `fatherName`, `fatherProfession`, `caste`, `city`, `nationality`, `contactNumber`, `grade` (1–10), `school`, `email`, `role`, `photoURL`, `createdAt` | Students read/update their own profile, but not role/email; admins read/manage all profiles. |
| `passwordResetRequests/{normalized-email}` | `email`, `status` (`pending`, `reset_sent`, `resolved`), `createdAt`, and admin-only send/resolution fields | Students submit requests; admins send Firebase reset emails and update request status. |
| `books/{bookId}` | `grade`, `subject`, `title`, local `coverUrl`, Google Drive `bookUrl`, timestamps | Signed-in users read; admins write. |
| `lectures/{lectureId}` | `grade`, `subject`, `title`, YouTube `youtubeUrl`, local `thumbnailUrl`, `duration`, `notes`, optional Drive `notesUrl`, timestamps | Signed-in users read; admins write. |
| `quizzes/{quizId}` | `grade`, `subject`, `title`, `timeLimit`, `questions: [{ question, options: [4 strings] }]`, timestamps | Signed-in users read questions; admins write. |
| `quizAnswerKeys/{quizId}` | `correctOptions: [0–3, ...]` | Signed-in users can read to support Firebase-only instant grading; only admins can write. |
| `quizResults/{resultId}` | `userId`, `userName`, `quizId`, `quizTitle`, `grade`, `subject`, `score`, `total`, `percentage`, `selectedAnswers`, `createdAt` | Students read/create their own results; admins read/manage all. |
| `paymentSubmissions/{submissionId}` | Student/payment metadata, `proofId`, `proofUrl`, `proofPublicId`, `proofProvider`, image type/size, status, timestamps | Students read/create their own submissions; admins read and review all submissions. |
| `lectureProgress/{uid}_{lectureId}` | `userId`, `lectureId`, `watchedAt` | Students read/write their own progress. |

**Quiz trust limitation:** This project is restricted to client-side Firebase Authentication and Firestore. Therefore the correct options must be readable by the browser to calculate instant scores, and Firestore rules cannot prove a client-computed score is accurate. Treat quiz results as learning feedback, not tamper-proof assessment records. Secure authoritative grading requires a trusted server component, which is intentionally not included.

## Media and seeding

- Keep book covers and custom thumbnails under `public/assets`; save paths such as `/assets/books/textbook-cover.svg` in Firestore.
- Store YouTube watch/share URLs for lessons; the UI normalizes them into embed and thumbnail URLs.
- Store Google Drive share links for PDFs and notes; the UI converts them to preview/download URLs. Share each file with the intended viewers.
- Profile photos and payment receipts upload directly to Cloudinary through its unsigned image API. Firestore stores the receipt URL and public ID alongside payment metadata; receipt image URLs are public, so do not treat them as private. Existing receipts stored in Firebase Storage remain readable.
- `RecordSubmissionForm` and `submitRecord` demonstrate public Cloudinary image uploads with Firestore records for text-only or text-plus-image submissions. Mount the form inside an authenticated admin/student area. Text-only submissions skip Cloudinary; image-only submissions return their Cloudinary URL without creating a Firestore record. The Firestore `submissions` rules bind each record's role and owner to the signed-in user's profile.
- Student profile QR codes contain only a private in-app URL, not personal data. Opening the URL requires authentication, and Firestore only allows the profile owner or an administrator to read the record.
- Passwords are managed by Firebase Authentication and are never readable by the app or administrators. Admins can send Firebase password-reset emails from Profile management → Password reset requests.
- The admin dashboard seed action is idempotent and only runs when the books, lectures, and quizzes collections are empty. Seeded Drive URLs are clearly marked samples; replace them with school-approved share links before publishing.

## Project structure

```text
src/
  components/ContentCard.jsx
  components/Layout.jsx
  context/AuthContext.jsx
  firebase/config.js
  lib/data.js
  utils/mediaHelpers.js
  utils/seedDatabase.js
  pages/auth/AuthPage.jsx
  pages/student/StudentPages.jsx
  pages/admin/AdminPages.jsx
  App.jsx
  index.css
public/assets/
firestore.rules
```

Firebase Web app configuration identifies the project and is not a service-account credential. Restrict its API key and authorized domains in Google Cloud/Firebase settings. Never put service-account credentials in frontend code.
