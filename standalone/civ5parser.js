/**
 * civ5parser.js
 * Parses metadata from Civilization V save files (.Civ5Save)
 * Runs entirely client-side — no upload, no server.
 *
 * Usage:
 *   import { parseCiv5Save } from './civ5parser.js';
 *   const metadata = parseCiv5Save(arrayBuffer);
 */

// ─── Display-name lookup tables ───────────────────────────────────────────────

export const CIV_NAMES = {
  CIVILIZATION_AMERICA: 'America',       CIVILIZATION_ARABIA: 'Arabia',
  CIVILIZATION_ASSYRIA: 'Assyria',       CIVILIZATION_AUSTRIA: 'Austria',
  CIVILIZATION_AZTEC: 'Aztec',           CIVILIZATION_BABYLON: 'Babylon',
  CIVILIZATION_BRAZIL: 'Brazil',         CIVILIZATION_BYZANTIUM: 'Byzantium',
  CIVILIZATION_CARTHAGE: 'Carthage',     CIVILIZATION_CELTS: 'Celts',
  CIVILIZATION_CHINA: 'China',           CIVILIZATION_DENMARK: 'Denmark',
  CIVILIZATION_EGYPT: 'Egypt',           CIVILIZATION_ENGLAND: 'England',
  CIVILIZATION_ETHIOPIA: 'Ethiopia',     CIVILIZATION_FRANCE: 'France',
  CIVILIZATION_GERMANY: 'Germany',       CIVILIZATION_GREECE: 'Greece',
  CIVILIZATION_HUNNIC: 'Huns',           CIVILIZATION_HUNS: 'Huns',
  CIVILIZATION_INCA: 'Inca',             CIVILIZATION_INDIA: 'India',
  CIVILIZATION_INDONESIA: 'Indonesia',   CIVILIZATION_IROQUOIS: 'Iroquois',
  CIVILIZATION_JAPAN: 'Japan',           CIVILIZATION_KOREA: 'Korea',
  CIVILIZATION_MAYA: 'Maya',             CIVILIZATION_MONGOL: 'Mongolia',
  CIVILIZATION_MOROCCO: 'Morocco',       CIVILIZATION_NETHERLANDS: 'Netherlands',
  CIVILIZATION_OTTOMAN: 'Ottomans',      CIVILIZATION_PERSIA: 'Persia',
  CIVILIZATION_POLAND: 'Poland',         CIVILIZATION_POLYNESIA: 'Polynesia',
  CIVILIZATION_PORTUGAL: 'Portugal',     CIVILIZATION_ROME: 'Rome',
  CIVILIZATION_RUSSIA: 'Russia',         CIVILIZATION_SHOSHONE: 'Shoshone',
  CIVILIZATION_SIAM: 'Siam',             CIVILIZATION_SONGHAI: 'Songhai',
  CIVILIZATION_SPAIN: 'Spain',           CIVILIZATION_SWEDEN: 'Sweden',
  CIVILIZATION_VENICE: 'Venice',         CIVILIZATION_ZULU: 'Zulu',
};

