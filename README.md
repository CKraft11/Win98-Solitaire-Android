# Win98 Solitaire Mobile

A mobile-friendly recreation of Windows 98 Solitaire built with Vite, vanilla JavaScript, and Capacitor. The app reuses the original card mechanics, sprites, and animations from the 98.js project while adapting the experience for modern Android devices.

## Features

- **Authentic visuals and animation** – original Windows 98 sprites, the classic win cascade (now bouncing inside the play-frame), and retro interface styling.
- **Draw modes** – switch between draw-one and draw-three decks; the waste pile layout mirrors the classic game for both modes.
- **Scoring systems** – choose Standard, Vegas, or no scoring. Vegas mode starts at –52, Standard includes the familiar bonuses, and all scoring updates are shown in the status bar.
- **Timed game option** – toggle timed mode to track elapsed play; timer lives in the status bar alongside the current score.
- **Move guide** – optional snapping/highlight assistance that can be disabled for purists while keeping magnetic drop behaviour.
- **Card-back selector** – pick from all Windows 98 card backs using a themed picker.
- **Win98-styled settings window** – radio buttons and checkboxes match the vintage look and provide quick access to gameplay settings and sound control.
- **Statistics tracking** – records wins, streaks, best/average times, and only counts games once a move has been made. A reset button clears the history.
- **Authentic audio cues** – DEAL, PLACE, and SELECT sound effects accompany stock draws, drops, and pickups (can be muted in settings).
- **Android packaging** – Capacitor configuration is included for building and deploying APKs.

## Screenshots

![In-game gameplay showing stacked cards and timer](screenshots/gameplay.jpg)

![Windows 98 themed settings window with gameplay options](screenshots/settings_menu.jpg)

![Win animation with bouncing cards filling the frame](screenshots/win_animation.jpg)

## Getting Started

```
npm install
npm run dev       # Start the Vite dev server

npm run build     # Create the production bundle
npm run cap:sync  # Copy the bundle into the Android project
npm run cap:open  # (Optional) open the native Android project in Android Studio
```

A ready-to-build Android project lives in `android/`. After syncing, open it with Android Studio to assemble an APK or deploy to a device.

## Credits

- **Original mechanics, sprites, and animations** – lifted from [1j01/98](https://github.com/1j01/98/tree/master/programs/js-solitaire). Huge thanks to [Radovan Janjic](https://github.com/rjanjic), [Isaiah Odhner](https://github.com/1j01/) and contributors for the open-source Solitaire/Windows 98 recreation.
- **Win98 UI styling** – based on the 98.js assets (`os-gui` CSS/JS) that recreate the classic Windows interface.

Additional changes in this repository include mobile-focused layout adjustments, touch optimised controls, Android build tooling, modern audio handling, and enhanced statistics/settings tailored for handheld play.

## License

Respect the licenses of upstream assets (see the 98.js project). This repository adopts the same spirit: credit the original project when redistributing and ensure third-party assets remain attributed.
