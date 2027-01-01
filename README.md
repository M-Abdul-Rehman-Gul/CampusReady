# CampusReady

CampusReady is a React Native app built with Expo. It helps a student remember what to pack by keeping an item inventory and showing only the items assigned to a selected weekday.

## Features

- Three screens with bottom navigation: Today, My items, and Your week.
- A weekday-aware pack list with a simple packed progress bar.
- Add, view, and delete items. Each item can have an optional class or note and one or more weekdays.
- The My items screen renders saved items in a `FlatList`.
- Items are stored locally with AsyncStorage and remain available after the app closes.
- Clear empty states and a visible message when storage cannot load or save.
- Four starter items are included on first launch. They can be deleted or replaced.

## Run the app

```powershell
npm install
npx expo start
```

Open the project with Expo Go on an Android phone, or use the Android emulator after installing Android Studio and its SDK.

## Build an installable Android APK

The `preview` profile is configured to create an APK with Expo Application Services:

```powershell
eas build --platform android --profile preview
```

## Main files

- `App.tsx` contains the three screens, weekday filtering, item actions, error/empty states, and add-item modal.
- `app.json` contains the app identity and Android package name.
- `eas.json` defines the APK preview profile.

## Individual project

Student: M. ABDUL REHMAN GUL. This is an individual project with no group members. The code and report draft were prepared with AI assistance at the student's request; review and understand the code before the class demo.

## Learning reference

AsyncStorage setup reference: [Expo AsyncStorage documentation](https://docs.expo.dev/versions/v58.0.0/sdk/async-storage/).