export const LEADER_NAMES = {
  LEADER_ALEXANDER: 'Alexander',           LEADER_AHMAD_ALMANSUR: 'Ahmad al-Mansur',
  LEADER_ASHURBANIPAL: 'Ashurbanipal',     LEADER_ASKIA: 'Askia',
  LEADER_ATTILA: 'Attila',                 LEADER_AUGUSTUS: 'Augustus Caesar',
  LEADER_BISMARCK: 'Bismarck',             LEADER_BOUDICCA: 'Boudicca',
  LEADER_CASIMIR: 'Casimir III',           LEADER_CATHERINE: 'Catherine',
  LEADER_DARIUS: 'Darius I',               LEADER_DIDO: 'Dido',
  LEADER_ELIZABETH: 'Elizabeth',           LEADER_ENRICO_DANDOLO: 'Enrico Dandolo',
  LEADER_FRANZ_JOSEPH: 'Maria Theresa',    LEADER_GAJAH_MADA: 'Gajah Mada',
  LEADER_GANDHI: 'Gandhi',                 LEADER_GENGHIS_KHAN: 'Genghis Khan',
  LEADER_GUSTAVUS_ADOLPHUS: 'Gustavus Adolphus',
  LEADER_HARUN_AL_RASHID: 'Harun al-Rashid',
  LEADER_HIAWATHA: 'Hiawatha',             LEADER_ISABELLA: 'Isabella',
  LEADER_KAMEHAMEHA: 'Kamehameha',         LEADER_MARIA: 'Maria Theresa',
  LEADER_MARIA_I: 'Maria I',               LEADER_MONTEZUMA: 'Montezuma',
  LEADER_NAPOLEON: 'Napoleon',             LEADER_NEBUCHADNEZZAR: 'Nebuchadnezzar II',
  LEADER_ODA_NOBUNAGA: 'Oda Nobunaga',     LEADER_PACHACUTI: 'Pachacuti',
  LEADER_PACAL: 'Pacal',                   LEADER_PEDRO: 'Pedro II',
  LEADER_POCATELLO: 'Pocatello',           LEADER_RAMESSES: 'Ramesses II',
  LEADER_RAMKHAMHAENG: 'Ramkhamhaeng',     LEADER_SEJONG: 'Sejong',
  LEADER_SELASSIE: 'Haile Selassie',       LEADER_SHAKA: 'Shaka',
  LEADER_SULEIMAN: 'Suleiman',             LEADER_THEODORA: 'Theodora',
  LEADER_WASHINGTON: 'George Washington',  LEADER_WILLIAM: 'William',
  LEADER_WU_ZETIAN: 'Wu Zetian',
};

export const DIFFICULTY_NAMES = {
  HANDICAP_SETTLER: 'Settler',   HANDICAP_CHIEFTAIN: 'Chieftain',
  HANDICAP_WARLORD: 'Warlord',   HANDICAP_PRINCE: 'Prince',
  HANDICAP_KING: 'King',         HANDICAP_EMPEROR: 'Emperor',
  HANDICAP_IMMORTAL: 'Immortal', HANDICAP_DEITY: 'Deity',
};

export const ERA_NAMES = {
  ERA_ANCIENT: 'Ancient',       ERA_CLASSICAL: 'Classical',
  ERA_MEDIEVAL: 'Medieval',     ERA_RENAISSANCE: 'Renaissance',
  ERA_INDUSTRIAL: 'Industrial', ERA_MODERN: 'Modern',
  ERA_ATOMIC: 'Atomic',         ERA_INFORMATION: 'Information',
  ERA_FUTURE: 'Future',
};

export const SPEED_NAMES = {
  GAMESPEED_QUICK: 'Quick',   GAMESPEED_STANDARD: 'Standard',
  GAMESPEED_EPIC: 'Epic',     GAMESPEED_MARATHON: 'Marathon',
};

export const SIZE_NAMES = {
  WORLDSIZE_DUEL: 'Duel',     WORLDSIZE_TINY: 'Tiny',
  WORLDSIZE_SMALL: 'Small',   WORLDSIZE_STANDARD: 'Standard',
  WORLDSIZE_LARGE: 'Large',   WORLDSIZE_HUGE: 'Huge',
};

export const OPTION_NAMES = {
  GAMEOPTION_QUICK_COMBAT: 'Quick Combat',
  GAMEOPTION_QUICK_MOVEMENT: 'Quick Movement',
  GAMEOPTION_POLICY_SAVING: 'Policy Saving',
  GAMEOPTION_PROMOTION_SAVING: 'Promotion Saving',
  GAMEOPTION_DISABLE_START_BIAS: 'No Start Bias',
  GAMEOPTION_RANDOM_PERSONALITIES: 'Random Personalities',
  GAMEOPTION_RAGING_BARBARIANS: 'Raging Barbarians',
  GAMEOPTION_NO_BARBARIANS: 'No Barbarians',
  GAMEOPTION_SIMULTANEOUS_TURNS: 'Simultaneous Turns',
  GAMEOPTION_DYNAMIC_TURNS: 'Dynamic Turns',
  GAMEOPTION_PITBOSS: 'Pitboss',
  GAMEOPTION_COMPLETE_KILLS: 'Complete Kills',
  GAMEOPTION_NO_CITY_RAZING: 'No City Razing',
  GAMEOPTION_ONE_CITY_CHALLENGE: 'One City Challenge',
  GAMEOPTION_NO_ESPIONAGE: 'No Espionage',
  GAMEOPTION_NO_RELIGION: 'No Religion',
};

