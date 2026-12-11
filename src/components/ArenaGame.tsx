import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Crosshair,
  Heart,
  LogOut,
  Pause,
  Play,
  RotateCcw,
  Shield,
  ShoppingBag,
  Sparkles,
  Swords,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { soundFX } from '../game/audio';
import { GAME_MODES, WEAPON_LIST, WEAPONS } from '../game/data';
import { GameModeId, MatchSummary, OperatorDef, WeaponDef } from '../game/types';

interface ArenaGameProps {
  mode: GameModeId;
  operator: OperatorDef;
  lobbyWeaponId: string;
  callsign: string;
  muted: boolean;
  onToggleMute: () => void;
  onExitToLobby: (summary?: MatchSummary) => void;
}

type MatchPhase = 'PLAYING' | 'BUY_SHOP' | 'WEAPON_DRAFT' | 'ROUND_OVER' | 'MATCH_OVER';

interface RectObstacle {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'wall' | 'crate' | 'container' | 'bunker';
}

interface GlooWall {
  id: number;
  x: number;
  y: number;
  angle: number;
  halfLen: number;
  hp: number;
  maxHp: number;
  team: number;
}

interface WeaponSlotState {
  weaponId: string;
  ammo: number;
}

interface Fighter {
  id: number;
  name: string;
  team: number; // 0 = player/allies, 1+ = enemies
  isPlayer: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  angle: number;
  hp: number;
  maxHp: number;
  armor: number;
  maxArmor: number;
  armorLevel: number;
  alive: boolean;
  kills: number;
  headshots: number;
  damageDealt: number;
  slots: WeaponSlotState[];
  activeSlot: number;
  lastShotAt: number;
  reloadEndAt: number;
  healEndAt: number;
  medkits: number;
  glooWalls: number;
  speedMult: number;
  reloadMult: number;
  headshotBonus: number;
  color: string;
  aiGoalX: number;
  aiGoalY: number;
  aiNextThinkAt: number;
  aiStrafeDir: number;
  lastFiredFlashAt: number;
  lastHitAt: number;
}

interface Bullet {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  traveled: number;
  maxRange: number;
  damage: number;
  headshotChance: number;
  headshotMult: number;
  ownerId: number;
  team: number;
  color: string;
}

interface LootItem {
  id: number;
  x: number;
  y: number;
  kind: 'weapon' | 'armor' | 'medkit' | 'gloo' | 'airdrop';
  weaponId?: string;
  armorLevel?: number;
  label: string;
  color: string;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  alpha: number;
  bold: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  radius: number;
  color: string;
}

interface KillFeedEntry {
  id: number;
  killer: string;
  victim: string;
  weapon: string;
  headshot: boolean;
  killerIsPlayer: boolean;
  createdAt: number;
}

interface PoiLabel {
  x: number;
  y: number;
  name: string;
}

interface ZoneState {
  cx: number;
  cy: number;
  radius: number;
  targetCx: number;
  targetCy: number;
  targetRadius: number;
  phase: number;
  shrinkSpeed: number;
  damagePerSec: number;
}

interface HudSnapshot {
  hp: number;
  maxHp: number;
  armor: number;
  maxArmor: number;
  armorLevel: number;
  medkits: number;
  glooWalls: number;
  slots: WeaponSlotState[];
  activeSlot: number;
  reloadingProgress: number;
  healingProgress: number;
  aliveCount: number;
  totalCount: number;
  teamAlive: number;
  enemyAlive: number;
  kills: number;
  headshots: number;
  damageDealt: number;
  round: number;
  allyRounds: number;
  enemyRounds: number;
  roundsToWin: number;
  roundTimeLeft: number;
  clashCash: number;
  zonePhase: number;
  inStorm: boolean;
  nearbyLootLabel: string | null;
  killFeed: KillFeedEntry[];
  announcement: string | null;
}

const BOT_NAMES = [
  'VIPER_X',
  'COBRA_99',
  'REAPER',
  'SHADOW_OP',
  'APEX_WOLF',
  'PHANTOM',
  'TITAN_IND',
  'STORM_BR',
  'RAIDER_Z',
  'KRONOS',
  'FALCON_07',
  'BLITZ_KRG',
  'SPECTRE',
  'MORTAL_OP',
  'SCOUT_9',
  'DYNAMO',
  'VALKYRIE',
  'HYDRA_X',
  'ROGUE_77',
  'SNIPER_JO',
  'INFERNO',
  'NITRO_FF',
  'ZEUS_COD',
  'VECTOR_K',
  'DELTA_4',
  'STRIKER_M',
  'VENOM_88',
  'RAZOR_EDGE',
  'NOVA_OPS',
];

