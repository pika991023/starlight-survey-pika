// The star map: the background stars and nebulae, the drifting asteroids, and the
// discovery log. The map itself (sites and station) lives in config.js; this file owns
// everything the seed places and everything the survey writes down.

import { ASTEROIDS, FIELD, SITES } from './config.js';

/** How many background stars, and how many soft nebula blobs behind them. */
const STAR_COUNT = 190;
const NEBULA_COUNT = 5;

export function createStarMap(random) {
  const stars = [];
  for (let i = 0; i < STAR_COUNT; i += 1) {
    stars.push({
      x: random() * FIELD.width,
      y: random() * FIELD.height,
      radius: 0.6 + random() * 1.5,
      twinkle: random() * Math.PI * 2,
      speed: 0.4 + random() * 1.4,
    });
  }
  const nebulae = [];
  for (let i = 0; i < NEBULA_COUNT; i += 1) {
    nebulae.push({
      x: random() * FIELD.width,
      y: random() * FIELD.height,
      radius: 130 + random() * 190,
      hue: i % 2 === 0 ? 0 : 1,
    });
  }
  const asteroids = [];
  for (let i = 0; i < ASTEROIDS.count; i += 1) {
    const angle = random() * Math.PI * 2;
    const speed = ASTEROIDS.minSpeed + random() * (ASTEROIDS.maxSpeed - ASTEROIDS.minSpeed);
    asteroids.push({
      x: 200 + random() * (FIELD.width - 400),
      y: 80 + random() * (FIELD.height - 160),
      radius: ASTEROIDS.minRadius + random() * (ASTEROIDS.maxRadius - ASTEROIDS.minRadius),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      spin: (random() - 0.5) * 1.6,
      rotation: random() * Math.PI * 2,
      seed: random() * 100,
    });
  }
  return { stars, nebulae, asteroids };
}

/** A site is too close to another site or to the station when their circles overlap. */
export function siteAt(x, y, range) {
  for (const site of SITES) {
    const dx = x - site.x;
    const dy = y - site.y;
    if (dx * dx + dy * dy < (site.radius + range) * (site.radius + range)) return site;
  }
  return null;
}

/**
 * The discovery log: every completed scan and every notable event, newest first, each
 * stamped with the mission clock. The renderer shows the newest few; the world keeps all.
 */
export function createDiscoveryLog() {
  const entries = [];
  return {
    entries,
    add(clock, text, kind) {
      entries.unshift({ clock, text, kind: kind ?? 'info' });
      if (entries.length > 40) entries.length = 40;
    },
  };
}
