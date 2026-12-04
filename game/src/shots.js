// The screenshot scenes behind ?shot=start|play|scan|end. Each one plays the real rules
// forward from a fresh world for a fixed time, steered by a simple autopilot (fly toward
// the nearest unscanned site, hold still to scan, detour to the station when fuel runs
// low), so the frame is what a real game looks like and the same seed always gives the
// same frame.

import { SCAN_RANGE, SHIP, STATION, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 20;
const END_LIMIT_SECONDS = 600;

/**
 * Whether the autopilot is committed to a refuel run. It latches on when the tank
 * drops below 35 and only latches off at 90, so the ship never yo-yos between the
 * station and the next site on a half tank. Reset for every staged scene.
 */
let refuelLatch = false;

/**
 * Steer the ship: chase the nearest unscanned site, or the station while the refuel
 * latch is on. Desired velocity points at the target and slows near it; thrust is
 * the difference between that and the current velocity, so the ship brakes instead
 * of overshooting.
 */
function autopilot(state) {
  const ship = state.ship;
  if (ship.fuel < 35) refuelLatch = true;
  else if (ship.fuel >= 90) refuelLatch = false;
  let target = null;
  let isStation = false;
  if (refuelLatch) {
    target = STATION;
    isStation = true;
  } else {
    let best = Infinity;
    for (const site of state.sites) {
      if (site.scanned) continue;
      const d = Math.hypot(site.x - ship.x, site.y - ship.y);
      if (d < best) {
        best = d;
        target = site;
      }
    }
  }
  if (target === null) return { x: 0, y: 0, scanning: false, refuelling: false };
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy);
  const stopDist = isStation ? 24 : target.radius + SCAN_RANGE * 0.5;
  if (dist < stopDist) {
    if (isStation) return { x: 0, y: 0, scanning: false, refuelling: ship.fuel < 95 };
    // Hold still while scanning: brake to a stop so the ship does not drift out of
    // range halfway through a scan.
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed < 15) return { x: 0, y: 0, scanning: true, refuelling: false };
    return { x: -ship.vx / speed, y: -ship.vy / speed, scanning: true, refuelling: false };
  }
  const desiredSpeed = Math.min(SHIP.maxSpeed, dist * 1.5);
  let steerX = (dx / dist) * desiredSpeed - ship.vx;
  let steerY = (dy / dist) * desiredSpeed - ship.vy;
  // Steer around nearby rocks: a rock close ahead pushes the nose sideways, so the
  // autopilot flies like a careful pilot instead of ramming the field.
  for (const rock of state.asteroids) {
    const rx = ship.x - rock.x;
    const ry = ship.y - rock.y;
    const rDist = Math.hypot(rx, ry);
    const avoid = 130;
    if (rDist < avoid && rDist > 0) {
      const push = ((avoid - rDist) / avoid) * 320;
      steerX += (rx / rDist) * push;
      steerY += (ry / rDist) * push;
    }
  }
  const len = Math.hypot(steerX, steerY);
  if (len < 20) return { x: 0, y: 0, scanning: false, refuelling: false };
  return { x: steerX / len, y: steerY / len, scanning: false, refuelling: false };
}

/**
 * Set `world` to the named scene (start, play, scan or end; any other name is start) and
 * return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  refuelLatch = false;
  if (name !== 'play' && name !== 'scan' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, { x: 0, y: 0 }, false, false, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'scan') {
    // Fly until a scan is well under way, then freeze mid-scan with the ring filling.
    for (let index = 0; index < 600 * 60; index += 1) {
      const pilot = autopilot(world.state);
      world.step(STEP, { x: pilot.x, y: pilot.y }, pilot.scanning, pilot.refuelling, false);
      if (world.state.scan.site !== null && world.state.scan.progress >= 0.6) break;
      if (world.state.over) break;
    }
    return { screen: SCREEN_PLAY, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  for (let index = 0; index < limit / STEP; index += 1) {
    const pilot = autopilot(world.state);
    if (world.step(STEP, { x: pilot.x, y: pilot.y }, pilot.scanning, pilot.refuelling, false) & EVENT_OVER) break;
  }
  const over = world.state.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
