'use strict';

const assert = require('node:assert/strict');
const E = require('./engine.js');

function approx(actual, expected, epsilon = 1e-9, label = '') {
  assert.ok(
    Math.abs(actual - expected) <= epsilon,
    `${label || 'value'} expected ${expected}, got ${actual}`
  );
}

function testConstants() {
  assert.equal(E.VERSION, '1.0.0');
  assert.equal(E.SEAS.length, 5);
  assert.deepEqual(Object.keys(E.DIFFICULTIES), ['explore', 'standard', 'storm']);

  const names = E.SEAS.map((sea) => sea.name);
  assert.deepEqual(names, ['浅灯湾', '碎帆群岛', '沉钟海沟', '风暴之眼', '永夜灯塔']);
  for (const sea of E.SEAS) {
    assert.ok(sea.duration >= 48, `${sea.name} duration must be at least 48 seconds`);
    assert.ok(sea.enemyPool.length >= 2);
  }
  assert.equal(E.SEAS[2].boss, 'bell');
  assert.equal(E.SEAS[4].boss, 'keeper');
  assert.equal(E.SEAS[0].boss, null);
  assert.equal(E.SEAS[1].boss, null);
  assert.equal(E.SEAS[3].boss, null);
}

function testUpgrades() {
  assert.equal(E.UPGRADES.length, 16);
  const required = [
    'damage', 'fireRate', 'multishot', 'pierce', 'burn', 'blast', 'crit', 'armor',
    'hull', 'speed', 'salvage', 'cooldown', 'dash', 'shock', 'escort', 'lifesteal'
  ];
  const ids = E.UPGRADES.map((up) => up.id);
  assert.deepEqual([...ids].sort(), [...required].sort());
  assert.equal(new Set(ids).size, ids.length);

  for (const up of E.UPGRADES) {
    assert.ok(up.max >= 1);
    assert.ok(up.name.length >= 2);
    assert.ok(up.effect.length >= 6);
    assert.doesNotThrow(() => E.getUpgrade(up.id));
  }

  const empty = E.createUpgradeLevels();
  for (const id of required) assert.equal(empty[id], 0);

  let levels = empty;
  for (let i = 0; i < 20; i += 1) levels = E.incrementUpgrade(levels, 'damage');
  assert.equal(levels.damage, E.getUpgrade('damage').max);

  const idle = E.incrementUpgrade(empty, 'not-a-real-upgrade');
  for (const id of required) assert.equal(idle[id], 0);
}

function testStats() {
  const base = E.createStats({});
  approx(base.damage, 10.5, 1e-9, 'base damage');
  assert.equal(base.projectiles, 1);
  assert.equal(base.pierce, 0);
  assert.equal(base.maxHp, 100);
  assert.equal(base.escorts, 0);
  assert.equal(base.killHealRatio, 0);
  approx(base.fireInterval, 0.34, 1e-9, 'base fire interval');

  const levels = {};
  for (const up of E.UPGRADES) levels[up.id] = up.max;
  const maxed = E.createStats(levels);
  assert.ok(maxed.damage > base.damage);
  assert.equal(maxed.projectiles, 1 + E.getUpgrade('multishot').max);
  assert.equal(maxed.pierce, E.getUpgrade('pierce').max);
  assert.equal(maxed.escorts, E.getUpgrade('escort').max);
  approx(maxed.armorReduction, 0.4, 1e-9, 'max armor reduction');
  assert.equal(maxed.maxHp, 100 + 22 * E.getUpgrade('hull').max);
  assert.ok(maxed.fireInterval >= 0.135);
  assert.ok(maxed.cooldownMul >= 0.6);
  assert.ok(maxed.killHealRatio > 0);
  assert.ok(maxed.shockRadius > 130);
  assert.ok(maxed.heatPerVolley > 8);
  assert.ok(maxed.xpMul > 1);
  assert.ok(maxed.magnet > 115);
}

