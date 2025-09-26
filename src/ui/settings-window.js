import {
  getCardBackOptions,
  getCardBackIndex,
  setCardBackIndex,
  SPRITE_CARD_WIDTH,
  SPRITE_CARD_HEIGHT,
} from "../solitaire/game.js";
import {
  getStats,
  subscribeStats,
  resetStats,
} from "../solitaire/stats.js";
import { getPreferences, updatePreferences } from "../solitaire/preferences.js";
import {
  isAudioEnabled,
  setAudioEnabled,
  subscribeAudio,
} from "../solitaire/audio.js";

const TAB_IDS = {
  OPTIONS: "options",
  STATS: "stats",
};

let windowInstance = null;
let unsubscribeStats = null;
let unsubscribeAudio = null;
let latestStats = getStats();

const cardBackButtons = new Map();

const createCheckboxControl = ({ id, label, checked, onChange }) => {
  const wrapper = document.createElement("label");
  wrapper.className = "win98-checkbox";
  if (id) {
    wrapper.setAttribute("for", id);
  }

  const input = document.createElement("input");
  input.type = "checkbox";
  input.className = "win98-checkbox__input";
  if (id) {
    input.id = id;
  }
  input.checked = Boolean(checked);
  input.addEventListener("change", (event) => {
    onChange(event.currentTarget.checked);
  });

  const text = document.createElement("span");
  text.className = "win98-checkbox__label";
  text.textContent = label;

  wrapper.append(input, text);
  return { wrapper, input };
};

const createRadioControl = ({ name, value, label, checked, onChange }) => {
  const wrapper = document.createElement("label");
  wrapper.className = "win98-radio";

  const input = document.createElement("input");
  input.type = "radio";
  input.name = name;
  input.value = value;
  input.className = "win98-radio__input";
  input.checked = checked;
  input.addEventListener("change", (event) => {
    if (event.currentTarget.checked) {
      onChange(value);
    }
  });

  const text = document.createElement("span");
  text.className = "win98-radio__label";
  text.textContent = label;

  wrapper.append(input, text);
  return { wrapper, input };
};

const formatDuration = (ms) => {
  if (ms === null || ms === undefined) {
    return "--";
  }
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
};

const renderCardBackGrid = (container) => {
  container.innerHTML = "";
  const options = getCardBackOptions();
  const spriteWidth = SPRITE_CARD_WIDTH;
  const spriteHeight = SPRITE_CARD_HEIGHT;
  const backgroundWidth = spriteWidth * 13;
  const backgroundHeight = spriteHeight * 6;

  const spriteUrl = new URL("../solitaire/spritesheet.png", import.meta.url);

  cardBackButtons.clear();

  options.forEach((index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "card-back-option";
    button.title = `Card back ${index}`;
    button.style.backgroundImage = `url("${spriteUrl}")`;
    button.style.backgroundPosition = `${-spriteWidth * index}px ${-spriteHeight * 4}px`;
    button.style.backgroundSize = `${backgroundWidth}px ${backgroundHeight}px`;
    button.addEventListener("click", () => {
      setCardBackIndex(index);
      updatePreferences({ cardBackIndex: index });
      updateCardBackSelection(index);
    });
    cardBackButtons.set(index, button);
    container.appendChild(button);
  });

  updateCardBackSelection(getCardBackIndex());
};

const updateCardBackSelection = (index) => {
  cardBackButtons.forEach((button, buttonIndex) => {
    if (buttonIndex === index) {
      button.classList.add("selected");
      button.setAttribute("aria-pressed", "true");
    } else {
      button.classList.remove("selected");
      button.setAttribute("aria-pressed", "false");
    }
  });
};

const createStatsTable = () => {
  const table = document.createElement("table");
  table.className = "stats-table";
  const body = document.createElement("tbody");
  table.appendChild(body);

  const rows = [
    { key: "gamesPlayed", label: "Games played" },
    { key: "gamesWon", label: "Games won" },
    { key: "gamesLost", label: "Games lost" },
    { key: "winPercentage", label: "Win percentage", formatter: (value) => `${value.toFixed(1)}%` },
    { key: "currentStreak", label: "Current streak" },
    { key: "longestStreak", label: "Longest streak" },
    { key: "bestTimeMs", label: "Best time", formatter: formatDuration },
    { key: "averageWinTimeMs", label: "Average win time", formatter: formatDuration },
  ];

  rows.forEach(({ key, label }) => {
    const row = document.createElement("tr");
    const labelCell = document.createElement("th");
    labelCell.textContent = label;
    const valueCell = document.createElement("td");
    valueCell.dataset.key = key;
    valueCell.textContent = "--";
    row.append(labelCell, valueCell);
    body.appendChild(row);
  });

  const update = (stats) => {
    rows.forEach(({ key, formatter }) => {
      const valueCell = table.querySelector(`td[data-key="${key}"]`);
      if (!valueCell) return;
      const raw = stats[key];
      if (raw === null || raw === undefined) {
        valueCell.textContent = "--";
      } else if (formatter) {
        valueCell.textContent = formatter(raw);
      } else {
        valueCell.textContent = String(raw);
      }
    });
  };

  update(latestStats);

  return { table, update };
};

