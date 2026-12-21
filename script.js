/* ==========================================================================
   CHRONOKEEP · 铸时纪 — Interactive Video-Game Landing Page Engine
   Web Audio 8-bit SFX, Overworld Stage Select, Playable Boss Battle,
   Equipment Inspector, Guild NPC Typewriter, Save Shrine & Keyboard Controls
   ========================================================================== */

(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------------
     1. 8-BIT WEB AUDIO SYNTHESIZER (Zero external files, subtle crisp SFX)
     ------------------------------------------------------------------------ */
  const PixelSFX = {
    ctx: null,
    enabled: true,

    ensureContext() {
      if (!this.enabled) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    },

    tone(freq, duration, type = 'square', gainVal = 0.045, delay = 0) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.01);
    },

    cursor() {
      this.tone(540, 0.045, 'square', 0.032, 0);
      this.tone(720, 0.04, 'square', 0.025, 0.035);
    },

    confirm() {
      this.tone(659.25, 0.06, 'square', 0.04, 0);
      this.tone(880, 0.11, 'square', 0.04, 0.06);
    },

    hit() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.16);
      gain.gain.setValueAtTime(0.075, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.19);
      this.tone(420, 0.06, 'square', 0.04, 0.05);
    },

    victory() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, idx) => {
        this.tone(f, idx === 3 ? 0.28 : 0.11, 'square', 0.045, idx * 0.11);
      });
    },

    save() {
      const notes = [659.25, 987.77, 1318.5];
      notes.forEach((f, idx) => {
        this.tone(f, 0.18, 'triangle', 0.06, idx * 0.09);
      });
    }
  };

  /* ------------------------------------------------------------------------
     2. HUD XP TRACKER & SFX TOGGLE
     ------------------------------------------------------------------------ */
  let currentXP = 120;
  const awardedKeys = new Set();
  const xpEl = document.getElementById('hud-xp-value');
  const xpBox = xpEl ? xpEl.closest('.hud-xp-box') : null;

  function awardXP(key, amount) {
    if (key && awardedKeys.has(key)) return;
    if (key) awardedKeys.add(key);
    currentXP += amount;
    if (xpEl) {
      xpEl.textContent = String(currentXP).padStart(4, '0');
    }
    if (xpBox) {
      xpBox.classList.add('is-gaining');
      window.setTimeout(() => xpBox.classList.remove('is-gaining'), 420);
    }
  }

  const sfxBtn = document.getElementById('btn-sfx-toggle');
  const sfxLabel = document.getElementById('sfx-label');

  function toggleSFX() {
    PixelSFX.enabled = !PixelSFX.enabled;
    if (sfxBtn) sfxBtn.setAttribute('aria-pressed', String(PixelSFX.enabled));
    if (sfxLabel) sfxLabel.textContent = PixelSFX.enabled ? 'SFX: ON' : 'SFX: OFF';
    if (PixelSFX.enabled) PixelSFX.confirm();
  }

  if (sfxBtn) {
    sfxBtn.addEventListener('click', toggleSFX);
  }

  /* Mobile Menu Drawer */
  const mobileToggle = document.getElementById('btn-mobile-menu');
  const mobileDrawer = document.getElementById('mobile-drawer');
  if (mobileToggle && mobileDrawer) {
    mobileToggle.addEventListener('click', () => {
      const isOpen = !mobileDrawer.hidden;
      mobileDrawer.hidden = isOpen;
      mobileToggle.setAttribute('aria-expanded', String(!isOpen));
      PixelSFX.cursor();
    });
    mobileDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        mobileDrawer.hidden = true;
        mobileToggle.setAttribute('aria-expanded', 'false');
        PixelSFX.confirm();
      });
    });
  }

  /* ------------------------------------------------------------------------
     3. SCREEN 01: JRPG TITLE MENU (Mouse + Keyboard ↑/↓/Enter)
     ------------------------------------------------------------------------ */
  const titleMenuItems = Array.from(document.querySelectorAll('.title-menu-item'));
  let selectedMenuIndex = 0;

  function selectTitleMenu(index, playSound = false) {
    selectedMenuIndex = (index + titleMenuItems.length) % titleMenuItems.length;
    titleMenuItems.forEach((btn, idx) => {
      btn.classList.toggle('is-selected', idx === selectedMenuIndex);
    });
    if (playSound) PixelSFX.cursor();
  }

  function triggerTitleMenuItem(btn) {
    PixelSFX.confirm();
    awardXP('title-menu', 25);
    if (btn.dataset.action === 'link' && btn.dataset.href) {
      window.location.href = btn.dataset.href;
      return;
    }
    const targetId = btn.dataset.target;
    const target = targetId ? document.getElementById(targetId) : null;
    if (target) {
      target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    }
  }

  titleMenuItems.forEach((btn, idx) => {
    btn.addEventListener('mouseenter', () => {
      if (selectedMenuIndex !== idx) selectTitleMenu(idx, true);
    });
    btn.addEventListener('focus', () => selectTitleMenu(idx, false));
    btn.addEventListener('click', () => triggerTitleMenuItem(btn));
  });

  /* ------------------------------------------------------------------------
     4. SCREEN 02: OVERWORLD STAGE SELECT MAP
     ------------------------------------------------------------------------ */
  const OVERWORLD_STAGES = [
    {
      code: 'STAGE 1-1',
      areaLabel: 'STAGE 1-1 · 晨曦营地',
      title: '晨曦营地 · 0.4 秒闪电捕获',
      role: 'INBOX & QUICK CAPTURE',
      x: 24,
      y: 63,
      desc: '无论身处代码编辑器还是全屏设计稿，按下全局快捷键 ⌘K 即可瞬间唤出任务胶囊。支持自然语言识别日期与标签，清空大脑内存只需半秒。',
      specs: ['⚡ 0.4s 极速唤出', '✦ 自然语言解析', '❖ 离线本地优先']
    },
    {
      code: 'STAGE 1-2',
      areaLabel: 'STAGE 1-2 · 齿轮钟楼村',
      title: '齿轮钟楼 · 可视化时间块排期',
      role: 'TIME-BLOCKING & CALENDAR SYNC',
      x: 28,
      y: 32,
      desc: '把待办直接拖进今日时间轴，双向实时同步 Google、Apple 与 Outlook 日历。遇到突发会议或任务超时，一键智能重排剩余档期，绝不崩盘。',
      specs: ['◷ 双向日历同步', '◈ 超时自动重排', '▲ 过载容量预警']
    },
    {
      code: 'STAGE 1-3',
      areaLabel: 'STAGE 1-3 · 瀑布书塔',
      title: '瀑布书塔 · 沉浸专注结界',
      role: 'DEEP FOCUS & AMBIENT SOUND',
      x: 75,
      y: 28,
      desc: '开启 25 / 50 / 90 分钟定制心流周期，自动静音无关通知并屏蔽分心网页。内置雨夜工坊、壁炉柴火与瀑布微风等像素环境音景，瞬间进入状态。',
      specs: ['⚔ 干扰源屏蔽', '♪ 8 套像素环境音', '★ 心流连击计数']
    },
    {
      code: 'STAGE 1-4',
      areaLabel: 'STAGE 1-4 · 星象圣殿',
      title: '星象圣殿 · 周度星图复盘',
      role: 'WEEKLY INSIGHTS & REVIEW',
      x: 82,
      y: 63,
      desc: '每周自动绘制你的「专注热力星图」与项目耗时分布。告别“忙了一整周却说不清干了什么”，一键导出精炼周报与下周冲刺建议。',
      specs: ['✦ 专注热力图', '◈ 项目耗时雷达', '▸ 一键导出周报']
    }
  ];

  let activeStageIdx = 0;
  const mapPins = Array.from(document.querySelectorAll('.map-pin'));
  const mapHero = document.getElementById('map-hero-marker');
  const mapCurrentCode = document.getElementById('map-current-code');
  const mapStageBadge = document.getElementById('map-stage-badge');
  const mapStageTitle = document.getElementById('map-stage-title');
  const mapStageRole = document.getElementById('map-stage-role');
  const mapStageDesc = document.getElementById('map-stage-desc');
  const mapStageSpecs = document.getElementById('map-stage-specs');
  const btnMapPrev = document.getElementById('btn-map-prev');
  const btnMapNext = document.getElementById('btn-map-next');

  function renderOverworldStage(idx, withSFX = true) {
    activeStageIdx = (idx + OVERWORLD_STAGES.length) % OVERWORLD_STAGES.length;
    const stage = OVERWORLD_STAGES[activeStageIdx];

    if (mapHero) {
      mapHero.style.left = `${stage.x}%`;
      mapHero.style.top = `${stage.y}%`;
    }
    if (mapCurrentCode) mapCurrentCode.textContent = stage.areaLabel;
    if (mapStageBadge) mapStageBadge.textContent = stage.code;
    if (mapStageTitle) mapStageTitle.textContent = stage.title;
    if (mapStageRole) mapStageRole.textContent = stage.role;
    if (mapStageDesc) mapStageDesc.textContent = stage.desc;
    if (mapStageSpecs) {
      mapStageSpecs.innerHTML = stage.specs
        .map((spec) => `<span class="spec-chip">${spec}</span>`)
        .join('');
    }

    mapPins.forEach((pin, i) => {
      const isCurrent = i === activeStageIdx;
      pin.classList.toggle('is-active', isCurrent);
      pin.setAttribute('aria-pressed', String(isCurrent));
    });

    if (withSFX) {
      PixelSFX.confirm();
      awardXP(`map-stage-${activeStageIdx}`, 25);
    }
  }

  mapPins.forEach((pin) => {
    pin.addEventListener('click', () => {
      const idx = Number(pin.dataset.stage || 0);
      renderOverworldStage(idx, true);
    });
  });

  if (btnMapPrev) {
    btnMapPrev.addEventListener('click', () => renderOverworldStage(activeStageIdx - 1, true));
  }
  if (btnMapNext) {
    btnMapNext.addEventListener('click', () => renderOverworldStage(activeStageIdx + 1, true));
  }

  /* ------------------------------------------------------------------------
     5. SCREEN 03: PLAYABLE TURN-BASED BOSS BATTLE
     ------------------------------------------------------------------------ */
  const BOSS_MAX_HP = 8000;
  let bossHP = BOSS_MAX_HP;
  let battleTurn = 1;

  const BATTLE_SKILLS = {
    'focus-slash': {
      name: '专注斩击 · 一键免打扰',
      damage: 2400,
      buff: '免打扰结界 ON',
      crit: true,
      log: '你挥动沙漏法杖施放【专注斩击】！铸时纪瞬间屏蔽 Slack 红点与社交网页，强制锁入 45 分钟纯净心流——对拖延巨兽造成 2,400 点暴击伤害！'
    },
    'time-barrier': {
      name: '时间块结界 · 智能排期',
      damage: 2200,
      buff: '时间轴已锁定',
      crit: false,
      log: '你展开【时间块结界】！散落的待办自动落位到今日日历空档，会议冲突瞬间化解——混乱时钟装甲碎裂，造成 2,200 点秩序伤害！'
    },
    'ai-split': {
      name: 'AI 拆解术 · 任务切块',
      damage: 2000,
      buff: '执行阻力 -80%',
      crit: true,
      log: '你咏唱【AI 拆解术】！令人望而生畏的「重做官网」被自动切成 5 个 15 分钟微任务，拖延症无处遁形——造成 2,000 点心理破防伤害！'
    },
    'evening-clear': {
      name: '晚间清空术 · 5 分钟复盘',
      damage: 1800,
      buff: '明日计划就绪',
      crit: false,
      log: '你启动【晚间清空术】！未完成事项优雅顺延至明日，今日成果自动归档进星图，睡前不再焦虑——净化 1,800 点精神内耗！'
    }
  };

  const battleViewport = document.getElementById('battle-viewport');
  const battleFxLayer = document.getElementById('battle-fx-layer');
  const bossHpBar = document.getElementById('boss-hp-bar');
  const bossHpText = document.getElementById('boss-hp-text');
  const heroBuffTag = document.getElementById('hero-buff-tag');
  const battleTurnTag = document.getElementById('battle-turn-tag');
  const battleFeatureTag = document.getElementById('battle-feature-tag');
  const battleLogText = document.getElementById('battle-log-text');
  const victoryBanner = document.getElementById('battle-victory-banner');
  const skillButtons = Array.from(document.querySelectorAll('.battle-skill-btn'));
  const btnBattleReset = document.getElementById('btn-battle-reset');
  const btnVictoryReplay = document.getElementById('btn-victory-replay');

  function spawnDamagePopup(amount, isCrit) {
    if (!battleFxLayer) return;
    const pop = document.createElement('div');
    pop.className = isCrit ? 'damage-popup damage-popup--crit' : 'damage-popup';
    pop.textContent = isCrit ? `CRITICAL! -${amount.toLocaleString()}` : `-${amount.toLocaleString()} 干扰!`;
    // Position directly over the Boss on the right side of the arena
    const jitterX = 67 + Math.round(Math.random() * 14);
    const jitterY = 30 + Math.round(Math.random() * 14);
    pop.style.left = `${jitterX}%`;
    pop.style.top = `${jitterY}%`;
    battleFxLayer.appendChild(pop);
    window.setTimeout(() => pop.remove(), 1200);
  }

  function updateBossHUD() {
    const pct = Math.max(0, Math.round((bossHP / BOSS_MAX_HP) * 100));
    if (bossHpBar) bossHpBar.style.width = `${pct}%`;
    if (bossHpText) bossHpText.textContent = `${bossHP.toLocaleString()} / ${BOSS_MAX_HP.toLocaleString()}`;
  }

  function castBattleSkill(skillKey, btnEl) {
    if (bossHP <= 0) return;
    const skill = BATTLE_SKILLS[skillKey];
    if (!skill) return;

    battleTurn += 1;
    bossHP = Math.max(0, bossHP - skill.damage);

    PixelSFX.hit();
    awardXP(`battle-skill-${skillKey}`, 30);

    if (btnEl) btnEl.classList.add('is-used');
    if (heroBuffTag) heroBuffTag.textContent = skill.buff;
    if (battleTurnTag) battleTurnTag.textContent = `BATTLE LOG · TURN ${String(battleTurn).padStart(2, '0')}`;
    if (battleFeatureTag) battleFeatureTag.textContent = skill.name;
    if (battleLogText) battleLogText.textContent = skill.log;

    // Trigger tactile pixel screen shake + boss flash
    if (battleViewport && !prefersReducedMotion) {
      battleViewport.classList.remove('is-shaking', 'is-boss-hit');
      void battleViewport.offsetWidth;
      battleViewport.classList.add('is-shaking', 'is-boss-hit');
      window.setTimeout(() => {
        battleViewport.classList.remove('is-shaking', 'is-boss-hit');
      }, 360);
    }

    spawnDamagePopup(skill.damage, skill.crit);
    updateBossHUD();

    if (bossHP <= 0) {
      window.setTimeout(() => {
        PixelSFX.victory();
        awardXP('boss-defeated', 150);
        if (victoryBanner) victoryBanner.hidden = false;
      }, 450);
    }
  }

  function resetBattle() {
    bossHP = BOSS_MAX_HP;
    battleTurn = 1;
    updateBossHUD();
    if (heroBuffTag) heroBuffTag.textContent = '心流待命';
    if (battleTurnTag) battleTurnTag.textContent = 'BATTLE LOG · TURN 01';
    if (battleFeatureTag) battleFeatureTag.textContent = '点击右侧技能发起反击';
    if (battleLogText) {
      battleLogText.textContent =
        '「拖延与碎片化巨兽」发动了『99+ 未读红点风暴』！你的注意力正在被切碎——请选择右侧的一项铸时纪核心功能，施放专注反击！';
    }
    if (victoryBanner) victoryBanner.hidden = true;
    skillButtons.forEach((btn) => btn.classList.remove('is-used'));
    PixelSFX.cursor();
  }

  skillButtons.forEach((btn) => {
    btn.addEventListener('click', () => castBattleSkill(btn.dataset.skill, btn));
  });
  if (btnBattleReset) btnBattleReset.addEventListener('click', resetBattle);
  if (btnVictoryReplay) btnVictoryReplay.addEventListener('click', resetBattle);

  /* ------------------------------------------------------------------------
     6. SCREEN 04: WORKSHOP EQUIPMENT & RELIC INVENTORY
     ------------------------------------------------------------------------ */
  const RELICS = [
    {
      type: '核心圣物 · NOTE ENGINE',
      name: '双链笔记卷轴',
      bonus: '知识复用率 +65%',
      desc: '每个任务都可以直接展开成完整的 Markdown 文档，支持 [[双向链接]]、代码块与会议纪要。任务上下文与灵感沉淀永远在一起，不再四处翻找文档。',
      bullets: ['▸ 完整 Markdown + 代码高亮', '▸ 任务与知识库双向跳转', '▸ 支持导出纯文本随时带走']
    },
    {
      type: '时序圣物 · CALENDAR SYNC',
      name: '日历同步怀表',
      bonus: '日程失约率 -90%',
      desc: '在一个时间轴视图里同时掌控 Google、Apple 与 Outlook 日历。直接从任务列表拖入时间块，系统自动留出缓冲空隙并防止日程过载。',
      bullets: ['▸ 毫秒级双向日历同步', '▸ 智能检测时间冲突', '▸ 逾期任务一键顺延重排']
    },
    {
      type: '极速圣物 · COMMAND PALETTE',
      name: '快捷键指挥棒 ⌘K',
      bonus: '操作耗时 -70%',
      desc: '从新建任务、切换项目到启动番茄钟，双手无需离开键盘即可完成全部操作。像 IDE 命令面板一样顺滑，彻底告别层层点击菜单。',
      bullets: ['▸ 全局 ⌘K / Ctrl+K 指挥台', '▸ 自定义高频工作流快捷键', '▸ 模糊搜索毫秒直达']
    },
    {
      type: '同步圣物 · CLOUD CRYSTAL',
      name: '云存档水晶',
      bonus: '跨端延迟 < 120ms',
      desc: '在 Mac 书桌规划好的任务，出门拿起手机立刻继续推进。全链路端到端加密同步，确保你的灵感与日程既无缝流转又绝对私密。',
      bullets: ['▸ macOS / Win / iOS / Web', '▸ 端到端零知识加密', '▸ 自动版本快照随时回滚']
    },
    {
      type: '心流圣物 · HABIT CHARM',
      name: '习惯连击护符',
      bonus: '长期坚持率 ×2.6',
      desc: '将每日阅读、健身或写代码化作像素连击徽章。独创「每周 1 次宽容护盾」机制——偶尔生病或出差也不会清零你的心血连击，拒绝焦虑内卷。',
      bullets: ['▸ 像素热力日历可视化', '▸ 弹性宽容护盾不中断心流', '▸ 里程碑徽章成就体系']
    },
    {
      type: '协作圣物 · GUILD BOARD',
      name: '公会协作看板',
      bonus: '站会时间 -52%',
      desc: '为 3–50 人精锐小团队打造的轻量冲刺看板。无需复杂配置，成员正在专注的任务、本周里程碑与精力负载一目了然，少开会、多交付。',
      bullets: ['▸ 共享里程碑与任务委派', '▸ 团队精力负载热力视图', '▸ 专注中自动同步 Slack 状态']
    },
    {
      type: '极客圣物 · DEV PORTAL',
      name: '开发者传送门',
      bonus: '切换损耗 -60%',
      desc: '直接连接 GitHub、Linear、Notion 与 Jira。分配给你的 PR Review 或 Issue 自动流入晨曦收件箱，勾选完成即可反向同步状态。',
      bullets: ['▸ GitHub PR / Issue 双向联动', '▸ Linear & Notion 实时导入', '▸ 开放 Webhook 与 REST API']
    },
    {
      type: '基石圣物 · LOCAL FORTRESS',
      name: '离线本地堡垒',
      bonus: '离线可用率 100%',
      desc: '采用本地优先（Local-First）数据库引擎，即使在万米高空的航班或没有信号咖啡馆，依然保持 60FPS 零加载转圈，连网后静默合并。',
      bullets: ['▸ 0ms 本地读写瞬时响应', '▸ 断网全功能照常运行', '▸ JSON / Markdown 一键备份']
    }
  ];

  const relicButtons = Array.from(document.querySelectorAll('.relic-slot'));
  const relicTypeEl = document.getElementById('relic-detail-type');
  const relicNameEl = document.getElementById('relic-detail-name');
  const relicBonusEl = document.getElementById('relic-detail-bonus');
  const relicDescEl = document.getElementById('relic-detail-desc');
  const relicBulletsEl = document.getElementById('relic-detail-bullets');

  function selectRelic(idx, withSFX = true) {
    const relic = RELICS[idx];
    if (!relic) return;

    relicButtons.forEach((btn, i) => {
      const active = i === idx;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    if (relicTypeEl) relicTypeEl.textContent = relic.type;
    if (relicNameEl) relicNameEl.textContent = relic.name;
    if (relicBonusEl) relicBonusEl.textContent = relic.bonus;
    if (relicDescEl) relicDescEl.textContent = relic.desc;
    if (relicBulletsEl) {
      relicBulletsEl.innerHTML = relic.bullets.map((b) => `<span>${b}</span>`).join('');
    }

    if (withSFX) {
      PixelSFX.cursor();
      awardXP(`relic-${idx}`, 15);
    }
  }

  relicButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      selectRelic(Number(btn.dataset.relic || 0), true);
    });
  });

  /* ------------------------------------------------------------------------
     7. SCREEN 05: GUILD HALL NPC DIALOGUE (WITH TYPEWRITER EFFECT)
     ------------------------------------------------------------------------ */
  const GUILD_NPCS = [
    {
      name: '林致远',
      title: 'LV.44 独立开发者 · 某开源效率工具作者',
      metric: '每周多出 9.5h 深度编码',
      quote:
        '“以前同时开四个效率工具还是天天救火。换成铸时纪后，每天早上花 3 分钟把 GitHub Issues 拖进时间块，下午开启专注结界直接写完两个核心模块，周交付速度提升了 40%。”'
    },
    {
      name: '苏明月',
      title: 'LV.39 资深产品设计师 · 品牌设计工作室合伙人',
      metric: '连续心流 128 天',
      quote:
        '“别的效率软件像冷冰冰的电子表格，打开就焦虑。铸时纪的像素仪式感让我每天早晨都期待打开它——把庞大改版需求拆成小关卡一步步推进，我已经连续专注 128 天了。”'
    },
    {
      name: '陈景行',
      title: 'LV.52 人工智能博士生 · 视觉实验室研究员',
      metric: '2 篇顶会准时交付',
      quote:
        '“写论文和调实验最怕被碎片消息打断。瀑布书塔的雨声白噪音加上 50 分钟专注结界，帮我在三个月内高质量完成了两篇顶会投稿，周末星图复盘还能清楚看到每一小时花在哪。”'
    },
    {
      name: '周然',
      title: 'LV.60 独立游戏制作人 · 8 人研发团队主理人',
      metric: '团队会议减少 52%',
      quote:
        '“我们 8 人小团队直接把公会看板当成异步站会基地。谁在攻克哪个里程碑、今天还剩多少时间容量，一目了然。每周无意义的同步会议直接砍掉了一半，交付反而更稳了。”'
    }
  ];

  const npcTabs = Array.from(document.querySelectorAll('.npc-tab'));
  const npcSpeakerName = document.getElementById('npc-speaker-name');
  const npcSpeakerTitle = document.getElementById('npc-speaker-title');
  const npcMetricBadge = document.getElementById('npc-metric-badge');
  const npcQuoteText = document.getElementById('npc-quote-text');
  let typewriterTimer = null;

  function renderNPC(idx, withSFX = true) {
    const npc = GUILD_NPCS[idx];
    if (!npc) return;

    npcTabs.forEach((tab, i) => {
      const active = i === idx;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    });

    if (npcSpeakerName) npcSpeakerName.textContent = npc.name;
    if (npcSpeakerTitle) npcSpeakerTitle.textContent = npc.title;
    if (npcMetricBadge) npcMetricBadge.textContent = npc.metric;

    if (typewriterTimer) {
      window.clearInterval(typewriterTimer);
      typewriterTimer = null;
    }

    if (npcQuoteText) {
      if (prefersReducedMotion || !withSFX) {
        npcQuoteText.textContent = npc.quote;
      } else {
        npcQuoteText.textContent = '';
        let pos = 0;
        const fullText = npc.quote;
        typewriterTimer = window.setInterval(() => {
          pos += 2;
          npcQuoteText.textContent = fullText.slice(0, pos);
          if (pos >= fullText.length) {
            window.clearInterval(typewriterTimer);
            typewriterTimer = null;
          }
        }, 18);
      }
    }

    if (withSFX) {
      PixelSFX.cursor();
      awardXP(`npc-${idx}`, 20);
    }
  }

  npcTabs.forEach((tab) => {
    tab.addEventListener('click', () => renderNPC(Number(tab.dataset.npc || 0), true));
  });

  /* ------------------------------------------------------------------------
     8. SCREEN 06: CRYSTAL SAVE SHRINE (PRICING TOGGLE & SAVE FILE CREATOR)
     ------------------------------------------------------------------------ */
  const btnMonthly = document.getElementById('btn-billing-monthly');
  const btnYearly = document.getElementById('btn-billing-yearly');
  const priceAmounts = Array.from(document.querySelectorAll('.price-amount'));

  function setBilling(mode) {
    const isYearly = mode === 'yearly';
    if (btnMonthly) {
      btnMonthly.classList.toggle('is-active', !isYearly);
      btnMonthly.setAttribute('aria-pressed', String(!isYearly));
    }
    if (btnYearly) {
      btnYearly.classList.toggle('is-active', isYearly);
      btnYearly.setAttribute('aria-pressed', String(isYearly));
    }
    priceAmounts.forEach((el) => {
      el.textContent = isYearly ? el.dataset.yearly : el.dataset.monthly;
    });
    PixelSFX.cursor();
  }

  if (btnMonthly) btnMonthly.addEventListener('click', () => setBilling('monthly'));
  if (btnYearly) btnYearly.addEventListener('click', () => setBilling('yearly'));

  /* Plan selection buttons pre-fill the Save Shrine Form */
  const selectedPlanLabel = document.getElementById('selected-plan-label');
  const heroEmailInput = document.getElementById('input-hero-email');
  const saveFormPanel = document.getElementById('save-form-panel');
  let chosenPlanName = '铸时大师（14天免费试用）';

  document.querySelectorAll('.slot-cta-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      chosenPlanName = btn.dataset.selectPlan || chosenPlanName;
      if (selectedPlanLabel) selectedPlanLabel.textContent = chosenPlanName;
      PixelSFX.confirm();
      if (saveFormPanel) {
        saveFormPanel.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'center' });
      }
      if (heroEmailInput) {
        window.setTimeout(() => heroEmailInput.focus(), 350);
      }
    });
  });

  /* Create Save File Form Submission */
  const saveForm = document.getElementById('create-save-form');
  const heroNameInput = document.getElementById('input-hero-name');
  const formFeedback = document.getElementById('form-feedback');
  const saveReceipt = document.getElementById('save-receipt');
  const receiptTime = document.getElementById('receipt-time');
  const receiptBody = document.getElementById('receipt-body');

  if (saveForm) {
    saveForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const rawEmail = heroEmailInput ? heroEmailInput.value.trim() : '';
      const rawName = heroNameInput ? heroNameInput.value.trim() : '';
      const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail);

      if (!emailValid) {
        if (formFeedback) {
          formFeedback.classList.remove('is-ok');
          formFeedback.textContent = '⚠ 请输入有效的邮箱地址，以便发送专属客户端下载链接。';
        }
        if (heroEmailInput) heroEmailInput.focus();
        PixelSFX.hit();
        return;
      }

      const heroDisplay = rawName || '无名冒险者';
      const now = new Date();
      const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
        now.getDate()
      ).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

      if (formFeedback) {
        formFeedback.classList.add('is-ok');
        formFeedback.textContent = '✦ 存档刻录成功！专属欢迎信与激活凭证已准备就绪。';
      }
      if (receiptTime) receiptTime.textContent = `TIMESTAMP · ${stamp}`;
      if (receiptBody) {
        receiptBody.textContent = `欢迎来到铸时纪，${heroDisplay}！已为 ${rawEmail} 锁定「${chosenPlanName}」存档槽位。你现在就可以选择下方平台立即启动工作台。`;
      }
      if (saveReceipt) saveReceipt.hidden = false;

      PixelSFX.save();
      awardXP('save-file-created', 200);
    });
  }

  /* Download confirmation feedback inside Save Receipt */
  document.querySelectorAll('.receipt-dl-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const os = btn.dataset.os || '客户端';
      PixelSFX.confirm();
      if (formFeedback) {
        formFeedback.classList.add('is-ok');
        formFeedback.textContent = `✦ 已为你准备好 ${os} 安装包（演示着陆页模式）。`;
      }
    });
  });

  /* ------------------------------------------------------------------------
     9. SCROLL SPY, STAGE RAIL & KEYBOARD SHORTCUTS (1-6, M, ↑/↓)
     ------------------------------------------------------------------------ */
  const SCREEN_IDS = [
    'screen-title',
    'screen-map',
    'screen-battle',
    'screen-equipment',
    'screen-guild',
    'screen-save'
  ];

  const navLinks = Array.from(document.querySelectorAll('.hud-nav-link'));
  const railDots = Array.from(document.querySelectorAll('.stage-dot'));
  let activeScreenId = 'screen-title';

  function setActiveScreen(screenId) {
    activeScreenId = screenId;
    navLinks.forEach((link) => {
      link.classList.toggle('is-active', link.dataset.screen === screenId);
    });
    railDots.forEach((dot) => {
      dot.classList.toggle('is-active', dot.dataset.target === screenId);
    });
    awardXP(`visit-${screenId}`, 20);
  }

  railDots.forEach((dot) => {
    dot.addEventListener('click', () => {
      const target = document.getElementById(dot.dataset.target);
      if (target) {
        PixelSFX.cursor();
        target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      }
    });
  });

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.42) {
            setActiveScreen(entry.target.id);
          }
        });
      },
      { threshold: [0.42, 0.65] }
    );

    SCREEN_IDS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
  }

  /* Global Keyboard Shortcuts */
  document.addEventListener('keydown', (e) => {
    const tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || e.metaKey || e.ctrlKey || e.altKey) {
      return;
    }

    // Press M to toggle 8-bit SFX
    if (e.key === 'm' || e.key === 'M') {
      toggleSFX();
      return;
    }

    // Press 1-6 to jump directly to any game screen
    if (e.key >= '1' && e.key <= '6') {
      const idx = Number(e.key) - 1;
      const target = document.getElementById(SCREEN_IDS[idx]);
      if (target) {
        PixelSFX.cursor();
        target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      }
      return;
    }

    // Title Screen Arrow Navigation
    if (activeScreenId === 'screen-title') {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        selectTitleMenu(selectedMenuIndex + 1, true);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        selectTitleMenu(selectedMenuIndex - 1, true);
      } else if (e.key === 'Enter' && document.activeElement === document.body) {
        e.preventDefault();
        if (titleMenuItems[selectedMenuIndex]) {
          triggerTitleMenuItem(titleMenuItems[selectedMenuIndex]);
        }
      }
    }
  });
})();
