// Ouk Chatrang x pixelfx: the Pixel Strike theme's move and strike effects.
// Each piece type has one move effect (where it lands) and one strike effect (on the piece it takes), from the pixelfx
// library (https://github.com/patch-gg/pixelfx, MIT; see LICENSE and NOTICE.md in this folder), recoloured per piece.
// They are drawn on a low-resolution buffer and shown either as crisp pixels (on the pixelated board's own grid) or
// scaled up smoothly with a soft glow.
import { createFrame, clearFrame, createFx, composite } from "./core/index.js";
import * as hitSpark from "./fx/impacts/hit-spark.js";
import * as thrust from "./fx/melee/thrust.js";
import * as heavyLanding from "./fx/impacts/heavy-landing.js";
import * as critHit from "./fx/impacts/crit-hit.js";
import * as collectBurst from "./fx/pickups/collect-burst.js";
import * as manaBurst from "./fx/arcane/mana-burst.js";
import * as splash from "./fx/water/splash.js";
import * as swordSlash from "./fx/melee/sword-slash.js";
import * as parry from "./fx/impacts/parry.js";
import * as implosion from "./fx/explosions/implosion.js";
import * as bluntHit from "./fx/impacts/blunt-hit.js";
import * as smite from "./fx/holy/smite.js";

const LEAF = ["#0c1a0e", "#163418", "#225224", "#357530", "#4f9a3a", "#7cc048", "#b4e070", "#e4ffb0"];
const DUST = ["#1c1610", "#33281c", "#4f3f2c", "#6e5a40", "#927a58", "#b89f78", "#dcc8a2"];
const ARCANE = ["#140a26", "#2b1252", "#481c88", "#6b2cc0", "#9a48ec", "#c684ff", "#ecc8ff", "#ffffff"];
const NEON = ["#1a0516", "#3d0a33", "#701560", "#b0228f", "#f53cd1", "#ff86e6", "#ffd2f6", "#ffffff"];
const HOLY = ["#2a1c08", "#5a3e10", "#9a6c18", "#d8a428", "#ffd84a", "#fff09a", "#fffbe6", "#ffffff"];

// piece -> { move, strike }. hit: when the effect's own blow lands (s), so it can be lined up with the piece landing.
// dir: directional (faces the way the piece travels); reach: a stab from the attacker's square to the target's.
export const SET = {
  trey: {
    move: { fx: hitSpark, o: { palette: LEAF, height: 4 }, hit: 0, dir: true },
    strike: { fx: thrust, o: { palette: LEAF, sparks: ["#e4ffb0", "#b4e070", "#7cc048", "#357530"] }, hit: 0.07, reach: true },
  },
  ses: {
    move: { fx: heavyLanding, o: { palette: DUST }, hit: 0 },
    strike: { fx: critHit, o: { height: 14 }, hit: 0, dir: true },
  },
  koul: {
    move: { fx: collectBurst, o: { palette: ARCANE }, hit: 0, lift: 14 },
    strike: { fx: manaBurst, o: {}, hit: 0.23 },
  },
  tuuk: {
    move: { fx: splash, o: { stone: false }, hit: 0.15 },
    strike: { fx: swordSlash, o: {}, hit: 0.07, dir: true, back: 18 },
  },
  neang: {
    move: { fx: parry, o: { palette: NEON, height: 16 }, hit: 0 },
    strike: { fx: implosion, o: { palette: NEON }, hit: 1.1, lift: -16 },
  },
  king: {
    move: { fx: bluntHit, o: { palette: HOLY, dust: "#d8b878", height: 12 }, hit: 0 },
    strike: { fx: smite, o: {}, hit: 0.57 },
  },
};

let canvas = null, ctx = null, src = null, sctx = null, frame = null, img = null, scale = 0.5, raf = 0, last = 0, seed = 1;
let smooth = false, dpr = 1;
const live = []; // { fx, delay, place() }

/**
 * Lay the effects canvas over the scene. host: the scene element; s: the effects' pixel scale (effect px per CSS px);
 * soft: false for crisp pixels (each effect pixel a hard block, on the pixelated board's own grid), true for smooth
 * (the same effects scaled up softly, with a gentle glow, over a smooth board).
 */
