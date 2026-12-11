import { useState } from 'react';
import {
  Award,
  Check,
  Coins,
  Crosshair,
  Edit3,
  Flame,
  Gem,
  Gift,
  HelpCircle,
  Play,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  GAME_MODES,
  getRankBadge,
  LOBBY_BACKDROP_URL,
  OPERATORS,
  WEAPON_LIST,
  WEAPONS,
} from '../game/data';
import { GameModeId, PlayerProfile } from '../game/types';

interface LobbyScreenProps {
  profile: PlayerProfile;
  selectedMode: GameModeId;
  onSelectMode: (mode: GameModeId) => void;
  onUpdateProfile: (updater: (prev: PlayerProfile) => PlayerProfile) => void;
  onLaunchMatch: (mode: GameModeId) => void;
  muted: boolean;
  onToggleMute: () => void;
}

type LobbyPanel = 'none' | 'operators' | 'armory' | 'career' | 'controls';

export function LobbyScreen({
  profile,
  selectedMode,
  onSelectMode,
  onUpdateProfile,
  onLaunchMatch,
  muted,
  onToggleMute,
}: LobbyScreenProps) {
  const [activePanel, setActivePanel] = useState<LobbyPanel>('none');
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(profile.callsign);
  const [matchmaking, setMatchmaking] = useState(false);
  const [supplyToast, setSupplyToast] = useState<string | null>(null);

  const selectedOperator =
    OPERATORS.find((op) => op.id === profile.selectedOperatorId) ?? OPERATORS[0];
  const lobbyWeapon = WEAPONS[profile.lobbyWeaponId] ?? WEAPONS.m416;
  const activeModeMeta = GAME_MODES.find((m) => m.id === selectedMode) ?? GAME_MODES[0];
  const rank = getRankBadge(profile.rankPoints);

  const todayKey = new Date().toISOString().slice(0, 10);
  const supplyClaimedToday = profile.lastSupplyClaimDate === todayKey;

  const handleClaimSupply = () => {
    if (supplyClaimedToday) {
      setSupplyToast('Daily Supply Crate already claimed today.');
      setTimeout(() => setSupplyToast(null), 2600);
      return;
    }
    onUpdateProfile((prev) => ({
      ...prev,
      coins: prev.coins + 1500,
      diamonds: prev.diamonds + 25,
      lastSupplyClaimDate: todayKey,
    }));
    setSupplyToast('+1,500 Gold Coins & +25 Diamonds claimed!');
    setTimeout(() => setSupplyToast(null), 3000);
  };

  const handleSaveCallsign = () => {
    const cleaned = nameInput.trim().toUpperCase().slice(0, 16);
    if (cleaned) {
      onUpdateProfile((prev) => ({ ...prev, callsign: cleaned }));
    } else {
      setNameInput(profile.callsign);
    }
    setEditingName(false);
  };

  const handleStartMatch = () => {
    if (matchmaking) return;
    setMatchmaking(true);
    setTimeout(() => {
      setMatchmaking(false);
      onLaunchMatch(selectedMode);
    }, 900);
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#0B0F17] text-slate-100 flex flex-col justify-between select-none">
      {/* Hangar Backdrop with Measured Contrast Vignettes */}
      <div className="absolute inset-0 z-0">
        <img
          src={LOBBY_BACKDROP_URL}
          alt="Tactical military airfield lobby"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B0F17]/95 via-[#0B0F17]/60 to-[#0B0F17]/92" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0F17] via-transparent to-[#0B0F17]/80" />
      </div>

      {/* Top Tactical Header */}
      <header className="relative z-20 px-4 sm:px-6 py-3.5 border-b border-white/10 bg-[#0B0F17]/75 backdrop-blur-md flex items-center justify-between gap-4">
        {/* Zone 1: Operator Profile */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-11 h-11 rounded-lg overflow-hidden border border-[#FFB300]/70 bg-slate-900 shrink-0">
            <img
              src={selectedOperator.imageUrl}
              alt={selectedOperator.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top"
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              {editingName ? (
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSaveCallsign()}
                    maxLength={16}
                    autoFocus
                    className="h-7 w-32 px-2 text-xs font-mono font-bold bg-slate-900 border border-[#FFB300] rounded text-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleSaveCallsign}
                    className="h-7 px-2 bg-[#FFB300] text-[#0B0F17] rounded text-xs font-bold"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <>
                  <span className="font-tactical text-lg font-bold tracking-wide text-white whitespace-nowrap">
                    {profile.callsign}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setNameInput(profile.callsign);
                      setEditingName(true);
                    }}
                    aria-label="Edit callsign"
                    className="text-slate-400 hover:text-[#FFB300] transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
            </div>
            <div className="flex items-center gap-2 text-[11px] text-slate-300 tabular-nums">
              <span className="font-semibold" style={{ color: rank.color }}>
                {rank.label}
              </span>
              <span aria-hidden="true">·</span>
              <span>LV.{profile.level}</span>
              <span aria-hidden="true" className="hidden sm:inline">
                ·
              </span>
              <span className="hidden sm:inline text-slate-400">
                {profile.wins} Wins · {profile.kills} Kills
              </span>
            </div>
          </div>
        </div>

        {/* Zone 2: Game Title */}
        <div className="hidden md:flex flex-col items-center text-center">
          <h1 className="font-tactical text-2xl lg:text-3xl font-extrabold italic tracking-wider text-white uppercase leading-none">
            FIREZONE <span className="text-[#FFB300]">BATTLEOPS</span>
          </h1>
          <span className="text-[11px] font-medium tracking-widest text-slate-400 uppercase mt-0.5">
            Battle Royale · Clash Squad · Lone Wolf
          </span>
        </div>

        {/* Zone 3: Currencies & Utility */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div className="hidden sm:flex items-center gap-3 px-3 py-1.5 rounded-lg bg-slate-900/90 border border-white/10 text-xs font-mono font-bold tabular-nums">
            <span className="inline-flex items-center gap-1.5 text-[#FFB300]">
              <Coins className="w-3.5 h-3.5" />
              {profile.coins.toLocaleString()}
            </span>
            <span className="text-white/15">|</span>
            <span className="inline-flex items-center gap-1.5 text-sky-400">
              <Gem className="w-3.5 h-3.5" />
              {profile.diamonds.toLocaleString()}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setActivePanel('controls')}
            className="h-10 px-3 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-white/10 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <HelpCircle className="w-4 h-4 text-[#FFB300]" />
            <span className="hidden sm:inline">Controls</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="w-10 h-10 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-white/10 flex items-center justify-center text-slate-200 transition-colors shrink-0"
          >
            {muted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          </button>
        </div>
      </header>

      {/* Main Free Fire Style Center Lobby Stage */}
      <main className="relative z-10 flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Left Navigation Dock (Free Fire style menu rails) */}
        <aside className="lg:col-span-3 flex lg:flex-col gap-2.5 overflow-x-auto lg:overflow-visible pb-2 lg:pb-0">
          <button
            type="button"
            onClick={() => setActivePanel('operators')}
            className="px-4 py-3 rounded-lg bg-slate-950/85 hover:bg-slate-900 border border-white/10 hover:border-[#FFB300]/60 text-left flex items-center gap-3 transition-all whitespace-nowrap shrink-0"
          >
            <Users className="w-5 h-5 text-[#FFB300] shrink-0" />
            <div>
              <p className="font-tactical text-base font-bold uppercase tracking-wide text-white leading-none">
                Operators
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">{selectedOperator.name}</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActivePanel('armory')}
            className="px-4 py-3 rounded-lg bg-slate-950/85 hover:bg-slate-900 border border-white/10 hover:border-[#FFB300]/60 text-left flex items-center gap-3 transition-all whitespace-nowrap shrink-0"
          >
            <Crosshair className="w-5 h-5 text-sky-400 shrink-0" />
            <div>
              <p className="font-tactical text-base font-bold uppercase tracking-wide text-white leading-none">
                Weapon Armory
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">{lobbyWeapon.name}</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActivePanel('career')}
            className="px-4 py-3 rounded-lg bg-slate-950/85 hover:bg-slate-900 border border-white/10 hover:border-[#FFB300]/60 text-left flex items-center gap-3 transition-all whitespace-nowrap shrink-0"
          >
            <Trophy className="w-5 h-5 text-emerald-400 shrink-0" />
            <div>
              <p className="font-tactical text-base font-bold uppercase tracking-wide text-white leading-none">
                Career Vault
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {profile.matches} Matches · {profile.wins} Wins
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={handleClaimSupply}
            className={`px-4 py-3 rounded-lg border text-left flex items-center gap-3 transition-all whitespace-nowrap shrink-0 ${
              supplyClaimedToday
                ? 'bg-slate-950/60 border-white/10 text-slate-400'
                : 'bg-amber-500/15 hover:bg-amber-500/25 border-[#FFB300]/60 text-white'
            }`}
          >
            <Gift className="w-5 h-5 text-[#FFB300] shrink-0" />
            <div>
              <p className="font-tactical text-base font-bold uppercase tracking-wide leading-none">
                Daily Supply
              </p>
              <p className="text-[11px] text-slate-300 mt-0.5">
                {supplyClaimedToday ? 'Claimed Today' : 'Claim +1,500 Gold'}
              </p>
            </div>
          </button>
        </aside>

        {/* Center Character Stage */}
        <section className="lg:col-span-5 flex flex-col items-center justify-center relative">
          <div className="relative w-full max-w-[330px] sm:max-w-[360px] aspect-[3/4] rounded-2xl overflow-hidden border border-white/15 bg-slate-950/80 shadow-2xl">
            <img
              src={selectedOperator.imageUrl}
              alt={selectedOperator.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top"
            />
            <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#0B0F17] via-[#0B0F17]/80 to-transparent" />

            <div className="absolute top-3 left-3 right-3 flex items-center justify-between text-[11px] font-mono">
              <span className="text-slate-200 bg-black/60 px-2.5 py-1 rounded border border-white/10">
                {selectedOperator.codename}
              </span>
              <span className="text-[#FFB300] bg-black/60 px-2.5 py-1 rounded border border-[#FFB300]/30">
                {lobbyWeapon.name}
              </span>
            </div>

            <div className="absolute bottom-4 left-4 right-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <h2 className="font-tactical text-3xl font-extrabold uppercase tracking-wide text-white leading-none">
                  {selectedOperator.name}
                </h2>
                <span className="text-xs font-mono font-bold text-emerald-400">READY</span>
              </div>
              <p className="text-xs text-slate-300 leading-snug">
                <strong className="text-[#FFB300]">{selectedOperator.passiveTitle}:</strong>{' '}
                {selectedOperator.passiveDesc}
              </p>
            </div>
          </div>
        </section>

        {/* Right Mode Selector & LAUNCH Dock (Free Fire bottom-right hub) */}
        <section className="lg:col-span-4 flex flex-col justify-between gap-4 bg-slate-950/85 backdrop-blur-md border border-white/12 rounded-2xl p-5 shadow-2xl">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Select Combat Mode
              </span>
              <span className="text-xs font-mono text-[#FFB300]">SEASON 01 · RANKED</span>
            </div>

            <div className="space-y-2.5">
              {GAME_MODES.map((mode, idx) => {
                const isSelected = mode.id === selectedMode;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => onSelectMode(mode.id)}
                    className={`w-full p-3.5 rounded-xl border text-left transition-all ${
                      isSelected
                        ? 'bg-slate-900 border-[#FFB300] shadow-lg'
                        : 'bg-slate-900/50 border-white/10 hover:border-white/30'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        {mode.id === 'battle-royale' && (
                          <Flame className="w-5 h-5 text-[#FFB300] shrink-0" />
                        )}
                        {mode.id === 'clash-squad' && (
                          <Shield className="w-5 h-5 text-sky-400 shrink-0" />
                        )}
                        {mode.id === 'lone-wolf' && (
                          <Swords className="w-5 h-5 text-rose-400 shrink-0" />
                        )}
                        <div>
                          <p className="font-tactical text-lg font-extrabold uppercase tracking-wide text-white leading-none">
                            {idx + 1}. {mode.title}
                          </p>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            {mode.mapName} · {mode.playerFormat}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`text-[11px] font-mono font-bold uppercase ${
                          isSelected ? 'text-[#FFB300]' : 'text-slate-500'
                        }`}
                      >
                        {isSelected ? 'SELECTED' : 'SELECT'}
                      </span>
                    </div>
                    {isSelected && (
                      <p className="mt-2.5 pt-2.5 border-t border-white/10 text-xs text-slate-300 leading-relaxed">
                        {mode.description}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2 space-y-2.5">
            <div className="flex items-center justify-between text-xs text-slate-400 px-1">
              <span>{activeModeMeta.winCondition}</span>
              <span className="font-mono text-emerald-400">SERVER: MUMBAI 18ms</span>
            </div>
            <button
              type="button"
              onClick={handleStartMatch}
              disabled={matchmaking}
              className="w-full h-14 rounded-xl bg-gradient-to-r from-[#FFB300] to-[#FF8F00] hover:brightness-110 text-[#0B0F17] font-tactical text-2xl font-extrabold italic tracking-wider uppercase flex items-center justify-center gap-2.5 shadow-[0_0_28px_rgba(255,179,0,0.35)] transition-all active:scale-[0.99] disabled:opacity-75"
            >
              <Play className="w-6 h-6 fill-[#0B0F17]" />
              <span>{matchmaking ? 'DEPLOYING TO ARENA...' : `START ${activeModeMeta.title}`}</span>
            </button>
          </div>
        </section>
      </main>

      {/* Bottom Controls Hint Strip */}
      <footer className="relative z-10 px-4 sm:px-6 py-2.5 border-t border-white/10 bg-[#0B0F17]/85 text-[11px] text-slate-400 flex flex-wrap items-center justify-between gap-2">
        <span>
          Controls: <strong className="text-slate-200">WASD</strong> Move ·{' '}
          <strong className="text-slate-200">Mouse</strong> Aim &amp; Shoot ·{' '}
          <strong className="text-slate-200">Right-Click / Shift</strong> ADS Scope ·{' '}
          <strong className="text-slate-200">Space / E</strong> Gloo Wall ·{' '}
          <strong className="text-slate-200">Q / F</strong> Medkit ·{' '}
          <strong className="text-slate-200">R</strong> Reload ·{' '}
          <strong className="text-slate-200">1-3</strong> Weapons
        </span>
        <span className="font-mono text-slate-500">FIREZONE: BATTLEOPS · SEASON 01</span>
      </footer>

      {/* Daily Supply Toast */}
      {supplyToast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-lg bg-slate-900 border border-[#FFB300] text-xs font-semibold text-white shadow-2xl flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#FFB300]" />
          <span>{supplyToast}</span>
        </div>
      )}

      {/* Operators Drawer Modal */}
      {activePanel === 'operators' && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setActivePanel('none')}
        >
          <div
            className="w-full max-w-4xl bg-[#0F172A] border border-white/15 rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
              <h3 className="font-tactical text-2xl font-bold uppercase tracking-wide text-white">
                Select Tactical Operator
              </h3>
              <button
                type="button"
                onClick={() => setActivePanel('none')}
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-4 max-h-[75vh] overflow-y-auto">
              {OPERATORS.map((op) => {
                const isEquipped = op.id === profile.selectedOperatorId;
                return (
                  <div
                    key={op.id}
                    className={`rounded-xl overflow-hidden border flex flex-col justify-between bg-slate-950 ${
                      isEquipped ? 'border-[#FFB300]' : 'border-white/10'
                    }`}
                  >
                    <div className="aspect-[3/4] relative overflow-hidden">
                      <img
                        src={op.imageUrl}
                        alt={op.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top"
                      />
                      <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-slate-950 to-transparent" />
                      <div className="absolute bottom-3 left-3 right-3">
                        <p className="text-[11px] font-mono text-[#FFB300]">{op.codename}</p>
                        <h4 className="font-tactical text-2xl font-bold uppercase text-white">
                          {op.name}
                        </h4>
                        <p className="text-xs text-slate-300">{op.role}</p>
                      </div>
                    </div>
                    <div className="p-4 space-y-3">
                      <div className="text-xs text-slate-300">
                        <p className="font-semibold text-white">{op.passiveTitle}</p>
                        <p className="text-slate-400 mt-0.5">{op.passiveDesc}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateProfile((prev) => ({ ...prev, selectedOperatorId: op.id }))
                        }
                        className={`w-full h-10 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors ${
                          isEquipped
                            ? 'bg-emerald-600 text-white'
                            : 'bg-[#FFB300] hover:bg-amber-400 text-[#0B0F17]'
                        }`}
                      >
                        {isEquipped ? 'Equipped' : 'Equip Operator'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Armory / Weapon Loadout Modal */}
      {activePanel === 'armory' && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setActivePanel('none')}
        >
          <div
            className="w-full max-w-5xl max-h-[85vh] bg-[#0F172A] border border-white/15 rounded-2xl flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between shrink-0">
              <div>
                <h3 className="font-tactical text-2xl font-bold uppercase tracking-wide text-white">
                  Weapon Armory &amp; Lobby Loadout
                </h3>
                <p className="text-xs text-slate-400">
                  Equip your signature starting weapon for Battle Royale &amp; lobby display
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActivePanel('none')}
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-4 overflow-y-auto">
              {WEAPON_LIST.map((w) => {
                const isEquipped = w.id === profile.lobbyWeaponId;
                return (
                  <div
                    key={w.id}
                    className={`p-4 rounded-xl border bg-slate-950 flex flex-col justify-between gap-3 ${
                      isEquipped ? 'border-[#FFB300]' : 'border-white/10'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-mono">
                        <span className="text-sky-400">{w.category}</span>
                        <span className="text-slate-400">{w.originTag}</span>
                      </div>
                      <h4 className="mt-1 font-tactical text-xl font-bold uppercase text-white">
                        {w.name}
                      </h4>
                      <p className="mt-1 text-xs text-slate-400 leading-relaxed">{w.description}</p>

                      <div className="mt-3 space-y-1.5 text-[11px] font-mono">
                        {[
                          { label: 'DMG', val: w.statBars.damage },
                          { label: 'RATE', val: w.statBars.fireRate },
                          { label: 'RNG', val: w.statBars.range },
                          { label: 'ACC', val: w.statBars.accuracy },
                        ].map((s) => (
                          <div key={s.label} className="flex items-center gap-2">
                            <span className="w-9 text-slate-400">{s.label}</span>
                            <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-[#FFB300]"
                                style={{ width: `${s.val}%` }}
                              />
                            </div>
                            <span className="w-7 text-right text-slate-300 tabular-nums">
                              {s.val}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onUpdateProfile((prev) => ({ ...prev, lobbyWeaponId: w.id }))
                      }
                      className={`w-full h-9 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors ${
                        isEquipped
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-800 hover:bg-[#FFB300] hover:text-[#0B0F17] text-white'
                      }`}
                    >
                      {isEquipped ? 'Equipped' : 'Equip Loadout'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Career Vault Modal */}
      {activePanel === 'career' && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setActivePanel('none')}
        >
          <div
            className="w-full max-w-3xl max-h-[85vh] bg-[#0F172A] border border-white/15 rounded-2xl flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <Award className="w-5 h-5 text-[#FFB300]" />
                <h3 className="font-tactical text-2xl font-bold uppercase tracking-wide text-white">
                  Career Combat Record
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivePanel('none')}
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-6 overflow-y-auto">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: 'Total Matches', val: profile.matches },
                  { label: 'Booyah / Wins', val: profile.wins },
                  { label: 'Eliminations', val: profile.kills },
                  {
                    label: 'K/D Ratio',
                    val: (
                      profile.kills / Math.max(1, profile.matches - profile.wins)
                    ).toFixed(2),
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="p-4 rounded-xl bg-slate-950 border border-white/10"
                  >
                    <p className="text-[11px] uppercase tracking-wider text-slate-400">
                      {stat.label}
                    </p>
                    <p className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
                      {stat.val}
                    </p>
                  </div>
                ))}
              </div>

              <div className="space-y-2.5">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Recent Deployments
                </h4>
                {profile.history.length === 0 ? (
                  <p className="text-sm text-slate-400 py-6 text-center border border-white/10 rounded-xl bg-slate-950">
                    Deploy into Battle Royale, Clash Squad, or Lone Wolf to record match history.
                  </p>
                ) : (
                  <div className="divide-y divide-white/10 border border-white/10 rounded-xl bg-slate-950">
                    {profile.history.slice(0, 10).map((m) => (
                      <div
                        key={m.id}
                        className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <span
                            className={`font-bold uppercase ${
                              m.victory ? 'text-[#FFB300]' : 'text-rose-400'
                            }`}
                          >
                            {m.victory ? 'BOOYAH / VICTORY' : `RANK #${m.placement}`}
                          </span>
                          <span className="mx-2 text-slate-600">·</span>
                          <span className="text-slate-200 uppercase font-semibold">{m.mode}</span>
                        </div>
                        <div className="font-mono text-slate-300 tabular-nums flex items-center gap-3">
                          <span>{m.kills} Kills</span>
                          <span>{m.damageDealt} DMG</span>
                          <span className={m.rpDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                            {m.rpDelta >= 0 ? `+${m.rpDelta}` : m.rpDelta} RP
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Controls Quick Guide Modal */}
      {activePanel === 'controls' && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setActivePanel('none')}
        >
          <div
            className="w-full max-w-lg bg-[#0F172A] border border-white/15 rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
              <h3 className="font-tactical text-2xl font-bold uppercase tracking-wide text-white">
                Combat Controls &amp; Tips
              </h3>
              <button
                type="button"
                onClick={() => setActivePanel('none')}
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-3 text-sm text-slate-300">
              {[
                ['W / A / S / D or Arrows', 'Tactical movement & strafing'],
                ['Mouse Cursor + Left Click', '360° Aim & Fire weapon'],
                ['Right Click or Shift', 'Precision ADS Aim (tightens spread + laser sight)'],
                ['Space or E', 'Deploy Cryo Gloo Wall cover in front of you'],
                ['Q or F', 'Use Medkit (+65 HP) or interact'],
                ['1 / 2 / 3 or Mouse Wheel', 'Switch Primary, Secondary & Sidearm'],
                ['R', 'Reload active magazine'],
              ].map(([key, desc]) => (
                <div
                  key={key}
                  className="flex items-center justify-between gap-4 py-2 border-b border-white/10 last:border-b-0"
                >
                  <span className="font-mono text-xs font-bold text-[#FFB300]">{key}</span>
                  <span className="text-xs text-slate-300 text-right">{desc}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
