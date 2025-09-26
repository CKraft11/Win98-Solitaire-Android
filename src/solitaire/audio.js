import dealUrl from "../assets/audio/DEAL.wav";
import placeUrl from "../assets/audio/PLACE.wav";
import selectUrl from "../assets/audio/SELECT.wav";

const listeners = new Set();

const audioState = {
  enabled: true,
};

const notify = () => {
  for (const listener of listeners) {
    try {
      listener(audioState.enabled);
    } catch (error) {
      console.error("Audio listener error", error);
    }
  }
};

export const initializeAudio = (enabled) => {
  if (typeof enabled === "boolean") {
    audioState.enabled = enabled;
  }
};

const createPlayer = (url, {
  volume = 0.6,
  playbackRate = 1,
  playbackVariance = 0,
} = {}) => {
  if (typeof Audio === "undefined") {
    return () => {};
  }
  const base = new Audio(url);
  base.preload = "auto";
  base.volume = volume;
  if (typeof base.preservesPitch === "boolean") {
    base.preservesPitch = false;
  } else if (typeof base.mozPreservesPitch === "boolean") {
    base.mozPreservesPitch = false;
  }
  return () => {
    if (!audioState.enabled) {
      return;
    }
    const instance = base.cloneNode(true);
    instance.volume = volume;
    const variance = (Math.random() * 2 - 1) * playbackVariance;
    const rate = Math.max(0.5, Math.min(2, playbackRate + variance));
    instance.playbackRate = rate;
    if (typeof instance.preservesPitch === "boolean") {
      instance.preservesPitch = false;
    } else if (typeof instance.mozPreservesPitch === "boolean") {
      instance.mozPreservesPitch = false;
    }
    instance.play().catch((error) => {
      console.warn("Audio playback failed", error);
    });
  };
};

const playDealInternal = createPlayer(dealUrl, {
  volume: 0.2,
  playbackRate: 1,
  playbackVariance: 0.04,
});
const playPlaceInternal = createPlayer(placeUrl, {
  volume: 0.22,
  playbackRate: 1,
  playbackVariance: 0.03,
});
const playSelectInternal = createPlayer(selectUrl, {
  volume: 0.22,
  playbackRate: 1,
  playbackVariance: 0.02,
});

export const playDeal = () => playDealInternal();
export const playPlace = () => playPlaceInternal();
export const playSelect = () => playSelectInternal();

export const setAudioEnabled = (enabled) => {
  audioState.enabled = Boolean(enabled);
  notify();
};

export const isAudioEnabled = () => audioState.enabled;

export const subscribeAudio = (listener) => {
  listeners.add(listener);
  listener(audioState.enabled);
  return () => listeners.delete(listener);
};
