# Cart Tracker

Shared cart tracking app hosted on GitHub Pages and backed by Firebase
Cloud Firestore.

## Set up Firebase

1. Create a Firebase project at [Firebase Console](https://console.firebase.google.com/).
2. In **Project settings**, add a **Web app** and copy its Firebase configuration.
3. Open `firebase-config.js` and replace the `YOUR_...` placeholder values with
   the values from the Firebase web app configuration.
4. In Firebase Console, open **Firestore Database** and create a database.
5. In Firestore **Rules**, paste the contents of `firestore.rules` and publish
   the rules.
6. Publish the updated files to GitHub Pages. Open the published app once to
   initialize the shared cart collection. The first browser to initialize an
   empty cloud database contributes its saved carts, or the starter carts if it
   has no saved carts.

After setup, cart additions, edits, and deletions sync to everyone viewing the
app. Existing local browser carts are used only when the shared database is
first initialized; after that, Firestore is the source of truth.

## Public access warning

The provided Firestore rules intentionally allow anyone to read, add, edit, or
delete every cart and the app's metadata without signing in. Anyone who can
reach the Firebase project endpoints can alter or erase this data, not only
people who know the app link. Do not store sensitive information in this app.
For private or business-critical use, require user sign-in and restrict writes
to approved accounts instead of using these public rules.

The Firebase web configuration is included in the public site by design; it is
not a secret. Firestore security rules are what control access.
