// Every tuning number, colour and place in one place. The playfield is a fixed 1280x720
// logical area; the renderer scales it to the window, so no rule below depends on the
// screen size. All seven survey sites and the home station are named here, with what a
// scan of each one is worth and how long a scan takes.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** One mission lasts this long; when the clock hits zero the survey ends. */
export const MISSION_SECONDS = 150;

export const SHIP = {
  radius: 13,
  accel: 300,
  maxSpeed: 330,
  drag: 0.35,
  /** Fuel burned per second of thrust. Crossing the map costs roughly a third of a tank. */
  fuelBurn: 6.5,
  fuelMax: 100,
  /** Fuel per second while docked and refuelling at Meridian Station. */
  refuelRate: 22,
  /** Credits charged for each unit of fuel taken on at the station. */
  refuelPrice: 0.5,
  hullMax: 3,
  invulnerable: 1.6,
};

/** Distance from a site's centre inside which the scanner can lock on. */
export const SCAN_RANGE = 78;
/** How far from the station's centre the ship must be to dock and refuel. */
export const DOCK_RANGE = 64;

/** Meridian Station: home, the only place to refuel. */
export const STATION = { name: 'Meridian Station', x: 132, y: 360, radius: 26 };

/**
 * The seven survey sites. `value` is the credits a completed scan pays, `scan` the seconds
 * a scan takes while the ship holds still inside range, and `kind` picks the planet's look.
 * They are placed so the far, rich sites cost real fuel and real time to reach.
 */
export const SITES = [
  { name: 'Thalassa', kind: 'ocean', resource: 'Water Ice', value: 120, scan: 2.0, x: 330, y: 170, radius: 30 },
  { name: 'Hollow', kind: 'rock', resource: 'Nickel Ore', value: 90, scan: 1.6, x: 360, y: 560, radius: 22 },
  { name: 'Cinder', kind: 'volcanic', resource: 'Rare Metals', value: 160, scan: 2.4, x: 590, y: 120, radius: 26 },
  { name: 'Verdant', kind: 'garden', resource: 'Biosamples', value: 200, scan: 2.8, x: 640, y: 470, radius: 32 },
  { name: 'Zephyr', kind: 'gas', resource: 'Helium-3', value: 180, scan: 2.6, x: 880, y: 210, radius: 44 },
  { name: 'Aurora', kind: 'ice', resource: 'Sky Crystals', value: 150, scan: 2.2, x: 930, y: 560, radius: 28 },
  { name: 'Ember', kind: 'desert', resource: 'Old Relics', value: 240, scan: 3.0, x: 960, y: 380, radius: 30 },
];

/** Drifting rocks: how many, how big, how fast. A hit costs one hull and a shove. */
export const ASTEROIDS = { count: 7, minRadius: 10, maxRadius: 18, minSpeed: 8, maxSpeed: 22 };

/** Points: credits count as themselves, each discovery adds this, and time left pays this per second on a full survey. */
export const SCORE = { perDiscovery: 50, timeBonusPerSecond: 2 };

export const PALETTE = {
  backdrop: '#05070f',
  deepSpace: '#0a0e1e',
  nebulaA: '#1b2a52',
  nebulaB: '#3a1f4d',
  star: '#e8ecff',
  hud: '#0c1226',
  hudLine: '#26315a',
  text: '#eef1f5',
  muted: '#93a0c4',
  dim: '#5d6a94',
  fuel: '#4fc3f7',
  fuelLow: '#ff9f43',
  credits: '#f2c94c',
  data: '#7ee787',
  danger: '#e5534b',
  scanRing: '#7ee787',
  station: '#ffd166',
  ship: '#dfe8ff',
  flame: '#ffb347',
  panel: '#101830',
  panelEdge: '#2a3a6b',
  logNew: '#bfe9ff',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'starlight-survey.best';
