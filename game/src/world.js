// The game's rules and state, with no drawing and no browser in it: the mission clock,
// credits, discoveries, score and what ends a survey. step() advances one fixed step
// and returns what happened as bit flags, so the caller can react without the world
// knowing about screens or sound. Nothing here allocates after createWorld returns.

import { FIELD, MISSION_SECONDS, SCORE, SHIP, SITES, STATION } from './config.js';
import { createDiscoveryLog, createStarMap } from './starmap.js';
import { createShip } from './ship.js';
import { createScanner } from './scan.js';

export const EVENT_SCAN = 1;
export const EVENT_HIT = 2;
export const EVENT_OVER = 4;
export const EVENT_COMPLETE = 8;

export function createWorld(random) {
  const starMap = createStarMap(random);
  const shipApi = createShip();
  const scannerApi = createScanner();
  const log = createDiscoveryLog();
  const sites = SITES.map((site) => ({ ...site, scanned: false }));
  const state = {
    ship: shipApi.ship,
    scan: scannerApi.scan,
    sites,
    asteroids: starMap.asteroids,
    stars: starMap.stars,
    nebulae: starMap.nebulae,
    log: log.entries,
    credits: 0,
    discoveries: 0,
    score: 0,
    timeLeft: MISSION_SECONDS,
    elapsed: 0,
    over: false,
    complete: false,
    reason: '',
  };

  function reset() {
    for (const site of sites) site.scanned = false;
    log.entries.length = 0;
    scannerApi.reset();
    shipApi.reset(STATION.x + 70, STATION.y);
    state.credits = 0;
    state.discoveries = 0;
    state.score = 0;
    state.timeLeft = MISSION_SECONDS;
    state.elapsed = 0;
    state.over = false;
    state.complete = false;
    state.reason = '';
    log.add(MISSION_SECONDS, 'Survey started — scan all 7 sites before the clock runs out.', 'info');
  }

  function finish(reason, complete) {
    state.over = true;
    state.complete = complete;
    state.reason = reason;
    if (complete) state.score += Math.round(state.timeLeft) * SCORE.timeBonusPerSecond;
    log.add(state.timeLeft, reason, complete ? 'good' : 'bad');
  }

  /**
   * One fixed step. `thrust` is {x, y} (-1..1), `scanning`/`refuelling` are held keys.
   * With `harmless` set (the title screen's backdrop) the clock never runs and nothing
   * scores, so the map can drift behind the title.
   */
  function step(dt, thrust, scanning, refuelling, harmless) {
    let events = 0;
    state.elapsed += dt;

    // The asteroids always drift, even behind the title.
    for (const rock of state.asteroids) {
      rock.x += rock.vx * dt;
      rock.y += rock.vy * dt;
      rock.rotation += rock.spin * dt;
      if (rock.x < -rock.radius) rock.x = FIELD.width + rock.radius;
      else if (rock.x > FIELD.width + rock.radius) rock.x = -rock.radius;
      if (rock.y < -rock.radius) rock.y = FIELD.height + rock.radius;
      else if (rock.y > FIELD.height + rock.radius) rock.y = -rock.radius;
    }

    shipApi.step(dt, thrust.x, thrust.y);
    const ship = state.ship;

    if (harmless) {
      // Title backdrop: no clock, no scanning, no collisions — just a living map.
      return events;
    }
    if (state.over) return events;

    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      finish(state.discoveries >= sites.length ? 'Survey complete.' : 'Time up — the survey window closed.', state.discoveries >= sites.length);
      return EVENT_OVER;
    }

    const done = scannerApi.step(dt, ship, sites, scanning, refuelling, (take, cost) => {
      // Fuel is only pumped as far as the credits stretch; broke ships stay thirsty.
      const afford = Math.min(take, state.credits / SHIP.refuelPrice);
      state.credits = Math.max(0, state.credits - afford * SHIP.refuelPrice);
      return afford;
    });
    if (done !== null) {
      state.credits += done.value;
      state.discoveries += 1;
      state.score += done.value + SCORE.perDiscovery;
      log.add(state.timeLeft, `Discovered ${done.name} — ${done.resource} (+${done.value} cr)`, 'good');
      events |= EVENT_SCAN;
      if (state.discoveries >= sites.length) {
        finish('Survey complete — all 7 sites charted.', true);
        return events | EVENT_COMPLETE | EVENT_OVER;
      }
    }

    for (const rock of state.asteroids) {
      const dx = ship.x - rock.x;
      const dy = ship.y - rock.y;
      const range = SHIP.radius + rock.radius;
      if (dx * dx + dy * dy < range * range && shipApi.hit(rock.x, rock.y)) {
        log.add(state.timeLeft, `Asteroid strike — hull ${ship.hull}/${SHIP.hullMax}.`, 'bad');
        events |= EVENT_HIT;
        if (ship.hull <= 0) {
          finish('Hull lost — the survey ship broke apart.', false);
          return events | EVENT_OVER;
        }
        break;
      }
    }

    if (ship.fuel <= 0 && Math.hypot(ship.vx, ship.vy) < 4) {
      finish('Out of fuel — drifting, out of reach of every site.', false);
      return events | EVENT_OVER;
    }
    return events;
  }

  reset();
  return { state, reset, step, log };
}
