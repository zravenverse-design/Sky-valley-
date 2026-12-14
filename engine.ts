import {
  BUILDINGS,
  ENEMIES,
  LAKE,
  LANDMARKS,
  LEDGER,
  NPCS,
  RIVER,
  ROADS,
  START,
  WAYPOINTS,
  WISPS,
  WORLD,
} from "./data";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export interface Snapshot {
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  qi: number;
  maxQi: number;
  level: number;
  xp: number;
  xpNext: number;
  jade: number;
  renown: number;
  region: string;
  timeLabel: string;
  period: "dawn" | "day" | "dusk" | "night";
  combo: number;
  ledgerFound: boolean;
  wispsFound: number;
  bossDefeated: boolean;
  discovered: string[];
  cooldowns: { q: number; e: number; r: number; dash: number };
  attack: number;
  defense: number;
  duelActive: boolean;
  bossHp: number;
  bossMaxHp: number;
  bossName: string;
  bossLevel: number;
}

export interface SaveState {
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  qi: number;
  level: number;
  xp: number;
  xpNext: number;
  jade: number;
  renown: number;
  attack: number;
  defense: number;
  ledgerFound: boolean;
  bossDefeated: boolean;
  wispsFound: number;
  discovered: string[];
  timeOfDay: number;
}

export interface Prompt {
  key: string;
  label: string;
  kind: "npc" | "item" | "waypoint" | "boss";
}

export interface EngineCallbacks {
  onSnapshot: (snapshot: Snapshot) => void;
  onPrompt: (prompt: Prompt | null) => void;
  onDialogue: (npcId: string) => void;
  onToast: (message: string, kind?: "gold" | "jade" | "danger" | "plain") => void;
  onDiscover: (name: string, hanzi: string) => void;
  onBossDefeated: () => void;
  onDeath: () => void;
}

type Enemy = {
  id: string;
  kind: "bandit" | "wolf" | "boss";
  name: string;
  level: number;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  hp: number;
  maxHp: number;
  radius: number;
  boss: boolean;
  dir: number;
  attackCd: number;
  hurt: number;
  dead: number;
  wander: number;
  targetX: number;
  targetY: number;
  active: boolean;
  bob: number;
};

type Tree = {
  type: "pine" | "bamboo" | "maple" | "broad" | "willow" | "rock" | "flower" | "reed";
  x: number;
  y: number;
  s: number;
  seed: number;
};

type Effect = {
  type: "slash" | "burst" | "spark" | "text" | "ring" | "leaf";
  x: number;
  y: number;
  life: number;
  maxLife: number;
  angle?: number;
  color?: string;
  text?: string;
  vx?: number;
  vy?: number;
  size?: number;
};

type Player = {
  x: number;
  y: number;
  lastX: number;
  lastY: number;
  dir: number;
  moving: boolean;
  sprinting: boolean;
  walkPhase: number;
  hp: number;
  maxHp: number;
  qi: number;
  maxQi: number;
  level: number;
  xp: number;
  xpNext: number;
  jade: number;
  renown: number;
  attack: number;
  defense: number;
  combo: number;
  attackCd: number;
  attackTimer: number;
  comboWindow: number;
  dashCd: number;
  dashTimer: number;
  invuln: number;
  hurtFlash: number;
  qCd: number;
  eCd: number;
  rCd: number;
  qiRegenDelay: number;
  dead: boolean;
};

const TAU = Math.PI * 2;

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