export function attach(host, s, soft) {
  if (!canvas) {
    canvas = document.createElement("canvas");
    canvas.id = "pixelFxCanvas";
    canvas.style.cssText = "position:absolute;left:0;top:0;pointer-events:none;z-index:4";
    ctx = canvas.getContext("2d");
    src = document.createElement("canvas");
    sctx = src.getContext("2d");
  }
  if (canvas.parentNode !== host) host.appendChild(canvas);
  if (soft !== undefined) smooth = !!soft;
  canvas.style.imageRendering = smooth ? "auto" : "pixelated";
  resize(host, s);
}
export function resize(host, s) {
  if (!canvas) return;
  scale = s || scale;
  const w = host.clientWidth, h = host.clientHeight;
  const iw = Math.max(1, Math.round(w * scale)), ih = Math.max(1, Math.round(h * scale));
  canvas.style.width = w + "px"; canvas.style.height = h + "px";
  if (src.width !== iw || src.height !== ih) {
    src.width = iw; src.height = ih;
    frame = createFrame(iw, ih); img = sctx.createImageData(iw, ih);
  }
  // crisp: the canvas is the effect pixels themselves, blown up by the browser; smooth: a full-resolution canvas
  dpr = smooth ? Math.min(1.5, window.devicePixelRatio || 1) : 0;
  const cw = smooth ? Math.round(w * dpr) : iw, ch = smooth ? Math.round(h * dpr) : ih;
  if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
}
export function detach() {
  live.length = 0;
  if (raf) cancelAnimationFrame(raf), (raf = 0);
  if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas);
}
export function active() { return live.length; }

/**
 * Play a piece's effect. kind 'move' | 'strike'; piece one of SET's keys; from/to: () => {x, y} screen points (CSS px)
 * of the squares' floors (functions, so the effect follows the board if the camera moves); land: seconds until the
 * piece lands (the effect's blow is lined up with it).
 */
export function play(kind, piece, from, to, land) {
  const spec = SET[piece] && SET[piece][kind];
  if (!spec || !canvas) return false;
  const a0 = from(), b0 = to();
  const dx = b0.x - a0.x, dy = b0.y - a0.y, len = Math.hypot(dx, dy) || 1;
  const left = dx < 0;
  const o = { ...spec.o, seed: (seed = (seed * 16807) % 2147483647) % 1000 };
  let angle = 0;
  if (spec.dir || spec.reach) {
    // face the way the piece travels on screen; mirrored (not upside down) when it goes left; never steeper than 50 degrees
    angle = left ? Math.atan2(-dy, -dx) : Math.atan2(dy, dx);
    angle = Math.max(-0.87, Math.min(0.87, angle));
    o.flip = left;
  }
  if (spec.reach) o.reach = Math.max(14, Math.round(len * scale) - 4);
  o.angle = angle;
  const fx = createFx(spec.fx, o);
  // start early (fast-forward) or late, so the effect's blow lands when the piece does
  let delay = (land || 0) - spec.hit;
  if (delay < 0) { fx.update(-delay); delay = 0; }
  // a stab is drawn at hand height (20 px up) along its own axis: put that axis through the attacker's body
  const HAND = 20, sn = Math.sin(angle), cs = Math.cos(angle);
  live.push({
    fx, delay,
    place() {
      const a = from(), b = to();
      let x, y;
      if (spec.reach) { x = a.x * scale - HAND * sn; y = a.y * scale - HAND + HAND * cs; }
      else { x = b.x * scale; y = b.y * scale + (spec.lift || 0); }
      if (spec.back) { const ux = b.x - a.x, uy = b.y - a.y, l = Math.hypot(ux, uy) || 1; x -= (ux / l) * spec.back; y -= (uy / l) * spec.back; }
      fx.options.x = Math.round(x); fx.options.y = Math.round(y);
    },
  });
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  return true;
}

function tick(now) {
  raf = 0;
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
  clearFrame(frame);
  for (let i = live.length - 1; i >= 0; i--) {
    const e = live[i];
    if (e.delay > 0) { e.delay -= dt; continue; }
    e.fx.update(dt);
    if (e.fx.done()) { live.splice(i, 1); continue; }
  }
  for (const e of live) if (e.delay <= 0) { e.place(); e.fx.draw(frame, "back"); }
  for (const e of live) if (e.delay <= 0) e.fx.draw(frame, "front");
  composite(frame, img.data, null);
  sctx.putImageData(img, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (smooth) {
    // scaled up with filtering and a slight blur, then a wider blurred copy added on top for a soft glow
    const k = canvas.width / src.width;
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
    ctx.filter = "blur(" + (0.45 * k).toFixed(2) + "px)";
    ctx.drawImage(src, 0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.55;
    ctx.filter = "blur(" + (2.2 * k).toFixed(2) + "px)";
    ctx.drawImage(src, 0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1; ctx.filter = "none";
  } else {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, 0, 0);
  }
  if (live.length) raf = requestAnimationFrame(tick);
}