const attachStatsSubscription = (updateFn) => {
  if (unsubscribeStats) {
    unsubscribeStats();
  }
  unsubscribeStats = subscribeStats((stats) => {
    latestStats = stats;
    updateFn(stats);
  });
};

const attachAudioSubscription = (checkbox) => {
  if (unsubscribeAudio) {
    unsubscribeAudio();
  }
  unsubscribeAudio = subscribeAudio((enabled) => {
    checkbox.checked = enabled;
  });
};

const createOptionsView = () => {
  const container = document.createElement("div");
  container.className = "settings-pane options-pane";

  const preferences = getPreferences();

  const cardBackSection = document.createElement("section");
  cardBackSection.className = "settings-section card-backs-section";
  const cardBackHeading = document.createElement("h2");
  cardBackHeading.textContent = "Card backs";
  const cardBackGrid = document.createElement("div");
  cardBackGrid.className = "card-back-grid";
  renderCardBackGrid(cardBackGrid);
  cardBackSection.append(cardBackHeading, cardBackGrid);

  const gameplaySection = document.createElement("section");
  gameplaySection.className = "settings-section gameplay-section";
  const gameplayHeading = document.createElement("h2");
  gameplayHeading.textContent = "Gameplay";
  gameplaySection.appendChild(gameplayHeading);

  const drawGroup = document.createElement("div");
  drawGroup.className = "win98-option-group";
  const drawTitle = document.createElement("span");
  drawTitle.className = "win98-option-title";
  drawTitle.textContent = "Draw mode:";
  drawGroup.appendChild(drawTitle);
  const drawOptionsContainer = document.createElement("div");
  drawOptionsContainer.className = "win98-radio-group";
  [
    { value: "draw1", label: "Draw 1 card" },
    { value: "draw3", label: "Draw 3 cards" },
  ].forEach((option) => {
    const radio = createRadioControl({
      name: "draw-mode",
      value: option.value,
      label: option.label,
      checked: preferences.drawMode === option.value,
      onChange: (value) => {
        updatePreferences({ drawMode: value });
        window.resetGame?.();
      },
    });
    drawOptionsContainer.appendChild(radio.wrapper);
  });
  drawGroup.appendChild(drawOptionsContainer);
  gameplaySection.appendChild(drawGroup);

  const scoringGroup = document.createElement("div");
  scoringGroup.className = "win98-option-group";
  const scoringTitle = document.createElement("span");
  scoringTitle.className = "win98-option-title";
  scoringTitle.textContent = "Scoring:";
  scoringGroup.appendChild(scoringTitle);
  const scoringContainer = document.createElement("div");
  scoringContainer.className = "win98-radio-group";
  [
    { value: "standard", label: "Standard" },
    { value: "vegas", label: "Vegas" },
    { value: "none", label: "None" },
  ].forEach((option) => {
    const radio = createRadioControl({
      name: "scoring-mode",
      value: option.value,
      label: option.label,
      checked: preferences.scoring === option.value,
      onChange: (value) => {
        updatePreferences({ scoring: value });
        window.resetGame?.();
      },
    });
    scoringContainer.appendChild(radio.wrapper);
  });
  scoringGroup.appendChild(scoringContainer);
  gameplaySection.appendChild(scoringGroup);

  const toggleGroup = document.createElement("div");
  toggleGroup.className = "win98-checkbox-group";

  const timedControl = createCheckboxControl({
    id: "timed-game-toggle",
    label: "Timed game",
    checked: preferences.timedGame,
    onChange: (checked) => {
      updatePreferences({ timedGame: checked });
      window.resetGame?.();
    },
  });

  const guideControl = createCheckboxControl({
    id: "guide-toggle",
    label: "Show move guide",
    checked: preferences.showGuide,
    onChange: (checked) => {
      updatePreferences({ showGuide: checked });
    },
  });

  toggleGroup.append(timedControl.wrapper, guideControl.wrapper);
  gameplaySection.appendChild(toggleGroup);

  const soundSection = document.createElement("section");
  soundSection.className = "settings-section sound-section";
  const soundHeading = document.createElement("h2");
  soundHeading.textContent = "Audio";
  soundSection.appendChild(soundHeading);
  const soundControl = createCheckboxControl({
    id: "sound-toggle",
    label: "Enable sounds",
    checked: isAudioEnabled(),
    onChange: (checked) => {
      setAudioEnabled(checked);
      updatePreferences({ soundEnabled: checked });
    },
  });
  attachAudioSubscription(soundControl.input);
  soundSection.appendChild(soundControl.wrapper);

  container.append(cardBackSection, gameplaySection, soundSection);
  return container;
};

