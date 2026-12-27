import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Dices,
  Download,
  FastForward,
  HelpCircle,
  Maximize2,
  Minimize2,
  RotateCcw,
  Settings,
  Smartphone,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BackgammonController } from './game/BackgammonController';
import { downloadPortableHtml, IS_PORTABLE } from './game/downloadPortable';
import { soundFX } from './game/sound';
import {
  AiSpeed,
  AUTO_FINISH_MAX_SPEED,
  Difficulty,
  GameSettings,
  HudSnapshot,
  WHITE,
} from './game/types';
import { usePWAInstall } from './hooks/usePWAInstall';

const STORAGE_KEY = 'wooden_backgammon_settings_v1';

const DEFAULT_SETTINGS: GameSettings = {
  level: 'medium',
  aiSpeed: 'normal',
  autoFinishSpeed: 1,
  useCube: true,
  trialConfirm: true,
  autoConfirm: true,
  autoRoll: false,
  showPips: true,
  soundEnabled: true,
  volume: 0.85,
};

function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      level:
        parsed.level === 'easy' || parsed.level === 'medium' || parsed.level === 'hard'
          ? parsed.level
          : 'medium',
      aiSpeed:
        parsed.aiSpeed === 'slow' || parsed.aiSpeed === 'normal' || parsed.aiSpeed === 'fast'
          ? parsed.aiSpeed
          : 'normal',
      autoFinishSpeed:
        typeof parsed.autoFinishSpeed === 'number' &&
        parsed.autoFinishSpeed >= 1 &&
        parsed.autoFinishSpeed <= AUTO_FINISH_MAX_SPEED
          ? parsed.autoFinishSpeed
          : 1,
      volume:
        typeof parsed.volume === 'number' && parsed.volume >= 0 && parsed.volume <= 1
          ? parsed.volume
          : 0.85,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

const UTILITY_BTN =
  'min-h-[40px] sm:min-h-[42px] short:min-h-[36px] portrait:min-h-[46px] px-1 max-sm:short:px-0 py-1 rounded-lg border border-[#9b7333]/75 bg-gradient-to-b from-[#4b2816] to-[#31180b] text-[#f6ecda] text-[10.5px] sm:text-xs font-semibold flex flex-col items-center justify-center gap-0.5 transition-transform active:scale-95 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#ffd56b] whitespace-nowrap cursor-pointer';

