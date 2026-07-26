# Tig Mobile

Tig Mobile is the separate mobile app project for TigCare, located at [`/Users/glennluna/tig/mobile`](/Users/glennluna/tig/mobile).

It stays as one shared Expo / React Native codebase, but the setup is split clearly below so iOS and Android are not mixed together in the instructions.

## Included MVP Flows

- Customer login
- Worker login
- Customer browsing of approved care workers
- Customer booking creation from available time slots
- Customer booking list with worker tracking for accepted bookings
- Worker assigned bookings list
- Worker live location sharing for confirmed and in-progress bookings

## Shared App Structure

- App entry: [`App.js`](/Users/glennluna/tig/mobile/App.js)
- Shared source: [`src`](/Users/glennluna/tig/mobile/src)
- Main Expo config: [`app.json`](/Users/glennluna/tig/mobile/app.json)
- Package scripts: [`package.json`](/Users/glennluna/tig/mobile/package.json)
- iOS example config: [`app.ios.example.json`](/Users/glennluna/tig/mobile/app.ios.example.json)
- Android example config: [`app.android.example.json`](/Users/glennluna/tig/mobile/app.android.example.json)

## Shared Setup

1. Install dependencies:

```bash
cd /Users/glennluna/tig/mobile
npm install
```

2. Start Metro:

```bash
npm run start
```

3. Make sure the backend API is running.

Local backend:

```text
http://localhost:8080
```

## iOS Setup

Use this section only for iPhone or iOS Simulator work.

Configured in [`app.json`](/Users/glennluna/tig/mobile/app.json) under `expo.ios`.

Current iOS settings:
- bundle identifier: `com.tig.mobile`
- location permission text is configured

Local API rules for iOS:
- iOS Simulator can usually use `http://localhost:8080`
- a real iPhone must use your Mac's LAN IP instead of `localhost`

Example for a real iPhone:

```json
{
  "expo": {
    "extra": {
      "apiBaseUrl": "http://192.168.1.20:8080"
    }
  }
}
```

Run iOS:

```bash
cd /Users/glennluna/tig/mobile
npm run ios
```

Reference example:
- [`app.ios.example.json`](/Users/glennluna/tig/mobile/app.ios.example.json)

## Android Setup

Use this section only for Android Emulator or Android devices.

Configured in [`app.json`](/Users/glennluna/tig/mobile/app.json) under `expo.android`.

Current Android settings:
- package identifier: `com.tig.mobile`
- `ACCESS_COARSE_LOCATION` enabled
- `ACCESS_FINE_LOCATION` enabled

Local API rules for Android:
- Android Emulator must use `http://10.0.2.2:8080`
- do not use `http://localhost:8080` in the Android emulator
- a real Android phone should use your Mac's LAN IP

Example for Android Emulator:

```json
{
  "expo": {
    "extra": {
      "apiBaseUrl": "http://10.0.2.2:8080"
    }
  }
}
```

Example for a real Android phone:

```json
{
  "expo": {
    "extra": {
      "apiBaseUrl": "http://192.168.1.20:8080"
    }
  }
}
```

Run Android:

```bash
cd /Users/glennluna/tig/mobile
npm run android
```

Reference example:
- [`app.android.example.json`](/Users/glennluna/tig/mobile/app.android.example.json)

## APK And Updates

Tig Mobile is now configured for repeatable Android releases with:
- app version: `expo.version`
- Android version code: `expo.android.versionCode`
- iOS build number: `expo.ios.buildNumber`
- runtime version policy: `appVersion`
- EAS build profiles in [`eas.json`](/Users/glennluna/tig/mobile/eas.json)
- preview channel: `preview`
- production channel: `production`

How updates work:
- JavaScript-only changes can be shipped with Expo Updates after EAS Update is configured for your project
- native dependency or Android permission changes require a new APK or AAB build
- every installable Android update should use the same package name and a higher `versionCode`

Build a testing APK:

```bash
cd /Users/glennluna/tig/mobile
eas build --platform android --profile preview
```

Build a production Play Store bundle:

```bash
cd /Users/glennluna/tig/mobile
eas build --platform android --profile production
```

Before publishing an updated APK:
1. Increase `expo.version` in [`app.json`](/Users/glennluna/tig/mobile/app.json)
2. Increase `expo.android.versionCode` in [`app.json`](/Users/glennluna/tig/mobile/app.json)
3. Build again with EAS

Recommended one-time setup:

```bash
cd /Users/glennluna/tig/mobile
npm install -g eas-cli
eas login
eas build:configure
eas update:configure
```

Publish a JavaScript-only preview update:

```bash
cd /Users/glennluna/tig/mobile
eas update --branch preview --message "Preview fix"
```

Publish a JavaScript-only production update:

```bash
cd /Users/glennluna/tig/mobile
eas update --branch production --message "Production fix"
```

Use OTA updates only for:
- UI changes
- copy changes
- API request logic
- non-native JavaScript fixes

Build a new APK or AAB for:
- new native libraries
- Android permission changes
- Gradle changes
- Expo SDK upgrades
- anything touching `android/` or native dependencies

## Backend Support Used By Mobile

- `GET /api/customers/bookings/{bookingId}/tracking`
- `PUT /api/workers/bookings/{bookingId}/location`

## Notes

- Worker tracking depends on location permission.
- Customers can only view tracking after a booking is accepted.
- The mobile app supports customer and worker roles only.
