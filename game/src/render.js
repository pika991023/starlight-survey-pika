// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Canvas shapes and text for the star map, the ship, the HUD and the discovery
// log. Text that holds a number is rebuilt only when the number changes, so a frame
// allocates nothing.

import { DOCK_RANGE, FIELD, FONT, PALETTE, SCAN_RANGE, SHIP, STATION } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const HUD_HEIGHT = 52;
const LOG_PANEL = { x: 1016, y: 60, width: 248, top: 34 };
const HINT_Y = 700;

function cachedLabel(prefix) {
  let value = '';
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

/** Deterministic wobble for an asteroid's outline, from the seed the map gave it. */
function rockWobble(seed, index) {
  const s = Math.sin(seed * 12.9898 + index * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fuelLabel = cachedLabel('FUEL ');
  const creditsLabel = cachedLabel('CREDITS ');
  const dataLabel = cachedLabel('DATA ');
  const timeLabel = cachedLabel('TIME ');
  const scoreLabel = cachedLabel('SCORE ');
  const finalLabel = cachedLabel('Score ');
  const bestLabel = cachedLabel('Best ');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function circle(x, y, radius, color) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
  }

  function drawSpace(state) {
    context.fillStyle = PALETTE.deepSpace;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const nebula of state.nebulae) {
      const gradient = context.createRadialGradient(nebula.x, nebula.y, 0, nebula.x, nebula.y, nebula.radius);
      const colour = nebula.hue === 0 ? PALETTE.nebulaA : PALETTE.nebulaB;
      gradient.addColorStop(0, colour);
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      context.fillStyle = gradient;
      context.fillRect(nebula.x - nebula.radius, nebula.y - nebula.radius, nebula.radius * 2, nebula.radius * 2);
    }
    for (const star of state.stars) {
      const alpha = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(state.elapsed * star.speed + star.twinkle));
      context.globalAlpha = alpha;
      circle(star.x, star.y, star.radius, PALETTE.star);
    }
    context.globalAlpha = 1;
  }

  function drawPlanet(site) {
    const { x, y, radius } = site;
    const glow = context.createRadialGradient(x, y, radius * 0.6, x, y, radius * 1.7);
    glow.addColorStop(0, 'rgba(120,160,255,0.18)');
    glow.addColorStop(1, 'rgba(120,160,255,0)');
    context.fillStyle = glow;
    context.fillRect(x - radius * 1.7, y - radius * 1.7, radius * 3.4, radius * 3.4);

    if (site.kind === 'ocean') {
      circle(x, y, radius, '#2b6cb0');
      context.fillStyle = '#63b3ed';
      context.beginPath();
      context.ellipse(x - radius * 0.25, y - radius * 0.2, radius * 0.55, radius * 0.28, -0.5, 0, Math.PI * 2);
      context.ellipse(x + radius * 0.3, y + radius * 0.3, radius * 0.4, radius * 0.22, 0.4, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#ebf8ff';
      context.beginPath();
      context.ellipse(x, y - radius * 0.82, radius * 0.5, radius * 0.18, 0, 0, Math.PI * 2);
      context.fill();
    } else if (site.kind === 'rock') {
      circle(x, y, radius, '#8d7d6b');
      context.fillStyle = '#6b5d4f';
      circle(x - radius * 0.3, y - radius * 0.2, radius * 0.22, '#6b5d4f');
      circle(x + radius * 0.35, y + radius * 0.25, radius * 0.16, '#6b5d4f');
      circle(x + radius * 0.1, y - radius * 0.45, radius * 0.12, '#6b5d4f');
    } else if (site.kind === 'volcanic') {
      circle(x, y, radius, '#4a2320');
      context.fillStyle = '#ff6b35';
      circle(x - radius * 0.3, y - radius * 0.1, radius * 0.16, '#ff6b35');
      circle(x + radius * 0.25, y + radius * 0.3, radius * 0.12, '#ff6b35');
      context.strokeStyle = '#ff9f43';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(x - radius * 0.5, y + radius * 0.45);
      context.lineTo(x - radius * 0.1, y + radius * 0.1);
      context.lineTo(x + radius * 0.4, y + radius * 0.5);
      context.stroke();
    } else if (site.kind === 'garden') {
      circle(x, y, radius, '#2f855a');
      context.fillStyle = '#2b6cb0';
      context.beginPath();
      context.ellipse(x - radius * 0.2, y + radius * 0.25, radius * 0.5, radius * 0.3, 0.3, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = 'rgba(255,255,255,0.65)';
      context.lineWidth = 3;
      context.beginPath();
      context.ellipse(x, y - radius * 0.3, radius * 0.7, radius * 0.16, -0.2, Math.PI * 1.1, Math.PI * 1.9);
      context.stroke();
    } else if (site.kind === 'gas') {
      circle(x, y, radius, '#d69e2e');
      context.fillStyle = '#b7791f';
      context.fillRect(x - radius, y - radius * 0.45, radius * 2, radius * 0.18);
      context.fillRect(x - radius, y + radius * 0.15, radius * 2, radius * 0.22);
      context.fillStyle = '#ecc94b';
      context.fillRect(x - radius, y - radius * 0.1, radius * 2, radius * 0.14);
      context.strokeStyle = 'rgba(238,241,245,0.55)';
      context.lineWidth = 3;
      context.beginPath();
      context.ellipse(x, y, radius * 1.5, radius * 0.32, -0.18, 0, Math.PI * 2);
      context.stroke();
    } else if (site.kind === 'ice') {
      circle(x, y, radius, '#bee3f8');
      context.strokeStyle = '#63b3ed';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(x - radius * 0.6, y - radius * 0.2);
      context.lineTo(x - radius * 0.1, y + radius * 0.1);
      context.lineTo(x + radius * 0.4, y - radius * 0.35);
      context.moveTo(x - radius * 0.2, y + radius * 0.5);
      context.lineTo(x + radius * 0.3, y + radius * 0.2);
      context.stroke();
      context.fillStyle = '#ffffff';
      circle(x - radius * 0.35, y - radius * 0.4, radius * 0.14, '#ffffff');
    } else {
      // desert
      circle(x, y, radius, '#d6a05a');
      context.strokeStyle = '#a8763e';
      context.lineWidth = 2;
      context.beginPath();
      context.arc(x, y + radius * 0.1, radius * 0.7, Math.PI * 1.15, Math.PI * 1.85);
      context.arc(x, y + radius * 0.5, radius * 0.55, Math.PI * 1.2, Math.PI * 1.8);
      context.stroke();
      context.fillStyle = '#8c5a2b';
      circle(x + radius * 0.3, y - radius * 0.35, radius * 0.1, '#8c5a2b');
    }

    // Name under the planet; a scanned one shows its resource and a green ring.
    context.textBaseline = 'top';
    text(site.name, x, y + radius + 8, 16, PALETTE.text, 'center');
    if (site.scanned) {
      context.strokeStyle = PALETTE.data;
      context.lineWidth = 3;
      context.beginPath();
      context.arc(x, y, radius + 6, 0, Math.PI * 2);
      context.stroke();
      text(`✓ ${site.resource} +${site.value} cr`, x, y + radius + 27, 13, PALETTE.data, 'center');
    }
  }

  function drawStation(state) {
    const { x, y, radius } = STATION;
    const blink = 0.5 + 0.5 * Math.sin(state.elapsed * 3);
    context.strokeStyle = PALETTE.station;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.stroke();
    context.fillStyle = PALETTE.station;
    context.fillRect(x - radius - 14, y - 3, 14, 6);
    context.fillRect(x + radius, y - 3, 14, 6);
    context.fillRect(x - 3, y - radius - 14, 6, 14);
    context.fillRect(x - 3, y + radius, 6, 14);
    circle(x, y, 8, '#fff7d6');
    context.globalAlpha = 0.4 + 0.6 * blink;
    circle(x, y, 4, PALETTE.danger);
    context.globalAlpha = 1;
    context.textBaseline = 'top';
    text(STATION.name, x, y + radius + 18, 15, PALETTE.station, 'center');
    if (state.scan.docked) {
      context.setLineDash([6, 6]);
      context.strokeStyle = PALETTE.station;
      context.beginPath();
      context.arc(x, y, radius + DOCK_RANGE, 0, Math.PI * 2);
      context.stroke();
      context.setLineDash([]);
      text('DOCKED — hold R to refuel (0.5 cr / fuel)', x, y + radius + 38, 13, PALETTE.station, 'center');
    }
  }

  function drawAsteroids(state) {
    for (const rock of state.asteroids) {
      context.fillStyle = '#7a7268';
      context.beginPath();
      for (let i = 0; i < 8; i += 1) {
        const angle = (i / 8) * Math.PI * 2;
        const r = rock.radius * (0.72 + 0.28 * rockWobble(rock.seed, i));
        const px = rock.x + Math.cos(angle + rock.rotation) * r;
        const py = rock.y + Math.sin(angle + rock.rotation) * r;
        if (i === 0) context.moveTo(px, py);
        else context.lineTo(px, py);
      }
      context.closePath();
      context.fill();
      context.fillStyle = '#5d564c';
      circle(rock.x - rock.radius * 0.25, rock.y - rock.radius * 0.2, rock.radius * 0.2, '#5d564c');
    }
  }

  function drawShip(state) {
    const ship = state.ship;
    if (ship.invulnerable === 0 || Math.floor(ship.invulnerable * 10) % 2 === 1) {
      context.save();
      context.translate(ship.x, ship.y);
      context.rotate(ship.angle);
      if (ship.thrusting) {
        const flicker = 10 + 6 * Math.sin(state.elapsed * 40);
        context.fillStyle = PALETTE.flame;
        context.beginPath();
        context.moveTo(-SHIP.radius * 0.7, -5);
        context.lineTo(-SHIP.radius * 0.7 - flicker, 0);
        context.lineTo(-SHIP.radius * 0.7, 5);
        context.closePath();
        context.fill();
      }
      context.fillStyle = PALETTE.ship;
      context.beginPath();
      context.moveTo(SHIP.radius + 6, 0);
      context.lineTo(-SHIP.radius * 0.7, -SHIP.radius * 0.72);
      context.lineTo(-SHIP.radius * 0.35, 0);
      context.lineTo(-SHIP.radius * 0.7, SHIP.radius * 0.72);
      context.closePath();
      context.fill();
      context.fillStyle = '#4fc3f7';
      context.beginPath();
      context.arc(2, 0, 4, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
    // Scan ring: dashed range while a site is in reach, filling arc while scanning.
    const scan = state.scan;
    if (scan.target !== null) {
      const site = scan.target;
      context.setLineDash([5, 6]);
      context.strokeStyle = PALETTE.scanRing;
      context.lineWidth = 1.5;
      context.beginPath();
      context.arc(site.x, site.y, site.radius + SCAN_RANGE, 0, Math.PI * 2);
      context.stroke();
      context.setLineDash([]);
    }
    if (scan.site !== null && scan.progress > 0) {
      const site = scan.site;
      context.strokeStyle = PALETTE.scanRing;
      context.lineWidth = 5;
      context.beginPath();
      context.arc(site.x, site.y, site.radius + 12, -Math.PI / 2, -Math.PI / 2 + scan.progress * Math.PI * 2);
      context.stroke();
      context.textBaseline = 'top';
      text(`SCANNING ${Math.floor(scan.progress * 100)}% — hold SPACE`, site.x, site.y - site.radius - 30, 15, PALETTE.scanRing, 'center');
    }
  }

  function drawNavLine(state, nav) {
    if (nav === null) return;
    const ship = state.ship;
    context.setLineDash([8, 7]);
    context.strokeStyle = 'rgba(79,195,247,0.8)';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(ship.x, ship.y);
    context.lineTo(nav.site.x, nav.site.y);
    context.stroke();
    context.setLineDash([]);
    const distance = Math.round(Math.hypot(nav.site.x - ship.x, nav.site.y - ship.y) * 2);
    const midX = (ship.x + nav.site.x) / 2;
    const midY = (ship.y + nav.site.y) / 2;
    context.textBaseline = 'top';
    text(`→ ${nav.site.name} · ${distance} km`, midX, midY - 10, 14, '#4fc3f7', 'center');
  }

  function formatTime(seconds) {
    const total = Math.max(0, Math.ceil(seconds));
    const minutes = Math.floor(total / 60);
    const rest = total % 60;
    return `${minutes}:${rest < 10 ? '0' : ''}${rest}`;
  }

  function drawHud(state) {
    context.fillStyle = PALETTE.hud;
    context.fillRect(0, 0, FIELD.width, HUD_HEIGHT);
    context.strokeStyle = PALETTE.hudLine;
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(0, HUD_HEIGHT + 0.5);
    context.lineTo(FIELD.width, HUD_HEIGHT + 0.5);
    context.stroke();

    context.textBaseline = 'top';
    const fuelLow = state.ship.fuel < 25;
    const fuelColour = fuelLow ? PALETTE.fuelLow : PALETTE.fuel;
    text(fuelLabel(Math.round(state.ship.fuel)), 16, 14, 20, fuelColour, 'left');
    context.fillStyle = '#1c2745';
    context.fillRect(112, 18, 150, 14);
    context.fillStyle = fuelColour;
    context.fillRect(112, 18, Math.max(0, (150 * state.ship.fuel) / SHIP.fuelMax), 14);
    if (fuelLow && Math.floor(state.elapsed * 2) % 2 === 0) {
      text('LOW FUEL', 270, 14, 16, PALETTE.fuelLow, 'left');
    }

    text('HULL', 350, 14, 20, PALETTE.text, 'left');
    for (let i = 0; i < SHIP.hullMax; i += 1) {
      context.fillStyle = i < state.ship.hull ? PALETTE.danger : '#2a3040';
      context.beginPath();
      context.arc(420 + i * 26, 24, 8, 0, Math.PI * 2);
      context.fill();
    }

    text(creditsLabel(Math.round(state.credits)), 520, 14, 20, PALETTE.credits, 'left');
    text(dataLabel(`${state.discoveries}/7`), 690, 14, 20, PALETTE.data, 'left');
    const timeColour = state.timeLeft < 30 ? PALETTE.danger : PALETTE.text;
    text(timeLabel(formatTime(state.timeLeft)), 790, 14, 20, timeColour, 'left');
    text(scoreLabel(state.score), 1005, 14, 20, PALETTE.text, 'right');
  }

  /** Split `line` into at most two lines that break on word boundaries, not mid-word. */
  function wrapLogLine(line, maxChars) {
    if (line.length <= maxChars) return [line];
    const words = line.split(' ');
    const first = [];
    let used = 0;
    while (words.length > 0 && used + words[0].length + (first.length > 0 ? 1 : 0) <= maxChars) {
      const word = words.shift();
      used += word.length + (first.length > 0 ? 1 : 0);
      first.push(word);
    }
    return [first.join(' '), words.join(' ')];
  }

  function drawLog(state) {
    const panel = LOG_PANEL;
    const height = 330;
    context.fillStyle = 'rgba(16,24,48,0.88)';
    context.fillRect(panel.x, panel.y, panel.width, height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 1;
    context.strokeRect(panel.x + 0.5, panel.y + 0.5, panel.width, height);
    context.textBaseline = 'top';
    text(`DISCOVERY LOG  ·  ${state.discoveries}/7 SITES`, panel.x + 12, panel.y + 10, 14, PALETTE.muted, 'left');
    const entries = state.log;
    let y = panel.y + panel.top;
    const bottom = panel.y + height - 8;
    if (entries.length === 0) {
      text('No discoveries yet — fly to a site', panel.x + 12, y, 13, PALETTE.dim, 'left');
      text('and hold SPACE to scan it.', panel.x + 12, y + 17, 13, PALETTE.dim, 'left');
      return;
    }
    for (let i = 0; i < entries.length && y + 15 <= bottom; i += 1) {
      const entry = entries[i];
      const colour = entry.kind === 'good' ? PALETTE.data : entry.kind === 'bad' ? PALETTE.danger : PALETTE.logNew;
      const line = `[${formatTime(entry.clock)}] ${entry.text}`;
      // Wrap long entries onto a second line inside the panel, on word boundaries.
      const wrapped = wrapLogLine(line, 34);
      for (const part of wrapped) {
        if (y + 15 > bottom) break;
        text(part, panel.x + 12, y, 13, colour, 'left');
        y += 15;
      }
      y += 4;
    }
  }

  function drawHint() {
    context.textBaseline = 'top';
    text(
      'WASD / arrows — thrust   ·   hold SPACE — scan   ·   hold R at Meridian Station — refuel   ·   click a planet — plot a course   ·   P — pause',
      FIELD.width / 2,
      HINT_Y,
      14,
      PALETTE.dim,
      'center',
    );
  }

  function drawPanel(title, lines, prompt) {
    const width = 640;
    const top = 120;
    const lineHeight = 32;
    const height = top + lines.length * lineHeight + 78;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(16,24,48,0.94)';
    context.fillRect(x, y, width, height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 1;
    context.strokeRect(x + 0.5, y + 0.5, width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 72, 44, PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + top + index * lineHeight, 20, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 36, 22, PALETTE.credits, 'center');
  }

  const TITLE_LINES = [
    'Chart all 7 sites before the 2:30 clock runs out.',
    'Thrust burns fuel — Meridian Station sells it back, 0.5 cr a unit.',
    'Hold SPACE near a site to scan it. Scans pay credits; credits buy fuel.',
    'Asteroids cost hull. Three hits end the survey.',
    '',
  ];
  const PAUSED_LINES = ['The clock is stopped. The stars will wait.'];

  /** Paint one frame: space, sites, ship, HUD and log, then a panel for the screen. */
  function draw(state, screen, best, nav) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawSpace(state);
    drawStation(state);
    for (const site of state.sites) drawPlanet(site);
    drawAsteroids(state);
    drawNavLine(state, nav);
    drawShip(state);
    drawHud(state);
    drawLog(state);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[4] = bestLabel(best);
      drawPanel('STARLIGHT SURVEY', TITLE_LINES, 'Press Space or click to launch');
      return;
    }
    if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', PAUSED_LINES, 'Press P to resume');
      return;
    }
    if (screen === SCREEN_OVER) {
      const lines = [
        state.reason,
        `Discoveries ${state.discoveries}/7  ·  Credits ${Math.round(state.credits)}`,
        finalLabel(state.score),
        bestLabel(best),
        '',
      ];
      const title = state.complete ? 'Survey Complete' : 'Survey Over';
      drawPanel(title, lines, 'Press Space or click to fly again');
      return;
    }
    drawHint();
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toField(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const px = ((clientX - rect.left) / rect.width) * canvas.width;
    const py = ((clientY - rect.top) / rect.height) * canvas.height;
    return { x: (px - view.x) / view.scale, y: (py - view.y) / view.scale };
  } };
}
