/* BaseTools V2 — Minecraft Optimal Anvil Enchantment Order Calculator
   Exact subset-DP binary-tree solver minimizing XP levels & preventing the 39-level "Too Expensive!" cap! */
(function () {
  'use strict';

  // Verified Minecraft Java Edition enchantment book multipliers & max levels
  const ENCHANTS = {
    sharpness: { zh: '锋利 V', en: 'Sharpness V', lvl: 5, mul: 1, conflict: 'dmg' },
    smite: { zh: '亡灵杀手 V', en: 'Smite V', lvl: 5, mul: 1, conflict: 'dmg' },
    looting: { zh: '抢夺 III', en: 'Looting III', lvl: 3, mul: 2 },
    sweeping: { zh: '横扫之刃 III', en: 'Sweeping Edge III', lvl: 3, mul: 2 },
    fire_aspect: { zh: '火焰附加 II', en: 'Fire Aspect II', lvl: 2, mul: 2 },
    knockback: { zh: '击退 II', en: 'Knockback II', lvl: 2, mul: 1 },
    unbreaking: { zh: '耐久 III', en: 'Unbreaking III', lvl: 3, mul: 1 },
    mending: { zh: '经验修补 I', en: 'Mending I', lvl: 1, mul: 2, conflict: 'bow_inf' },
    efficiency: { zh: '效率 V', en: 'Efficiency V', lvl: 5, mul: 1 },
    fortune: { zh: '时运 III', en: 'Fortune III', lvl: 3, mul: 2, conflict: 'mine' },
    silk_touch: { zh: '精准采集 I', en: 'Silk Touch I', lvl: 1, mul: 4, conflict: 'mine' },
    protection: { zh: '保护 IV', en: 'Protection IV', lvl: 4, mul: 1, conflict: 'prot' },
    fire_prot: { zh: '火焰保护 IV', en: 'Fire Protection IV', lvl: 4, mul: 1, conflict: 'prot' },
    respiration: { zh: '水下呼吸 III', en: 'Respiration III', lvl: 3, mul: 2 },
    aqua_affinity: { zh: '水下速掘 I', en: 'Aqua Affinity I', lvl: 1, mul: 2 },
    thorns: { zh: '荆棘 III', en: 'Thorns III', lvl: 3, mul: 4 },
    swift_sneak: { zh: '迅捷潜行 III', en: 'Swift Sneak III', lvl: 3, mul: 4 },
    feather_falling: { zh: '摔落缓冲 IV', en: 'Feather Falling IV', lvl: 4, mul: 1 },
    depth_strider: { zh: '深海探索者 III', en: 'Depth Strider III', lvl: 3, mul: 2, conflict: 'boot_walk' },
    frost_walker: { zh: '冰霜行者 II', en: 'Frost Walker II', lvl: 2, mul: 2, conflict: 'boot_walk' },
    soul_speed: { zh: '灵魂疾行 III', en: 'Soul Speed III', lvl: 3, mul: 4 },
    power: { zh: '力量 V', en: 'Power V', lvl: 5, mul: 1 },
    punch: { zh: '冲击 II', en: 'Punch II', lvl: 2, mul: 2 },
    flame: { zh: '火矢 I', en: 'Flame I', lvl: 1, mul: 2 },
    infinity: { zh: '无限 I', en: 'Infinity I', lvl: 1, mul: 4, conflict: 'bow_inf' }
  };

  const GEARS = {
    sword: {
      zh: '下界合金剑 / 钻石剑', en: 'Netherite / Diamond Sword',
      list: ['sharpness', 'smite', 'looting', 'sweeping', 'fire_aspect', 'knockback', 'unbreaking', 'mending'],
      defaults: ['sharpness', 'looting', 'sweeping', 'fire_aspect', 'unbreaking', 'mending']
    },
    pickaxe: {
      zh: '下界合金镐 / 钻石镐', en: 'Netherite / Diamond Pickaxe',
      list: ['efficiency', 'fortune', 'silk_touch', 'unbreaking', 'mending'],
      defaults: ['efficiency', 'fortune', 'unbreaking', 'mending']
    },
    helmet: {
      zh: '头盔 (Helmet)', en: 'Helmet',
      list: ['protection', 'fire_prot', 'respiration', 'aqua_affinity', 'thorns', 'unbreaking', 'mending'],
      defaults: ['protection', 'respiration', 'aqua_affinity', 'unbreaking', 'mending']
    },
    boots: {
      zh: '靴子 (Boots · 最易触发过于昂贵！)', en: 'Boots (Highest "Too Expensive" Risk!)',
      list: ['protection', 'feather_falling', 'depth_strider', 'frost_walker', 'soul_speed', 'thorns', 'unbreaking', 'mending'],
      defaults: ['protection', 'feather_falling', 'depth_strider', 'soul_speed', 'thorns', 'unbreaking', 'mending']
    },
    leggings: {
      zh: '护腿 (Leggings)', en: 'Leggings',
      list: ['protection', 'fire_prot', 'swift_sneak', 'thorns', 'unbreaking', 'mending'],
      defaults: ['protection', 'swift_sneak', 'unbreaking', 'mending']
    },
    bow: {
      zh: '弓 (Bow)', en: 'Bow',
      list: ['power', 'punch', 'flame', 'infinity', 'mending', 'unbreaking'],
      defaults: ['power', 'punch', 'flame', 'infinity', 'unbreaking']
    },
    elytra: {
      zh: '鞘翅 (Elytra)', en: 'Elytra',
      list: ['unbreaking', 'mending'],
      defaults: ['unbreaking', 'mending']
    }
  };

  function pwp(uses) {
    return uses <= 0 ? 0 : (1 << uses) - 1;
  }

  // Exact optimal subset-DP anvil tree solver!
  // Item 0 is the target Gear; items 1..k are Enchanted Books.
  function solveOptimalAnvil(gearName, selectedIds, lang) {
    const n = 1 + selectedIds.length;
    if (selectedIds.length === 0) return { steps: [], totalLevels: 0, maxStep: 0 };

    const items = [{ isGear: true, name: gearName, enchCost: 0 }];
    selectedIds.forEach(function (id) {
      const e = ENCHANTS[id];
      items.push({ isGear: false, name: lang === 'zh' ? e.zh : e.en, enchCost: e.lvl * e.mul });
    });

    // dp[mask] = Map(uses -> { totalCost, maxStep, enchVal, left, right, stepCost, label })
    const fullMask = (1 << n) - 1;
    const dp = new Array(1 << n);

    for (let i = 0; i < n; i++) {
      const m = new Map();
      m.set(0, {
        totalCost: 0,
        maxStep: 0,
        enchVal: items[i].enchCost,
        isGear: items[i].isGear,
        label: items[i].name,
        left: null,
        right: null,
        stepCost: 0
      });
      dp[1 << i] = m;
    }

    for (let mask = 1; mask <= fullMask; mask++) {
      if ((mask & (mask - 1)) === 0) continue; // single item already initialized
      const bestByUses = new Map();
      for (let sub = (mask - 1) & mask; sub > 0; sub = (sub - 1) & mask) {
        const other = mask ^ sub;
        // Gear MUST stay on target (left) side if present in mask
        const leftHasGear = (sub & 1) !== 0;
        const rightHasGear = (other & 1) !== 0;
        if (rightHasGear) continue;
        // For two books, avoid symmetric duplicate checks unless order changes cost (sacrifice enchVal differs!)
        const leftMap = dp[sub];
        const rightMap = dp[other];
        if (!leftMap || !rightMap) continue;

        leftMap.forEach(function (L, uL) {
          rightMap.forEach(function (R, uR) {
            const stepCost = R.enchVal + pwp(uL) + pwp(uR);
            if (stepCost > 39) return; // Exceeds Survival "Too Expensive!" cap
            const nextUses = Math.max(uL, uR) + 1;
            const totalCost = L.totalCost + R.totalCost + stepCost;
            const maxStep = Math.max(L.maxStep, R.maxStep, stepCost);
            const cur = bestByUses.get(nextUses);
            if (!cur || maxStep < cur.maxStep || (maxStep === cur.maxStep && totalCost < cur.totalCost)) {
              bestByUses.set(nextUses, {
                totalCost: totalCost,
                maxStep: maxStep,
                enchVal: L.enchVal + R.enchVal,
                isGear: leftHasGear,
                label: leftHasGear ? gearName : (L.label + ' + ' + R.label),
                left: L,
                right: R,
                stepCost: stepCost,
                uses: nextUses
              });
            }
          });
        });
      }
      dp[mask] = bestByUses;
    }

    const finalMap = dp[fullMask];
    if (!finalMap || finalMap.size === 0) {
      return { impossible: true, steps: [], totalLevels: 0, maxStep: 40 };
    }

    let best = null;
    finalMap.forEach(function (cand) {
      if (!best || cand.totalCost < best.totalCost || (cand.totalCost === best.totalCost && cand.maxStep < best.maxStep)) {
        best = cand;
      }
    });

    const steps = [];
    function collect(node) {
      if (!node || !node.left || !node.right) return;
      collect(node.left);
      collect(node.right);
      steps.push({
        target: node.left.label,
        sacrifice: node.right.label,
        cost: node.stepCost,
        result: node.label,
        uses: node.uses
      });
    }
    collect(best);

    return {
      impossible: false,
      steps: steps,
      totalLevels: best.totalCost,
      maxStep: best.maxStep,
      finalPenalty: pwp(best.uses)
    };
  }

  function initAnvilCalc() {
    const root = document.getElementById('anvil-app');
    if (!root || !window.BaseTools) return;

    const { t, lang, escapeHtml } = window.BaseTools;

    const gearSelect = root.querySelector('#anv-gear');
    const enchListEl = root.querySelector('#anv-enchants');
    const statTotal = root.querySelector('#anv-stat-total');
    const statMax = root.querySelector('#anv-stat-max');
    const statSteps = root.querySelector('#anv-stat-steps');
    const banner = root.querySelector('#anv-banner');
    const stepsEl = root.querySelector('#anv-steps');

    let currentGear = 'boots';
    let selected = new Set(GEARS.boots.defaults);

    function renderEnchants() {
      const g = GEARS[currentGear];
      enchListEl.innerHTML = g.list.map(function (id) {
        const e = ENCHANTS[id];
        const checked = selected.has(id);
        return (
          '<label style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:8px;border:1px solid ' + (checked ? 'var(--accent)' : 'var(--border)') + ';background:' + (checked ? 'var(--accent-bg)' : 'var(--bg-canvas)') + ';cursor:pointer">' +
            '<span style="display:inline-flex;align-items:center;gap:8px">' +
              '<input type="checkbox" data-ench-id="' + id + '" ' + (checked ? 'checked' : '') + '>' +
              '<strong>' + escapeHtml(lang === 'zh' ? e.zh : e.en) + '</strong>' +
            '</span>' +
            '<span class="pill">+' + (e.lvl * e.mul) + ' ' + t('基础级', 'base') + '</span>' +
          '</label>'
        );
      }).join('');

      enchListEl.querySelectorAll('[data-ench-id]').forEach(function (cb) {
        cb.addEventListener('change', function () {
          const id = cb.dataset.enchId;
          if (cb.checked) {
            // Auto-uncheck mutually exclusive enchantments!
            const group = ENCHANTS[id].conflict;
            if (group) {
              Array.from(selected).forEach(function (other) {
                if (ENCHANTS[other].conflict === group) selected.delete(other);
              });
            }
            selected.add(id);
          } else {
            selected.delete(id);
          }
          renderEnchants();
          recalc();
        });
      });
    }

    function recalc() {
      const g = GEARS[currentGear];
      const gearLabel = lang === 'zh' ? g.zh.split(' ')[0] : g.en.split(' ')[0];
      const ids = g.list.filter(function (id) { return selected.has(id); });
      const res = solveOptimalAnvil(gearLabel, ids, lang);

      if (ids.length === 0) {
        statTotal.textContent = '0';
        statMax.textContent = '0';
        statSteps.textContent = '0';
        banner.className = 'notice';
        banner.textContent = t('在左侧勾选你想要的满级附魔书，算法立刻算出最省经验的铁砧合成树。', 'Check enchantments on the left to compute the optimal binary-tree Anvil order.');
        stepsEl.innerHTML = '';
        return;
      }

      if (res.impossible) {
        banner.className = 'notice notice-err';
        banner.textContent = t('该附魔组合在生存模式下必然超过 39 级上限（过于昂贵），请减少 1 条高费附魔或直接在附魔台先带出 2 条附魔再合成。', 'This combination exceeds the 39-level Survival limit even with optimal tree ordering.');
        stepsEl.innerHTML = '';
        return;
      }

      statTotal.textContent = res.totalLevels + ' ' + t('级', 'lvls');
      statMax.textContent = res.maxStep + ' / 39';
      statSteps.textContent = String(res.steps.length);

      banner.className = 'notice notice-ok';
      banner.textContent = t(
        '最优二叉树方案已算出！单步最高仅需 ' + res.maxStep + ' 级（安全低于 39 级上限，绝不触发“过于昂贵”），总计消耗 ' + res.totalLevels + ' 级经验。按下面顺序从左到右放进铁砧：',
        'Optimal binary-tree order found! Highest single step is only ' + res.maxStep + ' levels (safely under 39 cap), total ' + res.totalLevels + ' levels:'
      );

      stepsEl.innerHTML = res.steps.map(function (st, idx) {
        return (
          '<div class="step-card">' +
            '<div>' +
              '<span class="pill pill-accent" style="margin-right:8px">' + t('第 ' + (idx + 1) + ' 步', 'Step ' + (idx + 1)) + '</span>' +
              '<strong>' + escapeHtml(st.target) + '</strong> <span style="color:var(--accent);font-weight:900">+</span> <strong>' + escapeHtml(st.sacrifice) + '</strong>' +
              '<div style="font-size:0.8rem;color:var(--text-muted);margin-top:4px">' + t('左槽放：', 'Left Slot: ') + escapeHtml(st.target) + ' ｜ ' + t('右槽放：', 'Right Slot: ') + escapeHtml(st.sacrifice) + '</div>' +
            '</div>' +
            '<span class="pill pill-green mono" style="font-size:0.88rem">' + t('消耗 ' + st.cost + ' 级', st.cost + ' Levels') + '</span>' +
          '</div>'
        );
      }).join('');
    }

    gearSelect.addEventListener('change', function () {
      currentGear = gearSelect.value;
      selected = new Set(GEARS[currentGear].defaults);
      renderEnchants();
      recalc();
    });

    gearSelect.value = currentGear;
    renderEnchants();
    recalc();
  }

  window.AnvilSolver = { solveOptimalAnvil: solveOptimalAnvil };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAnvilCalc);
  } else {
    initAnvilCalc();
  }
})();
