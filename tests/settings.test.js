import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SETTINGS, SETTING_ROWS, loadSettings, saveSettings, changeSetting } from '../src/core/settings.js';
import { LAYOUTS, setLayout, KEY_ROWS, HOME_KEYS, fingerOf, layoutLetter, letters } from '../src/core/keyboard.js';
import { LESSONS, localizeLessons } from '../src/core/lessons.js';
import { homeTips } from '../src/core/howto.js';

const memory = (init = {}) => {
  const m = { ...init };
  return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => (m[k] = String(v)), m };
};

test('settings: defaults, save and load round-trip, corrupt or throwing storage falls back to defaults', () => {
  const st = memory();
  assert.deepEqual(loadSettings(st), DEFAULT_SETTINGS);
  const s = { ...DEFAULT_SETTINGS, music: false, layout: 'dvorak' };
  saveSettings(st, s);
  assert.deepEqual(loadSettings(st), s);
  assert.deepEqual(loadSettings(memory({ 'deadkey.settings.v1': '{oops' })), DEFAULT_SETTINGS);
  assert.deepEqual(loadSettings({ getItem: () => { throw new Error('no'); } }), DEFAULT_SETTINGS);
  assert.equal(loadSettings(memory({ 'deadkey.settings.v1': '{"layout":"klingon","music":"yes"}' })).layout, 'qwerty');
});

test('changeSetting flips switches and cycles choices both ways', () => {
  let s = { ...DEFAULT_SETTINGS };
  s = changeSetting(s, 'music');
  assert.equal(s.music, !DEFAULT_SETTINGS.music);
  s = changeSetting(s, 'layout', 1);
  assert.equal(s.layout, 'azerty');
  s = changeSetting(s, 'layout', -1);
  s = changeSetting(s, 'layout', -1);
  assert.equal(s.layout, Object.keys(LAYOUTS).at(-1));
  for (const row of SETTING_ROWS) assert.ok(row.id in DEFAULT_SETTINGS && row.label);
});

test('layouts: home keys and fingers follow the physical position of each key', () => {
  setLayout('azerty');
  assert.equal(KEY_ROWS[1].slice(0, 4), 'QSDF');
  assert.equal(HOME_KEYS.lp, 'Q');
  assert.equal(fingerOf('A'), 'lp'); // top-left on AZERTY
  assert.equal(layoutLetter('A'), 'Q'); // a QWERTY "A" position holds Q on AZERTY
  setLayout('dvorak');
  assert.equal(HOME_KEYS.li, 'U');
  assert.equal(HOME_KEYS.ri, 'H');
  assert.equal(letters().length, 26);
  setLayout('qwerty');
  assert.equal(HOME_KEYS.li, 'F');
  assert.equal(fingerOf('J'), 'ri');
  for (const id of Object.keys(LAYOUTS)) {
    setLayout(id);
    assert.equal(new Set(letters()).size, 26, id);
  }
  setLayout('qwerty');
});

test('lessons and tips follow the layout and go back to QWERTY', () => {
  setLayout('dvorak');
  localizeLessons();
  assert.equal(LESSONS[0].focus, 'AOEU');
  assert.equal(LESSONS[0].tip, 'Rest your left fingers on A O E U.');
  assert.match(homeTips()[0], /A O E U and H T N S/);
  setLayout('qwerty');
  localizeLessons();
  assert.equal(LESSONS[0].focus, 'ASDF');
  assert.match(homeTips()[0], /A S D F and J K L ;/);
});

test('player name: letters only, at most 12; the text row is not toggled by changeSetting', async () => {
  const { cleanPlayerName } = await import('../src/core/settings.js');
  assert.equal(cleanPlayerName('Dan 1!sh'), 'Dansh');
  assert.equal(cleanPlayerName('abcdefghijklmnop'), 'abcdefghijkl');
  const s = { ...DEFAULT_SETTINGS, name: 'Dan' };
  assert.equal(changeSetting(s, 'name'), s);
  assert.equal(loadSettings(memory({ 'deadkey.settings.v1': '{"name":"<b>Al</b>"}' })).name, 'bAlb');
});
