// Player settings, saved in the browser. Pure, no browser code (storage is passed in).
import { LAYOUTS } from './keyboard.js';

export const SETTINGS_KEY = 'deadkey.settings.v1';

export const DEFAULT_SETTINGS = {
  sound: true,
  music: true,
  shake: true,
  reduceMotion: false,
  colorblind: false,
  bigText: false,
  layout: 'qwerty',
  name: '', // leaderboard name; empty = do not post scores
};

/** Rows of the settings screen, in order. */
export const SETTING_ROWS = [
  { id: 'sound', label: 'Sound effects', hint: 'Key clicks, hits and explosions' },
  { id: 'music', label: 'Music', hint: 'Background beat that speeds up with danger' },
  { id: 'shake', label: 'Screen shake', hint: 'The camera shakes on hits' },
  { id: 'reduceMotion', label: 'Reduce motion', hint: 'No shake, fewer particles, no freeze frames' },
  { id: 'colorblind', label: 'Colour-blind colours', hint: 'Blue and orange instead of green and red' },
  { id: 'bigText', label: 'Bigger words', hint: 'Larger words above the zombies' },
  { id: 'layout', label: 'Keyboard layout', hint: 'Changes the on-screen keyboard, fingers and lessons', choices: Object.keys(LAYOUTS) },
  { id: 'name', label: 'Leaderboard name', hint: 'Shown next to your scores online. Leave empty to stay offline.', text: true },
];

function clean(raw) {
  const s = { ...DEFAULT_SETTINGS };
  if (!raw || typeof raw !== 'object') return s;
  for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) {
    if (typeof v === 'boolean' && typeof raw[k] === 'boolean') s[k] = raw[k];
  }
  if (LAYOUTS[raw.layout]) s.layout = raw.layout;
  if (typeof raw.name === 'string') s.name = cleanPlayerName(raw.name);
  return s;
}

export function loadSettings(storage) {
  try {
    return clean(JSON.parse(storage.getItem(SETTINGS_KEY)));
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(storage, settings) {
  try {
    storage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // not saved (private mode or full storage)
  }
}

/** Returns new settings with one row changed: switches flip, choices step by dir (wrapping). */
export function changeSetting(settings, id, dir = 1) {
  const row = SETTING_ROWS.find((r) => r.id === id);
  if (!row) return settings;
  if (row.text) return settings; // edited on its own screen
  if (row.choices) {
    const i = row.choices.indexOf(settings[id]);
    const n = row.choices.length;
    return { ...settings, [id]: row.choices[(((i + dir) % n) + n) % n] };
  }
  return { ...settings, [id]: !settings[id] };
}

/** Leaderboard names: letters only (what the game keyboard can type), at most 12. */
export function cleanPlayerName(name) {
  return String(name).replace(/[^A-Za-z]/g, '').slice(0, 12);
}