function testLevelingAndChoices() {
  let previous = 0;
  for (let level = 1; level <= 20; level += 1) {
    const xp = E.xpForLevel(level);
    assert.ok(xp > previous, 'xp requirement should increase');
    assert.ok(Number.isInteger(xp));
    previous = xp;
  }

  const allLevels = {};
  for (const up of E.UPGRADES) allLevels[up.id] = up.max;
  assert.deepEqual(E.rollUpgradeChoices(E.createRng(1), allLevels, 3), []);

  const rngA = E.createRng(9217);
  const rngB = E.createRng(9217);
  const choicesA = E.rollUpgradeChoices(rngA, {}, 3);
  const choicesB = E.rollUpgradeChoices(rngB, {}, 3);
  assert.deepEqual(choicesA, choicesB);
  assert.equal(choicesA.length, 3);
  assert.equal(new Set(choicesA.map((item) => item.id)).size, 3);
  for (const choice of choicesA) {
    assert.ok(choice.level >= 0);
    assert.ok(choice.level < choice.max);
  }

  const oneCapped = { damage: E.getUpgrade('damage').max };
  const choices = E.rollUpgradeChoices(E.createRng(7), oneCapped, 3);
  assert.ok(!choices.some((item) => item.id === 'damage'));
}

function testEnemiesAndEncounter() {
  const early = E.enemyStats('chaser', 0, 0, 'standard');
  const late = E.enemyStats('chaser', 4, 40, 'standard');
  assert.ok(late.hp > early.hp);
  assert.ok(late.damage > early.damage);
  assert.ok(late.xp > early.xp);

  const normal = E.enemyStats('gunner', 2, 20, 'standard');
  const storm = E.enemyStats('gunner', 2, 20, 'storm');
  const explore = E.enemyStats('gunner', 2, 20, 'explore');
  assert.ok(storm.hp > normal.hp);
  assert.ok(explore.hp < normal.hp);
  assert.ok(storm.damage > normal.damage);

  const rng = E.createRng(881);
  for (let sea = 0; sea < E.SEAS.length; sea += 1) {
    for (let t = 0; t < 100; t += 12) {
      const wave = E.rollEncounter(sea, t, rng, 'standard');
      assert.ok(wave.length >= 1 && wave.length <= 6);
      for (const type of wave) {
        assert.ok(E.SEAS[sea].enemyPool.includes(type), `${type} not in ${E.SEAS[sea].name}`);
        assert.ok(E.ENEMY_BASE[type], `missing base stats for ${type}`);
      }
    }
  }

  const firstSeaRng = E.createRng(3);
  for (let i = 0; i < 20; i += 1) {
    const wave = E.rollEncounter(0, 0, firstSeaRng, 'standard');
    assert.ok(!wave.includes('gunner'));
    assert.ok(!wave.includes('rammer'));
  }
}

function testBosses() {
  const bell = E.bossStats('bell', 'standard');
  const keeper = E.bossStats('keeper', 'standard');
  const stormKeeper = E.bossStats('keeper', 'storm');
  assert.ok(keeper.hp > bell.hp);
  assert.ok(stormKeeper.hp > keeper.hp);
  assert.ok(keeper.score > bell.score);

  assert.equal(E.getBossPhase(100, 100), 1);
  assert.equal(E.getBossPhase(51, 100), 1);
  assert.equal(E.getBossPhase(50, 100), 2);
  assert.equal(E.getBossPhase(1, 100), 2);

  const bellPhase1 = new Set(['bellRing', 'harpoonFan', 'summonMines']);
  const bellPhase2 = new Set([...bellPhase1, 'undertowSpiral']);
  const keeperPhase1 = new Set(['lampSweep', 'mirrorVolley', 'starfall']);
  const keeperPhase2 = new Set([...keeperPhase1, 'nightNova']);

  for (let i = 0; i < 100; i += 1) {
    assert.ok(bellPhase1.has(E.pickBossPattern('bell', 1, E.createRng(i), null)));
    assert.ok(bellPhase2.has(E.pickBossPattern('bell', 2, E.createRng(i), null)));
    assert.ok(keeperPhase1.has(E.pickBossPattern('keeper', 1, E.createRng(i), null)));
    assert.ok(keeperPhase2.has(E.pickBossPattern('keeper', 2, E.createRng(i), null)));
  }

  const previous = 'bellRing';
  for (let i = 0; i < 100; i += 1) {
    assert.notEqual(E.pickBossPattern('bell', 1, E.createRng(i), previous), previous);
  }

  const volley = E.makeArtilleryVolley(E.createRng(44), 100, 200, 5, 2, 'standard');
  assert.equal(volley.length, 5);
  for (const strike of volley) {
    assert.ok(strike.radius >= 58);
    assert.ok(strike.delay >= 1.15);
    assert.ok(strike.damage > 0);
    assert.ok(Number.isFinite(strike.x));
    assert.ok(Number.isFinite(strike.y));
  }
  assert.equal(E.makeArtilleryVolley(E.createRng(1), 0, 0, 99, 1, 'standard').length, 9);
}