export default function App() {
  const boardAreaRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<BackgammonController | null>(null);

  const [settings, setSettings] = useState<GameSettings>(loadSettings);
  const [hud, setHud] = useState<HudSnapshot>({
    turn: WHITE,
    phase: 'opening',
    whitePips: 167,
    blackPips: 167,
    cubeValue: 1,
    cubeOwner: 0,
    canUndo: false,
    canDouble: false,
    confirmRemainingMs: 0,
    winSummary: null,
    doubleOffer: null,
    canAutoFinish: false,
    finishOffer: null,
  });

  const [confirmRemMs, setConfirmRemMs] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [winModalDismissed, setWinModalDismissed] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const showToast = useCallback((msg: string, ms = 1600) => {
    setToast(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, ms);
  }, []);

  // Persist settings and push updates to controller
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
    controllerRef.current?.updateSettings(settings);
  }, [settings]);

  // Mount Backgammon canvas controller once
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = boardAreaRef.current;
    if (!canvas || !container) return;

    const ctrl = new BackgammonController(canvas, container, settings, {
      onHudChange: (nextHud) => {
        setHud(nextHud);
        if (nextHud.phase !== 'gameOver') {
          setWinModalDismissed(false);
        }
      },
      onToast: showToast,
      onConfirmTick: (remMs) => {
        setConfirmRemMs(remMs);
      },
    });
    controllerRef.current = ctrl;

    // Observing the container also covers rail/bar changes and late fullscreen resizes.
    const resizeObserver = new ResizeObserver(() => ctrl.computeLayout());
    resizeObserver.observe(container);
    const handleFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', handleFsChange);

    // Canvas text does not repaint by itself when a web font arrives.
    void Promise.all([
      document.fonts.load('700 16px "Plus Jakarta Sans"'),
      document.fonts.load('700 16px "Fraunces"'),
    ])
      .then(() => ctrl.computeLayout())
      .catch(() => {});

    return () => {
      resizeObserver.disconnect();
      document.removeEventListener('fullscreenchange', handleFsChange);
      ctrl.destroy();
      controllerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showToast]);

  // Keyboard shortcuts for desktop play
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (settingsOpen || helpOpen || hud.doubleOffer || hud.finishOffer) return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (hud.phase === 'waitRoll' && hud.turn === WHITE) {
          controllerRef.current?.beginPlayerRoll();
        } else if (hud.phase === 'confirmTurn') {
          controllerRef.current?.confirmPlayerTurn();
        } else if (hud.phase === 'gameOver') {
          controllerRef.current?.startNewGame();
        }
      } else if ((e.key === 'z' || e.key === 'Z') && hud.canUndo) {
        controllerRef.current?.undoLastStep();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [settingsOpen, helpOpen, hud.phase, hud.turn, hud.canUndo, hud.doubleOffer, hud.finishOffer]);

  const toggleFullscreen = async () => {
    soundFX.unlock();
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      } else {
        await document.exitFullscreen();
      }
    } catch {
      showToast('Fullscreen not supported in this frame', 1400);
    }
  };

  const openSettings = () => {
    controllerRef.current?.pauseConfirmTimer();
    setSettingsOpen(true);
  };

  const closeSettings = () => {
    setSettingsOpen(false);
    controllerRef.current?.resumeConfirmTimer();
  };

  const openHelp = () => {
    controllerRef.current?.pauseConfirmTimer();
    setHelpOpen(true);
  };

  const closeHelp = () => {
    setHelpOpen(false);
    controllerRef.current?.resumeConfirmTimer();
  };

  const handleMainAction = () => {
    soundFX.unlock();
    if (hud.phase === 'gameOver') {
      setWinModalDismissed(false);
      controllerRef.current?.startNewGame();
    } else if (hud.phase === 'confirmTurn') {
      controllerRef.current?.confirmPlayerTurn();
    } else if (hud.phase === 'waitRoll' && hud.turn === WHITE) {
      controllerRef.current?.beginPlayerRoll();
    }
  };

  const handleNewGame = () => {
    setSettingsOpen(false);
    setWinModalDismissed(false);
    controllerRef.current?.startNewGame();
  };

  const handleDownloadHtml = async () => {
    try {
      await downloadPortableHtml();
      showToast('Downloaded backgammon.html', 2000);
    } catch {
      showToast(
        import.meta.env.DEV
          ? 'Download needs a production build: run npm run build'
          : 'Download failed. Check your connection and try again.',
        2600
      );
    }
  };

  const confirmProgressPct =
    hud.phase === 'confirmTurn' && settings.autoConfirm && confirmRemMs > 0
      ? Math.min(100, (1 - confirmRemMs / 4000) * 100)
      : 0;
  const confirmSecs = Math.ceil(confirmRemMs / 1000);

  const canRoll = hud.phase === 'waitRoll' && hud.turn === WHITE;
  const isConfirmMode = hud.phase === 'confirmTurn';
  const isReplayMode = hud.phase === 'gameOver';
  const isAutoFinishing = hud.phase === 'autoComplete';
  const mainDisabled = !canRoll && !isConfirmMode && !isReplayMode;

  const turnText =
    hud.phase === 'opening'
      ? 'Opening'
      : hud.phase === 'gameOver'
        ? 'Finished'
        : hud.phase === 'autoComplete'
          ? 'Finishing'
          : hud.turn === WHITE
            ? 'Your Turn'
            : 'Computer';

  const levelTitle =
    settings.level.charAt(0).toUpperCase() + settings.level.slice(1);

  return (
    <div
      className="flex flex-row portrait:flex-col w-full h-[100dvh] overflow-hidden"
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingRight: 'env(safe-area-inset-right)',
        paddingBottom: 'env(safe-area-inset-bottom)',
        paddingLeft: 'env(safe-area-inset-left)',
      }}
    >
      {/* Main Horizontal Wooden Board Area */}
      <main
        ref={boardAreaRef}
        className="relative flex-1 min-w-0 min-h-0 flex items-center justify-center overflow-hidden p-1.5 sm:p-2.5"
      >
        <canvas
          ref={canvasRef}
          className="block touch-none cursor-pointer"
          aria-label="Classic Wooden Backgammon Board"
        />

        {/* Subtle Wooden Toast */}
        <div
          role="status"
          aria-live="polite"
          className={`pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-15 rounded-lg border border-[#d4a656]/70 bg-[#1c0e06]/95 px-4 py-1.5 text-xs sm:text-sm font-semibold text-[#f6ecda] shadow-xl whitespace-nowrap transition-all duration-200 ${
            toast ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'
          }`}
        >
          {toast ?? ''}
        </div>
      </main>

      {/* Mahogany & Brass Controls: right rail in landscape, bottom bar in portrait */}
      <aside className="w-[74px] sm:w-[92px] md:w-[102px] portrait:w-full shrink-0 min-h-0 bg-gradient-to-b from-[#331a0e] to-[#1e0f07] border-l portrait:border-l-0 portrait:border-t border-[#5c341d] shadow-[-6px_0_20px_rgba(0,0,0,0.55)] flex flex-col items-center justify-between py-2.5 short:py-2 px-1.5 sm:px-2 portrait:px-2.5 gap-2 z-10">
        {/* Turn Readout + Primary Gameplay Actions: always visible */}
        <div className="flex flex-col portrait:grid portrait:grid-cols-3 items-center gap-1.5 w-full max-w-xl shrink-0">
          {/* Clean unboxed turn & pip readout */}
          <div className="w-full pb-2 mb-0.5 short:pb-1.5 short:mb-0 portrait:p-0 portrait:m-0 border-b portrait:border-b-0 border-[#d4a656]/20 text-center">
            <div className="flex items-center justify-center gap-1.5">
              <span
                aria-hidden="true"
                className={`inline-block w-3 h-3 rounded-full border shrink-0 ${
                  hud.turn === WHITE
                    ? 'bg-[#f6ecda] border-[#b59c72]'
                    : 'bg-[#261812] border-[#8c664e]'
                }`}
              />
              <span className="text-[11px] sm:text-xs font-semibold text-[#f6ecda] truncate">
                {turnText}
              </span>
            </div>
            {settings.showPips && (
              <div className="mt-1 text-[10px] sm:text-[11px] text-[#cbb595] tabular-nums leading-tight">
                {hud.whitePips} · {hud.blackPips}
              </div>
            )}
            {settings.useCube && hud.cubeValue > 1 && (
              <div className="mt-0.5 text-[10px] sm:text-[11px] font-bold text-[#e7bd6d] tabular-nums">
                Stake {hud.cubeValue}×
              </div>
            )}
          </div>

          {isAutoFinishing ? (
            <label className="w-full portrait:col-span-2 min-h-[60px] px-1.5 py-1.5 rounded-lg border border-[#9b7333] bg-gradient-to-b from-[#4b2816] to-[#31180b] text-[11px] sm:text-xs font-semibold text-[#f6ecda] flex flex-col items-center justify-center gap-1.5">
              <span className="flex items-center gap-1 tabular-nums whitespace-nowrap">
                <FastForward className="hidden md:block portrait:block w-3.5 h-3.5 shrink-0 text-[#e2b96c]" />
                Speed {settings.autoFinishSpeed}×
              </span>
              <AutoFinishSpeedSlider
                value={settings.autoFinishSpeed}
                onChange={(autoFinishSpeed) => setSettings((s) => ({ ...s, autoFinishSpeed }))}
                className="w-full"
              />
            </label>
          ) : (
            <>
              {/* Primary Action: Roll / Confirm (4s) / Replay */}
              <button
                type="button"
                onClick={handleMainAction}
                disabled={mainDisabled}
                className={`relative overflow-hidden w-full min-h-[44px] sm:min-h-[48px] short:min-h-[42px] portrait:min-h-[52px] px-1.5 py-1.5 rounded-lg border text-[11px] sm:text-xs font-bold flex flex-col short:flex-row items-center justify-center gap-0.5 short:gap-1.5 transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-[#ffd56b] whitespace-nowrap cursor-pointer disabled:opacity-35 disabled:cursor-default ${
                  isReplayMode
                    ? 'bg-gradient-to-b from-[#e0b35e] to-[#a57120] text-[#1c0c04] border-[#ffe3a3] btn-attention'
                    : isConfirmMode
                      ? 'bg-gradient-to-b from-[#4da85c] to-[#2b7438] text-white border-[#9be8a6] btn-attention'
                      : canRoll
                        ? 'bg-gradient-to-b from-[#d8a956] to-[#9c6e26] text-[#1f0e06] border-[#f3d28c] btn-attention'
                        : 'bg-gradient-to-b from-[#4b2816] to-[#31180b] text-[#f6ecda] border-[#9b7333]'
                }`}
              >
                {isReplayMode ? (
                  <>
                    <RotateCcw className="w-4 h-4 shrink-0" />
                    <span>Replay</span>
                  </>
                ) : isConfirmMode ? (
                  <>
                    <Check className="w-4 h-4 shrink-0" />
                    <span className="tabular-nums">
                      {settings.autoConfirm && confirmSecs > 0 ? `OK (${confirmSecs}s)` : 'Confirm'}
                    </span>
                  </>
                ) : (
                  <>
                    <Dices className="w-4 h-4 shrink-0" />
                    <span>Roll</span>
                  </>
                )}
                {isConfirmMode && settings.autoConfirm && (
                  <div
                    className="absolute left-0 bottom-0 h-[3px] bg-white/90 pointer-events-none"
                    style={{ width: `${confirmProgressPct}%` }}
                  />
                )}
              </button>

              {/* Undo Trial Move */}
              <button
                type="button"
                onClick={() => controllerRef.current?.undoLastStep()}
                disabled={!hud.canUndo}
                className="w-full min-h-[40px] sm:min-h-[44px] short:min-h-[38px] portrait:min-h-[52px] px-1.5 py-1.5 rounded-lg border border-[#9b7333]/80 bg-gradient-to-b from-[#4b2816] to-[#31180b] text-[#f6ecda] text-[11px] sm:text-xs font-semibold flex flex-col short:flex-row items-center justify-center gap-0.5 short:gap-1.5 shadow-sm transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-[#ffd56b] whitespace-nowrap cursor-pointer disabled:opacity-35 disabled:cursor-default"
              >
                <Undo2 className="w-4 h-4 shrink-0" />
                <span>Undo</span>
              </button>
            </>
          )}
        </div>

        {/* Utility Controls: compact grid on short screens, scrolls if it still cannot fit */}
        <div
          className={`grid grid-cols-2 ${
            IS_PORTABLE ? 'portrait:grid-cols-4' : 'portrait:grid-cols-5'
          } gap-1.5 w-full max-w-xl min-h-0 overflow-y-auto overscroll-contain touch-pan-y [scrollbar-width:none]`}
        >
          {hud.canAutoFinish && (
            <button
              type="button"
              onClick={() => controllerRef.current?.startAutoFinish()}
              title="Play the rest for both sides"
              className={`${UTILITY_BTN} col-span-2 portrait:col-span-full short:flex-row short:gap-1.5`}
            >
              <FastForward className="w-4 h-4 shrink-0 text-[#e2b96c] short:hidden" />
              <span>Auto-finish</span>
            </button>
          )}

          <button
            type="button"
            onClick={openSettings}
            aria-label={`Setup, difficulty ${levelTitle}`}
            title="Setup"
            className={`${UTILITY_BTN} col-span-2 portrait:col-span-1 short:flex-row short:gap-1.5`}
          >
            <Settings className="w-4 h-4 shrink-0 text-[#e2b96c] max-sm:short:hidden" />
            <span>{levelTitle}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundFX.unlock();
              setSettings((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
            }}
            aria-label="Sound"
            aria-pressed={settings.soundEnabled}
            title="Sound"
            className={`${UTILITY_BTN} col-span-2 portrait:col-span-1 ${
              IS_PORTABLE ? 'short:flex-row short:gap-1.5' : 'short:col-span-1'
            }`}
          >
            {settings.soundEnabled && settings.volume > 0 ? (
              <Volume2 className="w-4 h-4 shrink-0 text-[#e2b96c]" />
            ) : (
              <VolumeX className="w-4 h-4 shrink-0 text-[#a58c6c]" />
            )}
            <span className={IS_PORTABLE ? 'max-sm:short:hidden' : 'short:hidden'}>Sound</span>
          </button>

          {!IS_PORTABLE && (
            <button
              type="button"
              onClick={() => void handleDownloadHtml()}
              aria-label="Download backgammon.html"
              title="Download single-file offline backgammon.html"
              className={`${UTILITY_BTN} col-span-2 portrait:col-span-1 short:col-span-1`}
            >
              <Download className="w-4 h-4 shrink-0 text-[#e2b96c]" />
              <span className="short:hidden">HTML</span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label="Toggle Fullscreen"
            title="Fullscreen"
            className={UTILITY_BTN}
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4 shrink-0 text-[#e2b96c]" />
            ) : (
              <Maximize2 className="w-4 h-4 shrink-0 text-[#e2b96c]" />
            )}
            <span className="hidden portrait:inline">Full</span>
          </button>

          <button
            type="button"
            onClick={openHelp}
            aria-label="Rules and Help"
            title="Rules"
            className={UTILITY_BTN}
          >
            <HelpCircle className="w-4 h-4 shrink-0 text-[#e2b96c]" />
            <span className="hidden portrait:inline">Rules</span>
          </button>
        </div>
      </aside>

      {/* Settings & Setup Modal */}
      {settingsOpen && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeSettings();
          }}
        >
          <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-2xl border border-[#b5873e] bg-gradient-to-b from-[#3b1e10] to-[#231007] p-5 shadow-2xl">
            <h2 className="font-display text-xl font-bold text-[#e5ba6a] text-center mb-3">
              Game Setup
            </h2>

            <SettingChoiceRow
              label="Computer Difficulty"
              options={['easy', 'medium', 'hard'] as Difficulty[]}
              value={settings.level}
              onChange={(level) => setSettings((s) => ({ ...s, level }))}
            />
            <SettingChoiceRow
              label="Computer Speed"
              options={['slow', 'normal', 'fast'] as AiSpeed[]}
              value={settings.aiSpeed}
              onChange={(aiSpeed) => setSettings((s) => ({ ...s, aiSpeed }))}
            />

            <div className="divide-y divide-white/10 text-sm">
              <SettingToggleRow
                label="Doubling cube (left panel)"
                checked={settings.useCube}
                onToggle={() => setSettings((s) => ({ ...s, useCube: !s.useCube }))}
              />
              <SettingToggleRow
                label="Trial moves with Confirm"
                checked={settings.trialConfirm}
                onToggle={() => setSettings((s) => ({ ...s, trialConfirm: !s.trialConfirm }))}
              />
              <SettingToggleRow
                label="Auto-confirm after 4 seconds"
                checked={settings.autoConfirm}
                onToggle={() => setSettings((s) => ({ ...s, autoConfirm: !s.autoConfirm }))}
              />
              <SettingToggleRow
                label="Auto-roll my dice"
                checked={settings.autoRoll}
                onToggle={() => setSettings((s) => ({ ...s, autoRoll: !s.autoRoll }))}
              />
              <SettingToggleRow
                label="Show pip counts"
                checked={settings.showPips}
                onToggle={() => setSettings((s) => ({ ...s, showPips: !s.showPips }))}
              />

              <div className="flex items-center justify-between py-2.5 gap-3">
                <span className="text-[#f2e5ce]">Auto-finish speed</span>
                <div className="flex items-center gap-2.5">
                  <AutoFinishSpeedSlider
                    value={settings.autoFinishSpeed}
                    onChange={(autoFinishSpeed) => setSettings((s) => ({ ...s, autoFinishSpeed }))}
                    className="w-28"
                  />
                  <span className="w-9 text-right text-xs font-semibold text-[#cbb595] tabular-nums">
                    {settings.autoFinishSpeed}×
                  </span>
                </div>
              </div>

              {/* Master Volume Slider */}
              <div className="flex items-center justify-between py-2.5 gap-3">
                <span className="text-[#f2e5ce]">Sound volume</span>
                <div className="flex items-center gap-2.5">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(settings.volume * 100)}
                    onChange={(e) => {
                      const vol = Number(e.target.value) / 100;
                      soundFX.unlock();
                      setSettings((s) => ({
                        ...s,
                        volume: vol,
                        soundEnabled: vol > 0 ? true : s.soundEnabled,
                      }));
                    }}
                    onPointerUp={() => {
                      if (settings.soundEnabled && settings.volume > 0) {
                        soundFX.playClack(false);
                      }
                    }}
                    aria-label="Sound volume"
                    className="w-28 accent-[#d4a656] cursor-pointer"
                  />
                  <span className="w-9 text-right text-xs font-semibold text-[#cbb595] tabular-nums">
                    {Math.round(settings.volume * 100)}%
                  </span>
                </div>
              </div>
            </div>

            {/* Portable Offline HTML & PWA Install */}
            <div className="mt-3 pt-3 border-t border-white/10 flex flex-wrap items-center justify-center gap-2">
              {!IS_PORTABLE && (
                <button
                  type="button"
                  onClick={() => void handleDownloadHtml()}
                  className="flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#9b7333] bg-[#2f170b] hover:bg-[#3f2010] text-xs font-semibold text-[#f6ecda] whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#e2b96c]" />
                  <span>Download backgammon.html</span>
                </button>
              )}

              {!isInstalled && isInstallable && (
                <button
                  type="button"
                  onClick={() => void install()}
                  className="flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#f3d28c] bg-gradient-to-b from-[#d8a956] to-[#9c6e26] text-xs font-bold text-[#1f0e06] whitespace-nowrap cursor-pointer"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Install App</span>
                </button>
              )}

              {!IS_PORTABLE && !isInstalled && !isInstallable && isIOS && (
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(true)}
                  className="flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#9b7333] bg-[#2f170b] text-xs font-semibold text-[#f6ecda] whitespace-nowrap cursor-pointer"
                >
                  <Smartphone className="w-3.5 h-3.5 text-[#e2b96c]" />
                  <span>Install on iOS</span>
                </button>
              )}
            </div>

            <div className="mt-4 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleNewGame}
                className="min-h-[42px] px-5 py-2 rounded-lg border border-[#f3d28c] bg-gradient-to-b from-[#d8a956] to-[#9c6e26] text-sm font-bold text-[#1f0e06] whitespace-nowrap cursor-pointer"
              >
                New Game
              </button>
              <button
                type="button"
                onClick={closeSettings}
                className="min-h-[42px] px-5 py-2 rounded-lg border border-[#9b7333] bg-gradient-to-b from-[#4b2816] to-[#31180b] text-sm font-semibold text-[#f6ecda] whitespace-nowrap cursor-pointer"
              >
                Resume
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Computer Double Offer Modal */}
      {hud.doubleOffer && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-2xl border border-[#b5873e] bg-gradient-to-b from-[#3b1e10] to-[#231007] p-6 text-center shadow-2xl">
            <h2 className="font-display text-xl font-bold text-[#e5ba6a] mb-2">
              Double Offered
            </h2>
            <p className="text-sm text-[#e6d7be] mb-5">
              The computer offers to raise the stakes to{' '}
              <strong className="text-[#f6ecda]">{hud.doubleOffer.nextValue}×</strong>.
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => controllerRef.current?.respondToCpuDouble(true)}
                className="min-h-[42px] px-5 py-2 rounded-lg border border-[#f3d28c] bg-gradient-to-b from-[#d8a956] to-[#9c6e26] text-sm font-bold text-[#1f0e06] whitespace-nowrap cursor-pointer"
              >
                Take ({hud.doubleOffer.nextValue}×)
              </button>
              <button
                type="button"
                onClick={() => controllerRef.current?.respondToCpuDouble(false)}
                className="min-h-[42px] px-5 py-2 rounded-lg border border-[#9b7333] bg-gradient-to-b from-[#4b2816] to-[#31180b] text-sm font-semibold text-[#f6ecda] whitespace-nowrap cursor-pointer"
              >
                Drop
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Auto-Finish Offer: light backdrop so the computer's last move stays visible */}
      {hud.finishOffer && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/40 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="finish-offer-title"
            className="w-full max-w-sm rounded-2xl border border-[#b5873e] bg-gradient-to-b from-[#3b1e10] to-[#231007] p-6 text-center shadow-2xl"
          >
            <h2
              id="finish-offer-title"
              className="font-display text-xl font-bold text-[#e5ba6a] mb-2"
            >
              {hud.finishOffer.decidedWinner === 0
                ? 'Only the race is left'
                : hud.finishOffer.decidedWinner === WHITE
                  ? 'You cannot lose anymore'
                  : 'You cannot win anymore'}
            </h2>
            <p className="text-sm text-[#e6d7be] mb-5">
              {hud.finishOffer.decidedWinner === 0
                ? 'The stones have passed each other. Roll and play the rest automatically for both sides?'
                : 'No dice can change the winner. Roll and play the rest automatically for both sides?'}
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => controllerRef.current?.startAutoFinish()}
                className="min-h-[42px] px-5 py-2 rounded-lg border border-[#f3d28c] bg-gradient-to-b from-[#d8a956] to-[#9c6e26] text-sm font-bold text-[#1f0e06] whitespace-nowrap cursor-pointer"
              >
                Auto-finish
              </button>
              <button
                type="button"
                onClick={() => controllerRef.current?.declineAutoFinish()}
                className="min-h-[42px] px-5 py-2 rounded-lg border border-[#9b7333] bg-gradient-to-b from-[#4b2816] to-[#31180b] text-sm font-semibold text-[#f6ecda] whitespace-nowrap cursor-pointer"
              >
                Keep Playing
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rules Modal */}
      {helpOpen && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeHelp();
          }}
        >
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl border border-[#b5873e] bg-gradient-to-b from-[#3b1e10] to-[#231007] p-5 shadow-2xl">
            <h2 className="font-display text-xl font-bold text-[#e5ba6a] text-center mb-3">
              How to Play
            </h2>
            <ul className="list-disc pl-5 space-y-2 text-sm text-[#e6d7be] leading-relaxed">
              <li>
                <strong className="text-[#f6ecda]">Goal:</strong> Move all 15 ivory stones into
                your bottom-right home board (points 1–6), then bear them off into the right tray
                before the computer bears off its dark stones.
              </li>
              <li>
                <strong className="text-[#f6ecda]">Trial Moves &amp; Confirm:</strong> Try moves
                freely and tap <strong>Undo</strong> to revert. When all playable dice are used,
                tap <strong>Confirm</strong> or let the 4-second countdown confirm automatically.
              </li>
              <li>
                <strong className="text-[#f6ecda]">Middle Bar:</strong> Knocked-out stones sit in
                the middle bar (ivory in the lower half, dark in the upper half) and must re-enter
                before other moves.
              </li>
              <li>
                <strong className="text-[#f6ecda]">Doubling Cube:</strong> Before rolling, tap the
                cube in the left wooden compartment to double the stakes whenever it is centered or
                on your bottom-left side.
              </li>
              <li>
                <strong className="text-[#f6ecda]">Auto-finish:</strong> Once the stones can no
                longer hit each other, you can let the game roll and play the rest for both sides. Drag
                the <strong>Speed</strong> slider to go faster.
              </li>
              {!IS_PORTABLE && (
                <li>
                  <strong className="text-[#f6ecda]">Portable Offline File:</strong> Tap the{' '}
                  <Download className="inline w-3.5 h-3.5 text-[#e2b96c]" aria-hidden="true" />{' '}
                  <strong>HTML</strong> button to save the game as one{' '}
                  <code>backgammon.html</code> file for offline play.
                </li>
              )}
            </ul>
            <div className="mt-5 flex justify-center">
              <button
                type="button"
                onClick={closeHelp}
                className="min-h-[42px] px-6 py-2 rounded-lg border border-[#f3d28c] bg-gradient-to-b from-[#d8a956] to-[#9c6e26] text-sm font-bold text-[#1f0e06] whitespace-nowrap cursor-pointer"
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over Modal (dismissible to view board; Replay button stays on rail) */}
      {hud.phase === 'gameOver' && hud.winSummary && !winModalDismissed && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-2xl border border-[#b5873e] bg-gradient-to-b from-[#3b1e10] to-[#231007] p-6 text-center shadow-2xl">
            <h2 className="font-display text-2xl font-bold text-[#e5ba6a] mb-2">
              {hud.winSummary.title}
            </h2>
            <p className="text-sm text-[#e6d7be] mb-5 leading-relaxed tabular-nums">
              {hud.winSummary.subtitle}
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleNewGame}
                className="min-h-[42px] px-5 py-2 rounded-lg border border-[#f3d28c] bg-gradient-to-b from-[#d8a956] to-[#9c6e26] text-sm font-bold text-[#1f0e06] whitespace-nowrap cursor-pointer"
              >
                Play Again
              </button>
              <button
                type="button"
                onClick={() => setWinModalDismissed(true)}
                className="min-h-[42px] px-5 py-2 rounded-lg border border-[#9b7333] bg-gradient-to-b from-[#4b2816] to-[#31180b] text-sm font-semibold text-[#f6ecda] whitespace-nowrap cursor-pointer"
              >
                View Board
              </button>
            </div>
          </div>
        </div>
      )}

      {/* iOS Safari Install Guide */}
      {showIOSGuide && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowIOSGuide(false);
          }}
        >
          <div className="w-full max-w-sm rounded-2xl border border-[#b5873e] bg-gradient-to-b from-[#3b1e10] to-[#231007] p-5 text-center shadow-2xl">
            <h3 className="font-display text-lg font-bold text-[#e5ba6a] mb-2">
              Install on iPhone / iPad
            </h3>
            <p className="text-sm text-[#e6d7be] leading-relaxed mb-4">
              1. Tap the <strong>Share</strong> icon in Safari.
              <br />
              2. Scroll down and tap <strong>Add to Home Screen</strong>.
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="min-h-[40px] px-5 py-2 rounded-lg border border-[#9b7333] bg-gradient-to-b from-[#4b2816] to-[#31180b] text-sm font-semibold text-[#f6ecda] cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

