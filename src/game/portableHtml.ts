// Complete standalone single-file HTML version of Classic Wooden Backgammon
// Zero external dependencies, offline-ready for Android & desktop browsers.

const STANDALONE_BACKGAMMON_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
  <meta name="mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-title" content="Backgammon" />
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
  <meta name="theme-color" content="#231209" />
  <title>Classic Wooden Backgammon</title>
  <link id="favIcon" rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='12' fill='%234a2411'/%3E%3Crect x='6' y='6' width='52' height='52' rx='8' fill='%23c89d66'/%3E%3Cpolygon points='12,8 22,8 17,30' fill='%234b2512'/%3E%3Cpolygon points='24,8 34,8 29,30' fill='%239c4421'/%3E%3Cpolygon points='36,56 46,56 41,34' fill='%234b2512'/%3E%3Ccircle cx='22' cy='46' r='7' fill='%23f5ebd6' stroke='%239d8358' stroke-width='1.5'/%3E%3Ccircle cx='42' cy='18' r='7' fill='%23231610' stroke='%23634738' stroke-width='1.5'/%3E%3C/svg%3E" />
  <link id="appleIcon" rel="apple-touch-icon" href="" />
  <link id="webManifest" rel="manifest" href="data:application/manifest+json,%7B%22name%22%3A%22Classic%20Wooden%20Backgammon%22%2C%22short_name%22%3A%22Backgammon%22%2C%22display%22%3A%22fullscreen%22%2C%22orientation%22%3A%22landscape%22%2C%22background_color%22%3A%22%23231209%22%2C%22theme_color%22%3A%22%23231209%22%7D" />
  <style>
    :root {
      --bg-dark: #1b0e07;
      --rail-bg: #2a150b;
      --rail-border: #59331c;
      --brass: #d4a656;
      --brass-dim: #9b7333;
      --ivory: #f6ecda;
      --text-muted: #cbb595;
    }
    * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; user-select: none; -webkit-user-select: none; }
    html, body { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; background: radial-gradient(circle at center, #2f190d 0%, #140a05 100%); color: var(--ivory); font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Georgia, sans-serif; touch-action: none; }
    #app { display: flex; flex-direction: row; width: 100vw; height: 100dvh; padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left); }
    #boardArea { position: relative; flex: 1; display: flex; align-items: center; justify-content: center; overflow: hidden; padding: 6px; }
    #boardCanvas { display: block; touch-action: none; cursor: pointer; }
    #sideRail { width: clamp(68px, 9.5vw, 98px); background: linear-gradient(180deg, #331a0e 0%, #201008 100%); border-left: 2px solid var(--rail-border); box-shadow: -4px 0 18px rgba(0, 0, 0, 0.55); display: flex; flex-direction: column; align-items: center; justify-content: space-between; padding: 7px 6px; gap: 5px; z-index: 5; }
    .rail-group { display: flex; flex-direction: column; align-items: center; gap: 5px; width: 100%; }
    .status-box { width: 100%; padding: 5px 4px; text-align: center; font-size: clamp(9px, 1.3vw, 11.5px); line-height: 1.3; color: var(--ivory); border-bottom: 1px solid rgba(212, 166, 86, 0.22); }
    .turn-stone { display: inline-block; width: 11px; height: 11px; border-radius: 50%; margin-bottom: 2px; border: 1px solid rgba(255,255,255,0.45); }
    .turn-stone.white { background: #f6ecda; }
    .turn-stone.black { background: #261914; border-color: #8c664e; }
    .pip-line { font-size: clamp(8px, 1.1vw, 10px); color: var(--text-muted); margin-top: 2px; font-variant-numeric: tabular-nums; }
    .cube-line { margin-top: 2px; color: #f3d28c; font-size: clamp(8.5px, 1.1vw, 10px); font-weight: 700; }
    .btn { position: relative; overflow: hidden; width: 100%; min-height: clamp(32px, 7.2dvh, 44px); padding: 4px 3px; border-radius: 8px; border: 1px solid var(--brass-dim); background: linear-gradient(180deg, #4b2816 0%, #31180b 100%); color: var(--ivory); font-size: clamp(9px, 1.25vw, 11.5px); font-weight: 600; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; cursor: pointer; box-shadow: inset 0 1px 0 rgba(255,255,255,0.14), 0 2px 5px rgba(0,0,0,0.45); transition: transform 0.08s ease; }
    .btn:active:not(:disabled) { transform: scale(0.95); }
    .btn:disabled { opacity: 0.34; cursor: default; }
    .btn.primary { background: linear-gradient(180deg, #d8a956 0%, #9c6e26 100%); color: #1f0e06; border-color: #f3d28c; font-weight: 700; }
    .btn.confirm-mode { background: linear-gradient(180deg, #56b365 0%, #2f7d3c 100%); color: #ffffff; border-color: #9be8a6; font-weight: 700; }
    .btn.replay-mode { background: linear-gradient(180deg, #e0b35e 0%, #a57120 100%); color: #1c0c04; border-color: #ffe3a3; font-weight: 700; }
    .btn.pulse { animation: rollPulse 1.35s infinite ease-in-out; }
    @keyframes rollPulse { 0%, 100% { box-shadow: 0 0 0 0 rgba(216, 169, 86, 0.55), 0 2px 6px rgba(0,0,0,0.5); } 50% { box-shadow: 0 0 12px 3px rgba(216, 169, 86, 0.78), 0 2px 6px rgba(0,0,0,0.5); } }
    .btn-progress { position: absolute; left: 0; bottom: 0; height: 3px; width: 0%; background: rgba(255, 255, 255, 0.88); pointer-events: none; }
    .btn .ico { font-size: clamp(12px, 2vw, 16px); line-height: 1; }
    #toast { position: absolute; top: 12px; left: 50%; transform: translateX(-50%) translateY(-10px); background: rgba(24, 12, 6, 0.93); border: 1px solid var(--brass); color: var(--ivory); padding: 6px 15px; border-radius: 10px; font-size: clamp(11px, 1.7vw, 14px); font-weight: 600; pointer-events: none; opacity: 0; transition: opacity 0.2s ease, transform 0.2s ease; box-shadow: 0 6px 16px rgba(0,0,0,0.6); z-index: 15; white-space: nowrap; }
    #toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }
    .modal-backdrop { position: fixed; inset: 0; background: rgba(10, 5, 2, 0.74); backdrop-filter: blur(3px); display: none; align-items: center; justify-content: center; z-index: 30; padding: 14px; }
    .modal-backdrop.open { display: flex; }
    .modal { background: linear-gradient(180deg, #3c1f10 0%, #241108 100%); border: 2px solid var(--brass-dim); border-radius: 14px; padding: 16px 20px; max-width: 450px; width: 100%; max-height: 92dvh; overflow-y: auto; box-shadow: 0 18px 42px rgba(0,0,0,0.75); color: var(--ivory); }
    .modal h2 { margin: 0 0 10px; color: var(--brass); font-size: 18px; text-align: center; }
    .modal p, .modal li { font-size: 13px; line-height: 1.42; color: #e6d7be; }
    .modal ul { padding-left: 18px; margin: 6px 0 12px; }
    .level-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 10px; }
    .level-btn { padding: 9px 6px; border-radius: 9px; border: 1px solid var(--rail-border); background: rgba(0,0,0,0.3); color: var(--text-muted); font-weight: 600; font-size: 13px; cursor: pointer; text-align: center; }
    .level-btn.active { background: linear-gradient(180deg, #d8a956 0%, #9c6e26 100%); color: #1f0e06; border-color: #f3d28c; }
    .setting-row { display: flex; align-items: center; justify-content: space-between; padding: 8px 0; border-top: 1px solid rgba(255,255,255,0.08); font-size: 13.5px; gap: 12px; }
    .toggle { flex-shrink: 0; width: 44px; height: 24px; border-radius: 12px; background: #4e3222; position: relative; cursor: pointer; border: 1px solid #7d5438; transition: background 0.2s; }
    .toggle.on { background: #c69644; border-color: #f3d28c; }
    .toggle::after { content: ""; position: absolute; top: 2px; left: 2px; width: 18px; height: 18px; border-radius: 50%; background: #f6ecda; transition: transform 0.2s; }
    .toggle.on::after { transform: translateX(20px); }
    .vol-wrap { display: flex; align-items: center; gap: 8px; flex: 1; max-width: 190px; justify-content: flex-end; }
    input[type="range"].vol-slider { width: 115px; accent-color: #d4a656; cursor: pointer; }
    .modal-actions { display: flex; gap: 10px; justify-content: center; margin-top: 14px; }
    .modal-actions .btn { min-height: 38px; padding: 7px 15px; flex-direction: row; font-size: 13.5px; width: auto; min-width: 108px; }
    #rotateOverlay { position: fixed; inset: 0; background: rgba(18, 9, 4, 0.96); z-index: 40; display: none; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 24px; gap: 14px; }
    #rotateOverlay.show { display: flex; }
    .phone-icon { width: 56px; height: 56px; border: 3px solid var(--brass); border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 26px; animation: tiltPhone 2s infinite ease-in-out; }
    @keyframes tiltPhone { 0%, 20% { transform: rotate(0deg); } 55%, 80% { transform: rotate(-90deg); } 100% { transform: rotate(0deg); } }
  </style>
</head>
<body>
  <div id="app">
    <div id="boardArea">
      <canvas id="boardCanvas"></canvas>
      <div id="toast"></div>
    </div>
    <aside id="sideRail">
      <div class="rail-group">
        <div class="status-box">
          <span class="turn-stone white" id="turnDot"></span><br />
          <strong id="turnLabel">Your Turn</strong>
          <div class="pip-line" id="pipDisplay">You 167 · CPU 167</div>
          <div class="cube-line" id="cubeBadge" style="display:none;">Stake 2×</div>
        </div>
        <button class="btn primary" id="btnMain">
          <span class="ico" id="mainIco">🎲</span>
          <span id="mainLabel">Roll</span>
          <div class="btn-progress" id="mainProgress"></div>
        </button>
        <button class="btn" id="btnUndo" disabled>
          <span class="ico">↩</span>
          <span>Undo</span>
        </button>
      </div>
      <div class="rail-group">
        <button class="btn" id="btnSettings"><span class="ico">⚙</span><span id="levelBadge">Medium</span></button>
        <button class="btn" id="btnSound"><span class="ico" id="soundIco">🔊</span><span>Sound</span></button>
        <button class="btn" id="btnFullscreen"><span class="ico">⛶</span><span>Full</span></button>
        <button class="btn" id="btnHelp"><span class="ico">?</span><span>Rules</span></button>
      </div>
    </aside>
  </div>

  <div class="modal-backdrop" id="settingsModal">
    <div class="modal">
      <h2>Game Setup</h2>
      <p style="margin:0 0 7px; text-align:center; color:#cbb595;">Computer Difficulty</p>
      <div class="level-grid" id="levelSelector">
        <button class="level-btn" data-level="easy">Easy</button>
        <button class="level-btn active" data-level="medium">Medium</button>
        <button class="level-btn" data-level="hard">Hard</button>
      </div>
      <div class="setting-row"><span>Doubling cube (left panel)</span><div class="toggle on" id="togCube"></div></div>
      <div class="setting-row"><span>Trial moves + Confirm</span><div class="toggle on" id="togTrialConfirm"></div></div>
      <div class="setting-row"><span>Auto-confirm after 4 sec</span><div class="toggle on" id="togAutoConfirm"></div></div>
      <div class="setting-row"><span>Auto-roll my dice</span><div class="toggle" id="togAutoRoll"></div></div>
      <div class="setting-row"><span>Show pip counts</span><div class="toggle on" id="togShowPips"></div></div>
      <div class="setting-row">
        <span>Sound volume</span>
        <div class="vol-wrap">
          <input type="range" class="vol-slider" id="volSlider" min="0" max="100" value="85" />
          <span id="volLabel" style="min-width:34px; text-align:right; font-size:12px;">85%</span>
        </div>
      </div>
      <div class="modal-actions">
        <button class="btn primary" id="btnNewGameConfirm">New Game</button>
        <button class="btn" id="btnCloseSettings">Resume</button>
      </div>
    </div>
  </div>

  <div class="modal-backdrop" id="doubleModal">
    <div class="modal" style="text-align:center;">
      <h2>Double Offered!</h2>
      <p id="doubleMsg" style="font-size:15px;">The computer offers to raise the stakes to <strong>2×</strong>.</p>
      <div class="modal-actions">
        <button class="btn primary" id="btnAcceptDouble">Take (<span id="doubleNewVal">2</span>×)</button>
        <button class="btn" id="btnDropDouble">Drop (Resign)</button>
      </div>
    </div>
  </div>

  <div class="modal-backdrop" id="helpModal">
    <div class="modal">
      <h2>How to Play</h2>
      <ul>
        <li><strong>Goal:</strong> Move all 15 ivory stones into your bottom-right home board (points 1–6), then bear them off into the right tray before the computer bears off its dark stones.</li>
        <li><strong>Trial Moves &amp; Confirm:</strong> Try moves freely and tap <strong>Undo (↩)</strong> to revert. When all playable dice are used, tap <strong>Confirm (✓)</strong> or let the 4-second timer confirm automatically.</li>
        <li><strong>Middle Bar:</strong> Knocked-out stones sit in the middle bar (your ivory stones in the lower half, computer's dark stones in the upper half) and must re-enter before other moves.</li>
        <li><strong>Doubling Cube (Left Panel):</strong> Before rolling, tap the cube in the left wooden slot to double the stakes when it is centered or on your bottom-left side.</li>
        <li><strong>Dice Rule:</strong> Both dice must be used if possible; if only one can be played, you must play the higher die.</li>
      </ul>
      <div class="modal-actions"><button class="btn primary" id="btnCloseHelp">Got It</button></div>
    </div>
  </div>

  <div class="modal-backdrop" id="gameOverModal">
    <div class="modal" style="text-align:center;">
      <h2 id="winTitle">You Win!</h2>
      <p id="winSubtitle" style="font-size:15px;"></p>
      <div class="modal-actions">
        <button class="btn primary" id="btnPlayAgain">Play Again</button>
        <button class="btn" id="btnReviewBoard">View Board</button>
      </div>
    </div>
  </div>

  <div id="rotateOverlay">
    <div class="phone-icon">📱</div>
    <h2 style="margin:0; color:#d4a656;">Rotate to Landscape</h2>
    <p style="margin:0; max-width:300px; color:#cbb595; font-size:14px;">This wooden backgammon board is designed for horizontal view.</p>
    <button class="btn primary" id="btnForceLandscape" style="width:auto; padding:10px 20px; flex-direction:row;">⛶ Enter Landscape Fullscreen</button>
    <button class="btn" id="btnIgnorePortrait" style="width:auto; padding:8px 16px; flex-direction:row;">Continue Anyway</button>
  </div>

  <script>
  (() => {
    'use strict';

    (function buildEmbeddedPngIcon() {
      try {
        const ic = document.createElement('canvas');
        ic.width = 192; ic.height = 192;
        const g = ic.getContext('2d');
        g.fillStyle = '#4a2411';
        g.fillRect(0, 0, 192, 192);
        g.fillStyle = '#d8b482';
        g.fillRect(16, 16, 160, 160);
        const pts = [[26,16,'#442010',true],[56,16,'#9c4521',true],[86,16,'#442010',true],[106,176,'#9c4521',false],[136,176,'#442010',false]];
        pts.forEach(([x, y, col, top]) => {
          g.fillStyle = col; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 28, y); g.lineTo(x + 14, top ? 88 : 104); g.closePath(); g.fill();
        });
        const drawMiniStone = (cx, cy, white) => {
          g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.arc(cx + 3, cy + 4, 19, 0, Math.PI * 2); g.fill();
          g.fillStyle = white ? '#f7ecd6' : '#261812'; g.beginPath(); g.arc(cx, cy, 19, 0, Math.PI * 2); g.fill();
          g.strokeStyle = white ? '#9f8760' : '#0b0604'; g.lineWidth = 2.5; g.stroke();
        };
        drawMiniStone(62, 134, true); drawMiniStone(132, 58, false);
        const pngUrl = ic.toDataURL('image/png');
        document.getElementById('appleIcon').href = pngUrl;
        document.getElementById('favIcon').href = pngUrl;
        const manifest = {
          name: 'Classic Wooden Backgammon', short_name: 'Backgammon', display: 'fullscreen',
          orientation: 'landscape', background_color: '#231209', theme_color: '#231209',
          icons: [{ src: pngUrl, sizes: '192x192', type: 'image/png', purpose: 'any' }]
        };
        const blob = new Blob([JSON.stringify(manifest)], { type: 'application/manifest+json' });
        document.getElementById('webManifest').href = URL.createObjectURL(blob);
      } catch (e) {}
    })();

    const WHITE = 1, BLACK = -1;

    const SoundFX = {
      enabled: true, volume: 0.85, ctx: null, masterGain: null, noiseBuf: null,
      unlock() {
        try {
          if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            this.ctx = new AudioCtx();
            const comp = this.ctx.createDynamicsCompressor();
            comp.threshold.value = -10; comp.knee.value = 12; comp.ratio.value = 4;
            comp.attack.value = 0.003; comp.release.value = 0.12;
            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.value = this.enabled ? this.volume * 1.5 : 0;
            this.masterGain.connect(comp); comp.connect(this.ctx.destination);
            const len = Math.floor(this.ctx.sampleRate * 0.18);
            this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
            const data = this.noiseBuf.getChannelData(0);
            for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
          }
          if (this.ctx.state === 'suspended') this.ctx.resume();
          this.syncGain();
        } catch (e) {}
      },
      syncGain() {
        if (this.masterGain && this.ctx) {
          this.masterGain.gain.setTargetAtTime(this.enabled ? this.volume * 1.5 : 0, this.ctx.currentTime, 0.015);
        }
      },
      _connectWithPan(node, panVal = 0) {
        if (this.ctx.createStereoPanner) {
          const panner = this.ctx.createStereoPanner();
          panner.pan.value = Math.max(-0.8, Math.min(0.8, panVal));
          node.connect(panner); panner.connect(this.masterGain);
        } else { node.connect(this.masterGain); }
      },
      _woodImpact(time, { pitch = 240, endPitch = 92, dur = 0.065, vol = 0.45, clickFreq = 1800, clickVol = 0.35, pan = 0 }) {
        if (!this.enabled || !this.ctx || !this.masterGain || this.volume <= 0.001) return;
        const c = this.ctx;
        const osc = c.createOscillator(), og = c.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(pitch, time);
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endPitch), time + dur);
        og.gain.setValueAtTime(0.001, time); og.gain.linearRampToValueAtTime(vol, time + 0.002);
        og.gain.exponentialRampToValueAtTime(0.001, time + dur);
        osc.connect(og); this._connectWithPan(og, pan); osc.start(time); osc.stop(time + dur + 0.01);

        const sub = c.createOscillator(), sg = c.createGain();
        sub.type = 'sine'; sub.frequency.setValueAtTime(pitch * 0.48, time);
        sub.frequency.exponentialRampToValueAtTime(48, time + dur * 0.8);
        sg.gain.setValueAtTime(vol * 0.5, time); sg.gain.exponentialRampToValueAtTime(0.001, time + dur * 0.85);
        sub.connect(sg); this._connectWithPan(sg, pan); sub.start(time); sub.stop(time + dur + 0.01);

        if (this.noiseBuf) {
          const src = c.createBufferSource(); src.buffer = this.noiseBuf;
          const filter = c.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = clickFreq; filter.Q.value = 2.6;
          const ng = c.createGain(); ng.gain.setValueAtTime(clickVol, time); ng.gain.exponentialRampToValueAtTime(0.001, time + 0.018);
          src.connect(filter); filter.connect(ng); this._connectWithPan(ng, pan);
          src.start(time, Math.random() * 0.04, 0.025);
        }
      },
      playDiceRoll(panCenter = 0) {
        this.unlock();
        if (!this.enabled || !this.ctx || this.volume <= 0.001) return;
        const t = this.ctx.currentTime;
        const rattleCount = 2 + Math.floor(Math.random() * 2);
        let cursor = 0;
        for (let r = 0; r < rattleCount; r++) {
          this._woodImpact(t + cursor, { pitch: 680 + Math.random() * 220, endPitch: 240 + Math.random() * 80, dur: 0.022, vol: 0.24 + Math.random() * 0.1, clickFreq: 2500 + Math.random() * 700, clickVol: 0.28, pan: panCenter + (Math.random() - 0.5) * 0.3 });
          cursor += 0.024 + Math.random() * 0.018;
        }
        const bounces = 6 + Math.floor(Math.random() * 3);
        let dt = 0.042 + Math.random() * 0.018;
        cursor += 0.025;
        for (let i = 0; i < bounces; i++) {
          const progress = i / (bounces - 1);
          const vol = (0.44 - progress * 0.28) * (0.85 + Math.random() * 0.3);
          const p = 520 + (i % 2) * 140 + (Math.random() - 0.5) * 170;
          this._woodImpact(t + cursor, { pitch: p, endPitch: p * (0.34 + Math.random() * 0.12), dur: 0.028 + progress * 0.012, vol, clickFreq: 2100 + Math.random() * 900, clickVol: vol * 0.92, pan: panCenter + (Math.random() - 0.5) * 0.45 });
          cursor += dt * (0.85 + Math.random() * 0.45);
          dt *= 1.18 + Math.random() * 0.22;
        }
      },
      playPickup() { this.unlock(); if (!this.enabled || !this.ctx || this.volume <= 0.001) return; const p = 320 + (Math.random() - 0.5) * 45; this._woodImpact(this.ctx.currentTime, { pitch: p, endPitch: p * 0.55, dur: 0.028, vol: 0.24, clickFreq: 1400, clickVol: 0.15 }); },
      playClack(isHit = false) { this.unlock(); if (!this.enabled || !this.ctx || this.volume <= 0.001) return; const t = this.ctx.currentTime; const p = 235 + (Math.random() - 0.5) * 35; this._woodImpact(t, { pitch: p, endPitch: 86 + Math.random() * 14, dur: 0.068, vol: 0.58, clickFreq: 1900 + Math.random() * 350, clickVol: 0.44 }); if (isHit) this._woodImpact(t + 0.045 + Math.random() * 0.012, { pitch: 390 + Math.random() * 50, endPitch: 125, dur: 0.055, vol: 0.54, clickFreq: 2500, clickVol: 0.46 }); },
      playBearOff() { this.unlock(); if (!this.enabled || !this.ctx || this.volume <= 0.001) return; const p = 300 + (Math.random() - 0.5) * 30; this._woodImpact(this.ctx.currentTime, { pitch: p, endPitch: 145, dur: 0.055, vol: 0.44, clickFreq: 1700, clickVol: 0.32 }); },
      playBlocked() { this.unlock(); if (!this.enabled || !this.ctx || this.volume <= 0.001) return; this._woodImpact(this.ctx.currentTime, { pitch: 140, endPitch: 70, dur: 0.09, vol: 0.36, clickFreq: 750, clickVol: 0.16 }); },
      playCube() { this.unlock(); if (!this.enabled || !this.ctx || this.volume <= 0.001) return; const t = this.ctx.currentTime; this._woodImpact(t, { pitch: 290, endPitch: 120, dur: 0.06, vol: 0.5, clickFreq: 2100, clickVol: 0.38, pan: -0.45 }); this._woodImpact(t + 0.075, { pitch: 380, endPitch: 170, dur: 0.05, vol: 0.38, clickFreq: 2300, clickVol: 0.3, pan: -0.45 }); },
      playChime(win) {
        this.unlock(); if (!this.enabled || !this.ctx || !this.masterGain || this.volume <= 0.001) return;
        const t = this.ctx.currentTime;
        const notes = win ? [523.25, 659.25, 783.99, 1046.5] : [392.0, 329.63, 261.63];
        notes.forEach((freq, i) => {
          const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
          osc.type = 'sine'; osc.frequency.setValueAtTime(freq, t + i * 0.11);
          gain.gain.setValueAtTime(0.001, t + i * 0.11); gain.gain.linearRampToValueAtTime(0.28, t + i * 0.11 + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.11 + 0.4);
          osc.connect(gain); gain.connect(this.masterGain); osc.start(t + i * 0.11); osc.stop(t + i * 0.11 + 0.42);
        });
      }
    };

    function createInitialState() {
      const board = new Int8Array(25);
      board[24] = 2; board[13] = 5; board[8] = 3; board[6] = 5;
      board[1] = -2; board[12] = -5; board[17] = -3; board[19] = -5;
      return { board, bar: { [WHITE]: 0, [BLACK]: 0 }, off: { [WHITE]: 0, [BLACK]: 0 } };
    }
    function cloneState(s) { return { board: new Int8Array(s.board), bar: { [WHITE]: s.bar[WHITE], [BLACK]: s.bar[BLACK] }, off: { [WHITE]: s.off[WHITE], [BLACK]: s.off[BLACK] } }; }
    function stateKey(s) { let str = s.bar[WHITE] + ',' + s.bar[BLACK] + ',' + s.off[WHITE] + ',' + s.off[BLACK] + '|'; for (let i = 1; i <= 24; i++) str += s.board[i] + ','; return str; }
    function calcPips(s, player) { let pips = s.bar[player] * 25; for (let p = 1; p <= 24; p++) { const v = s.board[p]; if (player === WHITE && v > 0) pips += v * p; else if (player === BLACK && v < 0) pips += (-v) * (25 - p); } return pips; }
    function canBearOff(s, player) {
      if (s.bar[player] > 0) return false;
      if (player === WHITE) { for (let p = 7; p <= 24; p++) if (s.board[p] > 0) return false; return true; }
      for (let p = 1; p <= 18; p++) if (s.board[p] < 0) return false; return true;
    }
    function getSingleMoves(s, player, die) {
      const moves = [], barPos = player === WHITE ? 25 : 0;
      if (s.bar[player] > 0) {
        const to = barPos - player * die, opp = s.board[to];
        if (player === WHITE ? opp >= -1 : opp <= 1) moves.push({ from: barPos, to, die, isHit: opp === -player, isBearOff: false, isEnter: true });
        return moves;
      }
      const bearAllowed = canBearOff(s, player);
      for (let p = 1; p <= 24; p++) {
        if (s.board[p] * player <= 0) continue;
        const to = p - player * die;
        if (to >= 1 && to <= 24) {
          const opp = s.board[to];
          if (player === WHITE ? opp >= -1 : opp <= 1) moves.push({ from: p, to, die, isHit: opp === -player, isBearOff: false, isEnter: false });
        } else if (bearAllowed) {
          if (player === WHITE) {
            if (p === die) moves.push({ from: p, to: 0, die, isHit: false, isBearOff: true, isEnter: false });
            else if (p < die) { let hi = false; for (let q = p + 1; q <= 6; q++) if (s.board[q] > 0) { hi = true; break; } if (!hi) moves.push({ from: p, to: 0, die, isHit: false, isBearOff: true, isEnter: false }); }
          } else {
            const dist = 25 - p;
            if (dist === die) moves.push({ from: p, to: 25, die, isHit: false, isBearOff: true, isEnter: false });
            else if (dist < die) { let hi = false; for (let q = 19; q < p; q++) if (s.board[q] < 0) { hi = true; break; } if (!hi) moves.push({ from: p, to: 25, die, isHit: false, isBearOff: true, isEnter: false }); }
          }
        }
      }
      return moves;
    }
    function applySingleMove(s, player, move) {
      const ns = cloneState(s);
      if (move.isEnter) ns.bar[player]--; else ns.board[move.from] -= player;
      if (move.isBearOff) ns.off[player]++;
      else { if (move.isHit) { ns.board[move.to] = 0; ns.bar[-player]++; } ns.board[move.to] += player; }
      return ns;
    }
    function getMaxPlayableDepth(s, player, dicePool) {
      if (dicePool.length === 0) return 0;
      if (dicePool.length === 1) return getSingleMoves(s, player, dicePool[0]).length > 0 ? 1 : 0;
      if (dicePool.every(d => d === dicePool[0])) {
        let frontier = new Map([[stateKey(s), s]]), depth = 0;
        for (let step = 0; step < dicePool.length; step++) {
          const next = new Map();
          for (const st of frontier.values()) {
            for (const mv of getSingleMoves(st, player, dicePool[0])) { const ns = applySingleMove(st, player, mv); const k = stateKey(ns); if (!next.has(k)) next.set(k, ns); }
          }
          if (next.size === 0) break; depth++; frontier = next;
        }
        return depth;
      }
      let maxD = 0;
      for (let idx = 0; idx < 2; idx++) {
        const mvsA = getSingleMoves(s, player, dicePool[idx]);
        if (mvsA.length > 0) {
          if (maxD < 1) maxD = 1;
          for (const m of mvsA) { if (getSingleMoves(applySingleMove(s, player, m), player, dicePool[1 - idx]).length > 0) return 2; }
        }
      }
      return maxD;
    }
    function getValidFirstMoves(s, player, dicePool) {
      if (dicePool.length === 0) return [];
      const globalMax = getMaxPlayableDepth(s, player, dicePool);
      if (globalMax === 0) return [];
      const distinctDice = [...new Set(dicePool)], candidates = [];
      for (const die of distinctDice) {
        const rem = dicePool.slice(); rem.splice(rem.indexOf(die), 1);
        for (const m of getSingleMoves(s, player, die)) {
          if (1 + getMaxPlayableDepth(applySingleMove(s, player, m), player, rem) === globalMax) candidates.push(m);
        }
      }
      if (dicePool.length === 2 && distinctDice.length === 2 && globalMax === 1) {
        const hi = Math.max(distinctDice[0], distinctDice[1]);
        const hiMoves = candidates.filter(m => m.die === hi);
        if (hiMoves.length > 0) return hiMoves;
      }
      return candidates;
    }
    function getTargetOptionsForSource(s, player, dicePool, from) {
      const validFirst = getValidFirstMoves(s, player, dicePool).filter(m => m.from === from);
      const singleByTo = new Map(), combinedByTo = new Map();
      for (const m1 of validFirst) {
        if (!singleByTo.has(m1.to)) singleByTo.set(m1.to, m1);
        if (!m1.isBearOff && dicePool.length >= 2) {
          const ns = applySingleMove(s, player, m1), rem = dicePool.slice(); rem.splice(rem.indexOf(m1.die), 1);
          for (const m2 of getValidFirstMoves(ns, player, rem).filter(m => m.from === m1.to)) {
            if (!singleByTo.has(m2.to)) {
              const ex = combinedByTo.get(m2.to);
              if (!ex || (ex[0].isHit && !m1.isHit)) combinedByTo.set(m2.to, [m1, m2]);
            }
          }
        }
      }
      return { singleByTo, combinedByTo };
    }
    function getUniqueEndTurns(s, player, dicePool) {
      if (dicePool.length === 0) return [{ state: s, moves: [] }];
      if (dicePool.every(d => d === dicePool[0])) {
        let frontier = [{ state: s, moves: [] }];
        for (let step = 0; step < dicePool.length; step++) {
          const nextMap = new Map();
          for (const node of frontier) {
            for (const m of getSingleMoves(node.state, player, dicePool[0])) {
              const ns = applySingleMove(node.state, player, m), k = stateKey(ns);
              if (!nextMap.has(k)) nextMap.set(k, { state: ns, moves: node.moves.concat(m) });
            }
          }
          if (nextMap.size === 0) break; frontier = Array.from(nextMap.values());
        }
        return frontier;
      }
      const len2 = new Map(), len1 = new Map();
      for (let idx = 0; idx < 2; idx++) {
        for (const mA of getSingleMoves(s, player, dicePool[idx])) {
          const s1 = applySingleMove(s, player, mA), mvsB = getSingleMoves(s1, player, dicePool[1 - idx]);
          if (mvsB.length > 0) {
            for (const mB of mvsB) { const s2 = applySingleMove(s1, player, mB), k = stateKey(s2); if (!len2.has(k)) len2.set(k, { state: s2, moves: [mA, mB] }); }
          } else if (len2.size === 0) { const k = stateKey(s1); if (!len1.has(k)) len1.set(k, { state: s1, moves: [mA] }); }
        }
      }
      if (len2.size > 0) return Array.from(len2.values());
      if (len1.size === 0) return [{ state: s, moves: [] }];
      const all1 = Array.from(len1.values()), hi = Math.max(dicePool[0], dicePool[1]);
      const hiOnly = all1.filter(t => t.moves[0].die === hi);
      return hiOnly.length > 0 ? hiOnly : all1;
    }
    const ALL_DICE_ROLLS = [];
    for (let a = 1; a <= 6; a++) for (let b = a; b <= 6; b++) ALL_DICE_ROLLS.push({ dice: a === b ? [a,a,a,a] : [a,b], weight: a === b ? 1 : 2 });
    function hasAnyLegalMoveForAnyRoll(s, player) { for (let d = 1; d <= 6; d++) if (getSingleMoves(s, player, d).length > 0) return true; return false; }
    function isNoContact(s) {
      if (s.bar[WHITE] > 0 || s.bar[BLACK] > 0) return false;
      let maxW = 0, minB = 25;
      for (let p = 1; p <= 24; p++) { if (s.board[p] > 0 && p > maxW) maxW = p; if (s.board[p] < 0 && p < minB) minB = p; }
      return maxW < minB;
    }
    function bestCaseTurns(s, player) { const rem = 15 - s.off[player]; return rem <= 0 ? 0 : Math.max(Math.ceil(rem / 4), Math.ceil(calcPips(s, player) / 24)); }
    function worstCaseTurns(s, player) {
      let cur = cloneState(s), turns = 0;
      while (cur.off[player] < 15 && turns < 30) {
        const ends = getUniqueEndTurns(cur, player, [2, 1]);
        let best = ends[0], bestSc = -Infinity;
        for (const e of ends) { const sc = e.state.off[player] * 100 - calcPips(e.state, player); if (sc > bestSc) { bestSc = sc; best = e; } }
        cur = best.state; turns++;
      }
      return turns;
    }
    function bestCaseTurnsToFirstOff(s, player) {
      if (s.off[player] > 0) return 0; if (canBearOff(s, player)) return 1;
      let maxD = 0;
      for (let p = 1; p <= 24; p++) {
        if (player === WHITE && s.board[p] > 0 && p > 6 && p - 6 > maxD) maxD = p - 6;
        else if (player === BLACK && s.board[p] < 0 && p < 19 && 19 - p > maxD) maxD = 19 - p;
      }
      return Math.max(1, Math.ceil(maxD / 24));
    }
    function getGuaranteedAutoWinner(s) {
      if (!isNoContact(s)) return 0;
      const wW = worstCaseTurns(s, WHITE), bB = bestCaseTurns(s, BLACK);
      if (wW + 1 <= bB && (s.off[BLACK] > 0 || wW + 1 <= bestCaseTurnsToFirstOff(s, BLACK))) return WHITE;
      const bW = worstCaseTurns(s, BLACK), wB = bestCaseTurns(s, WHITE);
      if (bW + 1 <= wB && (s.off[WHITE] > 0 || bW + 1 <= bestCaseTurnsToFirstOff(s, WHITE))) return BLACK;
      return 0;
    }
    function estimateWhiteHitRolls(s, pos) {
      let mask = 0; const b = s.board;
      for (let d = 1; d <= 6; d++) { const src = pos + d; if (src <= 24 && b[src] > 0) mask |= (1 << d); else if (src === 25 && s.bar[WHITE] > 0) mask |= (1 << d); }
      let hits = 0;
      for (let d1 = 1; d1 <= 6; d1++) for (let d2 = d1; d2 <= 6; d2++) {
        const w = d1 === d2 ? 1 : 2; let h = (mask & (1 << d1)) || (mask & (1 << d2));
        if (!h && s.bar[WHITE] === 0) {
          if (d1 !== d2) { const src = pos + d1 + d2; if (src <= 24 && b[src] > 0 && (b[pos + d1] >= -1 || b[pos + d2] >= -1)) h = 1; }
          else { for (let k = 2; k <= 4; k++) { const src = pos + k * d1; if (src <= 24 && b[src] > 0) { let cl = true; for (let st = 1; st < k; st++) if (b[pos + st * d1] < -1) { cl = false; break; } if (cl) { h = 1; break; } } } }
        }
        if (h) hits += w;
      }
      return hits;
    }
    function evaluateBoardForBlack(s, simple = false) {
      if (s.off[BLACK] === 15) return 100000; if (s.off[WHITE] === 15) return -100000;
      const b = s.board, wP = calcPips(s, WHITE), bP = calcPips(s, BLACK);
      if (simple) {
        let sc = (wP - bP) * 0.45 + (s.off[BLACK] - s.off[WHITE]) * 9 + s.bar[WHITE] * 12 - s.bar[BLACK] * 12;
        for (let p = 1; p <= 24; p++) { if (b[p] === -1) sc -= 4.5; else if (b[p] <= -2) sc += (p >= 19 ? 4 : 2); }
        return sc;
      }
      let minB = s.bar[BLACK] > 0 ? 0 : 25, maxW = s.bar[WHITE] > 0 ? 25 : 0;
      for (let p = 1; p <= 24; p++) { if (b[p] < 0 && p < minB) minB = p; if (b[p] > 0 && p > maxW) maxW = p; }
      if (minB >= maxW) {
        let sc = (wP - bP) * 1.15 + (s.off[BLACK] - s.off[WHITE]) * 6.5, gaps = 0, heavy = 0;
        for (let p = 19; p <= 24; p++) { const c = b[p] < 0 ? -b[p] : 0; if (c === 0 && p >= 21) gaps++; if (c > 3 && p >= 22) heavy += c - 3; }
        return sc - gaps * 1.2 - heavy * 1.1;
      }
      let hB = 0, hW = 0;
      for (let p = 19; p <= 24; p++) if (b[p] <= -2) hB++;
      for (let p = 1; p <= 6; p++) if (b[p] >= 2) hW++;
      let sc = (wP - bP) * 0.42 + (s.off[BLACK] - s.off[WHITE]) * 10 + s.bar[WHITE] * (11 + hB * 2.4) - s.bar[BLACK] * (12 + hW * 2.4);
      let cons = 0, bestP = 0;
      for (let p = 1; p <= 24; p++) {
        const v = b[p];
        if (v <= -2) {
          cons++; if (cons > bestP) bestP = cons;
          sc += p >= 19 && p <= 23 ? 5.4 : p === 24 ? 3.6 : (p === 18 || p === 17) ? 4.4 : (p >= 2 && p <= 5) ? 6.2 : p === 1 ? 3.0 : 2.6;
          if (-v > 4 && p >= 7 && p <= 18) sc -= (-v - 4) * 1.8;
        } else {
          cons = 0;
          if (v === -1) sc -= p < maxW ? (estimateWhiteHitRolls(s, p) / 36) * (4 + p * 0.55 + hW * 1.6) : 0.4;
        }
      }
      if (bestP >= 3) sc += [0,0,0,7,17,34,58][Math.min(6, bestP)];
      let trap = 0; for (let p = 1; p <= 6; p++) if (b[p] < 0) trap += -b[p];
      if (trap > 2) sc -= (trap - 2) * 2.2;
      return sc;
    }
    function chooseAITurn(s, dicePool, level) {
      const cands = getUniqueEndTurns(s, BLACK, dicePool);
      if (cands.length === 0) return { state: s, moves: [] };
      if (cands.length === 1) return cands[0];
      if (level !== 'hard') {
        const noise = level === 'easy' ? 28 : 6, simple = level === 'easy';
        let best = cands[0], bestSc = -Infinity;
        for (const c of cands) { const sc = evaluateBoardForBlack(c.state, simple) + (Math.random() - 0.5) * noise; if (sc > bestSc) { bestSc = sc; best = c; } }
        return best;
      }
      const scored = cands.map(c => ({ cand: c, stat: evaluateBoardForBlack(c.state, false) })).sort((a, b) => b.stat - a.stat);
      const topK = scored.slice(0, Math.min(5, scored.length));
      if (topK[0].cand.state.off[BLACK] === 15) return topK[0].cand;
      let best = topK[0].cand, bestExp = -Infinity;
      for (const item of topK) {
        let total = 0;
        for (const roll of ALL_DICE_ROLLS) {
          let worst = Infinity;
          for (const rep of getUniqueEndTurns(item.cand.state, WHITE, roll.dice)) { const sc = evaluateBoardForBlack(rep.state, false); if (sc < worst) worst = sc; }
          total += roll.weight * worst;
        }
        if (total / 36 > bestExp) { bestExp = total / 36; best = item.cand; }
      }
      return best;
    }
    function aiShouldAcceptDouble(s, level) { return evaluateBoardForBlack(s, false) > (level === 'easy' ? -36 : level === 'medium' ? -25 : -21); }
    function aiShouldOfferDouble(s, level) { if (level === 'easy' && Math.random() < 0.5) return false; const sc = evaluateBoardForBlack(s, false); return sc >= (level === 'hard' ? 14 : 18) && sc <= 34; }

    const game = {
      state: createInitialState(), turn: WHITE, phase: 'opening', level: 'medium',
      useCube: true, trialConfirm: true, autoConfirm: true, autoRoll: false, showPips: true,
      cubeValue: 1, cubeOwner: 0, dice: [], diceUsed: [], lastBlackDice: [],
      openingDice: { white: null, black: null }, history: [], selectedFrom: null,
      validTargets: { singleByTo: new Map(), combinedByTo: new Map() }, movableSources: new Set(),
      drag: null, confirmDeadline: 0
    };

    const canvas = document.getElementById('boardCanvas'), ctx = canvas.getContext('2d'), boardArea = document.getElementById('boardArea');
    const boardCache = document.createElement('canvas'), cacheCtx = boardCache.getContext('2d');
    let metrics = null, diceAnim = null, stoneAnims = [], cubeAnim = null, rafId = null;

    function computeLayout() {
      const rect = boardArea.getBoundingClientRect();
      const maxW = Math.max(300, rect.width - 8), maxH = Math.max(200, rect.height - 8);
      let cssW = maxW, cssH = cssW / 1.56;
      if (cssH > maxH) { cssH = maxH; cssW = cssH * 1.56; }
      cssW = Math.floor(cssW); cssH = Math.floor(cssH);
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      canvas.style.width = cssW + 'px'; canvas.style.height = cssH + 'px';
      canvas.width = Math.floor(cssW * dpr); canvas.height = Math.floor(cssH * dpr);
      boardCache.width = canvas.width; boardCache.height = canvas.height;
      const W = cssW, H = cssH, frame = H * 0.055, leftTrayW = W * 0.072, rightTrayW = W * 0.072, innerWall = H * 0.024, barW = W * 0.064;
      const playW = W - 2 * frame - leftTrayW - innerWall - barW - innerWall - rightTrayW, colW = playW / 12, playH = H - 2 * frame, triH = playH * 0.42;
      const leftTrayX = frame, leftWallX = leftTrayX + leftTrayW, leftStart = leftWallX + innerWall, barX = leftStart + 6 * colW, rightStart = barX + barW, rightWallX = rightStart + 6 * colW, trayX = rightWallX + innerWall;
      metrics = { W, H, dpr, frame, leftTrayW, rightTrayW, innerWall, barW, playW, playH, colW, triH, leftTrayX, leftWallX, leftStart, barX, rightStart, rightWallX, trayX, radius: Math.min(colW * 0.43, playH * 0.044) };
      renderStaticBoard(); requestDraw();
    }

    function drawWoodGrain(c, x, y, w, h, baseA, baseB, lines = 32, vertical = false) {
      const grad = vertical ? c.createLinearGradient(x, y, x + w, y) : c.createLinearGradient(x, y, x, y + h);
      grad.addColorStop(0, baseA); grad.addColorStop(0.5, baseB); grad.addColorStop(1, baseA);
      c.fillStyle = grad; c.fillRect(x, y, w, h);
      c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.lineWidth = 1;
      for (let i = 0; i < lines; i++) {
        const t = i / lines; c.strokeStyle = i % 2 === 0 ? 'rgba(20, 8, 2, 0.09)' : 'rgba(255, 220, 175, 0.045)'; c.beginPath();
        if (vertical) { const lx = x + t * w; c.moveTo(lx, y); c.bezierCurveTo(lx + Math.sin(i) * 4, y + h * 0.33, lx - Math.cos(i) * 4, y + h * 0.66, lx, y + h); }
        else { const ly = y + t * h; c.moveTo(x, ly); c.bezierCurveTo(x + w * 0.33, ly + Math.sin(i) * 3, x + w * 0.66, ly - Math.cos(i) * 3, x + w, ly); }
        c.stroke();
      }
      c.restore();
    }
    function roundRectPath(c, x, y, w, h, r) { const rr = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + rr, y); c.arcTo(x + w, y, x + w, y + h, rr); c.arcTo(x + w, y + h, x, y + h, rr); c.arcTo(x, y + h, x, y, rr); c.arcTo(x, y, x + w, y, rr); c.closePath(); }
    function getPointX(p) { const m = metrics; if (p <= 6) return m.rightStart + (6 - p + 0.5) * m.colW; if (p <= 12) return m.leftStart + (12 - p + 0.5) * m.colW; if (p <= 18) return m.leftStart + (p - 13 + 0.5) * m.colW; return m.rightStart + (p - 19 + 0.5) * m.colW; }

    function renderStaticBoard() {
      const m = metrics, c = cacheCtx;
      c.save(); c.scale(m.dpr, m.dpr); c.clearRect(0, 0, m.W, m.H);
      roundRectPath(c, 0, 0, m.W, m.H, m.frame * 0.45); c.save(); c.clip(); drawWoodGrain(c, 0, 0, m.W, m.H, '#4b2310', '#633018', 52, false); c.restore();
      c.strokeStyle = 'rgba(255, 224, 175, 0.22)'; c.lineWidth = 2; roundRectPath(c, 1, 1, m.W - 2, m.H - 2, m.frame * 0.45); c.stroke();
      drawWoodGrain(c, m.leftTrayX, m.frame, m.leftTrayW, m.playH, '#2c1408', '#3c1c0c', 14, true);
      c.strokeStyle = 'rgba(0,0,0,0.62)'; c.lineWidth = 2; c.strokeRect(m.leftTrayX, m.frame, m.leftTrayW, m.playH);
      c.strokeStyle = 'rgba(212, 166, 86, 0.16)'; c.beginPath(); c.moveTo(m.leftTrayX + 5, m.frame + m.playH * 0.31); c.lineTo(m.leftTrayX + m.leftTrayW - 5, m.frame + m.playH * 0.31); c.moveTo(m.leftTrayX + 5, m.frame + m.playH * 0.69); c.lineTo(m.leftTrayX + m.leftTrayW - 5, m.frame + m.playH * 0.69); c.stroke();
      drawWoodGrain(c, m.leftWallX, m.frame - 1, m.innerWall, m.playH + 2, '#4a220f', '#623017', 8, true);
      const drawHalf = (x, w) => { drawWoodGrain(c, x, m.frame, w, m.playH, '#d8b482', '#e7cb9d', 36, true); c.strokeStyle = 'rgba(24, 10, 3, 0.45)'; c.lineWidth = 4; c.strokeRect(x + 1, m.frame + 1, w - 2, m.playH - 2); };
      drawHalf(m.leftStart, m.colW * 6); drawHalf(m.rightStart, m.colW * 6);
      drawWoodGrain(c, m.barX, m.frame - 2, m.barW, m.playH + 4, '#431e0d', '#5c2c15', 14, true);
      c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = 1.5; c.strokeRect(m.barX, m.frame, m.barW, m.playH);
      c.strokeStyle = 'rgba(18, 7, 2, 0.65)'; c.beginPath(); c.moveTo(m.barX + m.barW / 2, 0); c.lineTo(m.barX + m.barW / 2, m.H); c.stroke();
      const drawHinge = (cy) => { const hw = m.barW * 0.72, hh = m.frame * 0.52, hx = m.barX + (m.barW - hw) / 2, hy = cy - hh / 2; const hg = c.createLinearGradient(hx, hy, hx + hw, hy + hh); hg.addColorStop(0, '#f2cf7e'); hg.addColorStop(0.5, '#b88635'); hg.addColorStop(1, '#7c5619'); c.fillStyle = hg; roundRectPath(c, hx, hy, hw, hh, 2); c.fill(); };
      drawHinge(m.frame * 0.5); drawHinge(m.H - m.frame * 0.5);
      drawWoodGrain(c, m.rightWallX, m.frame - 1, m.innerWall, m.playH + 2, '#4a220f', '#623017', 8, true);
      const pocketH = m.playH * 0.455;
      const drawPocket = (py) => { drawWoodGrain(c, m.trayX, py, m.rightTrayW, pocketH, '#2c1408', '#3c1c0c', 12, true); c.strokeStyle = 'rgba(0,0,0,0.6)'; c.lineWidth = 2; c.strokeRect(m.trayX, py, m.rightTrayW, pocketH); };
      drawPocket(m.frame); drawPocket(m.frame + m.playH - pocketH);
      drawWoodGrain(c, m.trayX - 1, m.frame + pocketH, m.rightTrayW + 2, m.playH - 2 * pocketH, '#4b2310', '#633018', 8, false);
      for (let p = 1; p <= 24; p++) {
        const cx = getPointX(p), isTop = p >= 13, baseY = isTop ? m.frame : m.frame + m.playH, tipY = isTop ? m.frame + m.triH : m.frame + m.playH - m.triH, halfW = m.colW * 0.47;
        const grad = c.createLinearGradient(cx, baseY, cx, tipY);
        if (p % 2 === 1) { grad.addColorStop(0, '#442010'); grad.addColorStop(1, '#5e2e18'); } else { grad.addColorStop(0, '#9c4521'); grad.addColorStop(1, '#b95a30'); }
        c.beginPath(); c.moveTo(cx - halfW, baseY); c.lineTo(cx + halfW, baseY); c.lineTo(cx, tipY); c.closePath(); c.fillStyle = grad; c.fill();
        c.strokeStyle = 'rgba(30, 12, 4, 0.35)'; c.lineWidth = 1; c.stroke();
        c.fillStyle = 'rgba(235, 205, 160, 0.48)'; c.font = '600 ' + Math.max(8, Math.round(m.frame * 0.42)) + 'px sans-serif';
        c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(p), cx, isTop ? m.frame * 0.5 : m.H - m.frame * 0.5);
      }
      c.restore();
    }

    function getCheckerPos(loc, index, totalOnPoint, player) {
      const m = metrics, r = m.radius;
      if (loc === 'off') return { x: m.trayX + m.rightTrayW / 2, y: player === WHITE ? m.frame + m.playH * 0.78 : m.frame + m.playH * 0.22 };
      if (loc === 'bar') {
        const bx = m.barX + m.barW / 2, step = Math.min(r * 1.38, (m.playH * 0.28) / Math.max(1, totalOnPoint));
        return player === WHITE ? { x: bx, y: m.frame + m.playH * 0.61 + index * step } : { x: bx, y: m.frame + m.playH * 0.39 - index * step };
      }
      const x = getPointX(loc), isTop = loc >= 13, step = totalOnPoint <= 5 ? r * 1.92 : Math.max(r * 0.72, (m.triH * 1.04 - 2 * r) / (totalOnPoint - 1));
      return isTop ? { x, y: m.frame + r + 3 + index * step } : { x, y: m.frame + m.playH - r - 3 - index * step };
    }

    function drawChecker(x, y, player, opts = {}) {
      const r = metrics.radius * (opts.scale || 1), z = opts.lift || 0;
      ctx.save(); ctx.globalAlpha = opts.alpha ?? 1;
      ctx.beginPath(); ctx.arc(x + 2.5 + z * 9, y + 3.5 + z * 13, r * 1.01, 0, Math.PI * 2); ctx.fillStyle = 'rgba(0,0,0,' + (0.42 - z * 0.14) + ')'; ctx.fill();
      const grad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
      if (player === WHITE) { grad.addColorStop(0, '#fffaf0'); grad.addColorStop(0.68, '#efe1c4'); grad.addColorStop(1, '#c5ae86'); }
      else { grad.addColorStop(0, '#4d372c'); grad.addColorStop(0.55, '#261812'); grad.addColorStop(1, '#120a07'); }
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = grad; ctx.fill();
      ctx.strokeStyle = player === WHITE ? '#9f8760' : '#0b0604'; ctx.lineWidth = Math.max(1.2, r * 0.08); ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, r * 0.66, 0, Math.PI * 2); ctx.strokeStyle = player === WHITE ? 'rgba(155,130,92,0.45)' : 'rgba(165,120,90,0.25)'; ctx.lineWidth = Math.max(1, r * 0.06); ctx.stroke();
      if (opts.selected) { ctx.beginPath(); ctx.arc(x, y, r * 1.07, 0, Math.PI * 2); ctx.strokeStyle = '#ffd56b'; ctx.lineWidth = Math.max(2.2, r * 0.14); ctx.stroke(); }
      else if (opts.movable) { ctx.beginPath(); ctx.arc(x, y, r * 1.03, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(255,214,110,0.65)'; ctx.lineWidth = Math.max(1.5, r * 0.09); ctx.stroke(); }
      if (opts.badge) { ctx.fillStyle = player === WHITE ? '#4a2b13' : '#f4e5c8'; ctx.font = '700 ' + Math.max(10, Math.round(r * 0.72)) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(opts.badge), x, y + 0.5); }
      ctx.restore();
    }

    function drawBorneOffTray(player, count) {
      if (count <= 0) return;
      const m = metrics, pocketH = m.playH * 0.455, discW = m.rightTrayW * 0.78, discH = Math.max(3, (pocketH - 14) / 16), x = m.trayX + (m.rightTrayW - discW) / 2;
      for (let i = 0; i < count; i++) {
        const y = player === WHITE ? m.frame + m.playH - 6 - (i + 1) * (discH + 0.7) : m.frame + 6 + i * (discH + 0.7);
        const g = ctx.createLinearGradient(x, y, x + discW, y);
        if (player === WHITE) { g.addColorStop(0, '#c8b28b'); g.addColorStop(0.35, '#fbf2e2'); g.addColorStop(1, '#baa076'); }
        else { g.addColorStop(0, '#140b08'); g.addColorStop(0.35, '#4c352a'); g.addColorStop(1, '#120906'); }
        ctx.fillStyle = g; roundRectPath(ctx, x, y, discW, discH, 1.5); ctx.fill();
      }
    }

    function getCubeSlotY(owner) { const m = metrics; return owner === BLACK ? m.frame + m.playH * 0.16 : owner === WHITE ? m.frame + m.playH * 0.84 : m.frame + m.playH * 0.5; }
    function canPlayerDoubleNow() { return game.useCube && game.phase === 'waitRoll' && game.turn === WHITE && game.cubeValue < 64 && (game.cubeOwner === 0 || game.cubeOwner === WHITE); }
    function drawDoublingCube(now) {
      if (!game.useCube) return;
      const m = metrics, cx = m.leftTrayX + m.leftTrayW / 2, size = Math.min(m.leftTrayW * 0.78, m.playH * 0.125), half = size / 2;
      let cy = getCubeSlotY(game.cubeOwner), lift = 0, val = game.cubeValue === 1 ? 64 : game.cubeValue;
      if (cubeAnim) {
        const rawT = (now - cubeAnim.start) / cubeAnim.dur;
        if (rawT >= 1) { const cb = cubeAnim.onDone; cubeAnim = null; if (cb) cb(); }
        else { cy = lerp(cubeAnim.sy, cubeAnim.ey, easeInOut(Math.max(0, rawT))); lift = Math.sin(rawT * Math.PI); val = cubeAnim.val; }
      }
      const eligible = canPlayerDoubleNow(), pulse = eligible ? 0.5 + 0.5 * Math.sin(now * 0.006) : 0;
      ctx.save(); ctx.translate(cx, cy); ctx.scale(1 + lift * 0.18, 1 + lift * 0.18);
      ctx.save(); ctx.translate(2 + lift * 7, 3 + lift * 10); roundRectPath(ctx, -half, -half, size, size, size * 0.2); ctx.fillStyle = 'rgba(0,0,0,' + (0.48 - lift * 0.15) + ')'; ctx.fill(); ctx.restore();
      const grad = ctx.createLinearGradient(-half, -half, half, half); grad.addColorStop(0, '#fff9ec'); grad.addColorStop(1, '#d8c29a');
      roundRectPath(ctx, -half, -half, size, size, size * 0.2); ctx.fillStyle = grad; ctx.fill();
      ctx.strokeStyle = eligible ? 'rgba(255,214,90,' + (0.6 + 0.4 * pulse) + ')' : '#9a7e53'; ctx.lineWidth = eligible ? 2.4 : 1.3; ctx.stroke();
      ctx.fillStyle = game.cubeValue === 1 ? '#5e3d1e' : '#8c2218'; ctx.font = '800 ' + Math.round(size * (val >= 16 ? 0.44 : 0.52)) + 'px Georgia, serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(val), 0, 1);
      if (eligible) { ctx.fillStyle = 'rgba(255,223,128,' + (0.7 + 0.3 * pulse) + ')'; ctx.font = '700 ' + Math.max(8, Math.round(size * 0.24)) + 'px sans-serif'; ctx.fillText('Double', 0, game.cubeOwner === WHITE ? -half - 9 : half + 10); }
      ctx.restore();
    }

    function drawDie(cx, cy, size, val, owner, opts = {}) {
      const lift = opts.lift || 0;
      ctx.save(); ctx.globalAlpha = opts.alpha ?? 1; ctx.translate(cx, cy); ctx.rotate(opts.angle || 0); ctx.scale(opts.scale || 1, opts.scale || 1);
      const half = size / 2, rad = size * 0.2;
      ctx.save(); ctx.translate(2 + lift * 8, 3 + lift * 12); roundRectPath(ctx, -half, -half, size, size, rad); ctx.fillStyle = 'rgba(0,0,0,' + (0.4 - lift * 0.14) + ')'; ctx.fill(); ctx.restore();
      const grad = ctx.createLinearGradient(-half, -half, half, half);
      if (owner === WHITE) { grad.addColorStop(0, '#fffcf5'); grad.addColorStop(1, '#dfd0b4'); } else { grad.addColorStop(0, '#442b20'); grad.addColorStop(1, '#1d110c'); }
      roundRectPath(ctx, -half, -half, size, size, rad); ctx.fillStyle = grad; ctx.fill();
      ctx.strokeStyle = owner === WHITE ? '#a9916b' : '#6b4a39'; ctx.lineWidth = 1.2; ctx.stroke();
      const pipMap = { 1:[[0,0]], 2:[[-1,-1],[1,1]], 3:[[-1,-1],[0,0],[1,1]], 4:[[-1,-1],[1,-1],[-1,1],[1,1]], 5:[[-1,-1],[1,-1],[0,0],[-1,1],[1,1]], 6:[[-1,-1],[1,-1],[-1,0],[1,0],[-1,1],[1,1]] };
      ctx.fillStyle = owner === WHITE ? (val === 1 ? '#8c2218' : '#261710') : '#f4e4c4';
      for (const [px, py] of (pipMap[val] || [])) { ctx.beginPath(); ctx.arc(px * size * 0.27, py * size * 0.27, size * 0.092, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }

    function getDiceLayout(owner) { const m = metrics, size = Math.min(m.colW * 0.84, m.playH * 0.11); return { size, cy: m.frame + m.playH * 0.5, centerX: owner === WHITE ? m.rightStart + m.colW * 3 : m.leftStart + m.colW * 3, gap: size * 1.32 }; }
    function drawStaticDiceSet(diceArr, usedArr, owner, baseAlpha = 1) {
      if (!diceArr || diceArr.length === 0) return;
      const dl = getDiceLayout(owner), count = diceArr.length, step = count === 4 ? dl.size * 1.15 : dl.gap, startX = dl.centerX - ((count - 1) * step) / 2;
      for (let i = 0; i < count; i++) drawDie(startX + i * step, dl.cy, dl.size * (count === 4 ? 0.9 : 1), diceArr[i], owner, { alpha: baseAlpha * ((usedArr && usedArr[i]) ? 0.36 : 1) });
    }

    function drawHighlights(now) {
      const m = metrics, pulse = 0.55 + 0.45 * Math.sin(now * 0.007);
      const drawGlow = (to, comb) => {
        if (to === 0) {
          const pH = m.playH * 0.455, py = m.frame + m.playH - pH;
          ctx.save(); ctx.strokeStyle = 'rgba(255,215,95,' + (0.55 + 0.4 * pulse) + ')'; ctx.fillStyle = 'rgba(255,215,95,' + (0.14 + 0.1 * pulse) + ')'; ctx.lineWidth = 3;
          ctx.fillRect(m.trayX + 2, py + 2, m.rightTrayW - 4, pH - 4); ctx.strokeRect(m.trayX + 2, py + 2, m.rightTrayW - 4, pH - 4); ctx.restore(); return;
        }
        const cx = getPointX(to), isTop = to >= 13, baseY = isTop ? m.frame : m.frame + m.playH, tipY = isTop ? m.frame + m.triH : m.frame + m.playH - m.triH, hw = m.colW * 0.44;
        ctx.save(); ctx.beginPath(); ctx.moveTo(cx - hw, baseY); ctx.lineTo(cx + hw, baseY); ctx.lineTo(cx, tipY); ctx.closePath();
        ctx.fillStyle = comb ? 'rgba(115,215,255,' + (0.22 + 0.16 * pulse) + ')' : 'rgba(255,215,95,' + (0.25 + 0.18 * pulse) + ')'; ctx.fill();
        ctx.strokeStyle = comb ? 'rgba(140,228,255,' + (0.7 + 0.3 * pulse) + ')' : 'rgba(255,220,110,' + (0.75 + 0.25 * pulse) + ')'; ctx.lineWidth = 2; ctx.stroke();
        const cnt = Math.max(0, game.state.board[to]), pos = getCheckerPos(to, cnt, cnt + 1, WHITE);
        ctx.beginPath(); ctx.arc(pos.x, pos.y, m.radius * 0.44, 0, Math.PI * 2); ctx.fillStyle = comb ? 'rgba(130,225,255,0.85)' : 'rgba(255,225,115,0.9)'; ctx.fill(); ctx.restore();
      };
      for (const to of game.validTargets.singleByTo.keys()) drawGlow(to, false);
      for (const to of game.validTargets.combinedByTo.keys()) drawGlow(to, true);
    }

    function drawScene(now = performance.now()) {
      rafId = null;
      if (!metrics) return;
      const m = metrics;
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.drawImage(boardCache, 0, 0); ctx.scale(m.dpr, m.dpr);
      let keep = false;

      if (game.phase === 'confirmTurn' && game.autoConfirm && game.confirmDeadline > 0) {
        const remMs = Math.max(0, game.confirmDeadline - now);
        ui.mainProgress.style.width = Math.min(100, (1 - remMs / 4000) * 100) + '%';
        ui.mainLabel.textContent = 'OK (' + Math.ceil(remMs / 1000) + 's)';
        if (remMs <= 0) confirmPlayerTurn(); else keep = true;
      }

      if (game.phase === 'playerMove' && game.selectedFrom !== null) { drawHighlights(now); keep = true; }
      if (canPlayerDoubleNow() || cubeAnim) keep = true;
      drawDoublingCube(now);
      drawBorneOffTray(WHITE, game.state.off[WHITE]); drawBorneOffTray(BLACK, game.state.off[BLACK]);

      for (let p = 1; p <= 24; p++) {
        const val = game.state.board[p]; if (val === 0) continue;
        const player = val > 0 ? WHITE : BLACK, count = Math.abs(val);
        const drawCount = (game.drag && game.drag.active && game.drag.from === p) ? count - 1 : count;
        for (let i = 0; i < drawCount; i++) {
          const pos = getCheckerPos(p, i, count, player), isTop = i === count - 1, opts = {};
          if (isTop && count > 5) opts.badge = count;
          if (isTop && game.phase === 'playerMove' && player === WHITE) { if (game.selectedFrom === p) opts.selected = true; else if (game.movableSources.has(p)) opts.movable = true; }
          drawChecker(pos.x, pos.y, player, opts);
        }
      }

      for (const player of [WHITE, BLACK]) {
        const count = game.state.bar[player], barFrom = player === WHITE ? 25 : 0;
        const drawCount = (game.drag && game.drag.active && game.drag.from === barFrom && player === WHITE) ? count - 1 : count;
        for (let i = 0; i < drawCount; i++) {
          const pos = getCheckerPos('bar', i, count, player), isTop = i === count - 1, opts = {};
          if (isTop && count > 3) opts.badge = count;
          if (isTop && game.phase === 'playerMove' && player === WHITE) { if (game.selectedFrom === 25) opts.selected = true; else if (game.movableSources.has(25)) opts.movable = true; }
          drawChecker(pos.x, pos.y, player, opts);
        }
      }

      if (game.drag && game.drag.active) drawChecker(game.drag.curX, game.drag.curY, WHITE, { scale: 1.16, lift: 0.9, selected: true });

      for (let i = stoneAnims.length - 1; i >= 0; i--) {
        const a = stoneAnims[i], rawT = (now - a.start) / a.dur;
        if (rawT >= 1) { stoneAnims.splice(i, 1); keep = true; if (a.onLand) a.onLand(); continue; }
        keep = true; const t = Math.max(0, rawT); let x, y;
        if (a.mx !== undefined) { const st = easeInOut(t < 0.5 ? t * 2 : (t - 0.5) * 2); x = t < 0.5 ? lerp(a.sx, a.mx, st) : lerp(a.mx, a.ex, st); y = t < 0.5 ? lerp(a.sy, a.my, st) : lerp(a.my, a.ey, st); }
        else { const st = easeInOut(t); x = lerp(a.sx, a.ex, st); y = lerp(a.sy, a.ey, st); }
        const z = Math.sin(t * Math.PI); drawChecker(x, y, a.player, { scale: 1 + z * 0.16, lift: z });
      }

      if (diceAnim) {
        const rawT = (now - diceAnim.start) / diceAnim.dur;
        if (rawT >= 1) { const cb = diceAnim.onDone; diceAnim = null; keep = true; if (cb) cb(); }
        else {
          keep = true; const t = Math.max(0, rawT), ease = 1 - Math.pow(1 - t, 3), bounce = Math.abs(Math.sin(t * Math.PI * 2.4)) * (1 - t);
          for (const d of diceAnim.items) {
            drawDie(lerp(d.sx, d.ex, ease), lerp(d.sy, d.ey, ease), d.size, t < 0.58 ? ((Math.floor(now / 55) + d.seed) % 6) + 1 : d.val, d.owner, { angle: lerp(d.sa, d.ea, ease), scale: 1 + bounce * 0.35, lift: bounce });
          }
        }
      } else if (game.phase === 'opening' && (game.openingDice.white || game.openingDice.black)) {
        if (game.openingDice.white) { const dl = getDiceLayout(WHITE); drawDie(dl.centerX, dl.cy, dl.size, game.openingDice.white, WHITE); }
        if (game.openingDice.black) { const dl = getDiceLayout(BLACK); drawDie(dl.centerX, dl.cy, dl.size, game.openingDice.black, BLACK); }
      } else if (game.phase === 'waitRoll' && game.turn === WHITE) {
        if (game.lastBlackDice.length > 0) drawStaticDiceSet(game.lastBlackDice, null, BLACK, 0.45);
        const dl = getDiceLayout(WHITE);
        ctx.save(); ctx.fillStyle = 'rgba(42,20,9,0.82)'; ctx.strokeStyle = 'rgba(216,169,86,0.88)'; ctx.lineWidth = 1.5;
        roundRectPath(ctx, dl.centerX - dl.size * 1.55, dl.cy - dl.size * 0.52, dl.size * 3.1, dl.size * 1.04, dl.size * 0.52); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#f6ecda'; ctx.font = '700 ' + Math.max(11, Math.round(dl.size * 0.35)) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('Tap to Roll', dl.centerX, dl.cy + 0.5); ctx.restore();
      } else if (game.dice.length > 0) {
        drawStaticDiceSet(game.dice, game.diceUsed, game.turn, 1);
      }

      ctx.restore();
      if (keep) rafId = requestAnimationFrame(drawScene);
    }

    function requestDraw() { if (!rafId) rafId = requestAnimationFrame(drawScene); }
    function lerp(a, b, t) { return a + (b - a) * t; }
    function easeInOut(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
    function rollDieVal() { return Math.floor(Math.random() * 6) + 1; }

    const ui = {
      turnDot: document.getElementById('turnDot'), turnLabel: document.getElementById('turnLabel'),
      pipDisplay: document.getElementById('pipDisplay'), cubeBadge: document.getElementById('cubeBadge'),
      btnMain: document.getElementById('btnMain'), mainIco: document.getElementById('mainIco'),
      mainLabel: document.getElementById('mainLabel'), mainProgress: document.getElementById('mainProgress'),
      btnUndo: document.getElementById('btnUndo'), levelBadge: document.getElementById('levelBadge'),
      soundIco: document.getElementById('soundIco'), toast: document.getElementById('toast')
    };

    let toastTimer = null;
    function showToast(msg, ms = 1600) { ui.toast.textContent = msg; ui.toast.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => ui.toast.classList.remove('show'), ms); }
    function clearConfirmTimer() { game.confirmDeadline = 0; ui.mainProgress.style.width = '0%'; }

    function updateHUD() {
      ui.pipDisplay.style.display = game.showPips ? 'block' : 'none';
      ui.pipDisplay.textContent = 'You ' + calcPips(game.state, WHITE) + ' · CPU ' + calcPips(game.state, BLACK);
      ui.cubeBadge.style.display = (game.useCube && game.cubeValue > 1) ? 'block' : 'none';
      ui.cubeBadge.textContent = 'Stake ' + game.cubeValue + '×';
      ui.turnDot.className = 'turn-stone ' + (game.turn === WHITE ? 'white' : 'black');
      ui.turnLabel.textContent = game.phase === 'opening' ? 'Opening' : game.phase === 'gameOver' ? 'Finished' : game.phase === 'autoComplete' ? 'Finishing' : (game.turn === WHITE ? 'Your Turn' : 'Computer');
      ui.btnMain.className = 'btn'; ui.mainProgress.style.width = '0%';
      if (game.phase === 'gameOver') { ui.btnMain.classList.add('replay-mode', 'pulse'); ui.btnMain.disabled = false; ui.mainIco.textContent = '↻'; ui.mainLabel.textContent = 'Replay'; }
      else if (game.phase === 'confirmTurn') { ui.btnMain.classList.add('confirm-mode', 'pulse'); ui.btnMain.disabled = false; ui.mainIco.textContent = '✓'; if (!game.autoConfirm || game.confirmDeadline <= 0) ui.mainLabel.textContent = 'Confirm'; }
      else { const canRoll = game.phase === 'waitRoll' && game.turn === WHITE; ui.btnMain.classList.add('primary'); if (canRoll) ui.btnMain.classList.add('pulse'); ui.btnMain.disabled = !canRoll; ui.mainIco.textContent = '🎲'; ui.mainLabel.textContent = 'Roll'; }
      ui.btnUndo.disabled = !((game.phase === 'playerMove' || game.phase === 'confirmTurn') && game.history.length > 0);
      ui.levelBadge.textContent = game.level.charAt(0).toUpperCase() + game.level.slice(1);
    }

    function animateDiceRoll(items, panCenter, onDone) { SoundFX.playDiceRoll(panCenter); diceAnim = { start: performance.now(), dur: 540, items, onDone }; requestDraw(); }

    function startNewGame() {
      clearConfirmTimer(); stoneAnims = []; diceAnim = null; cubeAnim = null;
      game.state = createInitialState(); game.cubeValue = 1; game.cubeOwner = 0; game.dice = []; game.diceUsed = []; game.lastBlackDice = [];
      game.history = []; game.selectedFrom = null; game.validTargets = { singleByTo: new Map(), combinedByTo: new Map() }; game.movableSources.clear();
      game.openingDice = { white: null, black: null }; game.phase = 'opening'; game.turn = WHITE;
      updateHUD(); requestDraw(); runOpeningRoll();
    }

    function runOpeningRoll() {
      const wDie = rollDieVal(), bDie = rollDieVal(), dlW = getDiceLayout(WHITE), dlB = getDiceLayout(BLACK);
      game.openingDice = { white: wDie, black: bDie };
      animateDiceRoll([
        { val: wDie, owner: WHITE, size: dlW.size, sx: dlW.centerX + 70, sy: dlW.cy - 60, ex: dlW.centerX, ey: dlW.cy, sa: -1.4, ea: 0.08, seed: 1 },
        { val: bDie, owner: BLACK, size: dlB.size, sx: dlB.centerX - 70, sy: dlB.cy + 60, ex: dlB.centerX, ey: dlB.cy, sa: 1.5, ea: -0.06, seed: 4 }
      ], 0, () => {
        if (wDie === bDie) { showToast('Tie (' + wDie + '-' + bDie + ') — re-rolling...', 900); requestDraw(); setTimeout(() => { if (game.phase === 'opening') runOpeningRoll(); }, 850); return; }
        const first = wDie > bDie ? WHITE : BLACK;
        game.turn = first; game.dice = [wDie, bDie]; game.diceUsed = [false, false]; game.openingDice = { white: null, black: null };
        showToast(first === WHITE ? 'You rolled ' + wDie + ' vs ' + bDie + ' — You go first' : 'CPU rolled ' + bDie + ' vs ' + wDie + ' — CPU goes first', 1600);
        if (first === WHITE) beginPlayerMovePhase(); else beginAITurn();
      });
    }

    function offerPlayerDouble() {
      if (!canPlayerDoubleNow()) return;
      game.phase = 'doubleWait'; SoundFX.playCube(); const nextVal = game.cubeValue * 2; showToast('Doubling to ' + nextVal + '×...', 1100);
      setTimeout(() => {
        if (game.phase !== 'doubleWait') return;
        if (aiShouldAcceptDouble(game.state, game.level)) {
          const sy = getCubeSlotY(game.cubeOwner), ey = getCubeSlotY(BLACK);
          game.cubeValue = nextVal; game.cubeOwner = BLACK;
          cubeAnim = { start: performance.now(), dur: 380, sy, ey, val: nextVal, onDone: () => { SoundFX.playCube(); showToast('Computer takes ' + nextVal + '× — Roll your dice', 1500); game.phase = 'waitRoll'; updateHUD(); requestDraw(); } };
          updateHUD(); requestDraw();
        } else endGameByDrop(WHITE);
      }, 650);
    }

    function beginPlayerRoll() {
      if (game.phase !== 'waitRoll' || game.turn !== WHITE) return;
      game.phase = 'rolling'; updateHUD();
      const d1 = rollDieVal(), d2 = rollDieVal();
      game.dice = d1 === d2 ? [d1,d1,d1,d1] : [d1,d2]; game.diceUsed = game.dice.map(() => false); game.history = [];
      const dl = getDiceLayout(WHITE), count = game.dice.length, step = count === 4 ? dl.size * 1.15 : dl.gap, startX = dl.centerX - ((count - 1) * step) / 2;
      animateDiceRoll(game.dice.map((val, i) => ({ val, owner: WHITE, size: dl.size * (count === 4 ? 0.9 : 1), sx: metrics.barX + metrics.barW / 2 + 25, sy: dl.cy + (i % 2 === 0 ? -50 : 50), ex: startX + i * step, ey: dl.cy, sa: i % 2 === 0 ? -2.2 : 2.1, ea: (Math.random() - 0.5) * 0.16, seed: i * 3 + 1 })), 0.35, () => beginPlayerMovePhase());
    }

    function getRemainingDice() { const rem = []; for (let i = 0; i < game.dice.length; i++) if (!game.diceUsed[i]) rem.push(game.dice[i]); return rem; }
    function beginPlayerMovePhase() {
      clearConfirmTimer();
      const valid = getValidFirstMoves(game.state, WHITE, getRemainingDice());
      if (valid.length === 0) {
        game.movableSources.clear(); game.selectedFrom = null; game.validTargets = { singleByTo: new Map(), combinedByTo: new Map() };
        if (game.history.length === 0) { game.phase = 'animating'; updateHUD(); requestDraw(); SoundFX.playBlocked(); showToast('No legal moves available', 1100); setTimeout(() => { if (game.phase !== 'gameOver') startAITurnPrep(); }, 1150); return; }
        if (game.trialConfirm) enterConfirmTurnPhase(); else confirmPlayerTurn();
        return;
      }
      game.phase = 'playerMove'; game.movableSources = new Set(valid.map(m => m.from));
      if (game.selectedFrom !== null && !game.movableSources.has(game.selectedFrom)) game.selectedFrom = null;
      refreshTargetsForSelection(); updateHUD(); requestDraw();
    }

    function enterConfirmTurnPhase() {
      game.phase = 'confirmTurn'; game.selectedFrom = null; game.movableSources.clear(); game.validTargets = { singleByTo: new Map(), combinedByTo: new Map() };
      game.confirmDeadline = game.autoConfirm ? performance.now() + 4000 : 0; updateHUD(); requestDraw();
    }
    function confirmPlayerTurn() {
      if (game.phase !== 'confirmTurn' && game.phase !== 'playerMove' && game.phase !== 'animating') return;
      clearConfirmTimer(); if (checkGameOver()) return;
      const autoW = getGuaranteedAutoWinner(game.state); if (autoW) { startAutoCompleteEnding(autoW); return; }
      startAITurnPrep();
    }
    function refreshTargetsForSelection() { game.validTargets = game.selectedFrom === null ? { singleByTo: new Map(), combinedByTo: new Map() } : getTargetOptionsForSource(game.state, WHITE, getRemainingDice(), game.selectedFrom); }
    function markDieUsed(val) { for (let i = 0; i < game.dice.length; i++) if (!game.diceUsed[i] && game.dice[i] === val) { game.diceUsed[i] = true; return; } }
    function launchHitStone(hitPlayer, fromPoint, prevBar) { const sp = getCheckerPos(fromPoint, 0, 1, hitPlayer), ep = getCheckerPos('bar', prevBar, prevBar + 1, hitPlayer); stoneAnims.push({ player: hitPlayer, sx: sp.x, sy: sp.y, ex: ep.x, ey: ep.y, start: performance.now(), dur: 250 }); requestDraw(); }

    function executePlayerMoveSequence(seq, fromDrag = false) {
      clearConfirmTimer(); game.phase = 'animating'; game.selectedFrom = null; game.validTargets = { singleByTo: new Map(), combinedByTo: new Map() }; game.movableSources.clear(); updateHUD();
      game.history.push({ state: cloneState(game.state), diceUsed: game.diceUsed.slice() });
      if (seq.length === 1) {
        const m = seq[0], cntStart = m.isEnter ? game.state.bar[WHITE] : game.state.board[m.from];
        const sp = getCheckerPos(m.isEnter ? 'bar' : m.from, Math.max(0, cntStart - 1), cntStart, WHITE);
        const endCnt = m.isBearOff ? 0 : Math.max(0, game.state.board[m.to]), ep = getCheckerPos(m.isBearOff ? 'off' : m.to, endCnt, endCnt + 1, WHITE);
        const prevB = game.state.bar[BLACK]; game.state = applySingleMove(game.state, WHITE, m); markDieUsed(m.die);
        const onLand = () => { SoundFX.playClack(m.isHit); if (m.isBearOff) SoundFX.playBearOff(); if (m.isHit) launchHitStone(BLACK, m.to, prevB); afterPlayerStep(); };
        if (fromDrag) onLand(); else { stoneAnims.push({ player: WHITE, sx: sp.x, sy: sp.y, ex: ep.x, ey: ep.y, start: performance.now(), dur: 230, onLand }); requestDraw(); }
      } else {
        const [m1, m2] = seq, cntStart = m1.isEnter ? game.state.bar[WHITE] : game.state.board[m1.from];
        const sp = getCheckerPos(m1.isEnter ? 'bar' : m1.from, Math.max(0, cntStart - 1), cntStart, WHITE);
        const midCnt = Math.max(0, game.state.board[m1.to]), mp = getCheckerPos(m1.to, midCnt, midCnt + 1, WHITE);
        const pB1 = game.state.bar[BLACK]; game.state = applySingleMove(game.state, WHITE, m1); markDieUsed(m1.die);
        const endCnt = m2.isBearOff ? 0 : Math.max(0, game.state.board[m2.to]), ep = getCheckerPos(m2.isBearOff ? 'off' : m2.to, endCnt, endCnt + 1, WHITE);
        const pB2 = game.state.bar[BLACK]; game.state = applySingleMove(game.state, WHITE, m2); markDieUsed(m2.die);
        stoneAnims.push({ player: WHITE, sx: sp.x, sy: sp.y, mx: mp.x, my: mp.y, ex: ep.x, ey: ep.y, start: performance.now(), dur: 360, onLand: () => { SoundFX.playClack(m1.isHit || m2.isHit); if (m2.isBearOff) SoundFX.playBearOff(); if (m1.isHit) launchHitStone(BLACK, m1.to, pB1); if (m2.isHit) launchHitStone(BLACK, m2.to, pB2); afterPlayerStep(); } });
        requestDraw();
      }
    }

    function afterPlayerStep() {
      updateHUD(); if (checkGameOver()) return;
      if (getRemainingDice().length === 0) { if (game.trialConfirm) enterConfirmTurnPhase(); else setTimeout(() => { if (game.phase !== 'gameOver') confirmPlayerTurn(); }, 260); }
      else beginPlayerMovePhase();
    }

    function undoLastStep() {
      if ((game.phase !== 'playerMove' && game.phase !== 'confirmTurn') || game.history.length === 0) return;
      clearConfirmTimer(); const snap = game.history.pop(); game.state = snap.state; game.diceUsed = snap.diceUsed; game.selectedFrom = null;
      SoundFX.playPickup(); beginPlayerMovePhase();
    }

    function startAITurnPrep() {
      game.turn = BLACK; game.history = []; game.selectedFrom = null; game.movableSources.clear();
      if (!hasAnyLegalMoveForAnyRoll(game.state, BLACK)) {
        game.phase = 'animating'; game.dice = []; game.diceUsed = []; updateHUD(); requestDraw(); SoundFX.playBlocked();
        showToast('Computer cannot move — turn skipped', 1400);
        setTimeout(() => { if (game.phase !== 'gameOver') passTurnToPlayer(); }, 1450); return;
      }
      if (game.useCube && game.cubeValue < 64 && (game.cubeOwner === 0 || game.cubeOwner === BLACK) && aiShouldOfferDouble(game.state, game.level)) {
        game.phase = 'doubleWait'; updateHUD(); requestDraw(); SoundFX.playCube();
        const nv = game.cubeValue * 2;
        document.getElementById('doubleMsg').innerHTML = 'The computer offers to double the stakes to <strong>' + nv + '×</strong>.';
        document.getElementById('doubleNewVal').textContent = String(nv);
        document.getElementById('doubleModal').classList.add('open'); return;
      }
      startAITurnRoll();
    }

    function startAITurnRoll() {
      game.phase = 'rolling'; updateHUD();
      const d1 = rollDieVal(), d2 = rollDieVal(); game.dice = d1 === d2 ? [d1,d1,d1,d1] : [d1,d2]; game.diceUsed = game.dice.map(() => false);
      const dl = getDiceLayout(BLACK), count = game.dice.length, step = count === 4 ? dl.size * 1.15 : dl.gap, startX = dl.centerX - ((count - 1) * step) / 2;
      animateDiceRoll(game.dice.map((val, i) => ({ val, owner: BLACK, size: dl.size * (count === 4 ? 0.9 : 1), sx: metrics.barX + metrics.barW / 2 - 25, sy: dl.cy + (i % 2 === 0 ? -50 : 50), ex: startX + i * step, ey: dl.cy, sa: i % 2 === 0 ? 2.1 : -2.1, ea: (Math.random() - 0.5) * 0.16, seed: i * 2 + 2 })), -0.35, () => beginAITurn());
    }

    function beginAITurn() {
      game.phase = 'aiThink'; updateHUD(); requestDraw();
      setTimeout(() => {
        const chosen = chooseAITurn(game.state, game.dice, game.level);
        if (chosen.moves.length === 0) { SoundFX.playBlocked(); showToast('Computer has no legal moves', 1100); game.lastBlackDice = game.dice.slice(); setTimeout(() => passTurnToPlayer(), 1150); return; }
        playAIMovesSequentially(chosen.moves, 0);
      }, 120);
    }

    function playAIMovesSequentially(moves, idx) {
      if (idx >= moves.length) {
        game.lastBlackDice = game.dice.slice(); if (checkGameOver()) return;
        const autoW = getGuaranteedAutoWinner(game.state); if (autoW) { startAutoCompleteEnding(autoW); return; }
        setTimeout(() => passTurnToPlayer(), 260); return;
      }
      const m = moves[idx], srcCnt = m.isEnter ? game.state.bar[BLACK] : Math.abs(game.state.board[m.from]);
      const sp = getCheckerPos(m.isEnter ? 'bar' : m.from, Math.max(0, srcCnt - 1), srcCnt, BLACK);
      const dstCnt = m.isBearOff ? 0 : Math.max(0, -game.state.board[m.to]), ep = getCheckerPos(m.isBearOff ? 'off' : m.to, dstCnt, dstCnt + 1, BLACK);
      const prevW = game.state.bar[WHITE]; game.state = applySingleMove(game.state, BLACK, m); markDieUsed(m.die); updateHUD();
      stoneAnims.push({ player: BLACK, sx: sp.x, sy: sp.y, ex: ep.x, ey: ep.y, start: performance.now(), dur: 280, onLand: () => { SoundFX.playClack(m.isHit); if (m.isBearOff) SoundFX.playBearOff(); if (m.isHit) launchHitStone(WHITE, m.to, prevW); if (checkGameOver()) return; setTimeout(() => playAIMovesSequentially(moves, idx + 1), 140); } });
      requestDraw();
    }

    function passTurnToPlayer() {
      game.turn = WHITE; game.dice = []; game.diceUsed = [];
      if (!hasAnyLegalMoveForAnyRoll(game.state, WHITE)) {
        game.phase = 'animating'; updateHUD(); requestDraw(); SoundFX.playBlocked(); showToast('You are closed out — turn skipped', 1400);
        setTimeout(() => { if (game.phase !== 'gameOver') startAITurnPrep(); }, 1450); return;
      }
      game.phase = 'waitRoll'; updateHUD(); requestDraw();
      if (game.autoRoll) setTimeout(() => { if (game.phase === 'waitRoll' && game.turn === WHITE) beginPlayerRoll(); }, 260);
    }

    function startAutoCompleteEnding(winner) {
      game.phase = 'autoComplete'; game.turn = winner; game.dice = []; game.diceUsed = []; updateHUD(); requestDraw();
      showToast('Victory decided — auto-completing!', 1600); setTimeout(() => stepAutoComplete(winner), 550);
    }
    function stepAutoComplete(winner) {
      if (game.phase !== 'autoComplete') return;
      if (game.state.off[winner] >= 15) { checkGameOver(); return; }
      const d1 = rollDieVal(), d2 = rollDieVal(), pool = d1 === d2 ? [d1,d1,d1,d1] : [d1,d2];
      game.dice = pool.slice(); game.diceUsed = pool.map(() => false);
      const ends = getUniqueEndTurns(game.state, winner, pool);
      let best = ends[0], bestSc = -Infinity;
      for (const e of ends) { const sc = e.state.off[winner] * 200 - calcPips(e.state, winner); if (sc > bestSc) { bestSc = sc; best = e; } }
      SoundFX.playDiceRoll(winner === WHITE ? 0.35 : -0.35);
      animateAutoMoves(winner, best.moves, 0);
    }
    function animateAutoMoves(winner, moves, idx) {
      if (idx >= moves.length || game.state.off[winner] >= 15) { if (game.state.off[winner] >= 15) checkGameOver(); else setTimeout(() => stepAutoComplete(winner), 120); return; }
      const m = moves[idx], srcCnt = m.isEnter ? game.state.bar[winner] : Math.abs(game.state.board[m.from]);
      const sp = getCheckerPos(m.isEnter ? 'bar' : m.from, Math.max(0, srcCnt - 1), srcCnt, winner);
      const dstCnt = m.isBearOff ? 0 : Math.abs(game.state.board[m.to]), ep = getCheckerPos(m.isBearOff ? 'off' : m.to, dstCnt, dstCnt + 1, winner);
      game.state = applySingleMove(game.state, winner, m); markDieUsed(m.die); updateHUD();
      stoneAnims.push({ player: winner, sx: sp.x, sy: sp.y, ex: ep.x, ey: ep.y, start: performance.now(), dur: 155, onLand: () => { if (m.isBearOff) SoundFX.playBearOff(); else SoundFX.playClack(false); animateAutoMoves(winner, moves, idx + 1); } });
      requestDraw();
    }

    function endGameByDrop(winner) {
      clearConfirmTimer(); game.phase = 'gameOver'; updateHUD(); requestDraw(); SoundFX.playChime(winner === WHITE);
      document.getElementById('winTitle').textContent = winner === WHITE ? 'You Win!' : 'Computer Wins';
      document.getElementById('winSubtitle').textContent = (winner === WHITE ? 'Computer' : 'You') + ' dropped the double · Won ' + game.cubeValue + '× stake';
      document.getElementById('gameOverModal').classList.add('open');
    }
    function checkGameOver() {
      const winner = game.state.off[WHITE] === 15 ? WHITE : (game.state.off[BLACK] === 15 ? BLACK : 0);
      if (!winner) return false;
      clearConfirmTimer(); game.phase = 'gameOver'; updateHUD(); requestDraw();
      const loser = -winner; let mult = 1, wt = 'Standard Win';
      if (game.state.off[loser] === 0) {
        mult = 2; wt = 'Gammon!'; let hasBack = game.state.bar[loser] > 0;
        if (!hasBack) { if (winner === WHITE) { for (let p = 1; p <= 6; p++) if (game.state.board[p] < 0) hasBack = true; } else { for (let p = 19; p <= 24; p++) if (game.state.board[p] > 0) hasBack = true; } }
        if (hasBack) { mult = 3; wt = 'Backgammon!'; }
      }
      const pts = mult * game.cubeValue;
      SoundFX.playChime(winner === WHITE);
      document.getElementById('winTitle').textContent = winner === WHITE ? 'You Win!' : 'Computer Wins';
      document.getElementById('winSubtitle').textContent = wt + (game.useCube ? ' · ' + pts + ' pt' + (pts > 1 ? 's' : '') + ' (' + mult + '× × ' + game.cubeValue + ' cube)' : '') + ' · Pips — You: ' + calcPips(game.state, WHITE) + ', CPU: ' + calcPips(game.state, BLACK);
      document.getElementById('gameOverModal').classList.add('open');
      return true;
    }

    function canvasCoords(evt) { const r = canvas.getBoundingClientRect(); return { x: evt.clientX - r.left, y: evt.clientY - r.top }; }
    function hitTestBoard(x, y) {
      const m = metrics;
      if (x >= m.leftTrayX && x <= m.leftTrayX + m.leftTrayW && y >= m.frame && y <= m.frame + m.playH) return { type: 'cube' };
      const pH = m.playH * 0.455;
      if (x >= m.trayX && x <= m.trayX + m.rightTrayW && y >= m.frame + m.playH - pH && y <= m.frame + m.playH) return { type: 'bearOff' };
      const dl = getDiceLayout(WHITE);
      if (x >= m.rightStart && x <= m.rightWallX && y >= dl.cy - dl.size && y <= dl.cy + dl.size) return { type: 'diceArea' };
      if (x >= m.barX && x <= m.barX + m.barW && y >= m.frame && y <= m.frame + m.playH) return { type: 'point', point: 25 };
      if (y < m.frame || y > m.frame + m.playH) return null;
      const isTop = y < m.frame + m.playH * 0.5;
      if (x >= m.leftStart && x < m.leftStart + 6 * m.colW) return { type: 'point', point: isTop ? 13 + Math.floor((x - m.leftStart) / m.colW) : 12 - Math.floor((x - m.leftStart) / m.colW) };
      if (x >= m.rightStart && x < m.rightStart + 6 * m.colW) return { type: 'point', point: isTop ? 19 + Math.floor((x - m.rightStart) / m.colW) : 6 - Math.floor((x - m.rightStart) / m.colW) };
      return null;
    }

    canvas.addEventListener('pointerdown', (e) => {
      SoundFX.unlock(); if (!metrics) return;
      const { x, y } = canvasCoords(e), hit = hitTestBoard(x, y);
      if (hit && hit.type === 'cube' && canPlayerDoubleNow()) { offerPlayerDouble(); return; }
      if (game.phase === 'waitRoll' && game.turn === WHITE) { beginPlayerRoll(); return; }
      if (game.phase !== 'playerMove') return;
      if (hit && hit.type === 'diceArea' && game.selectedFrom === null && game.dice.length === 2 && !game.diceUsed[0] && !game.diceUsed[1] && game.dice[0] !== game.dice[1]) {
        [game.dice[0], game.dice[1]] = [game.dice[1], game.dice[0]]; SoundFX.playPickup(); requestDraw(); return;
      }
      if (hit && hit.type === 'point' && game.movableSources.has(hit.point)) {
        canvas.setPointerCapture(e.pointerId);
        game.drag = { pointerId: e.pointerId, from: hit.point, startX: x, startY: y, curX: x, curY: y, active: false, wasAlreadySelected: game.selectedFrom === hit.point };
      }
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!game.drag || e.pointerId !== game.drag.pointerId) return;
      const { x, y } = canvasCoords(e);
      if (!game.drag.active && Math.hypot(x - game.drag.startX, y - game.drag.startY) > 10) { game.drag.active = true; game.selectedFrom = game.drag.from; refreshTargetsForSelection(); SoundFX.playPickup(); }
      if (game.drag.active) { game.drag.curX = x; game.drag.curY = y; requestDraw(); }
    });
    canvas.addEventListener('pointerup', (e) => {
      if (game.phase !== 'playerMove') { game.drag = null; return; }
      const { x, y } = canvasCoords(e), hit = hitTestBoard(x, y);
      if (game.drag && game.drag.active) {
        game.drag = null;
        if (hit) {
          const target = hit.type === 'bearOff' ? 0 : (hit.type === 'point' ? hit.point : null);
          if (target !== null) {
            if (game.validTargets.singleByTo.has(target)) { executePlayerMoveSequence([game.validTargets.singleByTo.get(target)], true); return; }
            if (game.validTargets.combinedByTo.has(target)) { executePlayerMoveSequence(game.validTargets.combinedByTo.get(target), true); return; }
          }
        }
        SoundFX.playBlocked(); requestDraw(); return;
      }
      const wasSame = game.drag && game.drag.wasAlreadySelected; game.drag = null;
      const target = hit ? (hit.type === 'bearOff' ? 0 : (hit.type === 'point' ? hit.point : null)) : null;
      if (target === null) { game.selectedFrom = null; refreshTargetsForSelection(); requestDraw(); return; }
      if (game.selectedFrom !== null) {
        if (game.validTargets.singleByTo.has(target)) { executePlayerMoveSequence([game.validTargets.singleByTo.get(target)], false); return; }
        if (game.validTargets.combinedByTo.has(target)) { executePlayerMoveSequence(game.validTargets.combinedByTo.get(target), false); return; }
      }
      if (game.movableSources.has(target)) { game.selectedFrom = wasSame ? null : target; if (!wasSame) SoundFX.playPickup(); refreshTargetsForSelection(); requestDraw(); return; }
      if (game.selectedFrom !== null) { game.selectedFrom = null; refreshTargetsForSelection(); requestDraw(); }
    });
    canvas.addEventListener('pointercancel', () => { game.drag = null; requestDraw(); });

    document.getElementById('btnMain').addEventListener('click', () => {
      SoundFX.unlock();
      if (game.phase === 'gameOver') { document.getElementById('gameOverModal').classList.remove('open'); startNewGame(); }
      else if (game.phase === 'confirmTurn') confirmPlayerTurn();
      else if (game.phase === 'waitRoll' && game.turn === WHITE) beginPlayerRoll();
    });
    document.getElementById('btnUndo').addEventListener('click', () => { SoundFX.unlock(); undoLastStep(); });

    const settingsModal = document.getElementById('settingsModal'), helpModal = document.getElementById('helpModal'), gameOverModal = document.getElementById('gameOverModal'), doubleModal = document.getElementById('doubleModal');
    let pendingLevel = game.level;
    function syncSettingsUI() {
      document.querySelectorAll('#levelSelector .level-btn').forEach(btn => btn.classList.toggle('active', btn.dataset.level === pendingLevel));
      document.getElementById('togCube').classList.toggle('on', game.useCube);
      document.getElementById('togTrialConfirm').classList.toggle('on', game.trialConfirm);
      document.getElementById('togAutoConfirm').classList.toggle('on', game.autoConfirm);
      document.getElementById('togAutoRoll').classList.toggle('on', game.autoRoll);
      document.getElementById('togShowPips').classList.toggle('on', game.showPips);
      const pct = Math.round(SoundFX.volume * 100);
      document.getElementById('volSlider').value = pct; document.getElementById('volLabel').textContent = pct + '%';
      ui.soundIco.textContent = (SoundFX.enabled && SoundFX.volume > 0) ? '🔊' : '🔇';
    }
    document.getElementById('btnSettings').addEventListener('click', () => { if (game.phase === 'confirmTurn') clearConfirmTimer(); pendingLevel = game.level; syncSettingsUI(); settingsModal.classList.add('open'); });
    document.getElementById('levelSelector').addEventListener('click', (e) => { const b = e.target.closest('.level-btn'); if (!b) return; pendingLevel = b.dataset.level; game.level = pendingLevel; syncSettingsUI(); updateHUD(); });
    document.getElementById('togCube').addEventListener('click', () => { game.useCube = !game.useCube; syncSettingsUI(); updateHUD(); requestDraw(); });
    document.getElementById('togTrialConfirm').addEventListener('click', () => { game.trialConfirm = !game.trialConfirm; syncSettingsUI(); });
    document.getElementById('togAutoConfirm').addEventListener('click', () => { game.autoConfirm = !game.autoConfirm; syncSettingsUI(); });
    document.getElementById('togAutoRoll').addEventListener('click', () => { game.autoRoll = !game.autoRoll; syncSettingsUI(); });
    document.getElementById('togShowPips').addEventListener('click', () => { game.showPips = !game.showPips; syncSettingsUI(); updateHUD(); });
    document.getElementById('volSlider').addEventListener('input', (e) => { const v = Number(e.target.value) / 100; SoundFX.volume = v; if (v > 0) SoundFX.enabled = true; SoundFX.unlock(); SoundFX.syncGain(); syncSettingsUI(); });
    document.getElementById('volSlider').addEventListener('change', () => { if (SoundFX.enabled && SoundFX.volume > 0) SoundFX.playClack(false); });
    document.getElementById('btnSound').addEventListener('click', () => { SoundFX.enabled = !SoundFX.enabled; if (SoundFX.enabled) SoundFX.unlock(); SoundFX.syncGain(); syncSettingsUI(); });
    document.getElementById('btnCloseSettings').addEventListener('click', () => { settingsModal.classList.remove('open'); if (game.phase === 'confirmTurn' && game.autoConfirm) { game.confirmDeadline = performance.now() + 4000; requestDraw(); } });
    document.getElementById('btnNewGameConfirm').addEventListener('click', () => { game.level = pendingLevel; settingsModal.classList.remove('open'); startNewGame(); });
    document.getElementById('btnAcceptDouble').addEventListener('click', () => {
      doubleModal.classList.remove('open'); const sy = getCubeSlotY(game.cubeOwner), ey = getCubeSlotY(WHITE), nv = game.cubeValue * 2;
      game.cubeValue = nv; game.cubeOwner = WHITE;
      cubeAnim = { start: performance.now(), dur: 380, sy, ey, val: nv, onDone: () => { SoundFX.playCube(); updateHUD(); startAITurnRoll(); } };
      updateHUD(); requestDraw();
    });
    document.getElementById('btnDropDouble').addEventListener('click', () => { doubleModal.classList.remove('open'); endGameByDrop(BLACK); });
    document.getElementById('btnHelp').addEventListener('click', () => { if (game.phase === 'confirmTurn') clearConfirmTimer(); helpModal.classList.add('open'); });
    document.getElementById('btnCloseHelp').addEventListener('click', () => { helpModal.classList.remove('open'); if (game.phase === 'confirmTurn' && game.autoConfirm) { game.confirmDeadline = performance.now() + 4000; requestDraw(); } });
    document.getElementById('btnPlayAgain').addEventListener('click', () => { gameOverModal.classList.remove('open'); startNewGame(); });
    document.getElementById('btnReviewBoard').addEventListener('click', () => { gameOverModal.classList.remove('open'); });

    async function enterLandscapeFullscreen() {
      SoundFX.unlock();
      try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); else { await document.exitFullscreen(); return; } } catch (e) {}
      try { if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape'); } catch (e) {}
      checkOrientation();
    }
    document.getElementById('btnFullscreen').addEventListener('click', enterLandscapeFullscreen);
    document.getElementById('btnForceLandscape').addEventListener('click', enterLandscapeFullscreen);
    let portraitIgnored = false;
    const rotateOverlay = document.getElementById('rotateOverlay');
    document.getElementById('btnIgnorePortrait').addEventListener('click', () => { portraitIgnored = true; rotateOverlay.classList.remove('show'); });
    function checkOrientation() { rotateOverlay.classList.toggle('show', window.innerHeight > window.innerWidth * 1.05 && !portraitIgnored); }
    window.addEventListener('resize', () => { checkOrientation(); computeLayout(); });
    window.addEventListener('orientationchange', () => setTimeout(() => { checkOrientation(); computeLayout(); }, 180));
    [settingsModal, helpModal].forEach(b => b.addEventListener('click', (e) => { if (e.target === b) b.classList.remove('open'); }));

    syncSettingsUI(); checkOrientation(); computeLayout(); startNewGame();
  })();
  </script>
</body>
</html>`;

export function downloadPortableHtml() {
  const blob = new Blob([STANDALONE_BACKGAMMON_HTML], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'backgammon.html';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