export const KNOWN_DLC = [
  'Gods and Kings', 'Brave New World', 'Spain and Inca',
  'Polynesia', 'Denmark', 'Korea', 'Mongolia', 'Babylon',
  'Ancient Wonders', 'Civilization 5 Complete', 'Upgrade 1',
  'DLC_SP_Maps', 'DLC_SP_Maps_2', 'DLC_SP_Maps_3',
  'Expansion - Gods and Kings', 'Expansion - Brave New World',
];

// ─── Core parser ──────────────────────────────────────────────────────────────

/**
 * Parse a Civ5 save file.
 * @param {ArrayBuffer} buffer  Raw bytes from a .Civ5Save file
 * @returns {Object}            Structured metadata object
 * @throws {Error}              If the file is not a valid Civ5 save
 */
export function parseCiv5Save(buffer) {
  const bytes = new Uint8Array(buffer);
  const view  = new DataView(buffer);
  const dec   = new TextDecoder('latin1');

  if (dec.decode(bytes.slice(0, 4)) !== 'CIV5') {
    throw new Error('Not a valid Civ5 save file (missing CIV5 magic)');
  }

  let pos = 4;

  function u32() {
    const v = view.getUint32(pos, true);
    pos += 4;
    return v;
  }

  function str() {
    const len = u32();
    if (len === 0) return '';
    if (len > 4096) throw new Error(`Suspicious string length ${len} at 0x${(pos - 4).toString(16)}`);
    const s = dec.decode(bytes.slice(pos, pos + len));
    pos += len;
    return s;
  }

  u32();                 // header marker (always 8)
  const version = str();
  const build   = str();

  // 5-byte gap between build string and civilization block; seekToPrefix handles it
  pos = seekToPrefix(bytes, view, pos, 'CIVILIZATION_', 12);

  const civilization = str();
  const difficulty   = str();
  const startEra     = str();
  const currentEra   = str();
  const gameSpeed    = str();
  const worldSize    = str();
  const mapScript    = str();

  const allCivs    = scanForPrefix(bytes, view, dec, 'CIVILIZATION_');
  const allLeaders = scanForPrefix(bytes, view, dec, 'LEADER_');
  const allOptions = scanForPrefix(bytes, view, dec, 'GAMEOPTION_');
  const allCS      = scanForPrefix(bytes, view, dec, 'MINOR_CIV_');

  const playerCiv    = civilization;
  const playerLeader = allLeaders.find(l => !l.includes('BARBARIAN')) ?? '';
  const aiCivs       = dedup(allCivs).filter(s => s !== playerCiv && !s.includes('MINOR') && !s.includes('BARBARIAN'));
  const cityStates   = dedup(allCS);
  const gameOptions  = dedup(allOptions);
  const playerName   = extractPlayerName(bytes, view, dec);
  const dlc          = extractDLC(bytes);
  const mapType      = mapScript.replace(/.*[\\\/]/, '').replace(/\.lua$/i, '') || mapScript;

  return {
    version,
    build,
    player: {
      name:         playerName,
      civilization: lookup(CIV_NAMES, civilization),
      leader:       lookup(LEADER_NAMES, playerLeader),
      civKey:       civilization,
      leaderKey:    playerLeader,
    },
    settings: {
      difficulty: lookup(DIFFICULTY_NAMES, difficulty),
      gameSpeed:  lookup(SPEED_NAMES,  gameSpeed),
      worldSize:  lookup(SIZE_NAMES,   worldSize),
      mapType,
      startEra:   lookup(ERA_NAMES, startEra),
      currentEra: lookup(ERA_NAMES, currentEra),
    },
    aiCivilizations: aiCivs.map(k => ({ key: k, name: lookup(CIV_NAMES, k) })),
    cityStates:      cityStates.map(k => ({ key: k, name: prettifyCityState(k) })),
    gameOptions:     gameOptions.map(k => ({ key: k, name: lookup(OPTION_NAMES, k, prettifyKey(k)) })),
    dlc,
    raw: { civilization, difficulty, startEra, currentEra, gameSpeed, worldSize, mapScript },
  };
}

