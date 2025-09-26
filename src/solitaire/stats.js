const STORAGE_KEY = "win98-solitaire-stats";
const STORAGE_VERSION = 1;

const defaultState = {
  version: STORAGE_VERSION,
  gamesPlayed: 0,
  gamesWon: 0,
  totalWinTimeMs: 0,
  bestTimeMs: null,
  lastWinDurationMs: null,
  lastWinAt: null,
  currentStreak: 0,
  longestStreak: 0,
  lastResult: null,
  lastUpdated: null,
  currentGame: {
    pending: false,
    inProgress: false,
    startedAt: null,
    movesMade: 0,
  },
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

const loadState = () => {
  if (!storage) {
    return clone(defaultState);
  }
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) {
      return clone(defaultState);
    }
    const parsed = JSON.parse(raw);
    const state = { ...clone(defaultState), ...parsed };
    if (parsed.version !== STORAGE_VERSION) {
      state.version = STORAGE_VERSION;
    }
    if (!state.currentGame) {
      state.currentGame = clone(defaultState.currentGame);
    }
    state.currentGame = { ...clone(defaultState.currentGame), ...state.currentGame };
    if (state.currentGame.inProgress && !state.currentGame.pending) {
      state.currentGame.inProgress = false;
      state.currentGame.startedAt = null;
      state.lastResult = "loss";
      state.currentStreak = 0;
    }
    return state;
  } catch (error) {
    console.warn("Failed to parse stored solitaire stats", error);
    return clone(defaultState);
  }
};

let state = loadState();

const saveState = () => {
  if (!storage) {
    return;
  }
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.warn("Failed to persist solitaire stats", error);
  }
};

const notify = () => {
  const snapshot = getStats();
  for (const listener of listeners) {
    try {
      listener(snapshot);
    } catch (error) {
      console.error("Stats listener error", error);
    }
  }
};

const markLoss = () => {
  state.currentStreak = 0;
  state.lastResult = "loss";
  state.currentGame = { ...clone(defaultState.currentGame) };
  state.lastUpdated = Date.now();
};

export const recordGameStart = () => {
  if (state.currentGame.inProgress && !state.currentGame.pending) {
    markLoss();
  }
  state.currentGame = { ...clone(defaultState.currentGame), pending: true };
  state.lastUpdated = Date.now();
  saveState();
  notify();
};

const ensureActiveGame = () => {
  if (state.currentGame.pending) {
    state.gamesPlayed += 1;
    state.currentGame.pending = false;
    state.currentGame.inProgress = true;
    state.currentGame.startedAt = Date.now();
    state.currentGame.movesMade = 0;
    state.lastUpdated = Date.now();
  }
};

export const recordPlayerAction = () => {
  ensureActiveGame();
  if (!state.currentGame.inProgress) {
    return;
  }
  state.currentGame.movesMade += 1;
  state.lastUpdated = Date.now();
  saveState();
  notify();
};

export const recordWin = () => {
  ensureActiveGame();
  if (!state.currentGame.inProgress || !state.currentGame.startedAt) {
    return null;
  }
  const duration = Date.now() - state.currentGame.startedAt;
  state.gamesWon += 1;
  state.totalWinTimeMs += duration;
  state.bestTimeMs = state.bestTimeMs === null ? duration : Math.min(state.bestTimeMs, duration);
  state.lastWinDurationMs = duration;
  state.currentStreak += 1;
  state.longestStreak = Math.max(state.longestStreak, state.currentStreak);
  state.lastResult = "win";
  state.lastWinAt = Date.now();
  state.currentGame = { ...clone(defaultState.currentGame) };
  state.lastUpdated = Date.now();
  saveState();
  notify();
  return duration;
};

export const recordAbandon = () => {
  if (!state.currentGame.inProgress || state.currentGame.pending) {
    return;
  }
  markLoss();
  saveState();
  notify();
};

export const resetStats = () => {
  state = clone(defaultState);
  saveState();
  notify();
};

export const subscribeStats = (listener) => {
  listeners.add(listener);
  listener(getStats());
  return () => listeners.delete(listener);
};

const formatPercent = (value) => Math.round(value * 1000) / 10;

export const getStats = () => {
  const gamesLost = Math.max(0, state.gamesPlayed - state.gamesWon);
  const winRatio = state.gamesPlayed === 0 ? 0 : state.gamesWon / state.gamesPlayed;
  const averageWinTimeMs = state.gamesWon === 0 ? null : Math.round(state.totalWinTimeMs / state.gamesWon);
  return {
    gamesPlayed: state.gamesPlayed,
    gamesWon: state.gamesWon,
    gamesLost,
    winPercentage: formatPercent(winRatio),
    currentStreak: state.currentStreak,
    longestStreak: state.longestStreak,
    bestTimeMs: state.bestTimeMs,
    averageWinTimeMs,
    totalWinTimeMs: state.totalWinTimeMs,
    lastWinDurationMs: state.lastWinDurationMs,
    lastResult: state.lastResult,
    lastWinAt: state.lastWinAt,
    lastUpdated: state.lastUpdated,
  };
};

export const isGameInProgress = () => state.currentGame.inProgress;
