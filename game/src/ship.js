// The survey ship: thrust, drift, fuel and hull. It flies with inertia — thrust adds
// velocity, drag bleeds it slowly — so a route is a decision about where to spend fuel,
// not a straight line. Nothing here knows about screens or drawing.

import { FIELD, SHIP } from './config.js';

export function createShip() {
  const ship = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    angle: 0,
    fuel: SHIP.fuelMax,
    hull: SHIP.hullMax,
    invulnerable: 0,
    thrusting: false,
    thrustX: 0,
    thrustY: 0,
  };

  function reset(startX, startY) {
    ship.x = startX;
    ship.y = startY;
    ship.vx = 0;
    ship.vy = 0;
    ship.angle = 0;
    ship.fuel = SHIP.fuelMax;
    ship.hull = SHIP.hullMax;
    ship.invulnerable = 0;
    ship.thrusting = false;
    ship.thrustX = 0;
    ship.thrustY = 0;
  }

  /**
   * One fixed step. `tx`/`ty` is the held thrust direction (-1..1 each way); with no fuel
   * the engines stay silent and the ship only drifts.
   */
  function step(dt, tx, ty) {
    const wantThrust = (tx !== 0 || ty !== 0) && ship.fuel > 0;
    ship.thrusting = wantThrust;
    if (wantThrust) {
      const len = Math.hypot(tx, ty);
      const nx = tx / len;
      const ny = ty / len;
      ship.thrustX = nx;
      ship.thrustY = ny;
      ship.vx += nx * SHIP.accel * dt;
      ship.vy += ny * SHIP.accel * dt;
      ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurn * dt);
      ship.angle = Math.atan2(ny, nx);
    }
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
    const drag = Math.max(0, 1 - SHIP.drag * dt);
    ship.vx *= drag;
    ship.vy *= drag;
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    // The map has edges: bounce softly instead of leaving the survey area.
    if (ship.x < SHIP.radius) {
      ship.x = SHIP.radius;
      ship.vx = Math.abs(ship.vx) * 0.5;
    } else if (ship.x > FIELD.width - SHIP.radius) {
      ship.x = FIELD.width - SHIP.radius;
      ship.vx = -Math.abs(ship.vx) * 0.5;
    }
    if (ship.y < SHIP.radius) {
      ship.y = SHIP.radius;
      ship.vy = Math.abs(ship.vy) * 0.5;
    } else if (ship.y > FIELD.height - SHIP.radius) {
      ship.y = FIELD.height - SHIP.radius;
      ship.vy = -Math.abs(ship.vy) * 0.5;
    }
    if (ship.invulnerable > 0) ship.invulnerable = Math.max(0, ship.invulnerable - dt);
  }

  /** A collision: lose one hull, get shoved away from `fromX`/`fromY`, briefly untouchable. */
  function hit(fromX, fromY) {
    if (ship.invulnerable > 0) return false;
    ship.hull -= 1;
    ship.invulnerable = SHIP.invulnerable;
    const dx = ship.x - fromX;
    const dy = ship.y - fromY;
    const len = Math.hypot(dx, dy) || 1;
    ship.vx += (dx / len) * 260;
    ship.vy += (dy / len) * 260;
    return true;
  }

  return { ship, reset, step, hit };
}