const createStatsView = () => {
  const container = document.createElement("div");
  container.className = "settings-pane stats-pane";

  const header = document.createElement("div");
  header.className = "stats-header";
  const heading = document.createElement("h2");
  heading.textContent = "Statistics";
  header.appendChild(heading);

  const { table, update } = createStatsTable();
  attachStatsSubscription(update);

  const resetButton = document.createElement("button");
  resetButton.type = "button";
  resetButton.textContent = "Reset Statistics";
  resetButton.className = "stats-reset-button";
  resetButton.addEventListener("click", async () => {
    if (typeof window.showMessageBox === "function") {
      const result = await window.showMessageBox({
        title: "Reset Statistics",
        message: "Reset all recorded statistics?",
        buttons: [
          { label: "Cancel", value: "cancel" },
          { label: "Reset", value: "reset", default: true },
        ],
      });
      if (result === "reset") {
        resetStats();
      }
    } else if (window.confirm("Reset all recorded statistics?")) {
      resetStats();
    }
  });

  container.append(header, table, resetButton);
  return container;
};

const createTabButton = (label, id, onSelect) => {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.className = "settings-tab-button";
  button.addEventListener("click", () => onSelect(id));
  return button;
};

const setActiveTab = (tabs, views, id) => {
  tabs.forEach((button, tabId) => {
    if (tabId === id) {
      button.classList.add("active");
    } else {
      button.classList.remove("active");
    }
  });

  views.forEach((view, viewId) => {
    view.style.display = viewId === id ? "flex" : "none";
  });
};

const createWindow = (initialTab = TAB_IDS.OPTIONS) => {
  const $window = new window.$Window({
    title: "Solitaire Options",
    resizable: false,
    maximizeButton: false,
    minimizeButton: false,
    innerWidth: 360,
    innerHeight: 420,
  });

  $window.$content.addClass("solitaire-settings");
  const content = $window.$content[0];

  const tabBar = document.createElement("div");
  tabBar.className = "settings-tab-bar";
  const tabs = new Map();
  const views = new Map();

  const optionsView = createOptionsView();
  const statsView = createStatsView();

  views.set(TAB_IDS.OPTIONS, optionsView);
  views.set(TAB_IDS.STATS, statsView);

  const selectTab = (tabId) => setActiveTab(tabs, views, tabId);

  const optionsButton = createTabButton("Options", TAB_IDS.OPTIONS, selectTab);
  const statsButton = createTabButton("Statistics", TAB_IDS.STATS, selectTab);

  tabs.set(TAB_IDS.OPTIONS, optionsButton);
  tabs.set(TAB_IDS.STATS, statsButton);

  tabBar.append(optionsButton, statsButton);

  content.append(tabBar, optionsView, statsView);
  setActiveTab(tabs, views, initialTab);

  const onCardBackChange = (event) => {
    updateCardBackSelection(event.detail.index);
  };
  document.addEventListener("solitaire:cardBackChange", onCardBackChange);

  $window.on("closed", () => {
    document.removeEventListener("solitaire:cardBackChange", onCardBackChange);
    if (unsubscribeStats) {
      unsubscribeStats();
      unsubscribeStats = null;
    }
    if (unsubscribeAudio) {
      unsubscribeAudio();
      unsubscribeAudio = null;
    }
    cardBackButtons.clear();
    windowInstance = null;
  });

  $window.center();
  windowInstance = { $window, $content: $window.$content, focus: () => $window.focus(), close: () => $window.close(), selectTab };
  return windowInstance;
};

export const openSettingsWindow = (tab = TAB_IDS.OPTIONS) => {
  if (!windowInstance) {
    createWindow(tab);
  } else {
    windowInstance.focus();
    windowInstance.selectTab(tab);
  }
};

export const openCardBackPicker = () => openSettingsWindow(TAB_IDS.OPTIONS);
export const openStatsPane = () => openSettingsWindow(TAB_IDS.STATS);