function clamp(v: number, a: number, b: number) {
  return Math.max(a, Math.min(b, v));
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function seeded(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function distToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax;
  const dy = by - ay;
  const len = dx * dx + dy * dy || 1;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / len, 0, 1);
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/* ------------------------------------------------------------------ */
/* Engine                                                              */
/* ------------------------------------------------------------------ */

export class WorldEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private cb: EngineCallbacks;
  private raf = 0;
  private lastTime = 0;
  private paused = false;
  private destroyed = false;
  private keys = new Set<string>();
  private touch = { x: 0, y: 0, sprint: false };
  private dpr = 1;
  private width = 0;
  private height = 0;
  private zoom = 1;
  private camX = 0;
  private camY = 0;
  private snapTimer = 0;
  private promptTimer = 0;
  private currentPrompt: Prompt | null = null;
  private regionName = "Wutong Village";
  private eventTimer = 0;

  private player: Player = {
    x: START.x,
    y: START.y,
    lastX: START.x,
    lastY: START.y,
    dir: Math.PI / 2,
    moving: false,
    sprinting: false,
    walkPhase: 0,
    hp: 120,
    maxHp: 120,
    qi: 100,
    maxQi: 100,
    level: 1,
    xp: 0,
    xpNext: 180,
    jade: 40,
    renown: 0,
    attack: 19,
    defense: 5,
    combo: 0,
    attackCd: 0,
    attackTimer: 0,
    comboWindow: 0,
    dashCd: 0,
    dashTimer: 0,
    invuln: 0,
    hurtFlash: 0,
    qCd: 0,
    eCd: 0,
    rCd: 0,
    qiRegenDelay: 0,
    dead: false,
  };

  private enemies: Enemy[] = [];
  private wisps = WISPS.map((w) => ({ ...w, collected: false, phase: Math.random() * TAU }));
  private ledgerFound = false;
  private bossDefeated = false;
  private duelActive = false;
  private discovered = new Set<string>(["wp-wutong"]);
  private trees: Tree[] = [];
  private props: { kind: string; x: number; y: number; s: number; a: number }[] = [];
  private regionsSeen = new Set<string>(["wutong"]);
  private meadowPatches: { x: number; y: number; rx: number; ry: number; color: string }[] = [];
  private stones: { x: number; y: number; s: number; a: number }[] = [];
  private ripples: { x: number; y: number; len: number; phase: number }[] = [];
  private effects: Effect[] = [];
  private grainPattern: CanvasPattern | null = null;
  private timeOfDay = 16.4;
  private elapsed = 0;
  private audioSfx?: (kind: string) => void;

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks, audioSfx?: (kind: string) => void) {
    this.canvas = canvas;
    this.cb = callbacks;
    this.audioSfx = audioSfx;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) throw new Error("Canvas 2D is unavailable");
    this.ctx = ctx;
    this.buildGrain();
    this.generateWorld();
    this.resize();
    this.camX = clamp(this.player.x - this.width / 2, 0, WORLD.width - this.width);
    this.camY = clamp(this.player.y - this.height / 2, 0, WORLD.height - this.height);
    this.bind();
    this.lastTime = performance.now();
    this.loop = this.loop.bind(this);
    this.raf = requestAnimationFrame(this.loop);
  }

  /* --------------------------- setup ------------------------------ */

  private buildGrain() {
    const size = 190;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const grain = canvas.getContext("2d");
    if (!grain) return;
    const image = grain.createImageData(size, size);
    for (let i = 0; i < image.data.length; i += 4) {
      const v = 145 + Math.random() * 90;
      image.data[i] = v;
      image.data[i + 1] = v - 5;
      image.data[i + 2] = v - 18;
      image.data[i + 3] = Math.random() * 26;
    }
    grain.putImageData(image, 0, 0);
    // A few faint fiber strokes keep the texture from reading as television noise.
    grain.strokeStyle = "rgba(68,64,47,0.12)";
    grain.lineWidth = 0.7;
    for (let i = 0; i < 46; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      grain.beginPath();
      grain.moveTo(x, y);
      grain.quadraticCurveTo(x + 8, y + Math.random() * 6 - 3, x + 16 + Math.random() * 14, y + Math.random() * 4 - 2);
      grain.stroke();
    }
    this.grainPattern = this.ctx.createPattern(canvas, "repeat");
  }

  private generateWorld() {
    const rng = seeded(11731);
    // Meadow colour variations.
    for (let i = 0; i < 95; i++) {
      const palette = ["#96a57f", "#8f9e79", "#9cab87", "#879773", "#a3ad87", "#8b9a75"];
      this.meadowPatches.push({
        x: rng() * WORLD.width,
        y: rng() * WORLD.height,
        rx: 120 + rng() * 380,
        ry: 80 + rng() * 260,
        color: palette[Math.floor(rng() * palette.length)],
      });
    }

    const addTree = (type: Tree["type"], x: number, y: number, s = 1) => {
      if (this.isSolidScenery(x, y)) return;
      this.trees.push({ type, x, y, s, seed: rng() * 1000 });
    };

    // Bamboo sea.
    for (let i = 0; i < 240; i++) {
      const a = rng() * TAU;
      const r = Math.sqrt(rng()) * 780;
      addTree("bamboo", 2280 + Math.cos(a) * r * 1.2, 1420 + Math.sin(a) * r * 0.85, 0.8 + rng() * 0.6);
    }
    // Northern pines.
    for (let i = 0; i < 210; i++) {
      const x = 2450 + rng() * 3400;
      const y = 280 + rng() * 1120;
      addTree("pine", x, y, 0.8 + rng() * 0.7);
    }
    // Village orchards and roadside trees.
    for (let i = 0; i < 260; i++) {
      const a = rng() * TAU;
      const r = 260 + Math.sqrt(rng()) * 1680;
      const x = 3240 + Math.cos(a) * r * 1.25;
      const y = 2480 + Math.sin(a) * r;
      if (Math.abs(x - 3240) < 420 && Math.abs(y - 2480) < 330) continue;
      addTree(rng() > 0.33 ? "broad" : rng() > 0.3 ? "willow" : "maple", x, y, 0.7 + rng() * 0.55);
    }
    // Crimson leaf pass.
    for (let i = 0; i < 130; i++) {
      const a = rng() * TAU;
      const r = Math.sqrt(rng()) * 900;
      addTree(rng() > 0.25 ? "maple" : "pine", 5080 + Math.cos(a) * r, 1420 + Math.sin(a) * r * 0.8, 0.8 + rng() * 0.6);
    }
    // Lake reeds and blossoms.
    for (let i = 0; i < 95; i++) {
      const a = rng() * TAU;
      const r = 0.8 + rng() * 0.7;
      const x = LAKE.x + Math.cos(a) * LAKE.rx * r;
      const y = LAKE.y + Math.sin(a) * LAKE.ry * r;
      if (!this.isWater(x, y)) addTree(rng() > 0.4 ? "willow" : "reed", x, y, 0.7 + rng() * 0.5);
    }
    for (let i = 0; i < 300; i++) {
      const x = 1100 + rng() * 4500;
      const y = 1250 + rng() * 2800;
      const nearWater = this.isWater(x, y);
      if (nearWater) continue;
      if (rng() > 0.58) addTree("flower", x, y, 0.5 + rng() * 0.8);
      else if (rng() > 0.72) addTree("rock", x, y, 0.6 + rng() * 1.1);
    }
    // Ruins stones.
    for (let i = 0; i < 46; i++) {
      const a = rng() * TAU;
      const r = Math.sqrt(rng()) * 350;
      this.stones.push({ x: 1450 + Math.cos(a) * r, y: 2140 + Math.sin(a) * r * 0.8, s: 4 + rng() * 16, a: rng() * TAU });
    }

    // Hand-placed village life.
    const addProp = (kind: string, x: number, y: number, s = 1, a = 0) => this.props.push({ kind, x, y, s, a });
    addProp("wu-tree", 3420, 2650, 1.18);
    addProp("bench", 3338, 2668, 1, 0.08);
    addProp("well", 3075, 2672, 1);
    addProp("market-a", 3335, 2355, 1);
    addProp("market-b", 3425, 2350, 1);
    addProp("cart", 2980, 2520, 1, 0.4);
    addProp("stone-lantern", 3135, 2528, 1);
    addProp("stone-lantern", 3298, 2520, 1);
    addProp("stone-lantern", 3468, 2608, 1);
    addProp("banner", 3168, 2450, 1);
    addProp("banner", 3360, 2672, 1);
    addProp("shrine-stone", 3188, 2735, 1);
    addProp("dry-garden", 3020, 2600, 1);
    addProp("field", 2780, 2470, 1, 0.1);
    addProp("field", 3660, 2530, 1, -0.14);
    addProp("field", 3540, 2880, 1, 0.25);
    addProp("fence", 2905, 2470, 1, 0.03);
    addProp("fence", 3560, 2430, 1, 0.15);
    addProp("hay", 3730, 2475, 1);
    addProp("hay", 3630, 2595, 1);
    addProp("pot", 3480, 2570, 1);
    addProp("pot", 3508, 2576, 0.8);
    addProp("well", 3540, 1085, 0.9);
    addProp("stone-lantern", 3450, 1200, 0.9);
    addProp("stone-lantern", 3620, 1200, 0.9);
    addProp("banner", 3470, 1300, 1);
    addProp("camp-tent", 5010, 1650, 1);
    addProp("camp-tent", 5180, 1570, 0.85);
    addProp("campfire", 5100, 1630, 1);
    addProp("banner", 5030, 1600, 1);
    addProp("shrine-gate", 4820, 3120, 1);
    addProp("stone-lantern", 4650, 3150, 0.9);
    addProp("stone-lantern", 5000, 3160, 0.9);
    for (let i = 0; i < 12; i++) {
      const x = 2860 + rng() * 900;
      const y = 2420 + rng() * 420;
      addProp(rng() > 0.5 ? "basket" : "pot", x, y, 0.6 + rng() * 0.4, rng() * TAU);
    }
    // River ripples.
    for (let i = 0; i < 160; i++) {
      const x = rng() * WORLD.width;
      const y = 1400 + rng() * 2600;
      if (!this.isWater(x, y)) continue;
      this.ripples.push({ x, y, len: 8 + rng() * 26, phase: rng() * TAU });
    }
    // Enemies.
    this.enemies = ENEMIES.filter((e) => !e.boss).map((e) => ({
      ...e,
      boss: false,
      homeX: e.x,
      homeY: e.y,
      maxHp: e.hp,
      dir: Math.PI / 2,
      attackCd: 0,
      hurt: 0,
      dead: 0,
      wander: 0,
      targetX: e.x,
      targetY: e.y,
      active: true,
      bob: Math.random() * TAU,
    }));
  }

  private isWater(x: number, y: number) {
    if (Math.abs(x - 3010) < 108 && Math.abs(y - 2760) < 165) return false;
    const lakeVal = ((x - LAKE.x) / (LAKE.rx + 24)) ** 2 + ((y - LAKE.y) / (LAKE.ry + 24)) ** 2;
    if (lakeVal < 1) return true;
    for (let i = 0; i < RIVER.length - 1; i++) {
      const [ax, ay] = RIVER[i];
      const [bx, by] = RIVER[i + 1];
      if (distToSegment(x, y, ax, ay, bx, by) < 113) return true;
    }
    return false;
  }

  private isSolidScenery(x: number, y: number) {
    if (this.isWater(x, y)) return true;
    if (Math.hypot(x - LAKE.x, y - LAKE.y) < 120) return true;
    for (const b of BUILDINGS) {
      if (x > b.x - 45 && x < b.x + b.w + 45 && y > b.y - 35 && y < b.y + b.h + 55) return true;
    }
    return false;
  }

  private isBlocked(x: number, y: number) {
    if (x < 80 || y < 80 || x > WORLD.width - 80 || y > WORLD.height - 80) return true;
    if (this.isWater(x, y)) return true;
    for (const b of BUILDINGS) {
      if (b.kind === "gate" && Math.abs(y - (b.y + b.h / 2)) > 20) {
        // Gate footprints stay walkable beneath the arch.
      }
      if (b.kind === "pavilion" || b.kind === "gate") continue;
      if (x > b.x - 8 && x < b.x + b.w + 8 && y > b.y + 12 && y < b.y + b.h + 8) return true;
    }
    for (const m of LANDMARKS) {
      if (m.kind === "temple" && m.id === "shrine") {
        if (Math.hypot(x - 4830, y - 3060) < 40) return true;
      }
    }
    return false;
  }

  /* ------------------------- lifecycle ---------------------------- */

  private bind() {
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    this.canvas.addEventListener("pointerdown", this.onPointer);
    window.addEventListener("resize", this.resize);
  }

  private unbind() {
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    this.canvas.removeEventListener("pointerdown", this.onPointer);
    window.removeEventListener("resize", this.resize);
  }

  private onPointer = (event: PointerEvent) => {
    const rect = this.canvas.getBoundingClientRect();
    const worldX = this.camX + (event.clientX - rect.left) / this.zoom;
    const worldY = this.camY + (event.clientY - rect.top) / this.zoom;
    this.player.dir = Math.atan2(worldY - (this.player.y - 18), worldX - this.player.x);
    this.attack();
  };

  private onKeyDown = (e: KeyboardEvent) => {
    const key = e.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) e.preventDefault();
    if (this.keys.has(key)) return;
    this.keys.add(key);
    if (this.paused || this.player.dead) return;
    if (key === "f") this.interact();
    if (key === "j") this.attack();
    if (key === "q") this.useSkill("q");
    if (key === "e") this.useSkill("e");
    if (key === "r") this.useSkill("r");
    if (key === " ") this.dash();
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.key.toLowerCase());
  };

  private resize = () => {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = parent.clientWidth;
    this.height = parent.clientHeight;
    this.zoom = this.width < 640 ? 0.78 : this.width < 1100 ? 0.9 : 1;
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
  };

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    this.unbind();
  }

  setPaused(paused: boolean) {
    this.paused = paused;
    this.lastTime = performance.now();
    if (paused) this.keys.clear();
  }

  setSfx(fn: (kind: string) => void) {
    this.audioSfx = fn;
  }

  setTouch(x: number, y: number, sprint = false) {
    this.touch.x = x;
    this.touch.y = y;
    this.touch.sprint = sprint;
  }

  getSnapshot(): Snapshot {
    return this.makeSnapshot();
  }

  /* --------------------------- input ------------------------------ */

  setPlayerPosition(x: number, y: number, announce = true) {
    let safeX = clamp(x, 100, WORLD.width - 100);
    let safeY = clamp(y, 100, WORLD.height - 100);
    if (this.isBlocked(safeX, safeY)) {
      for (let ring = 1; ring <= 20; ring++) {
        let placed = false;
        for (let step = 0; step < 12; step++) {
          const angle = (step / 12) * TAU;
          const candidateX = safeX + Math.cos(angle) * ring * 42;
          const candidateY = safeY + Math.sin(angle) * ring * 42;
          if (!this.isBlocked(candidateX, candidateY)) {
            safeX = candidateX;
            safeY = candidateY;
            placed = true;
            break;
          }
        }
        if (placed) break;
      }
    }
    this.player.x = safeX;
    this.player.y = safeY;
    this.camX = clamp(this.player.x - this.width / 2, 0, WORLD.width - this.width);
    this.camY = clamp(this.player.y - this.height / 2, 0, WORLD.height - this.height);
    this.effects.push({ type: "burst", x, y, life: 0.8, maxLife: 0.8, color: "#d8e5cb", size: 50 });
    if (announce) this.cb.onToast("The wind carries you onward.", "plain");
  }

  teleportToWaypoint(id: string) {
    const wp = WAYPOINTS.find((w) => w.id === id);
    if (!wp || !this.discovered.has(id)) return;
    this.setPlayerPosition(wp.x, wp.y + 55);
    this.player.hp = Math.min(this.player.maxHp, this.player.hp + 20);
    this.cb.onToast(`Fast travelled to ${wp.name}.`, "jade");
  }

  healFull() {
    this.player.hp = this.player.maxHp;
    this.player.qi = this.player.maxQi;
    this.effects.push({ type: "burst", x: this.player.x, y: this.player.y, life: 1.1, maxLife: 1.1, color: "#a9cf9a", size: 70 });
    this.cb.onToast("Warmth returns to your limbs.", "jade");
  }

  buyTea(): boolean {
    if (this.player.jade < 10) return false;
    this.player.jade -= 10;
    this.player.hp = this.player.maxHp;
    this.player.qi = this.player.maxQi;
    this.effects.push({ type: "burst", x: this.player.x, y: this.player.y, life: 1, maxLife: 1, color: "#d9c28d", size: 58 });
    this.cb.onToast("Bo's bitter tea settles the world. Health and qi restored.", "jade");
    return true;
  }

  grantReward(xp: number, jade: number, label?: string) {
    this.player.jade += jade;
    this.player.xp += xp;
    while (this.player.xp >= this.player.xpNext) {
      this.player.xp -= this.player.xpNext;
      this.player.level += 1;
      this.player.xpNext = Math.round(this.player.xpNext * 1.4);
      this.player.maxHp += 14;
      this.player.hp = this.player.maxHp;
      this.player.attack += 3;
      this.effects.push({ type: "ring", x: this.player.x, y: this.player.y, life: 1.4, maxLife: 1.4, color: "#f2d892", size: 120 });
      this.cb.onToast(`Level ${this.player.level} — your inner wind deepens.`, "gold");
    }
    if (jade > 0) this.cb.onToast(`${label ? label + " · " : ""}+${xp} experience · +${jade} jade`, "gold");
    else if (label) this.cb.onToast(label, "plain");
    this.audioSfx?.("reward");
  }

  startDuel() {
    this.duelActive = true;
    this.setPaused(false);
    const yan = NPCS.find((n) => n.id === "yan");
    const spawn = ENEMIES.find((e) => e.boss);
    if (!yan || !spawn || this.bossDefeated) return;
    const boss: Enemy = {
      ...spawn,
      boss: true as const,
      homeX: spawn.x,
      homeY: spawn.y,
      maxHp: spawn.hp,
      dir: Math.PI / 2,
      attackCd: 0.6,
      hurt: 0,
      dead: 0,
      wander: 0,
      targetX: spawn.x,
      targetY: spawn.y,
      active: true,
      bob: 0,
      radius: 900,
    };
    this.enemies = this.enemies.filter((e) => e.kind !== "boss");
    this.enemies.push(boss);
    this.effects.push({ type: "ring", x: spawn.x, y: spawn.y, life: 1, maxLife: 1, color: "#bd4c37", size: 160 });
    this.cb.onToast("Yan the Unbowed draws his blade.", "danger");
    this.audioSfx?.("boss");
  }

  revive() {
    this.player.dead = false;
    this.player.hp = Math.round(this.player.maxHp * 0.65);
    this.player.qi = this.player.maxQi;
    this.player.invuln = 3;
    this.player.jade = Math.max(0, this.player.jade - 12);
    this.setPlayerPosition(START.x, START.y + 50, false);
    for (const e of this.enemies) {
      if (e.kind === "boss" && this.bossDefeated) continue;
      e.hp = e.maxHp;
      e.dead = 0;
      e.x = e.homeX;
      e.y = e.homeY;
      e.attackCd = 1;
    }
    this.setPaused(false);
    this.cb.onToast("You wake beneath the wutong tree. Some jade was lost.", "plain");
  }

  /* ------------------------- interactions ------------------------- */

  private findInteraction() {
    const p = this.player;
    let best: { dist: number; prompt: Prompt; action: () => void } | null = null;
    const consider = (dist: number, prompt: Prompt, action: () => void, max = 104) => {
      if (dist < max && (!best || dist < best.dist)) best = { dist, prompt, action };
    };

    for (const npc of NPCS) {
      if (npc.id === "yan" && this.duelActive && !this.bossDefeated) continue;
      const dist = Math.hypot(npc.x - p.x, npc.y - p.y);
      consider(
        dist,
        { key: "F", label: `Speak with ${npc.name.split(" ")[0]}`, kind: "npc" },
        () => {
          this.setPaused(true);
          this.cb.onDialogue(npc.id);
        },
        npc.id === "yan" ? 170 : 145
      );
    }
    if (!this.ledgerFound) {
      const dist = Math.hypot(LEDGER.x - p.x, LEDGER.y - p.y);
      consider(
        dist,
        { key: "F", label: "Recover the lost ledger", kind: "item" },
        () => {
          this.ledgerFound = true;
          this.audioSfx?.("pickup");
          this.cb.onToast("The Lost Ledger recovered.", "gold");
          this.effects.push({ type: "burst", x: LEDGER.x, y: LEDGER.y, life: 0.9, maxLife: 0.9, color: "#e8ca83", size: 60 });
        },
        95
      );
    }
    for (const wisp of this.wisps) {
      if (wisp.collected) continue;
      const dist = Math.hypot(wisp.x - p.x, wisp.y - p.y);
      consider(
        dist,
        { key: "F", label: `Gather ${wisp.name}`, kind: "item" },
        () => {
          wisp.collected = true;
          this.audioSfx?.("wisp");
          const found = this.wisps.filter((w) => w.collected).length;
          this.cb.onToast(`Wind wisp gathered · ${found}/8`, "jade");
          this.effects.push({ type: "burst", x: wisp.x, y: wisp.y, life: 1, maxLife: 1, color: "#bde4d8", size: 58 });
          this.grantReward(18, 0);
        },
        92
      );
    }
    for (const wp of WAYPOINTS) {
      if (this.discovered.has(wp.id)) continue;
      const dist = Math.hypot(wp.x - p.x, wp.y - p.y);
      consider(
        dist,
        { key: "F", label: "Attune to the waypoint", kind: "waypoint" },
        () => {
          this.discovered.add(wp.id);
          this.audioSfx?.("waypoint");
          this.cb.onToast(`${wp.name} discovered. Fast travel unlocked.`, "jade");
          this.effects.push({ type: "ring", x: wp.x, y: wp.y, life: 1.4, maxLife: 1.4, color: "#c7e0c0", size: 130 });
          const landmark = LANDMARKS.find((l) => l.id === wp.landmarkId);
          if (landmark) this.cb.onDiscover(landmark.name, landmark.hanzi);
        },
        112
      );
    }
    return best as { dist: number; prompt: Prompt; action: () => void } | null;
  }

  interact() {
    if (this.paused || this.player.dead) return;
    this.findInteraction()?.action();
  }

  /* --------------------------- combat ----------------------------- */

  attack() {
    if (this.paused || this.player.dead || this.player.attackCd > 0) return;
    const p = this.player;
    p.attackCd = 0.32;
    p.attackTimer = 0.24;
    p.combo = p.comboWindow > 0 ? (p.combo % 3) + 1 : 1;
    p.comboWindow = 0.85;
    this.audioSfx?.(p.combo === 3 ? "slashHeavy" : "slash");
    const angle = p.dir;
    this.effects.push({
      type: "slash",
      x: p.x,
      y: p.y - 22,
      life: 0.25,
      maxLife: 0.25,
      angle,
      color: p.combo === 3 ? "#f7df9a" : "#e8f0de",
      size: p.combo === 3 ? 98 : 82,
    });
    const damage = p.attack + p.combo * 7 + p.level * 2;
    for (const enemy of this.enemies) {
      if (enemy.dead > 0) continue;
      const d = Math.hypot(enemy.x - p.x, enemy.y - p.y);
      if (d > (enemy.boss ? 145 : 108)) continue;
      const a = Math.atan2(enemy.y - p.y, enemy.x - p.x);
      let diff = Math.abs(((a - angle + Math.PI * 3) % TAU) - Math.PI);
      if (diff > 1.2) continue;
      diff = diff; // kept for readability of the cone
      this.hitEnemy(enemy, damage);
    }
    // Third strike sends a small forward gust.
    if (p.combo === 3) {
      this.effects.push({ type: "ring", x: p.x + Math.cos(angle) * 58, y: p.y - 20 + Math.sin(angle) * 58, life: 0.45, maxLife: 0.45, color: "#f5e6b0", size: 54 });
    }
  }

  private hitEnemy(enemy: Enemy, damage: number) {
    const p = this.player;
    enemy.hp -= damage;
    enemy.hurt = 0.18;
    const a = Math.atan2(enemy.y - p.y, enemy.x - p.x);
    enemy.x += Math.cos(a) * 16;
    enemy.y += Math.sin(a) * 12;
    enemy.wander = 0.5;
    this.effects.push({ type: "spark", x: enemy.x, y: enemy.y - 24, life: 0.34, maxLife: 0.34, color: "#ffe6a3", size: 28 });
    this.effects.push({
      type: "text",
      x: enemy.x + (Math.random() - 0.5) * 18,
      y: enemy.y - 56,
      life: 0.9,
      maxLife: 0.9,
      color: "#f7edcf",
      text: `${damage}`,
    });
    this.audioSfx?.("hit");
    if (enemy.hp <= 0) {
      enemy.dead = 1.1;
      const reward = enemy.boss ? 420 : 42 + enemy.level * 10;
      const jade = enemy.boss ? 160 : 8 + enemy.level * 3;
      this.effects.push({ type: "burst", x: enemy.x, y: enemy.y - 25, life: 0.8, maxLife: 0.8, color: "#c7d6ae", size: enemy.boss ? 90 : 42 });
      this.player.renown += enemy.boss ? 40 : 4;
      this.grantReward(reward, jade);
      if (enemy.boss) {
        this.bossDefeated = true;
        this.duelActive = false;
        this.cb.onBossDefeated();
        this.cb.onToast("Yan yields. The Hollow Shrine grows quiet.", "gold");
      }
    }
  }

  dash() {
    const p = this.player;
    if (p.dashCd > 0 || p.qi < 16 || this.paused || p.dead) return;
    p.qi -= 16;
    p.qiRegenDelay = 1.1;
    p.dashCd = 0.72;
    p.dashTimer = 0.14;
    p.invuln = 0.32;
    this.audioSfx?.("dash");
    this.effects.push({ type: "burst", x: p.x, y: p.y + 6, life: 0.36, maxLife: 0.36, color: "#d4e3c6", size: 42 });
  }

  useSkill(slot: "q" | "e" | "r") {
    const p = this.player;
    if (p.dead || this.paused) return;
    const qCost = 18;
    const eCost = 34;
    const rCost = 55;
    if (slot === "q" && p.qCd <= 0 && p.qi >= qCost) {
      p.qCd = 4;
      p.qi -= qCost;
      p.qiRegenDelay = 1.3;
      p.dashTimer = 0.22;
      p.invuln = 0.4;
      this.audioSfx?.("gale");
      this.effects.push({ type: "ring", x: p.x, y: p.y - 20, life: 0.7, maxLife: 0.7, color: "#d4e8cf", size: 94 });
      for (const enemy of this.enemies) {
        if (enemy.dead) continue;
        const d = Math.hypot(enemy.x - p.x, enemy.y - p.y);
        if (d < 145) this.hitEnemy(enemy, p.attack + 22);
      }
    }
    if (slot === "e" && p.eCd <= 0 && p.qi >= eCost) {
      p.eCd = 8;
      p.qi -= eCost;
      p.qiRegenDelay = 1.3;
      this.audioSfx?.("petals");
      this.effects.push({ type: "ring", x: p.x, y: p.y - 10, life: 1, maxLife: 1, color: "#efcad3", size: 160 });
      for (let i = 0; i < 18; i++) {
        this.effects.push({
          type: "leaf",
          x: p.x,
          y: p.y - 20,
          life: 0.8 + Math.random() * 0.4,
          maxLife: 1.2,
          angle: Math.random() * TAU,
          vx: Math.cos(Math.random() * TAU) * (70 + Math.random() * 110),
          vy: Math.sin(Math.random() * TAU) * (45 + Math.random() * 55) - 40,
          color: Math.random() > 0.5 ? "#e7b8c4" : "#f2e3cd",
          size: 3 + Math.random() * 4,
        });
      }
      for (const enemy of this.enemies) {
        if (enemy.dead) continue;
        if (Math.hypot(enemy.x - p.x, enemy.y - p.y) < 220) this.hitEnemy(enemy, p.attack + 34);
      }
    }
    if (slot === "r" && p.rCd <= 0 && p.qi >= rCost) {
      p.rCd = 26;
      p.qi -= rCost;
      p.qiRegenDelay = 1.6;
      p.invuln = 0.9;
      this.audioSfx?.("ultimate");
      this.effects.push({ type: "ring", x: p.x, y: p.y - 10, life: 1.8, maxLife: 1.8, color: "#f5dfa2", size: 260 });
      for (let i = 0; i < 40; i++) {
        this.effects.push({
          type: "leaf",
          x: p.x,
          y: p.y - 15,
          life: 1 + Math.random() * 0.7,
          maxLife: 1.7,
          angle: Math.random() * TAU,
          vx: Math.cos(i) * (120 + Math.random() * 220),
          vy: Math.sin(i) * (90 + Math.random() * 190) - 30,
          color: i % 2 ? "#f3e5b1" : "#cfd8b3",
          size: 3 + Math.random() * 5,
        });
      }
      for (const enemy of this.enemies) {
        if (enemy.dead) continue;
        if (Math.hypot(enemy.x - p.x, enemy.y - p.y) < 300) this.hitEnemy(enemy, p.attack + 68);
      }
      this.cb.onToast("Tempest of Ten Thousand Leaves.", "gold");
    }
  }

  private damagePlayer(amount: number) {
    const p = this.player;
    if (p.invuln > 0 || p.dead) return;
    const damage = Math.max(2, Math.round(amount - p.defense * 0.7));
    p.hp = Math.max(0, p.hp - damage);
    p.invuln = 0.65;
    p.hurtFlash = 0.35;
    this.effects.push({ type: "text", x: p.x, y: p.y - 62, life: 0.8, maxLife: 0.8, color: "#e4a392", text: `-${damage}` });
    this.audioSfx?.("hurt");
    if (p.hp <= 0) {
      p.dead = true;
      this.cb.onDeath();
    }
  }

  /* ---------------------------- loop ------------------------------ */

  private makeSnapshot(): Snapshot {
    const hour = Math.floor(this.timeOfDay);
    const minute = Math.floor((this.timeOfDay % 1) * 60);
    const period: Snapshot["period"] = hour >= 5 && hour < 8 ? "dawn" : hour >= 8 && hour < 17 ? "day" : hour >= 17 && hour < 20 ? "dusk" : "night";
    const displayHour = hour % 12 === 0 ? 12 : hour % 12;
    return {
      x: Math.round(this.player.x),
      y: Math.round(this.player.y),
      hp: Math.round(this.player.hp),
      maxHp: Math.round(this.player.maxHp),
      qi: Math.round(this.player.qi),
      maxQi: this.player.maxQi,
      level: this.player.level,
      xp: this.player.xp,
      xpNext: this.player.xpNext,
      jade: this.player.jade,
      renown: this.player.renown,
      region: this.regionName,
      timeLabel: `${displayHour}:${String(minute).padStart(2, "0")} ${hour >= 12 ? "PM" : "AM"}`,
      period,
      combo: this.player.combo,
      ledgerFound: this.ledgerFound,
      wispsFound: this.wisps.filter((w) => w.collected).length,
      bossDefeated: this.bossDefeated,
      discovered: Array.from(this.discovered),
      cooldowns: { q: this.player.qCd, e: this.player.eCd, r: this.player.rCd, dash: this.player.dashCd },
      attack: this.player.attack,
      defense: this.player.defense,
      duelActive: this.duelActive,
      bossHp: Math.max(0, Math.round(this.enemies.find((e) => e.kind === "boss")?.hp ?? 0)),
      bossMaxHp: this.enemies.find((e) => e.kind === "boss")?.maxHp ?? 0,
      bossName: "Yan the Unbowed",
      bossLevel: 8,
    };
  }

  getSaveState(): SaveState {
    return {
      x: this.player.x,
      y: this.player.y,
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      qi: this.player.qi,
      level: this.player.level,
      xp: this.player.xp,
      xpNext: this.player.xpNext,
      jade: this.player.jade,
      renown: this.player.renown,
      attack: this.player.attack,
      defense: this.player.defense,
      ledgerFound: this.ledgerFound,
      bossDefeated: this.bossDefeated,
      wispsFound: this.wisps.filter((w) => w.collected).length,
      discovered: Array.from(this.discovered),
      timeOfDay: this.timeOfDay,
    };
  }

  applySave(save: SaveState) {
    const p = this.player;
    p.maxHp = Math.max(120, save.maxHp);
    p.hp = clamp(save.hp, 1, p.maxHp);
    p.qi = clamp(save.qi, 0, p.maxQi);
    p.level = save.level;
    p.xp = save.xp;
    p.xpNext = save.xpNext;
    p.jade = save.jade;
    p.renown = save.renown;
    p.attack = save.attack;
    p.defense = save.defense;
    this.ledgerFound = save.ledgerFound;
    this.bossDefeated = save.bossDefeated;
    this.discovered = new Set(["wp-wutong", ...save.discovered]);
    this.timeOfDay = save.timeOfDay;
    this.wisps.forEach((wisp, index) => {
      wisp.collected = index < save.wispsFound;
    });
    if (this.bossDefeated) this.enemies = this.enemies.filter((enemy) => enemy.kind !== "boss");
    this.setPlayerPosition(save.x, save.y, false);
  }

  private loop(now: number) {
    if (this.destroyed) return;
    const rawDt = (now - this.lastTime) / 1000;
    const dt = Math.min(rawDt || 0, 0.04);
    this.lastTime = now;
    if (!this.paused) this.update(dt);
    this.render();
    this.snapTimer += rawDt;
    this.promptTimer += rawDt;
    if (this.snapTimer > 0.11) {
      this.snapTimer = 0;
      this.cb.onSnapshot(this.makeSnapshot());
    }
    if (this.promptTimer > 0.15 && !this.paused) {
      this.promptTimer = 0;
      const found = this.player.dead ? null : this.findInteraction();
      const next = found ? found.prompt : null;
      if (JSON.stringify(next) !== JSON.stringify(this.currentPrompt)) {
        this.currentPrompt = next;
        this.cb.onPrompt(next);
      }
    }
    this.raf = requestAnimationFrame(this.loop);
  }

  private update(dt: number) {
    this.elapsed += dt;
    this.timeOfDay = (this.timeOfDay + dt * 0.035) % 24;
    const p = this.player;
    p.attackCd = Math.max(0, p.attackCd - dt);
    p.attackTimer = Math.max(0, p.attackTimer - dt);
    p.comboWindow = Math.max(0, p.comboWindow - dt);
    if (p.comboWindow <= 0) p.combo = 0;
    p.dashCd = Math.max(0, p.dashCd - dt);
    p.dashTimer = Math.max(0, p.dashTimer - dt);
    p.qCd = Math.max(0, p.qCd - dt);
    p.eCd = Math.max(0, p.eCd - dt);
    p.rCd = Math.max(0, p.rCd - dt);
    p.invuln = Math.max(0, p.invuln - dt);
    p.hurtFlash = Math.max(0, p.hurtFlash - dt);
    p.qiRegenDelay = Math.max(0, p.qiRegenDelay - dt);
    if (p.qiRegenDelay <= 0) p.qi = Math.min(p.maxQi, p.qi + dt * 16);
    if (p.hp > 0 && p.hp < p.maxHp && p.invuln <= 0) p.hp = Math.min(p.maxHp, p.hp + dt * 1.1);

    if (p.dead) {
      this.updateEffects(dt);
      return;
    }

    // Input vector.
    let ix = this.touch.x;
    let iy = this.touch.y;
    if (this.keys.has("a") || this.keys.has("arrowleft")) ix -= 1;
    if (this.keys.has("d") || this.keys.has("arrowright")) ix += 1;
    if (this.keys.has("w") || this.keys.has("arrowup")) iy -= 1;
    if (this.keys.has("s") || this.keys.has("arrowdown")) iy += 1;
    const len = Math.hypot(ix, iy);
    if (len > 1) {
      ix /= len;
      iy /= len;
    }
    p.moving = Math.abs(ix) + Math.abs(iy) > 0.08;
    const sprint = (this.keys.has("shift") || this.touch.sprint) && p.qi > 2 && p.moving;
    p.sprinting = sprint;
    let speed = sprint ? 390 : 242;
    if (p.dashTimer > 0) speed = 760;
    if (p.moving) {
      if (ix || iy) p.dir = Math.atan2(iy, ix);
      p.walkPhase += dt * (sprint ? 14 : 9);
      if (sprint) {
        p.qi = Math.max(0, p.qi - dt * 15);
        p.qiRegenDelay = 0.7;
      }
      const nx = p.x + ix * speed * dt;
      const ny = p.y + iy * speed * dt;
      if (!this.isBlocked(nx, p.y)) p.x = nx;
      if (!this.isBlocked(p.x, ny)) p.y = ny;
      if (Math.random() < dt * (sprint ? 9 : 3)) {
        this.effects.push({
          type: "leaf",
          x: p.x - ix * 10 + (Math.random() - 0.5) * 10,
          y: p.y + 4,
          life: 0.65,
          maxLife: 0.65,
          vx: -ix * 22 + (Math.random() - 0.5) * 30,
          vy: -iy * 22 - 8 - Math.random() * 16,
          color: Math.random() > 0.5 ? "#d9d3ad" : "#c3cba6",
          size: 2 + Math.random() * 2,
        });
      }
    } else {
      p.walkPhase += dt * 2;
    }

    // Enemy artificial intelligence.
    for (const enemy of this.enemies) {
      enemy.hurt = Math.max(0, enemy.hurt - dt);
      enemy.attackCd = Math.max(0, enemy.attackCd - dt);
      if (enemy.dead > 0) {
        enemy.dead -= dt;
        if (enemy.dead <= 0) enemy.dead = -1;
        continue;
      }
      if (enemy.dead < 0) continue;
      const dx = p.x - enemy.x;
      const dy = p.y - enemy.y;
      const dist = Math.hypot(dx, dy);
      const homeDist = Math.hypot(enemy.x - enemy.homeX, enemy.y - enemy.homeY);
      const aggro = (enemy.boss ? this.duelActive : true) && dist < enemy.radius && homeDist < (enemy.boss ? 1000 : 700);
      if (aggro) {
        enemy.targetX = p.x;
        enemy.targetY = p.y;
        enemy.dir = Math.atan2(dy, dx);
        const reach = enemy.boss ? 92 : 64;
        if (dist > reach) {
          const sp = enemy.boss ? 120 : enemy.kind === "wolf" ? 145 : 108;
          const nx = enemy.x + (dx / dist) * sp * dt;
          const ny = enemy.y + (dy / dist) * sp * dt;
          if (!this.isBlocked(nx, enemy.y)) enemy.x = nx;
          if (!this.isBlocked(enemy.x, ny)) enemy.y = ny;
        } else if (enemy.attackCd <= 0) {
          enemy.attackCd = enemy.boss ? 1.1 : 1.5;
          this.effects.push({ type: "slash", x: enemy.x, y: enemy.y - 22, life: 0.2, maxLife: 0.2, angle: enemy.dir, color: "#d89483", size: enemy.boss ? 100 : 65 });
          this.damagePlayer(enemy.boss ? 25 : 11 + enemy.level);
        }
      } else {
        enemy.wander -= dt;
        if (enemy.wander <= 0) {
          enemy.wander = 1.8 + Math.random() * 3;
          enemy.targetX = enemy.homeX + (Math.random() - 0.5) * 120;
          enemy.targetY = enemy.homeY + (Math.random() - 0.5) * 100;
        }
        const wx = enemy.targetX - enemy.x;
        const wy = enemy.targetY - enemy.y;
        if (Math.hypot(wx, wy) > 8) {
          enemy.dir = Math.atan2(wy, wx);
          enemy.x += (wx / Math.hypot(wx, wy)) * 22 * dt;
          enemy.y += (wy / Math.hypot(wx, wy)) * 22 * dt;
        }
      }
    }

    // Camera eases toward a point slightly ahead of the player.
    const lead = this.player.moving ? 45 : 0;
    const targetX = p.x + Math.cos(p.dir) * lead - this.width / this.zoom / 2;
    const targetY = p.y + Math.sin(p.dir) * lead - this.height / this.zoom / 2;
    this.camX = clamp(lerp(this.camX, targetX, 1 - Math.pow(0.001, dt)), 0, Math.max(0, WORLD.width - this.width / this.zoom));
    this.camY = clamp(lerp(this.camY, targetY, 1 - Math.pow(0.001, dt)), 0, Math.max(0, WORLD.height - this.height / this.zoom));

    // Region discovery.
    let nearest = LANDMARKS[0];
    let nearestDist = Infinity;
    for (const l of LANDMARKS) {
      const d = Math.hypot(l.x - p.x, l.y - p.y);
      if (d < nearestDist) {
        nearest = l;
        nearestDist = d;
      }
    }
    this.regionName = nearestDist < 640 ? nearest.name : p.y < 1700 ? "Cloudstep Foothills" : p.x > 4300 ? "The Eastern Red Road" : p.x < 2300 ? "The Western Tea Road" : "Wutong Vale";
    if (nearestDist < 640 && !this.regionsSeen.has(nearest.id) && this.eventTimer <= 0) {
      this.regionsSeen.add(nearest.id);
      this.eventTimer = 14;
      this.cb.onDiscover(nearest.name, nearest.hanzi);
    }
    this.eventTimer = Math.max(0, this.eventTimer - dt);

    this.updateEffects(dt);
  }

  private updateEffects(dt: number) {
    for (const e of this.effects) {
      e.life -= dt;
      if (e.vx || e.vy) {
        e.x += (e.vx || 0) * dt;
        e.y += (e.vy || 0) * dt;
        e.vy = (e.vy || 0) + 130 * dt;
        e.vx = (e.vx || 0) * 0.985;
      }
    }
    this.effects = this.effects.filter((e) => e.life > 0);
    this.wisps.forEach((w) => {
      w.phase += dt * 1.2;
    });
  }

  /* --------------------------- render ----------------------------- */

  private render() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = "#7d8d6e";
    ctx.fillRect(0, 0, w, h);
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-this.camX, -this.camY);
    const view = {
      x: this.camX,
      y: this.camY,
      w: w / this.zoom,
      h: h / this.zoom,
    };
    const inView = (x: number, y: number, pad = 160) =>
      x > view.x - pad && x < view.x + view.w + pad && y > view.y - pad && y < view.y + view.h + pad;

    // Ground base and broad ink washes.
    ctx.fillStyle = "#8f9e79";
    ctx.fillRect(view.x - 10, view.y - 10, view.w + 20, view.h + 20);
    for (const patch of this.meadowPatches) {
      if (!inView(patch.x, patch.y, 500)) continue;
      ctx.globalAlpha = 0.42;
      ctx.fillStyle = patch.color;
      ctx.beginPath();
      ctx.ellipse(patch.x, patch.y, patch.rx, patch.ry, 0.4, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    this.drawMountains(ctx, view);
    this.drawWater(ctx, inView);
    this.drawRoads(ctx);
    this.drawGroundDetails(ctx, view, inView);
    this.drawShrineGround(ctx, inView);
    this.drawBridge(ctx);

    // Depth-sorted scenery and actors.
    type Renderable = { y: number; draw: () => void };
    const items: Renderable[] = [];

    for (const tree of this.trees) {
      if (!inView(tree.x, tree.y, 200)) continue;
      items.push({ y: tree.y + (tree.type === "bamboo" ? 40 : 10), draw: () => this.drawTree(ctx, tree) });
    }
    for (const b of BUILDINGS) {
      if (!inView(b.x + b.w / 2, b.y + b.h / 2, 360)) continue;
      items.push({ y: b.y + b.h + 20, draw: () => this.drawBuilding(ctx, b) });
    }
    for (const wisp of this.wisps) {
      if (wisp.collected || !inView(wisp.x, wisp.y, 100)) continue;
      items.push({ y: wisp.y + 40, draw: () => this.drawWisp(ctx, wisp) });
    }
    if (!this.ledgerFound && inView(LEDGER.x, LEDGER.y, 120)) {
      items.push({ y: LEDGER.y + 20, draw: () => this.drawLedger(ctx) });
    }
    for (const wp of WAYPOINTS) {
      if (!inView(wp.x, wp.y, 140)) continue;
      items.push({ y: wp.y + 46, draw: () => this.drawWaypoint(ctx, wp) });
    }
    for (const npc of NPCS) {
      if (npc.id === "yan" && this.duelActive && !this.bossDefeated) continue;
      if (!inView(npc.x, npc.y, 160)) continue;
      items.push({ y: npc.y + 20, draw: () => this.drawNpc(ctx, npc) });
    }
    for (const enemy of this.enemies) {
      if (enemy.dead !== 0) continue;
      if (!inView(enemy.x, enemy.y, 180)) continue;
      items.push({ y: enemy.y + 20, draw: () => this.drawEnemy(ctx, enemy) });
    }
    for (const prop of this.props) {
      if (!inView(prop.x, prop.y, 150)) continue;
      items.push({ y: prop.y, draw: () => this.drawProp(ctx, prop) });
    }
    if (inView(this.player.x, this.player.y, 150)) {
      items.push({ y: this.player.y + 20, draw: () => this.drawPlayer(ctx) });
    }
    items.sort((a, b) => a.y - b.y);
    for (const item of items) item.draw();

    this.drawEffects(ctx);
    this.drawAmbient(ctx, view);
    this.drawLight(ctx, view);
    if (this.grainPattern) {
      ctx.save();
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = this.grainPattern;
      ctx.fillRect(view.x - 20, view.y - 20, view.w + 40, view.h + 40);
      ctx.restore();
    }
    this.drawInteractionGlow(ctx);
  }

  private drawMountains(ctx: CanvasRenderingContext2D, view: { x: number; y: number; w: number; h: number }) {
    // Layered shan-shui ridges across the northern horizon of the map.
    const ridges = [
      { y: 320, color: "#687d67", peaks: 12, spacing: 330, h: 230 },
      { y: 560, color: "#748871", peaks: 14, spacing: 290, h: 170 },
      { y: 850, color: "#809477", peaks: 16, spacing: 270, h: 115 },
    ];
    for (const ridge of ridges) {
      if (view.y > ridge.y + ridge.h + 250 || view.y + view.h < ridge.y - 350) continue;
      ctx.beginPath();
      ctx.moveTo(-200, ridge.y + 240);
      for (let i = -1; i < ridge.peaks + 2; i++) {
        const x = i * ridge.spacing + Math.sin(i * 8.7) * 110;
        const peak = ridge.y - Math.abs(Math.sin(i * 3.1 + 1.3)) * ridge.h;
        ctx.lineTo(x, peak);
        ctx.lineTo(x + ridge.spacing * 0.55, ridge.y + 40 + Math.cos(i * 4.3) * 40);
      }
      ctx.lineTo(ridge.peaks * ridge.spacing + 600, ridge.y + 300);
      ctx.closePath();
      ctx.fillStyle = ridge.color;
      ctx.globalAlpha = 0.5;
      ctx.fill();
      ctx.globalAlpha = 0.22;
      ctx.strokeStyle = "#eef0dc";
      ctx.lineWidth = 3;
      for (let i = 0; i < ridge.peaks; i++) {
        const x = i * ridge.spacing + Math.sin(i * 8.7) * 110;
        const peak = ridge.y - Math.abs(Math.sin(i * 3.1 + 1.3)) * ridge.h;
        ctx.beginPath();
        ctx.moveTo(x, peak + 30);
        ctx.lineTo(x + 45, ridge.y + 50);
        ctx.lineTo(x - 40, ridge.y + 110);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    // Mist ribbons caught between peaks.
    for (let i = 0; i < 5; i++) {
      if (view.y > 1300) break;
      const y = 480 + i * 130;
      const grad = ctx.createLinearGradient(0, y, 0, y + 100);
      grad.addColorStop(0, "rgba(236,236,217,0)");
      grad.addColorStop(0.45, "rgba(238,238,221,0.22)");
      grad.addColorStop(1, "rgba(238,238,221,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(view.x - 100, y, view.w + 200, 110);
    }
  }

  private riverTrace(ctx: CanvasRenderingContext2D) {
    ctx.beginPath();
    ctx.moveTo(RIVER[0][0], RIVER[0][1]);
    for (let i = 1; i < RIVER.length - 1; i++) {
      const xc = (RIVER[i][0] + RIVER[i + 1][0]) / 2;
      const yc = (RIVER[i][1] + RIVER[i + 1][1]) / 2;
      ctx.quadraticCurveTo(RIVER[i][0], RIVER[i][1], xc, yc);
    }
    const last = RIVER[RIVER.length - 1];
    ctx.lineTo(last[0], last[1]);
  }

  private drawWater(ctx: CanvasRenderingContext2D, inView: (x: number, y: number, p?: number) => boolean) {
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const riverGrad = ctx.createLinearGradient(0, 1200, WORLD.width, 4000);
    riverGrad.addColorStop(0, "#6f9994");
    riverGrad.addColorStop(0.45, "#587f80");
    riverGrad.addColorStop(1, "#476c72");
    // wide river body
    this.riverTrace(ctx);
    ctx.strokeStyle = "#7d9179";
    ctx.lineWidth = 250;
    ctx.stroke();
    this.riverTrace(ctx);
    ctx.strokeStyle = riverGrad;
    ctx.lineWidth = 218;
    ctx.stroke();
    this.riverTrace(ctx);
    ctx.strokeStyle = "rgba(223,235,211,0.17)";
    ctx.lineWidth = 8;
    ctx.stroke();

    // Lake.
    if (inView(LAKE.x, LAKE.y, 700)) {
      ctx.beginPath();
      ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx + 38, LAKE.ry + 38, -0.08, 0, TAU);
      ctx.fillStyle = "#87977c";
      ctx.fill();
      const lg = ctx.createRadialGradient(LAKE.x - 120, LAKE.y - 80, 40, LAKE.x, LAKE.y, LAKE.rx);
      lg.addColorStop(0, "#7ca7a0");
      lg.addColorStop(0.55, "#5e8987");
      lg.addColorStop(1, "#496f74");
      ctx.beginPath();
      ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, -0.08, 0, TAU);
      ctx.fillStyle = lg;
      ctx.fill();
      ctx.globalAlpha = 0.26;
      ctx.strokeStyle = "#d8e6d6";
      ctx.lineWidth = 2;
      for (let ring = 1; ring <= 3; ring++) {
        ctx.beginPath();
        ctx.ellipse(LAKE.x, LAKE.y + 20 * ring, LAKE.rx * (0.9 - ring * 0.18), LAKE.ry * (0.9 - ring * 0.18), -0.08, 0, TAU);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      // Lotus pads.
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * TAU;
        if (!inView(LAKE.x + Math.cos(a) * 400, LAKE.y + Math.sin(a) * 220)) continue;
        const x = LAKE.x + Math.cos(a) * (LAKE.rx * 0.55 + (i % 4) * 40);
        const y = LAKE.y + Math.sin(a) * (LAKE.ry * 0.55 + (i % 3) * 26);
        ctx.fillStyle = i % 3 ? "rgba(92,122,78,0.85)" : "rgba(122,142,98,0.85)";
        ctx.beginPath();
        ctx.ellipse(x, y, 12, 5, a, 0, TAU);
        ctx.fill();
        if (i % 5 === 0) {
          ctx.fillStyle = "#d9c2c6";
          ctx.beginPath();
          ctx.arc(x, y - 5, 3.2, 0, TAU);
          ctx.fill();
        }
      }
    }

    // Animated ripples.
    for (const r of this.ripples) {
      if (!inView(r.x, r.y, 50)) continue;
      const fade = 0.16 + Math.sin(this.elapsed * 1.1 + r.phase) * 0.07;
      ctx.globalAlpha = fade;
      ctx.strokeStyle = "#e8f0df";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(r.x - r.len / 2, r.y);
      ctx.quadraticCurveTo(r.x, r.y - 2, r.x + r.len / 2, r.y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  private drawRoads(ctx: CanvasRenderingContext2D) {
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const road of ROADS) {
      ctx.beginPath();
      const pts = road.points;
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length - 1; i++) {
        const xc = (pts[i][0] + pts[i + 1][0]) / 2;
        const yc = (pts[i][1] + pts[i + 1][1]) / 2;
        ctx.quadraticCurveTo(pts[i][0], pts[i][1], xc, yc);
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(last[0], last[1]);
      ctx.strokeStyle = "rgba(161,150,117,0.48)";
      ctx.lineWidth = 48;
      ctx.stroke();
      ctx.strokeStyle = "#c5b993";
      ctx.lineWidth = 28;
      ctx.stroke();
      ctx.strokeStyle = "rgba(231,220,185,0.24)";
      ctx.lineWidth = 5;
      ctx.stroke();
    }
  }

  private drawBridge(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.translate(3010, 2760);
    ctx.rotate(-0.82);
    ctx.fillStyle = "rgba(44,42,36,0.28)";
    roundRect(ctx, -104, 20, 208, 30, 8);
    ctx.fill();
    ctx.fillStyle = "#8d704f";
    roundRect(ctx, -112, -32, 224, 58, 5);
    ctx.fill();
    ctx.fillStyle = "#a8875f";
    for (let i = -104; i < 112; i += 16) {
      ctx.fillStyle = i % 32 === 0 ? "#9b7c56" : "#b19367";
      ctx.fillRect(i, -30, 13, 54);
    }
    ctx.strokeStyle = "#5e4b38";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-112, -30);
    ctx.lineTo(112, -30);
    ctx.moveTo(-112, 24);
    ctx.lineTo(112, 24);
    ctx.stroke();
    ctx.strokeStyle = "#6b573f";
    ctx.lineWidth = 3;
    for (const x of [-104, 104]) {
      ctx.beginPath();
      ctx.moveTo(x, -32);
      ctx.lineTo(x, -58);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-112, -57);
    ctx.lineTo(112, -57);
    ctx.stroke();
    ctx.restore();
  }

  private drawGroundDetails(ctx: CanvasRenderingContext2D, view: { x: number; y: number; w: number; h: number }, inView: (x: number, y: number, p?: number) => boolean) {
    ctx.lineCap = "round";
    for (const stone of this.stones) {
      if (!inView(stone.x, stone.y, 30)) continue;
      ctx.save();
      ctx.translate(stone.x, stone.y);
      ctx.rotate(stone.a);
      ctx.fillStyle = "rgba(80,89,67,0.4)";
      ctx.beginPath();
      ctx.ellipse(2, 4, stone.s, stone.s * 0.7, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "#a6aa8d";
      ctx.beginPath();
      ctx.rect(-stone.s / 2, -stone.s * 0.5, stone.s, stone.s * 0.65);
      ctx.fill();
      ctx.restore();
    }
    // Fine grass strokes with a cheaper deterministic distribution.
    const step = 74;
    const startX = Math.floor((view.x - 60) / step) * step;
    const startY = Math.floor((view.y - 60) / step) * step;
    for (let y = startY; y < view.y + view.h + 60; y += step) {
      for (let x = startX; x < view.x + view.w + 60; x += step) {
        const seed = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
        const gx = x + seed * 58;
        const gy = y + ((seed * 13.3) % 1) * 58;
        if (this.isWater(gx, gy)) continue;
        if (!inView(gx, gy, 20)) continue;
        const col = seed > 0.55 ? "rgba(62,82,55,0.28)" : "rgba(215,213,170,0.23)";
        ctx.strokeStyle = col;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.quadraticCurveTo(gx + 3, gy - 7, gx + seed * 7 - 3, gy - 12);
        ctx.moveTo(gx + 2, gy);
        ctx.quadraticCurveTo(gx + 6, gy - 5, gx + 8, gy - 8);
        ctx.stroke();
      }
    }
  }

  private drawShrineGround(ctx: CanvasRenderingContext2D, inView: (x: number, y: number, p?: number) => boolean) {
    void inView;
    for (const m of LANDMARKS) {
      if (!inView(m.x, m.y, 320)) continue;
      if (m.kind === "ruins") {
        ctx.fillStyle = "rgba(100,106,84,0.4)";
        ctx.beginPath();
        ctx.ellipse(m.x, m.y, 330, 210, 0.2, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = "rgba(214,207,174,0.35)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(m.x, m.y, 190, 130, 0.2, 0, TAU);
        ctx.stroke();
        // Broken bell.
        ctx.fillStyle = "#6f6c58";
        ctx.beginPath();
        ctx.moveTo(m.x - 10, m.y - 65);
        ctx.quadraticCurveTo(m.x - 58, m.y - 20, m.x - 48, m.y + 20);
        ctx.lineTo(m.x + 46, m.y + 20);
        ctx.quadraticCurveTo(m.x + 54, m.y - 25, m.x + 8, m.y - 66);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#3f4438";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(m.x + 10, m.y - 58);
        ctx.lineTo(m.x + 28, m.y + 16);
        ctx.stroke();
      }
      if (m.kind === "temple") {
        ctx.fillStyle = "rgba(88,99,83,0.26)";
        ctx.beginPath();
        ctx.ellipse(m.x, m.y + 110, 280, 155, 0, 0, TAU);
        ctx.fill();
      }
    }
    // Bamboo grove floor shadows.
    if (inView(LANDMARKS[1].x, LANDMARKS[1].y, 700)) {
      const grad = ctx.createRadialGradient(LANDMARKS[1].x, LANDMARKS[1].y, 50, LANDMARKS[1].x, LANDMARKS[1].y, 760);
      grad.addColorStop(0, "rgba(54,83,56,0.22)");
      grad.addColorStop(1, "rgba(54,83,56,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(LANDMARKS[1].x - 800, LANDMARKS[1].y - 800, 1600, 1600);
    }
  }

  private drawTree(ctx: CanvasRenderingContext2D, tree: Tree) {
    const t = this.elapsed;
    const sway = Math.sin(t * 0.8 + tree.seed) * 2.5;
    ctx.save();
    ctx.translate(tree.x, tree.y);
    ctx.scale(tree.s, tree.s);
    // ground shadow
    ctx.fillStyle = "rgba(49,58,45,0.2)";
    ctx.beginPath();
    ctx.ellipse(3, 3, 22, 7, 0, 0, TAU);
    ctx.fill();

    if (tree.type === "pine") {
      ctx.fillStyle = "#514c3d";
      ctx.fillRect(-3, -28, 6, 32);
      const layers = [
        { y: -42, w: 28, c: "#435b45" },
        { y: -64, w: 24, c: "#3c533f" },
        { y: -84, w: 18, c: "#496149" },
      ];
      for (const l of layers) {
        ctx.fillStyle = l.c;
        ctx.beginPath();
        ctx.moveTo(sway, l.y - 34);
        ctx.lineTo(-l.w + sway * 0.3, l.y + 18);
        ctx.quadraticCurveTo(-l.w * 0.4, l.y + 8, 2 + sway, l.y + 12);
        ctx.quadraticCurveTo(l.w * 0.4, l.y + 8, l.w + sway * 0.3, l.y + 18);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "rgba(180,190,152,0.18)";
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    } else if (tree.type === "bamboo") {
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * 9 + sway * (i + 1) * 0.4;
        const h = 80 + tree.seed % 30;
        ctx.strokeStyle = "#718357";
        ctx.lineWidth = 4 - i * 0.6;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.quadraticCurveTo(x + sway * 0.6, -h * 0.55, x + sway, -h);
        ctx.stroke();
        ctx.strokeStyle = "rgba(46,65,42,0.6)";
        ctx.lineWidth = 1.2;
        for (let j = 1; j < 5; j++) {
          ctx.beginPath();
          ctx.moveTo(x - 3, -h * (j / 5));
          ctx.lineTo(x + 3, -h * (j / 5));
          ctx.stroke();
        }
        ctx.fillStyle = "#5f7950";
        for (let j = 0; j < 4; j++) {
          const ly = -h + 12 + j * 12;
          const side = j % 2 ? 1 : -1;
          ctx.beginPath();
          ctx.ellipse(x + side * 14 + sway, ly, 17, 4, side * 0.35, 0, TAU);
          ctx.fill();
        }
      }
    } else if (tree.type === "maple") {
      ctx.strokeStyle = "#5f4f3d";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-5, -30, sway + 4, -54);
      ctx.moveTo(1, -38);
      ctx.lineTo(-17 + sway, -51);
      ctx.stroke();
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU + tree.seed;
        ctx.fillStyle = i % 2 ? "#a65c4c" : "#8d4e44";
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 21 + sway, -61 + Math.sin(a) * 12, 19, 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = "rgba(236,192,145,0.5)";
      ctx.beginPath();
      ctx.arc(-8 + sway, -69, 7, 0, TAU);
      ctx.fill();
    } else if (tree.type === "willow") {
      ctx.strokeStyle = "#5f5a43";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-8, -35, sway, -66);
      ctx.stroke();
      ctx.fillStyle = "#71855c";
      ctx.beginPath();
      ctx.ellipse(sway, -70, 26, 17, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = "#8b9d6c";
      ctx.lineWidth = 1.8;
      for (let i = 0; i < 8; i++) {
        ctx.beginPath();
        ctx.moveTo(-20 + i * 6 + sway, -67);
        ctx.quadraticCurveTo(-28 + i * 7 + sway, -35, -21 + i * 6 + sway * 1.5, -12);
        ctx.stroke();
      }
    } else if (tree.type === "broad") {
      ctx.strokeStyle = "#5c503c";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(sway * 0.5, -42);
      ctx.moveTo(0, -25);
      ctx.lineTo(-19, -43);
      ctx.moveTo(2, -33);
      ctx.lineTo(20, -52);
      ctx.stroke();
      const crowns = [
        { x: -20, y: -58, r: 26, c: "#617b55" },
        { x: 17, y: -67, r: 29, c: "#55734e" },
        { x: 0, y: -83, r: 24, c: "#6a865c" },
        { x: 10 + sway, y: -53, r: 23, c: "#5c7a54" },
      ];
      for (const c of crowns) {
        ctx.fillStyle = c.c;
        ctx.beginPath();
        ctx.arc(c.x + sway * 0.6, c.y, c.r, 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = "rgba(219,224,176,0.26)";
      ctx.beginPath();
      ctx.arc(-4 + sway, -84, 13, 0, TAU);
      ctx.fill();
    } else if (tree.type === "rock") {
      ctx.fillStyle = "#8c9483";
      ctx.beginPath();
      ctx.moveTo(-22, 2);
      ctx.lineTo(-15, -22);
      ctx.lineTo(3, -30);
      ctx.lineTo(20, -16);
      ctx.lineTo(24, 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(223,227,205,0.35)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-14, -20);
      ctx.lineTo(2, -26);
      ctx.lineTo(12, -18);
      ctx.stroke();
      ctx.fillStyle = "#73805f";
      ctx.beginPath();
      ctx.ellipse(-5, -2, 24, 6, 0, 0, TAU);
      ctx.fill();
    } else if (tree.type === "flower") {
      ctx.strokeStyle = "#6f7d55";
      ctx.lineWidth = 1;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 3 - 5, 0);
        ctx.lineTo(i * 3 - 6, -8 - i * 3);
        ctx.stroke();
        ctx.fillStyle = i % 2 ? "rgba(232,220,194,0.85)" : "rgba(190,151,158,0.8)";
        ctx.beginPath();
        ctx.arc(i * 3 - 6, -10 - i * 3, 2.3, 0, TAU);
        ctx.fill();
      }
    } else if (tree.type === "reed") {
      ctx.strokeStyle = "#7d8a61";
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 2 - 6, 2);
        ctx.quadraticCurveTo(i * 3, -18, i * 4 - 5 + sway, -34 - (i % 3) * 6);
        ctx.stroke();
        ctx.fillStyle = "#a6a375";
        ctx.beginPath();
        ctx.ellipse(i * 4 - 5 + sway, -35 - (i % 3) * 6, 1.8, 5, 0.2, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private drawBuilding(ctx: CanvasRenderingContext2D, b: (typeof BUILDINGS)[number]) {
    const roofPalettes = {
      slate: { roof: "#454e4a", edge: "#2e3734", wall: "#d8d2ba", beam: "#655447" },
      moss: { roof: "#4b5a4b", edge: "#303c32", wall: "#ddd8c0", beam: "#5e5b45" },
      clay: { roof: "#835b48", edge: "#563c32", wall: "#e2d6b9", beam: "#6b4e3c" },
      gold: { roof: "#6e6850", edge: "#454233", wall: "#e3d8b9", beam: "#8b6d3e" },
    };
    const palette = roofPalettes[b.tone];
    const x = b.x;
    const y = b.y;
    const w = b.w;
    const h = b.h;
    ctx.save();
    ctx.fillStyle = "rgba(43,47,39,0.22)";
    ctx.beginPath();
    ctx.ellipse(x + w / 2 + 18, y + h + 6, w * 0.62, 20, 0, 0, TAU);
    ctx.fill();

    if (b.kind === "pagoda") {
      const tiers = 5;
      for (let i = tiers; i >= 1; i--) {
        const ty = y + h - i * 28;
        const tw = w * (0.48 + i * 0.12);
        ctx.fillStyle = i % 2 ? palette.wall : "#cfc6a6";
        ctx.fillRect(x + w / 2 - tw * 0.3, ty, tw * 0.6, 24);
        ctx.fillStyle = palette.roof;
        ctx.beginPath();
        ctx.moveTo(x + w / 2 - tw / 2 - 12, ty + 4);
        ctx.quadraticCurveTo(x + w / 2, ty - 19, x + w / 2 + tw / 2 + 12, ty + 4);
        ctx.lineTo(x + w / 2, ty + 12);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "rgba(203,177,111,0.7)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.fillStyle = "#b1995e";
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y - 36);
      ctx.lineTo(x + w / 2 + 4, y + h - tiers * 28);
      ctx.lineTo(x + w / 2 - 4, y + h - tiers * 28);
      ctx.closePath();
      ctx.fill();
      if (b.name) this.drawBuildingLabel(ctx, b.name, x + w / 2, y - 46);
      ctx.restore();
      return;
    }

    if (b.kind === "gate") {
      ctx.fillStyle = "#655447";
      ctx.fillRect(x + 10, y - 55, 14, h + 60);
      ctx.fillRect(x + w - 24, y - 55, 14, h + 60);
      ctx.fillStyle = palette.roof;
      ctx.beginPath();
      ctx.moveTo(x - 22, y - 42);
      ctx.quadraticCurveTo(x + w / 2, y - 94, x + w + 22, y - 42);
      ctx.quadraticCurveTo(x + w / 2, y - 24, x - 22, y - 42);
      ctx.fill();
      ctx.strokeStyle = palette.edge;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - 20, y - 42);
      ctx.quadraticCurveTo(x + w / 2, y - 30, x + w + 20, y - 42);
      ctx.stroke();
      ctx.fillStyle = "#a94e39";
      ctx.fillRect(x + w / 2 - 12, y - 65, 24, 35);
      ctx.fillStyle = "#ead9b7";
      ctx.font = "16px Serif";
      ctx.textAlign = "center";
      ctx.fillText("梧", x + w / 2, y - 44);
      ctx.fillStyle = "rgba(168,74,53,0.8)";
      ctx.fillRect(x + 24, y - 16, 14, 48);
      ctx.fillRect(x + w - 38, y - 16, 14, 48);
      ctx.fillStyle = "#e3d6b6";
      ctx.font = "8px sans-serif";
      ctx.fillText("风", x + 31, y + 4);
      ctx.fillText("渡", x + w - 31, y + 4);
      if (b.name) this.drawBuildingLabel(ctx, b.name, x + w / 2, y - 104);
      ctx.restore();
      return;
    }

    // Foundation and walls.
    ctx.fillStyle = "#91866d";
    ctx.fillRect(x - 6, y + h - 4, w + 12, 10);
    ctx.fillStyle = palette.wall;
    ctx.fillRect(x, y + 24, w, h - 24);
    ctx.fillStyle = palette.beam;
    ctx.fillRect(x, y + 24, w, 7);
    ctx.fillRect(x, y + h - 46, w, 5);
    ctx.fillRect(x, y + 24, 7, h - 24);
    ctx.fillRect(x + w - 7, y + 24, 7, h - 24);
    // Windows / door.
    ctx.fillStyle = "#725c45";
    ctx.fillRect(x + w / 2 - 16, y + h - 52, 32, 46);
    ctx.fillStyle = "#c9b889";
    ctx.fillRect(x + w / 2 - 11, y + h - 47, 22, 8);
    ctx.fillStyle = "rgba(81,76,58,0.55)";
    for (let i = 0; i < 3; i++) {
      ctx.fillRect(x + 22 + i * 30, y + 46, 18, 22);
      ctx.fillRect(x + w - 40 - i * 30, y + 46, 18, 22);
    }
    ctx.strokeStyle = "rgba(100,84,62,0.7)";
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(x + 22 + i * 30, y + 57);
      ctx.lineTo(x + 40 + i * 30, y + 57);
      ctx.stroke();
    }
    // Roof with generous sweeping eaves.
    ctx.fillStyle = palette.roof;
    ctx.beginPath();
    ctx.moveTo(x - 31, y + 32);
    ctx.quadraticCurveTo(x + 10, y + 5, x + w * 0.2, y - 26);
    ctx.lineTo(x + w * 0.8, y - 26);
    ctx.quadraticCurveTo(x + w - 10, y + 5, x + w + 31, y + 32);
    ctx.quadraticCurveTo(x + w * 0.68, y + 46, x + w / 2, y + 43);
    ctx.quadraticCurveTo(x + w * 0.32, y + 46, x - 31, y + 32);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = palette.edge;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 35, y + 31);
    ctx.quadraticCurveTo(x + w * 0.2, y + 48, x + w / 2, y + 44);
    ctx.quadraticCurveTo(x + w * 0.8, y + 48, x + w + 35, y + 31);
    ctx.stroke();
    // Roof tile strokes.
    ctx.strokeStyle = "rgba(220,217,186,0.2)";
    ctx.lineWidth = 1;
    for (let i = 1; i < 8; i++) {
      ctx.beginPath();
      ctx.moveTo(x + (w * i) / 8, y + 26);
      ctx.lineTo(x + (w * i) / 11 + 18, y - 23);
      ctx.stroke();
    }
    // Ridge ornament.
    ctx.strokeStyle = "#c4a763";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.2, y - 26);
    ctx.lineTo(x + w * 0.8, y - 26);
    ctx.stroke();
    // Lanterns.
    const night = this.timeOfDay > 19 || this.timeOfDay < 6;
    for (const lx of [x + 6, x + w - 6]) {
      ctx.fillStyle = "#a74c37";
      ctx.beginPath();
      ctx.ellipse(lx, y + 38, 5, 7, 0, 0, TAU);
      ctx.fill();
      if (night) {
        ctx.fillStyle = "rgba(244,191,103,0.35)";
        ctx.beginPath();
        ctx.arc(lx, y + 38, 14, 0, TAU);
        ctx.fill();
      }
    }
    // Chimney smoke: a slow, living ribbon above inhabited roofs.
    for (let i = 0; i < 3; i++) {
      const life = (this.elapsed * 0.22 + i * 0.33 + (b.x % 7) * 0.1) % 1;
      const sx = x + w * 0.28 + Math.sin(this.elapsed * 0.7 + i + b.x) * 7;
      const sy = y - 28 - life * 64;
      ctx.globalAlpha = (1 - life) * 0.19;
      ctx.fillStyle = "#e9e4d1";
      ctx.beginPath();
      ctx.ellipse(sx, sy, 7 + life * 15, 4 + life * 9, 0, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (b.name) this.drawBuildingLabel(ctx, b.name, x + w / 2, y - 35);
    ctx.restore();
  }

  private drawBuildingLabel(ctx: CanvasRenderingContext2D, name: string, x: number, y: number) {
    ctx.font = "600 11px 'Manrope', sans-serif";
    const width = ctx.measureText(name).width + 18;
    ctx.fillStyle = "rgba(18,24,19,0.55)";
    roundRect(ctx, x - width / 2, y - 12, width, 18, 2);
    ctx.fill();
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(243,237,215,0.92)";
    ctx.fillText(name, x, y + 1.5);
  }

  private drawNpc(ctx: CanvasRenderingContext2D, npc: (typeof NPCS)[number]) {
    const near = Math.hypot(npc.x - this.player.x, npc.y - this.player.y) < 210;
    this.drawPerson(ctx, npc.x, npc.y, npc.robe, npc.accent, "npc", false, npc.id === "yan");
    if (near) {
      const label = npc.name;
      ctx.font = "600 10px 'Manrope', sans-serif";
      const width = ctx.measureText(label).width + 16;
      ctx.fillStyle = "rgba(16,22,17,0.72)";
      roundRect(ctx, npc.x - width / 2, npc.y - 77, width, 15, 2);
      ctx.fill();
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(243,238,217,0.94)";
      ctx.fillText(label, npc.x, npc.y - 66);
      ctx.font = "9px 'Noto Serif SC', serif";
      ctx.fillStyle = "rgba(219,198,142,0.8)";
      ctx.fillText(`「 ${npc.hanzi} 」`, npc.x, npc.y - 90);
    }
  }

  private drawPlayer(ctx: CanvasRenderingContext2D) {
    const p = this.player;
    if (p.invuln > 0 && Math.floor(this.elapsed * 20) % 2 === 0 && p.dashTimer > 0) {
      ctx.globalAlpha = 0.55;
    }
    this.drawPerson(ctx, p.x, p.y, "#e0e4d2", "#9c3f34", "player", p.attackTimer > 0, false);
    // Sword trail.
    if (p.attackTimer > 0) {
      const progress = 1 - p.attackTimer / 0.24;
      ctx.save();
      ctx.translate(p.x, p.y - 24);
      ctx.rotate(p.dir);
      ctx.globalAlpha = 0.5 * (1 - progress);
      ctx.strokeStyle = "#f4ebc9";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(6, 0, 66 + progress * 30, -0.9, 0.9);
      ctx.stroke();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  private drawPerson(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    robe: string,
    accent: string,
    kind: "player" | "npc" | "enemy",
    attacking: boolean,
    boss: boolean
  ) {
    const isPlayer = kind === "player";
    const p = this.player;
    const walk = isPlayer && p.moving ? p.walkPhase : this.elapsed * 1.5 + x;
    const bob = isPlayer ? (p.moving ? Math.sin(walk) * 2 : Math.sin(this.elapsed * 1.8) * 0.8) : Math.sin(this.elapsed * 1.4 + x) * 1.2;
    const facing = isPlayer ? p.dir : 0;
    const lean = attacking ? Math.cos(facing) * 4 : 0;
    const scale = boss ? 1.22 : 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = "rgba(42,49,39,0.25)";
    ctx.beginPath();
    ctx.ellipse(2, 5, 18, 6, 0, 0, TAU);
    ctx.fill();
    // Legs.
    ctx.strokeStyle = "#454b3e";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    const stride = isPlayer && p.moving ? Math.sin(walk) * 6 : 0;
    ctx.beginPath();
    ctx.moveTo(-5, -18);
    ctx.lineTo(-7 + stride, 0);
    ctx.moveTo(5, -18);
    ctx.lineTo(7 - stride, 0);
    ctx.stroke();
    // Robe.
    const sway = isPlayer && p.moving ? Math.sin(walk) * 2.6 : Math.sin(this.elapsed * 1.2 + x) * 1.2;
    ctx.fillStyle = robe;
    ctx.beginPath();
    ctx.moveTo(-10 + lean, -42 + bob);
    ctx.quadraticCurveTo(-19 - sway, -24 + bob, -13 + sway * 1.4, -6);
    ctx.quadraticCurveTo(0, 2, 13 + sway * 1.4, -6);
    ctx.quadraticCurveTo(19 - sway, -24 + bob, 10 + lean, -42 + bob);
    ctx.closePath();
    ctx.fill();
    // Robe fold and lining.
    ctx.strokeStyle = "rgba(52,60,50,0.34)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-4 + lean, -36 + bob);
    ctx.quadraticCurveTo(-7 * sway, -18, -4 + sway, -6);
    ctx.moveTo(5 + lean, -34 + bob);
    ctx.quadraticCurveTo(9 * sway, -17, 6 + sway, -7);
    ctx.stroke();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-11 + lean, -30 + bob);
    ctx.quadraticCurveTo(0, -24 + bob, 11 + lean, -31 + bob);
    ctx.stroke();
    // Sash tails.
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(5, -26 + bob);
    ctx.quadraticCurveTo(14 + sway, -18, 10 + sway * 2, -6);
    ctx.stroke();
    // Arms / sword.
    ctx.strokeStyle = robe;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-9 + lean, -38 + bob);
    ctx.lineTo(-15 + lean + sway, -24 + bob);
    ctx.moveTo(9 + lean, -38 + bob);
    ctx.lineTo(17 + lean + sway, -28 + bob);
    ctx.stroke();
    if (isPlayer || kind === "enemy") {
      ctx.strokeStyle = isPlayer ? "#c2cbc2" : "#7b6d5a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(17 + lean + sway, -28 + bob);
      ctx.lineTo(31 + lean + sway, -48 + bob);
      ctx.stroke();
      ctx.strokeStyle = "#d8c28e";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(15 + lean + sway, -27 + bob);
      ctx.lineTo(19 + lean + sway, -32 + bob);
      ctx.stroke();
    }
    // Head and hair.
    const headX = lean * 1.3;
    const headY = -51 + bob;
    ctx.fillStyle = "#cbbda2";
    ctx.beginPath();
    ctx.arc(headX, headY, 8.5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#292b24";
    ctx.beginPath();
    ctx.arc(headX, headY - 2.5, 9, Math.PI, TAU);
    ctx.quadraticCurveTo(headX + 10, headY + 3, headX + 5, headY + 9);
    ctx.quadraticCurveTo(headX + 1, headY + 2, headX - 7, headY + 7);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(headX - 2, headY - 9, 3.4, 0, TAU);
    ctx.fill();
    // Face hint.
    ctx.fillStyle = "rgba(64,57,45,0.6)";
    ctx.fillRect(headX + 2, headY - 1, 2.6, 1.2);
    // Hair ribbon for player.
    if (isPlayer) {
      ctx.strokeStyle = "#b54334";
      ctx.lineWidth = 2;
      const ribbon = Math.sin(this.elapsed * 3 + (p.moving ? p.walkPhase : 0)) * 5;
      ctx.beginPath();
      ctx.moveTo(headX - 7, headY - 5);
      ctx.quadraticCurveTo(headX - 19, headY - 12 + ribbon, headX - 27, headY - 5 + ribbon);
      ctx.stroke();
      ctx.strokeStyle = "rgba(181,67,52,0.6)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(headX - 7, headY - 3);
      ctx.quadraticCurveTo(headX - 20, headY + 1, headX - 23, headY + 8 + ribbon);
      ctx.stroke();
    }
    if (boss) {
      ctx.strokeStyle = "rgba(172,66,48,0.6)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, -40, 31 + Math.sin(this.elapsed * 2) * 2, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawEnemy(ctx: CanvasRenderingContext2D, enemy: Enemy) {
    const hurt = enemy.hurt > 0;
    ctx.save();
    if (hurt) {
      ctx.globalAlpha = 0.85;
      ctx.filter = "brightness(2.1)";
    }
    if (enemy.kind === "wolf") {
      this.drawWolf(ctx, enemy);
    } else {
      this.drawPerson(ctx, enemy.x, enemy.y, enemy.boss ? "#3b3434" : "#65544b", enemy.boss ? "#9e4435" : "#a4814f", "enemy", enemy.attackCd > 0.7, enemy.boss);
    }
    ctx.restore();
    if (enemy.hp < enemy.maxHp || Math.hypot(enemy.x - this.player.x, enemy.y - this.player.y) < 220) {
      const w = enemy.boss ? 110 : 54;
      const y = enemy.y - (enemy.boss ? 92 : 76);
      ctx.fillStyle = "rgba(24,29,24,0.7)";
      roundRect(ctx, enemy.x - w / 2, y, w, 5, 2.5);
      ctx.fill();
      ctx.fillStyle = enemy.boss ? "#c0583e" : "#b5a780";
      roundRect(ctx, enemy.x - w / 2, y, w * Math.max(0, enemy.hp / enemy.maxHp), 5, 2.5);
      ctx.fill();
      ctx.font = "600 9px 'Manrope', sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#f0ecd9";
      ctx.fillText(`${enemy.boss ? "◆ " : ""}${enemy.name} · Lv.${enemy.level}`, enemy.x, y - 7);
    }
  }

  private drawWolf(ctx: CanvasRenderingContext2D, wolf: Enemy) {
    const t = this.elapsed;
    ctx.save();
    ctx.translate(wolf.x, wolf.y);
    ctx.fillStyle = "rgba(40,47,39,0.24)";
    ctx.beginPath();
    ctx.ellipse(0, 4, 22, 6, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "#555a4d";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    const stride = Math.sin(t * 3 + wolf.bob) * (Math.hypot(wolf.x - this.player.x, wolf.y - this.player.y) < 300 ? 6 : 2);
    ctx.beginPath();
    ctx.moveTo(-11, -9);
    ctx.lineTo(-12 + stride, 2);
    ctx.moveTo(11, -9);
    ctx.lineTo(12 - stride, 2);
    ctx.stroke();
    ctx.fillStyle = "#727769";
    ctx.beginPath();
    ctx.ellipse(0, -17, 23, 12, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#646b5d";
    ctx.beginPath();
    ctx.arc(19, -23, 10, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(15, -30);
    ctx.lineTo(13, -41);
    ctx.lineTo(21, -31);
    ctx.moveTo(24, -30);
    ctx.lineTo(27, -41);
    ctx.lineTo(29, -28);
    ctx.fill();
    ctx.strokeStyle = "#707667";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-20, -18);
    ctx.quadraticCurveTo(-35, -25, -32, -39);
    ctx.stroke();
    ctx.fillStyle = "#d7b779";
    ctx.beginPath();
    ctx.arc(22, -24, 1.8, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  private drawProp(ctx: CanvasRenderingContext2D, prop: { kind: string; x: number; y: number; s: number; a: number }) {
    const t = this.elapsed;
    const night = this.timeOfDay > 19 || this.timeOfDay < 5.6;
    ctx.save();
    ctx.translate(prop.x, prop.y);
    ctx.scale(prop.s, prop.s);
    switch (prop.kind) {
      case "wu-tree": {
        ctx.fillStyle = "rgba(38,48,37,0.25)";
        ctx.beginPath();
        ctx.ellipse(6, 8, 68, 18, 0, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = "#5b4c39";
        ctx.lineWidth = 15;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(0, 4);
        ctx.quadraticCurveTo(-7, -58, 5, -104);
        ctx.moveTo(2, -55);
        ctx.quadraticCurveTo(-32, -85, -62, -98);
        ctx.moveTo(2, -74);
        ctx.quadraticCurveTo(35, -92, 58, -112);
        ctx.stroke();
        ctx.strokeStyle = "#715c42";
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(1, 0);
        ctx.quadraticCurveTo(-4, -55, 4, -100);
        ctx.stroke();
        const crowns = [
          [-64, -107, 38, "#617a55"],
          [-25, -126, 46, "#58734f"],
          [20, -132, 48, "#6b855d"],
          [62, -115, 38, "#5a764f"],
          [34, -100, 40, "#607c57"],
          [-10, -98, 44, "#69835d"],
        ] as const;
        for (const [cx, cy, r, c] of crowns) {
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.arc(cx + Math.sin(t * 0.6 + cx) * 1.8, cy, r, 0, TAU);
          ctx.fill();
        }
        ctx.fillStyle = "rgba(218,224,177,0.25)";
        ctx.beginPath();
        ctx.arc(-16, -136, 25, 0, TAU);
        ctx.fill();
        // Prayer ribbons.
        for (let i = 0; i < 5; i++) {
          const rx = -34 + i * 17;
          ctx.strokeStyle = i % 2 ? "#a95540" : "#ded0a8";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(rx, -104 + (i % 3) * 7);
          ctx.quadraticCurveTo(rx + 8 + Math.sin(t + i) * 5, -84, rx + 2 + Math.sin(t * 1.3 + i) * 8, -62 + (i % 2) * 9);
          ctx.stroke();
        }
        // Small shrine at the roots.
        ctx.fillStyle = "#86705a";
        ctx.fillRect(-26, -18, 24, 18);
        ctx.fillStyle = "#a9543d";
        ctx.beginPath();
        ctx.moveTo(-34, -18);
        ctx.lineTo(-14, -30);
        ctx.lineTo(6, -18);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case "bench":
        ctx.fillStyle = "#755c40";
        ctx.fillRect(-18, -6, 36, 5);
        ctx.fillRect(-15, -11, 3, 10);
        ctx.fillRect(12, -11, 3, 10);
        ctx.fillStyle = "#58452f";
        ctx.fillRect(-14, -1, 3, 5);
        ctx.fillRect(11, -1, 3, 5);
        break;
      case "well":
        ctx.fillStyle = "#7e816d";
        ctx.beginPath();
        ctx.ellipse(0, 0, 18, 8, 0, 0, TAU);
        ctx.fill();
        ctx.fillRect(-15, -16, 30, 17);
        ctx.fillStyle = "#5d6a5f";
        ctx.beginPath();
        ctx.ellipse(0, -16, 15, 6, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = "#313b34";
        ctx.beginPath();
        ctx.ellipse(0, -16, 10, 3.5, 0, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = "#655140";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-16, -16);
        ctx.lineTo(-16, -41);
        ctx.moveTo(16, -16);
        ctx.lineTo(16, -41);
        ctx.stroke();
        ctx.fillStyle = "#4e5044";
        ctx.beginPath();
        ctx.moveTo(-25, -40);
        ctx.lineTo(0, -52);
        ctx.lineTo(25, -40);
        ctx.closePath();
        ctx.fill();
        break;
      case "stone-lantern": {
        ctx.fillStyle = "#848574";
        ctx.fillRect(-4, -9, 8, 9);
        ctx.fillRect(-9, -19, 18, 5);
        ctx.fillRect(-5, -29, 10, 10);
        ctx.beginPath();
        ctx.moveTo(-12, -29);
        ctx.lineTo(0, -39);
        ctx.lineTo(12, -29);
        ctx.closePath();
        ctx.fill();
        if (night) {
          const glow = ctx.createRadialGradient(0, -24, 0, 0, -24, 34);
          glow.addColorStop(0, "rgba(245,191,104,0.38)");
          glow.addColorStop(1, "rgba(245,191,104,0)");
          ctx.fillStyle = glow;
          ctx.fillRect(-34, -58, 68, 68);
        }
        break;
      }
      case "market-a":
      case "market-b": {
        const alt = prop.kind === "market-b";
        ctx.fillStyle = "#7c6143";
        ctx.fillRect(-30, -27, 60, 6);
        ctx.fillRect(-27, -21, 4, 21);
        ctx.fillRect(23, -21, 4, 21);
        ctx.fillStyle = alt ? "#7f5f4c" : "#9c7351";
        ctx.beginPath();
        ctx.moveTo(-38, -26);
        ctx.quadraticCurveTo(0, -43, 38, -26);
        ctx.lineTo(34, -19);
        ctx.quadraticCurveTo(0, -31, -34, -19);
        ctx.closePath();
        ctx.fill();
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = i % 2 ? "#ddd0ac" : alt ? "#8f4d3e" : "#b08a55";
          ctx.fillRect(-28 + i * 15, -32, 13, 7);
        }
        ctx.fillStyle = "#a58a55";
        ctx.beginPath();
        ctx.ellipse(-16, -24, 8, 4, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = "#7e8c53";
        ctx.beginPath();
        ctx.ellipse(-13, -27, 5, 3, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = "#b55d43";
        ctx.beginPath();
        ctx.arc(10, -26, 3.5, 0, TAU);
        ctx.arc(18, -25, 3, 0, TAU);
        ctx.fill();
        break;
      }
      case "cart":
        ctx.rotate(prop.a);
        ctx.fillStyle = "#806440";
        ctx.fillRect(-25, -16, 50, 15);
        ctx.fillStyle = "#5f4932";
        ctx.beginPath();
        ctx.arc(-16, 2, 8, 0, TAU);
        ctx.arc(17, 2, 8, 0, TAU);
        ctx.fill();
        ctx.fillStyle = "#9b8055";
        ctx.beginPath();
        ctx.arc(-16, 2, 3, 0, TAU);
        ctx.arc(17, 2, 3, 0, TAU);
        ctx.fill();
        ctx.fillStyle = "#b99355";
        ctx.beginPath();
        ctx.ellipse(-9, -18, 8, 5, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = "#738657";
        ctx.beginPath();
        ctx.ellipse(2, -18, 6, 4, 0, 0, TAU);
        ctx.fill();
        break;
      case "banner":
        ctx.strokeStyle = "#5f523f";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(0, 2);
        ctx.lineTo(0, -66);
        ctx.stroke();
        ctx.fillStyle = night ? "#9a4737" : "#a54f3b";
        ctx.beginPath();
        ctx.moveTo(1, -64);
        ctx.quadraticCurveTo(18 + Math.sin(t * 1.2) * 4, -58, 13 + Math.sin(t) * 3, -34);
        ctx.lineTo(3, -37);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "rgba(233,220,187,0.8)";
        ctx.font = "8px 'Noto Serif SC', serif";
        ctx.textAlign = "center";
        ctx.fillText("风", 7, -48);
        break;
      case "shrine-stone":
        ctx.fillStyle = "#8a8876";
        ctx.beginPath();
        ctx.moveTo(-12, 3);
        ctx.lineTo(-8, -24);
        ctx.lineTo(8, -24);
        ctx.lineTo(12, 3);
        ctx.closePath();
        ctx.fill();
        ctx.font = "11px 'Noto Serif SC', serif";
        ctx.fillStyle = "#d7c9a1";
        ctx.textAlign = "center";
        ctx.fillText("风", 0, -9);
        for (let i = 0; i < 3; i++) {
          ctx.strokeStyle = `rgba(228,222,201,${0.25 - i * 0.06})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(0, -25);
          ctx.bezierCurveTo(-5 + i * 3, -38, 3 - i * 2, -48, -4 + i * 4, -58 - i * 6);
          ctx.stroke();
        }
        break;
      case "dry-garden":
        ctx.fillStyle = "#b3aa8d";
        ctx.beginPath();
        ctx.ellipse(0, 0, 52, 26, 0, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = "rgba(112,104,82,0.35)";
        ctx.lineWidth = 1;
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath();
          ctx.ellipse(i * 4, 0, 46 - i * i * 7, 21 - i * i * 2, 0, 0, TAU);
          ctx.stroke();
        }
        ctx.fillStyle = "#757963";
        ctx.beginPath();
        ctx.ellipse(-14, -4, 7, 5, 0.3, 0, TAU);
        ctx.ellipse(12, 4, 5, 4, 0, 0, TAU);
        ctx.fill();
        break;
      case "field":
        ctx.rotate(prop.a);
        ctx.fillStyle = "#96885c";
        ctx.fillRect(-40, -22, 80, 44);
        ctx.strokeStyle = "#7f7650";
        ctx.lineWidth = 3;
        for (let i = -32; i < 40; i += 12) {
          ctx.beginPath();
          ctx.moveTo(i, -17);
          ctx.lineTo(i, 17);
          ctx.stroke();
          ctx.strokeStyle = "#7c8c58";
          ctx.lineWidth = 2;
          for (let j = -14; j < 18; j += 8) {
            ctx.beginPath();
            ctx.moveTo(i, j);
            ctx.lineTo(i + 4, j - 4);
            ctx.stroke();
          }
          ctx.strokeStyle = "#7f7650";
          ctx.lineWidth = 3;
        }
        break;
      case "fence":
        ctx.rotate(prop.a);
        ctx.fillStyle = "#806542";
        for (let i = -28; i <= 28; i += 14) ctx.fillRect(i, -14, 3, 16);
        ctx.fillRect(-31, -10, 62, 2.5);
        ctx.fillRect(-31, -4, 62, 2.5);
        break;
      case "hay":
        ctx.fillStyle = "#b7a26e";
        ctx.beginPath();
        ctx.ellipse(0, -2, 15, 11, 0, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = "rgba(113,98,61,0.55)";
        ctx.lineWidth = 1.2;
        for (let i = 0; i < 5; i++) {
          ctx.beginPath();
          ctx.moveTo(-10 + i * 5, -8);
          ctx.lineTo(-12 + i * 6, 6);
          ctx.stroke();
        }
        break;
      case "pot":
        ctx.fillStyle = "#9d7550";
        ctx.beginPath();
        ctx.ellipse(0, 0, 6, 7, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = "#5f4936";
        ctx.beginPath();
        ctx.ellipse(0, -6, 4, 2, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = "#6d8256";
        ctx.beginPath();
        ctx.ellipse(-3, -10, 5, 2, -0.5, 0, TAU);
        ctx.fill();
        break;
      case "basket":
        ctx.fillStyle = "#aa8c5e";
        ctx.beginPath();
        ctx.ellipse(0, 0, 8, 4.5, 0, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = "#7c6442";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(0, -1, 6, 3, 0, 0, TAU);
        ctx.stroke();
        ctx.fillStyle = "#b3543c";
        ctx.beginPath();
        ctx.arc(-2, -3, 2, 0, TAU);
        ctx.arc(2, -2, 1.8, 0, TAU);
        ctx.fill();
        break;
      case "camp-tent":
        ctx.fillStyle = "#745648";
        ctx.beginPath();
        ctx.moveTo(-34, 4);
        ctx.lineTo(0, -40);
        ctx.lineTo(36, 4);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#4d3a34";
        ctx.beginPath();
        ctx.moveTo(-8, 4);
        ctx.lineTo(0, -24);
        ctx.lineTo(9, 4);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#8e7357";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -42);
        ctx.lineTo(0, 6);
        ctx.stroke();
        break;
      case "campfire": {
        ctx.fillStyle = "#6f7161";
        for (let i = 0; i < 7; i++) {
          const ang = (i / 7) * TAU;
          ctx.beginPath();
          ctx.arc(Math.cos(ang) * 13, Math.sin(ang) * 6, 5, 0, TAU);
          ctx.fill();
        }
        ctx.fillStyle = "#6c5133";
        ctx.fillRect(-9, -2, 18, 3);
        const flick = Math.sin(t * 11) * 2;
        ctx.fillStyle = "#c2773c";
        ctx.beginPath();
        ctx.moveTo(-7, -2);
        ctx.quadraticCurveTo(-4, -20 - flick, 0, -25 + flick);
        ctx.quadraticCurveTo(6, -16, 7, -2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#e4bf74";
        ctx.beginPath();
        ctx.moveTo(-3, -2);
        ctx.quadraticCurveTo(-1, -12, 1, -16 - flick);
        ctx.quadraticCurveTo(4, -9, 3, -2);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case "shrine-gate":
        ctx.fillStyle = "#8f4a39";
        ctx.fillRect(-46, -54, 7, 58);
        ctx.fillRect(39, -54, 7, 58);
        ctx.fillRect(-56, -56, 112, 5);
        ctx.fillRect(-48, -44, 96, 4);
        ctx.strokeStyle = "#6e392d";
        ctx.lineWidth = 1.5;
        for (let i = -4; i <= 4; i++) {
          ctx.beginPath();
          ctx.moveTo(i * 10, -50);
          ctx.lineTo(i * 10, 4);
          ctx.stroke();
        }
        ctx.fillStyle = "#e4d6b2";
        ctx.font = "10px 'Noto Serif SC', serif";
        ctx.textAlign = "center";
        ctx.fillText("空", -24, -20);
        ctx.fillText("祠", 24, -20);
        break;
      default:
        break;
    }
    ctx.restore();
  }

  private drawWaypoint(ctx: CanvasRenderingContext2D, wp: (typeof WAYPOINTS)[number]) {
    const discovered = this.discovered.has(wp.id);
    const t = this.elapsed;
    ctx.save();
    ctx.translate(wp.x, wp.y);
    ctx.fillStyle = "rgba(45,52,42,0.22)";
    ctx.beginPath();
    ctx.ellipse(0, 17, 28, 8, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = discovered ? "#9fa993" : "#747e6d";
    ctx.beginPath();
    ctx.moveTo(-17, 20);
    ctx.lineTo(-13, -52);
    ctx.lineTo(-2, -65);
    ctx.lineTo(10, -56);
    ctx.lineTo(16, 20);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = discovered ? "#d5c592" : "rgba(212,208,179,0.5)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-5, -52);
    ctx.lineTo(-2, 12);
    ctx.moveTo(4, -56);
    ctx.lineTo(6, 12);
    ctx.stroke();
    ctx.font = "18px 'Noto Serif SC', serif";
    ctx.fillStyle = discovered ? "#dfd0a1" : "rgba(224,218,185,0.65)";
    ctx.textAlign = "center";
    ctx.fillText("风", 0, -19);
    if (discovered) {
      const glow = ctx.createRadialGradient(0, -45, 2, 0, -45, 52);
      glow.addColorStop(0, "rgba(225,236,205,0.34)");
      glow.addColorStop(1, "rgba(225,236,205,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(-60, -102, 120, 120);
      for (let i = 0; i < 3; i++) {
        const a = t * 0.8 + (i / 3) * TAU;
        ctx.fillStyle = "rgba(217,235,198,0.75)";
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 25, -45 + Math.sin(a) * 9, 1.8, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private drawWisp(ctx: CanvasRenderingContext2D, wisp: (typeof WISPS)[number] & { phase: number }) {
    const t = this.elapsed;
    const y = wisp.y - 22 + Math.sin(t * 1.6 + wisp.phase) * 7;
    const glow = ctx.createRadialGradient(wisp.x, y, 1, wisp.x, y, 36);
    glow.addColorStop(0, "rgba(220,246,225,0.9)");
    glow.addColorStop(0.25, "rgba(160,214,193,0.5)");
    glow.addColorStop(1, "rgba(160,214,193,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(wisp.x - 40, y - 40, 80, 80);
    ctx.fillStyle = "#d8eed8";
    ctx.beginPath();
    ctx.arc(wisp.x, y, 4.5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "rgba(228,247,224,0.8)";
    for (let i = 0; i < 3; i++) {
      const a = t * 0.9 + (i / 3) * TAU;
      ctx.beginPath();
      ctx.arc(wisp.x + Math.cos(a) * 18, y + Math.sin(a) * 10, 1.4, 0, TAU);
      ctx.fill();
    }
  }

  private drawLedger(ctx: CanvasRenderingContext2D) {
    const t = this.elapsed;
    ctx.save();
    ctx.translate(LEDGER.x, LEDGER.y);
    const glow = ctx.createRadialGradient(0, -5, 2, 0, -5, 44);
    glow.addColorStop(0, "rgba(240,211,142,0.5)");
    glow.addColorStop(1, "rgba(240,211,142,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(-50, -55, 100, 100);
    ctx.fillStyle = "rgba(43,46,37,0.22)";
    ctx.beginPath();
    ctx.ellipse(2, 6, 18, 6, 0, 0, TAU);
    ctx.fill();
    ctx.rotate(-0.15 + Math.sin(t) * 0.03);
    ctx.fillStyle = "#9f8352";
    ctx.fillRect(-13, -7, 26, 14);
    ctx.fillStyle = "#e3d6b3";
    ctx.fillRect(-10, -5, 20, 10);
    ctx.strokeStyle = "#8b7044";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-3, -5);
    ctx.lineTo(-3, 5);
    ctx.stroke();
    ctx.restore();
  }

  private drawEffects(ctx: CanvasRenderingContext2D) {
    for (const e of this.effects) {
      const p = Math.max(0, e.life / e.maxLife);
      if (e.type === "slash") {
        ctx.save();
        ctx.translate(e.x, e.y);
        ctx.rotate(e.angle || 0);
        ctx.globalAlpha = p * 0.8;
        ctx.strokeStyle = e.color || "#eef1dd";
        ctx.lineWidth = 3 + p * 4;
        ctx.beginPath();
        ctx.arc(0, 0, e.size || 80, -1.1 + (1 - p) * 0.6, 1.0 + (1 - p) * 0.4);
        ctx.stroke();
        ctx.globalAlpha = p * 0.25;
        ctx.lineWidth = 18;
        ctx.stroke();
        ctx.restore();
      } else if (e.type === "burst" || e.type === "ring") {
        ctx.save();
        ctx.globalAlpha = p * 0.65;
        ctx.strokeStyle = e.color || "#e6e6cd";
        ctx.lineWidth = e.type === "ring" ? 2.5 : 1.5;
        ctx.beginPath();
        ctx.arc(e.x, e.y, (e.size || 50) * (1 - p) + 4, 0, TAU);
        ctx.stroke();
        if (e.type === "burst") {
          const grad = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.size || 50);
          grad.addColorStop(0, e.color || "#f1eed4");
          grad.addColorStop(1, "rgba(255,255,255,0)");
          ctx.globalAlpha = p * 0.4;
          ctx.fillStyle = grad;
          ctx.fillRect(e.x - (e.size || 50), e.y - (e.size || 50), (e.size || 50) * 2, (e.size || 50) * 2);
        }
        ctx.restore();
      } else if (e.type === "spark") {
        ctx.save();
        ctx.globalAlpha = p;
        ctx.strokeStyle = e.color || "#f4e4b1";
        ctx.lineWidth = 2;
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * TAU;
          const r = (e.size || 24) * (1 - p);
          ctx.beginPath();
          ctx.moveTo(e.x, e.y);
          ctx.lineTo(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r);
          ctx.stroke();
        }
        ctx.restore();
      } else if (e.type === "leaf") {
        ctx.save();
        ctx.globalAlpha = Math.min(1, p * 2);
        ctx.fillStyle = e.color || "#e9d7b8";
        ctx.translate(e.x, e.y);
        ctx.rotate((e.angle || 0) + this.elapsed * 3);
        ctx.beginPath();
        ctx.ellipse(0, 0, e.size || 3, (e.size || 3) * 0.36, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      } else if (e.type === "text") {
        ctx.save();
        ctx.globalAlpha = Math.min(1, p * 2);
        ctx.font = "700 16px 'Cormorant Garamond', serif";
        ctx.textAlign = "center";
        ctx.fillStyle = e.color || "#f2e7c8";
        ctx.fillText(e.text || "", e.x, e.y - (1 - p) * 18);
        ctx.restore();
      }
    }
  }

  private drawAmbient(ctx: CanvasRenderingContext2D, view: { x: number; y: number; w: number; h: number }) {
    const night = this.timeOfDay > 19.5 || this.timeOfDay < 5.5;
    const count = this.width < 700 ? 26 : 48;
    for (let i = 0; i < count; i++) {
      const seed = i * 1.618;
      const baseX = view.x + ((seed * 317 + this.elapsed * (13 + (i % 7) * 4)) % (view.w + 200));
      const y = view.y + ((seed * 173 + Math.sin(this.elapsed * 0.5 + i) * 30 + this.elapsed * 7) % (view.h + 120));
      const x = baseX + Math.sin(this.elapsed * 0.8 + i * 2) * 16;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.sin(this.elapsed + i) * 1.2);
      ctx.fillStyle = night ? `rgba(194,222,194,${0.25 + (i % 4) * 0.1})` : i % 3 === 0 ? "rgba(225,183,186,0.55)" : "rgba(237,231,204,0.46)";
      ctx.beginPath();
      ctx.ellipse(0, 0, 2.4 + (i % 3), 0.9, 0.3, 0, TAU);
      ctx.fill();
      ctx.restore();
      if (night && i % 5 === 0) {
        const glow = ctx.createRadialGradient(x, y, 0, x, y, 10);
        glow.addColorStop(0, "rgba(213,235,182,0.4)");
        glow.addColorStop(1, "rgba(213,235,182,0)");
        ctx.fillStyle = glow;
        ctx.fillRect(x - 10, y - 10, 20, 20);
      }
    }
    // Low mist drifting across the world.
    ctx.save();
    ctx.globalAlpha = 0.11;
    for (let i = 0; i < 3; i++) {
      const y = view.y + view.h * (0.18 + i * 0.3) + Math.sin(this.elapsed * 0.15 + i) * 30;
      const grad = ctx.createLinearGradient(view.x, y, view.x, y + 120);
      grad.addColorStop(0, "rgba(238,237,219,0)");
      grad.addColorStop(0.5, "#eeeadd");
      grad.addColorStop(1, "rgba(238,237,219,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(view.x, y, view.w, 140);
    }
    ctx.restore();
  }

  private drawLight(ctx: CanvasRenderingContext2D, view: { x: number; y: number; w: number; h: number }) {
    const hour = this.timeOfDay;
    let darkness = 0;
    let tint = "rgba(26,43,44,0)";
    if (hour >= 20 || hour < 4.5) {
      darkness = 0.46;
      tint = "rgba(31,51,57,0.44)";
    } else if (hour >= 17.5) {
      darkness = ((hour - 17.5) / 2.5) * 0.44;
      tint = "rgba(72,55,38,0.3)";
    } else if (hour < 7) {
      darkness = ((7 - hour) / 2.5) * 0.34;
      tint = "rgba(97,103,83,0.24)";
    }
    if (darkness > 0.01) {
      ctx.save();
      ctx.globalCompositeOperation = "multiply";
      ctx.globalAlpha = darkness;
      ctx.fillStyle = "#36515b";
      ctx.fillRect(view.x - 10, view.y - 10, view.w + 20, view.h + 20);
      ctx.restore();
      ctx.save();
      ctx.globalCompositeOperation = "soft-light";
      ctx.globalAlpha = darkness;
      ctx.fillStyle = tint;
      ctx.fillRect(view.x - 10, view.y - 10, view.w + 20, view.h + 20);
      ctx.restore();
    }
    // Warm sun wash.
    if (hour > 6 && hour < 18.5) {
      const strength = hour < 9 ? 0.13 : hour > 16 ? 0.17 : 0.07;
      const grad = ctx.createLinearGradient(view.x, view.y, view.x + view.w, view.y + view.h);
      grad.addColorStop(0, `rgba(244,215,158,${strength})`);
      grad.addColorStop(1, "rgba(244,215,158,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(view.x - 10, view.y - 10, view.w + 20, view.h + 20);
    }
    // Night lantern bloom.
    if (hour > 19 || hour < 5) {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      for (const b of BUILDINGS) {
        const lx = b.x + b.w / 2;
        const ly = b.y + 35;
        if (lx < view.x - 100 || lx > view.x + view.w + 100 || ly < view.y - 100 || ly > view.y + view.h + 100) continue;
        const g = ctx.createRadialGradient(lx, ly, 4, lx, ly, 120);
        g.addColorStop(0, "rgba(240,182,97,0.18)");
        g.addColorStop(1, "rgba(240,182,97,0)");
        ctx.fillStyle = g;
        ctx.fillRect(lx - 120, ly - 120, 240, 240);
      }
      for (const wisp of this.wisps) {
        if (wisp.collected) continue;
        const g = ctx.createRadialGradient(wisp.x, wisp.y - 22, 2, wisp.x, wisp.y - 22, 80);
        g.addColorStop(0, "rgba(180,228,208,0.3)");
        g.addColorStop(1, "rgba(180,228,208,0)");
        ctx.fillStyle = g;
        ctx.fillRect(wisp.x - 80, wisp.y - 102, 160, 160);
      }
      ctx.restore();
    }
    // Vignette and atmospheric edge.
    const vignette = ctx.createRadialGradient(
      view.x + view.w / 2,
      view.y + view.h / 2,
      Math.min(view.w, view.h) * 0.35,
      view.x + view.w / 2,
      view.y + view.h / 2,
      Math.max(view.w, view.h) * 0.75
    );
    vignette.addColorStop(0, "rgba(20,25,21,0)");
    vignette.addColorStop(1, "rgba(20,25,21,0.38)");
    ctx.fillStyle = vignette;
    ctx.fillRect(view.x - 10, view.y - 10, view.w + 20, view.h + 20);
  }

  private drawInteractionGlow(ctx: CanvasRenderingContext2D) {
    if (!this.currentPrompt) return;
    const p = this.player;
    ctx.save();
    ctx.globalAlpha = 0.35 + Math.sin(this.elapsed * 3) * 0.08;
    ctx.strokeStyle = "#e7d6a2";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 4, 26, 9, 0, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
}