const LONE_WOLF_DRAFTS: Array<{
  id: string;
  title: string;
  subtitle: string;
  weapons: [string, string];
}> = [
  {
    id: 'rush',
    title: 'M1887 + MP40 Cobra',
    subtitle: 'Free Fire Close-Range Rusher',
    weapons: ['m1887', 'mp40'],
  },
  {
    id: 'tactical',
    title: 'M416 + Desert Eagle .50',
    subtitle: 'All-Round Tactical Duelist',
    weapons: ['m416', 'deagle'],
  },
  {
    id: 'sniper',
    title: 'AWM Dragon + Vector SMG',
    subtitle: 'Precision Quick-Scope & Backup',
    weapons: ['awm', 'vector'],
  },
  {
    id: 'heavy',
    title: 'AK-47 + SCAR-L Titan',
    subtitle: 'High-Caliber Assault Rifle Duel',
    weapons: ['ak47', 'scar'],
  },
];

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function distSq(ax: number, ay: number, bx: number, by: number): number {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

function pointInRect(px: number, py: number, r: RectObstacle): boolean {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

function resolveCircleRect(
  cx: number,
  cy: number,
  radius: number,
  r: RectObstacle
): { x: number; y: number } {
  const closestX = clamp(cx, r.x, r.x + r.w);
  const closestY = clamp(cy, r.y, r.y + r.h);
  const dx = cx - closestX;
  const dy = cy - closestY;
  const d2 = dx * dx + dy * dy;
  if (d2 >= radius * radius) return { x: cx, y: cy };

  if (d2 > 0.0001) {
    const d = Math.sqrt(d2);
    const overlap = radius - d;
    return {
      x: cx + (dx / d) * overlap,
      y: cy + (dy / d) * overlap,
    };
  }

  // Center is inside rect: push out along nearest edge
  const leftPen = cx - r.x;
  const rightPen = r.x + r.w - cx;
  const topPen = cy - r.y;
  const bottomPen = r.y + r.h - cy;
  const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
  if (minPen === leftPen) return { x: r.x - radius, y: cy };
  if (minPen === rightPen) return { x: r.x + r.w + radius, y: cy };
  if (minPen === topPen) return { x: cx, y: r.y - radius };
  return { x: cx, y: r.y + r.h + radius };
}

function segmentsIntersect(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  x3: number,
  y3: number,
  x4: number,
  y4: number
): boolean {
  const denom = (y4 - y3) * (x2 - x1) - (x4 - x3) * (y2 - y1);
  if (Math.abs(denom) < 1e-6) return false;
  const ua = ((x4 - x3) * (y1 - y3) - (y4 - y3) * (x1 - x3)) / denom;
  const ub = ((x2 - x1) * (y1 - y3) - (y2 - y1) * (x1 - x3)) / denom;
  return ua >= 0 && ua <= 1 && ub >= 0 && ub <= 1;
}

function lineIntersectsRect(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  r: RectObstacle
): boolean {
  if (pointInRect(x1, y1, r) || pointInRect(x2, y2, r)) return true;
  return (
    segmentsIntersect(x1, y1, x2, y2, r.x, r.y, r.x + r.w, r.y) ||
    segmentsIntersect(x1, y1, x2, y2, r.x + r.w, r.y, r.x + r.w, r.y + r.h) ||
    segmentsIntersect(x1, y1, x2, y2, r.x, r.y + r.h, r.x + r.w, r.y + r.h) ||
    segmentsIntersect(x1, y1, x2, y2, r.x, r.y, r.x, r.y + r.h)
  );
}

function buildMapData(mode: GameModeId): {
  width: number;
  height: number;
  obstacles: RectObstacle[];
  pois: PoiLabel[];
} {
  if (mode === 'battle-royale') {
    const obstacles: RectObstacle[] = [
      // Peak Hangar (Top-Left)
      { x: 340, y: 280, w: 180, h: 48, kind: 'container' },
      { x: 340, y: 480, w: 180, h: 48, kind: 'container' },
      { x: 600, y: 310, w: 56, h: 170, kind: 'wall' },
      { x: 430, y: 385, w: 72, h: 52, kind: 'crate' },
      // Clock Tower (Center)
      { x: 1120, y: 1020, w: 160, h: 42, kind: 'wall' },
      { x: 1120, y: 1340, w: 160, h: 42, kind: 'wall' },
      { x: 1020, y: 1120, w: 42, h: 160, kind: 'wall' },
      { x: 1340, y: 1120, w: 42, h: 160, kind: 'wall' },
      { x: 1170, y: 1170, w: 60, h: 60, kind: 'bunker' },
      // Military Docks (Top-Right)
      { x: 1740, y: 340, w: 190, h: 50, kind: 'container' },
      { x: 1820, y: 480, w: 190, h: 50, kind: 'container' },
      { x: 1680, y: 450, w: 58, h: 150, kind: 'container' },
      { x: 1920, y: 630, w: 90, h: 64, kind: 'crate' },
      // Pochinki Yard (Bottom-Left)
      { x: 380, y: 1760, w: 150, h: 44, kind: 'wall' },
      { x: 380, y: 1980, w: 150, h: 44, kind: 'wall' },
      { x: 640, y: 1790, w: 50, h: 180, kind: 'wall' },
      { x: 500, y: 1860, w: 64, h: 64, kind: 'crate' },
      // Factory Outpost (Bottom-Right)
      { x: 1740, y: 1740, w: 160, h: 50, kind: 'bunker' },
      { x: 1740, y: 1940, w: 160, h: 50, kind: 'bunker' },
      { x: 1640, y: 1810, w: 48, h: 140, kind: 'container' },
      { x: 1960, y: 1810, w: 48, h: 140, kind: 'container' },
      // Mid-map tactical rocks & bunkers
      { x: 790, y: 740, w: 90, h: 56, kind: 'bunker' },
      { x: 1540, y: 760, w: 90, h: 56, kind: 'bunker' },
      { x: 780, y: 1560, w: 90, h: 56, kind: 'bunker' },
      { x: 1540, y: 1560, w: 90, h: 56, kind: 'bunker' },
      { x: 1160, y: 590, w: 84, h: 50, kind: 'crate' },
      { x: 1160, y: 1760, w: 84, h: 50, kind: 'crate' },
      { x: 620, y: 1160, w: 54, h: 90, kind: 'crate' },
      { x: 1720, y: 1160, w: 54, h: 90, kind: 'crate' },
    ];
    const pois: PoiLabel[] = [
      { x: 470, y: 410, name: 'PEAK HANGAR' },
      { x: 1200, y: 1200, name: 'CLOCK TOWER' },
      { x: 1840, y: 460, name: 'MILITARY DOCKS' },
      { x: 510, y: 1890, name: 'POCHINKI YARD' },
      { x: 1820, y: 1860, name: 'FACTORY COMPOUND' },
    ];
    return { width: 2400, height: 2400, obstacles, pois };
  }

  if (mode === 'clash-squad') {
    const obstacles: RectObstacle[] = [
      // Left spawn cover
      { x: 250, y: 230, w: 54, h: 160, kind: 'container' },
      { x: 250, y: 530, w: 54, h: 160, kind: 'container' },
      // Right spawn cover (mirrored)
      { x: 1136, y: 230, w: 54, h: 160, kind: 'container' },
      { x: 1136, y: 530, w: 54, h: 160, kind: 'container' },
      // Mid lanes & warehouse pillars
      { x: 470, y: 140, w: 140, h: 46, kind: 'wall' },
      { x: 830, y: 140, w: 140, h: 46, kind: 'wall' },
      { x: 470, y: 734, w: 140, h: 46, kind: 'wall' },
      { x: 830, y: 734, w: 140, h: 46, kind: 'wall' },
      { x: 520, y: 380, w: 52, h: 160, kind: 'bunker' },
      { x: 868, y: 380, w: 52, h: 160, kind: 'bunker' },
      { x: 684, y: 280, w: 72, h: 68, kind: 'crate' },
      { x: 684, y: 572, w: 72, h: 68, kind: 'crate' },
      { x: 695, y: 435, w: 50, h: 50, kind: 'crate' },
    ];
    const pois: PoiLabel[] = [
      { x: 720, y: 110, name: 'SITE A · NORTH LANE' },
      { x: 720, y: 460, name: 'MID WAREHOUSE' },
      { x: 720, y: 810, name: 'SITE B · SOUTH LANE' },
    ];
    return { width: 1440, height: 920, obstacles, pois };
  }

  // Lone Wolf 1v1 Rust Arena Cage
  const obstacles: RectObstacle[] = [
    { x: 240, y: 210, w: 46, h: 130, kind: 'container' },
    { x: 240, y: 420, w: 46, h: 130, kind: 'container' },
    { x: 814, y: 210, w: 46, h: 130, kind: 'container' },
    { x: 814, y: 420, w: 46, h: 130, kind: 'container' },
    { x: 440, y: 170, w: 80, h: 44, kind: 'crate' },
    { x: 580, y: 170, w: 80, h: 44, kind: 'crate' },
    { x: 440, y: 546, w: 80, h: 44, kind: 'crate' },
    { x: 580, y: 546, w: 80, h: 44, kind: 'crate' },
    { x: 515, y: 345, w: 70, h: 70, kind: 'bunker' },
  ];
  const pois: PoiLabel[] = [{ x: 550, y: 380, name: 'IRON CAGE 1V1' }];
  return { width: 1100, height: 760, obstacles, pois };
}

export function ArenaGame({
  mode,
  operator,
  lobbyWeaponId,
  callsign,
  muted,
  onToggleMute,
  onExitToLobby,
}: ArenaGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const minimapRef = useRef<HTMLCanvasElement | null>(null);

  const [phase, setPhase] = useState<MatchPhase>(() =>
    mode === 'clash-squad' ? 'BUY_SHOP' : mode === 'lone-wolf' ? 'WEAPON_DRAFT' : 'PLAYING'
  );
  const [paused, setPaused] = useState(false);
  const [matchSummary, setMatchSummary] = useState<MatchSummary | null>(null);
  const [matchNonce, setMatchNonce] = useState(0);

  const [hud, setHud] = useState<HudSnapshot>({
    hp: 100,
    maxHp: 100,
    armor: operator.bonusArmor,
    maxArmor: 100,
    armorLevel: operator.bonusArmor > 0 ? 1 : 0,
    medkits: 2,
    glooWalls: 2,
    slots: [{ weaponId: lobbyWeaponId, ammo: (WEAPONS[lobbyWeaponId] ?? WEAPONS.m416).magSize }],
    activeSlot: 0,
    reloadingProgress: 0,
    healingProgress: 0,
    aliveCount: mode === 'battle-royale' ? 30 : mode === 'clash-squad' ? 8 : 2,
    totalCount: mode === 'battle-royale' ? 30 : mode === 'clash-squad' ? 8 : 2,
    teamAlive: mode === 'clash-squad' ? 4 : 1,
    enemyAlive: mode === 'battle-royale' ? 29 : mode === 'clash-squad' ? 4 : 1,
    kills: 0,
    headshots: 0,
    damageDealt: 0,
    round: 1,
    allyRounds: 0,
    enemyRounds: 0,
    roundsToWin: mode === 'clash-squad' ? 4 : mode === 'lone-wolf' ? 3 : 1,
    roundTimeLeft: 60,
    clashCash: 800,
    zonePhase: 1,
    inStorm: false,
    nearbyLootLabel: null,
    killFeed: [],
    announcement: null,
  });

  // Mutable high-frequency game simulation state
  const simRef = useRef<{
    mode: GameModeId;
    phase: MatchPhase;
    paused: boolean;
    mapW: number;
    mapH: number;
    obstacles: RectObstacle[];
    pois: PoiLabel[];
    fighters: Fighter[];
    bullets: Bullet[];
    glooWalls: GlooWall[];
    loot: LootItem[];
    particles: Particle[];
    floaters: FloatingText[];
    killFeed: KillFeedEntry[];
    zone: ZoneState;
    round: number;
    allyRounds: number;
    enemyRounds: number;
    roundsToWin: number;
    roundElapsed: number;
    roundTimeLimit: number;
    clashCash: number;
    playerPurchasedWeapon: string;
    playerArmorTier: number;
    playerBonusGloo: number;
    playerBonusMedkit: number;
    nextId: number;
    airdropTimer: number;
    zoneTimer: number;
    cameraX: number;
    cameraY: number;
    shake: number;
    damageFlashAlpha: number;
    announcement: string | null;
    announcementUntil: number;
    keys: Record<string, boolean>;
    mouseScreenX: number;
    mouseScreenY: number;
    mouseDown: boolean;
    adsActive: boolean;
    roundTransitionTimer: number;
  } | null>(null);

  const roundTimerRef = useRef<number | null>(null);

  const clearPendingTimers = useCallback(() => {
    if (roundTimerRef.current !== null) {
      window.clearTimeout(roundTimerRef.current);
      roundTimerRef.current = null;
    }
  }, []);

  const findClearSpawn = (
    x: number,
    y: number,
    mapW: number,
    mapH: number,
    obstacles: RectObstacle[],
    radius = 18
  ): { x: number; y: number } => {
    let sx = clamp(x, 60, mapW - 60);
    let sy = clamp(y, 60, mapH - 60);
    for (let attempt = 0; attempt < 20; attempt++) {
      let blocked = false;
      for (const obs of obstacles) {
        if (
          sx + radius > obs.x - 10 &&
          sx - radius < obs.x + obs.w + 10 &&
          sy + radius > obs.y - 10 &&
          sy - radius < obs.y + obs.h + 10
        ) {
          blocked = true;
          break;
        }
      }
      if (!blocked) return { x: sx, y: sy };
      sx = clamp(x + (Math.random() - 0.5) * 140, 60, mapW - 60);
      sy = clamp(y + (Math.random() - 0.5) * 140, 60, mapH - 60);
    }
    return { x: sx, y: sy };
  };

  const makeWeaponSlot = (weaponId: string): WeaponSlotState => {
    const w = WEAPONS[weaponId] ?? WEAPONS.m416;
    return { weaponId: w.id, ammo: w.magSize };
  };

  const spawnGroundLoot = (
    mapW: number,
    mapH: number,
    obstacles: RectObstacle[],
    startId: number
  ): { items: LootItem[]; nextId: number } => {
    const items: LootItem[] = [];
    let id = startId;
    const brPool = ['m416', 'ak47', 'scar', 'mp40', 'vector', 'm1887', 'kar98k'];

    for (let i = 0; i < 42; i++) {
      const pos = findClearSpawn(
        140 + Math.random() * (mapW - 280),
        140 + Math.random() * (mapH - 280),
        mapW,
        mapH,
        obstacles,
        14
      );
      const roll = Math.random();
      if (roll < 0.44) {
        const wId = brPool[Math.floor(Math.random() * brPool.length)];
        const w = WEAPONS[wId];
        items.push({
          id: id++,
          x: pos.x,
          y: pos.y,
          kind: 'weapon',
          weaponId: w.id,
          label: w.name,
          color: '#38BDF8',
        });
      } else if (roll < 0.68) {
        const lvl = Math.random() < 0.28 ? 3 : Math.random() < 0.62 ? 2 : 1;
        items.push({
          id: id++,
          x: pos.x,
          y: pos.y,
          kind: 'armor',
          armorLevel: lvl,
          label: `Lv.${lvl} Vest`,
          color: lvl === 3 ? '#F59E0B' : lvl === 2 ? '#A855F7' : '#94A3B8',
        });
      } else if (roll < 0.85) {
        items.push({
          id: id++,
          x: pos.x,
          y: pos.y,
          kind: 'medkit',
          label: 'Medkit',
          color: '#10B981',
        });
      } else {
        items.push({
          id: id++,
          x: pos.x,
          y: pos.y,
          kind: 'gloo',
          label: 'Gloo Wall',
          color: '#22D3EE',
        });
      }
    }
    return { items, nextId: id };
  };

  const setupRoundEntities = useCallback(
    (
      roundNum: number,
      draftWeapons?: [string, string],
      carryWeaponId?: string,
      carryArmorLvl?: number,
      carryGloo?: number,
      carryMedkits?: number
    ) => {
      const sim = simRef.current;
      if (!sim) return;

      sim.bullets = [];
      sim.glooWalls = [];
      sim.particles = [];
      sim.floaters = [];
      sim.roundElapsed = 0;
      sim.round = roundNum;

      if (sim.mode === 'clash-squad') {
        const fighters: Fighter[] = [];
        const tierWeaponPool =
          roundNum === 1
            ? ['deagle', 'mp40']
            : roundNum <= 3
            ? ['mp40', 'vector', 'm1887', 'm416']
            : ['m416', 'ak47', 'scar', 'awm', 'mp40'];

        // Preserve player kill/damage totals across Clash Squad rounds
        const prevPlayer = sim.fighters.find((f) => f.isPlayer);
        const totalKills = prevPlayer?.kills ?? 0;
        const totalHeadshots = prevPlayer?.headshots ?? 0;
        const totalDamage = prevPlayer?.damageDealt ?? 0;

        const chosenMain = carryWeaponId || sim.playerPurchasedWeapon || 'deagle';
        const armorLvl = carryArmorLvl ?? sim.playerArmorTier;
        const baseArmor =
          armorLvl >= 3 ? 100 : armorLvl === 2 ? 70 : armorLvl === 1 ? 45 : operator.bonusArmor;
        const playerSlots: WeaponSlotState[] =
          chosenMain === 'deagle'
            ? [makeWeaponSlot('deagle')]
            : [makeWeaponSlot(chosenMain), makeWeaponSlot('deagle')];

        const pPos = findClearSpawn(130, 460, sim.mapW, sim.mapH, sim.obstacles);
        fighters.push({
          id: 1,
          name: callsign,
          team: 0,
          isPlayer: true,
          x: pPos.x,
          y: pPos.y,
          vx: 0,
          vy: 0,
          radius: 17,
          angle: 0,
          hp: 100,
          maxHp: 100,
          armor: baseArmor,
          maxArmor: 100,
          armorLevel: armorLvl,
          alive: true,
          kills: totalKills,
          headshots: totalHeadshots,
          damageDealt: totalDamage,
          slots: playerSlots,
          activeSlot: 0,
          lastShotAt: 0,
          reloadEndAt: 0,
          healEndAt: 0,
          medkits: 1 + (carryMedkits ?? sim.playerBonusMedkit),
          glooWalls: 1 + (carryGloo ?? sim.playerBonusGloo),
          speedMult: operator.speedMult,
          reloadMult: operator.reloadMult,
          headshotBonus: operator.headshotBonus,
          color: operator.accentHex,
          aiGoalX: pPos.x,
          aiGoalY: pPos.y,
          aiNextThinkAt: 0,
          aiStrafeDir: 1,
          lastFiredFlashAt: 0,
          lastHitAt: 0,
        });

        // 3 Allies
        const allyYs = [220, 340, 680];
        for (let i = 0; i < 3; i++) {
          const aPos = findClearSpawn(130, allyYs[i], sim.mapW, sim.mapH, sim.obstacles);
          const wId = tierWeaponPool[(i + roundNum) % tierWeaponPool.length];
          fighters.push({
            id: 2 + i,
            name: `ALLY_${i + 1}`,
            team: 0,
            isPlayer: false,
            x: aPos.x,
            y: aPos.y,
            vx: 0,
            vy: 0,
            radius: 17,
            angle: 0,
            hp: 100,
            maxHp: 100,
            armor: roundNum >= 3 ? 65 : 30,
            maxArmor: 100,
            armorLevel: roundNum >= 3 ? 2 : 1,
            alive: true,
            kills: 0,
            headshots: 0,
            damageDealt: 0,
            slots: [makeWeaponSlot(wId), makeWeaponSlot('deagle')],
            activeSlot: 0,
            lastShotAt: 0,
            reloadEndAt: 0,
            healEndAt: 0,
            medkits: 1,
            glooWalls: 1,
            speedMult: 0.98,
            reloadMult: 1,
            headshotBonus: 0,
            color: '#38BDF8',
            aiGoalX: sim.mapW * 0.52,
            aiGoalY: aPos.y,
            aiNextThinkAt: 0,
            aiStrafeDir: i % 2 === 0 ? 1 : -1,
            lastFiredFlashAt: 0,
            lastHitAt: 0,
          });
        }

        // 4 Enemies
        const enemyYs = [200, 360, 560, 720];
        for (let i = 0; i < 4; i++) {
          const ePos = findClearSpawn(sim.mapW - 130, enemyYs[i], sim.mapW, sim.mapH, sim.obstacles);
          const wId = tierWeaponPool[(i + roundNum + 1) % tierWeaponPool.length];
          fighters.push({
            id: 10 + i,
            name: BOT_NAMES[(roundNum * 4 + i) % BOT_NAMES.length],
            team: 1,
            isPlayer: false,
            x: ePos.x,
            y: ePos.y,
            vx: 0,
            vy: 0,
            radius: 17,
            angle: Math.PI,
            hp: 100,
            maxHp: 100,
            armor: roundNum >= 3 ? 65 : 30,
            maxArmor: 100,
            armorLevel: roundNum >= 3 ? 2 : 1,
            alive: true,
            kills: 0,
            headshots: 0,
            damageDealt: 0,
            slots: [makeWeaponSlot(wId), makeWeaponSlot('deagle')],
            activeSlot: 0,
            lastShotAt: 0,
            reloadEndAt: 0,
            healEndAt: 0,
            medkits: 1,
            glooWalls: 1,
            speedMult: 0.96,
            reloadMult: 1,
            headshotBonus: 0,
            color: '#EF4444',
            aiGoalX: sim.mapW * 0.48,
            aiGoalY: ePos.y,
            aiNextThinkAt: 0,
            aiStrafeDir: i % 2 === 0 ? 1 : -1,
            lastFiredFlashAt: 0,
            lastHitAt: 0,
          });
        }

        sim.fighters = fighters;
        sim.zone = {
          cx: sim.mapW / 2,
          cy: sim.mapH / 2,
          radius: 960,
          targetCx: sim.mapW / 2,
          targetCy: sim.mapH / 2,
          targetRadius: 150,
          phase: 1,
          shrinkSpeed: 18,
          damagePerSec: 12,
        };
        sim.roundTimeLimit = 58;
        return;
      }

      if (sim.mode === 'lone-wolf') {
        const prevPlayer = sim.fighters.find((f) => f.isPlayer);
        const totalKills = prevPlayer?.kills ?? 0;
        const totalHeadshots = prevPlayer?.headshots ?? 0;
        const totalDamage = prevPlayer?.damageDealt ?? 0;
        const pair = draftWeapons ?? LONE_WOLF_DRAFTS[0].weapons;

        const pPos = findClearSpawn(130, 380, sim.mapW, sim.mapH, sim.obstacles);
        const ePos = findClearSpawn(sim.mapW - 130, 380, sim.mapW, sim.mapH, sim.obstacles);

        sim.fighters = [
          {
            id: 1,
            name: callsign,
            team: 0,
            isPlayer: true,
            x: pPos.x,
            y: pPos.y,
            vx: 0,
            vy: 0,
            radius: 18,
            angle: 0,
            hp: 100,
            maxHp: 100,
            armor: 75 + operator.bonusArmor,
            maxArmor: 100,
            armorLevel: 2,
            alive: true,
            kills: totalKills,
            headshots: totalHeadshots,
            damageDealt: totalDamage,
            slots: [makeWeaponSlot(pair[0]), makeWeaponSlot(pair[1])],
            activeSlot: 0,
            lastShotAt: 0,
            reloadEndAt: 0,
            healEndAt: 0,
            medkits: 2,
            glooWalls: 2,
            speedMult: operator.speedMult,
            reloadMult: operator.reloadMult,
            headshotBonus: operator.headshotBonus,
            color: operator.accentHex,
            aiGoalX: pPos.x,
            aiGoalY: pPos.y,
            aiNextThinkAt: 0,
            aiStrafeDir: 1,
            lastFiredFlashAt: 0,
            lastHitAt: 0,
          },
          {
            id: 2,
            name: 'APEX_DUELIST',
            team: 1,
            isPlayer: false,
            x: ePos.x,
            y: ePos.y,
            vx: 0,
            vy: 0,
            radius: 18,
            angle: Math.PI,
            hp: 100,
            maxHp: 100,
            armor: 75,
            maxArmor: 100,
            armorLevel: 2,
            alive: true,
            kills: 0,
            headshots: 0,
            damageDealt: 0,
            slots: [makeWeaponSlot(pair[0]), makeWeaponSlot(pair[1])],
            activeSlot: 0,
            lastShotAt: 0,
            reloadEndAt: 0,
            healEndAt: 0,
            medkits: 2,
            glooWalls: 2,
            speedMult: 1.02,
            reloadMult: 0.95,
            headshotBonus: 0.05,
            color: '#F43F5E',
            aiGoalX: sim.mapW * 0.5,
            aiGoalY: sim.mapH * 0.5,
            aiNextThinkAt: 0,
            aiStrafeDir: 1,
            lastFiredFlashAt: 0,
            lastHitAt: 0,
          },
        ];
        sim.zone = {
          cx: sim.mapW / 2,
          cy: sim.mapH / 2,
          radius: 750,
          targetCx: sim.mapW / 2,
          targetCy: sim.mapH / 2,
          targetRadius: 120,
          phase: 1,
          shrinkSpeed: 16,
          damagePerSec: 14,
        };
        sim.roundTimeLimit = 48;
      }
    },
    [callsign, operator]
  );

  // Initialize a fresh match whenever mode or matchNonce changes
  useEffect(() => {
    clearPendingTimers();
    const { width, height, obstacles, pois } = buildMapData(mode);
    const initialPhase: MatchPhase =
      mode === 'clash-squad' ? 'BUY_SHOP' : mode === 'lone-wolf' ? 'WEAPON_DRAFT' : 'PLAYING';

    const fighters: Fighter[] = [];
    let lootItems: LootItem[] = [];
    let nextId = 500;

    if (mode === 'battle-royale') {
      const pPos = findClearSpawn(1180, 1180, width, height, obstacles);
      fighters.push({
        id: 1,
        name: callsign,
        team: 0,
        isPlayer: true,
        x: pPos.x,
        y: pPos.y,
        vx: 0,
        vy: 0,
        radius: 17,
        angle: 0,
        hp: 100,
        maxHp: 100,
        armor: 35 + operator.bonusArmor,
        maxArmor: 100,
        armorLevel: operator.bonusArmor > 0 ? 1 : 0,
        alive: true,
        kills: 0,
        headshots: 0,
        damageDealt: 0,
        slots: [makeWeaponSlot(lobbyWeaponId), makeWeaponSlot('deagle')],
        activeSlot: 0,
        lastShotAt: 0,
        reloadEndAt: 0,
        healEndAt: 0,
        medkits: 2,
        glooWalls: 2,
        speedMult: operator.speedMult,
        reloadMult: operator.reloadMult,
        headshotBonus: operator.headshotBonus,
        color: operator.accentHex,
        aiGoalX: pPos.x,
        aiGoalY: pPos.y,
        aiNextThinkAt: 0,
        aiStrafeDir: 1,
        lastFiredFlashAt: 0,
        lastHitAt: 0,
      });

      const botWeapons = ['m416', 'ak47', 'scar', 'mp40', 'vector', 'm1887', 'kar98k', 'deagle'];
      for (let i = 0; i < 29; i++) {
        const angle = (i / 29) * Math.PI * 2;
        const dist = 360 + Math.random() * 680;
        const bPos = findClearSpawn(
          width / 2 + Math.cos(angle) * dist,
          height / 2 + Math.sin(angle) * dist,
          width,
          height,
          obstacles
        );
        const wId = botWeapons[i % botWeapons.length];
        fighters.push({
          id: 2 + i,
          name: BOT_NAMES[i % BOT_NAMES.length],
          team: 2 + i, // Solo free-for-all
          isPlayer: false,
          x: bPos.x,
          y: bPos.y,
          vx: 0,
          vy: 0,
          radius: 17,
          angle: Math.random() * Math.PI * 2,
          hp: 100,
          maxHp: 100,
          armor: Math.random() < 0.45 ? 40 : 0,
          maxArmor: 100,
          armorLevel: Math.random() < 0.45 ? 1 : 0,
          alive: true,
          kills: 0,
          headshots: 0,
          damageDealt: 0,
          slots: [makeWeaponSlot(wId), makeWeaponSlot('deagle')],
          activeSlot: 0,
          lastShotAt: 0,
          reloadEndAt: 0,
          healEndAt: 0,
          medkits: 1,
          glooWalls: Math.random() < 0.5 ? 1 : 0,
          speedMult: 0.92 + Math.random() * 0.1,
          reloadMult: 1,
          headshotBonus: 0,
          color: '#EF4444',
          aiGoalX: bPos.x,
          aiGoalY: bPos.y,
          aiNextThinkAt: 0,
          aiStrafeDir: i % 2 === 0 ? 1 : -1,
          lastFiredFlashAt: 0,
          lastHitAt: 0,
        });
      }

      const spawned = spawnGroundLoot(width, height, obstacles, nextId);
      lootItems = spawned.items;
      nextId = spawned.nextId;
    }

    simRef.current = {
      mode,
      phase: initialPhase,
      paused: false,
      mapW: width,
      mapH: height,
      obstacles,
      pois,
      fighters,
      bullets: [],
      glooWalls: [],
      loot: lootItems,
      particles: [],
      floaters: [],
      killFeed: [],
      zone: {
        cx: width / 2,
        cy: height / 2,
        radius: width * 0.66,
        targetCx: width / 2 + (Math.random() - 0.5) * 320,
        targetCy: height / 2 + (Math.random() - 0.5) * 320,
        targetRadius: width * 0.42,
        phase: 1,
        shrinkSpeed: 12,
        damagePerSec: 6,
      },
      round: 1,
      allyRounds: 0,
      enemyRounds: 0,
      roundsToWin: mode === 'clash-squad' ? 4 : mode === 'lone-wolf' ? 3 : 1,
      roundElapsed: 0,
      roundTimeLimit: 55,
      clashCash: 800,
      playerPurchasedWeapon: 'deagle',
      playerArmorTier: operator.bonusArmor > 0 ? 1 : 0,
      playerBonusGloo: 0,
      playerBonusMedkit: 0,
      nextId,
      airdropTimer: 18,
      zoneTimer: 12,
      cameraX: width / 2,
      cameraY: height / 2,
      shake: 0,
      damageFlashAlpha: 0,
      announcement: mode === 'battle-royale' ? 'DROP HOT · LOOT & SURVIVE' : null,
      announcementUntil: performance.now() + 3000,
      keys: {},
      mouseScreenX: window.innerWidth / 2 + 120,
      mouseScreenY: window.innerHeight / 2,
      mouseDown: false,
      adsActive: false,
      roundTransitionTimer: 0,
    };

    if (mode === 'clash-squad' || mode === 'lone-wolf') {
      setupRoundEntities(1);
    }

    setPaused(false);
    setMatchSummary(null);
    setPhase(initialPhase);
  }, [clearPendingTimers, lobbyWeaponId, matchNonce, mode, operator, callsign, setupRoundEntities]);

  const finishMatch = useCallback(
    (victory: boolean, placement: number) => {
      const sim = simRef.current;
      if (!sim || sim.phase === 'MATCH_OVER') return;
      sim.phase = 'MATCH_OVER';
      setPhase('MATCH_OVER');
      soundFX.playVictoryFanfare(victory);

      const player = sim.fighters.find((f) => f.isPlayer);
      const kills = player?.kills ?? 0;
      const headshots = player?.headshots ?? 0;
      const damageDealt = Math.round(player?.damageDealt ?? 0);
      const total = sim.mode === 'battle-royale' ? 30 : sim.mode === 'clash-squad' ? 2 : 2;
      const coinsEarned =
        (victory ? 550 : 180) + kills * 75 + headshots * 40 + sim.allyRounds * 90;
      const rpDelta = victory
        ? 38 + kills * 4
        : sim.mode === 'battle-royale' && placement <= 8
        ? 12 + kills * 3
        : -14 + kills * 2;

      setMatchSummary({
        id: `${Date.now()}`,
        mode: sim.mode,
        victory,
        placement,
        totalTeamsOrPlayers: total,
        kills,
        headshots,
        damageDealt,
        roundsWon: sim.allyRounds,
        roundsPlayed: sim.round,
        coinsEarned,
        rpDelta,
        timestamp: new Date().toISOString(),
      });
    },
    []
  );

  // Player tactical actions callable from keyboard OR HUD buttons
  const triggerReload = useCallback(() => {
    const sim = simRef.current;
    if (!sim || sim.phase !== 'PLAYING' || sim.paused) return;
    const player = sim.fighters.find((f) => f.isPlayer && f.alive);
    if (!player) return;
    const slot = player.slots[player.activeSlot];
    if (!slot) return;
    const weapon = WEAPONS[slot.weaponId];
    if (!weapon || slot.ammo >= weapon.magSize || player.reloadEndAt > 0) return;
    player.reloadEndAt = performance.now() + weapon.reloadMs * player.reloadMult;
    soundFX.playReload();
  }, []);

  const triggerGlooWall = useCallback(() => {
    const sim = simRef.current;
    if (!sim || sim.phase !== 'PLAYING' || sim.paused) return;
    const player = sim.fighters.find((f) => f.isPlayer && f.alive);
    if (!player || player.glooWalls <= 0) return;
    player.glooWalls -= 1;
    const dist = 54;
    sim.glooWalls.push({
      id: sim.nextId++,
      x: clamp(player.x + Math.cos(player.angle) * dist, 30, sim.mapW - 30),
      y: clamp(player.y + Math.sin(player.angle) * dist, 30, sim.mapH - 30),
      angle: player.angle + Math.PI / 2,
      halfLen: 46,
      hp: 180,
      maxHp: 180,
      team: player.team,
    });
    soundFX.playGlooWall();
  }, []);

  const triggerMedkit = useCallback(() => {
    const sim = simRef.current;
    if (!sim || sim.phase !== 'PLAYING' || sim.paused) return;
    const player = sim.fighters.find((f) => f.isPlayer && f.alive);
    if (!player || player.medkits <= 0 || player.hp >= player.maxHp || player.healEndAt > 0) return;
    player.healEndAt = performance.now() + 1200;
  }, []);

  const switchWeaponSlot = useCallback((idx: number) => {
    const sim = simRef.current;
    if (!sim || sim.phase !== 'PLAYING' || sim.paused) return;
    const player = sim.fighters.find((f) => f.isPlayer && f.alive);
    if (!player || idx < 0 || idx >= player.slots.length || idx === player.activeSlot) return;
    player.activeSlot = idx;
    player.reloadEndAt = 0;
  }, []);

  // Main 60 FPS Canvas Simulation + Rendering Loop
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let lastHudSync = 0;

    const handleKeyDown = (e: KeyboardEvent) => {
      const sim = simRef.current;
      if (!sim) return;
      const key = e.key.toLowerCase();

      if (key === 'escape') {
        if (sim.phase === 'PLAYING') {
          sim.paused = !sim.paused;
          setPaused(sim.paused);
        }
        return;
      }

      sim.keys[key] = true;
      if (key === 'shift') sim.adsActive = true;
      if (key === ' ' || key === 'e') {
        e.preventDefault();
        triggerGlooWall();
      } else if (key === 'q' || key === 'f') {
        triggerMedkit();
      } else if (key === 'r') {
        triggerReload();
      } else if (key === '1') {
        switchWeaponSlot(0);
      } else if (key === '2') {
        switchWeaponSlot(1);
      } else if (key === '3') {
        switchWeaponSlot(2);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const sim = simRef.current;
      if (!sim) return;
      const key = e.key.toLowerCase();
      sim.keys[key] = false;
      if (key === 'shift') sim.adsActive = false;
    };

    const handleMouseMove = (e: MouseEvent) => {
      const sim = simRef.current;
      if (!sim) return;
      sim.mouseScreenX = e.clientX;
      sim.mouseScreenY = e.clientY;
    };

    const handleMouseDown = (e: MouseEvent) => {
      const sim = simRef.current;
      if (!sim || sim.phase !== 'PLAYING' || sim.paused) return;
      const target = e.target as HTMLElement | null;
      if (target && target.closest('button')) return;
      if (e.button === 0) sim.mouseDown = true;
      if (e.button === 2) sim.adsActive = true;
    };

    const handleMouseUp = (e: MouseEvent) => {
      const sim = simRef.current;
      if (!sim) return;
      if (e.button === 0) sim.mouseDown = false;
      if (e.button === 2) sim.adsActive = false;
    };

    const handleWheel = (e: WheelEvent) => {
      const sim = simRef.current;
      if (!sim || sim.phase !== 'PLAYING' || sim.paused) return;
      const player = sim.fighters.find((f) => f.isPlayer && f.alive);
      if (!player || player.slots.length <= 1) return;
      const dir = e.deltaY > 0 ? 1 : -1;
      const next = (player.activeSlot + dir + player.slots.length) % player.slots.length;
      switchWeaponSlot(next);
    };

    const handleBlur = () => {
      const sim = simRef.current;
      if (!sim) return;
      sim.keys = {};
      sim.mouseDown = false;
      sim.adsActive = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('wheel', handleWheel, { passive: true });
    window.addEventListener('blur', handleBlur);

    const fireWeapon = (shooter: Fighter, weapon: WeaponDef, ads: boolean, now: number) => {
      const sim = simRef.current;
      if (!sim) return;
      const slot = shooter.slots[shooter.activeSlot];
      if (!slot || slot.ammo <= 0) return;

      slot.ammo -= 1;
      shooter.lastShotAt = now;
      shooter.lastFiredFlashAt = now;
      soundFX.playGunshot(weapon.category, !shooter.isPlayer);

      if (shooter.isPlayer) {
        sim.shake = Math.min(8, sim.shake + (weapon.category === 'Sniper' ? 5.5 : 2));
      }

      const spreadMult = ads ? 0.35 : 1;
      const muzzleX = shooter.x + Math.cos(shooter.angle) * (shooter.radius + 12);
      const muzzleY = shooter.y + Math.sin(shooter.angle) * (shooter.radius + 12);

      for (let p = 0; p < weapon.pellets; p++) {
        const offset = (Math.random() - 0.5) * weapon.spreadRad * spreadMult;
        const angle = shooter.angle + offset;
        sim.bullets.push({
          x: muzzleX,
          y: muzzleY,
          prevX: shooter.x,
          prevY: shooter.y,
          vx: Math.cos(angle) * weapon.bulletSpeed,
          vy: Math.sin(angle) * weapon.bulletSpeed,
          traveled: 0,
          maxRange: weapon.range,
          damage: weapon.damage,
          headshotChance:
            (weapon.category === 'Sniper' ? 0.32 : ads ? 0.24 : 0.14) + shooter.headshotBonus,
          headshotMult: weapon.headshotMult + shooter.headshotBonus,
          ownerId: shooter.id,
          team: shooter.team,
          color: weapon.tracerColor,
        });
      }

      // Ejected brass shell / muzzle spark
      for (let k = 0; k < 2; k++) {
        const pAng = shooter.angle + Math.PI * 0.5 + (Math.random() - 0.5) * 0.6;
        sim.particles.push({
          x: shooter.x + Math.cos(shooter.angle) * 14,
          y: shooter.y + Math.sin(shooter.angle) * 14,
          vx: Math.cos(pAng) * (40 + Math.random() * 50),
          vy: Math.sin(pAng) * (40 + Math.random() * 50),
          life: 0.22,
          maxLife: 0.22,
          radius: 2.2,
          color: '#FBBF24',
        });
      }

      if (slot.ammo <= 0) {
        shooter.reloadEndAt = now + weapon.reloadMs * shooter.reloadMult;
        if (shooter.isPlayer) soundFX.playReload();
      }
    };

    const pickupLoot = (fighter: Fighter, item: LootItem) => {
      const sim = simRef.current;
      if (!sim) return;
      if (item.kind === 'weapon' && item.weaponId) {
        const existingIdx = fighter.slots.findIndex((s) => s.weaponId === item.weaponId);
        if (existingIdx >= 0) {
          fighter.slots[existingIdx].ammo = WEAPONS[item.weaponId].magSize;
        } else if (fighter.slots.length < 3) {
          fighter.slots.push(makeWeaponSlot(item.weaponId));
          fighter.activeSlot = fighter.slots.length - 1;
        } else {
          fighter.slots[fighter.activeSlot] = makeWeaponSlot(item.weaponId);
        }
        fighter.reloadEndAt = 0;
      } else if (item.kind === 'armor' && item.armorLevel) {
        const cap = item.armorLevel === 3 ? 100 : item.armorLevel === 2 ? 75 : 50;
        if (fighter.armor < cap || fighter.armorLevel < item.armorLevel) {
          fighter.armor = cap;
          fighter.armorLevel = Math.max(fighter.armorLevel, item.armorLevel);
        }
      } else if (item.kind === 'medkit') {
        fighter.medkits = Math.min(5, fighter.medkits + 1);
      } else if (item.kind === 'gloo') {
        fighter.glooWalls = Math.min(5, fighter.glooWalls + 1);
      } else if (item.kind === 'airdrop') {
        fighter.slots[0] = makeWeaponSlot('awm');
        fighter.activeSlot = 0;
        fighter.armor = 100;
        fighter.armorLevel = 3;
        fighter.medkits = Math.min(5, fighter.medkits + 2);
        fighter.glooWalls = Math.min(5, fighter.glooWalls + 2);
      }

      if (fighter.isPlayer) {
        soundFX.playHeal();
        sim.floaters.push({
          x: fighter.x,
          y: fighter.y - 26,
          vy: -36,
          text: `+ ${item.label}`,
          color: item.color,
          alpha: 1,
          bold: true,
        });
      }
    };

    const hasLineOfSight = (
      ax: number,
      ay: number,
      bx: number,
      by: number,
      obstacles: RectObstacle[]
    ) => {
      for (const obs of obstacles) {
        if (lineIntersectsRect(ax, ay, bx, by, obs)) return false;
      }
      return true;
    };

    const stepSimulation = (dt: number, now: number) => {
      const sim = simRef.current;
      const canvas = canvasRef.current;
      if (!sim || !canvas || sim.phase !== 'PLAYING' || sim.paused) return;

      sim.roundElapsed += dt;
      sim.shake = Math.max(0, sim.shake - dt * 22);
      sim.damageFlashAlpha = Math.max(0, sim.damageFlashAlpha - dt * 2.2);

      // Update Battle Royale shrinking safe zones & periodic airdrops
      if (sim.mode === 'battle-royale') {
        sim.zoneTimer -= dt;
        if (sim.zoneTimer <= 0) {
          const z = sim.zone;
          z.cx += (z.targetCx - z.cx) * Math.min(1, dt * 0.25);
          z.cy += (z.targetCy - z.cy) * Math.min(1, dt * 0.25);
          if (z.radius > z.targetRadius) {
            z.radius = Math.max(z.targetRadius, z.radius - z.shrinkSpeed * dt);
          } else if (z.phase < 5) {
            z.phase += 1;
            z.targetRadius = Math.max(110, z.targetRadius * 0.56);
            z.targetCx = clamp(z.cx + (Math.random() - 0.5) * 180, 300, sim.mapW - 300);
            z.targetCy = clamp(z.cy + (Math.random() - 0.5) * 180, 300, sim.mapH - 300);
            z.damagePerSec += 4;
            sim.zoneTimer = 8;
            sim.announcement = `SAFE ZONE PHASE ${z.phase} CLOSING`;
            sim.announcementUntil = now + 2600;
          }
        }

        sim.airdropTimer -= dt;
        if (sim.airdropTimer <= 0 && sim.loot.filter((l) => l.kind === 'airdrop').length < 2) {
          sim.airdropTimer = 26;
          const dropPos = findClearSpawn(
            sim.zone.cx + (Math.random() - 0.5) * sim.zone.radius * 0.65,
            sim.zone.cy + (Math.random() - 0.5) * sim.zone.radius * 0.65,
            sim.mapW,
            sim.mapH,
            sim.obstacles,
            24
          );
          sim.loot.push({
            id: sim.nextId++,
            x: dropPos.x,
            y: dropPos.y,
            kind: 'airdrop',
            label: 'AWM AIRDROP CRATE',
            color: '#FFB300',
          });
          sim.announcement = 'GOLD AIRDROP INCOMING (AWM + LV.3 ARMOR)';
          sim.announcementUntil = now + 2800;
        }
      } else {
        // Clash Squad / Lone Wolf late-round tie-breaker storm
        if (sim.roundElapsed > sim.roundTimeLimit - 16) {
          sim.zone.radius = Math.max(
            sim.zone.targetRadius,
            sim.zone.radius - sim.zone.shrinkSpeed * 2.2 * dt
          );
        }
      }

      // Update fighters
      for (const f of sim.fighters) {
        if (!f.alive) continue;

        // Finish reload
        if (f.reloadEndAt > 0 && now >= f.reloadEndAt) {
          const slot = f.slots[f.activeSlot];
          if (slot) slot.ammo = WEAPONS[slot.weaponId].magSize;
          f.reloadEndAt = 0;
        }

        // Finish medkit heal
        if (f.healEndAt > 0 && now >= f.healEndAt) {
          f.healEndAt = 0;
          if (f.medkits > 0) {
            f.medkits -= 1;
            f.hp = Math.min(f.maxHp, f.hp + 65);
            if (f.isPlayer) soundFX.playHeal();
            sim.floaters.push({
              x: f.x,
              y: f.y - 24,
              vy: -32,
              text: '+65 HP',
              color: '#10B981',
              alpha: 1,
              bold: true,
            });
          }
        }

        const slot = f.slots[f.activeSlot];
        const activeWeapon = slot ? WEAPONS[slot.weaponId] : WEAPONS.m416;

        if (f.isPlayer) {
          // Camera centered on player (plus subtle cursor look-ahead)
          const w = canvas.width;
          const h = canvas.height;
          const cursorOffsetX = sim.mouseScreenX - w / 2;
          const cursorOffsetY = sim.mouseScreenY - h / 2;
          const lead = sim.adsActive ? 0.22 : 0.08;
          const targetCamX = clamp(
            f.x + cursorOffsetX * lead,
            Math.min(w / 2, sim.mapW / 2),
            Math.max(w / 2, sim.mapW - w / 2)
          );
          const targetCamY = clamp(
            f.y + cursorOffsetY * lead,
            Math.min(h / 2, sim.mapH / 2),
            Math.max(h / 2, sim.mapH - h / 2)
          );
          sim.cameraX += (targetCamX - sim.cameraX) * Math.min(1, dt * 12);
          sim.cameraY += (targetCamY - sim.cameraY) * Math.min(1, dt * 12);

          const worldMouseX = sim.cameraX - w / 2 + sim.mouseScreenX;
          const worldMouseY = sim.cameraY - h / 2 + sim.mouseScreenY;
          f.angle = Math.atan2(worldMouseY - f.y, worldMouseX - f.x);

          let mx = 0;
          let my = 0;
          if (sim.keys['w'] || sim.keys['arrowup']) my -= 1;
          if (sim.keys['s'] || sim.keys['arrowdown']) my += 1;
          if (sim.keys['a'] || sim.keys['arrowleft']) mx -= 1;
          if (sim.keys['d'] || sim.keys['arrowright']) mx += 1;

          const mag = Math.hypot(mx, my);
          const baseSpeed = 235 * f.speedMult * (sim.adsActive ? 0.72 : 1) * (f.healEndAt > 0 ? 0.58 : 1);
          if (mag > 0) {
            f.vx = (mx / mag) * baseSpeed;
            f.vy = (my / mag) * baseSpeed;
          } else {
            f.vx = 0;
            f.vy = 0;
          }

          if (
            sim.mouseDown &&
            f.reloadEndAt === 0 &&
            f.healEndAt === 0 &&
            now - f.lastShotAt >= activeWeapon.fireRateMs
          ) {
            fireWeapon(f, activeWeapon, sim.adsActive, now);
          }

          // Auto-pickup nearby ground loot
          for (let li = sim.loot.length - 1; li >= 0; li--) {
            const item = sim.loot[li];
            if (distSq(f.x, f.y, item.x, item.y) <= 34 * 34) {
              // Avoid replacing primary weapon accidentally unless pressing F/Q?
              // Smart pickup: auto-loot medkit/gloo/better armor/airdrop, or fill empty weapon slot!
              const shouldAutoPick =
                item.kind === 'medkit' ||
                item.kind === 'gloo' ||
                item.kind === 'airdrop' ||
                (item.kind === 'armor' && (item.armorLevel ?? 0) > f.armorLevel) ||
                (item.kind === 'weapon' && f.slots.length < 3);

              if (shouldAutoPick || sim.keys['f']) {
                pickupLoot(f, item);
                sim.loot.splice(li, 1);
              }
            }
          }
        } else {
          // Tactical AI Brain
          let nearestEnemy: Fighter | null = null;
          let nearestDist2 = Infinity;

          for (const other of sim.fighters) {
            if (!other.alive || other.team === f.team) continue;
            const d2 = distSq(f.x, f.y, other.x, other.y);
            if (d2 < nearestDist2) {
              nearestDist2 = d2;
              nearestEnemy = other;
            }
          }

          const distFromZone = Math.hypot(f.x - sim.zone.cx, f.y - sim.zone.cy);
          const outsideZone = distFromZone > sim.zone.radius - 35;
          const enemyDist = Math.sqrt(nearestDist2);
          const canSeeEnemy =
            nearestEnemy !== null &&
            enemyDist < Math.min(540, activeWeapon.range) &&
            hasLineOfSight(f.x, f.y, nearestEnemy.x, nearestEnemy.y, sim.obstacles);

          // AI medkit when low HP behind cover
          if (f.hp < 45 && f.medkits > 0 && f.healEndAt === 0 && (!canSeeEnemy || Math.random() < 0.02)) {
            f.healEndAt = now + 1300;
          }

          // AI occasional Gloo Wall under fire
          if (
            f.hp < 55 &&
            f.glooWalls > 0 &&
            canSeeEnemy &&
            now - f.lastHitAt < 500 &&
            Math.random() < 0.06
          ) {
            f.glooWalls -= 1;
            sim.glooWalls.push({
              id: sim.nextId++,
              x: clamp(f.x + Math.cos(f.angle) * 44, 30, sim.mapW - 30),
              y: clamp(f.y + Math.sin(f.angle) * 44, 30, sim.mapH - 30),
              angle: f.angle + Math.PI / 2,
              halfLen: 44,
              hp: 160,
              maxHp: 160,
              team: f.team,
            });
          }

          if (outsideZone) {
            f.aiGoalX = sim.zone.cx + (Math.random() - 0.5) * 80;
            f.aiGoalY = sim.zone.cy + (Math.random() - 0.5) * 80;
          } else if (now >= f.aiNextThinkAt) {
            f.aiNextThinkAt = now + 550 + Math.random() * 550;
            if (Math.random() < 0.35) f.aiStrafeDir *= -1;
            if (nearestEnemy) {
              const preferred = Math.min(260, activeWeapon.range * 0.55);
              if (enemyDist > preferred + 60) {
                f.aiGoalX = nearestEnemy.x;
                f.aiGoalY = nearestEnemy.y;
              } else {
                const tangAngle =
                  Math.atan2(nearestEnemy.y - f.y, nearestEnemy.x - f.x) +
                  (Math.PI / 2) * f.aiStrafeDir;
                f.aiGoalX = f.x + Math.cos(tangAngle) * 140;
                f.aiGoalY = f.y + Math.sin(tangAngle) * 140;
              }
            } else {
              f.aiGoalX = clamp(f.x + (Math.random() - 0.5) * 260, 80, sim.mapW - 80);
              f.aiGoalY = clamp(f.y + (Math.random() - 0.5) * 260, 80, sim.mapH - 80);
            }
          }

          const gdx = f.aiGoalX - f.x;
          const gdy = f.aiGoalY - f.y;
          const gd = Math.hypot(gdx, gdy);
          const aiSpeed = 195 * f.speedMult * (f.healEndAt > 0 ? 0.5 : 1);
          if (gd > 14) {
            f.vx = (gdx / gd) * aiSpeed;
            f.vy = (gdy / gd) * aiSpeed;
          } else {
            f.vx = 0;
            f.vy = 0;
          }

          if (nearestEnemy && canSeeEnemy) {
            const targetAng = Math.atan2(nearestEnemy.y - f.y, nearestEnemy.x - f.x);
            f.angle = targetAng + (Math.random() - 0.5) * 0.14;
            const aiCooldown = activeWeapon.fireRateMs * (sim.mode === 'lone-wolf' ? 1.35 : 1.7);
            if (
              f.reloadEndAt === 0 &&
              f.healEndAt === 0 &&
              now - f.lastShotAt >= aiCooldown
            ) {
              fireWeapon(f, activeWeapon, false, now);
            }
          } else if (gd > 14) {
            f.angle = Math.atan2(gdy, gdx);
          }

          // AI picks up nearby BR loot
          if (sim.mode === 'battle-royale') {
            for (let li = sim.loot.length - 1; li >= 0; li--) {
              const item = sim.loot[li];
              if (distSq(f.x, f.y, item.x, item.y) <= 28 * 28) {
                pickupLoot(f, item);
                sim.loot.splice(li, 1);
                break;
              }
            }
          }
        }

        // Apply movement & sliding collision against map bounds and obstacles
        f.x = clamp(f.x + f.vx * dt, f.radius + 8, sim.mapW - f.radius - 8);
        f.y = clamp(f.y + f.vy * dt, f.radius + 8, sim.mapH - f.radius - 8);

        for (const obs of sim.obstacles) {
          const resolved = resolveCircleRect(f.x, f.y, f.radius, obs);
          f.x = resolved.x;
          f.y = resolved.y;
        }

        // Electric Storm damage tick outside zone
        if (Math.hypot(f.x - sim.zone.cx, f.y - sim.zone.cy) > sim.zone.radius) {
          const stormMult = f.isPlayer && operator.id === 'ghost-alpha' ? 0.72 : 1;
          f.hp -= sim.zone.damagePerSec * stormMult * dt;
          if (f.hp <= 0) {
            f.alive = false;
            f.hp = 0;
            sim.killFeed.unshift({
              id: sim.nextId++,
              killer: 'SAFE ZONE',
              victim: f.name,
              weapon: 'Electric Storm',
              headshot: false,
              killerIsPlayer: false,
              createdAt: now,
            });
          }
        }
      }

      // Advance Bullets & Hit Detection
      for (let bi = sim.bullets.length - 1; bi >= 0; bi--) {
        const b = sim.bullets[bi];
        b.prevX = b.x;
        b.prevY = b.y;
        const stepX = b.vx * dt;
        const stepY = b.vy * dt;
        b.x += stepX;
        b.y += stepY;
        b.traveled += Math.hypot(stepX, stepY);

        if (
          b.traveled >= b.maxRange ||
          b.x < 0 ||
          b.x > sim.mapW ||
          b.y < 0 ||
          b.y > sim.mapH
        ) {
          sim.bullets.splice(bi, 1);
          continue;
        }

        // Obstacle hit
        let hitBlocked = false;
        for (const obs of sim.obstacles) {
          if (lineIntersectsRect(b.prevX, b.prevY, b.x, b.y, obs)) {
            hitBlocked = true;
            break;
          }
        }
        if (hitBlocked) {
          sim.particles.push({
            x: b.x,
            y: b.y,
            vx: (Math.random() - 0.5) * 90,
            vy: (Math.random() - 0.5) * 90,
            life: 0.16,
            maxLife: 0.16,
            radius: 2.5,
            color: '#E2E8F0',
          });
          sim.bullets.splice(bi, 1);
          continue;
        }

        // Gloo Wall hit
        for (let gi = sim.glooWalls.length - 1; gi >= 0; gi--) {
          const gw = sim.glooWalls[gi];
          const gx1 = gw.x - Math.cos(gw.angle) * gw.halfLen;
          const gy1 = gw.y - Math.sin(gw.angle) * gw.halfLen;
          const gx2 = gw.x + Math.cos(gw.angle) * gw.halfLen;
          const gy2 = gw.y + Math.sin(gw.angle) * gw.halfLen;
          if (segmentsIntersect(b.prevX, b.prevY, b.x, b.y, gx1, gy1, gx2, gy2)) {
            gw.hp -= b.damage;
            hitBlocked = true;
            sim.particles.push({
              x: b.x,
              y: b.y,
              vx: (Math.random() - 0.5) * 110,
              vy: (Math.random() - 0.5) * 110,
              life: 0.2,
              maxLife: 0.2,
              radius: 3,
              color: '#22D3EE',
            });
            if (gw.hp <= 0) {
              sim.glooWalls.splice(gi, 1);
            }
            break;
          }
        }
        if (hitBlocked) {
          sim.bullets.splice(bi, 1);
          continue;
        }

        // Fighter hit
        let hitFighter: Fighter | null = null;
        for (const f of sim.fighters) {
          if (!f.alive || f.team === b.team) continue;
          if (distSq(b.x, b.y, f.x, f.y) <= (f.radius + 4) * (f.radius + 4)) {
            hitFighter = f;
            break;
          }
        }

        if (hitFighter) {
          const isHeadshot = Math.random() < b.headshotChance;
          let dmg = b.damage * (isHeadshot ? b.headshotMult : 1);

          // Armor absorption
          if (hitFighter.armor > 0) {
            const absorbed = Math.min(hitFighter.armor, dmg * 0.48);
            hitFighter.armor -= absorbed;
            dmg -= absorbed * 0.72;
          }
          const finalDmg = Math.max(1, Math.round(dmg));
          hitFighter.hp -= finalDmg;
          hitFighter.lastHitAt = now;

          const shooter = sim.fighters.find((f) => f.id === b.ownerId);
          if (shooter) {
            shooter.damageDealt += finalDmg;
            if (shooter.isPlayer) {
              soundFX.playHitmarker(isHeadshot);
              sim.floaters.push({
                x: hitFighter.x + (Math.random() - 0.5) * 14,
                y: hitFighter.y - 20,
                vy: -42,
                text: isHeadshot ? `HEADSHOT -${finalDmg}!` : `-${finalDmg}`,
                color: isHeadshot ? '#FFB300' : '#FFFFFF',
                alpha: 1,
                bold: isHeadshot,
              });
            }
          }

          if (hitFighter.isPlayer) {
            sim.damageFlashAlpha = 0.55;
            sim.shake = Math.min(9, sim.shake + 4);
          }

          for (let p = 0; p < 5; p++) {
            sim.particles.push({
              x: b.x,
              y: b.y,
              vx: (Math.random() - 0.5) * 150,
              vy: (Math.random() - 0.5) * 150,
              life: 0.24,
              maxLife: 0.24,
              radius: 2.8,
              color: isHeadshot ? '#FFB300' : '#EF4444',
            });
          }

          if (hitFighter.hp <= 0) {
            hitFighter.hp = 0;
            hitFighter.alive = false;
            if (shooter) {
              shooter.kills += 1;
              if (isHeadshot) shooter.headshots += 1;
              if (shooter.isPlayer && sim.mode === 'clash-squad') {
                sim.clashCash += 300;
              }
            }

            // Drop death crate in Battle Royale
            if (sim.mode === 'battle-royale') {
              sim.loot.push({
                id: sim.nextId++,
                x: hitFighter.x,
                y: hitFighter.y,
                kind: 'medkit',
                label: 'Medkit',
                color: '#10B981',
              });
              if (hitFighter.slots[0]) {
                const w = WEAPONS[hitFighter.slots[0].weaponId];
                sim.loot.push({
                  id: sim.nextId++,
                  x: hitFighter.x + 20,
                  y: hitFighter.y + 8,
                  kind: 'weapon',
                  weaponId: w.id,
                  label: w.name,
                  color: '#38BDF8',
                });
              }
            }

            sim.killFeed.unshift({
              id: sim.nextId++,
              killer: shooter?.name ?? 'UNKNOWN',
              victim: hitFighter.name,
              weapon: shooter
                ? WEAPONS[shooter.slots[shooter.activeSlot]?.weaponId ?? 'm416']?.name ?? 'Rifle'
                : 'Rifle',
              headshot: isHeadshot,
              killerIsPlayer: Boolean(shooter?.isPlayer),
              createdAt: now,
            });
            sim.killFeed = sim.killFeed.slice(0, 5);
          }

          sim.bullets.splice(bi, 1);
        }
      }

      // Particles & Floating Numbers
      for (let pi = sim.particles.length - 1; pi >= 0; pi--) {
        const pt = sim.particles[pi];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) sim.particles.splice(pi, 1);
      }

      for (let fi = sim.floaters.length - 1; fi >= 0; fi--) {
        const fl = sim.floaters[fi];
        fl.y += fl.vy * dt;
        fl.alpha -= dt * 1.4;
        if (fl.alpha <= 0) sim.floaters.splice(fi, 1);
      }

      // Check Match / Round Win Conditions
      const player = sim.fighters.find((f) => f.isPlayer);
      const aliveFighters = sim.fighters.filter((f) => f.alive);

      if (sim.mode === 'battle-royale') {
        if (!player?.alive) {
          finishMatch(false, aliveFighters.length + 1);
          return;
        }
        if (aliveFighters.length === 1 && aliveFighters[0].isPlayer) {
          finishMatch(true, 1);
          return;
        }
      } else {
        const team0Alive = sim.fighters.filter((f) => f.team === 0 && f.alive).length;
        const team1Alive = sim.fighters.filter((f) => f.team === 1 && f.alive).length;

        if (team0Alive === 0 || team1Alive === 0) {
          const roundWon = team1Alive === 0;
          if (roundWon) sim.allyRounds += 1;
          else sim.enemyRounds += 1;

          const playerKillsThisRound = 0; // Already tracked incrementally in cash below
          void playerKillsThisRound;

          if (sim.allyRounds >= sim.roundsToWin || sim.enemyRounds >= sim.roundsToWin) {
            finishMatch(sim.allyRounds >= sim.roundsToWin, sim.allyRounds >= sim.roundsToWin ? 1 : 2);
            return;
          }

          // Round over transition
          sim.phase = 'ROUND_OVER';
          sim.announcement = roundWon ? 'ROUND VICTORY!' : 'ROUND DEFEAT';
          sim.announcementUntil = now + 2200;
          setPhase('ROUND_OVER');

          if (sim.mode === 'clash-squad') {
            sim.clashCash += roundWon ? 1400 : 900;
          }

          clearPendingTimers();
          roundTimerRef.current = window.setTimeout(() => {
            const currentSim = simRef.current;
            if (!currentSim || currentSim.phase !== 'ROUND_OVER') return;
            const nextRound = currentSim.round + 1;
            if (currentSim.mode === 'clash-squad') {
              currentSim.phase = 'BUY_SHOP';
              setPhase('BUY_SHOP');
            } else {
              currentSim.phase = 'WEAPON_DRAFT';
              setPhase('WEAPON_DRAFT');
            }
            currentSim.round = nextRound;
          }, 2100);
        }
      }
    };

    const drawArena = (now: number) => {
      const sim = simRef.current;
      const canvas = canvasRef.current;
      if (!sim || !canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      if (canvas.width !== window.innerWidth || canvas.height !== window.innerHeight) {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      }

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Base map backdrop
      ctx.fillStyle = '#0D131F';
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      const shakeX = sim.shake > 0 ? (Math.random() - 0.5) * sim.shake : 0;
      const shakeY = sim.shake > 0 ? (Math.random() - 0.5) * sim.shake : 0;
      const camLeft = sim.cameraX - w / 2 + shakeX;
      const camTop = sim.cameraY - h / 2 + shakeY;
      ctx.translate(-camLeft, -camTop);

      // Arena Ground Plane
      ctx.fillStyle = sim.mode === 'battle-royale' ? '#17222B' : '#161E2E';
      ctx.fillRect(0, 0, sim.mapW, sim.mapH);

      // Tactical Grid Lines
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.lineWidth = 1;
      const gridStep = 80;
      const startX = Math.max(0, Math.floor(camLeft / gridStep) * gridStep);
      const endX = Math.min(sim.mapW, camLeft + w + gridStep);
      const startY = Math.max(0, Math.floor(camTop / gridStep) * gridStep);
      const endY = Math.min(sim.mapH, camTop + h + gridStep);

      ctx.beginPath();
      for (let gx = startX; gx <= endX; gx += gridStep) {
        ctx.moveTo(gx, startY);
        ctx.lineTo(gx, endY);
      }
      for (let gy = startY; gy <= endY; gy += gridStep) {
        ctx.moveTo(startX, gy);
        ctx.lineTo(endX, gy);
      }
      ctx.stroke();

      // POI Callout Labels
      ctx.font = '700 22px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.13)';
      for (const poi of sim.pois) {
        ctx.fillText(poi.name, poi.x, poi.y);
      }

      // Arena Border Walls
      ctx.strokeStyle = '#FFB300';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, sim.mapW - 4, sim.mapH - 4);

      // Next Safe Zone dashed indicator (BR)
      if (sim.mode === 'battle-royale') {
        ctx.save();
        ctx.setLineDash([10, 8]);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sim.zone.targetCx, sim.zone.targetCy, sim.zone.targetRadius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Active Electric Safe Zone Circle
      ctx.save();
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 4;
      ctx.shadowColor = '#38BDF8';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(sim.zone.cx, sim.zone.cy, sim.zone.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Ground Loot & Airdrops
      for (const item of sim.loot) {
        if (
          item.x < camLeft - 60 ||
          item.x > camLeft + w + 60 ||
          item.y < camTop - 60 ||
          item.y > camTop + h + 60
        ) {
          continue;
        }
        ctx.save();
        if (item.kind === 'airdrop') {
          const pulse = 18 + Math.sin(now * 0.008) * 5;
          ctx.strokeStyle = 'rgba(255, 179, 0, 0.55)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(item.x, item.y, pulse, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#FFB300';
          ctx.fillRect(item.x - 14, item.y - 14, 28, 28);
          ctx.fillStyle = '#0B0F17';
          ctx.font = 'bold 10px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('AWM', item.x, item.y + 4);
        } else {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
          ctx.beginPath();
          ctx.arc(item.x, item.y, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = item.color;
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = item.color;
          ctx.font = 'bold 10px monospace';
          ctx.textAlign = 'center';
          const tag =
            item.kind === 'medkit'
              ? '+'
              : item.kind === 'gloo'
              ? 'G'
              : item.kind === 'armor'
              ? 'V'
              : 'W';
          ctx.fillText(tag, item.x, item.y + 3.5);
        }
        ctx.restore();
      }

      // Obstacles (Crates, Containers, Bunkers, Walls)
      for (const obs of sim.obstacles) {
        if (
          obs.x + obs.w < camLeft - 40 ||
          obs.x > camLeft + w + 40 ||
          obs.y + obs.h < camTop - 40 ||
          obs.y > camTop + h + 40
        ) {
          continue;
        }
        ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
        ctx.fillRect(obs.x + 6, obs.y + 8, obs.w, obs.h);

        ctx.fillStyle =
          obs.kind === 'container'
            ? '#334155'
            : obs.kind === 'bunker'
            ? '#475569'
            : obs.kind === 'crate'
            ? '#78350F'
            : '#1E293B';
        ctx.fillRect(obs.x, obs.y, obs.w, obs.h);

        ctx.strokeStyle =
          obs.kind === 'crate' ? '#D97706' : obs.kind === 'container' ? '#64748B' : '#475569';
        ctx.lineWidth = 2;
        ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);
      }

      // Cryo Gloo Walls
      for (const gw of sim.glooWalls) {
        const x1 = gw.x - Math.cos(gw.angle) * gw.halfLen;
        const y1 = gw.y - Math.sin(gw.angle) * gw.halfLen;
        const x2 = gw.x + Math.cos(gw.angle) * gw.halfLen;
        const y2 = gw.y + Math.sin(gw.angle) * gw.halfLen;
        ctx.save();
        ctx.strokeStyle = '#22D3EE';
        ctx.lineWidth = 9;
        ctx.lineCap = 'round';
        ctx.shadowColor = '#06B6D4';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        // Gloo HP tiny bar
        const pct = Math.max(0, gw.hp / gw.maxHp);
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(gw.x - 18, gw.y - 18, 36, 4);
        ctx.fillStyle = '#22D3EE';
        ctx.fillRect(gw.x - 18, gw.y - 18, 36 * pct, 4);
        ctx.restore();
      }

      // Fighters
      for (const f of sim.fighters) {
        if (!f.alive) continue;
        if (
          f.x < camLeft - 60 ||
          f.x > camLeft + w + 60 ||
          f.y < camTop - 60 ||
          f.y > camTop + h + 60
        ) {
          continue;
        }

        const slot = f.slots[f.activeSlot];
        const wpn = slot ? WEAPONS[slot.weaponId] : WEAPONS.m416;

        // ADS laser sight for player
        if (f.isPlayer && sim.adsActive) {
          ctx.save();
          ctx.strokeStyle = 'rgba(239, 68, 68, 0.5)';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.moveTo(f.x, f.y);
          ctx.lineTo(
            f.x + Math.cos(f.angle) * Math.min(540, wpn.range),
            f.y + Math.sin(f.angle) * Math.min(540, wpn.range)
          );
          ctx.stroke();
          ctx.restore();
        }

        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.beginPath();
        ctx.arc(f.x + 3, f.y + 5, f.radius, 0, Math.PI * 2);
        ctx.fill();

        // Gun barrel
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.angle);
        ctx.fillStyle = '#E2E8F0';
        const barrelLen = wpn.category === 'Sniper' ? 30 : wpn.category === 'Pistol' ? 18 : 24;
        ctx.fillRect(6, -3, barrelLen, 6);

        // Muzzle Flash
        if (now - f.lastFiredFlashAt < 55) {
          ctx.fillStyle = '#FDE047';
          ctx.beginPath();
          ctx.arc(barrelLen + 9, 0, 7, 0, Math.PI * 2);
          ctx.fill();
        }

        // Operator Body
        ctx.fillStyle = f.color;
        ctx.beginPath();
        ctx.arc(0, 0, f.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = f.isPlayer ? '#FFFFFF' : '#0B0F17';
        ctx.lineWidth = f.isPlayer ? 3 : 2;
        ctx.stroke();

        // Visor direction indicator
        ctx.fillStyle = '#0B0F17';
        ctx.fillRect(6, -6, 6, 12);
        ctx.restore();

        // Overhead Callsign & HP bar for nearby enemies/allies
        if (!f.isPlayer) {
          ctx.fillStyle = 'rgba(0,0,0,0.65)';
          ctx.fillRect(f.x - 20, f.y - 30, 40, 5);
          ctx.fillStyle = f.team === 0 ? '#38BDF8' : '#EF4444';
          ctx.fillRect(f.x - 20, f.y - 30, 40 * (f.hp / f.maxHp), 5);
          ctx.fillStyle = 'rgba(255,255,255,0.8)';
          ctx.font = '600 10px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(f.name, f.x, f.y - 34);
        }
      }

      // Bullet Tracers
      for (const b of sim.bullets) {
        ctx.save();
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(b.prevX, b.prevY);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.restore();
      }

      // Particles
      for (const pt of sim.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Floating Damage / Loot Numbers
      for (const fl of sim.floaters) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, fl.alpha);
        ctx.font = fl.bold ? '800 15px "Barlow Condensed", sans-serif' : '700 13px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = fl.color;
        ctx.fillText(fl.text, fl.x, fl.y);
        ctx.restore();
      }

      ctx.restore();

      // Storm / Damage Red Vignette
      const player = sim.fighters.find((f) => f.isPlayer);
      const inStorm =
        Boolean(player?.alive) &&
        Math.hypot((player?.x ?? 0) - sim.zone.cx, (player?.y ?? 0) - sim.zone.cy) > sim.zone.radius;

      if (sim.damageFlashAlpha > 0 || inStorm) {
        const alpha = Math.max(sim.damageFlashAlpha, inStorm ? 0.25 : 0);
        const grad = ctx.createRadialGradient(w / 2, h / 2, h * 0.28, w / 2, h / 2, h * 0.72);
        grad.addColorStop(0, 'rgba(239, 68, 68, 0)');
        grad.addColorStop(1, `rgba(${inStorm ? '56, 189, 248' : '239, 68, 68'}, ${alpha})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }

      // Draw Tactical Minimap Radar
      const mini = minimapRef.current;
      if (mini) {
        const mCtx = mini.getContext('2d');
        if (mCtx) {
          const mw = mini.width;
          const mh = mini.height;
          mCtx.clearRect(0, 0, mw, mh);
          mCtx.fillStyle = 'rgba(11, 15, 23, 0.92)';
          mCtx.fillRect(0, 0, mw, mh);

          const scaleX = mw / sim.mapW;
          const scaleY = mh / sim.mapH;

          mCtx.fillStyle = 'rgba(100, 116, 139, 0.45)';
          for (const obs of sim.obstacles) {
            mCtx.fillRect(obs.x * scaleX, obs.y * scaleY, Math.max(2, obs.w * scaleX), Math.max(2, obs.h * scaleY));
          }

          // Safe Zone on radar
          mCtx.strokeStyle = '#38BDF8';
          mCtx.lineWidth = 1.5;
          mCtx.beginPath();
          mCtx.arc(sim.zone.cx * scaleX, sim.zone.cy * scaleY, sim.zone.radius * scaleX, 0, Math.PI * 2);
          mCtx.stroke();

          // Airdrops
          for (const item of sim.loot) {
            if (item.kind === 'airdrop') {
              mCtx.fillStyle = '#FFB300';
              mCtx.fillRect(item.x * scaleX - 3, item.y * scaleY - 3, 6, 6);
            }
          }

          // Fighters
          for (const f of sim.fighters) {
            if (!f.alive) continue;
            if (f.isPlayer) {
              mCtx.fillStyle = '#FFFFFF';
              mCtx.beginPath();
              mCtx.arc(f.x * scaleX, f.y * scaleY, 4, 0, Math.PI * 2);
              mCtx.fill();
            } else if (f.team === 0) {
              mCtx.fillStyle = '#38BDF8';
              mCtx.fillRect(f.x * scaleX - 2, f.y * scaleY - 2, 4, 4);
            } else if (sim.mode !== 'battle-royale' || now - f.lastFiredFlashAt < 1800) {
              mCtx.fillStyle = '#EF4444';
              mCtx.fillRect(f.x * scaleX - 2, f.y * scaleY - 2, 4, 4);
            }
          }
        }
      }
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      stepSimulation(dt, now);
      drawArena(now);

      // Throttled HUD React sync (~80ms)
      if (now - lastHudSync >= 80 && simRef.current) {
        lastHudSync = now;
        const sim = simRef.current;
        const player = sim.fighters.find((f) => f.isPlayer);
        const activeSlot = player?.slots[player.activeSlot];
        const activeWpn = activeSlot ? WEAPONS[activeSlot.weaponId] : WEAPONS.m416;
        const reloadTotal = activeWpn.reloadMs * (player?.reloadMult ?? 1);
        const reloadProg =
          player && player.reloadEndAt > now
            ? clamp(1 - (player.reloadEndAt - now) / reloadTotal, 0, 1)
            : 0;
        const healProg =
          player && player.healEndAt > now ? clamp(1 - (player.healEndAt - now) / 1200, 0, 1) : 0;

        let nearbyLootLabel: string | null = null;
        if (player?.alive) {
          for (const item of sim.loot) {
            if (distSq(player.x, player.y, item.x, item.y) <= 46 * 46) {
              nearbyLootLabel = item.label;
              break;
            }
          }
        }

        const teamAlive = sim.fighters.filter((f) => f.team === 0 && f.alive).length;
        const enemyAlive = sim.fighters.filter((f) => f.team !== 0 && f.alive).length;
        const inStorm =
          Boolean(player?.alive) &&
          Math.hypot((player?.x ?? 0) - sim.zone.cx, (player?.y ?? 0) - sim.zone.cy) > sim.zone.radius;

        setHud({
          hp: Math.ceil(player?.hp ?? 0),
          maxHp: player?.maxHp ?? 100,
          armor: Math.ceil(player?.armor ?? 0),
          maxArmor: player?.maxArmor ?? 100,
          armorLevel: player?.armorLevel ?? 0,
          medkits: player?.medkits ?? 0,
          glooWalls: player?.glooWalls ?? 0,
          slots: player ? player.slots.map((s) => ({ ...s })) : [],
          activeSlot: player?.activeSlot ?? 0,
          reloadingProgress: reloadProg,
          healingProgress: healProg,
          aliveCount: sim.fighters.filter((f) => f.alive).length,
          totalCount: sim.fighters.length,
          teamAlive,
          enemyAlive,
          kills: player?.kills ?? 0,
          headshots: player?.headshots ?? 0,
          damageDealt: Math.round(player?.damageDealt ?? 0),
          round: sim.round,
          allyRounds: sim.allyRounds,
          enemyRounds: sim.enemyRounds,
          roundsToWin: sim.roundsToWin,
          roundTimeLeft: Math.max(0, Math.ceil(sim.roundTimeLimit - sim.roundElapsed)),
          clashCash: sim.clashCash,
          zonePhase: sim.zone.phase,
          inStorm,
          nearbyLootLabel,
          killFeed: sim.killFeed.filter((k) => now - k.createdAt < 5000),
          announcement: sim.announcementUntil > now ? sim.announcement : null,
        });
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('blur', handleBlur);
      clearPendingTimers();
    };
  }, [clearPendingTimers, finishMatch, operator.id, triggerGlooWall, triggerMedkit, triggerReload, switchWeaponSlot]);

  // Clash Squad Pre-Round Buy Handlers
  const handleBuyWeapon = (w: WeaponDef) => {
    const sim = simRef.current;
    if (!sim || sim.clashCash < w.clashCost) return;
    sim.clashCash -= w.clashCost;
    sim.playerPurchasedWeapon = w.id;
    setHud((prev) => ({ ...prev, clashCash: sim.clashCash }));
  };

  const handleBuyGear = (kind: 'armor2' | 'armor3' | 'gloo' | 'medkit', cost: number) => {
    const sim = simRef.current;
    if (!sim || sim.clashCash < cost) return;
    sim.clashCash -= cost;
    if (kind === 'armor2') sim.playerArmorTier = Math.max(sim.playerArmorTier, 2);
    if (kind === 'armor3') sim.playerArmorTier = 3;
    if (kind === 'gloo') sim.playerBonusGloo = Math.min(4, sim.playerBonusGloo + 1);
    if (kind === 'medkit') sim.playerBonusMedkit = Math.min(4, sim.playerBonusMedkit + 1);
    setHud((prev) => ({ ...prev, clashCash: sim.clashCash }));
  };

  const handleDeployClashRound = () => {
    const sim = simRef.current;
    if (!sim) return;
    setupRoundEntities(
      sim.round,
      undefined,
      sim.playerPurchasedWeapon,
      sim.playerArmorTier,
      sim.playerBonusGloo,
      sim.playerBonusMedkit
    );
    sim.phase = 'PLAYING';
    sim.announcement = `ROUND ${sim.round} · ENGAGE!`;
    sim.announcementUntil = performance.now() + 2000;
    setPhase('PLAYING');
  };

  const handlePickLoneWolfDraft = (weapons: [string, string]) => {
    const sim = simRef.current;
    if (!sim) return;
    setupRoundEntities(sim.round, weapons);
    sim.phase = 'PLAYING';
    sim.announcement = `ROUND ${sim.round} · 1V1 DUEL`;
    sim.announcementUntil = performance.now() + 2000;
    setPhase('PLAYING');
  };

  const modeMeta = GAME_MODES.find((m) => m.id === mode) ?? GAME_MODES[0];

  return (
    <div
      className="fixed inset-0 bg-[#0B0F17] overflow-hidden select-none"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Full-Viewport Tactical Combat Canvas */}
      <canvas ref={canvasRef} className="block w-full h-full cursor-crosshair" />

      {/* Top HUD Bar */}
      <div className="pointer-events-none fixed top-3 inset-x-3 z-20 flex items-start justify-between gap-3">
        {/* Top-Left: Kill Feed & Match Mode */}
        <div className="space-y-2 max-w-[280px]">
          <div className="px-3 py-1.5 rounded-lg bg-slate-950/85 border border-white/10 backdrop-blur-md text-xs flex items-center gap-2.5">
            <span className="font-tactical font-bold uppercase tracking-wider text-[#FFB300]">
              {modeMeta.title}
            </span>
            <span className="text-white/20">|</span>
            <span className="font-mono text-slate-300 tabular-nums">
              {hud.kills} KILLS · {hud.damageDealt} DMG
            </span>
          </div>

          <div className="space-y-1">
            {hud.killFeed.map((entry) => (
              <div
                key={entry.id}
                className="px-2.5 py-1 rounded bg-slate-950/80 border border-white/10 text-[11px] font-mono flex items-center gap-1.5"
              >
                <span className={entry.killerIsPlayer ? 'text-[#FFB300] font-bold' : 'text-sky-400'}>
                  {entry.killer}
                </span>
                <span className="text-slate-500">[{entry.weapon}]</span>
                {entry.headshot && <span className="text-rose-400 font-bold">HS</span>}
                <span className="text-slate-200">{entry.victim}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Top-Center: Alive Counter OR Round Scoreboard */}
        <div className="px-5 py-2 rounded-xl bg-slate-950/85 border border-white/15 backdrop-blur-md shadow-xl text-center">
          {mode === 'battle-royale' ? (
            <div className="flex items-center gap-5 font-mono tabular-nums">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-400">Alive</p>
                <p className="text-xl font-extrabold text-white">{hud.aliveCount}</p>
              </div>
              <span className="h-7 w-px bg-white/10" />
              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-400">Kills</p>
                <p className="text-xl font-extrabold text-[#FFB300]">{hud.kills}</p>
              </div>
              <span className="h-7 w-px bg-white/10" />
              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-400">Zone</p>
                <p className="text-xl font-extrabold text-sky-400">P{hud.zonePhase}</p>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-5 font-mono tabular-nums">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-sky-400">Your Squad</p>
                <p className="text-xl font-extrabold text-white">{hud.allyRounds}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-400">
                  Round {hud.round} · FT{hud.roundsToWin}
                </p>
                <p className="text-sm font-bold text-[#FFB300]">{hud.roundTimeLeft}s</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-rose-400">Enemies</p>
                <p className="text-xl font-extrabold text-white">{hud.enemyRounds}</p>
              </div>
            </div>
          )}
        </div>

        {/* Top-Right: Minimap & Controls */}
        <div className="pointer-events-auto flex items-start gap-2.5">
          <div className="hidden sm:block p-1 rounded-xl bg-slate-950/85 border border-white/15 backdrop-blur-md">
            <canvas ref={minimapRef} width={132} height={132} className="rounded-lg block" />
          </div>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => {
                const sim = simRef.current;
                if (!sim || sim.phase !== 'PLAYING') return;
                sim.paused = !sim.paused;
                setPaused(sim.paused);
              }}
              aria-label="Pause match"
              className="w-10 h-10 rounded-lg bg-slate-950/90 hover:bg-slate-800 border border-white/15 text-slate-200 flex items-center justify-center"
            >
              <Pause className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              className="w-10 h-10 rounded-lg bg-slate-950/90 hover:bg-slate-800 border border-white/15 text-slate-200 flex items-center justify-center"
            >
              {muted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
            </button>
          </div>
        </div>
      </div>

      {/* Center Announcement / Storm / Progress Indicators */}
      {hud.announcement && (
        <div className="pointer-events-none fixed top-24 left-1/2 -translate-x-1/2 z-20 px-6 py-2 rounded-lg bg-slate-950/90 border border-[#FFB300]/70 font-tactical text-2xl font-extrabold uppercase tracking-wider text-[#FFB300] shadow-2xl">
          {hud.announcement}
        </div>
      )}

      {hud.inStorm && phase === 'PLAYING' && (
        <div className="pointer-events-none fixed top-36 left-1/2 -translate-x-1/2 z-20 px-4 py-1 rounded bg-sky-500/20 border border-sky-400 text-xs font-mono font-bold text-sky-200">
          OUTSIDE SAFE ZONE · MOVE TOWARD CENTER
        </div>
      )}

      {(hud.reloadingProgress > 0 || hud.healingProgress > 0) && phase === 'PLAYING' && (
        <div className="pointer-events-none fixed bottom-32 left-1/2 -translate-x-1/2 z-20 w-44 px-3 py-2 rounded-lg bg-slate-950/90 border border-white/15">
          <div className="flex justify-between text-[11px] font-mono text-slate-200 mb-1">
            <span>{hud.healingProgress > 0 ? 'HEALING MEDKIT' : 'RELOADING'}</span>
            <span>
              {Math.round((hud.healingProgress > 0 ? hud.healingProgress : hud.reloadingProgress) * 100)}%
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
            <div
              className={`h-full ${hud.healingProgress > 0 ? 'bg-emerald-400' : 'bg-[#FFB300]'}`}
              style={{
                width: `${(hud.healingProgress > 0 ? hud.healingProgress : hud.reloadingProgress) * 100}%`,
              }}
            />
          </div>
        </div>
      )}

      {hud.nearbyLootLabel && phase === 'PLAYING' && (
        <div className="pointer-events-none fixed bottom-32 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded bg-slate-950/90 border border-sky-400/50 text-xs font-mono text-sky-300">
          Press <strong className="text-white">F</strong> to swap/loot {hud.nearbyLootLabel}
        </div>
      )}

      {/* Bottom Tactical HUD (HP, Armor, Utilities, Weapon Slots) */}
      <div className="fixed bottom-3 inset-x-3 z-20 flex flex-wrap items-end justify-between gap-3 pointer-events-none">
        {/* Bottom-Left: HP, Armor & Consumable Buttons */}
        <div className="pointer-events-auto p-3 rounded-xl bg-slate-950/85 border border-white/15 backdrop-blur-md w-64 space-y-2.5">
          <div className="space-y-1.5 text-xs font-mono tabular-nums">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-sky-400">
                <Shield className="w-3.5 h-3.5" />
                ARMOR {hud.armorLevel > 0 ? `LV.${hud.armorLevel}` : ''}
              </span>
              <span className="text-slate-200 font-bold">{hud.armor}</span>
            </div>
            <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
              <div className="h-full bg-sky-400 transition-all" style={{ width: `${hud.armor}%` }} />
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="inline-flex items-center gap-1 text-emerald-400">
                <Heart className="w-3.5 h-3.5" />
                HEALTH
              </span>
              <span className="text-white font-bold">
                {hud.hp}/{hud.maxHp}
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-800 overflow-hidden">
              <div
                className={`h-full transition-all ${
                  hud.hp > 40 ? 'bg-emerald-400' : 'bg-rose-500'
                }`}
                style={{ width: `${(hud.hp / hud.maxHp) * 100}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5 pt-1">
            <button
              type="button"
              onClick={triggerGlooWall}
              disabled={hud.glooWalls <= 0}
              className="px-2 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-[11px] font-mono font-bold text-cyan-300 disabled:opacity-40"
            >
              GLOO [E] ({hud.glooWalls})
            </button>
            <button
              type="button"
              onClick={triggerMedkit}
              disabled={hud.medkits <= 0 || hud.hp >= hud.maxHp}
              className="px-2 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-[11px] font-mono font-bold text-emerald-300 disabled:opacity-40"
            >
              MED [Q] ({hud.medkits})
            </button>
            <button
              type="button"
              onClick={triggerReload}
              className="px-2 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-[11px] font-mono font-bold text-amber-300"
            >
              RELOAD [R]
            </button>
          </div>
        </div>

        {/* Bottom-Right: Weapon Slots */}
        <div className="pointer-events-auto flex items-center gap-2">
          {hud.slots.map((slot, idx) => {
            const wpn = WEAPONS[slot.weaponId] ?? WEAPONS.m416;
            const isActive = idx === hud.activeSlot;
            return (
              <button
                key={`${slot.weaponId}-${idx}`}
                type="button"
                onClick={() => switchWeaponSlot(idx)}
                className={`px-3.5 py-2.5 rounded-xl border text-left transition-all min-w-[132px] ${
                  isActive
                    ? 'bg-slate-900/95 border-[#FFB300] shadow-lg'
                    : 'bg-slate-950/80 border-white/10 hover:border-white/30'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                  <span>SLOT {idx + 1}</span>
                  <span>{wpn.category}</span>
                </div>
                <p className="font-tactical text-base font-bold uppercase text-white truncate">
                  {wpn.name}
                </p>
                <p className="font-mono text-xs font-bold text-[#FFB300] tabular-nums">
                  {slot.ammo} / {wpn.magSize}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* CLASH SQUAD PRE-ROUND BUY SHOP */}
      {phase === 'BUY_SHOP' && (
        <div className="fixed inset-0 z-40 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-4xl bg-[#0F172A] border border-white/15 rounded-2xl overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5 text-[#FFB300]" />
                <div>
                  <h2 className="font-tactical text-2xl font-extrabold uppercase text-white leading-none">
                    Clash Squad Armory · Round {hud.round}
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Score: {hud.allyRounds} - {hud.enemyRounds} (First to {hud.roundsToWin})
                  </p>
                </div>
              </div>
              <div className="px-4 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/40 font-mono text-sm font-bold text-emerald-300 tabular-nums">
                CLASH CASH: CS$ {hud.clashCash}
              </div>
            </div>

            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { id: 'armor2' as const, label: 'Lv.2 Vest Armor', cost: 400 },
                  { id: 'armor3' as const, label: 'Lv.3 Heavy Armor', cost: 800 },
                  { id: 'gloo' as const, label: '+1 Gloo Wall', cost: 250 },
                  { id: 'medkit' as const, label: '+1 Medkit', cost: 200 },
                ].map((gear) => (
                  <button
                    key={gear.id}
                    type="button"
                    disabled={hud.clashCash < gear.cost}
                    onClick={() => handleBuyGear(gear.id, gear.cost)}
                    className="p-3 rounded-xl bg-slate-950 border border-white/10 hover:border-sky-400 text-left disabled:opacity-40 transition-all"
                  >
                    <p className="text-xs font-bold text-white">{gear.label}</p>
                    <p className="text-xs font-mono text-emerald-400 mt-1">CS$ {gear.cost}</p>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {WEAPON_LIST.map((w) => {
                  const owned = simRef.current?.playerPurchasedWeapon === w.id;
                  const affordable = hud.clashCash >= w.clashCost;
                  return (
                    <button
                      key={w.id}
                      type="button"
                      disabled={!affordable && !owned}
                      onClick={() => handleBuyWeapon(w)}
                      className={`p-3.5 rounded-xl border text-left transition-all ${
                        owned
                          ? 'bg-amber-500/15 border-[#FFB300]'
                          : 'bg-slate-950 border-white/10 hover:border-white/30 disabled:opacity-45'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-mono">
                        <span className="text-sky-400">{w.category}</span>
                        <span className={owned ? 'text-[#FFB300] font-bold' : 'text-emerald-400'}>
                          {owned ? 'EQUIPPED' : `CS$ ${w.clashCost}`}
                        </span>
                      </div>
                      <p className="font-tactical text-lg font-bold uppercase text-white mt-0.5">
                        {w.name}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">{w.description}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="px-6 py-4 border-t border-white/10 flex justify-end">
              <button
                type="button"
                onClick={handleDeployClashRound}
                className="h-12 px-8 rounded-xl bg-[#FFB300] hover:bg-amber-400 text-[#0B0F17] font-tactical text-xl font-extrabold uppercase tracking-wider flex items-center gap-2"
              >
                <Play className="w-5 h-5 fill-[#0B0F17]" />
                <span>Deploy Round {hud.round}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* LONE WOLF WEAPON DRAFT MODAL */}
      {phase === 'WEAPON_DRAFT' && (
        <div className="fixed inset-0 z-40 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-3xl bg-[#0F172A] border border-white/15 rounded-2xl overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Swords className="w-5 h-5 text-rose-400" />
                <div>
                  <h2 className="font-tactical text-2xl font-extrabold uppercase text-white leading-none">
                    Lone Wolf 1v1 Weapon Draft · Round {hud.round}
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Score: {hud.allyRounds} - {hud.enemyRounds} (Both duelists receive the drafted pair)
                  </p>
                </div>
              </div>
            </div>

            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {LONE_WOLF_DRAFTS.map((draft) => (
                <button
                  key={draft.id}
                  type="button"
                  onClick={() => handlePickLoneWolfDraft(draft.weapons)}
                  className="p-5 rounded-xl bg-slate-950 border border-white/15 hover:border-[#FFB300] text-left transition-all group"
                >
                  <div className="flex items-center justify-between text-xs font-mono text-rose-400">
                    <span>PAIRED LOADOUT</span>
                    <Zap className="w-4 h-4 text-[#FFB300] opacity-75 group-hover:opacity-100" />
                  </div>
                  <h3 className="font-tactical text-2xl font-extrabold uppercase text-white mt-1">
                    {draft.title}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">{draft.subtitle}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* PAUSE MODAL */}
      {paused && phase === 'PLAYING' && (
        <div className="fixed inset-0 z-40 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#0F172A] border border-white/15 rounded-2xl p-6 text-center space-y-4 shadow-2xl">
            <Crosshair className="w-8 h-8 text-[#FFB300] mx-auto" />
            <h2 className="font-tactical text-3xl font-extrabold uppercase text-white">
              Match Paused
            </h2>
            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  if (simRef.current) simRef.current.paused = false;
                  setPaused(false);
                }}
                className="w-full h-11 rounded-xl bg-[#FFB300] hover:bg-amber-400 text-[#0B0F17] font-bold uppercase text-sm"
              >
                Resume Combat
              </button>
              <button
                type="button"
                onClick={() => setMatchNonce((n) => n + 1)}
                className="w-full h-11 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold uppercase text-sm flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Restart Match</span>
              </button>
              <button
                type="button"
                onClick={() => onExitToLobby()}
                className="w-full h-11 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-rose-300 font-bold uppercase text-sm flex items-center justify-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                <span>Abandon to Lobby</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* END OF MATCH BOOYAH / SUMMARY MODAL */}
      {phase === 'MATCH_OVER' && matchSummary && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#0F172A] border border-white/15 rounded-2xl overflow-hidden shadow-2xl">
            <div
              className={`px-6 py-6 text-center border-b border-white/10 ${
                matchSummary.victory
                  ? 'bg-gradient-to-b from-amber-500/20 to-transparent'
                  : 'bg-gradient-to-b from-rose-500/20 to-transparent'
              }`}
            >
              {matchSummary.victory ? (
                <Trophy className="w-12 h-12 text-[#FFB300] mx-auto mb-2" />
              ) : (
                <Sparkles className="w-12 h-12 text-rose-400 mx-auto mb-2" />
              )}
              <h2
                className={`font-tactical text-4xl font-extrabold italic uppercase tracking-wider ${
                  matchSummary.victory ? 'text-[#FFB300]' : 'text-rose-400'
                }`}
              >
                {matchSummary.victory ? 'BOOYAH! VICTORY!' : 'ELIMINATED'}
              </h2>
              <p className="text-xs font-mono text-slate-300 mt-1">
                {modeMeta.title.toUpperCase()} ·{' '}
                {mode === 'battle-royale'
                  ? `PLACEMENT #${matchSummary.placement} / 30`
                  : `FINAL SCORE ${hud.allyRounds} - ${hud.enemyRounds}`}
              </p>
            </div>

            <div className="p-6 space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                {[
                  { label: 'Kills', val: matchSummary.kills },
                  { label: 'Headshots', val: matchSummary.headshots },
                  { label: 'Damage', val: matchSummary.damageDealt },
                  {
                    label: 'Rank RP',
                    val:
                      matchSummary.rpDelta >= 0
                        ? `+${matchSummary.rpDelta}`
                        : `${matchSummary.rpDelta}`,
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="p-3 rounded-xl bg-slate-950 border border-white/10"
                  >
                    <p className="text-[11px] uppercase text-slate-400">{stat.label}</p>
                    <p className="font-mono text-xl font-bold text-white mt-0.5 tabular-nums">
                      {stat.val}
                    </p>
                  </div>
                ))}
              </div>

              <div className="px-4 py-3 rounded-xl bg-amber-500/10 border border-[#FFB300]/30 flex items-center justify-between text-sm">
                <span className="text-slate-200 font-medium">Match Gold Reward</span>
                <span className="font-mono font-bold text-[#FFB300]">
                  +{matchSummary.coinsEarned} Gold Coins
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setMatchNonce((n) => n + 1)}
                  className="h-12 rounded-xl bg-[#FFB300] hover:bg-amber-400 text-[#0B0F17] font-tactical text-xl font-extrabold uppercase tracking-wider flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-5 h-5" />
                  <span>Play Again</span>
                </button>
                <button
                  type="button"
                  onClick={() => onExitToLobby(matchSummary)}
                  className="h-12 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-tactical text-xl font-extrabold uppercase tracking-wider flex items-center justify-center gap-2"
                >
                  <LogOut className="w-5 h-5" />
                  <span>Return Lobby</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