function testGeometryAndRules() {
  assert.equal(E.circleCollision(0, 0, 10, 19, 0, 9), true);
  assert.equal(E.circleCollision(0, 0, 10, 20.001, 0, 9), false);

  const resolved = E.resolveCircle(10, 0, 10, [{ x: 0, y: 0, r: 50 }], null);
  assert.equal(resolved.hit, true);
  assert.ok(E.distance(resolved.x, resolved.y, 0, 0) >= 60 - 1e-8);

  const clear = E.resolveCircle(100, 100, 10, [{ x: 0, y: 0, r: 50 }], null);
  assert.equal(clear.hit, false);
  assert.equal(clear.x, 100);
  assert.equal(clear.y, 100);

  const bounded = E.resolveCircle(-50, 50, 10, [], { x: 0, y: 0, w: 200, h: 200 });
  assert.equal(bounded.hit, true);
  assert.equal(bounded.x, 10);

  approx(E.computeDamage(100, 0.25), 75, 1e-9, 'armor damage');
  approx(E.computeDamage(100, 10), 35, 1e-9, 'armor cap');
  assert.equal(E.computeDamage(-5, 0), 0);

  assert.equal(E.seaClearReady(50, 50, false), true);
  assert.equal(E.seaClearReady(50, 50, true), false);
  assert.equal(E.seaClearReady(49.99, 50, false), false);

  const standardScore = E.scoreForRun({
    difficultyKey: 'standard', baseScore: 1000, kills: 10, seasCleared: 2,
    bossesDefeated: 1, survivalTime: 100
  });
  const stormScore = E.scoreForRun({
    difficultyKey: 'storm', baseScore: 1000, kills: 10, seasCleared: 2,
    bossesDefeated: 1, survivalTime: 100
  });
  assert.ok(stormScore > standardScore);
  assert.ok(Number.isInteger(standardScore));

  assert.equal(E.formatTime(0), '00:00');
  assert.equal(E.formatTime(65), '01:05');
  assert.equal(E.formatTime(3600), '60:00');
}

function testMathHelpers() {
  assert.equal(E.clamp(-1, 0, 1), 0);
  assert.equal(E.clamp(2, 0, 1), 1);
  assert.equal(E.clamp(Number.NaN, 0, 1), 0);
  assert.equal(E.lerp(0, 10, 0.5), 5);
  assert.equal(E.distance(0, 0, 3, 4), 5);
  approx(E.normalizeAngle(Math.PI * 3), Math.PI, 1e-9, 'normalize angle');
  approx(E.angleLerp(Math.PI - 0.1, -Math.PI + 0.1, 0.5), Math.PI, 1e-8, 'angle wrap');
}

const tests = [
  testConstants,
  testUpgrades,
  testStats,
  testLevelingAndChoices,
  testEnemiesAndEncounter,
  testBosses,
  testGeometryAndRules,
  testMathHelpers
];

for (const test of tests) {
  test();
  console.log(`ok - ${test.name}`);
}
console.log(`All ${tests.length} engine test groups completed.`);
