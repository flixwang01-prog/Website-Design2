/* ==========================================================================
   CHRONOKEEP · 铸时纪 — Full Productivity Console Engine
   Design Language: 1 (32-bit Sunlit JRPG) + 6 (Pure Command UI)
                  + 12 (Dynamic Day-Cycle) + 16 (Game Juice & Combos)
                  + 18 (Cozy Living Pixel Sanctuary)
   ========================================================================== */

(function () {
  'use strict';

  const STORAGE_KEY = 'chronokeep_save_v1';
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const RANK_TITLES = [
    '晨星见习工匠',
    '齿轮时序学徒',
    '云海专注旅人',
    '浮空城筑梦师',
    '星象大时钟师',
    '传说级铸时大师'
  ];

  const XP_BY_RANK = { boss: 150, normal: 80, side: 45 };
  const RANK_LABEL = { boss: '★ 主线', normal: '◆ 常规', side: '○ 支线' };

  const SANCTUARY_MILESTONES = [
    { lv: 1, req: 0, name: '晨曦营地', desc: '悬崖篝火与初生苔藓，冒险正式启程' },
    { lv: 2, req: 2, name: '繁花草甸', desc: '岛上绽放像素野花，点亮温暖黄铜路灯' },
    { lv: 3, req: 4, name: '学者木屋', desc: '建起温暖灯火书屋，烟囱飘起悠然炊烟' },
    { lv: 4, req: 6, name: '齿轮风车与瀑布', desc: '黄铜风车缓缓转动，浮空瀑布倾泻云海' },
    { lv: 5, req: 9, name: '星辰水晶圣殿', desc: '天空水晶悬浮生辉，萤火与蝶群绕岛飞舞' }
  ];

  const SKY_META = {
    dawn: { tag: 'DAWN · 晨曦微光', whisper: '晨曦已至，岛上的花朵正在舒展。今天不用急着做完所有事，先挑一件最想推进的主线开始吧。' },
    noon: { tag: 'NOON · 晴昼暖阳', whisper: '阳光正盛，浮空岛的风车蓄满能量。挑一个 25 分钟专注结界，轻快拿下眼前的关键节点！' },
    dusk: { tag: 'DUSK · 暮光琥珀', whisper: '黄昏灯火亮起，适合整理思绪或收尾小任务。没做完的也别焦虑，随时可以温柔顺延到明天。' },
    night: { tag: 'NIGHT · 星夜圣殿', whisper: '星河渐起，岛上的篝火静静陪伴你。记得留出休息时间，好状态才是最强的生产力。' }
  };

  function createStarterState() {
    return {
      level: 3,
      xp: 140,
      combo: 2,
      streakDays: 5,
      dewdrops: 2,
      todayFocusMins: 50,
      graceShieldAvailable: 1,
      graceShieldUsedToday: false,
      skyMode: 'auto',
      sfxEnabled: true,
      weeklyMins: [45, 75, 30, 90, 60, 40, 50],
      selectedQuestId: 'q-1',
      quests: [
        {
          id: 'q-1',
          title: '完成新版本交互原型核心流程',
          rank: 'boss',
          mins: 50,
          tag: '设计',
          hour: 10,
          done: false,
          notes: '重点核对主指令菜单的键盘流反馈与移动端降级体验，保持节奏轻盈。',
          subtasks: [
            { id: 's-1', text: '梳理 3 个核心用户路径', done: true },
            { id: 's-2', text: '补齐空状态与成功态微动效', done: false },
            { id: 's-3', text: '导出可点击预览发给团队评审', done: false }
          ]
        },
        {
          id: 'q-2',
          title: '重构任务数据同步与本地缓存模块',
          rank: 'boss',
          mins: 50,
          tag: '开发',
          hour: 14,
          done: false,
          notes: '确保离线场景 0ms 响应，增加一键 JSON 导出备份能力。',
          subtasks: [
            { id: 's-4', text: '定义统一本地存档 Schema', done: true },
            { id: 's-5', text: '编写异常回退与导入校验', done: false }
          ]
        },
        {
          id: 'q-3',
          title: '整理本周产品更新日志与视觉截图',
          rank: 'normal',
          mins: 25,
          tag: '写作',
          hour: null,
          done: false,
          notes: '用轻松有温度的语气写 3 条核心变化即可，不必写成冗长报告。',
          subtasks: []
        },
        {
          id: 'q-4',
          title: '晨间 15 分钟清空收件箱与 PR 评论',
          rank: 'normal',
          mins: 15,
          tag: '开发',
          hour: 9,
          done: true,
          notes: '已回复 2 条关键 review，零遗留。',
          subtasks: []
        },
        {
          id: 'q-5',
          title: '冲一杯手冲咖啡并做 5 分钟肩颈拉伸',
          rank: 'side',
          mins: 15,
          tag: '生活',
          hour: null,
          done: true,
          notes: '照顾好身体，心流才能更持久。',
          subtasks: []
        }
      ]
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createStarterState();
      const parsed = JSON.parse(raw);
      return Object.assign(createStarterState(), parsed);
    } catch (_) {
      return createStarterState();
    }
  }

  let state = loadState();
  let activeRealm = 'quests';
  let activeFilter = 'all';
  let pickedPoolQuestId = null;

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function xpForNextLevel(lv) {
    return 150 + lv * 50;
  }

  function getSanctuaryStage(dewdrops) {
    let stage = SANCTUARY_MILESTONES[0];
    for (const m of SANCTUARY_MILESTONES) {
      if (dewdrops >= m.req) stage = m;
    }
    return stage;
  }

  function resolveCurrentSky() {
    if (state.skyMode && state.skyMode !== 'auto') return state.skyMode;
    const h = new Date().getHours();
    if (h >= 5 && h < 11) return 'dawn';
    if (h >= 11 && h < 17) return 'noon';
    if (h >= 17 && h < 21) return 'dusk';
    return 'night';
  }

  /* ========================================================================
     AUDIO ENGINE: 8-BIT SFX + PROCEDURAL AMBIENT SOUNDSCAPE MIXER
     ======================================================================== */
  const AudioEngine = {
    ctx: null,
    ambientGain: null,
    ambientVolume: 0.45,
    activeSounds: new Map(),

    ensure() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
        this.ambientGain = this.ctx.createGain();
        this.ambientGain.gain.value = this.ambientVolume * 0.28;
        this.ambientGain.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    },

    tone(freq, dur, type = 'square', vol = 0.04, delay = 0) {
      if (!state.sfxEnabled) return;
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(vol, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.015);
    },

    cursor() {
      this.tone(540, 0.04, 'square', 0.028, 0);
      this.tone(710, 0.035, 'square', 0.022, 0.03);
    },

    confirm() {
      this.tone(660, 0.055, 'square', 0.036, 0);
      this.tone(880, 0.095, 'square', 0.036, 0.055);
    },

    clear(combo) {
      const boost = Math.min(combo, 6) * 35;
      this.tone(523.25 + boost, 0.07, 'square', 0.045, 0);
      this.tone(659.25 + boost, 0.07, 'square', 0.045, 0.065);
      this.tone(783.99 + boost, 0.14, 'triangle', 0.06, 0.13);
    },

    levelup() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      notes.forEach((n, i) => {
        this.tone(n, i === 4 ? 0.3 : 0.1, 'square', 0.048, i * 0.095);
      });
    },

    shield() {
      this.tone(440, 0.15, 'triangle', 0.05, 0);
      this.tone(554.37, 0.18, 'triangle', 0.05, 0.08);
      this.tone(659.25, 0.24, 'triangle', 0.05, 0.16);
    },

    createNoiseBuffer(ctx) {
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.04 * white) / 1.04;
        lastOut = data[i];
      }
      return buf;
    },

    toggleAmbient(kind) {
      if (this.activeSounds.has(kind)) {
        const handle = this.activeSounds.get(kind);
        handle.stop();
        this.activeSounds.delete(kind);
        this.cursor();
        return false;
      }

      const ctx = this.ensure();
      if (!ctx) return false;

      if (kind === 'clock') {
        const interval = window.setInterval(() => {
          const now = ctx.currentTime;
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(1150, now);
          osc.frequency.exponentialRampToValueAtTime(320, now + 0.025);
          g.gain.setValueAtTime(0.18, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
          osc.connect(g);
          g.connect(this.ambientGain);
          osc.start(now);
          osc.stop(now + 0.035);
        }, 1000);
        this.activeSounds.set(kind, { stop: () => window.clearInterval(interval) });
        this.confirm();
        return true;
      }

      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx);
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      if (kind === 'rain') {
        filter.type = 'bandpass';
        filter.frequency.value = 1350;
        filter.Q.value = 0.7;
        gain.gain.value = 0.95;
      } else if (kind === 'hearth') {
        filter.type = 'lowpass';
        filter.frequency.value = 260;
        gain.gain.value = 1.4;
      } else {
        // wind
        filter.type = 'bandpass';
        filter.frequency.value = 460;
        filter.Q.value = 2.1;
        gain.gain.value = 0.85;
      }

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ambientGain);
      src.start();

      this.activeSounds.set(kind, {
        stop: () => {
          try { src.stop(); } catch (_) {}
          src.disconnect();
          filter.disconnect();
          gain.disconnect();
        }
      });
      this.confirm();
      return true;
    },

    setAmbientVolume(pct) {
      this.ambientVolume = Math.max(0, Math.min(1, pct / 100));
      if (this.ambientGain && this.ctx) {
        this.ambientGain.gain.setTargetAtTime(this.ambientVolume * 0.28, this.ctx.currentTime, 0.05);
      }
    }
  };

  /* ========================================================================
     GAME JUICE FX ENGINE (PILLAR #16: PARTICLES, POPUPS, SHAKE, TOASTS)
     ======================================================================== */
  const fxOverlay = document.getElementById('fx-overlay');
  const toastStack = document.getElementById('toast-stack');

  function showToast(msg, isLevelUp = false) {
    if (!toastStack) return;
    while (toastStack.children.length >= 2) {
      toastStack.firstElementChild.remove();
    }
    const el = document.createElement('div');
    el.className = isLevelUp ? 'rpg-toast rpg-toast--levelup' : 'rpg-toast';
    el.textContent = msg;
    toastStack.appendChild(el);
    window.setTimeout(() => el.remove(), isLevelUp ? 3600 : 2400);
  }

  function triggerJuice(x, y, xpGain, comboVal) {
    if (!fxOverlay) return;

    const px = typeof x === 'number' ? x : window.innerWidth * 0.5;
    const py = typeof y === 'number' ? y : window.innerHeight * 0.4;

    const pop = document.createElement('div');
    pop.className = 'fx-popup';
    pop.textContent = `+${xpGain} XP`;
    pop.style.left = `${px}px`;
    pop.style.top = `${py}px`;
    fxOverlay.appendChild(pop);
    window.setTimeout(() => pop.remove(), 1100);

    if (comboVal >= 2) {
      const cPop = document.createElement('div');
      cPop.className = 'fx-popup fx-popup--combo';
      cPop.textContent = `COMBO ×${comboVal}!`;
      cPop.style.left = `${px + 28}px`;
      cPop.style.top = `${py + 22}px`;
      fxOverlay.appendChild(cPop);
      window.setTimeout(() => cPop.remove(), 1100);
    }

    if (!prefersReducedMotion) {
      const colors = ['#f5c542', '#ffe285', '#6ce09d', '#4cc9f0', '#fbf5e6'];
      for (let i = 0; i < 12; i++) {
        const spark = document.createElement('div');
        spark.className = 'fx-spark';
        const angle = (Math.PI * 2 * i) / 12 + (Math.random() * 0.4 - 0.2);
        const dist = 28 + Math.random() * 44;
        spark.style.left = `${px}px`;
        spark.style.top = `${py}px`;
        spark.style.backgroundColor = colors[i % colors.length];
        spark.style.setProperty('--dx', `${Math.round(Math.cos(angle) * dist)}px`);
        spark.style.setProperty('--dy', `${Math.round(Math.sin(angle) * dist)}px`);
        fxOverlay.appendChild(spark);
        window.setTimeout(() => spark.remove(), 650);
      }

      document.body.classList.remove('is-juice-shake');
      void document.body.offsetWidth;
      document.body.classList.add('is-juice-shake');
      window.setTimeout(() => document.body.classList.remove('is-juice-shake'), 260);
    }
  }

  function grantXPAndGrowth(baseXP, originX, originY, withDewdrop = true) {
    const multiplier = 1 + Math.min(state.combo - 1, 4) * 0.15;
    const totalXP = Math.round(baseXP * multiplier);
    const prevStage = getSanctuaryStage(state.dewdrops).lv;

    state.xp += totalXP;
    if (withDewdrop) state.dewdrops += 1;

    let leveledUp = false;
    while (state.xp >= xpForNextLevel(state.level)) {
      state.xp -= xpForNextLevel(state.level);
      state.level += 1;
      leveledUp = true;
    }

    triggerJuice(originX, originY, totalXP, state.combo);

    if (leveledUp) {
      AudioEngine.levelup();
      const title = RANK_TITLES[Math.min(state.level - 1, RANK_TITLES.length - 1)];
      showToast(`★ LEVEL UP! 晋升 LV.${String(state.level).padStart(2, '0')} · ${title}`, true);
    } else {
      AudioEngine.clear(state.combo);
    }

    const nextStage = getSanctuaryStage(state.dewdrops);
    if (nextStage.lv > prevStage) {
      showToast(`✦ 浮空岛生态进化：解锁 LV.${nextStage.lv}「${nextStage.name}」！`, true);
    }

    saveState();
    renderAll();
  }

  /* ========================================================================
     LIVING 32-BIT PIXEL SANCTUARY CANVAS (PILLARS #1, #12, #18)
     ======================================================================== */
  const sanctuaryCanvas = document.getElementById('sanctuary-canvas');
  const sCtx = sanctuaryCanvas ? sanctuaryCanvas.getContext('2d') : null;
  let focusRunning = false;
  let animTick = 0;

  const SKY_PALETTES = {
    dawn:  ['#214166', '#3a668a', '#7ea1a8', '#e6b17a', '#f7d99c'],
    noon:  ['#1d5e94', '#2e80ba', '#58a9d6', '#8ecae6', '#d8f1fa'],
    dusk:  ['#2d2342', '#5b3349', '#a64d4b', '#e07a47', '#f7be6d'],
    night: ['#0b1224', '#111d36', '#192a4a', '#21385c', '#2d4a6e']
  };

  function px(x, y, w, h, color) {
    sCtx.fillStyle = color;
    sCtx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function drawSanctuaryFrame() {
    if (!sCtx) return;
    sCtx.imageSmoothingEnabled = false;
    const W = sanctuaryCanvas.width;   // 320
    const H = sanctuaryCanvas.height;  // 92
    const sky = resolveCurrentSky();
    const bands = SKY_PALETTES[sky];
    const stageLv = getSanctuaryStage(state.dewdrops).lv;
    const t = animTick;

    // 1. Multi-band pixel sky
    const bandH = Math.ceil(H / bands.length);
    bands.forEach((col, i) => px(0, i * bandH, W, bandH + 1, col));

    // Pixel dither seam between sky bands
    for (let i = 1; i < bands.length; i++) {
      const seamY = i * bandH;
      for (let x = 0; x < W; x += 4) {
        px(x + (i % 2) * 2, seamY - 1, 2, 1, bands[i]);
      }
    }

    // 2. Celestial body (Sun / Crescent Moon + Twinkling Stars)
    if (sky === 'night') {
      const stars = [
        [24, 12], [58, 8], [92, 18], [134, 9], [176, 15],
        [218, 10], [254, 20], [286, 11], [302, 26], [42, 26], [198, 28]
      ];
      stars.forEach(([sx, sy], idx) => {
        const bright = ((Math.floor(t / 14) + idx) % 3) !== 0;
        px(sx, sy, 1, 1, bright ? '#fbf5e6' : '#7ea8d6');
      });
      // Crescent Moon
      px(268, 14, 10, 10, '#f7e5a8');
      px(271, 13, 8, 8, bands[0]);
    } else if (sky === 'dawn') {
      px(44, 42, 16, 16, '#ffe49c');
      px(46, 44, 12, 12, '#fff5d1');
    } else if (sky === 'noon') {
      px(262, 14, 12, 12, '#ffe47a');
      px(264, 16, 8, 8, '#fff7cc');
    } else {
      // dusk sun near horizon
      px(248, 48, 18, 14, '#ff9852');
      px(251, 50, 12, 10, '#ffd478');
    }

    // 3. Distant misty mountain silhouette
    const mtnColor = sky === 'night' ? '#14223b' : sky === 'dusk' ? '#4a2b38' : sky === 'noon' ? '#3d7da1' : '#4a647a';
    for (let x = 0; x < W; x += 4) {
      const mh = 12 + Math.round(Math.sin(x * 0.032) * 7 + Math.cos(x * 0.017) * 5);
      px(x, H - mh, 4, mh, mtnColor);
    }

    // 4. Drifting pixel clouds
    const cloudCol = sky === 'night' ? '#243a5e' : sky === 'dusk' ? '#f0a070' : '#f7f1e3';
    const cloudShade = sky === 'night' ? '#1b2c4a' : sky === 'dusk' ? '#c96f55' : '#d6dfe8';
    [0, 118, 225].forEach((offset, idx) => {
      const cx = ((offset + Math.floor(t * (idx === 1 ? 0.14 : 0.22))) % (W + 46)) - 36;
      const cy = 12 + idx * 10;
      px(cx + 4, cy, 16, 5, cloudCol);
      px(cx, cy + 3, 24, 5, cloudCol);
      px(cx + 2, cy + 7, 20, 2, cloudShade);
    });

    // 5. Floating Clockwork Sanctuary Island (gently bobbing)
    const bob = Math.round(Math.sin(t * 0.07));
    const ix = 94;
    const iy = 54 + bob;

    // Island rocky underside
    px(ix + 10, iy + 10, 112, 7, '#6b5344');
    px(ix + 20, iy + 17, 92, 6, '#523e32');
    px(ix + 36, iy + 23, 58, 5, '#3d2d24');
    px(ix + 54, iy + 28, 22, 3, '#2b2019');
    // Rock highlights
    px(ix + 16, iy + 12, 16, 2, '#876b58');
    px(ix + 82, iy + 13, 20, 2, '#876b58');

    // Lush emerald turf top
    px(ix + 6, iy + 5, 120, 6, '#3b8c58');
    px(ix + 8, iy + 3, 116, 3, '#58b371');
    px(ix + 14, iy + 10, 4, 5, '#3b8c58'); // hanging vine
    px(ix + 114, iy + 10, 4, 6, '#3b8c58');

    // Stage 1 (LV.1+): Cozy Campfire + Tent + Traveler
    // Tent on left
    px(ix + 14, iy - 6, 16, 9, '#e6d3b1');
    px(ix + 16, iy - 9, 12, 3, '#d4b88c');
    px(ix + 20, iy - 1, 4, 4, '#2b2019');
    // Campfire flickering
    const flameH = (Math.floor(t / 6) % 2) ? 5 : 4;
    px(ix + 35, iy + 2, 7, 2, '#5c3c24');
    px(ix + 36, iy + 2 - flameH, 5, flameH, '#f5842c');
    px(ix + 37, iy + 3 - flameH, 3, flameH - 1, '#ffe270');

    // Pixel Traveler Hero beside campfire
    const heroX = ix + 48;
    const heroY = iy - 7;
    px(heroX + 1, heroY, 5, 2, '#2d7a78');      // hood
    px(heroX + 1, heroY + 2, 5, 3, '#f7c99a');  // face
    px(heroX, heroY + 5, 7, 4, '#3a9d8f');      // cloak
    px(heroX + 2, heroY + 5, 3, 3, '#f5c542');  // hourglass emblem
    px(heroX + 1, heroY + 9, 2, 2, '#4a3022');
    px(heroX + 4, heroY + 9, 2, 2, '#4a3022');

    // Focus Aura sparkles when timer is running!
    if (focusRunning) {
      for (let i = 0; i < 4; i++) {
        const sy = heroY - 2 - ((Math.floor(t / 3) + i * 4) % 14);
        const sx = heroX - 2 + i * 3;
        px(sx, sy, 2, 2, i % 2 === 0 ? '#ffe285' : '#6ce09d');
      }
    }

    // Stage 2 (LV.2+): Wildflowers & Brass Lantern Post
    if (stageLv >= 2) {
      const flowers = [
        [ix + 12, iy + 2, '#ffe07d'], [ix + 30, iy + 2, '#ff8577'],
        [ix + 60, iy + 2, '#ffe07d'], [ix + 104, iy + 2, '#79e0ff'],
        [ix + 116, iy + 2, '#ff8577']
      ];
      flowers.forEach(([fx, fy, fc]) => px(fx, fy, 2, 2, fc));
      // Warm lantern post
      px(ix + 64, iy - 8, 2, 11, '#5c4632');
      px(ix + 63, iy - 10, 4, 3, '#ffd966');
    }

    // Stage 3 (LV.3+): Cozy Scholar Cottage with glowing window & chimney smoke
    if (stageLv >= 3) {
      const hx = ix + 72;
      const hy = iy - 13;
      px(hx, hy + 5, 24, 11, '#d9c29c');     // wall
      px(hx - 2, hy + 2, 28, 4, '#9c4a32');  // roof
      px(hx + 2, hy - 1, 20, 3, '#b85b3f');
      px(hx + 18, hy - 4, 4, 6, '#6e4c3b');  // chimney
      // Glowing warm window & door
      px(hx + 4, hy + 8, 6, 5, '#ffd966');
      px(hx + 14, hy + 9, 5, 7, '#6b4226');
      // Animated chimney smoke puffs
      const smokeShift = Math.floor(t / 8) % 12;
      px(hx + 19, hy - 7 - smokeShift, 3, 2, 'rgba(247, 241, 227, 0.7)');
      px(hx + 21, hy - 11 - ((smokeShift + 5) % 12), 2, 2, 'rgba(247, 241, 227, 0.45)');
    }

    // Stage 4 (LV.4+): Brass Clockwork Windmill & Sparkling Waterfall
    if (stageLv >= 4) {
      // Windmill tower on right edge
      const wx = ix + 102;
      const wy = iy - 16;
      px(wx + 2, wy + 4, 10, 15, '#c4955e');
      px(wx + 3, wy + 1, 8, 4, '#8c5a12');
      // Animated spinning blades (4-frame stepped pixel rotation)
      const bladePhase = Math.floor(t / 10) % 2;
      const cx = wx + 7;
      const cy = wy + 6;
      if (bladePhase === 0) {
        px(cx - 8, cy, 17, 2, '#f5c542');
        px(cx, cy - 8, 2, 17, '#f5c542');
      } else {
        for (let d = -6; d <= 6; d += 2) {
          px(cx + d, cy + d, 2, 2, '#ffe07d');
          px(cx + d, cy - d, 2, 2, '#ffe07d');
        }
      }
      px(cx - 1, cy - 1, 3, 3, '#271b11');

      // Cascading cyan pixel waterfall off left-center cliff
      const wfX = ix + 94;
      const wfY = iy + 6;
      px(wfX, wfY, 7, H - wfY, '#4cc9f0');
      const foamOffset = Math.floor(t / 4) % 6;
      for (let y = wfY + foamOffset; y < H; y += 6) {
        px(wfX + 1, y, 2, 3, '#e8f9ff');
        px(wfX + 4, y + 2, 2, 2, '#a3ebff');
      }
    }

    // Stage 5 (LV.5+): Radiant Sky Crystal & Drifting Fireflies
    if (stageLv >= 5) {
      const cryY = iy - 28 + Math.round(Math.sin(t * 0.12) * 2);
      px(ix + 82, cryY, 4, 10, '#4cc9f0');
      px(ix + 80, cryY + 2, 8, 6, '#9ae6ff');
      px(ix + 83, cryY + 3, 2, 4, '#ffffff');
    }

    // Gentle fireflies at dusk/night OR butterflies at stage >= 3
    if (sky === 'night' || sky === 'dusk' || stageLv >= 3) {
      const count = stageLv >= 5 ? 9 : 5;
      for (let i = 0; i < count; i++) {
        const fx = ix - 20 + ((i * 37 + Math.floor(t * 0.35)) % 175);
        const fy = 26 + ((i * 19) % 34) + Math.round(Math.sin(t * 0.08 + i) * 3);
        const col = sky === 'night' || sky === 'dusk' ? '#ffe07d' : '#a8f0c6';
        px(fx, fy, 2, 2, col);
      }
    }
  }

  function startSanctuaryLoop() {
    if (!sCtx) return;
    drawSanctuaryFrame();
    if (!prefersReducedMotion) {
      window.setInterval(() => {
        animTick += 1;
        drawSanctuaryFrame();
      }, 95);
    }
  }

  /* ========================================================================
     FOCUS TIMER ENGINE (REALM 03 + SIDEBAR SYNC)
     ======================================================================== */
  let focusPresetMins = 25;
  let focusSecondsLeft = focusPresetMins * 60;
  let focusInterval = null;

  function formatMMSS(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function updateFocusDisplays() {
    const formatted = formatMMSS(focusSecondsLeft);
    const pct = Math.max(0, Math.round((focusSecondsLeft / (focusPresetMins * 60)) * 100));

    const big = document.getElementById('focus-timer-big');
    const side = document.getElementById('side-timer-readout');
    const fill = document.getElementById('focus-progress-fill');
    const dial = document.getElementById('focus-dial-box');
    const phase = document.getElementById('focus-phase-tag');
    const startBtn = document.getElementById('btn-focus-start');
    const sideToggle = document.getElementById('btn-side-timer-toggle');
    const navBadge = document.getElementById('nav-focus-badge');

    if (big) big.textContent = formatted;
    if (side) side.textContent = formatted;
    if (fill) fill.style.width = `${pct}%`;
    if (dial) dial.classList.toggle('is-running', focusRunning);
    if (phase) phase.textContent = focusRunning ? 'ACTIVE · 心流结界展开中' : 'READY · 结界待启';
    if (startBtn) startBtn.textContent = focusRunning ? '❚❚ 暂停结界' : '▶ 启动专注结界';
    if (sideToggle) sideToggle.textContent = focusRunning ? '❚❚ 暂停' : '▶ 开启结界';
    if (navBadge) navBadge.textContent = focusRunning ? formatted : 'IDLE';

    document.title = focusRunning ? `[${formatted}] 铸时纪 CHRONOKEEP` : '铸时纪 CHRONOKEEP — 像素专注工作台';
  }

  function completeFocusSession() {
    stopFocusTimer();
    const earnedMins = focusPresetMins;
    state.todayFocusMins += earnedMins;
    state.weeklyMins[6] = (state.weeklyMins[6] || 0) + earnedMins;
    state.combo = Math.min(state.combo + 1, 9);

    const xpEarned = focusPresetMins === 5 ? 40 : Math.round(focusPresetMins * 4.5);
    focusSecondsLeft = focusPresetMins * 60;
    updateFocusDisplays();

    grantXPAndGrowth(xpEarned, window.innerWidth * 0.52, window.innerHeight * 0.42, true);
    showToast(`✦ 专注结界凯旋！累计 +${earnedMins} 分钟，浮空岛收获 1 颗生态晨露。`);
  }

  function startFocusTimer() {
    if (focusRunning) return;
    focusRunning = true;
    AudioEngine.confirm();
    updateFocusDisplays();
    focusInterval = window.setInterval(() => {
      focusSecondsLeft -= 1;
      if (focusSecondsLeft <= 0) {
        completeFocusSession();
      } else {
        updateFocusDisplays();
      }
    }, 1000);
  }

  function stopFocusTimer() {
    focusRunning = false;
    if (focusInterval) {
      window.clearInterval(focusInterval);
      focusInterval = null;
    }
    updateFocusDisplays();
  }

  function toggleFocusTimer() {
    if (focusRunning) {
      stopFocusTimer();
      AudioEngine.cursor();
    } else {
      startFocusTimer();
    }
  }

  function setFocusPreset(mins) {
    stopFocusTimer();
    focusPresetMins = mins;
    focusSecondsLeft = mins * 60;
    document.querySelectorAll('.focus-presets .filter-chip').forEach((btn) => {
      btn.classList.toggle('is-active', Number(btn.dataset.preset) === mins);
    });
    const rewardNote = document.getElementById('focus-reward-note');
    if (rewardNote) {
      rewardNote.textContent =
        mins === 5
          ? '篝火小憩 5 分钟：喝口水、远眺窗外，完成可获 +40 XP'
          : `完成本轮 ${mins} 分钟结界可获 +${Math.round(mins * 4.5)} XP 与 1 颗生态晨露，驱动浮空岛生长`;
    }
    AudioEngine.cursor();
    updateFocusDisplays();
  }

  /* ========================================================================
     UI RENDERERS FOR ALL 4 REALMS + HUD
     ======================================================================== */
  function applySkyTheme() {
    const sky = resolveCurrentSky();
    document.documentElement.setAttribute('data-sky', sky);

    document.querySelectorAll('.sky-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.skyMode === state.skyMode);
    });

    const skyTag = document.getElementById('sanctuary-sky-tag');
    const whisper = document.getElementById('companion-whisper');
    if (skyTag) skyTag.textContent = SKY_META[sky].tag;
    if (whisper && !focusRunning) {
      whisper.textContent = SKY_META[sky].whisper;
    }
    drawSanctuaryFrame();
  }

  function renderHUD() {
    const needXP = xpForNextLevel(state.level);
    const pct = Math.min(100, Math.round((state.xp / needXP) * 100));
    const rankTitle = RANK_TITLES[Math.min(state.level - 1, RANK_TITLES.length - 1)];
    const stage = getSanctuaryStage(state.dewdrops);

    const lvBadge = document.getElementById('hud-level-badge');
    const rankEl = document.getElementById('hud-rank-title');
    const xpNums = document.getElementById('hud-xp-nums');
    const xpFill = document.getElementById('hud-xp-fill');
    const comboVal = document.getElementById('hud-combo-val');
    const comboChip = document.getElementById('hud-combo-chip');
    const shieldVal = document.getElementById('hud-shield-val');
    const stageTag = document.getElementById('sanctuary-stage-tag');
    const navSanctuaryLv = document.getElementById('nav-sanctuary-lv');

    if (lvBadge) lvBadge.textContent = `LV.${String(state.level).padStart(2, '0')}`;
    if (rankEl) rankEl.textContent = rankTitle;
    if (xpNums) xpNums.textContent = `${state.xp} / ${needXP} XP`;
    if (xpFill) xpFill.style.width = `${pct}%`;
    if (comboVal) comboVal.textContent = `×${state.combo}`;
    if (comboChip) comboChip.classList.toggle('is-hot', state.combo >= 2);
    if (shieldVal) shieldVal.textContent = `${state.graceShieldAvailable}/1`;
    if (stageTag) stageTag.textContent = `生态 LV.${stage.lv} · ${stage.name}`;
    if (navSanctuaryLv) navSanctuaryLv.textContent = `LV.${stage.lv}`;

    const doneCount = state.quests.filter((q) => q.done).length;
    const totalCount = state.quests.length;
    const activeCount = totalCount - doneCount;
    const scheduledCount = state.quests.filter((q) => !q.done && q.hour !== null && q.hour !== '').length;

    const mDone = document.getElementById('metric-done-today');
    const mMins = document.getElementById('metric-focus-mins');
    const mStreak = document.getElementById('metric-streak-days');
    const navQ = document.getElementById('nav-count-quests');
    const navT = document.getElementById('nav-count-timeline');

    if (mDone) mDone.textContent = `${doneCount} / ${totalCount}`;
    if (mMins) mMins.textContent = `${state.todayFocusMins}m`;
    if (mStreak) mStreak.textContent = `${state.streakDays} 天`;
    if (navQ) navQ.textContent = String(activeCount);
    if (navT) navT.textContent = String(scheduledCount);

    const sfxText = document.getElementById('sfx-state-text');
    const sfxBtn = document.getElementById('btn-sfx');
    if (sfxText) sfxText.textContent = state.sfxEnabled ? 'ON' : 'OFF';
    if (sfxBtn) sfxBtn.setAttribute('aria-pressed', String(state.sfxEnabled));
  }

  function getFilteredQuests() {
    return state.quests.filter((q) => {
      if (activeFilter === 'active') return !q.done;
      if (activeFilter === 'done') return q.done;
      if (activeFilter === 'boss') return q.rank === 'boss' && !q.done;
      return true;
    });
  }

  function renderQuests() {
    const listEl = document.getElementById('quest-list');
    if (!listEl) return;

    const visible = getFilteredQuests();
    if (!visible.some((q) => q.id === state.selectedQuestId)) {
      state.selectedQuestId = visible[0] ? visible[0].id : (state.quests[0] ? state.quests[0].id : null);
    }

    if (visible.length === 0) {
      listEl.innerHTML = `<div class="rpg-frame empty-quest-box">当前筛选下没有待办关卡。享受片刻宁静，或在上方锻造一个新目标吧 ✦</div>`;
    } else {
      listEl.innerHTML = visible
        .map((q) => {
          const isSel = q.id === state.selectedQuestId;
          const subDone = (q.subtasks || []).filter((s) => s.done).length;
          const subTotal = (q.subtasks || []).length;
          const hourBadge = q.hour ? `<span>◷ ${String(q.hour).padStart(2, '0')}:00</span>` : '';
          const subBadge = subTotal > 0 ? `<span>▸ 子步骤 ${subDone}/${subTotal}</span>` : '';
          return `
            <div class="quest-row ${isSel ? 'is-selected' : ''} ${q.done ? 'is-done' : ''}" data-qid="${q.id}" role="option" aria-selected="${isSel}">
              <button type="button" class="quest-check-btn" data-toggle-qid="${q.id}" aria-label="${q.done ? '取消完成' : '完成任务'} ${escapeHTML(q.title)}">✓</button>
              <div class="quest-row-main">
                <div class="quest-row-top">
                  <span class="rank-tag rank-tag--${q.rank}">${RANK_LABEL[q.rank]}</span>
                  <span class="quest-row-title">${escapeHTML(q.title)}</span>
                </div>
                <div class="quest-row-meta">
                  <span>#${escapeHTML(q.tag)}</span>
                  <span>⏱ ${q.mins}m</span>
                  ${hourBadge}
                  ${subBadge}
                </div>
              </div>
              <span class="quest-xp-reward">+${XP_BY_RANK[q.rank]} XP</span>
            </div>
          `;
        })
        .join('');
    }

    renderQuestInspector();
    renderFocusQuestSelect();
  }

  function renderQuestInspector() {
    const q = state.quests.find((item) => item.id === state.selectedQuestId);
    const pill = document.getElementById('insp-rank-pill');
    const title = document.getElementById('insp-title');
    const metaRow = document.getElementById('insp-meta-row');
    const subCount = document.getElementById('insp-sub-count');
    const subList = document.getElementById('insp-subtask-list');
    const notesEl = document.getElementById('input-quest-notes');
    const completeBtn = document.getElementById('btn-insp-complete');

    if (!q) {
      if (title) title.textContent = '暂无选中的任务卷轴';
      if (metaRow) metaRow.innerHTML = '';
      if (subList) subList.innerHTML = '';
      if (notesEl) notesEl.value = '';
      return;
    }

    if (pill) pill.textContent = `${RANK_LABEL[q.rank]} · +${XP_BY_RANK[q.rank]} XP`;
    if (title) title.textContent = q.title;
    if (metaRow) {
      metaRow.innerHTML = `
        <span class="insp-meta-chip">领域：${escapeHTML(q.tag)}</span>
        <span class="insp-meta-chip">耗时：${q.mins} 分钟</span>
        <span class="insp-meta-chip">排期：${q.hour ? `${String(q.hour).padStart(2, '0')}:00` : '未排期'}</span>
        <span class="insp-meta-chip">状态：${q.done ? '已通关 ✓' : '推进中'}</span>
      `;
    }

    const subs = q.subtasks || [];
    const doneSubs = subs.filter((s) => s.done).length;
    if (subCount) subCount.textContent = `${doneSubs}/${subs.length}`;
    if (subList) {
      if (subs.length === 0) {
        subList.innerHTML = `<li class="subtask-item"><span>尚无子步骤 — 点击右上角「✦ 拆解子步骤」可一键生成</span></li>`;
      } else {
        subList.innerHTML = subs
          .map(
            (s) => `
              <li class="subtask-item ${s.done ? 'is-done' : ''}">
                <input type="checkbox" data-sub-id="${s.id}" ${s.done ? 'checked' : ''}>
                <span>${escapeHTML(s.text)}</span>
              </li>
            `
          )
          .join('');
      }
    }

    if (notesEl && document.activeElement !== notesEl) {
      notesEl.value = q.notes || '';
    }
    if (completeBtn) {
      completeBtn.textContent = q.done ? '↻ 恢复待办' : '✓ 标记通关';
    }
  }

  function renderTimeline() {
    const poolEl = document.getElementById('unscheduled-pool-list');
    const slotsEl = document.getElementById('hour-slots');
    const loadEl = document.getElementById('timeline-load-summary');
    if (!poolEl || !slotsEl) return;

    const unscheduled = state.quests.filter((q) => !q.done && !q.hour);
    if (unscheduled.length === 0) {
      poolEl.innerHTML = `<p class="pool-hint">太棒了，所有进行中的任务都已安排好档期！</p>`;
    } else {
      poolEl.innerHTML = unscheduled
        .map(
          (q) => `
            <button type="button" class="pool-card ${pickedPoolQuestId === q.id ? 'is-picked' : ''}" data-pick-qid="${q.id}">
              <span class="pool-card-title">${RANK_LABEL[q.rank]} ${escapeHTML(q.title)}</span>
              <span class="pool-card-sub">#${escapeHTML(q.tag)} · 预计 ${q.mins}m</span>
            </button>
          `
        )
        .join('');
    }

    const nowHour = new Date().getHours();
    let totalScheduledMins = 0;
    const rows = [];
    for (let h = 8; h <= 22; h++) {
      const occupant = state.quests.find((q) => Number(q.hour) === h && !q.done);
      if (occupant) totalScheduledMins += occupant.mins;

      rows.push(`
        <div class="hour-row ${h === nowHour ? 'is-now' : ''}">
          <div class="hour-label">${String(h).padStart(2, '0')}:00</div>
          <div class="hour-slot-cell ${occupant ? 'is-filled' : ''}" data-hour="${h}">
            ${
              occupant
                ? `<div class="slot-quest-info">
                     <span class="rank-tag rank-tag--${occupant.rank}">${RANK_LABEL[occupant.rank]}</span>
                     <span class="slot-quest-name">${escapeHTML(occupant.title)} (${occupant.mins}m)</span>
                   </div>
                   <div class="slot-quest-actions">
                     <button type="button" class="px-btn px-btn--gold px-btn--xs" data-focus-qid="${occupant.id}">⚔ 专注</button>
                     <button type="button" class="px-btn px-btn--slate px-btn--xs" data-unsched-qid="${occupant.id}">移除</button>
                   </div>`
                : `<span class="slot-empty-hint">${pickedPoolQuestId ? '▶ 点击将选中任务排入此时段' : '空闲时段'}</span>`
            }
          </div>
        </div>
      `);
    }
    slotsEl.innerHTML = rows.join('');

    if (loadEl) {
      const pace = totalScheduledMins > 300 ? '今日较满 · 记得留白' : '节奏从容';
      loadEl.textContent = `已排期 ${totalScheduledMins} 分钟 · ${pace}`;
    }
  }

  function renderFocusQuestSelect() {
    const sel = document.getElementById('select-focus-quest');
    const sideQuest = document.getElementById('side-focus-quest');
    if (!sel) return;

    const currentVal = sel.value || state.selectedQuestId || '';
    const actives = state.quests.filter((q) => !q.done);
    const options = [`<option value="">自由专注模式（不绑定特定任务）</option>`].concat(
      actives.map((q) => `<option value="${q.id}">${RANK_LABEL[q.rank]} ${escapeHTML(q.title)} (${q.mins}m)</option>`)
    );
    sel.innerHTML = options.join('');
    if (actives.some((q) => q.id === currentVal)) {
      sel.value = currentVal;
    }

    const bound = actives.find((q) => q.id === sel.value);
    if (sideQuest) {
      sideQuest.textContent = bound ? `正在攻略：${bound.title}` : '未绑定任务 · 自由专注模式';
    }
  }

  function renderSanctuaryRealm() {
    const dewEl = document.getElementById('sanctuary-total-dewdrops');
    const listEl = document.getElementById('milestone-list');
    const shieldPill = document.getElementById('shield-status-pill');
    const shieldNum = document.getElementById('shield-streak-num');
    const useShieldBtn = document.getElementById('btn-use-shield');
    const heatmapEl = document.getElementById('heatmap-bars');

    if (dewEl) dewEl.textContent = `已收集 ${state.dewdrops} 颗生态晨露`;
    if (listEl) {
      listEl.innerHTML = SANCTUARY_MILESTONES.map((m) => {
        const unlocked = state.dewdrops >= m.req;
        return `
          <li class="milestone-item ${unlocked ? 'is-unlocked' : ''}">
            <span class="milestone-lv">LV.${m.lv}</span>
            <div>
              <span class="milestone-name">${m.name}</span>
              <span class="milestone-req">${m.desc}</span>
            </div>
            <span class="milestone-badge">${unlocked ? '已解锁 ✓' : `需 ${m.req} 晨露`}</span>
          </li>
        `;
      }).join('');
    }

    if (shieldPill) {
      shieldPill.textContent = state.graceShieldUsedToday
        ? '今日已守护 ✓'
        : state.graceShieldAvailable > 0
          ? '护盾就绪'
          : '下周一自动恢复';
    }
    if (shieldNum) shieldNum.textContent = `${state.streakDays} 天`;
    if (useShieldBtn) {
      useShieldBtn.disabled = state.graceShieldUsedToday || state.graceShieldAvailable <= 0;
      useShieldBtn.textContent = state.graceShieldUsedToday ? '✓ 今日连击已被温柔守护' : '❖ 启用今日休息护盾';
    }

    if (heatmapEl) {
      const days = ['六天前', '五天前', '四天前', '三天前', '前天', '昨天', '今天'];
      const maxVal = Math.max(90, ...state.weeklyMins);
      heatmapEl.innerHTML = state.weeklyMins
        .map((mins, idx) => {
          const pct = Math.max(8, Math.round((mins / maxVal) * 100));
          return `
            <div class="heat-col ${idx === 6 ? 'is-today' : ''}">
              <span class="heat-mins">${mins}m</span>
              <div class="heat-bar-track">
                <div class="heat-bar-fill" style="height: ${pct}%;"></div>
              </div>
              <span class="heat-day">${days[idx]}</span>
            </div>
          `;
        })
        .join('');
    }
  }

  function renderAll() {
    applySkyTheme();
    renderHUD();
    renderQuests();
    renderTimeline();
    renderSanctuaryRealm();
    updateFocusDisplays();
  }

  /* ========================================================================
     REALM SWITCHING & QUEST ACTIONS
     ======================================================================== */
  function switchRealm(realmName) {
    activeRealm = realmName;
    document.querySelectorAll('.cmd-nav-btn').forEach((btn) => {
      const on = btn.dataset.realm === realmName;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', String(on));
    });
    document.querySelectorAll('.realm-panel').forEach((panel) => {
      panel.hidden = panel.id !== `realm-${realmName}`;
    });
    AudioEngine.cursor();
  }

  function toggleQuestComplete(qid, clickEvent) {
    const q = state.quests.find((item) => item.id === qid);
    if (!q) return;
    q.done = !q.done;

    if (q.done) {
      state.combo = Math.min(state.combo + 1, 9);
      const rect = clickEvent && clickEvent.target ? clickEvent.target.getBoundingClientRect() : null;
      const x = rect ? rect.left + rect.width / 2 : window.innerWidth * 0.45;
      const y = rect ? rect.top : window.innerHeight * 0.45;
      grantXPAndGrowth(XP_BY_RANK[q.rank], x, y, true);

      const row = document.querySelector(`.quest-row[data-qid="${qid}"]`);
      if (row) row.classList.add('is-just-cleared');
    } else {
      AudioEngine.cursor();
      saveState();
      renderAll();
    }
  }

  function smartSplitQuest(qid) {
    const q = state.quests.find((item) => item.id === qid);
    if (!q) return;
    const templates = {
      开发: ['梳理接口边界与最小可行改动', '完成核心逻辑编写并自测边界情况', '清理冗余代码并提交清晰记录'],
      设计: ['收集 3 个参考灵感并明确视觉焦点', '搭出低保真结构并验证层级对比', '打磨关键交互细节与收尾导出'],
      写作: ['用 3 分钟列出一级提纲与核心论点', '快速写完初稿，先不纠结措辞', '通读一遍删掉冗余句子并定稿'],
      生活: ['准备所需物品并减少第一步阻力', '投入 10 分钟专注享受过程', '完成后给自己一个小奖励']
    };
    const steps = templates[q.tag] || templates['开发'];
    q.subtasks = q.subtasks || [];
    steps.forEach((text, i) => {
      q.subtasks.push({ id: `sub-${Date.now()}-${i}`, text, done: false });
    });
    AudioEngine.confirm();
    saveState();
    renderQuests();
    showToast(`✦ 已将「${q.title}」拆解为 3 个可立即启动的微步骤！`);
  }

  function launchQuestFocus(qid) {
    const q = state.quests.find((item) => item.id === qid);
    if (!q) return;
    state.selectedQuestId = qid;
    switchRealm('focus');
    renderFocusQuestSelect();
    const sel = document.getElementById('select-focus-quest');
    if (sel) sel.value = qid;
    renderFocusQuestSelect();
    if ([25, 50, 90].includes(q.mins)) {
      setFocusPreset(q.mins);
    }
    startFocusTimer();
  }

  /* ========================================================================
     GLOBAL JRPG COMMAND PALETTE (PILLAR #6)
     ======================================================================== */
  const paletteBackdrop = document.getElementById('palette-backdrop');
  const paletteInput = document.getElementById('palette-input');
  const paletteList = document.getElementById('palette-list');
  let paletteIndex = 0;
  let currentPaletteItems = [];

  function buildPaletteCommands(query) {
    const q = query.trim().toLowerCase();
    const base = [
      { label: '切换到 01 · 今日关卡', cat: 'REALM', run: () => switchRealm('quests') },
      { label: '切换到 02 · 时间轴排期', cat: 'REALM', run: () => switchRealm('timeline') },
      { label: '切换到 03 · 专注结界', cat: 'REALM', run: () => switchRealm('focus') },
      { label: '切换到 04 · 生态与复盘', cat: 'REALM', run: () => switchRealm('sanctuary') },
      { label: '锻造一个新任务关卡 (N)', cat: 'ACTION', run: () => { switchRealm('quests'); document.getElementById('input-quest-title')?.focus(); } },
      { label: focusRunning ? '暂停当前专注结界' : '立即开启专注结界 (Space)', cat: 'FOCUS', run: () => toggleFocusTimer() },
      { label: '天色切换：晨曦微光 (DAWN)', cat: 'SKY', run: () => setSkyMode('dawn') },
      { label: '天色切换：晴昼暖阳 (NOON)', cat: 'SKY', run: () => setSkyMode('noon') },
      { label: '天色切换：暮光琥珀 (DUSK)', cat: 'SKY', run: () => setSkyMode('dusk') },
      { label: '天色切换：星夜圣殿 (NIGHT)', cat: 'SKY', run: () => setSkyMode('night') },
      { label: '天色切换：自动跟随现实时间', cat: 'SKY', run: () => setSkyMode('auto') },
      { label: '开启/关闭「雨夜工坊」白噪音', cat: 'AUDIO', run: () => toggleAmbientCard('rain') },
      { label: '开启/关闭「壁炉暖火」白噪音', cat: 'AUDIO', run: () => toggleAmbientCard('hearth') },
      { label: '执行「晚间清空顺延」温柔收尾', cat: 'COZY', run: () => runEveningClear() },
      { label: '导出本地 JSON 存档备份', cat: 'SAVE', run: () => exportSaveJSON() }
    ];

    const questItems = state.quests.map((item) => ({
      label: `${item.done ? '✓' : '▸'} 选中任务：${item.title}`,
      cat: 'QUEST',
      run: () => {
        state.selectedQuestId = item.id;
        switchRealm('quests');
        renderQuests();
      }
    }));

    const combined = [...base, ...questItems];
    if (!q) return combined.slice(0, 10);
    return combined.filter((item) => item.label.toLowerCase().includes(q) || item.cat.toLowerCase().includes(q)).slice(0, 10);
  }

  function renderPalette() {
    if (!paletteList) return;
    currentPaletteItems = buildPaletteCommands(paletteInput ? paletteInput.value : '');
    if (paletteIndex >= currentPaletteItems.length) paletteIndex = 0;

    paletteList.innerHTML = currentPaletteItems
      .map(
        (item, idx) => `
          <li class="palette-item ${idx === paletteIndex ? 'is-active' : ''}" data-pidx="${idx}" role="option" aria-selected="${idx === paletteIndex}">
            <span class="p-cursor" aria-hidden="true">▶</span>
            <span>${escapeHTML(item.label)}</span>
            <span class="p-cat">${item.cat}</span>
          </li>
        `
      )
      .join('');
  }

  function openPalette() {
    if (!paletteBackdrop) return;
    paletteBackdrop.hidden = false;
    paletteIndex = 0;
    if (paletteInput) {
      paletteInput.value = '';
      paletteInput.focus();
    }
    renderPalette();
    AudioEngine.cursor();
  }

  function closePalette() {
    if (!paletteBackdrop) return;
    paletteBackdrop.hidden = true;
  }

  function setSkyMode(mode) {
    state.skyMode = mode;
    saveState();
    applySkyTheme();
    AudioEngine.cursor();
  }

  function toggleAmbientCard(kind) {
    const isOn = AudioEngine.toggleAmbient(kind);
    const btn = document.querySelector(`.sound-card[data-sound="${kind}"]`);
    if (btn) {
      btn.classList.toggle('is-on', isOn);
      btn.setAttribute('aria-pressed', String(isOn));
      const st = btn.querySelector('.sound-state');
      if (st) st.textContent = isOn ? 'ON' : 'OFF';
    }
  }

  function runEveningClear() {
    let deferred = 0;
    state.quests.forEach((q) => {
      if (!q.done && q.hour) {
        q.hour = null;
        deferred += 1;
      }
    });
    saveState();
    renderAll();
    AudioEngine.shield();
    showToast(
      deferred > 0
        ? `☽ 晚间清空完成：已将 ${deferred} 项未完成档期优雅顺延至明日，好好休息吧！`
        : '☽ 今晚没有积压档期，祝你拥有一夜好眠！'
    );
  }

  function exportSaveJSON() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chronokeep-save-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    AudioEngine.confirm();
    showToast('✦ 本地存档 JSON 已导出，数据 100% 归你所有。');
  }

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ========================================================================
     EVENT BINDINGS
     ======================================================================== */
  // Realm nav tabs
  document.querySelectorAll('.cmd-nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchRealm(btn.dataset.realm));
  });

  // Sky switcher buttons
  document.querySelectorAll('.sky-btn').forEach((btn) => {
    btn.addEventListener('click', () => setSkyMode(btn.dataset.skyMode));
  });

  // SFX toggle
  document.getElementById('btn-sfx')?.addEventListener('click', () => {
    state.sfxEnabled = !state.sfxEnabled;
    saveState();
    renderHUD();
    if (state.sfxEnabled) AudioEngine.confirm();
  });

  // HUD Shield button jumps to Sanctuary realm
  document.getElementById('btn-hud-shield')?.addEventListener('click', () => switchRealm('sanctuary'));

  // Command palette controls
  document.getElementById('btn-open-palette')?.addEventListener('click', openPalette);
  paletteBackdrop?.addEventListener('click', (e) => {
    if (e.target === paletteBackdrop) closePalette();
  });
  paletteInput?.addEventListener('input', () => {
    paletteIndex = 0;
    renderPalette();
  });
  paletteInput?.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      paletteIndex = (paletteIndex + 1) % Math.max(1, currentPaletteItems.length);
      renderPalette();
      AudioEngine.cursor();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      paletteIndex = (paletteIndex - 1 + currentPaletteItems.length) % Math.max(1, currentPaletteItems.length);
      renderPalette();
      AudioEngine.cursor();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const chosen = currentPaletteItems[paletteIndex];
      closePalette();
      if (chosen) chosen.run();
    } else if (e.key === 'Escape') {
      closePalette();
    }
  });
  paletteList?.addEventListener('click', (e) => {
    const li = e.target.closest('.palette-item');
    if (!li) return;
    const chosen = currentPaletteItems[Number(li.dataset.pidx)];
    closePalette();
    if (chosen) chosen.run();
  });

  // Quest Filters
  document.querySelectorAll('.quest-filters .filter-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeFilter = btn.dataset.filter;
      document.querySelectorAll('.quest-filters .filter-chip').forEach((b) => b.classList.toggle('is-active', b === btn));
      AudioEngine.cursor();
      renderQuests();
    });
  });

  // Forge New Quest
  document.getElementById('forge-quest-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('input-quest-title');
    const title = input ? input.value.trim() : '';
    if (!title) {
      input?.focus();
      return;
    }
    const rank = document.getElementById('select-quest-rank')?.value || 'normal';
    const mins = Number(document.getElementById('select-quest-mins')?.value || 25);
    const tag = document.getElementById('select-quest-tag')?.value || '开发';
    const hourRaw = document.getElementById('select-quest-hour')?.value;
    const hour = hourRaw ? Number(hourRaw) : null;

    const newQuest = {
      id: `q-${Date.now()}`,
      title,
      rank,
      mins,
      tag,
      hour,
      done: false,
      notes: '',
      subtasks: []
    };

    state.quests.unshift(newQuest);
    state.selectedQuestId = newQuest.id;
    if (input) input.value = '';
    AudioEngine.confirm();
    saveState();
    renderAll();
    showToast(`✦ 已锻造新关卡：「${title}」`);
  });

  // Quest List interactions
  document.getElementById('quest-list')?.addEventListener('click', (e) => {
    const checkBtn = e.target.closest('[data-toggle-qid]');
    if (checkBtn) {
      e.stopPropagation();
      toggleQuestComplete(checkBtn.dataset.toggleQid, e);
      return;
    }
    const row = e.target.closest('.quest-row');
    if (row) {
      state.selectedQuestId = row.dataset.qid;
      AudioEngine.cursor();
      saveState();
      renderQuests();
    }
  });

  // Inspector actions
  document.getElementById('btn-insp-focus')?.addEventListener('click', () => {
    if (state.selectedQuestId) launchQuestFocus(state.selectedQuestId);
  });
  document.getElementById('btn-insp-split')?.addEventListener('click', () => {
    if (state.selectedQuestId) smartSplitQuest(state.selectedQuestId);
  });
  document.getElementById('btn-insp-complete')?.addEventListener('click', (e) => {
    if (state.selectedQuestId) toggleQuestComplete(state.selectedQuestId, e);
  });
  document.getElementById('btn-insp-delete')?.addEventListener('click', () => {
    if (!state.selectedQuestId) return;
    state.quests = state.quests.filter((q) => q.id !== state.selectedQuestId);
    state.selectedQuestId = state.quests[0] ? state.quests[0].id : null;
    AudioEngine.cursor();
    saveState();
    renderAll();
  });

  document.getElementById('insp-subtask-list')?.addEventListener('change', (e) => {
    const cb = e.target.closest('input[data-sub-id]');
    if (!cb) return;
    const q = state.quests.find((item) => item.id === state.selectedQuestId);
    if (!q) return;
    const sub = (q.subtasks || []).find((s) => s.id === cb.dataset.subId);
    if (sub) {
      sub.done = cb.checked;
      if (sub.done) {
        AudioEngine.confirm();
        const rect = cb.getBoundingClientRect();
        grantXPAndGrowth(20, rect.left + 10, rect.top, false);
      } else {
        saveState();
        renderQuests();
      }
    }
  });

  document.getElementById('subtask-add-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const inp = document.getElementById('input-subtask');
    const txt = inp ? inp.value.trim() : '';
    const q = state.quests.find((item) => item.id === state.selectedQuestId);
    if (!txt || !q) return;
    q.subtasks = q.subtasks || [];
    q.subtasks.push({ id: `sub-${Date.now()}`, text: txt, done: false });
    inp.value = '';
    AudioEngine.cursor();
    saveState();
    renderQuests();
  });

  document.getElementById('input-quest-notes')?.addEventListener('input', (e) => {
    const q = state.quests.find((item) => item.id === state.selectedQuestId);
    if (!q) return;
    q.notes = e.target.value;
    saveState();
  });

  // Timeline interactions
  document.getElementById('unscheduled-pool-list')?.addEventListener('click', (e) => {
    const card = e.target.closest('[data-pick-qid]');
    if (!card) return;
    pickedPoolQuestId = pickedPoolQuestId === card.dataset.pickQid ? null : card.dataset.pickQid;
    AudioEngine.cursor();
    renderTimeline();
  });

  document.getElementById('hour-slots')?.addEventListener('click', (e) => {
    const focusBtn = e.target.closest('[data-focus-qid]');
    if (focusBtn) {
      launchQuestFocus(focusBtn.dataset.focusQid);
      return;
    }
    const unschedBtn = e.target.closest('[data-unsched-qid]');
    if (unschedBtn) {
      const q = state.quests.find((item) => item.id === unschedBtn.dataset.unschedQid);
      if (q) {
        q.hour = null;
        AudioEngine.cursor();
        saveState();
        renderAll();
      }
      return;
    }
    const slot = e.target.closest('.hour-slot-cell');
    if (slot && pickedPoolQuestId) {
      const targetHour = Number(slot.dataset.hour);
      const q = state.quests.find((item) => item.id === pickedPoolQuestId);
      if (q) {
        // Clear any other active quest at that exact hour so there's no clash
        state.quests.forEach((other) => {
          if (!other.done && Number(other.hour) === targetHour) other.hour = null;
        });
        q.hour = targetHour;
        pickedPoolQuestId = null;
        AudioEngine.confirm();
        saveState();
        renderAll();
        showToast(`◷ 已将「${q.title}」排入 ${String(targetHour).padStart(2, '0')}:00`);
      }
    }
  });

  document.getElementById('btn-auto-schedule')?.addEventListener('click', () => {
    const preferredHours = [9, 10, 11, 14, 15, 16, 19, 20];
    const used = new Set(state.quests.filter((q) => !q.done && q.hour).map((q) => Number(q.hour)));
    let placed = 0;
    state.quests
      .filter((q) => !q.done && !q.hour)
      .forEach((q) => {
        const free = preferredHours.find((h) => !used.has(h));
        if (free !== undefined) {
          q.hour = free;
          used.add(free);
          placed += 1;
        }
      });
    AudioEngine.confirm();
    saveState();
    renderAll();
    showToast(placed > 0 ? `✦ 已为你智能排入 ${placed} 项任务，避开时段冲突！` : '✦ 当前所有活跃任务都已有序排期。');
  });

  document.getElementById('btn-clear-schedule')?.addEventListener('click', () => {
    state.quests.forEach((q) => { if (!q.done) q.hour = null; });
    AudioEngine.cursor();
    saveState();
    renderAll();
  });

  // Focus Controls & Ambient Soundscape
  document.querySelectorAll('.focus-presets .filter-chip').forEach((btn) => {
    btn.addEventListener('click', () => setFocusPreset(Number(btn.dataset.preset)));
  });
  document.getElementById('select-focus-quest')?.addEventListener('change', renderFocusQuestSelect);
  document.getElementById('btn-focus-start')?.addEventListener('click', toggleFocusTimer);
  document.getElementById('btn-side-timer-toggle')?.addEventListener('click', toggleFocusTimer);
  document.getElementById('btn-side-open-focus')?.addEventListener('click', () => switchRealm('focus'));
  document.getElementById('btn-focus-reset')?.addEventListener('click', () => setFocusPreset(focusPresetMins));
  document.getElementById('btn-focus-finish')?.addEventListener('click', completeFocusSession);

  document.querySelectorAll('.sound-card').forEach((btn) => {
    btn.addEventListener('click', () => toggleAmbientCard(btn.dataset.sound));
  });
  document.getElementById('input-ambient-vol')?.addEventListener('input', (e) => {
    const val = Number(e.target.value);
    AudioEngine.setAmbientVolume(val);
    const lbl = document.getElementById('ambient-vol-val');
    if (lbl) lbl.textContent = `${val}%`;
  });

  // Sanctuary & Review Actions
  document.getElementById('btn-use-shield')?.addEventListener('click', () => {
    if (state.graceShieldUsedToday || state.graceShieldAvailable <= 0) return;
    state.graceShieldAvailable -= 1;
    state.graceShieldUsedToday = true;
    AudioEngine.shield();
    saveState();
    renderAll();
    showToast(`❖ 宽容护盾已开启！你的 ${state.streakDays} 天连击已温柔锁定，安心休息吧。`);
  });

  document.getElementById('btn-evening-clear')?.addEventListener('click', runEveningClear);
  document.getElementById('btn-export-save')?.addEventListener('click', exportSaveJSON);
  document.getElementById('btn-reset-demo')?.addEventListener('click', () => {
    state = createStarterState();
    saveState();
    renderAll();
    AudioEngine.confirm();
    showToast('↻ 已恢复初始示例存档。');
  });

  // Global Keyboard Flow (Design Pillar #6)
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (paletteBackdrop && !paletteBackdrop.hidden) closePalette();
      else openPalette();
      return;
    }

    const tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
    const isTyping = tag === 'input' || tag === 'textarea' || tag === 'select';
    if (isTyping || (paletteBackdrop && !paletteBackdrop.hidden)) return;

    if (e.key === '/') {
      e.preventDefault();
      openPalette();
    } else if (e.key === '1') {
      switchRealm('quests');
    } else if (e.key === '2') {
      switchRealm('timeline');
    } else if (e.key === '3') {
      switchRealm('focus');
    } else if (e.key === '4') {
      switchRealm('sanctuary');
    } else if (e.key.toLowerCase() === 'n') {
      e.preventDefault();
      switchRealm('quests');
      document.getElementById('input-quest-title')?.focus();
    } else if (e.key.toLowerCase() === 'm') {
      state.sfxEnabled = !state.sfxEnabled;
      saveState();
      renderHUD();
    } else if (e.code === 'Space') {
      e.preventDefault();
      toggleFocusTimer();
    } else if (activeRealm === 'quests' && (e.key === 'ArrowDown' || e.key === 'j' || e.key === 'ArrowUp' || e.key === 'k')) {
      const visible = getFilteredQuests();
      if (visible.length === 0) return;
      e.preventDefault();
      const idx = visible.findIndex((q) => q.id === state.selectedQuestId);
      const dir = (e.key === 'ArrowDown' || e.key === 'j') ? 1 : -1;
      const next = visible[(idx + dir + visible.length) % visible.length];
      if (next) {
        state.selectedQuestId = next.id;
        AudioEngine.cursor();
        renderQuests();
      }
    } else if (activeRealm === 'quests' && e.key === 'Enter' && state.selectedQuestId) {
      e.preventDefault();
      toggleQuestComplete(state.selectedQuestId, null);
    }
  });

  // Live Digital Clock on Sanctuary Banner
  function updateClock() {
    const el = document.getElementById('sanctuary-clock-badge');
    if (!el) return;
    const now = new Date();
    el.textContent = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  }

  // Boot App
  updateClock();
  window.setInterval(updateClock, 15000);
  renderAll();
  startSanctuaryLoop();
})();
