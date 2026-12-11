export type GameModeId = 'battle-royale' | 'clash-squad' | 'lone-wolf';

export type ScreenState = 'LOBBY' | 'PLAYING';

export type WeaponCategory = 'AR' | 'SMG' | 'Shotgun' | 'Sniper' | 'Pistol';

export interface WeaponDef {
  id: string;
  name: string;
  originTag: string;
  category: WeaponCategory;
  damage: number;
  headshotMult: number;
  fireRateMs: number;
  magSize: number;
  reloadMs: number;
  bulletSpeed: number;
  spreadRad: number;
  range: number;
  pellets: number;
  clashCost: number;
  tracerColor: string;
  description: string;
  statBars: {
    damage: number;
    fireRate: number;
    range: number;
    accuracy: number;
  };
}

export interface OperatorDef {
  id: string;
  name: string;
  codename: string;
  role: string;
  passiveTitle: string;
  passiveDesc: string;
  imageUrl: string;
  bonusArmor: number;
  speedMult: number;
  reloadMult: number;
  headshotBonus: number;
  accentHex: string;
}

export interface MatchSummary {
  id: string;
  mode: GameModeId;
  victory: boolean;
  placement: number;
  totalTeamsOrPlayers: number;
  kills: number;
  headshots: number;
  damageDealt: number;
  roundsWon: number;
  roundsPlayed: number;
  coinsEarned: number;
  rpDelta: number;
  timestamp: string;
}

export interface PlayerProfile {
  callsign: string;
  level: number;
  xp: number;
  rankPoints: number;
  coins: number;
  diamonds: number;
  selectedOperatorId: string;
  lobbyWeaponId: string;
  wins: number;
  kills: number;
  matches: number;
  lastSupplyClaimDate: string;
  history: MatchSummary[];
}

export interface GameModeMeta {
  id: GameModeId;
  title: string;
  subtitle: string;
  mapName: string;
  playerFormat: string;
  winCondition: string;
  description: string;
  accentColor: string;
}