// ─── Internal helpers ─────────────────────────────────────────────────────────

function seekToPrefix(bytes, view, pos, prefix, maxSkip = 16) {
  const pb = [...prefix].map(c => c.charCodeAt(0));
  for (let skip = 0; skip <= maxSkip; skip++) {
    const p = pos + skip;
    const len = view.getUint32(p, true);
    if (len >= prefix.length && len < 256) {
      let match = true;
      for (let j = 0; j < pb.length; j++) {
        if (bytes[p + 4 + j] !== pb[j]) { match = false; break; }
      }
      if (match) return p;
    }
  }
  return pos;
}

function scanForPrefix(bytes, view, dec, prefix) {
  const pb  = [...prefix].map(c => c.charCodeAt(0));
  const out = [];
  let i = 4;
  while (i < bytes.length - prefix.length - 8) {
    let match = true;
    for (let j = 0; j < pb.length; j++) {
      if (bytes[i + j] !== pb[j]) { match = false; break; }
    }
    if (match && i >= 4) {
      const len = view.getUint32(i - 4, true);
      if (len >= prefix.length && len < 256) {
        const s = dec.decode(bytes.slice(i, i + len));
        if (/^[\x20-\x7E]+$/.test(s)) {
          out.push(s);
          i += len;
          continue;
        }
      }
    }
    i++;
  }
  return out;
}

/**
 * Extract the human player's username.
 *
 * Observed binary layout (consistent across all tested saves):
 *   [offset of last LEADER_* string end]
 *   +0  : uint32=6, then 6×0x00          (fixed empty slot / "Player 1" stub)
 *   +10 : 6×0x00                          (fixed padding)
 *   +16 : uint32 len, then player name    (len=0 means no name stored)
 */
function extractPlayerName(bytes, view, dec) {
  const LEADER = [...'LEADER_'].map(c => c.charCodeAt(0));
  let lastLeaderEnd = -1;

  for (let i = 4; i < bytes.length - 10; i++) {
    let m = true;
    for (let j = 0; j < LEADER.length; j++) {
      if (bytes[i + j] !== LEADER[j]) { m = false; break; }
    }
    if (m && i >= 4) {
      const len = view.getUint32(i - 4, true);
      if (len >= 7 && len < 100) lastLeaderEnd = i - 4 + 4 + len;
    }
  }

  if (lastLeaderEnd < 0) return '';

  const namePos = lastLeaderEnd + 16;
  if (namePos + 4 >= bytes.length) return '';

  const nameLen = view.getUint32(namePos, true);
  if (nameLen === 0 || nameLen >= 64) return '';

  const name = dec.decode(bytes.slice(namePos + 4, namePos + 4 + nameLen));
  if (/^[\x20-\x7E]+$/.test(name) && !/^[A-Z_]{4,}$/.test(name)) return name;
  return '';
}

function extractDLC(bytes) {
  return KNOWN_DLC.filter(dlc => {
    const needle = [...dlc].map(c => c.charCodeAt(0));
    for (let i = 4; i < bytes.length - needle.length; i++) {
      let m = true;
      for (let j = 0; j < needle.length; j++) {
        if (bytes[i + j] !== needle[j]) { m = false; break; }
      }
      if (m) return true;
    }
    return false;
  });
}

export function lookup(map, key, fallback) {
  return map[key] ?? fallback ?? prettifyKey(key);
}

export function prettifyKey(key) {
  return (key ?? '')
    .replace(/^[A-Z]+_/, '')
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, c => c.toUpperCase());
}

export function prettifyCityState(key) {
  return key
    .replace(/^MINOR_CIV_/, '')
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, c => c.toUpperCase());
}

function dedup(arr) {
  return [...new Set(arr)];
}
