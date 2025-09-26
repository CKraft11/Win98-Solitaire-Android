import "./solitaire/solitaire.css";
import "./solitaire/settings.css";

import { initSolitaire, resetGame, configureGame } from "./solitaire/game.js";
import { initMenuBar } from "./solitaire/menus.js";
import { getPreferences, updatePreferences, subscribePreferences } from "./solitaire/preferences.js";
import { initializeAudio } from "./solitaire/audio.js";
import { openSettingsWindow, openCardBackPicker } from "./ui/settings-window.js";

function bootstrap() {
  window.defaultMessageBoxTitle = "Solitaire";

  const preferences = getPreferences();
  initializeAudio(preferences.soundEnabled);

  window.resetGame = resetGame;

  const root = document.getElementById("js-solitaire");

  initMenuBar({
    mount: root,
    onNewGame: () => resetGame(),
    onShowDeckDialog: () => openCardBackPicker(),
    onShowOptionsDialog: () => openSettingsWindow(),
    onShowStats: () => openSettingsWindow("stats"),
    onShowAbout: () => window.open("https://github.com/1j01/98/tree/master/programs/js-solitaire"),
  });

  document.addEventListener("solitaire:cardBackChange", (event) => {
    updatePreferences({ cardBackIndex: event.detail.index });
  });

  initSolitaire(preferences);

  let initialPreferenceNotification = true;
  subscribePreferences((prefs) => {
    initializeAudio(prefs.soundEnabled);
    configureGame(prefs);
    if (initialPreferenceNotification) {
      initialPreferenceNotification = false;
      return;
    }
    resetGame();
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootstrap, { once: true });
} else {
  bootstrap();
}
