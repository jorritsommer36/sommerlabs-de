'use strict';
/**
 * Procedural aquarium renderer.
 *
 * Everything is drawn with canvas primitives and no image assets, deliberately:
 * this is the visual specification for the four decay stages, and a spec you can
 * scrub through is worth more than four exported PNGs. The iOS app will ship
 * real artwork; the mapping from clarity to water colour, posture, particle
 * density and light is what this file pins down.
 *
 * Note the split the platform forces on us (BRIEF.md §3.7): the in-app water
 * interpolates continuously with the score, while the shield can only ever show
 * one of four static images. `renderShieldIcon` therefore snaps to a stage
 * sample, and `Aquarium` does not.
 */

/** Water colour anchors, interpolated between. */
const WATER_ANCHORS = [
  { at: 0, top: [74, 53, 32], bottom: [30, 20, 11] },
  { at: 35, top: [76, 107, 42], bottom: [26, 42, 16] },
  { at: 60, top: [74, 127, 120], bottom: [22, 53, 48] },
  { at: 85, top: [46, 196, 182], bottom: [10, 74, 85] },
  { at: 100, top: [72, 221, 201], bottom: [7, 82, 95] },
];

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpRGB(a, b, t) {
  return [
    Math.round(lerp(a[0], b[0], t)),
    Math.round(lerp(a[1], b[1], t)),
    Math.round(lerp(a[2], b[2], t)),
  ];
}

