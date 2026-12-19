(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.EmberWakeEngine = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var VERSION = '1.0.0';

  var DIFFICULTIES = Object.freeze({
    explore: Object.freeze({
      key: 'explore',
      name: '探索',
      en: 'DRIFT',
      hpMul: 0.78,
      damageMul: 0.72,
      spawnMul: 0.82,
      scoreMul: 0.8,
      blurb: '海雾温柔，敌火稀疏。适合第一次点亮航灯。'
    }),
    standard: Object.freeze({
      key: 'standard',
      name: '标准',
      en: 'VOYAGE',
      hpMul: 1,
      damageMul: 1,
      spawnMul: 1,
      scoreMul: 1,
      blurb: '巡灯船的常规航程。敌群、首领与炮雨皆按原定节奏出现。'
    }),
    storm: Object.freeze({
      key: 'storm',
      name: '风暴',
      en: 'TEMPEST',
      hpMul: 1.32,
      damageMul: 1.3,
      spawnMul: 1.22,
      scoreMul: 1.55,
      blurb: '怒海不留退路。敌舰更耐打、更密集，得分倍率更高。'
    })
  });

  var SEAS = Object.freeze([
    Object.freeze({
      key: 'bay', name: '浅灯湾', en: 'LANTERN BAY', duration: 50,
      chapter: '第一海域', boss: null,
      brief: '循着残存灯标穿过浅滩，清理第一群雾中敌影。',
      enemyPool: Object.freeze(['chaser', 'chaser', 'mine'])
    }),
    Object.freeze({
      key: 'isles', name: '碎帆群岛', en: 'SHATTERED SAILS', duration: 52,
      chapter: '第二海域', boss: null,
      brief: '碎帆与礁石之间藏着炮艇与冲撞舰。保持航速。',
      enemyPool: Object.freeze(['chaser', 'mine', 'gunner', 'rammer'])
    }),
    Object.freeze({
      key: 'trench', name: '沉钟海沟', en: 'THE DROWNED BELL', duration: 56,
      chapter: '第三海域', boss: 'bell', bossAt: 8,
      brief: '海沟深处响起沉钟。击沉鸣钟巨鳌，否则航路不会开启。',
      enemyPool: Object.freeze(['chaser', 'gunner', 'rammer', 'mine'])
    }),
    Object.freeze({
      key: 'eye', name: '风暴之眼', en: 'EYE OF THE STORM', duration: 54,
      chapter: '第四海域', boss: null,
      brief: '雷暴压境，海面炮雨将留下预警圆环。不要停船。',
      enemyPool: Object.freeze(['chaser', 'gunner', 'gunner', 'rammer', 'mine'])
    }),
    Object.freeze({
      key: 'light', name: '永夜灯塔', en: 'THE NIGHT LIGHT', duration: 60,
      chapter: '第五海域', boss: 'keeper', bossAt: 8,
      brief: '灯塔被夺。击沉灯蚀守望者，坚持到引航光路开启。',
      enemyPool: Object.freeze(['chaser', 'gunner', 'rammer', 'mine', 'gunner'])
    })
  ]);

  var UPGRADES = Object.freeze([
    Object.freeze({
      id: 'damage', name: '炽核弹头', en: 'EMBER CORE', icon: '火', max: 6,
      tag: '火力', color: '#ffb35f', short: '舰炮伤害',
      effect: '每层使舰炮伤害 +14%'
    }),
    Object.freeze({
      id: 'fireRate', name: '速射机匣', en: 'RAPID BREECH', icon: '速', max: 6,
      tag: '火力', color: '#f6c86a', short: '射速',
      effect: '每层使射速 +10%'
    }),
    Object.freeze({
      id: 'multishot', name: '分岔炮膛', en: 'SPLIT BARREL', icon: '叉', max: 4,
      tag: '弹道', color: '#ffdda0', short: '多重弹道',
      effect: '每层增加 1 条弹道，齐射也会增加舰炮积热'
    }),
    Object.freeze({
      id: 'pierce', name: '贯星弹芯', en: 'STAR PIERCE', icon: '贯', max: 4,
      tag: '弹道', color: '#8ddbd2', short: '穿透',
      effect: '每层使炮弹额外贯穿 1 个目标'
    }),
    Object.freeze({
      id: 'burn', name: '余烬涂层', en: 'CINDER COAT', icon: '烬', max: 5,
      tag: '弹道', color: '#ff845e', short: '燃烧',
      effect: '每层为命中附加 3.2/秒燃烧，持续 3 秒'
    }),
    Object.freeze({
      id: 'blast', name: '爆燃装药', en: 'BLAST CHARGE', icon: '爆', max: 4,
      tag: '弹道', color: '#ff9b52', short: '范围爆破',
      effect: '命中引发一次小范围爆燃，波及附近敌舰'
    }),
    Object.freeze({
      id: 'crit', name: '猎星瞄具', en: 'HUNTER SIGHT', icon: '准', max: 5,
      tag: '火力', color: '#ffe49a', short: '暴击',
      effect: '每层 +7% 暴击率；所有暴击造成 1.9 倍伤害'
    }),
    Object.freeze({
      id: 'armor', name: '雾钢装甲', en: 'MIST STEEL', icon: '甲', max: 5,
      tag: '船体', color: '#9cc7c4', short: '减伤',
      effect: '每层使受到的伤害 -8%'
    }),
    Object.freeze({
      id: 'hull', name: '龙骨加固', en: 'KEEL RIVETS', icon: '骨', max: 5,
      tag: '船体', color: '#b7d3bc', short: '最大船体',
      effect: '每层 +22 最大船体，并立即修复同等船体'
    }),
    Object.freeze({
      id: 'speed', name: '潮汐推进', en: 'TIDE DRIVE', icon: '潮', max: 4,
      tag: '航行', color: '#76d8d2', short: '航速',
      effect: '每层使航速 +8%'
    }),
    Object.freeze({
      id: 'salvage', name: '打捞磁爪', en: 'SALVAGE CLAW', icon: '捞', max: 5,
      tag: '打捞', color: '#d8b66e', short: '打捞',
      effect: '每层使打捞经验 +18%，并扩大经验吸附范围'
    }),
    Object.freeze({
      id: 'cooldown', name: '冷却鳍片', en: 'COOLANT FINS', icon: '却', max: 5,
      tag: '航行', color: '#93d3df', short: '技能冷却',
      effect: '每层使冲刺与震荡冷却 -8%'
    }),
    Object.freeze({
      id: 'dash', name: '余波引擎', en: 'AFTERBURNER', icon: '冲', max: 4,
      tag: '航行', color: '#ffcc73', short: '冲刺',
      effect: '每层 +0.07 秒冲刺无敌，并提高冲刺撞击伤害'
    }),
    Object.freeze({
      id: 'shock', name: '震海核心', en: 'QUAKE CORE', icon: '震', max: 4,
      tag: '工具', color: '#8be4e1', short: '震荡',
      effect: '每层 +20 震荡伤害，并扩大清弹范围'
    }),
    Object.freeze({
      id: 'escort', name: '灯灵护航', en: 'LAMP ESCORT', icon: '灵', max: 3,
      tag: '支援', color: '#ffe6a4', short: '伴航支援',
      effect: '每层召唤 1 盏伴航灯灵，自动射击附近敌人'
    }),
    Object.freeze({
      id: 'lifesteal', name: '拾火者', en: 'EMBER TITHE', icon: '拾', max: 4,
      tag: '船体', color: '#ff9a78', short: '击杀续航',
      effect: '每层使击沉敌舰回复 1.2% 最大船体'
    })
  ]);

  var ENEMY_BASE = Object.freeze({
    chaser: Object.freeze({ name: '追击艇', hp: 26, speed: 82, damage: 9, radius: 15, xp: 9, score: 55 }),
    gunner: Object.freeze({ name: '远程炮艇', hp: 46, speed: 50, damage: 8, radius: 19, xp: 14, score: 90 }),
    rammer: Object.freeze({ name: '冲撞舰', hp: 72, speed: 45, damage: 17, radius: 22, xp: 19, score: 125 }),
    mine: Object.freeze({ name: '浮雷', hp: 20, speed: 16, damage: 15, radius: 16, xp: 7, score: 40 })
  });

  function clamp(value, min, max) {
    var n = Number(value);
    if (!Number.isFinite(n)) return min;
    return n < min ? min : (n > max ? max : n);
  }

  function lerp(a, b, t) {
    return a + (b - a) * clamp(t, 0, 1);
  }

  function distance(ax, ay, bx, by) {
    var dx = bx - ax;
    var dy = by - ay;
    return Math.sqrt(dx * dx + dy * dy);
  }

  function distanceSq(ax, ay, bx, by) {
    var dx = bx - ax;
    var dy = by - ay;
    return dx * dx + dy * dy;
  }

  function normalizeAngle(angle) {
    var a = Number(angle) || 0;
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function angleLerp(from, to, t) {
    var delta = normalizeAngle(to - from);
    return from + delta * clamp(t, 0, 1);
  }

  function createRng(seed) {
    var state = (Number(seed) || 1) >>> 0;
    if (state === 0) state = 0x9e3779b9;
    return function () {
      state += 0x6d2b79f5;
      var t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffle(list, rng) {
    var out = list.slice();
    var random = typeof rng === 'function' ? rng : Math.random;
    for (var i = out.length - 1; i > 0; i -= 1) {
      var j = Math.floor(random() * (i + 1));
      var temp = out[i];
      out[i] = out[j];
      out[j] = temp;
    }
    return out;
  }

  function getUpgrade(id) {
    for (var i = 0; i < UPGRADES.length; i += 1) {
      if (UPGRADES[i].id === id) return UPGRADES[i];
    }
    return null;
  }

  function createUpgradeLevels() {
    var levels = {};
    for (var i = 0; i < UPGRADES.length; i += 1) levels[UPGRADES[i].id] = 0;
    return levels;
  }

  function incrementUpgrade(levels, id) {
    var def = getUpgrade(id);
    if (!def) return levels;
    var source = levels || {};
    var updated = {};
    for (var i = 0; i < UPGRADES.length; i += 1) {
      var key = UPGRADES[i].id;
      updated[key] = clamp(Math.floor(Number(source[key]) || 0), 0, UPGRADES[i].max);
    }
    updated[id] = clamp(updated[id] + 1, 0, def.max);
    return updated;
  }

  function createStats(levels) {
    var src = levels || {};
    function lv(id) {
      var def = getUpgrade(id);
      return def ? clamp(Math.floor(Number(src[id]) || 0), 0, def.max) : 0;
    }

    var damageLv = lv('damage');
    var fireRateLv = lv('fireRate');
    var multishotLv = lv('multishot');
    var pierceLv = lv('pierce');
    var burnLv = lv('burn');
    var blastLv = lv('blast');
    var critLv = lv('crit');
    var armorLv = lv('armor');
    var hullLv = lv('hull');
    var speedLv = lv('speed');
    var salvageLv = lv('salvage');
    var cooldownLv = lv('cooldown');
    var dashLv = lv('dash');
    var shockLv = lv('shock');
    var escortLv = lv('escort');
    var lifestealLv = lv('lifesteal');

    var projectiles = 1 + multishotLv;
    return Object.freeze({
      damage: 10.5 * (1 + 0.14 * damageLv),
      fireInterval: clamp(0.34 / (1 + 0.10 * fireRateLv), 0.135, 0.34),
      projectiles: projectiles,
      spread: projectiles > 1 ? Math.min(0.2, 0.045 * (projectiles - 1)) : 0,
      pierce: pierceLv,
      burnDps: 3.2 * burnLv,
      burnDuration: 3,
      blastLevel: blastLv,
      blastRadius: 34 + 13 * blastLv,
      blastRatio: blastLv > 0 ? 0.28 + 0.07 * blastLv : 0,
      critChance: 0.05 + 0.07 * critLv,
      critMultiplier: 1.9,
      armorReduction: 0.08 * armorLv,
      maxHp: 100 + 22 * hullLv,
      moveSpeed: 188 * (1 + 0.08 * speedLv),
      xpMul: 1 + 0.18 * salvageLv,
      magnet: 115 + 28 * salvageLv,
      cooldownMul: Math.max(0.6, 1 - 0.08 * cooldownLv),
      dashInvuln: 0.36 + 0.07 * dashLv,
      dashDamage: 18 + 14 * dashLv,
      shockDamage: 38 + 20 * shockLv,
      shockRadius: 130 + 25 * shockLv,
      escorts: escortLv,
      killHealRatio: 0.012 * lifestealLv,
      heatPerVolley: 8 + 1.2 * multishotLv,
      heatCoolRate: 23,
      heatUnlock: 28
    });
  }

  function xpForLevel(level) {
    var safe = Math.max(1, Math.floor(Number(level) || 1));
    return Math.round(42 + safe * 22 + Math.pow(safe, 1.22) * 2);
  }

  function rollUpgradeChoices(rng, levels, count) {
    var wanted = clamp(Math.floor(Number(count) || 3), 1, 3);
    var source = levels || {};
    var available = [];
    for (var i = 0; i < UPGRADES.length; i += 1) {
      var up = UPGRADES[i];
      var level = clamp(Math.floor(Number(source[up.id]) || 0), 0, up.max);
      if (level < up.max) available.push(up);
    }
    var picked = shuffle(available, rng).slice(0, wanted);
    return picked.map(function (up) {
      return {
        id: up.id,
        name: up.name,
        en: up.en,
        icon: up.icon,
        tag: up.tag,
        color: up.color,
        effect: up.effect,
        level: clamp(Math.floor(Number(source[up.id]) || 0), 0, up.max),
        max: up.max
      };
    });
  }

  function enemyStats(type, seaIndex, elapsed, difficultyKey) {
    var base = ENEMY_BASE[type] || ENEMY_BASE.chaser;
    var diff = DIFFICULTIES[difficultyKey] || DIFFICULTIES.standard;
    var sea = clamp(Math.floor(Number(seaIndex) || 0), 0, 4);
    var progress = clamp(Number(elapsed) || 0, 0, 90) / 50;
    var scale = 1 + sea * 0.17 + progress * 0.4;
    return {
      name: base.name,
      hp: Math.round(base.hp * scale * diff.hpMul),
      speed: base.speed * (1 + progress * 0.06),
      damage: base.damage * diff.damageMul * (1 + sea * 0.07),
      radius: base.radius,
      xp: Math.round(base.xp * (1 + sea * 0.16)),
      score: Math.round(base.score * (1 + sea * 0.12))
    };
  }

  function rollEncounter(seaIndex, elapsed, rng, difficultyKey) {
    var random = typeof rng === 'function' ? rng : Math.random;
    var diff = DIFFICULTIES[difficultyKey] || DIFFICULTIES.standard;
    var sea = clamp(Math.floor(Number(seaIndex) || 0), 0, SEAS.length - 1);
    var pool = SEAS[sea].enemyPool.slice();
    var t = clamp(Number(elapsed) || 0, 0, 120);
    var count = 1 + Math.floor(t / 25) + Math.floor(sea / 2);
    if (random() < 0.3 + sea * 0.03) count += 1;
    if (diff.key === 'storm' && random() < 0.32) count += 1;
    if (diff.key === 'explore' && count > 2 && random() < 0.22) count -= 1;
    count = clamp(count, 1, 6);
    var types = [];
    for (var i = 0; i < count; i += 1) {
      types.push(pool[Math.floor(random() * pool.length)]);
    }
    return types;
  }

  function bossStats(kind, difficultyKey) {
    var diff = DIFFICULTIES[difficultyKey] || DIFFICULTIES.standard;
    if (kind === 'keeper') {
      return {
        name: '灯蚀守望者',
        en: 'THE NIGHT KEEPER',
        hp: Math.round(2100 * diff.hpMul),
        damage: 12 * diff.damageMul,
        radius: 64,
        score: 6500
      };
    }
    return {
      name: '鸣钟巨鳌',
      en: 'THE DROWNED BELL',
      hp: Math.round(1220 * diff.hpMul),
      damage: 10 * diff.damageMul,
      radius: 58,
      score: 4200
    };
  }

  function pickBossPattern(kind, phase, rng, previous) {
    var random = typeof rng === 'function' ? rng : Math.random;
    var pool = kind === 'keeper'
      ? ['lampSweep', 'mirrorVolley', 'starfall']
      : ['bellRing', 'harpoonFan', 'summonMines'];
    if (Number(phase) >= 2) {
      pool = pool.concat(kind === 'keeper' ? ['nightNova'] : ['undertowSpiral']);
    }
    var filtered = pool.filter(function (item) { return item !== previous; });
    if (!filtered.length) filtered = pool;
    return filtered[Math.floor(random() * filtered.length)];
  }

  function getBossPhase(hp, maxHp) {
    var max = Math.max(1, Number(maxHp) || 1);
    return Number(hp) <= max * 0.5 ? 2 : 1;
  }

  function makeArtilleryVolley(rng, x, y, count, phase, difficultyKey) {
    var random = typeof rng === 'function' ? rng : Math.random;
    var diff = DIFFICULTIES[difficultyKey] || DIFFICULTIES.standard;
    var total = clamp(Math.floor(Number(count) || 3), 1, 9);
    var phaseNum = Math.max(1, Math.floor(Number(phase) || 1));
    var volley = [];
    for (var i = 0; i < total; i += 1) {
      var angle = random() * Math.PI * 2;
      var radius = 40 + random() * Math.min(220, 100 + total * 18);
      volley.push({
        x: Number(x) + Math.cos(angle) * radius,
        y: Number(y) + Math.sin(angle) * radius,
        radius: 58 + random() * 26 + phaseNum * 4,
        delay: 1.15 + i * 0.11,
        damage: 18 * diff.damageMul * (1 + (phaseNum - 1) * 0.2)
      });
    }
    return volley;
  }

  function circleCollision(ax, ay, ar, bx, by, br) {
    var rx = Number(ar) || 0;
    var ry = Number(br) || 0;
    return distanceSq(ax, ay, bx, by) <= (rx + ry) * (rx + ry);
  }

  function resolveCircle(x, y, radius, obstacles, world) {
    var outX = Number(x) || 0;
    var outY = Number(y) || 0;
    var r = Math.max(0, Number(radius) || 0);
    var hit = false;
    var list = Array.isArray(obstacles) ? obstacles : [];
    for (var pass = 0; pass < 3; pass += 1) {
      var moved = false;
      for (var i = 0; i < list.length; i += 1) {
        var o = list[i];
        if (!o) continue;
        var dx = outX - Number(o.x);
        var dy = outY - Number(o.y);
        var minDist = r + Math.max(0, Number(o.r) || 0);
        var distSq = dx * dx + dy * dy;
        if (distSq < minDist * minDist) {
          var dist = Math.sqrt(distSq);
          if (dist < 0.0001) {
            dx = 1;
            dy = 0;
            dist = 1;
          }
          outX = Number(o.x) + (dx / dist) * minDist;
          outY = Number(o.y) + (dy / dist) * minDist;
          hit = true;
          moved = true;
        }
      }
      if (!moved) break;
    }
    if (world) {
      var left = Number(world.x) || 0;
      var top = Number(world.y) || 0;
      var right = left + (Number(world.w) || 0);
      var bottom = top + (Number(world.h) || 0);
      var beforeX = outX;
      var beforeY = outY;
      outX = clamp(outX, left + r, right - r);
      outY = clamp(outY, top + r, bottom - r);
      if (beforeX !== outX || beforeY !== outY) hit = true;
    }
    return { x: outX, y: outY, hit: hit };
  }

  function computeDamage(rawDamage, armorReduction) {
    var raw = Math.max(0, Number(rawDamage) || 0);
    var reduction = clamp(Number(armorReduction) || 0, 0, 0.65);
    return raw * (1 - reduction);
  }

  function seaClearReady(elapsed, duration, bossAlive) {
    return Number(elapsed) >= Number(duration) && !bossAlive;
  }

  function scoreForRun(options) {
    var data = options || {};
    var diff = DIFFICULTIES[data.difficultyKey] || DIFFICULTIES.standard;
    var base = 0;
    base += Math.max(0, Number(data.baseScore) || 0);
    base += Math.max(0, Number(data.kills) || 0) * 8;
    base += Math.max(0, Number(data.seasCleared) || 0) * 500;
    base += Math.max(0, Number(data.bossesDefeated) || 0) * 1800;
    base += Math.floor(Math.max(0, Number(data.survivalTime) || 0) * 3);
    return Math.floor(base * diff.scoreMul);
  }

  function formatTime(seconds) {
    var safe = Math.max(0, Math.floor(Number(seconds) || 0));
    var mins = Math.floor(safe / 60);
    var secs = safe % 60;
    return String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
  }

  return Object.freeze({
    VERSION: VERSION,
    DIFFICULTIES: DIFFICULTIES,
    SEAS: SEAS,
    UPGRADES: UPGRADES,
    ENEMY_BASE: ENEMY_BASE,
    clamp: clamp,
    lerp: lerp,
    distance: distance,
    distanceSq: distanceSq,
    normalizeAngle: normalizeAngle,
    angleLerp: angleLerp,
    createRng: createRng,
    shuffle: shuffle,
    getUpgrade: getUpgrade,
    createUpgradeLevels: createUpgradeLevels,
    incrementUpgrade: incrementUpgrade,
    createStats: createStats,
    xpForLevel: xpForLevel,
    rollUpgradeChoices: rollUpgradeChoices,
    enemyStats: enemyStats,
    rollEncounter: rollEncounter,
    bossStats: bossStats,
    pickBossPattern: pickBossPattern,
    getBossPhase: getBossPhase,
    makeArtilleryVolley: makeArtilleryVolley,
    circleCollision: circleCollision,
    resolveCircle: resolveCircle,
    computeDamage: computeDamage,
    seaClearReady: seaClearReady,
    scoreForRun: scoreForRun,
    formatTime: formatTime
  });
});
