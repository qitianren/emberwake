(function () {
  'use strict';

  var E = window.EmberWakeEngine;
  if (!E) {
    document.body.innerHTML = '<div class="noscript">引擎文件未能载入，请确认 engine.js 与 index.html 位于同一目录。</div>';
    return;
  }

  var TAU = Math.PI * 2;
  var WORLD = { x: 0, y: 0, w: 3600, h: 2800 };
  var STORAGE_BEST = 'emberwake_best_v1';
  var STORAGE_RECENT = 'emberwake_recent_v1';
  var STORAGE_SOUND = 'emberwake_sound_v1';
  var MAX_REPAIRS = 5;
  var BEST_KEY = STORAGE_BEST;

  var canvas = document.getElementById('game-canvas');
  var ctx = canvas.getContext('2d');

  var el = {
    hud: document.getElementById('hud'),
    seaChapter: document.getElementById('sea-chapter'),
    seaIndex: document.getElementById('sea-index'),
    seaName: document.getElementById('sea-name'),
    seaEn: document.getElementById('sea-en'),
    seaProgress: document.getElementById('sea-progress-fill'),
    seaClock: document.getElementById('sea-clock'),
    seaGoal: document.getElementById('sea-goal'),
    score: document.getElementById('score-value'),
    kills: document.getElementById('kills-value'),
    salvage: document.getElementById('salvage-value'),
    audioButton: document.getElementById('audio-button'),
    pauseButton: document.getElementById('pause-button'),
    bossHud: document.getElementById('boss-hud'),
    bossName: document.getElementById('boss-name'),
    bossEn: document.getElementById('boss-en'),
    bossPhase: document.getElementById('boss-phase'),
    bossFill: document.getElementById('boss-fill'),
    bossHpText: document.getElementById('boss-hp-text'),
    bossWarning: document.getElementById('boss-warning'),
    levelText: document.getElementById('level-text'),
    hullText: document.getElementById('hull-text'),
    hullFill: document.getElementById('hull-fill'),
    xpText: document.getElementById('xp-text'),
    xpFill: document.getElementById('xp-fill'),
    heatLabel: document.getElementById('heat-label'),
    heatFill: document.getElementById('heat-fill'),
    heatNote: document.getElementById('heat-note'),
    heatCard: document.querySelector('.heat-card'),
    hullMeter: document.querySelector('.hull-meter'),
    fieldNote: document.getElementById('field-note'),
    toastStack: document.getElementById('toast-stack'),
    dashState: document.getElementById('dash-state'),
    shockState: document.getElementById('shock-state'),
    repairState: document.getElementById('repair-state'),
    autoState: document.getElementById('auto-state'),
    dashProgress: document.getElementById('dash-progress'),
    shockProgress: document.getElementById('shock-progress'),
    repairProgress: document.getElementById('repair-progress'),
    mobileRepairState: document.getElementById('mobile-repair-state'),
    mobileAutoState: document.getElementById('mobile-auto-state'),
    homeScreen: document.getElementById('screen-home'),
    difficultyScreen: document.getElementById('screen-difficulty'),
    guideScreen: document.getElementById('screen-guide'),
    modalLayer: document.getElementById('modal-layer'),
    pauseOverlay: document.getElementById('overlay-pause'),
    upgradeOverlay: document.getElementById('overlay-upgrade'),
    supplyOverlay: document.getElementById('overlay-supply'),
    resultOverlay: document.getElementById('overlay-result'),
    startButton: document.getElementById('start-button'),
    guideButton: document.getElementById('guide-button'),
    homeAudioButton: document.getElementById('home-audio-button'),
    bestScore: document.getElementById('best-score'),
    recentRun: document.getElementById('recent-run'),
    difficultyBack: document.getElementById('difficulty-back'),
    guideBack: document.getElementById('guide-back'),
    guideSailButton: document.getElementById('guide-sail-button'),
    upgradeChoices: document.getElementById('upgrade-choices'),
    upgradeEmpty: document.getElementById('upgrade-empty'),
    upgradeContinueWrap: document.getElementById('upgrade-continue-wrap'),
    upgradeContinue: document.getElementById('upgrade-continue'),
    supplyTitle: document.getElementById('supply-title'),
    supplySummary: document.getElementById('supply-summary'),
    supplyUpgrade: document.getElementById('supply-upgrade'),
    supplyRepair: document.getElementById('supply-repair'),
    supplyTools: document.getElementById('supply-tools'),
    resultKicker: document.getElementById('result-kicker'),
    resultTitle: document.getElementById('result-title'),
    resultSubtitle: document.getElementById('result-subtitle'),
    resultScore: document.getElementById('result-score'),
    resultKills: document.getElementById('result-kills'),
    resultSeas: document.getElementById('result-seas'),
    resultTime: document.getElementById('result-time'),
    resultBosses: document.getElementById('result-bosses'),
    resultSalvage: document.getElementById('result-salvage'),
    resultUpgrades: document.getElementById('result-upgrades'),
    resultRecord: document.getElementById('result-record'),
    retryButton: document.getElementById('retry-button'),
    downloadButton: document.getElementById('download-button'),
    resultHomeButton: document.getElementById('result-home-button'),
    resumeButton: document.getElementById('resume-button'),
    restartButton: document.getElementById('restart-button'),
    pauseHomeButton: document.getElementById('pause-home-button'),
    moveZone: document.getElementById('touch-move-zone'),
    touchStick: document.getElementById('touch-stick'),
    touchKnob: document.getElementById('touch-knob'),
    abilityButtons: Array.prototype.slice.call(document.querySelectorAll('.ability')),
    mobileActionButtons: Array.prototype.slice.call(document.querySelectorAll('[data-mobile-action]')),
    difficultyButtons: Array.prototype.slice.call(document.querySelectorAll('[data-difficulty]')),
    menuScreens: Array.prototype.slice.call(document.querySelectorAll('.menu-screen')),
    modalScreens: Array.prototype.slice.call(document.querySelectorAll('.modal-screen'))
  };

  var view = { w: window.innerWidth, h: window.innerHeight, dpr: 1 };
  var mode = 'home';
  var game = null;
  var gameTime = 0;
  var lastFrame = 0;
  var keys = Object.create(null);
  var movePointerId = null;
  var moveOrigin = { x: 0, y: 0 };
  var fieldNoteTimeout = 0;
  var soundPreference = readStore(STORAGE_SOUND);

  var SEA_ART = [
    {
      top: '#0c3740', bottom: '#02141c', mid: '#0a2832',
      glow: 'rgba(229, 183, 111, 0.16)', glowCore: 'rgba(255, 225, 161, 0.28)',
      current: 'rgba(95, 165, 156, 0.18)', currentStrong: 'rgba(169, 208, 184, 0.22)',
      foam: 'rgba(176, 216, 199, 0.8)', fog: [83, 150, 145], accent: '#e8bd77',
      island: '#102b29', islandDeep: '#0a2021', rim: 'rgba(167, 186, 152, 0.24)'
    },
    {
      top: '#0b303a', bottom: '#03141b', mid: '#082832',
      glow: 'rgba(219, 183, 121, 0.11)', glowCore: 'rgba(255, 218, 150, 0.2)',
      current: 'rgba(91, 159, 154, 0.2)', currentStrong: 'rgba(174, 210, 190, 0.23)',
      foam: 'rgba(186, 219, 203, 0.72)', fog: [92, 153, 149], accent: '#e6b971',
      island: '#112e2b', islandDeep: '#081f20', rim: 'rgba(173, 190, 157, 0.24)'
    },
    {
      top: '#0a2430', bottom: '#020d16', mid: '#061d29',
      glow: 'rgba(168, 154, 112, 0.1)', glowCore: 'rgba(220, 194, 128, 0.16)',
      current: 'rgba(71, 126, 132, 0.17)', currentStrong: 'rgba(131, 177, 168, 0.19)',
      foam: 'rgba(155, 197, 188, 0.56)', fog: [66, 110, 119], accent: '#d9b87b',
      island: '#0b2428', islandDeep: '#06171c', rim: 'rgba(146, 171, 157, 0.2)'
    },
    {
      top: '#152b30', bottom: '#030b11', mid: '#0a1d25',
      glow: 'rgba(157, 189, 183, 0.12)', glowCore: 'rgba(200, 222, 210, 0.18)',
      current: 'rgba(104, 155, 155, 0.2)', currentStrong: 'rgba(174, 208, 197, 0.22)',
      foam: 'rgba(199, 224, 210, 0.6)', fog: [100, 142, 143], accent: '#c9d5bd',
      island: '#142a2b', islandDeep: '#0a191d', rim: 'rgba(179, 192, 170, 0.2)'
    },
    {
      top: '#071a27', bottom: '#01060c', mid: '#04121d',
      glow: 'rgba(239, 190, 101, 0.16)', glowCore: 'rgba(255, 231, 171, 0.34)',
      current: 'rgba(57, 112, 126, 0.17)', currentStrong: 'rgba(129, 177, 170, 0.2)',
      foam: 'rgba(167, 209, 197, 0.54)', fog: [56, 101, 119], accent: '#f0c97e',
      island: '#0b2024', islandDeep: '#051419', rim: 'rgba(180, 180, 146, 0.2)'
    }
  ];

  var ENEMY_LABEL = {
    chaser: '追击艇', gunner: '远程炮艇', rammer: '冲撞舰', mine: '浮雷'
  };

  var BOSS_PATTERN_LABEL = {
    bellRing: '钟鸣环爆', harpoonFan: '锁链齐射', summonMines: '召唤浮雷',
    undertowSpiral: '暗流螺旋', lampSweep: '灯塔扫射', mirrorVolley: '镜潮齐射',
    starfall: '星坠炮雨', nightNova: '永夜新星'
  };

  var BOSS_DIALOGUE = {
    bell: ['沉钟巨鳌', 'THE DROWNED BELL'],
    keeper: ['灯蚀守望者', 'THE NIGHT KEEPER']
  };

  function clamp(v, lo, hi) {
    return E.clamp(v, lo, hi);
  }

  function distance(ax, ay, bx, by) {
    return E.distance(ax, ay, bx, by);
  }

  function formatNumber(value) {
    var n = Math.max(0, Math.floor(Number(value) || 0));
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function readStore(key) {
    try {
      var raw = window.localStorage.getItem(key);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (error) {
      return null;
    }
  }

  function writeStore(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      return false;
    }
  }

  function copyJson(value) {
    try {
      return JSON.parse(JSON.stringify(value));
    } catch (error) {
      return null;
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Audio: all sound is synthesized locally and starts on interaction. */
  /* ------------------------------------------------------------------ */

  function SoundSystem() {
    this.ctx = null;
    this.master = null;
    this.noiseBuffer = null;
    this.ambient = null;
    this.muted = false;
    this.seaIndex = 0;
    this.lastShotAt = 0;
    this.lastPickupAt = 0;
    this.lastHitAt = 0;
  }

  SoundSystem.prototype.ensure = function () {
    if (this.ctx) {
      if (this.ctx.state === 'suspended' && !this.muted) {
        try { this.ctx.resume(); } catch (error) { /* audio is optional */ }
      }
      return this.ctx;
    }
    var AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    try {
      var audioCtx = new AudioCtor();
      var master = audioCtx.createGain();
      master.gain.value = this.muted ? 0 : 0.34;
      master.connect(audioCtx.destination);
      this.ctx = audioCtx;
      this.master = master;

      var sampleRate = audioCtx.sampleRate;
      var buffer = audioCtx.createBuffer(1, Math.floor(sampleRate * 1.2), sampleRate);
      var channel = buffer.getChannelData(0);
      for (var i = 0; i < channel.length; i += 1) {
        channel[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
      this.startAmbient();
      if (audioCtx.state === 'suspended' && !this.muted) {
        audioCtx.resume().catch(function () {});
      }
    } catch (error) {
      this.ctx = null;
      this.master = null;
    }
    return this.ctx;
  };

  SoundSystem.prototype.startAmbient = function () {
    if (!this.ctx || this.ambient) return;
    try {
      var audioCtx = this.ctx;
      var ambientGain = audioCtx.createGain();
      ambientGain.gain.value = 0.026;
      var filter = audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 240;
      filter.Q.value = 0.7;
      filter.connect(ambientGain);
      ambientGain.connect(this.master);

      var o1 = audioCtx.createOscillator();
      var o2 = audioCtx.createOscillator();
      var o3 = audioCtx.createOscillator();
      o1.type = 'sine';
      o2.type = 'sine';
      o3.type = 'triangle';
      o1.frequency.value = 55;
      o2.frequency.value = 82.41;
      o3.frequency.value = 110;
      var low = audioCtx.createGain();
      low.gain.value = 0.34;
      o1.connect(low);
      o2.connect(low);
      o3.connect(low);
      low.connect(filter);

      var lfo = audioCtx.createOscillator();
      var lfoDepth = audioCtx.createGain();
      lfo.type = 'sine';
      lfo.frequency.value = 0.07;
      lfoDepth.gain.value = 0.009;
      lfo.connect(lfoDepth);
      lfoDepth.connect(ambientGain.gain);

      o1.start();
      o2.start();
      o3.start();
      lfo.start();
      this.ambient = { o1: o1, o2: o2, o3: o3, gain: ambientGain, filter: filter };
      this.setSea(this.seaIndex);
    } catch (error) {
      this.ambient = null;
    }
  };

  SoundSystem.prototype.setSea = function (index) {
    this.seaIndex = clamp(index, 0, 4);
    if (!this.ctx || !this.ambient) return;
    var roots = [55, 49, 43.65, 41.2, 36.71];
    var color = [110, 98, 87.31, 82.4, 73.42];
    try {
      var now = this.ctx.currentTime;
      this.ambient.o1.frequency.setTargetAtTime(roots[this.seaIndex], now, 0.8);
      this.ambient.o2.frequency.setTargetAtTime(color[this.seaIndex], now, 0.8);
      this.ambient.o3.frequency.setTargetAtTime(roots[this.seaIndex] * 1.5, now, 1.1);
      this.ambient.filter.frequency.setTargetAtTime(210 + this.seaIndex * 28, now, 0.8);
    } catch (error) { /* audio is optional */ }
  };

  SoundSystem.prototype.setMuted = function (muted) {
    this.muted = Boolean(muted);
    if (!this.muted) this.ensure();
    if (this.ctx && this.master) {
      try {
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.34, this.ctx.currentTime, 0.04);
      } catch (error) {
        this.master.gain.value = this.muted ? 0 : 0.34;
      }
    }
  };

  SoundSystem.prototype.toggle = function () {
    this.setMuted(!this.muted);
    writeStore(STORAGE_SOUND, this.muted ? 'off' : 'on');
    return this.muted;
  };

  SoundSystem.prototype.tone = function (freq, duration, type, volume, slide, delay) {
    if (!this.ctx || this.muted) return;
    try {
      var now = this.ctx.currentTime + (delay || 0);
      var osc = this.ctx.createOscillator();
      var gain = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(Math.max(24, freq), now);
      if (slide) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(24, freq + slide), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(Math.max(0.0001, volume || 0.05), now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + duration + 0.025);
    } catch (error) { /* audio is optional */ }
  };

  SoundSystem.prototype.noise = function (duration, volume, cutoff, delay) {
    if (!this.ctx || this.muted || !this.noiseBuffer) return;
    try {
      var now = this.ctx.currentTime + (delay || 0);
      var src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      var filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(cutoff || 900, now);
      var gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(Math.max(0.0001, volume || 0.05), now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start(now);
      src.stop(now + duration + 0.03);
    } catch (error) { /* audio is optional */ }
  };

  SoundSystem.prototype.shoot = function () {
    if (!this.ctx || this.muted) return;
    var now = this.ctx.currentTime;
    if (now - this.lastShotAt < 0.045) return;
    this.lastShotAt = now;
    this.tone(520 + Math.random() * 80, 0.065, 'triangle', 0.032, -260);
    this.noise(0.045, 0.025, 1350);
  };

  SoundSystem.prototype.hit = function (crit) {
    if (!this.ctx || this.muted) return;
    var now = this.ctx.currentTime;
    if (now - this.lastHitAt < 0.035) return;
    this.lastHitAt = now;
    this.tone(crit ? 920 : 620, 0.055, 'sine', crit ? 0.05 : 0.025, -110);
  };

  SoundSystem.prototype.explosion = function (large) {
    this.noise(large ? 0.6 : 0.24, large ? 0.16 : 0.075, large ? 420 : 800);
    this.tone(large ? 76 : 120, large ? 0.45 : 0.18, 'sawtooth', large ? 0.09 : 0.04, -40);
  };

  SoundSystem.prototype.pickup = function () {
    if (!this.ctx || this.muted) return;
    var now = this.ctx.currentTime;
    if (now - this.lastPickupAt < 0.06) return;
    this.lastPickupAt = now;
    this.tone(760 + Math.random() * 180, 0.08, 'sine', 0.022, 170);
  };

  SoundSystem.prototype.dash = function () {
    this.noise(0.22, 0.08, 1700);
    this.tone(140, 0.24, 'sawtooth', 0.05, 260);
  };

  SoundSystem.prototype.shock = function () {
    this.tone(64, 0.66, 'sine', 0.16, -22);
    this.tone(210, 0.5, 'triangle', 0.06, -130);
    this.noise(0.46, 0.11, 550);
  };

  SoundSystem.prototype.repair = function () {
    this.tone(330, 0.18, 'sine', 0.05, 180);
    this.tone(494, 0.22, 'sine', 0.04, 100, 0.1);
  };

  SoundSystem.prototype.warning = function () {
    this.tone(290, 0.16, 'triangle', 0.038, -30);
    this.tone(290, 0.16, 'triangle', 0.03, -30, 0.24);
  };

  SoundSystem.prototype.bossSpawn = function () {
    this.tone(52, 1.0, 'sawtooth', 0.12, 8);
    this.tone(117, 0.7, 'triangle', 0.05, -40, 0.18);
    this.noise(0.8, 0.09, 320);
  };

  SoundSystem.prototype.enrage = function () {
    this.tone(74, 0.55, 'sawtooth', 0.1, 35);
    this.tone(196, 0.45, 'square', 0.03, -80, 0.1);
  };

  SoundSystem.prototype.bump = function () {
    this.noise(0.1, 0.035, 260);
    this.tone(92, 0.14, 'sine', 0.035, -30);
  };

  SoundSystem.prototype.upgrade = function () {
    this.tone(392, 0.2, 'sine', 0.045, 0);
    this.tone(523.25, 0.23, 'sine', 0.04, 0, 0.11);
    this.tone(659.25, 0.34, 'sine', 0.04, 0, 0.23);
  };

  SoundSystem.prototype.victory = function () {
    var notes = [261.63, 329.63, 392, 523.25, 659.25, 783.99];
    for (var i = 0; i < notes.length; i += 1) {
      this.tone(notes[i], 0.56, 'sine', 0.045, 0, i * 0.18);
    }
    this.tone(130.81, 1.8, 'sine', 0.06, 0, 0.1);
  };

  SoundSystem.prototype.defeat = function () {
    this.tone(174.61, 0.8, 'sine', 0.05, -60);
    this.tone(130.81, 1.2, 'triangle', 0.04, -30, 0.22);
    this.noise(0.7, 0.05, 260, 0.1);
  };

  SoundSystem.prototype.artillery = function () {
    this.tone(880, 0.2, 'sine', 0.026, -650);
    this.noise(0.2, 0.035, 1100, 0.05);
  };

  SoundSystem.prototype.enemyShot = function () {
    this.tone(180, 0.08, 'square', 0.018, -60);
  };

  SoundSystem.prototype.bossShot = function () {
    this.tone(130, 0.15, 'sawtooth', 0.035, -50);
    this.noise(0.1, 0.03, 500);
  };

  var audio = new SoundSystem();
  audio.muted = soundPreference === 'off';
  audio.ensureBoundToGesture = false;

  /* ------------------------------------------------------------------ */
  /*  Save data, menus and shared UI helpers                            */
  /* ------------------------------------------------------------------ */

  function refreshSoundLabels() {
    var label = audio.muted ? '声音：关' : '声音：开';
    if (el.homeAudioButton) el.homeAudioButton.textContent = label;
    if (el.audioButton) {
      el.audioButton.textContent = audio.muted ? '静' : '声';
      el.audioButton.title = audio.muted ? '开启声音（M）' : '关闭声音（M）';
      el.audioButton.setAttribute('aria-label', audio.muted ? '开启声音' : '关闭声音');
    }
  }

  function toggleSound() {
    audio.toggle();
    refreshSoundLabels();
    if (game && mode === 'playing') {
      showToast(audio.muted ? '声音已关闭' : '声音已开启', 'gold');
    }
  }

  function refreshHomeRecords() {
    var best = readStore(STORAGE_BEST);
    var recent = readStore(STORAGE_RECENT);
    if (best && Number.isFinite(Number(best.score))) {
      var diffName = best.difficultyName || '标准';
      var seas = Number.isFinite(Number(best.seasCleared)) ? best.seasCleared : 0;
      el.bestScore.textContent = formatNumber(best.score) + ' · ' + diffName + ' · ' + seas + '/5';
    } else {
      el.bestScore.textContent = '尚无记录';
    }
    if (recent && Number.isFinite(Number(recent.score))) {
      var state = recent.won ? '抵达灯塔' : (recent.seaReached || '航程中断');
      var difficulty = recent.difficultyName || '标准';
      el.recentRun.textContent = formatNumber(recent.score) + ' · ' + difficulty + ' · ' + state;
    } else {
      el.recentRun.textContent = '等待第一次启航';
    }
  }

  function persistOutcome(result) {
    var previous = readStore(STORAGE_BEST);
    var isBest = !previous || Number(result.score) > Number(previous.score);
    if (isBest) {
      writeStore(STORAGE_BEST, {
        score: result.score,
        difficultyName: result.difficultyName,
        seasCleared: result.seasCleared,
        won: result.won,
        at: result.finishedAt
      });
    }
    var recent = {
      score: result.score,
      difficultyName: result.difficultyName,
      seasCleared: result.seasCleared,
      seaReached: result.seaReached,
      won: result.won,
      kills: result.kills,
      duration: result.duration,
      bossesDefeated: result.bossesDefeated,
      at: result.finishedAt
    };
    writeStore(STORAGE_RECENT, recent);
    refreshHomeRecords();
    return isBest;
  }

  function hideAllMenus() {
    for (var i = 0; i < el.menuScreens.length; i += 1) {
      el.menuScreens[i].classList.remove('is-active');
    }
  }

  function showMenu(id) {
    hideAllMenus();
    var target = document.getElementById(id);
    if (target) target.classList.add('is-active');
    closeModals();
    el.hud.classList.add('is-hidden');
  }

  function showHUD() {
    el.hud.classList.remove('is-hidden');
  }

  function openModal(id) {
    el.modalLayer.classList.add('is-open');
    for (var i = 0; i < el.modalScreens.length; i += 1) {
      el.modalScreens[i].classList.remove('is-active');
    }
    var target = document.getElementById(id);
    if (target) target.classList.add('is-active');
  }

  function closeModals() {
    el.modalLayer.classList.remove('is-open');
    for (var i = 0; i < el.modalScreens.length; i += 1) {
      el.modalScreens[i].classList.remove('is-active');
    }
  }

  function showToast(text, tone) {
    if (!el.toastStack || !text) return;
    var node = document.createElement('div');
    node.className = 'toast' + (tone ? ' ' + tone : '');
    node.textContent = text;
    el.toastStack.appendChild(node);
    while (el.toastStack.children.length > 4) {
      el.toastStack.removeChild(el.toastStack.firstElementChild);
    }
    window.setTimeout(function () {
      node.classList.add('fade');
      window.setTimeout(function () {
        if (node.parentNode) node.parentNode.removeChild(node);
      }, 430);
    }, 3200);
  }

  function showFieldNote(text, seconds) {
    if (!el.fieldNote) return;
    el.fieldNote.textContent = text;
    el.fieldNote.classList.add('show');
    window.clearTimeout(fieldNoteTimeout);
    fieldNoteTimeout = window.setTimeout(function () {
      el.fieldNote.classList.remove('show');
    }, Math.max(1.2, seconds || 4) * 1000);
  }

  function showHome() {
    mode = 'home';
    if (game) {
      game.player = null;
      game.enemies.length = 0;
      game.enemyBullets.length = 0;
      game.playerBullets.length = 0;
      game.spawnQueue.length = 0;
    }
    closeModals();
    hideAllMenus();
    el.homeScreen.classList.add('is-active');
    el.hud.classList.add('is-hidden');
    refreshHomeRecords();
    audio.setSea(0);
  }

  function showDifficulty() {
    mode = 'difficulty';
    closeModals();
    hideAllMenus();
    el.difficultyScreen.classList.add('is-active');
    el.hud.classList.add('is-hidden');
    audio.setSea(0);
  }

  function showGuide() {
    mode = 'guide';
    closeModals();
    hideAllMenus();
    el.guideScreen.classList.add('is-active');
    el.hud.classList.add('is-hidden');
  }

  /* ------------------------------------------------------------------ */
  /*  View and run lifecycle                                            */
  /* ------------------------------------------------------------------ */

  function resizeCanvas() {
    view.w = Math.max(320, window.innerWidth || 960);
    view.h = Math.max(320, window.innerHeight || 640);
    view.dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(view.w * view.dpr);
    canvas.height = Math.floor(view.h * view.dpr);
    canvas.style.width = view.w + 'px';
    canvas.style.height = view.h + 'px';
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  }

  function makeRunState(difficultyKey) {
    var diff = E.DIFFICULTIES[difficultyKey] || E.DIFFICULTIES.standard;
    var seed = (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
    return {
      difficultyKey: diff.key,
      difficulty: diff,
      seed: seed,
      rng: E.createRng(seed),
      waveRng: E.createRng(seed ^ 0x9e3779b9),
      seaIndex: 0,
      elapsed: 0,
      runTime: 0,
      startedAt: new Date().toISOString(),
      finishedAt: null,
      level: 1,
      xp: 0,
      xpNext: E.xpForLevel(1),
      score: 0,
      kills: 0,
      bossesDefeated: 0,
      seasCleared: 0,
      salvage: 0,
      stats: E.createStats({}),
      upgrades: E.createUpgradeLevels(),
      player: null,
      camera: { x: WORLD.w / 2, y: WORLD.h / 2 },
      world: { x: WORLD.x, y: WORLD.y, w: WORLD.w, h: WORLD.h },
      islands: [],
      obstacles: [],
      lighthouse: null,
      enemies: [],
      playerBullets: [],
      enemyBullets: [],
      pickups: [],
      particles: [],
      floaters: [],
      strikes: [],
      spawnQueue: [],
      shockwaves: [],
      boss: null,
      bossSpawned: false,
      bossDefeated: false,
      bossBlockedCooldown: 0,
      spawnTimer: 1.2,
      artilleryTimer: 18,
      waveAnnounceTimer: 0,
      autoFire: true,
      pointer: { x: view.w * 0.5, y: view.h * 0.5, worldX: 0, worldY: 0, active: false },
      touch: { x: 0, y: 0, active: false },
      aimTarget: null,
      currentChoices: [],
      upgradeContext: 'level',
      upgradeResolving: false,
      pendingLevels: 0,
      droneTimer: 0.4,
      shake: 0,
      screenFlash: 0,
      hudTick: 0,
      deathTimer: 0,
      outroTimer: 0,
      outroDuration: 4.5,
      nextId: 1,
      result: null,
      lastHitFlash: 0,
      seaBonus: 0
    };
  }

  function createPlayer() {
    var stats = game.stats;
    return {
      x: WORLD.w / 2,
      y: WORLD.h * 0.57,
      vx: 0,
      vy: 0,
      radius: 17,
      heading: -Math.PI / 2,
      aimAngle: -Math.PI / 2,
      hull: stats.maxHp,
      maxHull: stats.maxHp,
      invuln: 2,
      hitFlash: 0,
      dead: false,
      fireTimer: 0,
      heat: 0,
      overheated: false,
      dashCooldown: 0,
      dashTime: 0,
      dashDirX: 0,
      dashDirY: -1,
      dashHits: [],
      shockCooldown: 0,
      repairCharges: 2,
      trailTimer: 0,
      bumpCooldown: 0,
      bobSeed: Math.random() * TAU
    };
  }

  function addIsland(x, y, radius, options) {
    var opts = options || {};
    var rng = game.rng;
    var points = [];
    var sides = 18 + Math.floor(rng() * 9);
    for (var i = 0; i < sides; i += 1) {
      var angle = (i / sides) * TAU;
      var wobble = 0.81 + rng() * 0.2 + Math.sin(angle * 3.2 + rng() * 2) * 0.045;
      points.push({ a: angle, r: radius * clamp(wobble, 0.76, 1.02) });
    }
    var treeCount = Math.max(2, Math.floor(radius / 31) + 1);
    var trees = [];
    for (var t = 0; t < treeCount; t += 1) {
      var ta = rng() * TAU;
      var td = Math.sqrt(rng()) * radius * 0.55;
      trees.push({
        x: Math.cos(ta) * td,
        y: Math.sin(ta) * td * 0.72,
        size: 8 + rng() * 13,
        kind: opts.lighthouse ? 'pine' : (rng() > 0.46 ? 'pine' : 'dead')
      });
    }
    var island = {
      x: x, y: y, r: radius, points: points, trees: trees,
      type: opts.type || 'island',
      lighthouse: Boolean(opts.lighthouse),
      beacon: Boolean(opts.beacon),
      shade: rng() * TAU
    };
    game.islands.push(island);
    game.obstacles.push({ x: x, y: y, r: radius * 0.83 });
    if (opts.lighthouse) {
      game.lighthouse = { x: x, y: y - radius * 0.5, islandY: y };
    }
    return island;
  }

  function generateIslands(seaIndex) {
    game.islands = [];
    game.obstacles = [];
    game.lighthouse = null;
    var startX = WORLD.w / 2;
    var startY = WORLD.h * 0.57;
    var rng = game.rng;

    if (seaIndex === 4) {
      addIsland(WORLD.w / 2, 378, 142, { type: 'lighthouse', lighthouse: true });
    }

    var desired = 8 + seaIndex;
    var attempts = 0;
    while (game.islands.length < desired + (seaIndex === 4 ? 1 : 0) && attempts < 360) {
      attempts += 1;
      var radius = 62 + rng() * 112;
      var x = 150 + rng() * (WORLD.w - 300);
      var y = 150 + rng() * (WORLD.h - 300);
      if (distance(x, y, startX, startY) < radius + 500) continue;
      if (seaIndex === 4 && distance(x, y, WORLD.w / 2, 378) < radius + 380) continue;
      var overlaps = false;
      for (var i = 0; i < game.islands.length; i += 1) {
        var other = game.islands[i];
        if (distance(x, y, other.x, other.y) < radius + other.r + 115) {
          overlaps = true;
          break;
        }
      }
      if (overlaps) continue;
      addIsland(x, y, radius, {
        type: rng() > 0.75 ? 'reef' : 'island',
        beacon: seaIndex === 0 && rng() > 0.72
      });
    }

    for (var r = 0; r < 3 + seaIndex; r += 1) {
      var ra = rng() * TAU;
      var rd = 260 + rng() * 720;
      var rx = clamp(startX + Math.cos(ra) * rd, 100, WORLD.w - 100);
      var ry = clamp(startY + Math.sin(ra) * rd, 100, WORLD.h - 100);
      if (distance(rx, ry, startX, startY) < 280) continue;
      var blocked = false;
      for (var k = 0; k < game.obstacles.length; k += 1) {
        if (E.circleCollision(rx, ry, 40, game.obstacles[k].x, game.obstacles[k].y, game.obstacles[k].r + 30)) {
          blocked = true;
          break;
        }
      }
      if (!blocked) {
        addIsland(rx, ry, 28 + rng() * 28, { type: 'rock' });
      }
    }
  }

  function enterSea(index) {
    var seaIndex = clamp(index, 0, E.SEAS.length - 1);
    game.seaIndex = seaIndex;
    game.elapsed = 0;
    game.boss = null;
    game.bossSpawned = false;
    game.bossDefeated = false;
    game.bossBlockedCooldown = 0;
    game.enemies.length = 0;
    game.playerBullets.length = 0;
    game.enemyBullets.length = 0;
    game.pickups.length = 0;
    game.particles.length = 0;
    game.floaters.length = 0;
    game.strikes.length = 0;
    game.spawnQueue.length = 0;
    game.shockwaves.length = 0;
    game.aimTarget = null;

    generateIslands(seaIndex);

    if (!game.player) game.player = createPlayer();
    var player = game.player;
    player.maxHull = game.stats.maxHp;
    player.hull = clamp(player.hull || game.stats.maxHp, 1, game.stats.maxHp);
    player.x = WORLD.w / 2;
    player.y = WORLD.h * 0.57;
    player.vx = 0;
    player.vy = 0;
    player.heading = -Math.PI / 2;
    player.aimAngle = -Math.PI / 2;
    player.invuln = 2.2;
    player.fireTimer = 0.2;
    player.heat = 0;
    player.overheated = false;
    player.dashCooldown = 0;
    player.shockCooldown = 0;
    player.dashTime = 0;
    player.dead = false;
    var safe = E.resolveCircle(player.x, player.y, player.radius * 0.8, game.obstacles, game.world);
    player.x = safe.x;
    player.y = safe.y;

    game.camera.x = player.x;
    game.camera.y = player.y;
    game.spawnTimer = 1.25;
    game.artilleryTimer = seaIndex >= 3 ? 16 : 999;
    game.waveAnnounceTimer = 0;
    game.droneTimer = 0.4;
    game.deathTimer = 0;
    game.outroTimer = 0;
    audio.setSea(seaIndex);

    var sea = E.SEAS[seaIndex];
    showFieldNote(sea.brief, 5.2);
  }

  function startRun(difficultyKey) {
    var key = E.DIFFICULTIES[difficultyKey] ? difficultyKey : 'standard';
    audio.ensure();
    game = makeRunState(key);
    game.player = createPlayer();
    enterSea(0);
    game.player.hull = game.stats.maxHp;
    game.player.repairCharges = 2;
    mode = 'playing';
    closeModals();
    hideAllMenus();
    showHUD();
    syncHUD(true);
    refreshSoundLabels();
    var sea = E.SEAS[0];
    showToast(game.difficulty.name + '航程 · ' + sea.chapter + '「' + sea.name + '」', 'gold');
  }

  function advanceSea() {
    if (!game) return;
    var next = game.seaIndex + 1;
    if (next >= E.SEAS.length) {
      beginOutro();
      return;
    }
    closeModals();
    enterSea(next);
    mode = 'playing';
    showHUD();
    syncHUD(true);
    var sea = E.SEAS[next];
    showToast('驶入 ' + sea.chapter + ' · ' + sea.name, 'gold');
  }

  function completeSea() {
    if (!game || mode !== 'playing') return;
    var sea = E.SEAS[game.seaIndex];
    game.seasCleared = Math.max(game.seasCleared, game.seaIndex + 1);
    game.seaBonus += 1200 * (game.seaIndex + 1);
    game.score += 1200 * (game.seaIndex + 1);
    var heal = Math.round(game.player.maxHull * 0.12);
    game.player.hull = Math.min(game.player.maxHull, game.player.hull + heal);
    game.player.repairCharges = Math.min(MAX_REPAIRS, game.player.repairCharges + 1);
    game.player.shockCooldown = 0;
    game.player.dashCooldown = 0;
    audio.shock();
    showToast(sea.name + ' 航路肃清 · 基础补给已发放', 'gold');
    mode = 'supply';
    var nextName = E.SEAS[Math.min(game.seaIndex + 1, E.SEAS.length - 1)].name;
    el.supplyTitle.textContent = sea.name + ' · 航段完成';
    el.supplySummary.textContent = '基础补给已发放：船体 +12%，修补工具 +1。选择一项追加补给，然后驶入「' + nextName + '」。';
    openModal('overlay-supply');
    syncHUD(true);
  }

  function chooseSupply(type) {
    if (!game || mode !== 'supply') return;
    audio.ensure();
    if (type === 'upgrade') {
      openUpgradeScreen('supply');
      return;
    }
    if (type === 'repair') {
      var heal = Math.round(game.player.maxHull * 0.34);
      game.player.hull = Math.min(game.player.maxHull, game.player.hull + heal);
      audio.repair();
      showToast('船坞急修 · 船体 +' + heal, 'gold');
    } else if (type === 'tools') {
      game.player.repairCharges = Math.min(MAX_REPAIRS, game.player.repairCharges + 2);
      game.player.shockCooldown = 0;
      game.player.dashCooldown = 0;
      audio.upgrade();
      showToast('工匠补给箱 · 修补工具 +2，技能已冷却', 'gold');
    }
    closeModals();
    advanceSea();
  }

  function openUpgradeScreen(context) {
    if (!game) return;
    game.pointer.active = false;
    game.touch.active = false;
    game.touch.x = 0;
    game.touch.y = 0;
    game.upgradeContext = context || 'level';
    game.upgradeResolving = false;
    var choices = E.rollUpgradeChoices(game.rng, game.upgrades, 3);
    game.currentChoices = choices;
    mode = 'upgrade';
    openModal('overlay-upgrade');
    showHUD();
    if (!choices.length) {
      el.upgradeChoices.innerHTML = '';
      el.upgradeEmpty.classList.remove('is-hidden');
      el.upgradeContinueWrap.classList.remove('is-hidden');
      return;
    }
    el.upgradeEmpty.classList.add('is-hidden');
    el.upgradeContinueWrap.classList.add('is-hidden');
    renderUpgradeChoices(choices);
    syncHUD(true);
  }

  function renderUpgradeChoices(choices) {
    var html = '';
    for (var i = 0; i < choices.length; i += 1) {
      var choice = choices[i];
      var pips = '';
      for (var p = 0; p < choice.max; p += 1) {
        pips += '<i class="' + (p < choice.level ? 'on' : '') + '"></i>';
      }
      html += '<button class="upgrade-choice" type="button" data-upgrade="' + choice.id + '" style="color:' + choice.color + '" aria-label="选择强化 ' + choice.name + '">' +
        '<span class="upgrade-icon">' + choice.icon + '</span>' +
        '<span class="upgrade-tag">' + choice.tag + ' · ' + choice.en + '</span>' +
        '<strong>' + choice.name + '</strong>' +
        '<small>Lv.' + choice.level + ' / ' + choice.max + '</small>' +
        '<p>' + choice.effect + '</p>' +
        '<span class="upgrade-level"><span class="upgrade-pips">' + pips + '</span><span class="level-next">' + (choice.level + 1) + ' 级</span></span>' +
        '</button>';
    }
    el.upgradeChoices.innerHTML = html;
  }

  function finishUpgradeContext() {
    if (!game) return;
    if (game.upgradeContext === 'supply') {
      closeModals();
      advanceSea();
      return;
    }
    game.pendingLevels = Math.max(0, game.pendingLevels - 1);
    if (game.pendingLevels > 0) {
      openUpgradeScreen('level');
      return;
    }
    closeModals();
    mode = 'playing';
    syncHUD(true);
  }

  function chooseUpgrade(id) {
    if (!game || mode !== 'upgrade' || game.upgradeResolving) return;
    var def = E.getUpgrade(id);
    if (!def) return;
    game.upgradeResolving = true;
    var previousMax = game.stats.maxHp;
    game.upgrades = E.incrementUpgrade(game.upgrades, id);
    game.stats = E.createStats(game.upgrades);
    var newMax = game.stats.maxHp;
    game.player.maxHull = newMax;
    if (newMax > previousMax) {
      game.player.hull = Math.min(newMax, game.player.hull + (newMax - previousMax));
    }
    game.player.hull = Math.min(game.player.maxHull, game.player.hull);
    audio.upgrade();
    showFieldNote('强化生效 · ' + def.name + ' Lv.' + game.upgrades[id], 3.2);
    showToast('获得强化：' + def.name + ' · Lv.' + game.upgrades[id], 'gold');
    finishUpgradeContext();
  }

  function continueWithNoUpgrade() {
    if (!game || mode !== 'upgrade') return;
    var heal = Math.round(game.player.maxHull * 0.12);
    game.player.hull = Math.min(game.player.maxHull, game.player.hull + heal);
    showToast('共鸣转化为修补 · 船体 +' + heal, 'gold');
    finishUpgradeContext();
  }

  function gainXP(amount) {
    if (!game) return;
    var gained = Math.max(1, Math.round(Number(amount) * game.stats.xpMul));
    game.xp += gained;
    game.salvage += gained;
    while (game.xp >= game.xpNext) {
      game.xp -= game.xpNext;
      game.level += 1;
      game.xpNext = E.xpForLevel(game.level);
      game.pendingLevels += 1;
    }
    if (game.pendingLevels > 0 && mode === 'playing') {
      openUpgradeScreen('level');
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Input and player actions                                          */
  /* ------------------------------------------------------------------ */

  function getMoveVector() {
    var x = 0;
    var y = 0;
    if (keys.KeyW || keys.ArrowUp) y -= 1;
    if (keys.KeyS || keys.ArrowDown) y += 1;
    if (keys.KeyA || keys.ArrowLeft) x -= 1;
    if (keys.KeyD || keys.ArrowRight) x += 1;
    if (game && game.touch.active) {
      x += game.touch.x;
      y += game.touch.y;
    }
    var len = Math.sqrt(x * x + y * y);
    if (len > 1) {
      x /= len;
      y /= len;
    }
    return { x: x, y: y, length: Math.min(1, len) };
  }

  function performAction(action) {
    audio.ensure();
    if (!game || mode !== 'playing') return;
    if (action === 'dash') doDash();
    else if (action === 'shock') doShock();
    else if (action === 'repair') doRepair();
    else if (action === 'auto') toggleAutoFire();
  }

  function doDash() {
    var player = game.player;
    if (!player || player.dashCooldown > 0 || player.dashTime > 0) return;
    var input = getMoveVector();
    var dx = input.x;
    var dy = input.y;
    if (Math.abs(dx) + Math.abs(dy) < 0.08) {
      dx = Math.cos(player.aimAngle);
      dy = Math.sin(player.aimAngle);
    }
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    dx /= len;
    dy /= len;
    player.dashTime = 0.19;
    player.dashDirX = dx;
    player.dashDirY = dy;
    player.vx = dx * 690;
    player.vy = dy * 690;
    player.invuln = Math.max(player.invuln, game.stats.dashInvuln);
    player.dashCooldown = 4 * game.stats.cooldownMul;
    player.dashHits = [];
    game.shake = Math.max(game.shake, 5);
    addShockwave(player.x, player.y, 26, 68, 'rgba(146, 218, 205, 0.6)', 0.42);
    for (var i = 0; i < 16; i += 1) {
      var a = Math.atan2(-dy, -dx) + (Math.random() - 0.5) * 0.9;
      addParticle(player.x, player.y, Math.cos(a) * (50 + Math.random() * 100), Math.sin(a) * (50 + Math.random() * 100), 0.38, 4 + Math.random() * 5, 'rgba(141, 215, 204, 0.7)', 'splash');
    }
    audio.dash();
    syncHUD(true);
  }

  function doShock() {
    var player = game.player;
    if (!player || player.shockCooldown > 0) return;
    var radius = game.stats.shockRadius;
    player.shockCooldown = 9 * game.stats.cooldownMul;
    var cleared = 0;
    for (var i = game.enemyBullets.length - 1; i >= 0; i -= 1) {
      var bullet = game.enemyBullets[i];
      if (distance(player.x, player.y, bullet.x, bullet.y) <= radius + bullet.radius) {
        game.enemyBullets.splice(i, 1);
        cleared += 1;
        addParticle(bullet.x, bullet.y, (Math.random() - 0.5) * 80, (Math.random() - 0.5) * 80, 0.32, 4, 'rgba(157, 225, 214, 0.72)', 'spark');
      }
    }
    var victims = game.enemies.slice();
    for (var j = 0; j < victims.length; j += 1) {
      var enemy = victims[j];
      if (enemy.dead) continue;
      var dist = distance(player.x, player.y, enemy.x, enemy.y);
      if (dist <= radius + enemy.radius) {
        damageEnemy(enemy, game.stats.shockDamage, { source: 'shock' });
        if (!enemy.dead) {
          var pushAngle = Math.atan2(enemy.y - player.y, enemy.x - player.x);
          enemy.x += Math.cos(pushAngle) * 46;
          enemy.y += Math.sin(pushAngle) * 46;
          enemy.stun = Math.max(enemy.stun, 0.55);
        }
      }
    }
    if (game.boss && !game.boss.dead) {
      if (distance(player.x, player.y, game.boss.x, game.boss.y) <= radius + game.boss.radius) {
        damageBoss(game.stats.shockDamage * 0.75, false);
      }
    }
    for (var s = game.strikes.length - 1; s >= 0; s -= 1) {
      if (distance(player.x, player.y, game.strikes[s].x, game.strikes[s].y) <= radius * 0.8) {
        game.strikes.splice(s, 1);
      }
    }
    addShockwave(player.x, player.y, 20, radius, 'rgba(141, 228, 216, 0.8)', 0.55);
    addShockwave(player.x, player.y, 10, radius * 0.65, 'rgba(255, 223, 158, 0.56)', 0.34);
    game.shake = Math.max(game.shake, 11);
    game.screenFlash = Math.min(1, game.screenFlash + 0.18);
    audio.shock();
    if (cleared > 0) showToast('震荡清除了 ' + cleared + ' 发敌弹', 'gold');
    syncHUD(true);
  }

  function doRepair() {
    var player = game.player;
    if (!player) return;
    if (player.repairCharges <= 0) {
      showToast('修补工具不足 · 可在海域补给中获得', 'danger');
      return;
    }
    if (player.hull >= player.maxHull - 0.5) {
      showToast('船体完好，无需修补', 'gold');
      return;
    }
    var heal = Math.max(1, Math.round(player.maxHull * 0.30));
    player.repairCharges -= 1;
    player.hull = Math.min(player.maxHull, player.hull + heal);
    audio.repair();
    addShockwave(player.x, player.y, 18, 64, 'rgba(255, 207, 131, 0.62)', 0.55);
    for (var i = 0; i < 16; i += 1) {
      addParticle(player.x, player.y, (Math.random() - 0.5) * 70, -20 - Math.random() * 70, 0.7, 3 + Math.random() * 4, 'rgba(255, 214, 147, 0.8)', 'ember');
    }
    showToast('船体修补 +' + heal + ' · 剩余工具 ' + player.repairCharges, 'gold');
    syncHUD(true);
  }

  function toggleAutoFire() {
    if (!game) return;
    game.autoFire = !game.autoFire;
    audio.tone(600, 0.07, 'triangle', 0.025, game.autoFire ? 140 : -140);
    showToast(game.autoFire ? '自动开火已开启' : '自动开火已关闭 · 按住鼠标仍可手动射击', 'gold');
    syncHUD(true);
  }

  /* ------------------------------------------------------------------ */
  /*  Spawn helpers and wave director                                   */
  /* ------------------------------------------------------------------ */

  function findOpenPoint(cx, cy, minDist, maxDist, buffer) {
    var rng = game.waveRng;
    var fallbackX = cx;
    var fallbackY = cy;
    for (var attempt = 0; attempt < 28; attempt += 1) {
      var angle = rng() * TAU;
      var dist = minDist + rng() * Math.max(40, maxDist - minDist);
      var x = clamp(cx + Math.cos(angle) * dist, 80, WORLD.w - 80);
      var y = clamp(cy + Math.sin(angle) * dist, 80, WORLD.h - 80);
      fallbackX = x;
      fallbackY = y;
      var clear = true;
      for (var i = 0; i < game.obstacles.length; i += 1) {
        var obstacle = game.obstacles[i];
        if (E.circleCollision(x, y, buffer + 10, obstacle.x, obstacle.y, obstacle.r)) {
          clear = false;
          break;
        }
      }
      if (clear) return { x: x, y: y };
    }
    var safe = E.resolveCircle(fallbackX, fallbackY, buffer, game.obstacles, game.world);
    return { x: safe.x, y: safe.y };
  }

  function spawnEnemy(type, x, y, summoned) {
    if (!game || !E.ENEMY_BASE[type]) return null;
    if (game.enemies.length >= 52) return null;
    var stats = E.enemyStats(type, game.seaIndex, game.elapsed, game.difficultyKey);
    var player = game.player;
    var enemy = {
      id: game.nextId++,
      type: type,
      x: x,
      y: y,
      vx: 0,
      vy: 0,
      radius: stats.radius,
      hp: stats.hp,
      maxHp: stats.hp,
      speed: stats.speed,
      damage: stats.damage,
      xp: stats.xp,
      score: stats.score,
      angle: Math.atan2((player ? player.y : y + 1) - y, (player ? player.x : x + 1) - x),
      fireTimer: 1.3 + Math.random() * 1.8,
      mode: 'stalk',
      modeTimer: 0,
      chargeCooldown: 1.2 + Math.random() * 2.4,
      stun: 0,
      hitFlash: 0,
      burnTime: 0,
      burnDps: 0,
      emberTimer: 0.2,
      wobble: Math.random() * TAU,
      dead: false,
      spawnFlash: 0.38,
      summoned: Boolean(summoned)
    };
    var safe = E.resolveCircle(x, y, enemy.radius * 0.9, game.obstacles, game.world);
    enemy.x = safe.x;
    enemy.y = safe.y;
    game.enemies.push(enemy);
    if (summoned) {
      addShockwave(enemy.x, enemy.y, 8, 42, 'rgba(230, 153, 104, 0.5)', 0.45);
      burstParticles(enemy.x, enemy.y, 10, 'rgba(222, 145, 92, 0.75)', 'ember');
    }
    return enemy;
  }

  function queueEncounter() {
    if (!game || !game.player) return;
    if (game.enemies.length + game.spawnQueue.length >= 42) return;
    var types = E.rollEncounter(game.seaIndex, game.elapsed, game.waveRng, game.difficultyKey);
    var baseDist = Math.max(520, Math.min(940, Math.max(view.w, view.h) * 0.68 + 110));
    var counts = {};
    for (var i = 0; i < types.length; i += 1) {
      var type = types[i];
      var point = findOpenPoint(game.player.x, game.player.y, Math.max(380, baseDist * 0.82), baseDist + 150, 22);
      var delay = 0.72 + game.waveRng() * 0.52;
      game.spawnQueue.push({ x: point.x, y: point.y, type: type, t: delay, total: delay });
      counts[type] = (counts[type] || 0) + 1;
    }
    if (game.waveAnnounceTimer <= 0) {
      var labels = [];
      for (var key in counts) {
        if (Object.prototype.hasOwnProperty.call(counts, key)) {
          labels.push((ENEMY_LABEL[key] || key) + ' ×' + counts[key]);
        }
      }
      showToast('灯标预警 · 敌影接近：' + labels.join(' / '), 'danger');
      audio.warning();
      game.waveAnnounceTimer = 1.4;
    }
  }

  function spawnBoss() {
    var sea = E.SEAS[game.seaIndex];
    if (!sea || !sea.boss || !game.player) return;
    var stats = E.bossStats(sea.boss, game.difficultyKey);
    var point = findOpenPoint(game.player.x, game.player.y, 360, 480, stats.radius + 24);
    var boss = {
      kind: sea.boss,
      name: stats.name,
      en: stats.en,
      x: point.x,
      y: point.y,
      radius: stats.radius,
      hp: stats.hp,
      maxHp: stats.hp,
      damage: stats.damage,
      score: stats.score,
      angle: Math.atan2(game.player.y - point.y, game.player.x - point.x),
      attackTimer: 2.2,
      telegraph: null,
      lastPattern: null,
      spiral: null,
      sweep: null,
      delayed: [],
      phase: 1,
      intro: 1.35,
      hitFlash: 0,
      contactCooldown: 0,
      deathTimer: 0,
      deathBurst: 0,
      dead: false,
      enraged: false,
      orbitDir: game.waveRng() > 0.5 ? 1 : -1,
      seed: game.waveRng() * 1000
    };
    game.boss = boss;
    game.bossSpawned = true;
    game.bossDefeated = false;
    game.shake = Math.max(game.shake, 13);
    game.screenFlash = Math.min(1, game.screenFlash + 0.42);
    audio.bossSpawn();
    showToast('深海首领现身 · ' + stats.name, 'danger');
    showFieldNote('首领「' + stats.name + '」封锁了航路。半血后会进入狂暴阶段。', 6);
    for (var i = 0; i < 26; i += 1) {
      var a = Math.random() * TAU;
      var d = 30 + Math.random() * 110;
      addParticle(point.x + Math.cos(a) * d, point.y + Math.sin(a) * d, Math.cos(a) * 65, Math.sin(a) * 65, 0.9, 4 + Math.random() * 7, 'rgba(225, 160, 96, 0.8)', 'ember');
    }
    syncHUD(true);
  }

  function updateSpawning(dt) {
    var sea = E.SEAS[game.seaIndex];
    game.waveAnnounceTimer = Math.max(0, game.waveAnnounceTimer - dt);
    game.bossBlockedCooldown = Math.max(0, game.bossBlockedCooldown - dt);

    for (var i = game.spawnQueue.length - 1; i >= 0; i -= 1) {
      var queued = game.spawnQueue[i];
      queued.t -= dt;
      if (queued.t <= 0) {
        spawnEnemy(queued.type, queued.x, queued.y, false);
        addShockwave(queued.x, queued.y, 10, 52, 'rgba(230, 185, 109, 0.45)', 0.4);
        game.spawnQueue.splice(i, 1);
      }
    }

    game.spawnTimer -= dt;
    if (game.spawnTimer <= 0) {
      queueEncounter();
      var interval = Math.max(0.95, (2.55 - game.seaIndex * 0.08 - Math.min(35, game.elapsed) * 0.012) / game.difficulty.spawnMul);
      if (game.boss && !game.boss.dead) interval *= 1.35;
      game.spawnTimer = interval * (0.85 + Math.random() * 0.3);
    }

    if (sea.boss && !game.bossSpawned && !game.bossDefeated && game.elapsed >= sea.bossAt) {
      spawnBoss();
    }

    if (game.seaIndex >= 3) {
      game.artilleryTimer -= dt;
      if (game.artilleryTimer <= 0) {
        var count = 2 + (game.elapsed > 28 ? 1 : 0) + (game.difficultyKey === 'storm' ? 1 : 0);
        var volley = E.makeArtilleryVolley(game.waveRng, game.player.x, game.player.y, count, 1, game.difficultyKey);
        for (var v = 0; v < volley.length; v += 1) {
          var shot = volley[v];
          game.strikes.push({
            x: shot.x,
            y: shot.y,
            radius: shot.radius,
            t: shot.delay,
            total: shot.delay,
            damage: shot.damage,
            source: 'artillery'
          });
        }
        showToast('海面炮雨 · 立即离开红色预警圈', 'danger');
        audio.artillery();
        game.artilleryTimer = Math.max(5.8, 9.6 - game.seaIndex * 0.5) / game.difficulty.spawnMul;
      }
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Simulation: player, weapons, enemies, bosses, pickups, effects     */
  /* ------------------------------------------------------------------ */

  function screenToWorld(sx, sy) {
    if (!game) return { x: sx, y: sy };
    return {
      x: game.camera.x - view.w / 2 + sx,
      y: game.camera.y - view.h / 2 + sy
    };
  }

  function acquireAutoTarget() {
    if (!game) return null;
    var player = game.player;
    if (!player) return null;
    if (game.boss && !game.boss.dead) {
      var bossDist = distance(player.x, player.y, game.boss.x, game.boss.y);
      if (bossDist <= 940) {
        return { x: game.boss.x, y: game.boss.y, entity: game.boss, isBoss: true };
      }
    }
    var best = null;
    var bestDist = 680;
    for (var i = 0; i < game.enemies.length; i += 1) {
      var enemy = game.enemies[i];
      if (enemy.dead) continue;
      var d = distance(player.x, player.y, enemy.x, enemy.y);
      if (d < bestDist) {
        bestDist = d;
        best = enemy;
      }
    }
    return best ? { x: best.x, y: best.y, entity: best, isBoss: false } : null;
  }

  function updatePlayer(dt) {
    var player = game.player;
    if (!player || player.dead) return;
    var stats = game.stats;
    player.invuln = Math.max(0, player.invuln - dt);
    player.hitFlash = Math.max(0, player.hitFlash - dt);
    player.bumpCooldown = Math.max(0, player.bumpCooldown - dt);
    player.fireTimer = Math.max(0, player.fireTimer - dt);
    player.dashCooldown = Math.max(0, player.dashCooldown - dt);
    player.shockCooldown = Math.max(0, player.shockCooldown - dt);

    if (player.overheated) {
      player.heat = Math.max(0, player.heat - stats.heatCoolRate * 1.18 * dt);
      if (player.heat <= stats.heatUnlock) {
        player.overheated = false;
        showToast('舰炮散热完成 · 可以再次开火', 'gold');
        audio.tone(420, 0.1, 'triangle', 0.026, 80);
      }
    } else {
      player.heat = Math.max(0, player.heat - stats.heatCoolRate * dt);
    }

    var input = getMoveVector();
    if (player.dashTime > 0) {
      player.dashTime -= dt;
      player.vx = player.dashDirX * 690;
      player.vy = player.dashDirY * 690;
      if (Math.random() < dt * 48) {
        addParticle(player.x, player.y, -player.dashDirX * 40, -player.dashDirY * 40, 0.35, 17, 'rgba(133, 209, 198, 0.18)', 'ghost');
      }
      if (player.dashTime <= 0) {
        player.vx *= 0.34;
        player.vy *= 0.34;
      }
    } else {
      var targetVX = input.x * stats.moveSpeed;
      var targetVY = input.y * stats.moveSpeed;
      var acceleration = 1 - Math.exp(-dt * (input.length > 0.08 ? 7.5 : 3.0));
      player.vx += (targetVX - player.vx) * acceleration;
      player.vy += (targetVY - player.vy) * acceleration;
    }

    var oldX = player.x;
    var oldY = player.y;
    player.x += player.vx * dt;
    player.y += player.vy * dt;

    var solved = E.resolveCircle(player.x, player.y, player.radius * 0.78, game.obstacles, game.world);
    if (solved.hit) {
      var impactSpeed = Math.sqrt(player.vx * player.vx + player.vy * player.vy);
      player.x = solved.x;
      player.y = solved.y;
      if (player.dashTime > 0) {
        player.dashTime = 0;
        game.shake = Math.max(game.shake, 9);
      }
      player.vx *= 0.25;
      player.vy *= 0.25;
      if (impactSpeed > 90 && player.bumpCooldown <= 0) {
        player.bumpCooldown = 0.45;
        audio.bump();
        game.shake = Math.max(game.shake, 4);
        for (var s = 0; s < 7; s += 1) {
          addParticle(player.x, player.y, (Math.random() - 0.5) * 100, (Math.random() - 0.5) * 100, 0.4, 3 + Math.random() * 4, 'rgba(203, 192, 147, 0.65)', 'splash');
        }
      }
    }

    if (player.dashTime > 0) {
      var dashVictims = game.enemies.slice();
      for (var d = 0; d < dashVictims.length; d += 1) {
        var enemy = dashVictims[d];
        if (enemy.dead || player.dashHits.indexOf(enemy.id) >= 0) continue;
        if (E.circleCollision(player.x, player.y, player.radius + 4, enemy.x, enemy.y, enemy.radius)) {
          player.dashHits.push(enemy.id);
          damageEnemy(enemy, stats.dashDamage, { source: 'dash' });
          if (!enemy.dead) {
            var push = Math.atan2(enemy.y - player.y, enemy.x - player.x);
            enemy.x += Math.cos(push) * 32;
            enemy.y += Math.sin(push) * 32;
          }
          addShockwave(enemy.x, enemy.y, 5, 34, 'rgba(150, 220, 210, 0.5)', 0.3);
          game.shake = Math.max(game.shake, 4);
        }
      }
      if (game.boss && !game.boss.dead && player.dashHits.indexOf('boss') < 0 &&
          E.circleCollision(player.x, player.y, player.radius + 6, game.boss.x, game.boss.y, game.boss.radius * 0.86)) {
        player.dashHits.push('boss');
        damageBoss(stats.dashDamage, false);
        game.shake = Math.max(game.shake, 7);
      }
    }

    if (player.dashTime > 0) {
      player.heading = Math.atan2(player.dashDirY, player.dashDirX);
    } else if (input.length > 0.08) {
      player.heading = E.angleLerp(player.heading, Math.atan2(input.y, input.x), 1 - Math.exp(-dt * 9));
    } else {
      var speed = Math.sqrt(player.vx * player.vx + player.vy * player.vy);
      if (speed > 26) {
        player.heading = E.angleLerp(player.heading, Math.atan2(player.vy, player.vx), 1 - Math.exp(-dt * 4.5));
      }
    }

    var aimPoint = null;
    game.aimTarget = null;
    if (game.pointer.active) {
      var mouseWorld = screenToWorld(game.pointer.x, game.pointer.y);
      var snap = null;
      if (game.boss && !game.boss.dead &&
          distance(mouseWorld.x, mouseWorld.y, game.boss.x, game.boss.y) < game.boss.radius + 64) {
        snap = game.boss;
      } else {
        for (var e = 0; e < game.enemies.length; e += 1) {
          var candidate = game.enemies[e];
          if (candidate.dead) continue;
          if (distance(mouseWorld.x, mouseWorld.y, candidate.x, candidate.y) < candidate.radius + 30) {
            snap = candidate;
            break;
          }
        }
      }
      aimPoint = snap ? { x: snap.x, y: snap.y, isBoss: snap === game.boss, entity: snap } :
        { x: mouseWorld.x, y: mouseWorld.y, isBoss: false, entity: null };
      game.aimTarget = aimPoint;
    } else if (game.autoFire) {
      game.aimTarget = acquireAutoTarget();
      aimPoint = game.aimTarget;
    }

    if (aimPoint) {
      var desiredAim = Math.atan2(aimPoint.y - player.y, aimPoint.x - player.x);
      player.aimAngle = E.angleLerp(player.aimAngle, desiredAim, 1 - Math.exp(-dt * 19));
    }

    if (game.pointer.active || (game.autoFire && game.aimTarget)) {
      tryPlayerFire();
    }

    if (player.dashTime <= 0) {
      var velocity = Math.sqrt(player.vx * player.vx + player.vy * player.vy);
      player.trailTimer -= dt;
      if (velocity > 34 && player.trailTimer <= 0) {
        player.trailTimer = 0.055;
        var sternX = player.x - Math.cos(player.heading) * 21;
        var sternY = player.y - Math.sin(player.heading) * 21;
        addParticle(sternX + (Math.random() - 0.5) * 8, sternY + (Math.random() - 0.5) * 8,
          -player.vx * 0.1 + (Math.random() - 0.5) * 18,
          -player.vy * 0.1 + (Math.random() - 0.5) * 18,
          0.72, 6 + Math.random() * 8, 'rgba(155, 204, 194, 0.28)', 'wake');
      }
    }

    if (Math.abs(player.x - oldX) + Math.abs(player.y - oldY) > 0.01 && Math.random() < dt * 7) {
      addParticle(player.x - Math.cos(player.heading) * 20, player.y - Math.sin(player.heading) * 20,
        (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30, 0.8, 2.4, 'rgba(255, 206, 126, 0.6)', 'ember');
    }
  }

  function tryPlayerFire() {
    var player = game.player;
    if (!player || player.dead || player.fireTimer > 0 || player.overheated) return;
    var count = game.stats.projectiles;
    var spread = game.stats.spread;
    var angle = player.aimAngle;
    for (var i = 0; i < count; i += 1) {
      var offset = count > 1 ? (i - (count - 1) / 2) * spread : 0;
      var shotAngle = angle + offset;
      var crit = Math.random() < game.stats.critChance;
      game.playerBullets.push({
        x: player.x + Math.cos(shotAngle) * 27,
        y: player.y + Math.sin(shotAngle) * 27,
        vx: Math.cos(shotAngle) * 720,
        vy: Math.sin(shotAngle) * 720,
        radius: 3,
        damage: game.stats.damage * (crit ? game.stats.critMultiplier : 1),
        crit: crit,
        pierceLeft: game.stats.pierce,
        hitIds: [],
        life: 1.42,
        source: 'gun',
        angle: shotAngle
      });
    }
    addParticle(
      player.x + Math.cos(angle) * 32,
      player.y + Math.sin(angle) * 32,
      Math.cos(angle) * 120,
      Math.sin(angle) * 120,
      0.18, 7, 'rgba(255, 224, 155, 0.95)', 'muzzle'
    );
    game.shake = Math.max(game.shake, 1.3);
    player.heat += game.stats.heatPerVolley;
    if (player.heat >= 100) {
      player.heat = 100;
      player.overheated = true;
      showToast('舰炮过热 · 散热至 28 以下才能继续开火', 'danger');
      audio.warning();
      syncHUD(true);
    }
    player.fireTimer = game.stats.fireInterval;
    audio.shoot();
  }

  function applyBulletHit(enemy, bullet, hitBoss) {
    if (hitBoss) {
      damageBoss(bullet.damage, bullet.crit);
      if (game.boss && !game.boss.dead && game.stats.burnDps > 0) {
        game.boss.burnDps = game.stats.burnDps;
        game.boss.burnTime = game.stats.burnDuration;
      }
    } else {
      damageEnemy(enemy, bullet.damage, { crit: bullet.crit, source: 'gun' });
      if (!enemy.dead && game.stats.burnDps > 0) {
        enemy.burnDps = game.stats.burnDps;
        enemy.burnTime = game.stats.burnDuration;
      }
    }

    if (bullet.crit) {
      addFloater(hitBoss ? game.boss.x : enemy.x, (hitBoss ? game.boss.y : enemy.y) - 20, '暴击 ' + Math.round(bullet.damage), '#ffe3a2');
    }

    if (game.stats.blastLevel > 0) {
      var originX = hitBoss ? game.boss.x : enemy.x;
      var originY = hitBoss ? game.boss.y : enemy.y;
      var radius = game.stats.blastRadius;
      var splash = game.stats.damage * game.stats.blastRatio;
      var nearby = game.enemies.slice();
      for (var i = 0; i < nearby.length; i += 1) {
        var other = nearby[i];
        if (other.dead || (!hitBoss && other === enemy)) continue;
        if (distance(originX, originY, other.x, other.y) <= radius + other.radius) {
          damageEnemy(other, splash, { source: 'blast' });
        }
      }
      if (!hitBoss && game.boss && !game.boss.dead &&
          distance(originX, originY, game.boss.x, game.boss.y) <= radius + game.boss.radius) {
        damageBoss(splash, false);
      }
      addShockwave(originX, originY, 5, radius, 'rgba(255, 158, 86, 0.62)', 0.34);
      burstParticles(originX, originY, 8, 'rgba(255, 157, 82, 0.85)', 'ember');
    }

    if (Math.random() < 0.22) {
      burstParticles(hitBoss ? game.boss.x : enemy.x, hitBoss ? game.boss.y : enemy.y, 3, 'rgba(255, 218, 148, 0.8)', 'spark');
    }
    audio.hit(bullet.crit);
  }

  function damageEnemy(enemy, amount, options) {
    if (!enemy || enemy.dead || !game) return;
    var opts = options || {};
    var dealt = Math.max(0, Number(amount) || 0);
    if (dealt <= 0) return;
    enemy.hp -= dealt;
    enemy.hitFlash = 0.1;
    if (opts.crit) {
      addFloater(enemy.x, enemy.y - enemy.radius - 10, '暴击 ' + Math.round(dealt), '#ffe3a2');
    }
    if (enemy.hp <= 0) {
      killEnemy(enemy, { source: opts.source || 'gun' });
    }
  }

  function updatePlayerBullets(dt) {
    for (var i = game.playerBullets.length - 1; i >= 0; i -= 1) {
      var bullet = game.playerBullets[i];
      bullet.life -= dt;
      bullet.x += bullet.vx * dt;
      bullet.y += bullet.vy * dt;
      var remove = bullet.life <= 0;

      if (!remove) {
        for (var o = 0; o < game.obstacles.length; o += 1) {
          var obstacle = game.obstacles[o];
          if (E.circleCollision(bullet.x, bullet.y, bullet.radius, obstacle.x, obstacle.y, obstacle.r)) {
            addParticle(bullet.x, bullet.y, (Math.random() - 0.5) * 65, (Math.random() - 0.5) * 65, 0.35, 3, 'rgba(211, 206, 162, 0.7)', 'splash');
            remove = true;
            break;
          }
        }
      }

      if (!remove) {
        for (var e = 0; e < game.enemies.length; e += 1) {
          var enemy = game.enemies[e];
          if (!enemy || enemy.dead || bullet.hitIds.indexOf(enemy.id) >= 0) continue;
          if (E.circleCollision(bullet.x, bullet.y, bullet.radius + 1.5, enemy.x, enemy.y, enemy.radius)) {
            bullet.hitIds.push(enemy.id);
            applyBulletHit(enemy, bullet, false);
            bullet.pierceLeft -= 1;
            if (bullet.pierceLeft < 0) {
              remove = true;
              break;
            }
          }
        }
      }

      if (!remove && game.boss && !game.boss.dead && bullet.hitIds.indexOf('boss') < 0) {
        if (E.circleCollision(bullet.x, bullet.y, bullet.radius + 2, game.boss.x, game.boss.y, game.boss.radius * 0.9)) {
          bullet.hitIds.push('boss');
          applyBulletHit(null, bullet, true);
          remove = true;
        }
      }

      if (remove) {
        game.playerBullets.splice(i, 1);
      }
    }
  }

  function fireEnemyBullet(x, y, angle, speed, damage, options) {
    if (game.enemyBullets.length >= 360) return;
    var opts = options || {};
    game.enemyBullets.push({
      x: x,
      y: y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: opts.radius || 5,
      damage: damage,
      life: opts.life || 7,
      color: opts.color || '#e6a06e',
      kind: opts.kind || 'orb',
      angle: angle,
      spin: Math.random() * TAU
    });
  }

  function updateEnemies(dt) {
    var player = game.player;
    if (!player) return;
    for (var i = game.enemies.length - 1; i >= 0; i -= 1) {
      var enemy = game.enemies[i];
      if (!enemy || enemy.dead) continue;
      enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);
      enemy.spawnFlash = Math.max(0, enemy.spawnFlash - dt);
      enemy.stun = Math.max(0, enemy.stun - dt);
      enemy.chargeCooldown = Math.max(0, enemy.chargeCooldown - dt);

      if (enemy.burnTime > 0) {
        enemy.burnTime -= dt;
        enemy.hp -= enemy.burnDps * dt;
        enemy.emberTimer -= dt;
        if (enemy.emberTimer <= 0) {
          enemy.emberTimer = 0.16 + Math.random() * 0.2;
          addParticle(enemy.x + (Math.random() - 0.5) * enemy.radius, enemy.y - enemy.radius * 0.4,
            (Math.random() - 0.5) * 25, -25 - Math.random() * 30, 0.55, 2 + Math.random() * 2.4, 'rgba(255, 139, 77, 0.9)', 'ember');
        }
        if (enemy.hp <= 0) {
          killEnemy(enemy, { source: 'burn' });
          continue;
        }
      }

      var dx = player.x - enemy.x;
      var dy = player.y - enemy.y;
      var dist = Math.sqrt(dx * dx + dy * dy) || 1;
      var toPlayer = Math.atan2(dy, dx);
      var moveScale = enemy.stun > 0 ? 0 : 1;

      enemy.angle = E.angleLerp(enemy.angle, toPlayer, 1 - Math.exp(-dt * 2.8));

      if (enemy.type === 'chaser') {
        if (moveScale) {
          enemy.x += (dx / dist) * enemy.speed * dt;
          enemy.y += (dy / dist) * enemy.speed * dt;
          enemy.x += Math.cos(game.elapsed * 2.3 + enemy.wobble) * 10 * dt;
          enemy.y += Math.sin(game.elapsed * 1.9 + enemy.wobble) * 10 * dt;
        }
        if (dist < enemy.radius + player.radius * 0.74) {
          damagePlayer(enemy.damage);
          var knock = Math.atan2(enemy.y - player.y, enemy.x - player.x);
          enemy.x += Math.cos(knock) * 28;
          enemy.y += Math.sin(knock) * 28;
        }
      } else if (enemy.type === 'gunner') {
        var moveDir = dist > 355 ? 1 : (dist < 235 ? -1 : 0);
        var strafe = Math.sin(game.elapsed * 0.85 + enemy.wobble) * 0.55;
        if (moveScale) {
          enemy.x += (Math.cos(toPlayer) * moveDir + Math.cos(toPlayer + Math.PI / 2) * strafe) * enemy.speed * dt;
          enemy.y += (Math.sin(toPlayer) * moveDir + Math.sin(toPlayer + Math.PI / 2) * strafe) * enemy.speed * dt;
        }
        enemy.fireTimer -= dt * moveScale;
        if (enemy.fireTimer <= 0 && dist < 610) {
          var muzzleX = enemy.x + Math.cos(toPlayer) * (enemy.radius + 8);
          var muzzleY = enemy.y + Math.sin(toPlayer) * (enemy.radius + 8);
          fireEnemyBullet(muzzleX, muzzleY, toPlayer, 188, enemy.damage * 0.8, { radius: 5, color: '#df9b68', kind: 'orb' });
          enemy.fireTimer = Math.max(1.45, 2.8 - game.seaIndex * 0.08);
          audio.enemyShot();
          addParticle(muzzleX, muzzleY, Math.cos(toPlayer) * 40, Math.sin(toPlayer) * 40, 0.25, 5, 'rgba(232, 168, 101, 0.7)', 'muzzle');
        }
      } else if (enemy.type === 'rammer') {
        if (enemy.mode === 'stalk') {
          if (moveScale) {
            enemy.x += (dx / dist) * enemy.speed * 0.72 * dt;
            enemy.y += (dy / dist) * enemy.speed * 0.72 * dt;
          }
          if (dist < 430 && enemy.chargeCooldown <= 0) {
            enemy.mode = 'windup';
            enemy.modeTimer = 0.9;
          }
        } else if (enemy.mode === 'windup') {
          enemy.modeTimer -= dt;
          enemy.angle = E.angleLerp(enemy.angle, toPlayer, 1 - Math.exp(-dt * 5));
          if (enemy.modeTimer <= 0) {
            enemy.mode = 'charge';
            enemy.modeTimer = 0.62;
            enemy.chargeAngle = toPlayer;
            audio.warning();
          }
        } else if (enemy.mode === 'charge') {
          enemy.modeTimer -= dt;
          enemy.x += Math.cos(enemy.chargeAngle) * 465 * dt;
          enemy.y += Math.sin(enemy.chargeAngle) * 465 * dt;
          enemy.angle = enemy.chargeAngle;
          if (dist < enemy.radius + player.radius * 0.9) {
            damagePlayer(enemy.damage * 1.15);
            enemy.mode = 'recover';
            enemy.modeTimer = 0.8;
            enemy.chargeCooldown = 3.2;
          }
          if (enemy.modeTimer <= 0) {
            enemy.mode = 'recover';
            enemy.modeTimer = 0.7;
            enemy.chargeCooldown = 2.8;
          }
        } else {
          enemy.modeTimer -= dt;
          if (moveScale) {
            enemy.x += (dx / dist) * enemy.speed * 0.25 * dt;
            enemy.y += (dy / dist) * enemy.speed * 0.25 * dt;
          }
          if (enemy.modeTimer <= 0) enemy.mode = 'stalk';
        }
        if (enemy.mode === 'stalk' && dist < enemy.radius + player.radius * 0.72) {
          damagePlayer(enemy.damage * 0.8);
        }
      } else if (enemy.type === 'mine') {
        if (moveScale) {
          enemy.x += Math.cos(game.elapsed * 0.35 + enemy.wobble) * enemy.speed * 0.5 * dt;
          enemy.y += Math.sin(game.elapsed * 0.29 + enemy.wobble) * enemy.speed * 0.5 * dt;
        }
        if (dist < enemy.radius + player.radius + 3) {
          damagePlayer(enemy.damage);
          addShockwave(enemy.x, enemy.y, 12, 86, 'rgba(235, 127, 96, 0.7)', 0.5);
          burstParticles(enemy.x, enemy.y, 22, 'rgba(255, 140, 86, 0.85)', 'ember');
          killEnemy(enemy, { source: 'mine', noReward: true });
          continue;
        }
      }

      var solved = E.resolveCircle(enemy.x, enemy.y, enemy.radius * 0.88, game.obstacles, game.world);
      if (solved.hit) {
        enemy.x = solved.x;
        enemy.y = solved.y;
        if (enemy.mode === 'charge') {
          enemy.mode = 'recover';
          enemy.modeTimer = 0.65;
          enemy.chargeCooldown = 2.7;
        }
      }
    }
  }

  function updateBoss(dt) {
    var boss = game.boss;
    if (!boss) return;
    boss.hitFlash = Math.max(0, boss.hitFlash - dt);
    boss.contactCooldown = Math.max(0, boss.contactCooldown - dt);
    boss.intro = Math.max(0, boss.intro - dt);

    if (boss.dead) {
      boss.deathTimer -= dt;
      boss.deathBurst -= dt;
      if (boss.deathBurst <= 0) {
        boss.deathBurst = 0.17;
        var a = Math.random() * TAU;
        var d = Math.random() * boss.radius;
        burstParticles(boss.x + Math.cos(a) * d, boss.y + Math.sin(a) * d, 7, 'rgba(255, 171, 92, 0.85)', 'ember');
        addShockwave(boss.x + Math.cos(a) * d, boss.y + Math.sin(a) * d, 4, 45, 'rgba(255, 198, 123, 0.45)', 0.36);
        if (Math.random() < 0.4) audio.explosion(false);
      }
      if (boss.deathTimer <= 0) game.boss = null;
      return;
    }

    if (boss.burnTime > 0) {
      boss.burnTime -= dt;
      boss.hp -= boss.burnDps * dt;
      boss.emberTimer = (boss.emberTimer || 0) - dt;
      if (boss.emberTimer <= 0) {
        boss.emberTimer = 0.12;
        var ba = Math.random() * TAU;
        addParticle(boss.x + Math.cos(ba) * boss.radius * 0.7, boss.y + Math.sin(ba) * boss.radius * 0.5,
          (Math.random() - 0.5) * 35, -20 - Math.random() * 30, 0.6, 2 + Math.random() * 3, 'rgba(255, 133, 78, 0.9)', 'ember');
      }
      if (boss.hp <= 0) {
        defeatBoss();
        return;
      }
    }

    if (boss.phase === 1 && boss.hp <= boss.maxHp * 0.5) {
      boss.phase = 2;
      boss.enraged = true;
      boss.attackTimer = Math.min(boss.attackTimer, 0.75);
      boss.sweep = null;
      boss.spiral = null;
      game.shake = Math.max(game.shake, 16);
      game.screenFlash = Math.min(1, game.screenFlash + 0.38);
      addShockwave(boss.x, boss.y, 30, 260, 'rgba(238, 117, 85, 0.66)', 0.8);
      showToast('首领狂暴 · ' + boss.name + ' 展开第二形态', 'danger');
      showFieldNote('首领半血狂暴：攻击间隔缩短，弹幕密度上升。', 4.5);
      audio.enrage();
      syncHUD(true);
    }

    var player = game.player;
    if (!player) return;
    var dx = player.x - boss.x;
    var dy = player.y - boss.y;
    var dist = Math.sqrt(dx * dx + dy * dy) || 1;
    var toPlayer = Math.atan2(dy, dx);

    if (boss.intro <= 0) {
      var desired = 285;
      var radial = dist > 370 ? 1 : (dist < 215 ? -1 : 0);
      var tangent = Math.sin(game.elapsed * 0.55 + boss.seed) * 0.5 + boss.orbitDir * 0.32;
      var speed = boss.phase === 2 ? 35 : 26;
      boss.x += (Math.cos(toPlayer) * radial + Math.cos(toPlayer + Math.PI / 2) * tangent) * speed * dt;
      boss.y += (Math.sin(toPlayer) * radial + Math.sin(toPlayer + Math.PI / 2) * tangent) * speed * dt;
      var safe = E.resolveCircle(boss.x, boss.y, boss.radius * 0.85, game.obstacles, game.world);
      boss.x = safe.x;
      boss.y = safe.y;
      boss.angle = E.angleLerp(boss.angle, toPlayer, 1 - Math.exp(-dt * 2));
    }

    if (boss.intro > 0) return;

    if (boss.contactCooldown <= 0 && E.circleCollision(boss.x, boss.y, boss.radius * 0.8, player.x, player.y, player.radius)) {
      damagePlayer(boss.damage * 1.25);
      boss.contactCooldown = 0.9;
      var push = Math.atan2(player.y - boss.y, player.x - boss.x);
      player.x += Math.cos(push) * 30;
      player.y += Math.sin(push) * 30;
    }

    if (boss.sweep) {
      boss.sweep.time -= dt;
      boss.sweep.interval -= dt;
      boss.sweep.angle += dt * 2.15;
      if (boss.sweep.interval <= 0) {
        for (var arm = 0; arm < boss.sweep.arms; arm += 1) {
          var sweepAngle = boss.sweep.angle + (arm / boss.sweep.arms) * TAU;
          fireEnemyBullet(
            boss.x + Math.cos(sweepAngle) * boss.radius * 0.7,
            boss.y + Math.sin(sweepAngle) * boss.radius * 0.7,
            sweepAngle, 164, boss.damage * 0.68,
            { radius: 5, color: '#e8c078', kind: 'orb', life: 6 }
          );
        }
        boss.sweep.interval = 0.115;
        audio.bossShot();
      }
      if (boss.sweep.time <= 0) boss.sweep = null;
    }

    if (boss.spiral) {
      boss.spiral.time -= dt;
      boss.spiral.interval -= dt;
      if (boss.spiral.interval <= 0) {
        boss.spiral.angle += 0.19;
        for (var spiralArm = 0; spiralArm < boss.spiral.arms; spiralArm += 1) {
          var spiralAngle = boss.spiral.angle + (spiralArm / boss.spiral.arms) * TAU;
          fireEnemyBullet(
            boss.x + Math.cos(spiralAngle) * boss.radius * 0.7,
            boss.y + Math.sin(spiralAngle) * boss.radius * 0.7,
            spiralAngle, 138 + boss.phase * 12, boss.damage * 0.61,
            { radius: 5.4, color: '#d99b79', kind: 'orb', life: 6.5 }
          );
        }
        boss.spiral.interval = 0.095;
      }
      if (boss.spiral.time <= 0) boss.spiral = null;
    }

    if (boss.telegraph) {
      boss.telegraph.timer -= dt;
      if (boss.telegraph.timer <= 0) {
        var pattern = boss.telegraph.pattern;
        var telegraphAngle = boss.telegraph.angle;
        boss.telegraph = null;
        executeBossPattern(boss, pattern, telegraphAngle);
        boss.attackTimer = boss.phase === 2 ? 1.55 : 2.2;
      }
    } else if (boss.attackTimer > 0) {
      boss.attackTimer -= dt;
    } else if (!boss.sweep && !boss.spiral) {
      var nextPattern = E.pickBossPattern(boss.kind, boss.phase, game.waveRng, boss.lastPattern);
      boss.lastPattern = nextPattern;
      var timings = {
        bellRing: 0.92, harpoonFan: 0.74, summonMines: 0.68, undertowSpiral: 0.9,
        lampSweep: 1.0, mirrorVolley: 0.84, starfall: 0.98, nightNova: 1.15
      };
      var total = timings[nextPattern] || 0.85;
      boss.telegraph = {
        pattern: nextPattern,
        timer: total,
        total: total,
        angle: toPlayer
      };
      audio.warning();
    }
  }

  function executeBossPattern(boss, pattern, aimAngle) {
    var player = game.player;
    if (!boss || boss.dead || !player) return;
    var angleToPlayer = Math.atan2(player.y - boss.y, player.x - boss.x);
    game.shake = Math.max(game.shake, 5);
    addShockwave(boss.x, boss.y, 12, boss.radius * 2.4, 'rgba(235, 169, 101, 0.35)', 0.5);

    if (pattern === 'bellRing') {
      var ringCount = boss.phase === 2 ? 26 : 18;
      var base = game.waveRng() * TAU;
      for (var i = 0; i < ringCount; i += 1) {
        var ringAngle = base + (i / ringCount) * TAU;
        fireEnemyBullet(
          boss.x + Math.cos(ringAngle) * boss.radius * 0.75,
          boss.y + Math.sin(ringAngle) * boss.radius * 0.75,
          ringAngle, boss.phase === 2 ? 146 : 118, boss.damage * 0.72,
          { radius: boss.phase === 2 ? 6 : 5.5, color: '#e6b26f', kind: 'orb' }
        );
      }
      burstParticles(boss.x, boss.y, 24, 'rgba(230, 183, 111, 0.8)', 'spark');
      audio.bossShot();
    } else if (pattern === 'harpoonFan') {
      var fanCount = boss.phase === 2 ? 9 : 5;
      var fanSpread = 1.0;
      for (var f = 0; f < fanCount; f += 1) {
        var fanAngle = angleToPlayer + (fanCount > 1 ? (f - (fanCount - 1) / 2) * (fanSpread / (fanCount - 1)) : 0);
        fireEnemyBullet(
          boss.x + Math.cos(fanAngle) * boss.radius * 0.8,
          boss.y + Math.sin(fanAngle) * boss.radius * 0.8,
          fanAngle, 242, boss.damage * 0.7,
          { radius: 4.8, color: '#f0c17b', kind: 'lance', life: 5 }
        );
      }
      audio.bossShot();
    } else if (pattern === 'summonMines') {
      var mineCount = boss.phase === 2 ? 4 : 2;
      for (var m = 0; m < mineCount; m += 1) {
        var ma = game.waveRng() * TAU;
        var md = boss.radius + 60 + game.waveRng() * 55;
        var mx = boss.x + Math.cos(ma) * md;
        var my = boss.y + Math.sin(ma) * md;
        spawnEnemy('mine', mx, my, true);
      }
      showToast('鸣钟巨鳌召来浮雷', 'danger');
      audio.warning();
    } else if (pattern === 'undertowSpiral') {
      boss.spiral = {
        time: boss.phase === 2 ? 2.7 : 2.05,
        interval: 0,
        angle: game.waveRng() * TAU,
        arms: boss.phase === 2 ? 3 : 2
      };
      audio.bossShot();
    } else if (pattern === 'lampSweep') {
      boss.sweep = {
        time: boss.phase === 2 ? 1.7 : 1.35,
        interval: 0,
        angle: angleToPlayer,
        arms: boss.phase === 2 ? 4 : 3
      };
      audio.bossShot();
    } else if (pattern === 'mirrorVolley') {
      var mirrors = boss.phase === 2 ? 7 : 5;
      for (var side = -1; side <= 1; side += 2) {
        for (var v = 0; v < mirrors; v += 1) {
          var mirrorAngle = angleToPlayer + side * (0.2 + v * 0.14);
          fireEnemyBullet(
            boss.x + Math.cos(mirrorAngle) * boss.radius * 0.75,
            boss.y + Math.sin(mirrorAngle) * boss.radius * 0.75,
            mirrorAngle, 208, boss.damage * 0.68,
            { radius: 4.6, color: '#efd197', kind: 'orb', life: 5.5 }
          );
        }
      }
      audio.bossShot();
    } else if (pattern === 'starfall') {
      var starCount = boss.phase === 2 ? 6 : 4;
      var volley = E.makeArtilleryVolley(game.waveRng, player.x, player.y, starCount, boss.phase, game.difficultyKey);
      for (var s = 0; s < volley.length; s += 1) {
        var shot = volley[s];
        game.strikes.push({
          x: shot.x,
          y: shot.y,
          radius: shot.radius * 1.08,
          t: shot.delay,
          total: shot.delay,
          damage: shot.damage * 1.5,
          source: 'boss'
        });
      }
      for (var spike = 0; spike < 10; spike += 1) {
        var spikeAngle = angleToPlayer + (spike / 10) * TAU;
        fireEnemyBullet(boss.x, boss.y, spikeAngle, 132, boss.damage * 0.56,
          { radius: 4.2, color: '#d9b77d', kind: 'orb', life: 5.5 });
      }
      showToast('星坠炮雨 · 离开红色预警圈', 'danger');
      audio.artillery();
    } else if (pattern === 'nightNova') {
      var novaCount = boss.phase === 2 ? 34 : 24;
      var novaBase = angleToPlayer + 0.12;
      for (var n = 0; n < novaCount; n += 1) {
        if (n > 1 && n < 4) continue;
        var novaAngle = novaBase + (n / novaCount) * TAU;
        fireEnemyBullet(boss.x, boss.y, novaAngle, 150, boss.damage * 0.62,
          { radius: 5.6, color: '#f2c879', kind: 'orb', life: 6.5 });
      }
      for (var q = 0; q < 7; q += 1) {
        var qa = angleToPlayer + (q - 3) * 0.18;
        fireEnemyBullet(boss.x, boss.y, qa, 265, boss.damage * 0.7,
          { radius: 4.4, color: '#ffe0a0', kind: 'lance', life: 5 });
      }
      game.screenFlash = Math.min(1, game.screenFlash + 0.2);
      audio.bossShot();
    }
  }

  function damageBoss(amount, critical, silent) {
    var boss = game.boss;
    if (!boss || boss.dead || amount <= 0) return;
    boss.hp = Math.max(0, boss.hp - amount);
    boss.hitFlash = 0.1;
    if (critical && !silent) {
      addFloater(boss.x, boss.y - boss.radius - 12, '暴击 ' + Math.round(amount), '#ffe7b0');
    }
    if (boss.hp <= 0) defeatBoss();
  }

  function defeatBoss() {
    var boss = game.boss;
    if (!boss || boss.dead) return;
    boss.dead = true;
    boss.deathTimer = 2.25;
    boss.deathBurst = 0;
    game.bossDefeated = true;
    game.bossesDefeated += 1;
    game.kills += 1;
    game.score += boss.score;
    game.player.hull = Math.min(game.player.maxHull, game.player.hull + game.player.maxHull * 0.18);
    game.player.repairCharges = Math.min(MAX_REPAIRS, game.player.repairCharges + 1);
    game.enemyBullets.length = 0;
    game.strikes.length = 0;
    game.shake = Math.max(game.shake, 22);
    game.screenFlash = 1;
    for (var i = 0; i < 18; i += 1) {
      var angle = Math.random() * TAU;
      var radius = Math.random() * boss.radius;
      addParticle(boss.x + Math.cos(angle) * radius, boss.y + Math.sin(angle) * radius,
        Math.cos(angle) * (50 + Math.random() * 150), Math.sin(angle) * (50 + Math.random() * 150),
        0.8 + Math.random() * 0.7, 4 + Math.random() * 8, 'rgba(255, 174, 93, 0.9)', 'ember');
    }
    addShockwave(boss.x, boss.y, 30, 300, 'rgba(255, 199, 121, 0.8)', 0.9);
    spawnSalvage(boss.x, boss.y, 210, 14);
    audio.explosion(true);
    showToast('首领击沉 · ' + boss.name + ' 沉入雾海', 'gold');
    showFieldNote('深海回声散去。' + (game.seaIndex === 4 ? '灯塔的引航光路正在开启。' : '保持航向，坚持到航时结束。'), 5);
    syncHUD(true);
  }

  function damagePlayer(rawDamage) {
    if (!game || !game.player || mode !== 'playing' || game.player.dead) return;
    var player = game.player;
    if (player.invuln > 0) return;
    var dealt = E.computeDamage(rawDamage, game.stats.armorReduction);
    player.hull -= dealt;
    player.invuln = 0.68;
    player.hitFlash = 0.3;
    game.shake = Math.max(game.shake, 8);
    game.screenFlash = Math.min(1, game.screenFlash + 0.28);
    addFloater(player.x, player.y - 30, '-' + Math.max(1, Math.round(dealt)), '#ff9b80');
    audio.hit(false);
    if (player.hull <= 0) {
      player.hull = 0;
      startPlayerDeath();
    }
    syncHUD(true);
  }

  function startPlayerDeath() {
    var player = game.player;
    if (!player || player.dead) return;
    player.dead = true;
    mode = 'dying';
    game.deathTimer = 1.7;
    player.vx = 0;
    player.vy = 0;
    game.shake = 28;
    game.screenFlash = 1;
    game.enemyBullets.length = 0;
    game.strikes.length = 0;
    game.spawnQueue.length = 0;
    addShockwave(player.x, player.y, 20, 240, 'rgba(255, 160, 96, 0.8)', 0.95);
    for (var i = 0; i < 46; i += 1) {
      var a = Math.random() * TAU;
      var s = 20 + Math.random() * 190;
      addParticle(player.x, player.y, Math.cos(a) * s, Math.sin(a) * s, 0.5 + Math.random() * 1.2,
        3 + Math.random() * 7, Math.random() > 0.35 ? 'rgba(255, 171, 96, 0.9)' : 'rgba(174, 194, 181, 0.8)',
        Math.random() > 0.4 ? 'ember' : 'debris');
    }
    audio.explosion(true);
    showToast('余烬号船体崩溃…', 'danger');
  }

  function spawnPickup(x, y, value) {
    if (!game || game.pickups.length > 320) return;
    var a = Math.random() * TAU;
    var s = 18 + Math.random() * 75;
    game.pickups.push({
      x: x + (Math.random() - 0.5) * 16,
      y: y + (Math.random() - 0.5) * 16,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      value: Math.max(1, Math.round(value)),
      age: 0,
      life: 14,
      phase: Math.random() * TAU
    });
  }

  function spawnSalvage(x, y, total, count) {
    var pieces = Math.max(1, Math.floor(count || 1));
    var each = Math.max(1, Math.round(total / pieces));
    for (var i = 0; i < pieces; i += 1) {
      spawnPickup(x, y, each);
    }
  }

  function killEnemy(enemy, options) {
    if (!enemy || enemy.dead) return;
    var opts = options || {};
    enemy.dead = true;
    var index = game.enemies.indexOf(enemy);
    if (index >= 0) game.enemies.splice(index, 1);
    if (!opts.noReward) {
      game.kills += 1;
      game.score += enemy.score;
      var pieces = enemy.type === 'rammer' ? 3 : (enemy.type === 'gunner' ? 2 : 1);
      spawnSalvage(enemy.x, enemy.y, enemy.xp, pieces);
      if (game.stats.killHealRatio > 0) {
        game.player.hull = Math.min(game.player.maxHull, game.player.hull + game.player.maxHull * game.stats.killHealRatio);
      }
    }
    burstParticles(enemy.x, enemy.y, enemy.type === 'rammer' ? 20 : 12,
      enemy.type === 'mine' ? 'rgba(255, 128, 86, 0.92)' : 'rgba(255, 179, 99, 0.88)', 'ember');
    addShockwave(enemy.x, enemy.y, 6, enemy.type === 'rammer' ? 76 : 46, 'rgba(239, 160, 94, 0.55)', 0.4);
    audio.explosion(enemy.type === 'rammer');
  }

  function updateDrones(dt) {
    if (!game || game.stats.escorts <= 0) return;
    game.droneTimer -= dt;
    if (game.droneTimer > 0) return;
    var player = game.player;
    if (!player) return;
    var target = null;
    var best = 620;
    for (var i = 0; i < game.enemies.length; i += 1) {
      var enemy = game.enemies[i];
      if (enemy.dead) continue;
      var dist = distance(player.x, player.y, enemy.x, enemy.y);
      if (dist < best) {
        best = dist;
        target = enemy;
      }
    }
    if (game.boss && !game.boss.dead && distance(player.x, player.y, game.boss.x, game.boss.y) < 760) {
      target = game.boss;
    }
    if (target) {
      for (var d = 0; d < game.stats.escorts; d += 1) {
        var pos = dronePosition(d);
        var angle = Math.atan2(target.y - pos.y, target.x - pos.x);
        var crit = Math.random() < game.stats.critChance * 0.55;
        game.playerBullets.push({
          x: pos.x, y: pos.y,
          vx: Math.cos(angle) * 680, vy: Math.sin(angle) * 680,
          radius: 2.2,
          damage: game.stats.damage * 0.38 * (crit ? game.stats.critMultiplier : 1),
          crit: false,
          pierceLeft: 0,
          hitIds: [],
          life: 1.1,
          source: 'drone',
          angle: angle
        });
        addParticle(pos.x, pos.y, Math.cos(angle) * 30, Math.sin(angle) * 30, 0.18, 4, 'rgba(164, 226, 210, 0.8)', 'muzzle');
      }
      game.droneTimer = 0.92;
    } else {
      game.droneTimer = 0.35;
    }
  }

  function dronePosition(index) {
    var player = game.player;
    var count = Math.max(1, game.stats.escorts);
    var angle = gameTime * 1.1 + (index / count) * TAU;
    var radius = 34 + (index % 2) * 7;
    return {
      x: player.x + Math.cos(angle) * radius,
      y: player.y + Math.sin(angle) * radius * 0.72,
      angle: angle
    };
  }

  function updateEnemyBullets(dt) {
    var player = game.player;
    for (var i = game.enemyBullets.length - 1; i >= 0; i -= 1) {
      var bullet = game.enemyBullets[i];
      bullet.life -= dt;
      bullet.x += bullet.vx * dt;
      bullet.y += bullet.vy * dt;
      bullet.spin += dt * 4;
      var remove = bullet.life <= 0 || bullet.x < -80 || bullet.x > WORLD.w + 80 || bullet.y < -80 || bullet.y > WORLD.h + 80;
      if (!remove) {
        for (var o = 0; o < game.obstacles.length; o += 1) {
          var obstacle = game.obstacles[o];
          if (E.circleCollision(bullet.x, bullet.y, bullet.radius, obstacle.x, obstacle.y, obstacle.r)) {
            if (Math.random() < 0.35) {
              addParticle(bullet.x, bullet.y, (Math.random() - 0.5) * 55, (Math.random() - 0.5) * 55, 0.3, 2.5, 'rgba(214, 205, 164, 0.7)', 'splash');
            }
            remove = true;
            break;
          }
        }
      }
      if (!remove && player && !player.dead && player.invuln <= 0) {
        if (E.circleCollision(bullet.x, bullet.y, bullet.radius, player.x, player.y, player.radius * 0.72)) {
          damagePlayer(bullet.damage);
          remove = true;
          burstParticles(bullet.x, bullet.y, 7, 'rgba(244, 152, 111, 0.8)', 'spark');
        }
      }
      if (remove) game.enemyBullets.splice(i, 1);
    }
  }

  function updateStrikes(dt) {
    for (var i = game.strikes.length - 1; i >= 0; i -= 1) {
      var strike = game.strikes[i];
      strike.t -= dt;
      if (strike.t <= 0) {
        detonateStrike(strike);
        game.strikes.splice(i, 1);
      }
    }
  }

  function detonateStrike(strike) {
    if (!game || !game.player) return;
    var player = game.player;
    var dist = distance(player.x, player.y, strike.x, strike.y);
    if (dist <= strike.radius + player.radius * 0.35) {
      damagePlayer(strike.damage);
    }
    addShockwave(strike.x, strike.y, 12, strike.radius * 1.35, 'rgba(255, 158, 106, 0.72)', 0.52);
    for (var i = 0; i < 20; i += 1) {
      var a = Math.random() * TAU;
      var s = 30 + Math.random() * 140;
      addParticle(strike.x, strike.y, Math.cos(a) * s, Math.sin(a) * s, 0.45 + Math.random() * 0.6,
        3 + Math.random() * 6, i % 3 === 0 ? 'rgba(255, 209, 139, 0.9)' : 'rgba(255, 145, 90, 0.82)', 'splash');
    }
    game.shake = Math.max(game.shake, 10);
    game.screenFlash = Math.min(1, game.screenFlash + 0.12);
    audio.explosion(false);
  }

  function updatePickups(dt) {
    if (!game || !game.player) return;
    var player = game.player;
    for (var i = game.pickups.length - 1; i >= 0; i -= 1) {
      var pickup = game.pickups[i];
      pickup.age += dt;
      pickup.life -= dt;
      var dx = player.x - pickup.x;
      var dy = player.y - pickup.y;
      var dist = Math.sqrt(dx * dx + dy * dy) || 1;
      var magnet = game.stats.magnet + (pickup.age > 1 ? 160 : 0);
      if (dist < magnet) {
        var pull = 340 + (magnet - dist) * 2.5;
        pickup.vx += (dx / dist) * pull * dt;
        pickup.vy += (dy / dist) * pull * dt;
      }
      pickup.vx *= Math.max(0, 1 - dt * 1.8);
      pickup.vy *= Math.max(0, 1 - dt * 1.8);
      pickup.x += pickup.vx * dt;
      pickup.y += pickup.vy * dt;
      if (dist < player.radius + 17) {
        gainXP(pickup.value);
        game.score += 3;
        game.pickups.splice(i, 1);
        audio.pickup();
        if (mode !== 'playing') return;
      } else if (pickup.life <= 0) {
        game.pickups.splice(i, 1);
      }
    }
  }

  function addParticle(x, y, vx, vy, life, size, color, kind) {
    if (!game) return;
    if (game.particles.length > 520) game.particles.splice(0, 32);
    game.particles.push({
      x: x, y: y, vx: vx, vy: vy,
      life: life, maxLife: life,
      size: size, color: color, kind: kind || 'spark',
      angle: Math.random() * TAU,
      spin: (Math.random() - 0.5) * 7
    });
  }

  function burstParticles(x, y, count, color, kind) {
    for (var i = 0; i < count; i += 1) {
      var a = Math.random() * TAU;
      var s = 20 + Math.random() * 145;
      addParticle(x, y, Math.cos(a) * s, Math.sin(a) * s, 0.3 + Math.random() * 0.7,
        2 + Math.random() * 6, color, kind || 'spark');
    }
  }

  function addShockwave(x, y, startRadius, maxRadius, color, life) {
    if (!game) return;
    game.shockwaves.push({
      x: x, y: y,
      radius: startRadius,
      startRadius: startRadius,
      maxRadius: maxRadius,
      life: life,
      maxLife: life,
      color: color
    });
  }

  function addFloater(x, y, text, color) {
    if (!game) return;
    game.floaters.push({
      x: x, y: y, text: text, color: color,
      life: 0.85, maxLife: 0.85
    });
  }

  function updateParticles(dt) {
    for (var i = game.particles.length - 1; i >= 0; i -= 1) {
      var particle = game.particles[i];
      particle.life -= dt;
      if (particle.life <= 0) {
        game.particles.splice(i, 1);
        continue;
      }
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vx *= Math.max(0, 1 - dt * 2.8);
      particle.vy *= Math.max(0, 1 - dt * 2.8);
      if (particle.kind === 'debris') particle.vy += 18 * dt;
      particle.angle += particle.spin * dt;
    }
  }

  function updateShockwaves(dt) {
    for (var i = game.shockwaves.length - 1; i >= 0; i -= 1) {
      var wave = game.shockwaves[i];
      wave.life -= dt;
      var progress = 1 - Math.max(0, wave.life) / wave.maxLife;
      wave.radius = E.lerp(wave.startRadius, wave.maxRadius, Math.min(1, progress));
      if (wave.life <= 0) game.shockwaves.splice(i, 1);
    }
  }

  function updateFloaters(dt) {
    for (var i = game.floaters.length - 1; i >= 0; i -= 1) {
      var floater = game.floaters[i];
      floater.life -= dt;
      floater.y -= 26 * dt;
      if (floater.life <= 0) game.floaters.splice(i, 1);
    }
  }

  function updateCamera(dt) {
    if (!game) return;
    var targetX = game.camera.x;
    var targetY = game.camera.y;
    if (game.player) {
      targetX = game.player.x + game.player.vx * 0.08;
      targetY = game.player.y + game.player.vy * 0.08;
    }
    if (mode === 'outro' && game.lighthouse) {
      var t = clamp(game.outroTimer / game.outroDuration, 0, 1);
      targetX = E.lerp(targetX, game.lighthouse.x, t * 0.6);
      targetY = E.lerp(targetY, game.lighthouse.y, t * 0.55);
    }
    var halfW = view.w / 2;
    var halfH = view.h / 2;
    if (WORLD.w > view.w) targetX = clamp(targetX, halfW, WORLD.w - halfW);
    else targetX = WORLD.w / 2;
    if (WORLD.h > view.h) targetY = clamp(targetY, halfH, WORLD.h - halfH);
    else targetY = WORLD.h / 2;
    var follow = 1 - Math.exp(-dt * 4.3);
    game.camera.x += (targetX - game.camera.x) * follow;
    game.camera.y += (targetY - game.camera.y) * follow;
  }

  function checkSeaClear() {
    if (!game || mode !== 'playing') return;
    var sea = E.SEAS[game.seaIndex];
    var bossBlocking = Boolean(sea.boss) && !game.bossDefeated;
    if (E.seaClearReady(game.elapsed, sea.duration, bossBlocking)) {
      if (game.seaIndex >= E.SEAS.length - 1) beginOutro();
      else completeSea();
      return;
    }
    if (bossBlocking && game.elapsed >= sea.duration && game.bossBlockedCooldown <= 0) {
      game.bossBlockedCooldown = 8;
      showToast('航路封锁 · 击沉首领后才会结算本海域', 'danger');
      showFieldNote('首领仍存活。航时已满足，但无法提前离开。', 4);
    }
  }

  function beginOutro() {
    if (!game || mode !== 'playing') return;
    game.seasCleared = E.SEAS.length;
    game.score += 6000;
    mode = 'outro';
    game.outroTimer = 0;
    game.player.invuln = 9999;
    game.player.hull = Math.max(game.player.hull, game.player.maxHull * 0.55);
    game.enemies.length = 0;
    game.enemyBullets.length = 0;
    game.strikes.length = 0;
    game.spawnQueue.length = 0;
    game.boss = null;
    game.aimTarget = null;
    game.pointer.active = false;
    if (!game.lighthouse) game.lighthouse = { x: WORLD.w / 2, y: 380, islandY: 390 };
    game.shake = 16;
    game.screenFlash = 0.7;
    audio.victory();
    showToast('五海域航路贯通 · 灯塔引航开始', 'gold');
    showFieldNote('击沉首领，抵达存活航时。永夜灯塔的光正在回应余烬号。', 6);
    syncHUD(true);
  }

  function updateOutro(dt) {
    game.outroTimer += dt;
    var player = game.player;
    var light = game.lighthouse || { x: WORLD.w / 2, y: 380 };
    if (player) {
      var dx = light.x - player.x;
      var dy = light.y - player.y;
      var distToLight = Math.sqrt(dx * dx + dy * dy);
      var angle = Math.atan2(dy, dx);
      player.heading = E.angleLerp(player.heading, angle, 1 - Math.exp(-dt * 1.6));
      player.aimAngle = E.angleLerp(player.aimAngle, angle, 1 - Math.exp(-dt * 1.2));
      var speed = Math.max(150, distToLight * 0.62);
      var step = Math.min(distToLight, speed * dt);
      player.x += Math.cos(angle) * step;
      player.y += Math.sin(angle) * step;
      if (distToLight < 8) {
        player.x = light.x;
        player.y = light.y;
      }
      player.vx = Math.cos(angle) * speed;
      player.vy = Math.sin(angle) * speed;
      if (Math.random() < dt * 14) {
        addParticle(player.x - Math.cos(player.heading) * 22, player.y - Math.sin(player.heading) * 22,
          (Math.random() - 0.5) * 30, -25 - Math.random() * 45, 1.1, 2.5 + Math.random() * 3,
          'rgba(255, 207, 125, 0.76)', 'ember');
      }
    }
    updateParticles(dt);
    updateShockwaves(dt);
    updateFloaters(dt);
    updateCamera(dt);
    game.shake = Math.max(0, game.shake - dt * 18);
    game.screenFlash = Math.max(0, game.screenFlash - dt * 1.2);
    game.hudTick -= dt;
    if (game.hudTick <= 0) {
      game.hudTick = 0.08;
      syncHUD();
    }
    if (game.outroTimer >= game.outroDuration) {
      finishRun(true);
    }
  }

  function updateDying(dt) {
    game.deathTimer -= dt;
    game.player.hitFlash = Math.max(0, game.player.hitFlash - dt);
    updateParticles(dt);
    updateShockwaves(dt);
    updateFloaters(dt);
    game.shake = Math.max(0, game.shake - dt * 18);
    game.screenFlash = Math.max(0, game.screenFlash - dt * 1.4);
    if (Math.random() < dt * 18) {
      addParticle(game.player.x + (Math.random() - 0.5) * 30, game.player.y + (Math.random() - 0.5) * 24,
        (Math.random() - 0.5) * 35, -20 - Math.random() * 50, 1.2, 3 + Math.random() * 7,
        'rgba(130, 152, 145, 0.38)', 'smoke');
    }
    if (game.deathTimer <= 0) {
      finishRun(false);
    }
  }

  function update(dt) {
    if (!game) return;
    game.shake = Math.max(0, game.shake - dt * 24);
    game.screenFlash = Math.max(0, game.screenFlash - dt * 2.1);
    if (mode === 'dying') {
      updateDying(dt);
      return;
    }
    if (mode === 'outro') {
      updateOutro(dt);
      return;
    }
    if (mode !== 'playing') return;

    game.elapsed += dt;
    game.runTime += dt;
    updatePlayer(dt);
    if (mode !== 'playing') return;
    updateSpawning(dt);
    updateEnemies(dt);
    if (mode !== 'playing') return;
    updateBoss(dt);
    if (mode !== 'playing') return;
    updatePlayerBullets(dt);
    updateEnemyBullets(dt);
    if (mode !== 'playing') return;
    updateDrones(dt);
    updatePickups(dt);
    if (mode !== 'playing') return;
    updateStrikes(dt);
    updateParticles(dt);
    updateShockwaves(dt);
    updateFloaters(dt);
    updateCamera(dt);
    checkSeaClear();
    game.hudTick -= dt;
    if (game.hudTick <= 0) {
      game.hudTick = 0.075;
      syncHUD();
    }
  }

  /* ------------------------------------------------------------------ */
  /*  HUD                                                               */
  /* ------------------------------------------------------------------ */

  function setAbilityState(action, label, available, progress, extraClass) {
    var button = null;
    for (var i = 0; i < el.abilityButtons.length; i += 1) {
      if (el.abilityButtons[i].getAttribute('data-action') === action) {
        button = el.abilityButtons[i];
        break;
      }
    }
    if (!button) return;
    button.classList.toggle('disabled', !available);
    button.classList.toggle('active', extraClass === 'active');
    button.classList.toggle('cooling', extraClass === 'cooling');
    var labelNode = button.querySelector('small');
    if (labelNode) labelNode.textContent = label;
    var progressNode = button.querySelector('.ability-progress');
    if (progressNode) progressNode.style.transform = 'scaleX(' + clamp(progress, 0, 1) + ')';
  }

  function syncHUD(force) {
    if (!game) return;
    var sea = E.SEAS[game.seaIndex] || E.SEAS[0];
    var player = game.player;
    var remaining = Math.max(0, sea.duration - game.elapsed);
    el.seaChapter.textContent = sea.chapter;
    el.seaIndex.textContent = String(game.seaIndex + 1).padStart(2, '0') + ' / 05';
    el.seaName.textContent = sea.name;
    el.seaEn.textContent = sea.en;
    el.seaClock.textContent = E.formatTime(Math.ceil(remaining));
    el.seaProgress.style.width = (clamp(game.elapsed / sea.duration, 0, 1) * 100).toFixed(2) + '%';
    var bossBlocking = Boolean(sea.boss) && !game.bossDefeated;
    el.seaGoal.textContent = bossBlocking ? '击沉首领并坚持航时' : (remaining <= 0 ? '航路开启' : '肃清航路');
    el.score.textContent = String(Math.floor(game.score)).padStart(6, '0');
    el.kills.textContent = String(game.kills);
    el.salvage.textContent = String(game.salvage);

    if (player) {
      var hullRatio = clamp(player.hull / Math.max(1, player.maxHull), 0, 1);
      el.hullFill.style.width = (hullRatio * 100).toFixed(1) + '%';
      el.hullText.textContent = Math.ceil(player.hull) + ' / ' + Math.round(player.maxHull);
      el.hullMeter.classList.toggle('low', hullRatio < 0.3);
      el.xpFill.style.width = (clamp(game.xp / Math.max(1, game.xpNext), 0, 1) * 100).toFixed(1) + '%';
      el.xpText.textContent = Math.floor(game.xp) + ' / ' + Math.round(game.xpNext);
      el.levelText.textContent = 'Lv.' + game.level;
      var heat = clamp(player.heat, 0, 100);
      el.heatFill.style.width = heat.toFixed(1) + '%';
      el.heatCard.classList.toggle('hot', heat >= 68 && !player.overheated);
      el.heatCard.classList.toggle('overheat', player.overheated);
      el.heatLabel.textContent = player.overheated ? '过热 · 散热中' : (heat >= 68 ? '高热' : '稳定');
      el.heatNote.textContent = player.overheated ? '锁炮中 · 降至 28 以下自动恢复' :
        (heat >= 68 ? '接近过热 · 可短点射或停火散热' : '齐射积热 · 过热后需散热至 28');
      var dashMax = 4 * game.stats.cooldownMul;
      var shockMax = 9 * game.stats.cooldownMul;
      var dashReady = player.dashCooldown <= 0;
      var shockReady = player.shockCooldown <= 0;
      setAbilityState('dash', dashReady ? '就绪' : player.dashCooldown.toFixed(1) + 's', dashReady,
        dashReady ? 1 : 1 - player.dashCooldown / dashMax, dashReady ? '' : 'cooling');
      setAbilityState('shock', shockReady ? '就绪' : player.shockCooldown.toFixed(1) + 's', shockReady,
        shockReady ? 1 : 1 - player.shockCooldown / shockMax, shockReady ? '' : 'cooling');
      setAbilityState('repair', '×' + player.repairCharges, player.repairCharges > 0,
        player.repairCharges > 0 ? player.repairCharges / MAX_REPAIRS : 0, '');
      setAbilityState('auto', game.autoFire ? '开启' : '关闭', true, 1, game.autoFire ? 'active' : '');
      if (el.mobileRepairState) el.mobileRepairState.textContent = '×' + player.repairCharges;
      if (el.mobileAutoState) el.mobileAutoState.textContent = game.autoFire ? '开火' : '手动';
    }

    var bossAlive = game.boss && !game.boss.dead;
    if (bossAlive) {
      var boss = game.boss;
      el.bossHud.classList.remove('is-hidden');
      el.bossName.textContent = boss.name;
      el.bossEn.textContent = boss.en;
      el.bossFill.style.width = (clamp(boss.hp / boss.maxHp, 0, 1) * 100).toFixed(2) + '%';
      el.bossHpText.textContent = Math.ceil(boss.hp) + ' / ' + Math.round(boss.maxHp);
      el.bossPhase.textContent = boss.phase === 2 ? '狂暴阶段' : '第一阶段';
      el.bossHud.classList.toggle('enraged', boss.phase === 2);
      el.bossWarning.textContent = remaining <= 0 ? '首领尚存 · 航路暂不结算' : '击沉首领以打开航路';
    } else {
      el.bossHud.classList.add('is-hidden');
      el.bossHud.classList.remove('enraged');
    }
    if (force) { /* reserved for immediate refresh paths */ }
  }

  /* ------------------------------------------------------------------ */
  /*  Run completion, pause flow, result and report                     */
  /* ------------------------------------------------------------------ */

  function finishRun(won) {
    if (!game || mode === 'result') return;
    var duration = Math.max(1, game.runTime);
    var finalScore = E.scoreForRun({
      difficultyKey: game.difficultyKey,
      baseScore: game.score,
      kills: game.kills,
      seasCleared: game.seasCleared,
      bossesDefeated: game.bossesDefeated,
      survivalTime: duration
    });
    var upgrades = {};
    for (var i = 0; i < E.UPGRADES.length; i += 1) {
      var up = E.UPGRADES[i];
      if (game.upgrades[up.id] > 0) {
        upgrades[up.name] = game.upgrades[up.id];
      }
    }
    var result = {
      won: Boolean(won),
      score: finalScore,
      kills: game.kills,
      seasCleared: game.seasCleared,
      seaReached: E.SEAS[game.seaIndex].name,
      duration: duration,
      bossesDefeated: game.bossesDefeated,
      salvage: game.salvage,
      level: game.level,
      difficultyKey: game.difficultyKey,
      difficultyName: game.difficulty.name,
      upgrades: upgrades,
      finishedAt: new Date().toISOString(),
      startedAt: game.startedAt
    };
    game.result = result;
    game.finishedAt = result.finishedAt;
    result.isBest = persistOutcome(result);
    mode = 'result';
    game.enemyBullets.length = 0;
    game.strikes.length = 0;
    game.spawnQueue.length = 0;
    populateResult(result);
    openModal('overlay-result');
    showHUD();
    syncHUD(true);
    if (won) audio.victory();
    else audio.defeat();
  }

  function populateResult(result) {
    el.resultKicker.textContent = result.won ? '引航完成' : '航程结束';
    el.resultTitle.textContent = result.won ? '灯塔已亮' : '余烬沉海';
    el.resultSubtitle.textContent = result.won
      ? '永夜灯塔重新亮起。余烬号穿过最后一段雾海，把灯火带回人间。'
      : '雾吞没了最后一点灯火。但打捞留下的航迹，仍会被下一次潮汐记住。';
    el.resultScore.textContent = formatNumber(result.score);
    el.resultKills.textContent = String(result.kills);
    el.resultSeas.textContent = result.seasCleared + ' / 5';
    el.resultTime.textContent = E.formatTime(result.duration);
    el.resultBosses.textContent = String(result.bossesDefeated);
    el.resultSalvage.textContent = String(result.salvage);
    var chips = '';
    for (var name in result.upgrades) {
      if (Object.prototype.hasOwnProperty.call(result.upgrades, name)) {
        chips += '<span>' + name + ' Lv.' + result.upgrades[name] + '</span>';
      }
    }
    el.resultUpgrades.innerHTML = chips || '<span>未获得强化</span>';
    var best = readStore(STORAGE_BEST);
    if (result.isBest) {
      el.resultRecord.textContent = '新纪录 · 最佳航绩已保存在本机';
    } else if (best) {
      el.resultRecord.textContent = '本机最佳航绩 · ' + formatNumber(best.score);
    } else {
      el.resultRecord.textContent = '';
    }
  }

  function downloadReport() {
    if (!game || !game.result) return;
    var result = game.result;
    var report = {
      game: '雾海余烬 / EMBERWAKE',
      reportType: '单局战报',
      engineVersion: E.VERSION,
      generatedAt: new Date().toISOString(),
      outcome: result.won ? 'victory' : 'defeat',
      difficulty: result.difficultyName,
      score: result.score,
      kills: result.kills,
      seasCleared: result.seasCleared,
      seaReached: result.seaReached,
      survivalTimeSeconds: Math.round(result.duration),
      bossesDefeated: result.bossesDefeated,
      salvage: result.salvage,
      level: result.level,
      upgrades: result.upgrades,
      startedAt: result.startedAt,
      finishedAt: result.finishedAt,
      note: '本文件是本局游戏战报，不是模型制作轨迹。'
    };
    try {
      var blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var link = document.createElement('a');
      link.href = url;
      link.download = 'emberwake-battle-' + result.finishedAt.slice(0, 19).replace(/[:T]/g, '-') + '.json';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(function () { URL.revokeObjectURL(url); }, 800);
      showToast('战报 JSON 已生成', 'gold');
    } catch (error) {
      showToast('当前浏览器无法生成下载文件', 'danger');
    }
  }

  function pauseGame() {
    if (!game || mode !== 'playing') return;
    mode = 'paused';
    if (game) {
      game.pointer.active = false;
      game.touch.active = false;
      game.touch.x = 0;
      game.touch.y = 0;
    }
    resetTouchStick();
    openModal('overlay-pause');
    syncHUD(true);
  }

  function resumeGame() {
    if (mode !== 'paused') return;
    closeModals();
    mode = 'playing';
    lastFrame = performance.now();
  }

  function restartCurrentRun() {
    if (!game) return;
    startRun(game.difficultyKey);
  }

  function retryRun() {
    if (!game) {
      startRun('standard');
      return;
    }
    startRun(game.difficultyKey);
  }

  /* ------------------------------------------------------------------ */
  /*  Rendering: ocean, menu backdrop, islands                          */
  /* ------------------------------------------------------------------ */

  function mod(value, divisor) {
    return ((value % divisor) + divisor) % divisor;
  }

  function isVisible(x, y, margin) {
    if (!game) return false;
    var m = margin || 140;
    var halfW = view.w / 2 + m;
    var halfH = view.h / 2 + m;
    return x >= game.camera.x - halfW && x <= game.camera.x + halfW &&
      y >= game.camera.y - halfH && y <= game.camera.y + halfH;
  }

  function render() {
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    ctx.clearRect(0, 0, view.w, view.h);
    if (!game || !game.player || mode === 'home' || mode === 'difficulty' || mode === 'guide') {
      drawMenuBackdrop();
      return;
    }
    var seaIndex = game.seaIndex;
    var shakeX = (Math.random() - 0.5) * game.shake * 0.72;
    var shakeY = (Math.random() - 0.5) * game.shake * 0.72;
    drawSeaSurface(seaIndex, game.camera, shakeX * 0.25, shakeY * 0.25);

    ctx.save();
    ctx.translate(view.w / 2 - game.camera.x + shakeX, view.h / 2 - game.camera.y + shakeY);
    drawIslands();
    drawParticles('back');
    drawStrikes();
    drawSpawnWarnings();
    drawPickups();
    drawEnemies();
    drawBossTelegraphs();
    drawBoss();
    drawPlayer();
    drawDrones();
    drawPlayerBullets();
    drawEnemyBullets();
    drawParticles('front');
    drawShockwaves();
    drawFloaters();
    ctx.restore();

    drawScreenAtmosphere(seaIndex);
    drawOffscreenBossMarker();
    drawAimReticle();
  }

  function drawLighthouseTower(x, baseY, height, beamOn, warm) {
    var scale = height / 120;
    ctx.save();
    ctx.translate(x, baseY);

    if (beamOn) {
      var beamAngle = gameTime * 0.42;
      for (var side = 0; side < 2; side += 1) {
        var dir = side === 0 ? 1 : -1;
        var a = beamAngle + (side === 0 ? 0 : Math.PI);
        var length = Math.max(view.w, view.h) * 0.92;
        var spread = 0.055 + Math.sin(gameTime * 0.7) * 0.008;
        ctx.save();
        ctx.translate(0, -height * 0.9);
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(length, -Math.tan(spread) * length);
        ctx.lineTo(length, Math.tan(spread) * length);
        ctx.closePath();
        var beam = ctx.createLinearGradient(0, 0, length, 0);
        beam.addColorStop(0, 'rgba(255, 232, 170, 0.34)');
        beam.addColorStop(0.28, 'rgba(255, 218, 145, 0.12)');
        beam.addColorStop(1, 'rgba(255, 210, 130, 0)');
        ctx.fillStyle = beam;
        ctx.fill();
        ctx.restore();
      }
    }

    var halo = ctx.createRadialGradient(0, -height, 0, 0, -height, height * 0.72);
    halo.addColorStop(0, 'rgba(255, 240, 190, 0.83)');
    halo.addColorStop(0.22, 'rgba(255, 210, 132, 0.35)');
    halo.addColorStop(1, 'rgba(255, 185, 92, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, -height, height * 0.72, 0, TAU);
    ctx.fill();

    ctx.fillStyle = '#0a1b20';
    ctx.beginPath();
    ctx.moveTo(-13 * scale, 0);
    ctx.lineTo(-8 * scale, -height * 0.78);
    ctx.lineTo(8 * scale, -height * 0.78);
    ctx.lineTo(13 * scale, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = warm ? '#3b2b25' : '#182b2d';
    ctx.beginPath();
    ctx.moveTo(-11 * scale, -height * 0.08);
    ctx.lineTo(-7.4 * scale, -height * 0.68);
    ctx.lineTo(7.4 * scale, -height * 0.68);
    ctx.lineTo(11 * scale, -height * 0.08);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(226, 196, 142, 0.32)';
    ctx.lineWidth = Math.max(1, scale * 1.2);
    for (var band = 1; band <= 3; band += 1) {
      var by = -height * (0.18 + band * 0.13);
      var bw = (11 - band * 0.8) * scale;
      ctx.beginPath();
      ctx.moveTo(-bw, by);
      ctx.lineTo(bw, by);
      ctx.stroke();
    }

    ctx.fillStyle = '#0b1a1d';
    ctx.fillRect(-10 * scale, -height * 0.86, 20 * scale, height * 0.09);
    ctx.fillStyle = 'rgba(255, 226, 158, 0.93)';
    ctx.fillRect(-5.5 * scale, -height * 0.85, 11 * scale, height * 0.065);
    ctx.fillStyle = '#0a171a';
    ctx.beginPath();
    ctx.moveTo(-12 * scale, -height * 0.86);
    ctx.lineTo(0, -height * 1.01);
    ctx.lineTo(12 * scale, -height * 0.86);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 218, 143, 0.62)';
    ctx.beginPath();
    ctx.arc(0, -height * 0.93, 2.6 * scale, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawGhostShip(x, y, size) {
    ctx.save();
    ctx.translate(x, y + Math.sin(gameTime * 0.7) * 3);
    ctx.fillStyle = 'rgba(5, 14, 17, 0.82)';
    ctx.beginPath();
    ctx.moveTo(-size * 1.5, 0);
    ctx.quadraticCurveTo(-size * 0.8, size * 0.55, size * 1.15, size * 0.16);
    ctx.lineTo(size * 1.4, -size * 0.12);
    ctx.lineTo(-size * 1.2, -size * 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(232, 188, 118, 0.22)';
    ctx.lineWidth = Math.max(1, size * 0.05);
    ctx.beginPath();
    ctx.moveTo(-size * 0.4, -size * 0.05);
    ctx.lineTo(-size * 0.28, -size * 1.7);
    ctx.lineTo(size * 0.7, -size * 1.35);
    ctx.lineTo(size * 0.56, -size * 0.03);
    ctx.stroke();
    ctx.fillStyle = 'rgba(231, 189, 119, 0.52)';
    ctx.beginPath();
    ctx.arc(-size * 0.28, -size * 1.72, size * 0.1, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 185, 89, 0.25)';
    ctx.beginPath();
    ctx.arc(-size * 0.28, -size * 1.72, size * 0.5, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawMenuBackdrop() {
    var w = view.w;
    var h = view.h;
    var horizon = h * 0.6;
    var grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#04141d');
    grad.addColorStop(0.46, '#082630');
    grad.addColorStop(0.72, '#031218');
    grad.addColorStop(1, '#01070b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    var dawn = ctx.createRadialGradient(w * 0.52, horizon - h * 0.16, 10, w * 0.52, horizon, Math.max(w, h) * 0.62);
    dawn.addColorStop(0, 'rgba(235, 188, 111, 0.19)');
    dawn.addColorStop(0.42, 'rgba(113, 151, 136, 0.1)');
    dawn.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = dawn;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(213, 179, 112, 0.16)';
    ctx.fillRect(0, horizon - 1, w, 1.5);

    for (var i = 0; i < 17; i += 1) {
      var y = horizon + (i / 17) * (h - horizon) + Math.sin(gameTime * 0.35 + i * 0.9) * 3;
      var sway = Math.sin(gameTime * 0.18 + i * 1.7) * 26;
      ctx.strokeStyle = i % 4 === 0 ? 'rgba(175, 208, 189, 0.12)' : 'rgba(121, 174, 161, 0.075)';
      ctx.lineWidth = i % 4 === 0 ? 1.5 : 1;
      ctx.beginPath();
      for (var px = -30; px <= w + 30; px += 54) {
        var py = y + Math.sin(px * 0.008 + gameTime * 0.5 + i * 0.6) * (2 + i * 0.35);
        if (px === -30) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      if (i % 5 === 1) {
        ctx.fillStyle = 'rgba(228, 205, 156, 0.08)';
        ctx.beginPath();
        ctx.ellipse(w * 0.5 + sway, y, 74, 2.4, 0, 0, TAU);
        ctx.fill();
      }
    }

    var islandY = horizon + h * 0.06;
    ctx.fillStyle = 'rgba(4, 12, 14, 0.86)';
    ctx.beginPath();
    ctx.ellipse(w * 0.735, islandY + 13, Math.min(w, h) * 0.13, Math.min(w, h) * 0.028, 0, 0, TAU);
    ctx.fill();
    drawLighthouseTower(w * 0.735, islandY, Math.min(w, h) * 0.225, true, true);
    drawGhostShip(w * 0.31, horizon + h * 0.075, Math.min(w, h) * 0.026);

    var fog = ctx.createLinearGradient(0, horizon - h * 0.12, 0, h);
    fog.addColorStop(0, 'rgba(107, 151, 143, 0)');
    fog.addColorStop(0.45, 'rgba(107, 151, 143, 0.075)');
    fog.addColorStop(1, 'rgba(3, 12, 16, 0.42)');
    ctx.fillStyle = fog;
    ctx.fillRect(0, horizon - h * 0.12, w, h - horizon + h * 0.12);

    for (var f = 0; f < 4; f += 1) {
      var fx = mod(gameTime * (5 + f * 2) + f * 340, w + 460) - 230;
      var fy = horizon + h * (0.03 + f * 0.09);
      var fg = ctx.createRadialGradient(fx, fy, 4, fx, fy, 240 + f * 60);
      fg.addColorStop(0, 'rgba(145, 178, 165, 0.06)');
      fg.addColorStop(1, 'rgba(145, 178, 165, 0)');
      ctx.fillStyle = fg;
      ctx.fillRect(fx - 320, fy - 90, 640, 180);
    }
  }

  function drawSeaSurface(seaIndex, camera, shakeX, shakeY) {
    var art = SEA_ART[seaIndex] || SEA_ART[0];
    var w = view.w;
    var h = view.h;
    var grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, art.top);
    grad.addColorStop(0.52, art.mid);
    grad.addColorStop(1, art.bottom);
    ctx.fillStyle = grad;
    ctx.fillRect(-4, -4, w + 8, h + 8);

    var glowX = w * 0.5 + Math.sin(gameTime * 0.055) * w * 0.08 + (camera ? camera.x * 0.01 : 0);
    var glowY = h * 0.22;
    var glow = ctx.createRadialGradient(glowX, glowY, 12, glowX, glowY, Math.max(w, h) * 0.56);
    glow.addColorStop(0, art.glowCore);
    glow.addColorStop(0.5, art.glow);
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    var cx = camera ? camera.x : 0;
    var cy = camera ? camera.y : 0;
    ctx.save();
    ctx.translate(shakeX || 0, shakeY || 0);

    for (var i = 0; i < 22; i += 1) {
      var baseY = mod(i * 58 - cy * 0.075 + gameTime * (7 + (i % 3) * 3), h + 170) - 85;
      var drift = mod(i * 173 - cx * 0.16, w + 260) - 130;
      ctx.strokeStyle = i % 5 === 0 ? art.currentStrong : art.current;
      ctx.lineWidth = i % 5 === 0 ? 1.7 : 1;
      ctx.beginPath();
      for (var x = -40; x <= w + 40; x += 42) {
        var y = baseY + Math.sin(x * 0.009 + gameTime * (0.42 + (i % 4) * 0.08) + i) * (2.5 + (i % 3) * 1.3);
        if (x === -40) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      if (i % 6 === 2) {
        ctx.fillStyle = 'rgba(196, 224, 208, 0.07)';
        ctx.beginPath();
        ctx.ellipse(drift, baseY + 12, 56 + (i % 4) * 20, 2.2, 0, 0, TAU);
        ctx.fill();
      }
    }

    for (var f = 0; f < 46; f += 1) {
      var fx = mod(f * 163.4 + gameTime * (4 + (f % 5)) - cx * 0.26, w + 100) - 50;
      var fy = mod(f * 97.7 + Math.sin(gameTime * 0.6 + f) * 18 - cy * 0.14, h + 80) - 40;
      var alpha = 0.08 + (f % 5) * 0.025;
      ctx.fillStyle = 'rgba(214, 235, 219, ' + alpha.toFixed(3) + ')';
      ctx.beginPath();
      ctx.ellipse(fx, fy, 5 + (f % 4) * 3, 0.9, 0, 0, TAU);
      ctx.fill();
    }

    if (seaIndex >= 3) {
      var storm = ctx.createLinearGradient(0, 0, w, 0);
      storm.addColorStop(0, 'rgba(120, 165, 159, 0.04)');
      storm.addColorStop(0.5, 'rgba(180, 206, 190, 0.01)');
      storm.addColorStop(1, 'rgba(120, 165, 159, 0.05)');
      ctx.fillStyle = storm;
      ctx.fillRect(0, 0, w, h);
    }

    if (seaIndex === 4) {
      var amber = ctx.createLinearGradient(0, 0, w, 0);
      amber.addColorStop(0, 'rgba(255, 191, 99, 0)');
      amber.addColorStop(0.5, 'rgba(255, 203, 118, 0.045)');
      amber.addColorStop(1, 'rgba(255, 191, 99, 0)');
      ctx.fillStyle = amber;
      ctx.fillRect(0, 0, w, h);
    }

    ctx.restore();
  }

  function islandPath(island, scale) {
    var points = island.points;
    var s = scale || 1;
    ctx.beginPath();
    for (var i = 0; i < points.length; i += 1) {
      var p = points[i];
      var r = p.r * s;
      var x = Math.cos(p.a) * r;
      var y = Math.sin(p.a) * r * 0.72;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  function drawIslandTree(tree, depth) {
    var x = tree.x;
    var y = tree.y;
    var size = tree.size;
    ctx.save();
    ctx.translate(x, y);
    if (tree.kind === 'pine') {
      ctx.strokeStyle = 'rgba(8, 20, 20, 0.9)';
      ctx.lineWidth = Math.max(1, size * 0.09);
      ctx.beginPath();
      ctx.moveTo(0, depth);
      ctx.lineTo(0, -size * 0.15);
      ctx.stroke();
      ctx.fillStyle = '#0a1e1d';
      for (var layer = 0; layer < 3; layer += 1) {
        var top = -size * (0.9 - layer * 0.24);
        var spread = size * (0.34 + layer * 0.11);
        ctx.beginPath();
        ctx.moveTo(0, top);
        ctx.lineTo(spread, top + size * 0.5);
        ctx.lineTo(-spread, top + size * 0.5);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      ctx.strokeStyle = 'rgba(17, 31, 29, 0.92)';
      ctx.lineWidth = Math.max(1, size * 0.11);
      ctx.beginPath();
      ctx.moveTo(0, depth);
      ctx.lineTo(0, -size * 0.5);
      ctx.moveTo(0, -size * 0.35);
      ctx.lineTo(-size * 0.42, -size * 0.8);
      ctx.moveTo(0, -size * 0.22);
      ctx.lineTo(size * 0.38, -size * 0.62);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(150, 176, 151, 0.32)';
    ctx.beginPath();
    ctx.arc(0, -size * 0.92, 1.3, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawIslands() {
    if (!game) return;
    var art = SEA_ART[game.seaIndex] || SEA_ART[0];
    for (var i = 0; i < game.islands.length; i += 1) {
      var island = game.islands[i];
      if (!isVisible(island.x, island.y, island.r * 2.2)) continue;

      var shallow = ctx.createRadialGradient(island.x, island.y, island.r * 0.5, island.x, island.y, island.r * 1.65);
      shallow.addColorStop(0, 'rgba(157, 201, 180, 0.12)');
      shallow.addColorStop(0.65, 'rgba(106, 165, 149, 0.07)');
      shallow.addColorStop(1, 'rgba(106, 165, 149, 0)');
      ctx.fillStyle = shallow;
      ctx.beginPath();
      ctx.ellipse(island.x, island.y + island.r * 0.1, island.r * 1.65, island.r * 1.22, 0, 0, TAU);
      ctx.fill();

      ctx.save();
      ctx.translate(island.x, island.y);

      ctx.fillStyle = 'rgba(2, 9, 10, 0.42)';
      ctx.beginPath();
      ctx.ellipse(6, island.r * 0.24, island.r * 0.92, island.r * 0.46, island.shade * 0.08, 0, TAU);
      ctx.fill();

      ctx.save();
      islandPath(island, 1);
      ctx.fillStyle = art.islandDeep;
      ctx.fill();
      ctx.strokeStyle = 'rgba(2, 8, 9, 0.7)';
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.restore();

      ctx.save();
      islandPath(island, 0.91);
      ctx.fillStyle = art.island;
      ctx.fill();
      ctx.restore();

      ctx.save();
      islandPath(island, 0.72);
      ctx.fillStyle = 'rgba(42, 68, 57, 0.52)';
      ctx.fill();
      ctx.restore();

      for (var t = 0; t < island.trees.length; t += 1) {
        drawIslandTree(island.trees[t], island.r * 0.1);
      }

      if (island.lighthouse) {
        drawLighthouseTower(0, -island.r * 0.14, island.r * 1.2, true, false);
      } else if (island.beacon) {
        ctx.fillStyle = 'rgba(238, 190, 112, 0.22)';
        ctx.beginPath();
        ctx.arc(0, -island.r * 0.18, 15, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#e9bd78';
        ctx.beginPath();
        ctx.arc(0, -island.r * 0.18, 3.2, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = 'rgba(12, 28, 27, 0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -island.r * 0.12);
        ctx.lineTo(0, -island.r * 0.32);
        ctx.stroke();
      }

      ctx.strokeStyle = art.rim;
      ctx.lineWidth = 1.4;
      islandPath(island, 0.93);
      ctx.stroke();

      if (island.type === 'reef') {
        ctx.fillStyle = 'rgba(183, 202, 175, 0.38)';
        for (var r = 0; r < 6; r += 1) {
          var ra = (r / 6) * TAU + island.shade;
          ctx.fillRect(Math.cos(ra) * island.r * 0.7, Math.sin(ra) * island.r * 0.5, 3, 3);
        }
      }
      ctx.restore();
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Rendering: entities and effects                                   */
  /* ------------------------------------------------------------------ */

  function drawParticles(stage) {
    if (!game) return;
    var back = stage === 'back';
    for (var i = 0; i < game.particles.length; i += 1) {
      var p = game.particles[i];
      var isBack = p.kind === 'wake' || p.kind === 'smoke';
      if (isBack !== back) continue;
      if (!isVisible(p.x, p.y, 80)) continue;
      var alpha = clamp(p.life / Math.max(0.001, p.maxLife), 0, 1);
      ctx.globalAlpha = alpha;
      if (p.kind === 'wake') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.size * 1.7, p.size * 0.72, p.angle, 0, TAU);
        ctx.fill();
      } else if (p.kind === 'smoke') {
        ctx.globalAlpha = alpha * 0.55;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1.4 + (1 - alpha) * 2.1), 0, TAU);
        ctx.fill();
      } else if (p.kind === 'spark') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1, p.size * 0.55);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.026, p.y - p.vy * 0.026);
        ctx.stroke();
      } else if (p.kind === 'debris') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size * 0.5, -p.size * 0.3, p.size, p.size * 0.6);
        ctx.restore();
      } else if (p.kind === 'muzzle') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.6 + alpha * 0.6), 0, TAU);
        ctx.fill();
        ctx.globalAlpha = alpha * 0.3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 2.1, 0, TAU);
        ctx.fill();
      } else if (p.kind === 'splash') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1, p.size * 0.4);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 1.15, 0, TAU);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0.8, p.size * alpha), 0, TAU);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawStrikes() {
    if (!game) return;
    for (var i = 0; i < game.strikes.length; i += 1) {
      var strike = game.strikes[i];
      if (!isVisible(strike.x, strike.y, strike.radius + 80)) continue;
      var progress = clamp(1 - strike.t / Math.max(0.01, strike.total), 0, 1);
      var pulse = 0.5 + Math.sin(gameTime * 17 + i) * 0.5;
      ctx.save();
      ctx.translate(strike.x, strike.y);

      ctx.fillStyle = 'rgba(230, 74, 48, ' + (0.08 + pulse * 0.13 + progress * 0.13).toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(0, 0, strike.radius, 0, TAU);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 122, 82, ' + (0.4 + pulse * 0.32).toFixed(3) + ')';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 7]);
      ctx.lineDashOffset = -gameTime * 26;
      ctx.beginPath();
      ctx.arc(0, 0, strike.radius, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = 'rgba(255, 221, 164, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, strike.radius - 5, -Math.PI / 2, -Math.PI / 2 + progress * TAU);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 211, 151, 0.65)';
      ctx.lineWidth = 1.5;
      for (var c = 0; c < 4; c += 1) {
        var a = c * Math.PI / 2 + progress * 0.4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10);
        ctx.lineTo(Math.cos(a) * (strike.radius - 12), Math.sin(a) * (strike.radius - 12));
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255, 199, 133, 0.92)';
      ctx.beginPath();
      ctx.arc(0, 0, 3 + pulse * 2, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawSpawnWarnings() {
    if (!game) return;
    for (var i = 0; i < game.spawnQueue.length; i += 1) {
      var queued = game.spawnQueue[i];
      if (!isVisible(queued.x, queued.y, 90)) continue;
      var progress = clamp(1 - queued.t / Math.max(0.01, queued.total), 0, 1);
      ctx.save();
      ctx.translate(queued.x, queued.y);
      ctx.globalAlpha = 0.35 + progress * 0.55;
      ctx.strokeStyle = 'rgba(236, 182, 110, 0.7)';
      ctx.lineWidth = 1.3;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, 15 + (1 - progress) * 26, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(240, 190, 116, 0.85)';
      ctx.save();
      ctx.rotate(progress * 5);
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(6, 0);
      ctx.lineTo(0, 6);
      ctx.lineTo(-6, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = 'rgba(255, 227, 179, 0.82)';
      ctx.font = '600 10px "Trebuchet MS", "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('接近', 0, -24 - (1 - progress) * 8);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function drawPickups() {
    if (!game) return;
    for (var i = 0; i < game.pickups.length; i += 1) {
      var pickup = game.pickups[i];
      if (!isVisible(pickup.x, pickup.y, 40)) continue;
      var fade = pickup.life < 2.5 ? Math.max(0, pickup.life / 2.5) : 1;
      var bob = Math.sin(gameTime * 5 + pickup.phase) * 2;
      ctx.save();
      ctx.translate(pickup.x, pickup.y + bob);
      ctx.globalAlpha = fade;
      var glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 13);
      glow.addColorStop(0, 'rgba(255, 220, 144, 0.5)');
      glow.addColorStop(1, 'rgba(255, 203, 109, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 13, 0, TAU);
      ctx.fill();
      ctx.rotate(Math.PI / 4 + Math.sin(gameTime * 2 + pickup.phase) * 0.12);
      ctx.fillStyle = '#f0c374';
      ctx.fillRect(-3, -3, 6, 6);
      ctx.fillStyle = 'rgba(255, 245, 205, 0.92)';
      ctx.fillRect(-1.4, -1.4, 2.8, 2.8);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function drawEnemyHull(enemy) {
    var r = enemy.radius;
    ctx.save();
    ctx.rotate(enemy.angle);
    if (enemy.type === 'chaser') {
      ctx.fillStyle = 'rgba(15, 32, 34, 0.96)';
      ctx.strokeStyle = 'rgba(223, 168, 100, 0.46)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(r * 1.42, 0);
      ctx.lineTo(r * 0.12, r * 0.66);
      ctx.lineTo(-r * 1.1, r * 0.5);
      ctx.lineTo(-r * 0.72, 0);
      ctx.lineTo(-r * 1.1, -r * 0.5);
      ctx.lineTo(r * 0.12, -r * 0.66);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(231, 179, 103, 0.86)';
      ctx.beginPath();
      ctx.arc(r * 0.26, 0, 2.3, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(195, 229, 217, 0.22)';
      ctx.beginPath();
      ctx.ellipse(-r * 1.18, 0, r * 0.36, r * 0.16, 0, 0, TAU);
      ctx.fill();
    } else if (enemy.type === 'gunner') {
      ctx.fillStyle = 'rgba(19, 36, 36, 0.97)';
      ctx.strokeStyle = 'rgba(217, 176, 107, 0.5)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(r * 1.12, 0);
      ctx.quadraticCurveTo(r * 0.9, r * 0.9, -r * 0.5, r * 0.82);
      ctx.lineTo(-r * 1.05, r * 0.25);
      ctx.lineTo(-r * 0.9, -r * 0.25);
      ctx.lineTo(-r * 0.5, -r * 0.82);
      ctx.quadraticCurveTo(r * 0.9, -r * 0.9, r * 1.12, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(9, 20, 22, 0.95)';
      ctx.fillRect(-r * 0.3, -r * 0.28, r * 1.34, r * 0.56);
      ctx.fillStyle = 'rgba(228, 172, 100, 0.9)';
      ctx.fillRect(r * 0.28, -r * 0.12, r * 0.9, r * 0.24);
      ctx.fillStyle = 'rgba(247, 201, 126, 0.86)';
      ctx.beginPath();
      ctx.arc(-r * 0.2, 0, r * 0.18, 0, TAU);
      ctx.fill();
    } else if (enemy.type === 'rammer') {
      var charging = enemy.mode === 'charge';
      var winding = enemy.mode === 'windup';
      ctx.fillStyle = charging ? 'rgba(45, 30, 25, 0.98)' : 'rgba(24, 31, 29, 0.98)';
      ctx.strokeStyle = winding || charging ? 'rgba(255, 116, 74, 0.92)' : 'rgba(205, 170, 104, 0.55)';
      ctx.lineWidth = winding ? 2.2 : 1.4;
      ctx.beginPath();
      ctx.moveTo(r * 1.55, 0);
      ctx.lineTo(-r * 0.45, r * 1.05);
      ctx.lineTo(-r * 1.18, r * 0.62);
      ctx.lineTo(-r * 0.92, 0);
      ctx.lineTo(-r * 1.18, -r * 0.62);
      ctx.lineTo(-r * 0.45, -r * 1.05);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(66, 73, 62, 0.9)';
      ctx.beginPath();
      ctx.moveTo(r * 0.7, 0);
      ctx.lineTo(-r * 0.28, r * 0.52);
      ctx.lineTo(-r * 0.72, 0);
      ctx.lineTo(-r * 0.28, -r * 0.52);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = winding || charging ? 'rgba(255, 113, 73, 0.95)' : 'rgba(217, 166, 94, 0.82)';
      ctx.beginPath();
      ctx.arc(r * 0.34, 0, r * 0.17 + (winding ? Math.sin(gameTime * 18) * 1.6 : 0), 0, TAU);
      ctx.fill();
    } else {
      var blink = 0.4 + Math.sin(gameTime * 7 + enemy.wobble) * 0.35;
      ctx.fillStyle = 'rgba(30, 45, 44, 0.96)';
      ctx.strokeStyle = 'rgba(196, 201, 165, 0.5)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.92, 0, TAU);
      ctx.fill();
      ctx.stroke();
      for (var spike = 0; spike < 8; spike += 1) {
        var a = (spike / 8) * TAU + gameTime * 0.25;
        ctx.strokeStyle = 'rgba(208, 190, 144, 0.58)';
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8);
        ctx.lineTo(Math.cos(a) * r * 1.35, Math.sin(a) * r * 1.35);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255, 101, 73, ' + blink.toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.36, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 219, 166, 0.9)';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.14, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 130, 92, ' + blink.toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(0, 0, r * (1.5 + Math.sin(gameTime * 4 + enemy.wobble) * 0.12), 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawEnemies() {
    if (!game) return;
    for (var i = 0; i < game.enemies.length; i += 1) {
      var enemy = game.enemies[i];
      if (!enemy || enemy.dead || !isVisible(enemy.x, enemy.y, 90)) continue;
      ctx.save();
      ctx.translate(enemy.x, enemy.y);

      if (enemy.type === 'rammer' && enemy.mode === 'windup') {
        var warn = 0.5 + Math.sin(gameTime * 18) * 0.5;
        ctx.strokeStyle = 'rgba(255, 103, 70, ' + (0.25 + warn * 0.4).toFixed(3) + ')';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, enemy.radius * 2.1, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      if (enemy.spawnFlash > 0) {
        ctx.globalAlpha = clamp(enemy.spawnFlash / 0.38, 0, 1);
        ctx.strokeStyle = 'rgba(239, 190, 115, 0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, enemy.radius * (1.6 + (1 - enemy.spawnFlash / 0.38) * 1.4), 0, TAU);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      if (enemy.burnTime > 0) {
        ctx.fillStyle = 'rgba(255, 117, 62, 0.2)';
        ctx.beginPath();
        ctx.arc(0, 0, enemy.radius * 1.45, 0, TAU);
        ctx.fill();
      }

      drawEnemyHull(enemy);

      if (enemy.hitFlash > 0) {
        ctx.globalAlpha = clamp(enemy.hitFlash / 0.1, 0, 1);
        ctx.fillStyle = 'rgba(255, 239, 204, 0.72)';
        ctx.beginPath();
        ctx.arc(0, 0, enemy.radius * 1.02, 0, TAU);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      if (enemy.hp < enemy.maxHp - 0.01) {
        var ratio = clamp(enemy.hp / enemy.maxHp, 0, 1);
        var barW = Math.max(24, enemy.radius * 2);
        ctx.fillStyle = 'rgba(4, 12, 14, 0.7)';
        ctx.fillRect(-barW / 2, -enemy.radius - 13, barW, 3.5);
        ctx.fillStyle = ratio < 0.35 ? 'rgba(255, 118, 81, 0.95)' : 'rgba(229, 184, 110, 0.92)';
        ctx.fillRect(-barW / 2, -enemy.radius - 13, barW * ratio, 3.5);
      }

      if (enemy.type === 'mine') {
        ctx.fillStyle = 'rgba(255, 182, 124, 0.55)';
        ctx.font = '600 9px "Trebuchet MS", "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('浮雷', 0, -enemy.radius - 18);
      }
      ctx.restore();
    }
  }

  function drawBossTelegraphs() {
    var boss = game.boss;
    if (!boss || boss.dead) return;
    if (boss.telegraph) {
      var progress = clamp(1 - boss.telegraph.timer / Math.max(0.01, boss.telegraph.total), 0, 1);
      var pulse = 0.4 + Math.sin(gameTime * 22) * 0.3;
      ctx.save();
      ctx.translate(boss.x, boss.y);
      ctx.strokeStyle = 'rgba(255, 193, 108, ' + (0.35 + pulse).toFixed(3) + ')';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 8]);
      ctx.lineDashOffset = -gameTime * 20;
      ctx.beginPath();
      ctx.arc(0, 0, boss.radius * (1.35 + progress * 0.3), 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(255, 228, 174, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, boss.radius + 16, -Math.PI / 2, -Math.PI / 2 + progress * TAU);
      ctx.stroke();
      var label = BOSS_PATTERN_LABEL[boss.telegraph.pattern] || '首领技';
      ctx.fillStyle = 'rgba(255, 224, 167, 0.96)';
      ctx.font = '600 13px "Trebuchet MS", "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, 0, -boss.radius - 34);
      ctx.restore();
    }

    if (boss.sweep) {
      ctx.save();
      ctx.translate(boss.x, boss.y);
      ctx.strokeStyle = 'rgba(255, 195, 112, 0.34)';
      ctx.lineWidth = 2;
      for (var s = 0; s < boss.sweep.arms; s += 1) {
        var sa = boss.sweep.angle + (s / boss.sweep.arms) * TAU;
        ctx.beginPath();
        ctx.moveTo(Math.cos(sa) * boss.radius * 0.6, Math.sin(sa) * boss.radius * 0.6);
        ctx.lineTo(Math.cos(sa) * boss.radius * 3.2, Math.sin(sa) * boss.radius * 3.2);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (boss.spiral) {
      ctx.save();
      ctx.translate(boss.x, boss.y);
      ctx.strokeStyle = 'rgba(224, 151, 114, 0.25)';
      ctx.lineWidth = 1.4;
      for (var sp = 0; sp < 2; sp += 1) {
        ctx.beginPath();
        for (var step = 0; step < 44; step += 1) {
          var a2 = boss.spiral.angle * 0.4 + step * 0.16 + sp * Math.PI;
          var rad = boss.radius * 1.1 + step * 2.2;
          var px = Math.cos(a2) * rad;
          var py = Math.sin(a2) * rad;
          if (step === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawBoss() {
    var boss = game.boss;
    if (!boss) return;
    if (!isVisible(boss.x, boss.y, boss.radius + 160)) return;
    var r = boss.radius;
    var alpha = boss.dead ? clamp(boss.deathTimer / 2.25, 0, 1) : 1;
    var pulse = 0.5 + Math.sin(gameTime * 2.2) * 0.5;
    ctx.save();
    ctx.translate(boss.x, boss.y);
    ctx.globalAlpha = alpha;

    var aura = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 2.15);
    aura.addColorStop(0, boss.enraged ? 'rgba(255, 117, 74, 0.16)' : 'rgba(240, 195, 114, 0.14)');
    aura.addColorStop(0.6, boss.enraged ? 'rgba(210, 82, 58, 0.07)' : 'rgba(212, 173, 103, 0.06)');
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, r * 2.15, 0, TAU);
    ctx.fill();

    ctx.rotate(Math.sin(gameTime * 0.5) * 0.045);
    if (boss.kind === 'bell') {
      ctx.fillStyle = '#0c2023';
      ctx.strokeStyle = boss.enraged ? 'rgba(255, 126, 83, 0.72)' : 'rgba(224, 185, 112, 0.48)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.06, r * 0.76, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(38, 61, 55, 0.92)';
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.04, r * 0.72, r * 0.5, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = 'rgba(204, 180, 124, 0.28)';
      ctx.lineWidth = 1.3;
      for (var plate = -2; plate <= 2; plate += 1) {
        ctx.beginPath();
        ctx.arc(0, 0, r * (0.24 + Math.abs(plate) * 0.15), Math.PI * 1.08, Math.PI * 1.92);
        ctx.stroke();
      }

      var bellGrad = ctx.createLinearGradient(0, -r * 0.45, 0, r * 0.3);
      bellGrad.addColorStop(0, '#c59b5d');
      bellGrad.addColorStop(0.55, '#8a6839');
      bellGrad.addColorStop(1, '#4d3924');
      ctx.fillStyle = bellGrad;
      ctx.beginPath();
      ctx.moveTo(-r * 0.42, -r * 0.2);
      ctx.quadraticCurveTo(-r * 0.42, -r * 0.64, 0, -r * 0.66);
      ctx.quadraticCurveTo(r * 0.42, -r * 0.64, r * 0.42, -r * 0.2);
      ctx.quadraticCurveTo(r * 0.5, r * 0.16, r * 0.24, r * 0.2);
      ctx.lineTo(-r * 0.24, r * 0.2);
      ctx.quadraticCurveTo(-r * 0.5, r * 0.16, -r * 0.42, -r * 0.2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 220, 156, 0.34)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 205, 121, ' + (0.5 + pulse * 0.4).toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(0, r * 0.2, r * 0.16, 0, TAU);
      ctx.fill();

      for (var eye = -1; eye <= 1; eye += 2) {
        ctx.fillStyle = 'rgba(255, 188, 94, 0.9)';
        ctx.beginPath();
        ctx.arc(eye * r * 0.28, r * 0.46, r * 0.075, 0, TAU);
        ctx.fill();
      }

      ctx.fillStyle = 'rgba(19, 39, 37, 0.96)';
      ctx.strokeStyle = 'rgba(205, 174, 107, 0.4)';
      for (var side = -1; side <= 1; side += 2) {
        ctx.beginPath();
        ctx.moveTo(side * r * 0.9, -r * 0.12);
        ctx.quadraticCurveTo(side * r * 1.4, r * 0.2, side * r * 1.25, r * 0.62);
        ctx.quadraticCurveTo(side * r * 0.94, r * 0.36, side * r * 0.82, r * 0.2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = 'rgba(237, 191, 112, 0.52)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(side * r * 0.62, -r * 0.38);
        ctx.lineTo(side * r * 1.38, -r * 0.82);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(213, 174, 105, 0.3)';
        ctx.lineWidth = 1.2;
      }
    } else {
      ctx.strokeStyle = boss.enraged ? 'rgba(255, 121, 77, 0.36)' : 'rgba(239, 198, 122, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([8, 9]);
      ctx.lineDashOffset = gameTime * 17;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.16, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);

      for (var shard = 0; shard < 6; shard += 1) {
        var sha = gameTime * 0.35 + (shard / 6) * TAU;
        ctx.save();
        ctx.rotate(sha);
        ctx.fillStyle = shard % 2 === 0 ? 'rgba(37, 57, 54, 0.92)' : 'rgba(24, 42, 43, 0.92)';
        ctx.strokeStyle = 'rgba(226, 184, 111, 0.34)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(r * 1.36, 0);
        ctx.lineTo(r * 1.13, r * 0.16);
        ctx.lineTo(r * 1.03, 0);
        ctx.lineTo(r * 1.13, -r * 0.16);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      var towerGrad = ctx.createLinearGradient(0, -r, 0, r);
      towerGrad.addColorStop(0, '#263b39');
      towerGrad.addColorStop(0.55, '#122827');
      towerGrad.addColorStop(1, '#081718');
      ctx.fillStyle = towerGrad;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.98);
      ctx.lineTo(r * 0.48, -r * 0.12);
      ctx.lineTo(r * 0.3, r * 0.72);
      ctx.lineTo(0, r * 0.94);
      ctx.lineTo(-r * 0.3, r * 0.72);
      ctx.lineTo(-r * 0.48, -r * 0.12);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(238, 194, 114, 0.42)';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.fillStyle = 'rgba(9, 22, 23, 0.94)';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.74);
      ctx.lineTo(r * 0.21, 0);
      ctx.lineTo(0, r * 0.48);
      ctx.lineTo(-r * 0.21, 0);
      ctx.closePath();
      ctx.fill();

      var lantern = ctx.createRadialGradient(0, -r * 0.2, 1, 0, -r * 0.2, r * 0.52);
      lantern.addColorStop(0, 'rgba(255, 245, 203, 0.98)');
      lantern.addColorStop(0.22, 'rgba(255, 208, 125, 0.85)');
      lantern.addColorStop(1, 'rgba(255, 177, 80, 0)');
      ctx.fillStyle = lantern;
      ctx.beginPath();
      ctx.arc(0, -r * 0.2, r * 0.52, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 236, 178, 0.96)';
      ctx.beginPath();
      ctx.arc(0, -r * 0.2, r * 0.14, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(16, 30, 30, 0.85)';
      ctx.beginPath();
      ctx.arc(0, -r * 0.2, r * 0.055, 0, TAU);
      ctx.fill();

      for (var arm = -1; arm <= 1; arm += 2) {
        ctx.strokeStyle = 'rgba(30, 52, 49, 0.95)';
        ctx.lineWidth = Math.max(3, r * 0.075);
        ctx.beginPath();
        ctx.moveTo(arm * r * 0.3, r * 0.24);
        ctx.bezierCurveTo(arm * r * 0.85, r * 0.12, arm * r * 0.78, r * 0.72, arm * r * 1.12, r * 0.9);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(232, 180, 103, 0.45)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(arm * r * 0.44, r * 0.3);
        ctx.bezierCurveTo(arm * r * 0.86, r * 0.24, arm * r * 0.82, r * 0.66, arm * r * 1.04, r * 0.82);
        ctx.stroke();
      }
    }

    if (!boss.dead && boss.hitFlash > 0) {
      ctx.globalAlpha = clamp(boss.hitFlash / 0.1, 0, 1) * 0.55;
      ctx.fillStyle = 'rgba(255, 240, 206, 0.9)';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.94, 0, TAU);
      ctx.fill();
    }

    if (!boss.dead && boss.intro > 0) {
      var ip = clamp(boss.intro / 1.35, 0, 1);
      ctx.globalAlpha = ip * 0.8;
      ctx.strokeStyle = 'rgba(255, 218, 146, 0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r * (1.2 + (1 - ip) * 2.2), 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawPlayer() {
    if (!game || !game.player) return;
    var player = game.player;
    if (mode === 'outro' && game.lighthouse) {
      var near = distance(player.x, player.y, game.lighthouse.x, game.lighthouse.y);
      if (near < 40) return;
    }
    var pulse = 0.5 + Math.sin(gameTime * 4) * 0.5;
    ctx.save();
    ctx.translate(player.x, player.y + Math.sin(gameTime * 2.2 + player.bobSeed) * 1.3);

    if (player.invuln > 0 && !player.dead) {
      ctx.strokeStyle = 'rgba(172, 226, 211, ' + (0.15 + pulse * 0.18).toFixed(3) + ')';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, player.radius * 1.75, 0, TAU);
      ctx.stroke();
    }

    ctx.rotate(player.heading);
    ctx.globalAlpha = player.dead ? 0.62 : 1;

    ctx.fillStyle = 'rgba(4, 13, 15, 0.5)';
    ctx.beginPath();
    ctx.ellipse(-2, 3, 24, 14, 0, 0, TAU);
    ctx.fill();

    ctx.fillStyle = '#12272a';
    ctx.strokeStyle = 'rgba(231, 191, 118, 0.82)';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(24, 0);
    ctx.quadraticCurveTo(15, 8.5, 2, 10);
    ctx.lineTo(-14, 9);
    ctx.lineTo(-21, 4);
    ctx.lineTo(-21, -4);
    ctx.lineTo(-14, -9);
    ctx.lineTo(2, -10);
    ctx.quadraticCurveTo(15, -8.5, 24, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(58, 78, 67, 0.9)';
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(3, 5.8);
    ctx.lineTo(-11, 5);
    ctx.lineTo(-16, 0);
    ctx.lineTo(-11, -5);
    ctx.lineTo(3, -5.8);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 211, 134, 0.34)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-15, 0);
    ctx.lineTo(12, 0);
    ctx.stroke();

    ctx.fillStyle = '#09191b';
    ctx.beginPath();
    ctx.arc(-2, 0, 5.4, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(207, 177, 115, 0.55)';
    ctx.stroke();

    ctx.save();
    ctx.rotate(player.aimAngle - player.heading);
    ctx.fillStyle = '#223b3a';
    ctx.fillRect(1, -2.2, 20, 4.4);
    ctx.fillStyle = 'rgba(238, 200, 127, 0.9)';
    ctx.fillRect(18, -1.3, 4, 2.6);
    ctx.restore();

    var lantern = ctx.createRadialGradient(-17, 0, 0, -17, 0, 15);
    lantern.addColorStop(0, 'rgba(255, 230, 163, 0.95)');
    lantern.addColorStop(0.3, 'rgba(255, 190, 100, 0.42)');
    lantern.addColorStop(1, 'rgba(255, 166, 73, 0)');
    ctx.fillStyle = lantern;
    ctx.beginPath();
    ctx.arc(-17, 0, 15, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 226, 153, ' + (0.65 + pulse * 0.3).toFixed(2) + ')';
    ctx.beginPath();
    ctx.arc(-17, 0, 2.5, 0, TAU);
    ctx.fill();

    ctx.fillStyle = 'rgba(221, 235, 218, 0.26)';
    ctx.beginPath();
    ctx.arc(-2, 0, 2.1, 0, TAU);
    ctx.fill();

    if (player.dead) {
      ctx.fillStyle = 'rgba(255, 128, 74, ' + (0.2 + pulse * 0.2).toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, TAU);
      ctx.fill();
    }

    if (player.hitFlash > 0) {
      ctx.globalAlpha = clamp(player.hitFlash / 0.3, 0, 1) * 0.75;
      ctx.fillStyle = 'rgba(255, 245, 220, 0.8)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 24, 11, 0, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawDrones() {
    if (!game || !game.player || !game.stats || game.stats.escorts <= 0) return;
    for (var i = 0; i < game.stats.escorts; i += 1) {
      var pos = dronePosition(i);
      if (!isVisible(pos.x, pos.y, 50)) continue;
      var bob = Math.sin(gameTime * 3 + i * 1.7) * 1.8;
      ctx.save();
      ctx.translate(pos.x, pos.y + bob);
      var glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 15);
      glow.addColorStop(0, 'rgba(157, 228, 211, 0.32)');
      glow.addColorStop(1, 'rgba(157, 228, 211, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#173130';
      ctx.strokeStyle = 'rgba(176, 225, 204, 0.7)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(7, 0);
      ctx.lineTo(0, 5);
      ctx.lineTo(-6, 0);
      ctx.lineTo(0, -5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(188, 246, 224, 0.9)';
      ctx.beginPath();
      ctx.arc(0, 0, 1.8, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawPlayerBullets() {
    if (!game) return;
    for (var i = 0; i < game.playerBullets.length; i += 1) {
      var bullet = game.playerBullets[i];
      if (!isVisible(bullet.x, bullet.y, 40)) continue;
      var drone = bullet.source === 'drone';
      var alpha = clamp(bullet.life / 0.5, 0, 1);
      ctx.globalAlpha = alpha;
      if (drone) {
        ctx.fillStyle = 'rgba(161, 233, 214, 0.9)';
        ctx.beginPath();
        ctx.arc(bullet.x, bullet.y, bullet.radius + 0.8, 0, TAU);
        ctx.fill();
      } else {
        ctx.strokeStyle = bullet.crit ? 'rgba(255, 235, 165, 0.96)' : 'rgba(255, 204, 124, 0.92)';
        ctx.lineWidth = bullet.crit ? 2.8 : 1.9;
        ctx.beginPath();
        ctx.moveTo(bullet.x - bullet.vx * 0.022, bullet.y - bullet.vy * 0.022);
        ctx.lineTo(bullet.x, bullet.y);
        ctx.stroke();
        ctx.fillStyle = bullet.crit ? 'rgba(255, 244, 196, 1)' : 'rgba(255, 224, 161, 0.95)';
        ctx.beginPath();
        ctx.arc(bullet.x, bullet.y, bullet.radius + (bullet.crit ? 1.4 : 0.6), 0, TAU);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawEnemyBullets() {
    if (!game) return;
    for (var i = 0; i < game.enemyBullets.length; i += 1) {
      var bullet = game.enemyBullets[i];
      if (!isVisible(bullet.x, bullet.y, 40)) continue;
      var alpha = clamp(bullet.life / 0.7, 0, 1);
      ctx.globalAlpha = alpha;
      if (bullet.kind === 'lance') {
        ctx.strokeStyle = bullet.color;
        ctx.lineWidth = bullet.radius * 0.85;
        ctx.beginPath();
        ctx.moveTo(bullet.x - bullet.vx * 0.033, bullet.y - bullet.vy * 0.033);
        ctx.lineTo(bullet.x + bullet.vx * 0.006, bullet.y + bullet.vy * 0.006);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 240, 196, 0.92)';
        ctx.beginPath();
        ctx.arc(bullet.x, bullet.y, bullet.radius * 0.7, 0, TAU);
        ctx.fill();
      } else {
        ctx.globalAlpha = alpha * 0.2;
        ctx.fillStyle = bullet.color;
        ctx.beginPath();
        ctx.arc(bullet.x, bullet.y, bullet.radius * 2.5, 0, TAU);
        ctx.fill();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = bullet.color;
        ctx.beginPath();
        ctx.arc(bullet.x, bullet.y, bullet.radius, 0, TAU);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 250, 224, 0.9)';
        ctx.beginPath();
        ctx.arc(bullet.x, bullet.y, bullet.radius * 0.38, 0, TAU);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawShockwaves() {
    if (!game) return;
    for (var i = 0; i < game.shockwaves.length; i += 1) {
      var wave = game.shockwaves[i];
      if (!isVisible(wave.x, wave.y, wave.maxRadius + 30)) continue;
      var alpha = clamp(wave.life / Math.max(0.01, wave.maxLife), 0, 1);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = wave.color;
      ctx.lineWidth = 1.6 + alpha * 3.2;
      ctx.beginPath();
      ctx.arc(wave.x, wave.y, wave.radius, 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = alpha * 0.25;
      ctx.fillStyle = wave.color;
      ctx.beginPath();
      ctx.arc(wave.x, wave.y, wave.radius, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawFloaters() {
    if (!game) return;
    ctx.textAlign = 'center';
    ctx.font = '700 13px "Trebuchet MS", "Microsoft YaHei", sans-serif';
    for (var i = 0; i < game.floaters.length; i += 1) {
      var floater = game.floaters[i];
      if (!isVisible(floater.x, floater.y, 60)) continue;
      var alpha = clamp(floater.life / floater.maxLife, 0, 1);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = floater.color;
      ctx.fillText(floater.text, floater.x, floater.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawScreenAtmosphere(seaIndex) {
    var w = view.w;
    var h = view.h;
    var art = SEA_ART[seaIndex] || SEA_ART[0];

    var vignette = ctx.createRadialGradient(w * 0.5, h * 0.48, Math.min(w, h) * 0.24, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(0.7, 'rgba(1, 7, 10, 0.25)');
    vignette.addColorStop(1, 'rgba(0, 3, 6, 0.72)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, w, h);

    if (seaIndex === 3 || seaIndex === 4) {
      ctx.save();
      ctx.strokeStyle = 'rgba(179, 212, 203, 0.12)';
      ctx.lineWidth = 1;
      for (var r = 0; r < 54; r += 1) {
        var rx = mod(r * 137.9 + gameTime * 128, w + 180) - 90;
        var ry = mod(r * 89.3 + gameTime * 470, h + 140) - 70;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 7, ry + 22);
        ctx.stroke();
      }
      var lightning = Math.pow(Math.max(0, Math.sin(gameTime * 0.57 + 1.7)), 24);
      if (lightning > 0.05) {
        ctx.fillStyle = 'rgba(205, 227, 218, ' + (lightning * 0.18).toFixed(3) + ')';
        ctx.fillRect(0, 0, w, h);
      }
      ctx.restore();
    }

    if (seaIndex === 4) {
      ctx.save();
      for (var m = 0; m < 30; m += 1) {
        var mx = mod(m * 181.3 + gameTime * (7 + (m % 4) * 3), w + 80) - 40;
        var my = mod(m * 113.7 - gameTime * (13 + (m % 3) * 5), h + 80) - 40;
        var ma = 0.1 + (Math.sin(gameTime * 1.4 + m) + 1) * 0.08;
        ctx.fillStyle = 'rgba(255, 212, 133, ' + ma.toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(mx, my, 1 + (m % 3) * 0.7, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }

    if (game && game.player) {
      var hullRatio = game.player.hull / Math.max(1, game.player.maxHull);
      if (hullRatio < 0.36 && !game.player.dead) {
        var intensity = (1 - hullRatio / 0.36) * (0.25 + Math.sin(gameTime * 3.4) * 0.08);
        var danger = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.28, w / 2, h / 2, Math.max(w, h) * 0.7);
        danger.addColorStop(0, 'rgba(180, 40, 28, 0)');
        danger.addColorStop(0.72, 'rgba(180, 40, 28, ' + (intensity * 0.35).toFixed(3) + ')');
        danger.addColorStop(1, 'rgba(205, 44, 30, ' + intensity.toFixed(3) + ')');
        ctx.fillStyle = danger;
        ctx.fillRect(0, 0, w, h);
      }
    }

    if (mode === 'outro' && game && game.lighthouse) {
      var sx = w / 2 - game.camera.x + game.lighthouse.x;
      var sy = h / 2 - game.camera.y + game.lighthouse.y;
      var bloom = ctx.createRadialGradient(sx, sy, 4, sx, sy, Math.max(w, h) * 0.42);
      bloom.addColorStop(0, 'rgba(255, 242, 197, 0.32)');
      bloom.addColorStop(0.3, 'rgba(255, 214, 137, 0.12)');
      bloom.addColorStop(1, 'rgba(255, 196, 103, 0)');
      ctx.fillStyle = bloom;
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (var ray = 0; ray < 9; ray += 1) {
        var ra = gameTime * 0.08 + (ray / 9) * TAU;
        ctx.strokeStyle = 'rgba(255, 221, 151, 0.055)';
        ctx.lineWidth = 14 + (ray % 3) * 9;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + Math.cos(ra) * Math.max(w, h), sy + Math.sin(ra) * Math.max(w, h));
        ctx.stroke();
      }
      ctx.restore();
    }

    if (game && game.screenFlash > 0.01) {
      ctx.fillStyle = 'rgba(255, 230, 189, ' + (game.screenFlash * 0.23).toFixed(3) + ')';
      ctx.fillRect(0, 0, w, h);
    }

    if (mode === 'paused' || mode === 'upgrade' || mode === 'supply') {
      ctx.fillStyle = 'rgba(1, 8, 11, 0.16)';
      ctx.fillRect(0, 0, w, h);
    }

    ctx.fillStyle = art.accent;
    ctx.globalAlpha = 0.016;
    ctx.fillRect(0, 0, w, 2);
    ctx.globalAlpha = 1;
  }

  function drawOffscreenBossMarker() {
    if (!game || !game.boss || game.boss.dead || mode !== 'playing') return;
    var boss = game.boss;
    var sx = view.w / 2 - game.camera.x + boss.x;
    var sy = view.h / 2 - game.camera.y + boss.y;
    var margin = 58;
    if (sx > margin && sx < view.w - margin && sy > margin && sy < view.h - margin) return;
    var angle = Math.atan2(sy - view.h / 2, sx - view.w / 2);
    var halfW = view.w / 2 - margin;
    var halfH = view.h / 2 - margin;
    var cos = Math.cos(angle);
    var sin = Math.sin(angle);
    var scale = Math.min(Math.abs(halfW / (cos || 0.0001)), Math.abs(halfH / (sin || 0.0001)));
    var px = view.w / 2 + cos * scale;
    var py = view.h / 2 + sin * scale;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(angle);
    ctx.fillStyle = 'rgba(244, 185, 103, 0.92)';
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(-7, -8);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-7, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(px - cos * 14, py - sin * 14);
    ctx.fillStyle = 'rgba(255, 225, 170, 0.92)';
    ctx.font = '600 10px "Trebuchet MS", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('首领', 0, -10);
    ctx.restore();
  }

  function drawAimReticle() {
    if (!game || mode !== 'playing' || !game.aimTarget) return;
    var target = game.aimTarget;
    var entity = target.entity;
    var sx = view.w / 2 - game.camera.x + target.x;
    var sy = view.h / 2 - game.camera.y + target.y;
    if (sx < -40 || sx > view.w + 40 || sy < -40 || sy > view.h + 40) return;
    var radius = entity ? (entity.radius + (target.isBoss ? 15 : 8)) : 16;
    var spin = gameTime * 1.4;
    var color = target.isBoss ? 'rgba(255, 154, 94, 0.82)' : 'rgba(247, 209, 141, 0.7)';
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(spin);
    ctx.strokeStyle = color;
    ctx.lineWidth = target.isBoss ? 2 : 1.4;
    for (var c = 0; c < 4; c += 1) {
      ctx.beginPath();
      ctx.arc(0, 0, radius, c * Math.PI / 2 + 0.24, c * Math.PI / 2 + 0.78);
      ctx.stroke();
    }
    ctx.rotate(-spin);
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.arc(0, 0, 2.2, 0, TAU);
    ctx.fillStyle = color;
    ctx.fill();
    if (target.isBoss) {
      ctx.fillStyle = 'rgba(255, 191, 122, 0.85)';
      ctx.font = '600 10px "Trebuchet MS", "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('首领锁定', 0, -radius - 9);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  /* ------------------------------------------------------------------ */
  /*  Input wiring                                                      */
  /* ------------------------------------------------------------------ */

  var MOVE_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];

  function bindButton(node, handler) {
    if (!node) return;
    node.addEventListener('click', function (event) {
      event.preventDefault();
      audio.ensure();
      handler(event);
    });
  }

  function bindUIBasics() {
    bindButton(el.startButton, function () { showDifficulty(); });
    bindButton(el.guideButton, function () { showGuide(); });
    bindButton(el.homeAudioButton, function () {
      audio.ensure();
      toggleSound();
    });
    bindButton(el.difficultyBack, function () { showHome(); });
    bindButton(el.guideBack, function () { showHome(); });
    bindButton(el.guideSailButton, function () { showDifficulty(); });

    for (var d = 0; d < el.difficultyButtons.length; d += 1) {
      (function (button) {
        bindButton(button, function () {
          startRun(button.getAttribute('data-difficulty') || 'standard');
        });
      })(el.difficultyButtons[d]);
    }

    bindButton(el.audioButton, function () {
      if (!audio.ctx) audio.ensure();
      toggleSound();
    });
    bindButton(el.pauseButton, function () { pauseGame(); });
    bindButton(el.resumeButton, function () { resumeGame(); });
    bindButton(el.restartButton, function () { restartCurrentRun(); });
    bindButton(el.pauseHomeButton, function () { showHome(); });

    if (el.upgradeChoices) {
      el.upgradeChoices.addEventListener('click', function (event) {
        var target = event.target;
        while (target && target !== el.upgradeChoices) {
          if (target.getAttribute && target.getAttribute('data-upgrade')) {
            event.preventDefault();
            chooseUpgrade(target.getAttribute('data-upgrade'));
            return;
          }
          target = target.parentNode;
        }
      });
    }
    bindButton(el.upgradeContinue, function () { continueWithNoUpgrade(); });

    bindButton(el.supplyUpgrade, function () { chooseSupply('upgrade'); });
    bindButton(el.supplyRepair, function () { chooseSupply('repair'); });
    bindButton(el.supplyTools, function () { chooseSupply('tools'); });

    bindButton(el.retryButton, function () { retryRun(); });
    bindButton(el.downloadButton, function () { downloadReport(); });
    bindButton(el.resultHomeButton, function () { showHome(); });

    for (var a = 0; a < el.abilityButtons.length; a += 1) {
      (function (button) {
        button.addEventListener('click', function (event) {
          event.preventDefault();
          performAction(button.getAttribute('data-action'));
        });
      })(el.abilityButtons[a]);
    }

    for (var m = 0; m < el.mobileActionButtons.length; m += 1) {
      (function (button) {
        button.addEventListener('click', function (event) {
          event.preventDefault();
          performAction(button.getAttribute('data-mobile-action'));
        });
      })(el.mobileActionButtons[m]);
    }
  }

  function bindKeyboard() {
    document.addEventListener('keydown', function (event) {
      var code = event.code || event.key;
      var inGameplay = mode === 'playing' || mode === 'dying' || mode === 'outro';
      if (MOVE_KEYS.indexOf(code) >= 0 || (code === 'Space' && inGameplay)) event.preventDefault();
      keys[code] = true;
      if (event.repeat) return;

      if (code === 'Escape' || code === 'KeyP') {
        if (mode === 'playing') pauseGame();
        else if (mode === 'paused') resumeGame();
        return;
      }
      if (code === 'KeyM') {
        toggleSound();
        return;
      }
      if (mode !== 'playing') return;
      if (code === 'ShiftLeft' || code === 'ShiftRight') performAction('dash');
      else if (code === 'Space') performAction('shock');
      else if (code === 'KeyQ') performAction('repair');
      else if (code === 'KeyE') performAction('auto');
    });

    document.addEventListener('keyup', function (event) {
      var code = event.code || event.key;
      delete keys[code];
    });

    window.addEventListener('blur', function () {
      keys = Object.create(null);
      if (mode === 'playing') pauseGame();
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden && mode === 'playing') pauseGame();
    });
  }

  function updatePointerPosition(event) {
    if (!game) return;
    var rect = canvas.getBoundingClientRect();
    game.pointer.x = clamp(event.clientX - rect.left, 0, view.w);
    game.pointer.y = clamp(event.clientY - rect.top, 0, view.h);
    game.pointer.worldX = game.camera.x - view.w / 2 + game.pointer.x;
    game.pointer.worldY = game.camera.y - view.h / 2 + game.pointer.y;
  }

  function bindMouseAim() {
    canvas.addEventListener('pointerdown', function (event) {
      if (event.pointerType === 'touch') return;
      if (event.button !== undefined && event.button !== 0) return;
      audio.ensure();
      if (!game || mode !== 'playing') return;
      game.pointer.active = true;
      updatePointerPosition(event);
      try { canvas.setPointerCapture(event.pointerId); } catch (error) { /* optional */ }
    });

    canvas.addEventListener('pointermove', function (event) {
      if (event.pointerType === 'touch') return;
      if (!game) return;
      updatePointerPosition(event);
    });

    function releasePointer(event) {
      if (event && event.pointerType === 'touch') return;
      if (game) game.pointer.active = false;
    }
    canvas.addEventListener('pointerup', releasePointer);
    canvas.addEventListener('pointercancel', releasePointer);
    window.addEventListener('pointerup', releasePointer);
    canvas.addEventListener('contextmenu', function (event) { event.preventDefault(); });
  }

  function resetTouchStick() {
    if (game) {
      game.touch.x = 0;
      game.touch.y = 0;
      game.touch.active = false;
    }
    movePointerId = null;
    moveOrigin.x = 0;
    moveOrigin.y = 0;
    if (el.touchStick) {
      el.touchStick.classList.remove('active');
      el.touchStick.style.left = '';
      el.touchStick.style.top = '';
      el.touchStick.style.bottom = '';
      el.touchStick.style.transform = '';
    }
    if (el.touchKnob) el.touchKnob.style.transform = '';
  }

  function placeTouchStick(clientX, clientY) {
    if (!el.touchStick) return;
    el.touchStick.classList.add('active');
    var width = el.touchStick.offsetWidth || 96;
    var height = el.touchStick.offsetHeight || width;
    var margin = 8;
    var minX = width * 0.5 + margin;
    var minY = height * 0.5 + margin;
    var maxX = Math.max(minX, view.w - width * 0.5 - margin);
    var maxY = Math.max(minY, view.h - height * 0.5 - margin);
    el.touchStick.style.left = clamp(clientX, minX, maxX).toFixed(1) + 'px';
    el.touchStick.style.top = clamp(clientY, minY, maxY).toFixed(1) + 'px';
    el.touchStick.style.bottom = 'auto';
    el.touchStick.style.transform = 'translate(-50%, -50%)';
  }

  function updateTouchStick(event) {
    if (!game || !el.touchStick) return;
    var width = el.touchStick.offsetWidth || 96;
    var max = Math.max(28, width * 0.38);
    var dx = event.clientX - moveOrigin.x;
    var dy = event.clientY - moveOrigin.y;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len > max && len > 0.001) {
      dx = dx / len * max;
      dy = dy / len * max;
      len = max;
    }
    if (el.touchKnob) {
      el.touchKnob.style.transform = 'translate(' + dx.toFixed(1) + 'px, ' + dy.toFixed(1) + 'px)';
    }
    if (len < 6) {
      game.touch.x = 0;
      game.touch.y = 0;
    } else {
      game.touch.x = dx / max;
      game.touch.y = dy / max;
    }
    game.touch.active = true;
  }

  function bindTouchControls() {
    if (!el.moveZone) return;
    el.moveZone.addEventListener('pointerdown', function (event) {
      if (!game || mode !== 'playing') return;
      if (movePointerId !== null) return;
      if (event.button !== undefined && event.button > 0) return;
      event.preventDefault();
      audio.ensure();
      movePointerId = event.pointerId;
      moveOrigin.x = event.clientX;
      moveOrigin.y = event.clientY;
      game.pointer.active = false;
      game.touch.x = 0;
      game.touch.y = 0;
      game.touch.active = true;
      placeTouchStick(event.clientX, event.clientY);
      updateTouchStick(event);
      try { el.moveZone.setPointerCapture(event.pointerId); } catch (error) { /* optional */ }
    });

    el.moveZone.addEventListener('pointermove', function (event) {
      if (event.pointerId !== movePointerId) return;
      event.preventDefault();
      updateTouchStick(event);
    });

    function endTouch(event) {
      if (event && event.pointerId !== movePointerId) return;
      resetTouchStick();
    }
    el.moveZone.addEventListener('pointerup', endTouch);
    el.moveZone.addEventListener('pointercancel', endTouch);
    el.moveZone.addEventListener('lostpointercapture', endTouch);
    window.addEventListener('pointermove', function (event) {
      if (event.pointerId !== movePointerId) return;
      updateTouchStick(event);
    });
    window.addEventListener('pointerup', function (event) {
      if (event.pointerId === movePointerId) resetTouchStick();
    });
    window.addEventListener('blur', resetTouchStick);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) resetTouchStick();
    });
  }

  function bindResize() {
    window.addEventListener('resize', function () {
      resizeCanvas();
      if (game) {
        game.pointer.x = Math.min(game.pointer.x, view.w);
        game.pointer.y = Math.min(game.pointer.y, view.h);
      }
    });
    window.addEventListener('orientationchange', function () {
      window.setTimeout(resizeCanvas, 180);
    });
  }

  function bindFirstGesture() {
    function unlock() {
      audio.ensure();
    }
    window.addEventListener('pointerdown', unlock, { once: true, passive: true });
    window.addEventListener('keydown', unlock, { once: true });
  }

  /* ------------------------------------------------------------------ */
  /*  Main loop and boot                                                */
  /* ------------------------------------------------------------------ */

  function frame(now) {
    if (!lastFrame) lastFrame = now;
    var dt = (now - lastFrame) / 1000;
    lastFrame = now;
    if (!Number.isFinite(dt) || dt < 0) dt = 0;
    dt = Math.min(dt, 0.05);
    gameTime += dt;
    if (mode === 'playing' || mode === 'dying' || mode === 'outro') {
      update(dt);
    }
    render();
    window.requestAnimationFrame(frame);
  }

  function boot() {
    resizeCanvas();
    refreshSoundLabels();
    refreshHomeRecords();
    bindUIBasics();
    bindKeyboard();
    bindMouseAim();
    bindTouchControls();
    bindResize();
    bindFirstGesture();
    showHome();
    lastFrame = performance.now();
    window.requestAnimationFrame(frame);
  }

  boot();
})();
