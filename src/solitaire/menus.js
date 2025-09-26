import { resetGame } from "./game.js";

const noop = () => {};

/**
 * @typedef {Object} MenuOptions
 * @property {() => void} [onNewGame]
 * @property {() => void} [onShowDeckDialog]
 * @property {() => void} [onShowOptionsDialog]
 * @property {() => void} [onShowStats]
 * @property {() => void} [onExit]
 * @property {() => void} [onShowAbout]
 * @property {HTMLElement} [mount]
 */

/**
 * Initialize the Windows 98 style menu bar used by the game.
 * The os-gui MenuBar script is loaded globally by index.html.
 * @param {MenuOptions} [options]
 * @returns {any} MenuBar instance from os-gui
 */
export function initMenuBar(options = {}) {
  const {
    onNewGame = resetGame,
    onShowDeckDialog = noop,
    onShowOptionsDialog = noop,
    onShowStats = noop,
    onExit = noop,
    onShowAbout = () => window.open(
      "https://github.com/1j01/98/tree/master/programs/js-solitaire"
    ),
    mount = document.body,
  } = options;

  const MenuBar = window.MenuBar;
  const MENU_DIVIDER = window.MENU_DIVIDER;

  if (!MenuBar || !MENU_DIVIDER) {
    throw new Error("MenuBar assets failed to load. Check index.html includes os-gui scripts.");
  }

  const menus = {
    "&Game": [
      {
        label: "&Deal",
        shortcutLabel: "F2",
        ariaKeyShortcuts: "F2",
        action: () => onNewGame(),
        description: "Deal a new game",
      },
      {
        label: "De&ck...",
        action: () => onShowDeckDialog(),
        description: "Choose new deck back",
      },
      {
        label: "&Options...",
        action: () => onShowOptionsDialog(),
        description: "Change Solitaire options",
      },
      {
        label: "S&tatistics...",
        action: () => onShowStats(),
        description: "View play statistics",
      },
      MENU_DIVIDER,
      {
        label: "E&xit",
        action: () => onExit(),
        description: "Exit Solitaire",
      },
    ],
    "&Help": [
      {
        label: "&About Solitaire...",
        action: () => onShowAbout(),
        description: "About Solitaire",
      },
    ],
  };

  const menuBar = new MenuBar(menus);

  if (mount instanceof HTMLElement) {
    if (mount.parentElement) {
      mount.parentElement.insertBefore(menuBar.element, mount);
    } else {
      document.body.prepend(menuBar.element);
    }
  } else {
    document.body.prepend(menuBar.element);
  }

  return menuBar;
}
