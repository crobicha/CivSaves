/**
 * civ5parser.test.mjs
 *
 * Node test suite for civ5parser.js.
 * No test-framework dependencies — uses Node's built-in assert module.
 *
 * Run:
 *   node civ5parser.test.mjs
 *
 * Expected save files (relative to this script):
 *   saves/Pachacuti_Salt_Dream.Civ5Save
 *   saves/Assyria.Civ5Save
 *   saves/Attila_SS1___ED___GLs.Civ5Save
 *   saves/Boudicca_SS___KSM.Civ5Save
 *   saves/Casimir_III_SS_Europe.Civ5Save
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseCiv5Save } from './civ5parser.js';

// ─── Tiny test runner ─────────────────────────────────────────────────────────

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`  ✓  ${name}`);
    passed++;
  } catch (err) {
    console.error(`  ✗  ${name}`);
    console.error(`     ${err.message}`);
    failed++;
  }
}

function describe(suite, fn) {
  console.log(`\n${suite}`);
  fn();
}

/** Load a save file and parse it, converting ArrayBuffer from Node Buffer. */
function load(filename) {
  const buf = readFileSync(`saves/${filename}`);
  return parseCiv5Save(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
}

/** Assert that an array of objects with .key properties contains the given key. */
function assertHasKey(arr, key, label) {
  assert.ok(
    arr.some(item => item.key === key),
    `${label}: expected key "${key}" in [${arr.map(i => i.key).join(', ')}]`
  );
}

/** Assert that an array of objects with .key properties does NOT contain the given key. */
function assertNotHasKey(arr, key, label) {
  assert.ok(
    !arr.some(item => item.key === key),
    `${label}: key "${key}" should not be present`
  );
}

// ─── Test: invalid input ──────────────────────────────────────────────────────

describe('Error handling', () => {
  test('throws on empty ArrayBuffer', () => {
    assert.throws(() => parseCiv5Save(new ArrayBuffer(16)), /not a valid civ5/i);
  });

  test('throws on non-save data', () => {
    const buf = new ArrayBuffer(32);
    new Uint8Array(buf).set([0x50, 0x4b, 0x03, 0x04]); // ZIP magic
    assert.throws(() => parseCiv5Save(buf), /not a valid civ5/i);
  });
});

// ─── Test: Pachacuti_Salt_Dream ───────────────────────────────────────────────

describe('Pachacuti_Salt_Dream.Civ5Save', () => {
  const m = load('Pachacuti_Salt_Dream.Civ5Save');

  test('version', () => assert.equal(m.version, '1.0.3.279 (403694)'));
  test('build',   () => assert.equal(m.build, '403694'));

  test('player name',         () => assert.equal(m.player.name, 'nahar'));
  test('player civilization', () => assert.equal(m.player.civilization, 'Inca'));
  test('player leader',       () => assert.equal(m.player.leader, 'Pachacuti'));
  test('player civKey',       () => assert.equal(m.player.civKey, 'CIVILIZATION_INCA'));
  test('player leaderKey',    () => assert.equal(m.player.leaderKey, 'LEADER_PACHACUTI'));

  test('difficulty',  () => assert.equal(m.settings.difficulty, 'Deity'));
  test('game speed',  () => assert.equal(m.settings.gameSpeed, 'Epic'));
  test('world size',  () => assert.equal(m.settings.worldSize, 'Standard'));
  test('map type',    () => assert.equal(m.settings.mapType, 'Pangaea'));
  test('start era',   () => assert.equal(m.settings.startEra, 'Ancient'));
  test('current era', () => assert.equal(m.settings.currentEra, 'Ancient'));

  test('AI civ count', () => assert.equal(m.aiCivilizations.length, 19));
  test('has Greece',   () => assertHasKey(m.aiCivilizations, 'CIVILIZATION_GREECE', 'aiCivs'));
  test('has Mongolia', () => assertHasKey(m.aiCivilizations, 'CIVILIZATION_MONGOL', 'aiCivs'));
  test('has Assyria',  () => assertHasKey(m.aiCivilizations, 'CIVILIZATION_ASSYRIA', 'aiCivs'));
  test('no player civ in AI list', () =>
    assertNotHasKey(m.aiCivilizations, 'CIVILIZATION_INCA', 'aiCivs'));
  test('no BARBARIAN in AI list', () =>
    assert.ok(!m.aiCivilizations.some(c => c.key.includes('BARBARIAN'))));
  test('no MINOR in AI list', () =>
    assert.ok(!m.aiCivilizations.some(c => c.key.includes('MINOR'))));

  test('city state count', () => assert.equal(m.cityStates.length, 10));
  test('has Belgrade',     () => assertHasKey(m.cityStates, 'MINOR_CIV_BELGRADE', 'cityStates'));
  test('has Lhasa',        () => assertHasKey(m.cityStates, 'MINOR_CIV_LHASA', 'cityStates'));
  test('city state display name', () =>
    assert.equal(m.cityStates.find(c => c.key === 'MINOR_CIV_QUEBEC_CITY').name, 'Quebec City'));

  test('game options include Pitboss', () =>
    assertHasKey(m.gameOptions, 'GAMEOPTION_PITBOSS', 'gameOptions'));
  test('game options include Raging Barbarians', () =>
    assertHasKey(m.gameOptions, 'GAMEOPTION_RAGING_BARBARIANS', 'gameOptions'));
  test('game option display name', () =>
    assert.equal(m.gameOptions.find(o => o.key === 'GAMEOPTION_QUICK_COMBAT').name, 'Quick Combat'));

  test('has BNW DLC',  () => assert.ok(m.dlc.includes('Brave New World')));
  test('has GaK DLC',  () => assert.ok(m.dlc.includes('Gods and Kings')));
  test('has Polynesia DLC', () => assert.ok(m.dlc.includes('Polynesia')));
});

// ─── Test: Assyria ────────────────────────────────────────────────────────────

describe('Assyria.Civ5Save', () => {
  const m = load('Assyria.Civ5Save');

  test('version', () => assert.equal(m.version, '1.0.3.279 (403694)'));

  // No player name stored in this save
  test('player name empty', () => assert.equal(m.player.name, ''));
  test('player civilization', () => assert.equal(m.player.civilization, 'Assyria'));
  test('player leader',       () => assert.equal(m.player.leader, 'Ashurbanipal'));
  test('player civKey',       () => assert.equal(m.player.civKey, 'CIVILIZATION_ASSYRIA'));
  test('player leaderKey',    () => assert.equal(m.player.leaderKey, 'LEADER_ASHURBANIPAL'));

  test('difficulty',  () => assert.equal(m.settings.difficulty, 'Deity'));
  test('game speed',  () => assert.equal(m.settings.gameSpeed, 'Quick'));
  test('world size',  () => assert.equal(m.settings.worldSize, 'Small'));
  test('map type',    () => assert.equal(m.settings.mapType, 'PangaeaPlus'));
  test('start era',   () => assert.equal(m.settings.startEra, 'Ancient'));
  test('current era', () => assert.equal(m.settings.currentEra, 'Ancient'));

  test('AI civ count', () => assert.equal(m.aiCivilizations.length, 21));
  test('has Polynesia',  () => assertHasKey(m.aiCivilizations, 'CIVILIZATION_POLYNESIA', 'aiCivs'));
  test('has Shoshone',   () => assertHasKey(m.aiCivilizations, 'CIVILIZATION_SHOSHONE', 'aiCivs'));
  test('has Huns',       () => assertHasKey(m.aiCivilizations, 'CIVILIZATION_HUNS', 'aiCivs'));
  test('has Venice',     () => assertHasKey(m.aiCivilizations, 'CIVILIZATION_VENICE', 'aiCivs'));
  test('has Maya',       () => assertHasKey(m.aiCivilizations, 'CIVILIZATION_MAYA', 'aiCivs'));
  test('no player civ in AI list', () =>
    assertNotHasKey(m.aiCivilizations, 'CIVILIZATION_ASSYRIA', 'aiCivs'));

  test('city state count', () => assert.equal(m.cityStates.length, 12));
  test('has Melbourne',    () => assertHasKey(m.cityStates, 'MINOR_CIV_MELBOURNE', 'cityStates'));
  test('has Budapest',     () => assertHasKey(m.cityStates, 'MINOR_CIV_BUDAPEST', 'cityStates'));
  test('has Kathmandu',    () => assertHasKey(m.cityStates, 'MINOR_CIV_KATHMANDU', 'cityStates'));

  test('game options include Quick Combat',  () =>
    assertHasKey(m.gameOptions, 'GAMEOPTION_QUICK_COMBAT', 'gameOptions'));
  test('game options include Simultaneous Turns', () =>
    assertHasKey(m.gameOptions, 'GAMEOPTION_SIMULTANEOUS_TURNS', 'gameOptions'));
  // Assyria save does NOT have policy/promotion saving options
  test('no policy saving option', () =>
    assertNotHasKey(m.gameOptions, 'GAMEOPTION_POLICY_SAVING', 'gameOptions'));
  test('no raging barbarians option', () =>
    assertNotHasKey(m.gameOptions, 'GAMEOPTION_RAGING_BARBARIANS', 'gameOptions'));
});

// ─── Test: Attila_SS1___ED___GLs ─────────────────────────────────────────────

describe('Attila_SS1___ED___GLs.Civ5Save', () => {
  const m = load('Attila_SS1___ED___GLs.Civ5Save');

  test('player name empty', () => assert.equal(m.player.name, ''));
  test('player civilization', () => assert.equal(m.player.civilization, 'Huns'));
  test('player leader',       () => assert.equal(m.player.leader, 'Attila'));
  test('player civKey',       () => assert.equal(m.player.civKey, 'CIVILIZATION_HUNS'));
  test('player leaderKey',    () => assert.equal(m.player.leaderKey, 'LEADER_ATTILA'));

  test('difficulty',  () => assert.equal(m.settings.difficulty, 'Deity'));
  test('game speed',  () => assert.equal(m.settings.gameSpeed, 'Epic'));
  test('world size',  () => assert.equal(m.settings.worldSize, 'Standard'));
  test('map type',    () => assert.equal(m.settings.mapType, 'Pangaea'));
  test('start era',   () => assert.equal(m.settings.startEra, 'Ancient'));
  test('current era', () => assert.equal(m.settings.currentEra, 'Ancient'));

  test('AI civ count', () => assert.equal(m.aiCivilizations.length, 19));
  test('has Babylon',   () => assertHasKey(m.aiCivilizations, 'CIVILIZATION_BABYLON', 'aiCivs'));
  test('has Celts',     () => assertHasKey(m.aiCivilizations, 'CIVILIZATION_CELTS', 'aiCivs'));
  test('has Portugal',  () => assertHasKey(m.aiCivilizations, 'CIVILIZATION_PORTUGAL', 'aiCivs'));
  test('no player civ in AI list', () =>
    assertNotHasKey(m.aiCivilizations, 'CIVILIZATION_HUNS', 'aiCivs'));

  test('city state count', () => assert.equal(m.cityStates.length, 10));
  test('has Bogota',       () => assertHasKey(m.cityStates, 'MINOR_CIV_BOGOTA', 'cityStates'));
  test('has Cahokia',      () => assertHasKey(m.cityStates, 'MINOR_CIV_CAHOKIA', 'cityStates'));
  test('has Wittenberg',   () => assertHasKey(m.cityStates, 'MINOR_CIV_WITTENBERG', 'cityStates'));

  test('has Raging Barbarians', () =>
    assertHasKey(m.gameOptions, 'GAMEOPTION_RAGING_BARBARIANS', 'gameOptions'));
  test('has Random Personalities', () =>
    assertHasKey(m.gameOptions, 'GAMEOPTION_RANDOM_PERSONALITIES', 'gameOptions'));
});

// ─── Test: Boudicca_SS___KSM ──────────────────────────────────────────────────

describe('Boudicca_SS___KSM.Civ5Save', () => {
  const m = load('Boudicca_SS___KSM.Civ5Save');

  test('player name',         () => assert.equal(m.player.name, 'nahar'));
  test('player civilization', () => assert.equal(m.player.civilization, 'Celts'));
  test('player leader',       () => assert.equal(m.player.leader, 'Boudicca'));
  test('player civKey',       () => assert.equal(m.player.civKey, 'CIVILIZATION_CELTS'));
  test('player leaderKey',    () => assert.equal(m.player.leaderKey, 'LEADER_BOUDICCA'));

  test('difficulty',  () => assert.equal(m.settings.difficulty, 'Deity'));
  test('game speed',  () => assert.equal(m.settings.gameSpeed, 'Epic'));
  test('world size',  () => assert.equal(m.settings.worldSize, 'Standard'));
  test('map type',    () => assert.equal(m.settings.mapType, 'Pangaea'));

  test('AI civ count', () => assert.equal(m.aiCivilizations.length, 19));
  test('has Byzantium', () => assertHasKey(m.aiCivilizations, 'CIVILIZATION_BYZANTIUM', 'aiCivs'));
  test('has Austria',   () => assertHasKey(m.aiCivilizations, 'CIVILIZATION_AUSTRIA', 'aiCivs'));
  test('has Korea',     () => assertHasKey(m.aiCivilizations, 'CIVILIZATION_KOREA', 'aiCivs'));
  test('has Venice',    () => assertHasKey(m.aiCivilizations, 'CIVILIZATION_VENICE', 'aiCivs'));
  test('no player civ in AI list', () =>
    assertNotHasKey(m.aiCivilizations, 'CIVILIZATION_CELTS', 'aiCivs'));

  test('city state count',    () => assert.equal(m.cityStates.length, 8));
  test('has Sidon',           () => assertHasKey(m.cityStates, 'MINOR_CIV_SIDON', 'cityStates'));
  test('has Vatican City',    () => assertHasKey(m.cityStates, 'MINOR_CIV_VATICAN_CITY', 'cityStates'));
  test('has Riga',            () => assertHasKey(m.cityStates, 'MINOR_CIV_RIGA', 'cityStates'));
  test('Vatican City display name', () =>
    assert.equal(m.cityStates.find(c => c.key === 'MINOR_CIV_VATICAN_CITY').name, 'Vatican City'));

  test('has Policy Saving',  () =>
    assertHasKey(m.gameOptions, 'GAMEOPTION_POLICY_SAVING', 'gameOptions'));
  test('has No Start Bias',  () =>
    assertHasKey(m.gameOptions, 'GAMEOPTION_DISABLE_START_BIAS', 'gameOptions'));

  test('has BNW DLC', () => assert.ok(m.dlc.includes('Brave New World')));
  test('has Spain and Inca DLC', () => assert.ok(m.dlc.includes('Spain and Inca')));
});

// ─── Test: Casimir_III_SS_Europe ─────────────────────────────────────────────

describe('Casimir_III_SS_Europe.Civ5Save', () => {
  const m = load('Casimir_III_SS_Europe.Civ5Save');

  test('player name',         () => assert.equal(m.player.name, 'nahar'));
  test('player civilization', () => assert.equal(m.player.civilization, 'Poland'));
  test('player leader',       () => assert.equal(m.player.leader, 'Casimir III'));
  test('player civKey',       () => assert.equal(m.player.civKey, 'CIVILIZATION_POLAND'));
  test('player leaderKey',    () => assert.equal(m.player.leaderKey, 'LEADER_CASIMIR'));

  test('difficulty',  () => assert.equal(m.settings.difficulty, 'Deity'));
  test('game speed',  () => assert.equal(m.settings.gameSpeed, 'Epic'));
  test('world size',  () => assert.equal(m.settings.worldSize, 'Standard'));
  test('map type',    () => assert.equal(m.settings.mapType, 'Pangaea'));
  test('start era',   () => assert.equal(m.settings.startEra, 'Ancient'));
  test('current era', () => assert.equal(m.settings.currentEra, 'Ancient'));

  test('AI civ count', () => assert.equal(m.aiCivilizations.length, 19));
  test('has Germany',      () => assertHasKey(m.aiCivilizations, 'CIVILIZATION_GERMANY', 'aiCivs'));
  test('has Russia',       () => assertHasKey(m.aiCivilizations, 'CIVILIZATION_RUSSIA', 'aiCivs'));
  test('has Huns',         () => assertHasKey(m.aiCivilizations, 'CIVILIZATION_HUNS', 'aiCivs'));
  test('has Netherlands',  () => assertHasKey(m.aiCivilizations, 'CIVILIZATION_NETHERLANDS', 'aiCivs'));
  test('no player civ in AI list', () =>
    assertNotHasKey(m.aiCivilizations, 'CIVILIZATION_POLAND', 'aiCivs'));

  test('city state count', () => assert.equal(m.cityStates.length, 10));
  test('has Wellington',   () => assertHasKey(m.cityStates, 'MINOR_CIV_WELLINGTON', 'cityStates'));
  test('has Hong Kong',    () => assertHasKey(m.cityStates, 'MINOR_CIV_HONG_KONG', 'cityStates'));
  test('has Zanzibar',     () => assertHasKey(m.cityStates, 'MINOR_CIV_ZANZIBAR', 'cityStates'));
  test('has Ormus',        () => assertHasKey(m.cityStates, 'MINOR_CIV_ORMUS', 'cityStates'));
  test('Hong Kong display name', () =>
    assert.equal(m.cityStates.find(c => c.key === 'MINOR_CIV_HONG_KONG').name, 'Hong Kong'));

  test('game options count', () => assert.equal(m.gameOptions.length, 10));
  test('has Dynamic Turns',  () =>
    assertHasKey(m.gameOptions, 'GAMEOPTION_DYNAMIC_TURNS', 'gameOptions'));
  test('Pitboss display name', () =>
    assert.equal(m.gameOptions.find(o => o.key === 'GAMEOPTION_PITBOSS').name, 'Pitboss'));

  test('has BNW DLC',   () => assert.ok(m.dlc.includes('Brave New World')));
  test('has Korea DLC', () => assert.ok(m.dlc.includes('Korea')));
  test('DLC count',     () => assert.equal(m.dlc.length, 16));
});

// ─── Cross-file invariants ────────────────────────────────────────────────────

describe('Cross-file invariants', () => {
  const files = [
    'Pachacuti_Salt_Dream.Civ5Save',
    'Assyria.Civ5Save',
    'Attila_SS1___ED___GLs.Civ5Save',
    'Boudicca_SS___KSM.Civ5Save',
    'Casimir_III_SS_Europe.Civ5Save',
  ];

  for (const file of files) {
    const m = load(file);
    const label = file.replace('.Civ5Save', '');

    test(`${label}: version is 1.0.3.279`, () => assert.equal(m.version, '1.0.3.279 (403694)'));
    test(`${label}: difficulty is Deity`, () => assert.equal(m.settings.difficulty, 'Deity'));
    test(`${label}: player civ not in AI list`, () =>
      assertNotHasKey(m.aiCivilizations, m.player.civKey, `${label} aiCivs`));
    test(`${label}: no BARBARIAN in AI civs`, () =>
      assert.ok(!m.aiCivilizations.some(c => c.key.includes('BARBARIAN'))));
    test(`${label}: no MINOR_CIV in AI civs`, () =>
      assert.ok(!m.aiCivilizations.some(c => c.key.includes('MINOR'))));
    test(`${label}: all AI civs have display names`, () =>
      assert.ok(m.aiCivilizations.every(c => c.name && c.name.length > 0)));
    test(`${label}: all city states have display names`, () =>
      assert.ok(m.cityStates.every(c => c.name && c.name.length > 0)));
    test(`${label}: has full DLC set`, () => {
      assert.ok(m.dlc.includes('Brave New World'));
      assert.ok(m.dlc.includes('Gods and Kings'));
    });
  }
});

// ─── Summary ──────────────────────────────────────────────────────────────────

const total = passed + failed;
console.log(`\n${'─'.repeat(50)}`);
console.log(`${passed}/${total} tests passed${failed > 0 ? ` — ${failed} FAILED` : ' ✓'}`);
if (failed > 0) process.exit(1);