function rgba([r, g, b], alpha = 1) {
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function waterColours(clarity) {
  const c = Math.min(100, Math.max(0, clarity));
  let lower = WATER_ANCHORS[0];
  let upper = WATER_ANCHORS[WATER_ANCHORS.length - 1];
  for (let i = 0; i < WATER_ANCHORS.length - 1; i += 1) {
    if (c >= WATER_ANCHORS[i].at && c <= WATER_ANCHORS[i + 1].at) {
      lower = WATER_ANCHORS[i];
      upper = WATER_ANCHORS[i + 1];
      break;
    }
  }
  const span = upper.at - lower.at || 1;
  const t = (c - lower.at) / span;
  return {
    top: lerpRGB(lower.top, upper.top, t),
    bottom: lerpRGB(lower.bottom, upper.bottom, t),
  };
}

/** Deterministic pseudo-random so particles do not jitter between frames. */
function hashNoise(seed) {
  const x = Math.sin(seed * 127.1) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Draws Blubb.
 *
 * `droop` runs 0 (alert) to 1 (barely conscious) and drives the single most
 * important read of the whole product: body tilt, eyelid, fin sag and the
 * resigned bubble. Everything else is decoration.
 */
function drawBlubb(ctx, { x, y, scale, droop, phase, facing }) {
  const tilt = droop * 0.55;
  const bodyLength = 52 * scale;
  const bodyHeight = 34 * scale;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  ctx.rotate(tilt * facing);

  const vitality = 1 - droop;
  const tailSwing = Math.sin(phase) * (0.18 + 0.5 * vitality);

  // Tail — swings behind the body, slower and shorter when drooping.
  ctx.save();
  ctx.translate(-bodyLength * 0.52, 0);
  ctx.rotate(tailSwing);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-26 * scale, -22 * scale, -34 * scale, -6 * scale);
  ctx.quadraticCurveTo(-24 * scale, 0, -34 * scale, 8 * scale);
  ctx.quadraticCurveTo(-26 * scale, 22 * scale, 0, 0);
  ctx.fillStyle = rgba([238, 138, 58], 0.82 - droop * 0.25);
  ctx.fill();
  ctx.restore();

  // Dorsal fin — stands up when well, folds over when not.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-6 * scale, -bodyHeight * 0.44);
  ctx.quadraticCurveTo(
    2 * scale,
    -bodyHeight * (0.95 - droop * 0.62),
    18 * scale,
    -bodyHeight * (0.36 - droop * 0.1)
  );
  ctx.closePath();
  ctx.fillStyle = rgba([232, 120, 44], 0.75 - droop * 0.2);
  ctx.fill();
  ctx.restore();

  // Pectoral fin — hangs limp at high droop.
  ctx.save();
  ctx.translate(bodyLength * 0.1, bodyHeight * 0.24);
  ctx.rotate(0.35 + droop * 0.7 + Math.sin(phase * 1.7) * 0.12 * vitality);
  ctx.beginPath();
  ctx.ellipse(0, 0, 13 * scale, 6 * scale, 0, 0, Math.PI * 2);
  ctx.fillStyle = rgba([246, 158, 84], 0.7);
  ctx.fill();
  ctx.restore();

  // Body.
  const body = ctx.createLinearGradient(0, -bodyHeight, 0, bodyHeight);
  body.addColorStop(0, rgba(lerpRGB([196, 96, 30], [255, 168, 74], vitality), 1));
  body.addColorStop(1, rgba(lerpRGB([132, 66, 26], [228, 116, 40], vitality), 1));
  ctx.beginPath();
  ctx.ellipse(0, 0, bodyLength * 0.55, bodyHeight * 0.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = body;
  ctx.fill();

  // Belly highlight — the sheen goes first when the water goes bad.
  ctx.beginPath();
  ctx.ellipse(bodyLength * 0.06, bodyHeight * 0.16, bodyLength * 0.34, bodyHeight * 0.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = rgba([255, 214, 170], 0.16 + 0.2 * vitality);
  ctx.fill();

  // Eye.
  const eyeX = bodyLength * 0.34;
  const eyeY = -bodyHeight * 0.12;
  const eyeR = (5.4 - droop * 1.1) * scale;
  ctx.beginPath();
  ctx.arc(eyeX, eyeY, eyeR + 1.4 * scale, 0, Math.PI * 2);
  ctx.fillStyle = rgba([255, 246, 232], 0.92);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(eyeX + 0.8 * scale, eyeY, eyeR * 0.62, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(24, 18, 14, 0.95)';
  ctx.fill();

  // Eyelid — closes progressively, which is what sells "this fish is done".
  if (droop > 0.25) {
    const lid = (droop - 0.25) / 0.75;
    ctx.beginPath();
    ctx.rect(
      eyeX - eyeR - 2 * scale,
      eyeY - eyeR - 2 * scale,
      (eyeR + 2 * scale) * 2,
      (eyeR + 2 * scale) * 2 * Math.min(1, lid * 0.85)
    );
    ctx.fillStyle = rgba(lerpRGB([196, 96, 30], [255, 168, 74], vitality), 1);
    ctx.fill();
  }

  // Mouth.
  ctx.beginPath();
  ctx.arc(bodyLength * 0.53, bodyHeight * 0.06, 3 * scale, Math.PI * 0.15, Math.PI * 1.25);
  ctx.strokeStyle = 'rgba(120, 54, 20, 0.75)';
  ctx.lineWidth = 1.6 * scale;
  ctx.stroke();

  ctx.restore();

  // The resigned "…" bubble, swamp only.
  if (droop > 0.7) {
    const bubbleAlpha = Math.min(1, (droop - 0.7) / 0.2);
    ctx.save();
    ctx.translate(x + 44 * scale * facing, y - 46 * scale);
    ctx.beginPath();
    ctx.ellipse(0, 0, 26 * scale, 17 * scale, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(240, 246, 244, ${0.82 * bubbleAlpha})`;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-20 * scale * facing, 14 * scale, 4.5 * scale, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(240, 246, 244, ${0.6 * bubbleAlpha})`;
    ctx.fill();
    ctx.fillStyle = `rgba(30, 40, 38, ${0.85 * bubbleAlpha})`;
    ctx.font = `${18 * scale}px ui-sans-serif, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('…', 0, 1 * scale);
    ctx.restore();
  }
}

function drawWater(ctx, w, h, clarity) {
  const { top, bottom } = waterColours(clarity);
  const gradient = ctx.createLinearGradient(0, 0, 0, h);
  gradient.addColorStop(0, rgba(top));
  gradient.addColorStop(1, rgba(bottom));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);
}

function drawLightShafts(ctx, w, h, clarity, time) {
  // Light only cuts through water that is actually clear.
  const strength = Math.max(0, (clarity - 55) / 45);
  if (strength <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i += 1) {
    const originX = w * (0.18 + i * 0.21) + Math.sin(time * 0.0002 + i) * w * 0.02;
    const width = w * 0.07;
    const shaft = ctx.createLinearGradient(originX, 0, originX + width * 1.6, h);
    shaft.addColorStop(0, `rgba(210, 255, 248, ${0.16 * strength})`);
    shaft.addColorStop(1, 'rgba(210, 255, 248, 0)');
    ctx.beginPath();
    ctx.moveTo(originX - width * 0.5, 0);
    ctx.lineTo(originX + width * 0.5, 0);
    ctx.lineTo(originX + width * 2.4, h);
    ctx.lineTo(originX + width * 0.9, h);
    ctx.closePath();
    ctx.fillStyle = shaft;
    ctx.fill();
  }
  ctx.restore();
}

function drawAlgae(ctx, w, h, clarity, time) {
  // Algae is a mid-decay symptom: it grows in as the water turns, then the
  // swamp swallows it.
  const strength = clarity >= 62 ? 0 : Math.min(1, (62 - clarity) / 30);
  if (strength <= 0) return;
  ctx.save();
  ctx.lineCap = 'round';
  const strands = 16;
  for (let i = 0; i < strands; i += 1) {
    const fromLeft = i % 2 === 0;
    const seed = hashNoise(i + 3);
    const x = fromLeft ? w * 0.012 + seed * w * 0.09 : w * 0.988 - seed * w * 0.09;
    const length = h * (0.2 + seed * 0.4) * strength;
    const sway = Math.sin(time * 0.0009 + i) * 9 * (0.4 + seed);
    ctx.beginPath();
    ctx.moveTo(x, h);
    ctx.quadraticCurveTo(x + sway, h - length * 0.55, x + sway * 1.7, h - length);
    ctx.strokeStyle = `rgba(${Math.round(88 + seed * 46)}, ${Math.round(126 - clarity * 0.3)}, 54, ${0.32 * strength})`;
    ctx.lineWidth = 2 + seed * 3;
    ctx.stroke();
  }
  ctx.restore();
}

function drawSubstrate(ctx, w, h, clarity) {
  const decay = 1 - Math.min(100, Math.max(0, clarity)) / 100;
  const height = h * (0.07 + decay * 0.05);
  const gradient = ctx.createLinearGradient(0, h - height, 0, h);
  gradient.addColorStop(0, rgba(lerpRGB([64, 96, 92], [58, 42, 24], decay), 0.55));
  gradient.addColorStop(1, rgba(lerpRGB([38, 62, 60], [38, 26, 14], decay), 0.95));
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h - height * 0.7);
  for (let x = 0; x <= w; x += w / 8) {
    ctx.quadraticCurveTo(
      x + w / 16,
      h - height * (0.55 + hashNoise(x) * 0.5),
      x + w / 8,
      h - height * 0.7
    );
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fillStyle = gradient;
  ctx.fill();
}

function drawParticles(ctx, w, h, clarity, time) {
  // Two opposed particle systems: bubbles rise when the water is good,
  // sediment drifts down when it is not.
  const health = Math.min(100, Math.max(0, clarity)) / 100;

  const bubbleCount = Math.round(health * 26);
  for (let i = 0; i < bubbleCount; i += 1) {
    const seed = hashNoise(i + 11);
    const speed = 0.018 + seed * 0.03;
    const y = h - ((time * speed + seed * h * 3) % (h * 1.05));
    const x = w * (0.08 + seed * 0.84) + Math.sin(time * 0.001 + i) * 12;
    const r = 1.4 + seed * 3;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(226, 255, 250, ${0.1 + 0.32 * health})`;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  const siltCount = Math.round((1 - health) * 44);
  for (let i = 0; i < siltCount; i += 1) {
    const seed = hashNoise(i + 71);
    const speed = 0.004 + seed * 0.01;
    const y = (time * speed + seed * h * 4) % (h * 1.02);
    const x = w * (0.04 + seed * 0.92) + Math.sin(time * 0.0004 + i * 2) * 20;
    const r = 0.8 + seed * 2.4;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${Math.round(120 - health * 30)}, ${Math.round(96 + health * 20)}, 62, ${0.1 + 0.3 * (1 - health)})`;
    ctx.fill();
  }
}

function drawGlass(ctx, w, h) {
  // A pane of glass, so the whole thing reads as a tank and not as open water.
  ctx.save();
  const vignette = ctx.createRadialGradient(w * 0.5, h * 0.45, h * 0.2, w * 0.5, h * 0.5, h * 0.95);
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignette.addColorStop(1, 'rgba(0, 0, 0, 0.42)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, w, h);

  const sheen = ctx.createLinearGradient(0, 0, w * 0.55, h);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.055)');
  sheen.addColorStop(0.45, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

/** One full scene. Shared by the animated tank and the static shield icon. */
function drawScene(ctx, w, h, { clarity, time, fishScale = 1 }) {
  const droop = 1 - Math.min(100, Math.max(0, clarity)) / 100;

  drawWater(ctx, w, h, clarity);
  drawLightShafts(ctx, w, h, clarity, time);
  drawAlgae(ctx, w, h, clarity, time);
  drawParticles(ctx, w, h, clarity, time);

  // Swimming path: brisk and wide when healthy, a slow sag when not.
  const speed = 0.00016 + (1 - droop) * 0.00042;
  const t = time * speed;
  const x = w * 0.5 + Math.cos(t) * w * (0.14 + (1 - droop) * 0.2);
  const y =
    h * (0.46 + droop * 0.22) +
    Math.sin(t * 1.6) * h * (0.03 + (1 - droop) * 0.1);
  const facing = Math.sin(t) > 0 ? -1 : 1;

  drawBlubb(ctx, {
    x,
    y,
    scale: fishScale * (Math.min(w, h) / 420),
    droop,
    phase: time * (0.004 + (1 - droop) * 0.009),
    facing,
  });

  drawSubstrate(ctx, w, h, clarity);
  drawGlass(ctx, w, h);
}

/** The animated tank on the landing page. Clarity interpolates continuously. */
class Aquarium {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.clarity = 100;
    this.displayed = 100;
    this.running = false;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    const width = rect.width || this.canvas.width;
    const height = rect.height || this.canvas.height;
    this.canvas.width = Math.round(width * ratio);
    this.canvas.height = Math.round(height * ratio);
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.cssWidth = width;
    this.cssHeight = height;
  }

  setClarity(value) {
    this.clarity = value;
  }

  start() {
    if (this.running) return;
    this.running = true;
    const frame = (time) => {
      // Ease towards the target so dragging the slider reads as the water
      // actually changing rather than as a jump cut.
      this.displayed += (this.clarity - this.displayed) * 0.08;
      drawScene(this.ctx, this.cssWidth, this.cssHeight, {
        clarity: this.displayed,
        time,
      });
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
}

/**
 * One of the four static shield images. No animation and no interpolation —
 * that is the platform constraint, not a shortcut.
 */
function renderShieldIcon(canvas, stage) {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const rect = canvas.getBoundingClientRect();
  const width = rect.width || 120;
  const height = rect.height || 120;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

  ctx.save();
  const radius = Math.min(width, height) * 0.24;
  ctx.beginPath();
  ctx.moveTo(radius, 0);
  ctx.arcTo(width, 0, width, height, radius);
  ctx.arcTo(width, height, 0, height, radius);
  ctx.arcTo(0, height, 0, 0, radius);
  ctx.arcTo(0, 0, width, 0, radius);
  ctx.closePath();
  ctx.clip();

  // A fixed time value, because a static asset has no time.
  drawScene(ctx, width, height, {
    clarity: STAGE_SAMPLE[stage],
    time: 2200,
    fishScale: 1.25,
  });
  ctx.restore();
}
