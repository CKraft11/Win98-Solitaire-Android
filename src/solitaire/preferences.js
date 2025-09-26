const STORAGE_KEY = "win98-solitaire-preferences";
const STORAGE_VERSION = 1;

const defaultPreferences = {
  version: STORAGE_VERSION,
  cardBackIndex: null,
  soundEnabled: true,
  showGuide: false,
  drawMode: "draw3",
  scoring: "standard",
  timedGame: true,
};

const listeners = new Set();

const storage = (() => {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      return window.localStorage;
    }
  } catch (error) {
    console.warn("LocalStorage unavailable", error);
  }
  return null;
})();

const clone = (value) => JSON.parse(JSON.stringify(value));

const loadPreferencesInternal = () => {
  if (!storage) {
    return clone(defaultPreferences);
  }
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) {
      return clone(defaultPreferences);
    }
    const parsed = JSON.parse(raw);
    const prefs = { ...clone(defaultPreferences), ...parsed };
    if (parsed.version !== STORAGE_VERSION) {
      prefs.version = STORAGE_VERSION;
    }
    if (prefs.drawMode !== "draw1" && prefs.drawMode !== "draw3") {
      prefs.drawMode = defaultPreferences.drawMode;
    }
    if (!["standard", "vegas", "none"].includes(prefs.scoring)) {
      prefs.scoring = defaultPreferences.scoring;
    }
    prefs.showGuide = typeof parsed.showGuide === "boolean" ? parsed.showGuide : defaultPreferences.showGuide;
    if (typeof parsed.timedGame === "boolean") {
      prefs.timedGame = parsed.timedGame;
    }
    return prefs;
  } catch (error) {
    console.warn("Failed to parse solitaire preferences", error);
    return clone(defaultPreferences);
  }
};

let preferences = loadPreferencesInternal();

const savePreferencesInternal = () => {
  if (!storage) {
    return;
  }
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(preferences));
  } catch (error) {
    console.warn("Failed to persist solitaire preferences", error);
  }
};

const notify = () => {
  const snapshot = getPreferences();
  for (const listener of listeners) {
    try {
      listener(snapshot);
    } catch (error) {
      console.error("Preference listener error", error);
    }
  }
};

export const getPreferences = () => ({ ...preferences });

export const updatePreferences = (partial) => {
  preferences = { ...preferences, ...partial };
  savePreferencesInternal();
  notify();
};

export const subscribePreferences = (listener) => {
  listeners.add(listener);
  listener(getPreferences());
  return () => listeners.delete(listener);
};

export const resetPreferences = () => {
  preferences = clone(defaultPreferences);
  savePreferencesInternal();
  notify();
};
