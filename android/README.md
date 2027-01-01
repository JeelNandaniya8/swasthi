# Swasthi for Android

The app opens Swasthi itself, full screen, in the phone's own browser engine, and adds what a page cannot do:

| | |
| --- | --- |
| `DayWidget`, `Sky`, `Day` | Your day on the home screen |
| `SpeakActivity`, `SpeakTile` | One press to speak: from the home screen, the quick panel, or a long press when Swasthi is chosen as the assistant |
| `GiveActivity` | Words picked in any other app |
| `LinkActivity`, `DayJob` | Takes the key from the page, and asks for the day once in the morning and once after a visit |

It asks for the internet and, when you say yes, for alerts. It does not ask for messages, calls, contacts or location. Words go to the page after the `#` of the address, so they are not in any request until you press Save.

## Build it

You need Java 17 or later and the Android SDK (platform 36).

```bash
./gradlew testDebugUnitTest lintRelease assembleRelease
bash smoke.sh   # with an emulator running
```

Pictures of the home screen at several sizes and hours appear in `app/build/seen`. Without a key the app is signed for testing. To sign it for real, set `SWASTHI_KEYSTORE` and `SWASTHI_KEYSTORE_PASSWORD`; the key is named `swasthi` and is never kept in this repository. The public fingerprint of that key is in `phone.py`, which is how the phone knows that the app and the site have the same owner. An app signed with any other key still works, but shows a browser bar at the top.

To point a copy at your own server, change the address in `Doors.java`, `app/build.gradle` and `res/values/fixed.xml`, and the package name and fingerprint in `phone.py`.
