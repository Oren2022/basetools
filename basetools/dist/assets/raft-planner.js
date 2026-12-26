/* BaseTools V2 — Textured Raft Shipyard, Mirror Brush, Undo, Auto Outer Shark Armor,
   Biofuel Runtime Calculator & 8 Story Islands Blueprint Progression Checklist */
(function () {
  'use strict';

  const CELL = {
    EMPTY: 0,
    FOUNDATION: 1,
    ARMORED: 2,
    NET: 3,
    ENGINE: 4,
    ANCHOR: 5
  };

  const CELL_SPRITE = {
    1: 'raft_plank',
    2: 'raft_armor',
    3: 'raft_net',
    4: 'raft_engine',
    5: 'raft_anchor'
  };

  const STORY_ISLANDS = [
    { id: 'radio', zh: '1. 电波塔 (Radio Tower)', en: '1. Radio Tower', bp_zh: '回收机、头灯', bp_en: 'Recycler, Head Light' },
    { id: 'vasagatan', zh: '2. 瓦萨加坦号游轮 (Vasagatan)', en: '2. Vasagatan Cruise Ship', bp_zh: '引擎、方向盘、船舵、砍刀', bp_en: 'Engine, Steering Wheel, Machete' },
    { id: 'balboa', zh: '3. 巴尔博亚熊岛 (Balboa Island)', en: '3. Balboa Island', bp_zh: '生物燃料提炼器、燃料箱、大种植箱、滑索', bp_en: 'Biofuel Refiner, Fuel Tank, Large Crop Plot' },
    { id: 'caravan', zh: '4. 大篷车镇 (Caravan Island)', en: '4. Caravan Town', bp_zh: '金属探测器、滑索工具、电池充电基础', bp_en: 'Metal Detector, Zipline Tool' },
    { id: 'tangaroa', zh: '5. 唐加罗亚穹顶城 (Tangaroa)', en: '5. Tangaroa City', bp_zh: '电动净水器、电池充电器、水管道、大储物箱', bp_en: 'Electric Purifier, Battery Charger, Large Storage' },
    { id: 'varuna', zh: '6. 瓦鲁纳角水下大楼 (Varuna Point)', en: '6. Varuna Point', bp_zh: '风力涡轮机、高级头灯、钛合金解锁前置', bp_en: 'Wind Turbine, Advanced Headlight' },
    { id: 'temperance', zh: '7. 节制岛极地雪山 (Temperance)', en: '7. Temperance', bp_zh: '高级生物燃料提炼器、电动冶炼炉', bp_en: 'Advanced Biofuel Refiner, Electric Smelter' },
    { id: 'utopia', zh: '8. 乌托邦终章 (Utopia)', en: '8. Utopia (Finale)', bp_zh: '钛剑、全套钛合金工具、大结局通关', bp_en: 'Titanium Sword & Full Titanium Tools' }
  ];

  function initRaftPlanner() {
    const root = document.getElementById('raft-app');
    if (!root || !window.BaseTools || !window.PixelAtlas) return;

    const { t, lang, escapeHtml, storageGet, storageSet, formatStacks, toast } = window.BaseTools;
    const atlas = window.PixelAtlas;

    const COLS = 29;
    const ROWS = 21;
    let grid = createEmptyGrid();
    let undoStack = [];
    let brush = CELL.FOUNDATION;
    let mirrorX = true;
    let isDrawing = false;
    let activeDrawValue = CELL.FOUNDATION;

    const canvas = root.querySelector('#raft-canvas');
    const ctx = canvas.getContext('2d');
    const brushBtns = root.querySelectorAll('[data-brush]');
    const presetBtns = root.querySelectorAll('[data-preset]');
    const btnMirror = root.querySelector('#raft-mirror-toggle');
    const btnUndo = root.querySelector('#raft-undo');
    const btnAutoArmor = root.querySelector('#raft-auto-armor');
    const btnStripInner = root.querySelector('#raft-strip-inner');
    const btnClear = root.querySelector('#raft-clear');
    const btnExport = root.querySelector('#raft-export');

    const statFoundations = root.querySelector('#rf-foundations');
    const statNets = root.querySelector('#rf-nets');
    const statEngines = root.querySelector('#rf-engines');
    const statArmored = root.querySelector('#rf-armored');
    const engineBanner = root.querySelector('#rf-engine-banner');
    const sharkBanner = root.querySelector('#rf-shark-banner');
    const biofuelOut = root.querySelector('#rf-biofuel-out');
    const matBody = root.querySelector('#rf-materials-body');
    const storyListEl = root.querySelector('#rf-story-list');

    function createEmptyGrid() {
      return Array.from({ length: ROWS }, function () { return new Uint8Array(COLS); });
    }

    function cloneGrid(src) {
      return src.map(function (row) { return new Uint8Array(row); });
    }

    function pushUndo() {
      undoStack.push(cloneGrid(grid));
      if (undoStack.length > 25) undoStack.shift();
    }

    function isFoundationTile(v) {
      return v === CELL.FOUNDATION || v === CELL.ARMORED || v === CELL.ENGINE;
    }

    function findOceanReachable() {
      const visited = Array.from({ length: ROWS }, function () { return new Uint8Array(COLS); });
      const q = [];
      for (let x = 0; x < COLS; x++) {
        if (grid[0][x] === CELL.EMPTY) { visited[0][x] = 1; q.push([x, 0]); }
        if (grid[ROWS - 1][x] === CELL.EMPTY) { visited[ROWS - 1][x] = 1; q.push([x, ROWS - 1]); }
      }
      for (let y = 1; y < ROWS - 1; y++) {
        if (grid[y][0] === CELL.EMPTY) { visited[y][0] = 1; q.push([0, y]); }
        if (grid[y][COLS - 1] === CELL.EMPTY) { visited[y][COLS - 1] = 1; q.push([COLS - 1, y]); }
      }
      let head = 0;
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      while (head < q.length) {
        const cur = q[head++];
        for (let i = 0; i < 4; i++) {
          const nx = cur[0] + dirs[i][0];
          const ny = cur[1] + dirs[i][1];
          if (nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS && !visited[ny][nx] && grid[ny][nx] === CELL.EMPTY) {
            visited[ny][nx] = 1;
            q.push([nx, ny]);
          }
        }
      }
      return visited;
    }

    function isExposedToShark(x, y, ocean) {
      if (!isFoundationTile(grid[y][x])) return false;
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (let i = 0; i < 4; i++) {
        const nx = x + dirs[i][0];
        const ny = y + dirs[i][1];
        if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) return true;
        if (ocean[ny][nx]) return true;
      }
      return false;
    }

    function autoArmorPerimeter(stripInner) {
      pushUndo();
      const ocean = findOceanReachable();
      let armoredAdded = 0;
      let innerStripped = 0;
      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          const v = grid[y][x];
          if (v !== CELL.FOUNDATION && v !== CELL.ARMORED) continue;
          const exposed = isExposedToShark(x, y, ocean);
          if (exposed && v === CELL.FOUNDATION) {
            grid[y][x] = CELL.ARMORED;
            armoredAdded++;
          } else if (stripInner && !exposed && v === CELL.ARMORED) {
            grid[y][x] = CELL.FOUNDATION;
            innerStripped++;
          }
        }
      }
      saveState();
      renderAll();
      toast(stripInner
        ? t('外圈加固 +' + armoredAdded + ' 格，撤除内圈多余加固 ' + innerStripped + ' 格（省 ' + innerStripped + ' 金属锭）', 'Armored +' + armoredAdded + ' outer tiles, stripped ' + innerStripped + ' inner tiles')
        : t('已一键加固全部外圈防鲨地基 (+' + armoredAdded + ' 格)', 'Auto-armored outer perimeter (+' + armoredAdded + ')'));
    }

    function applyPreset(name) {
      pushUndo();
      grid = createEmptyGrid();
      const cx = Math.floor(COLS / 2);
      const cy = Math.floor(ROWS / 2);

      if (name === 'starter') {
        for (let y = cy - 3; y <= cy + 3; y++) {
          for (let x = cx - 5; x <= cx + 5; x++) grid[y][x] = CELL.FOUNDATION;
        }
        for (let x = cx - 5; x <= cx + 5; x++) grid[cy - 2][x] = CELL.NET;
        grid[cy + 1][cx] = CELL.ENGINE;
        grid[cy][cx - 2] = CELL.ANCHOR;
        autoArmorPerimeter(true);
        return;
      }
      if (name === 'mid') {
        for (let y = cy - 5; y <= cy + 5; y++) {
          for (let x = cx - 10; x <= cx + 10; x++) {
            if (Math.abs(y - cy) === 5 && Math.abs(x - cx) > 7) continue;
            grid[y][x] = CELL.FOUNDATION;
          }
        }
        for (let x = cx - 9; x <= cx + 9; x++) grid[cy][x] = CELL.NET;
        grid[cy + 3][cx - 4] = CELL.ENGINE;
        grid[cy + 3][cx + 4] = CELL.ENGINE;
        grid[cy - 2][cx] = CELL.ANCHOR;
        autoArmorPerimeter(true);
        return;
      }
      if (name === 'mega') {
        for (let y = cy - 7; y <= cy + 7; y++) {
          for (let x = cx - 13; x <= cx + 13; x++) {
            if (Math.abs(y - cy) >= 6 && Math.abs(x - cx) > 9) continue;
            grid[y][x] = CELL.FOUNDATION;
          }
        }
        for (let x = cx - 13; x <= cx + 13; x++) grid[cy - 2][x] = CELL.NET;
        [-8, -5, -2, 2, 5, 8].forEach(function (dx) { grid[cy + 4][cx + dx] = CELL.ENGINE; });
        grid[cy + 1][cx] = CELL.ANCHOR;
        autoArmorPerimeter(true);
      }
    }

    function saveState() {
      storageSet('bt_raft_grid_v2', grid.map(function (r) { return Array.from(r).join(''); }));
    }

    function loadState() {
      const flat = storageGet('bt_raft_grid_v2', null);
      if (Array.isArray(flat) && flat.length === ROWS && flat[0].length === COLS) {
        for (let y = 0; y < ROWS; y++) {
          for (let x = 0; x < COLS; x++) grid[y][x] = parseInt(flat[y][x], 10) || 0;
        }
        return true;
      }
      return false;
    }

    function analyzeRaft() {
      let foundations = 0, armored = 0, nets = 0, engines = 0, anchors = 0;
      const ocean = findOceanReachable();
      let exposedUnarmored = 0, exposedEngines = 0;

      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          const v = grid[y][x];
          if (v === CELL.FOUNDATION) {
            foundations++;
            if (isExposedToShark(x, y, ocean)) exposedUnarmored++;
          } else if (v === CELL.ARMORED) {
            foundations++;
            armored++;
          } else if (v === CELL.ENGINE) {
            foundations++;
            engines++;
            if (isExposedToShark(x, y, ocean)) exposedEngines++;
          } else if (v === CELL.NET) {
            nets++;
          } else if (v === CELL.ANCHOR) {
            anchors++;
          }
        }
      }

      const requiredEngines = foundations === 0 ? 0 : Math.min(6, Math.ceil(foundations / 100));
      const planks = foundations * 2 + nets * 6 + engines * 20 + anchors * 10;
      const plastic = foundations * 2;
      const metalIngots = armored * 1 + engines * 5 + anchors * 3;
      const nails = armored * 2 + nets * 2;
      const ropes = nets * 8 + engines * 5 + anchors * 6;
      const circuitBoards = engines * 1;
      const hinges = anchors * 1;

      return {
        foundations: foundations, armored: armored, nets: nets, engines: engines, anchors: anchors,
        requiredEngines: requiredEngines, exposedUnarmored: exposedUnarmored, exposedEngines: exposedEngines,
        materials: [
          { icon: 'oak_planks', name: t('木板 (Planks)', 'Planks'), qty: planks, stack: 20 },
          { icon: 'plastic', name: t('塑料 (Plastic)', 'Plastic'), qty: plastic, stack: 20 },
          { icon: 'iron_ingot', name: t('金属锭 (Metal Ingots)', 'Metal Ingots'), qty: metalIngots, stack: 20 },
          { icon: 'nails', name: t('钉子 (Nails)', 'Nails'), qty: nails, stack: 20 },
          { icon: 'rope', name: t('绳子 (Ropes)', 'Ropes'), qty: ropes, stack: 20, note: t('需 ' + (ropes * 2) + ' 棕榈叶', (ropes * 2) + ' Palm Leaves') },
          { icon: 'circuit_board', name: t('电路板 (Circuit Boards)', 'Circuit Boards'), qty: circuitBoards, stack: 10 },
          { icon: 'raft_anchor', name: t('铰链 (Hinges)', 'Hinges'), qty: hinges, stack: 10 }
        ]
      };
    }

    let metrics = { cell: 22, pad: 10 };

    function drawCanvas() {
      const wrapW = canvas.parentElement ? canvas.parentElement.clientWidth - 16 : 680;
      const targetW = Math.min(720, Math.max(260, wrapW));
      const pad = targetW < 360 ? 6 : 10;
      const cell = Math.max(8, Math.min(24, Math.floor((targetW - pad * 2) / COLS)));
      const cssW = COLS * cell + pad * 2;
      const cssH = ROWS * cell + pad * 2;
      const dpr = Math.min(2, window.devicePixelRatio || 1);

      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      canvas.style.width = cssW + 'px';
      canvas.style.height = cssH + 'px';
      metrics = { cell: cell, pad: pad };

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;

      const waterSp = atlas.getSprite('water');
      const ocean = findOceanReachable();

      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          const px = pad + x * cell;
          const py = pad + y * cell;
          const v = grid[y][x];
          if (v === CELL.EMPTY) {
            ctx.drawImage(waterSp.side, px, py, cell, cell);
            ctx.strokeStyle = 'rgba(255,255,255,0.06)';
            ctx.strokeRect(px + 0.5, py + 0.5, cell, cell);
            continue;
          }
          const sp = atlas.getSprite(CELL_SPRITE[v] || 'raft_plank');
          ctx.drawImage(sp.side, px, py, cell, cell);
          if (v === CELL.FOUNDATION && isExposedToShark(x, y, ocean)) {
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 2;
            ctx.strokeRect(px + 1, py + 1, cell - 2, cell - 2);
          }
        }
      }

      // Vertical symmetry guide line when Mirror X is ON
      if (mirrorX) {
        const midX = pad + (COLS / 2) * cell;
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(midX, pad);
        ctx.lineTo(midX, pad + ROWS * cell);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    function renderAll() {
      const s = analyzeRaft();
      statFoundations.textContent = String(s.foundations);
      statNets.textContent = String(s.nets);
      statEngines.textContent = s.engines + ' / ' + s.requiredEngines;
      statArmored.textContent = String(s.armored);

      if (s.foundations === 0) {
        engineBanner.className = 'notice';
        engineBanner.textContent = t('拖动鼠标绘制木筏（默认已开启左右镜像对称，画大船快一倍！）。', 'Drag to paint your raft (Mirror X symmetry is ON by default!).');
      } else if (s.engines > 6) {
        engineBanner.className = 'notice notice-warn';
        engineBanner.textContent = t('当前 ' + s.engines + ' 台引擎：Raft 6 台即达上限（推无限面积），多余引擎不提速还耗油。', s.engines + ' engines placed: 6 is the hard cap for infinite foundations.');
      } else if (s.engines >= s.requiredEngines) {
        engineBanner.className = 'notice notice-ok';
        engineBanner.textContent = s.engines === 6
          ? t('动力拉满！已达 6 引擎上限，可全速推动无限面积巨舰。', 'Max power! 6 engines push unlimited foundations at full speed.')
          : t('满速航行：' + s.engines + ' 台引擎可推 ' + (s.engines * 100) + ' 格地基（剩余冗余 ' + (s.engines * 100 - s.foundations) + ' 格）。', 'Full speed: ' + s.engines + ' engine(s) power up to ' + (s.engines * 100) + ' foundations.');
      } else {
        engineBanner.className = 'notice notice-err';
        engineBanner.textContent = t('动力不足！' + s.foundations + ' 格地基至少需 ' + s.requiredEngines + ' 台引擎，还差 ' + (s.requiredEngines - s.engines) + ' 台。', 'Underpowered! Add ' + (s.requiredEngines - s.engines) + ' more engine(s) for full speed.');
      }

      if (s.foundations === 0) {
        sharkBanner.className = 'notice';
        sharkBanner.textContent = t('红框地基表示暴露在海水中会被鲨鱼咬。', 'Red-bordered tiles are shark bite targets.');
      } else if (s.exposedUnarmored === 0 && s.exposedEngines === 0) {
        sharkBanner.className = 'notice notice-ok';
        sharkBanner.textContent = t('全船 100% 防鲨！最外圈金属加固完整，鲨鱼咬不动任何部位。', '100% Shark-Proof! Outer ocean perimeter is fully armored.');
      } else {
        sharkBanner.className = 'notice notice-warn';
        sharkBanner.textContent = t('有 ' + s.exposedUnarmored + ' 格红框外圈地基会被鲨鱼咬！点左侧“一键自动加固外圈”立即省料防护。', s.exposedUnarmored + ' red-bordered outer tile(s) exposed to Bruce! Click "Auto-Armor Outer".');
      }

      // Live Biofuel Burn Calculator (Verified: 10 min manual, 12 min via Fuel Tank pipe!)
      if (biofuelOut) {
        const activeEng = Math.min(6, Math.max(0, s.engines));
        if (activeEng === 0) {
          biofuelOut.textContent = t('放置引擎后，这里自动计算每小时生物燃料与蜂巢消耗。', 'Place an engine to compute hourly biofuel & honeycomb needs.');
        } else {
          const cansPerHourPipe = activeEng * 5; // 60 / 12 = 5 cans/hr per engine via tank
          const cansPerHourManual = activeEng * 6; // 60 / 10 = 6 cans/hr manual
          biofuelOut.textContent = t(
            '当前 ' + activeEng + ' 台引擎满载航行 1 小时：接油箱管道消耗 ' + cansPerHourPipe + ' 罐生物燃料（12分钟/罐，需 ' + cansPerHourPipe + ' 个蜂巢）；手动塞油消耗 ' + cansPerHourManual + ' 罐（10分钟/罐）。',
            activeEng + ' engine(s) for 1 hour: ' + cansPerHourPipe + ' Biofuel cans via Fuel Tank pipe (12 min/can, ' + cansPerHourPipe + ' honeycombs) vs ' + cansPerHourManual + ' cans manual (10 min/can).'
          );
        }
      }

      matBody.innerHTML = s.materials
        .filter(function (m) { return m.qty > 0; })
        .map(function (m) {
          const sp = atlas.getSprite(m.icon);
          const noteHtml = m.note ? ' <span style="color:var(--text-soft);font-size:0.78rem">(' + m.note + ')</span>' : '';
          return (
            '<tr>' +
              '<td style="display:flex;align-items:center;gap:8px"><img class="px-icon-sm" src="' + sp.dataUrl + '" alt=""><span>' + m.name + noteHtml + '</span></td>' +
              '<td class="mono"><strong>' + m.qty + '</strong></td>' +
              '<td class="mono">' + formatStacks(m.qty, m.stack) + '</td>' +
            '</tr>'
          );
        }).join('') || '<tr><td colspan="3" style="color:var(--text-soft)">' + t('暂无材料', 'No materials yet') + '</td></tr>';

      drawCanvas();
    }

    function renderStoryChecklist() {
      if (!storyListEl) return;
      const done = storageGet('bt_raft_story_done', {});
      storyListEl.innerHTML = STORY_ISLANDS.map(function (isl) {
        const checked = !!done[isl.id];
        return (
          '<label style="display:flex;align-items:flex-start;gap:10px;padding:9px 10px;border-radius:8px;border:1px solid var(--border);background:var(--bg-canvas);cursor:pointer;opacity:' + (checked ? '0.58' : '1') + '">' +
            '<input type="checkbox" data-story-id="' + isl.id + '" ' + (checked ? 'checked' : '') + ' style="margin-top:4px">' +
            '<span><strong>' + escapeHtml(lang === 'zh' ? isl.zh : isl.en) + '</strong>' +
            '<div style="font-size:0.8rem;color:var(--text-muted)">' + escapeHtml(t('核心解锁蓝图：' + isl.bp_zh, 'Key Blueprints: ' + isl.bp_en)) + '</div></span>' +
          '</label>'
        );
      }).join('');

      storyListEl.querySelectorAll('[data-story-id]').forEach(function (cb) {
        cb.addEventListener('change', function () {
          done[cb.dataset.storyId] = cb.checked;
          storageSet('bt_raft_story_done', done);
          renderStoryChecklist();
        });
      });
    }

    function paintAt(ev) {
      const rect = canvas.getBoundingClientRect();
      const sx = parseFloat(canvas.style.width) / rect.width;
      const sy = parseFloat(canvas.style.height) / rect.height;
      const gx = Math.floor(((ev.clientX - rect.left) * sx - metrics.pad) / metrics.cell);
      const gy = Math.floor(((ev.clientY - rect.top) * sy - metrics.pad) / metrics.cell);
      if (gx < 0 || gy < 0 || gx >= COLS || gy >= ROWS) return;
      const mx = COLS - 1 - gx;
      const changedA = grid[gy][gx] !== activeDrawValue;
      const changedB = mirrorX && grid[gy][mx] !== activeDrawValue;
      if (!changedA && !changedB) return;
      grid[gy][gx] = activeDrawValue;
      if (mirrorX) grid[gy][mx] = activeDrawValue;
      saveState();
      renderAll();
    }

    canvas.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
    canvas.addEventListener('pointerdown', function (ev) {
      pushUndo();
      isDrawing = true;
      activeDrawValue = ev.button === 2 ? CELL.EMPTY : brush;
      canvas.setPointerCapture(ev.pointerId);
      paintAt(ev);
    });
    canvas.addEventListener('pointermove', function (ev) { if (isDrawing) paintAt(ev); });
    canvas.addEventListener('pointerup', function () { isDrawing = false; });
    canvas.addEventListener('pointercancel', function () { isDrawing = false; });

    brushBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        brush = parseInt(btn.dataset.brush, 10);
        brushBtns.forEach(function (b) { b.classList.toggle('active', b === btn); });
      });
    });

    presetBtns.forEach(function (btn) {
      btn.addEventListener('click', function () { applyPreset(btn.dataset.preset); });
    });

    if (btnMirror) {
      btnMirror.addEventListener('click', function () {
        mirrorX = !mirrorX;
        btnMirror.classList.toggle('active', mirrorX);
        btnMirror.textContent = mirrorX ? t('左右镜像对称：开', 'Mirror X: ON') : t('左右镜像对称：关', 'Mirror X: OFF');
        drawCanvas();
      });
    }

    if (btnUndo) {
      btnUndo.addEventListener('click', function () {
        if (!undoStack.length) { toast(t('没有可撤销的操作', 'Nothing to undo')); return; }
        grid = undoStack.pop();
        saveState();
        renderAll();
      });
    }

    btnAutoArmor.addEventListener('click', function () { autoArmorPerimeter(false); });
    btnStripInner.addEventListener('click', function () { autoArmorPerimeter(true); });
    btnClear.addEventListener('click', function () { pushUndo(); grid = createEmptyGrid(); saveState(); renderAll(); });
    btnExport.addEventListener('click', function () {
      const a = document.createElement('a');
      a.download = 'basetools-raft-shipyard.png';
      a.href = canvas.toDataURL('image/png');
      a.click();
      toast(t('木筏设计图已保存 PNG', 'Saved Raft blueprint PNG'));
    });

    window.addEventListener('resize', drawCanvas);
    if (!loadState()) applyPreset('starter');
    else renderAll();
    renderStoryChecklist();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initRaftPlanner);
  } else {
    initRaftPlanner();
  }
})();