interface AutoFinishSpeedSliderProps {
  value: number;
  onChange: (next: number) => void;
  className: string;
}

function AutoFinishSpeedSlider({ value, onChange, className }: AutoFinishSpeedSliderProps) {
  return (
    <input
      type="range"
      min={1}
      max={AUTO_FINISH_MAX_SPEED}
      step={1}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      aria-label="Auto-finish speed"
      aria-valuetext={`${value}×`}
      className={`${className} min-w-0 h-6 accent-[#d4a656] cursor-pointer`}
    />
  );
}

interface SettingChoiceRowProps<T extends string> {
  label: string;
  options: T[];
  value: T;
  onChange: (next: T) => void;
}

function SettingChoiceRow<T extends string>({
  label,
  options,
  value,
  onChange,
}: SettingChoiceRowProps<T>) {
  return (
    <div className="mb-3" role="group" aria-label={label}>
      <div className="text-xs font-medium text-[#cbb595] text-center mb-2">{label}</div>
      <div className="grid grid-cols-3 gap-2">
        {options.map((opt) => (
          <button
            key={opt}
            type="button"
            aria-pressed={value === opt}
            onClick={() => onChange(opt)}
            className={`min-h-[40px] rounded-lg border text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              value === opt
                ? 'bg-gradient-to-b from-[#d8a956] to-[#9c6e26] text-[#1f0e06] border-[#f3d28c]'
                : 'bg-black/30 text-[#cbb595] border-[#5c341d] hover:text-[#f6ecda]'
            }`}
          >
            {opt.charAt(0).toUpperCase() + opt.slice(1)}
          </button>
        ))}
      </div>
    </div>
  );
}

interface SettingToggleRowProps {
  label: string;
  checked: boolean;
  onToggle: () => void;
}

function SettingToggleRow({ label, checked, onToggle }: SettingToggleRowProps) {
  return (
    <div className="flex items-center justify-between py-2.5 gap-3">
      <span className="text-[#f2e5ce]">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onToggle}
        className={`relative w-11 h-6 rounded-full border transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#ffd56b] ${
          checked
            ? 'bg-[#c69644] border-[#f3d28c]'
            : 'bg-[#4e3222] border-[#7d5438]'
        }`}
      >
        <span
          className={`block w-4 h-4 rounded-full bg-[#f6ecda] transition-transform ${
            checked ? 'translate-x-5.5' : 'translate-x-0.5'
          }`}
        />
      </button>
    </div>
  );
}
