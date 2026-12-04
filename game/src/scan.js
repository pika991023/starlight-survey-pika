// Scanning and refuelling: the two slow actions that make the survey a set of choices.
// A scan only progresses while the ship holds inside a site's range; drift out and the
// progress fades. Refuelling only happens docked at the station, and it costs credits,
// so every tank is bought with what earlier scans earned.

import { DOCK_RANGE, SCAN_RANGE, SHIP, STATION } from './config.js';

export function createScanner() {
  const scan = {
    site: null,
    progress: 0,
    /** The site the ship is close enough to scan, or null when none is in range. */
    target: null,
    /** True while the ship is docked close enough to take on fuel. */
    docked: false,
  };

  /**
   * One fixed step. `scanning` is whether the scan key is held, `refuelling` whether the
   * refuel key is held. Returns the site when a scan completes this step, else null.
   * `onRefuel` is called with the credits a refuel tick costs.
   */
  function step(dt, ship, sites, scanning, refuelling, onRefuel) {
    const dx = ship.x - STATION.x;
    const dy = ship.y - STATION.y;
    scan.docked = dx * dx + dy * dy < (STATION.radius + DOCK_RANGE) * (STATION.radius + DOCK_RANGE);

    if (scan.docked && refuelling && ship.fuel < SHIP.fuelMax) {
      const take = Math.min(SHIP.refuelRate * dt, SHIP.fuelMax - ship.fuel);
      if (take > 0) {
        // onRefuel says how much fuel the credits actually buy; the rest stays unbought.
        const granted = onRefuel(take, take * SHIP.refuelPrice);
        ship.fuel += Math.max(0, Math.min(take, granted));
      }
    }

    let nearest = null;
    let nearestD2 = Infinity;
    for (const site of sites) {
      if (site.scanned) continue;
      const sx = ship.x - site.x;
      const sy = ship.y - site.y;
      const d2 = sx * sx + sy * sy;
      const range = site.radius + SCAN_RANGE;
      if (d2 < range * range && d2 < nearestD2) {
        nearest = site;
        nearestD2 = d2;
      }
    }
    scan.target = nearest;

    if (scanning && nearest !== null) {
      if (scan.site !== nearest) {
        scan.site = nearest;
        scan.progress = 0;
      }
      scan.progress += dt / nearest.scan;
      if (scan.progress >= 1) {
        const done = nearest;
        done.scanned = true;
        scan.site = null;
        scan.progress = 0;
        scan.target = null;
        return done;
      }
    } else {
      // Let go of the key, or drift out of range: the half-finished scan fades.
      if (scan.site !== null && nearest !== scan.site) {
        scan.site = null;
        scan.progress = 0;
      }
      if (scan.progress > 0) scan.progress = Math.max(0, scan.progress - dt * 0.5);
      if (scan.progress === 0) scan.site = null;
    }
    return null;
  }

  function reset() {
    scan.site = null;
    scan.progress = 0;
    scan.target = null;
    scan.docked = false;
  }

  return { scan, step, reset };
}
