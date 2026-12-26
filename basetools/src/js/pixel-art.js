/* BaseTools V2 — Image to Real Minecraft Block Pixel Art Blueprint + .mcfunction Exporter */
(function () {
  'use strict';

  function initPixelArt() {
    const root = document.getElementById('pixelart-app');
    if (!root || !window.BaseTools || !window.PixelAtlas) return;

    const { t, lang, escapeHtml, formatStacks, toast } = window.BaseTools;
    const atlas = window.PixelAtlas;

    const PALETTE_IDS = [
      'stone_bricks', 'cobblestone', 'deepslate_tiles', 'bricks', 'nether_bricks',
      'oak_planks', 'oak_log', 'spruce_planks', 'spruce_log', 'dark_oak_planks',
      'birch_planks', 'cherry_planks', 'quartz_block', 'white_concrete', 'gray_concrete',
      'black_concrete', 'cyan_concrete', 'blue_concrete', 'orange_concrete', 'yellow_concrete',
      'red_terracotta', 'sandstone', 'red_wool', 'white_wool', 'grass_block',
      'snow_block', 'leaves', 'cherry_leaves', 'obsidian', 'water',
      'iron_block', 'copper_block', 'sea_lantern', 'glowstone', 'magma_block',
      'gold_block', 'diamond_block', 'emerald_block'
    ];

    const fileInput = root.querySelector('#pa-file');
    const widthSlider = root.querySelector('#pa-width');
    const widthVal = root.querySelector('#pa-width-val');
    const survivalCheck = root.querySelector('#pa-survival-only');
    const demoBtns = root.querySelectorAll('[data-pa-demo]');
    const canvas = root.querySelector('#pa-canvas');
    const ctx = canvas.getContext('2d');
    const hoverTip = root.querySelector('#pa-hover');
    const statSize = root.querySelector('#pa-stat-size');
    const statTotal = root.querySelector('#pa-stat-total');
    const matList = root.querySelector('#pa-materials');
    const btnPng = root.querySelector('#pa-export-png');
    const btnMc = root.querySelector('#pa-export-mc');

    let sourceCanvas = null;
    let mappedGrid = []; // [y][x] = blockId
    let renderCell = 16;

    function nearestBlock(r, g, b, survivalOnly) {
      let best = 'stone_bricks';
      let bestDist = Infinity;
      for (let i = 0; i < PALETTE_IDS.length; i++) {
        const id = PALETTE_IDS[i];
        const def = atlas.BLOCKS[id];
        if (!def || !def.rgb) continue;
        if (survivalOnly && !def.survival) continue;
        const dr = r - def.rgb[0];
        const dg = g - def.rgb[1];
        const db = b - def.rgb[2];
        // Weighted human perception RGB distance
        const dist = dr * dr * 0.30 + dg * dg * 0.59 + db * db * 0.11;
        if (dist < bestDist) {
          bestDist = dist;
          best = id;
        }
      }
      return best;
    }

    function makeDemoCanvas(kind) {
      const c = document.createElement('canvas');
      c.width = 24;
      c.height = 24;
      const g = c.getContext('2d');
      if (kind === 'creeper') {
        g.fillStyle = '#5ea83c'; g.fillRect(0, 0, 24, 24);
        g.fillStyle = '#3c7a26';
        for (let i = 0; i < 24; i += 3) g.fillRect(i, (i * 5) % 24, 3, 3);
        g.fillStyle = '#14111f';
        g.fillRect(4, 5, 5, 5);
        g.fillRect(15, 5, 5, 5);
        g.fillRect(9, 10, 6, 4);
        g.fillRect(6, 12, 12, 6);
        g.fillRect(6, 18, 4, 4);
        g.fillRect(14, 18, 4, 4);
      } else if (kind === 'sword') {
        g.fillStyle = '#1f2937'; g.fillRect(0, 0, 24, 24);
        // Diagonal diamond blade
        for (let i = 0; i < 12; i++) {
          g.fillStyle = '#62ede4'; g.fillRect(18 - i, 4 + i, 3, 3);
          g.fillStyle = '#e8fafa'; g.fillRect(19 - i, 4 + i, 1, 2);
        }
        // Gold guard & oak handle
        g.fillStyle = '#f6d03d'; g.fillRect(5, 13, 6, 2); g.fillRect(9, 15, 2, 4);
        g.fillStyle = '#a2824e'; g.fillRect(4, 17, 3, 3); g.fillRect(3, 19, 3, 2);
      } else {
        // Shinobi Village Crest / Leaf Swirl emblem!
        g.fillStyle = '#e5e7eb'; g.fillRect(0, 0, 24, 24);
        g.fillStyle = '#b91c1c'; g.fillRect(1, 1, 22, 2); g.fillRect(1, 21, 22, 2);
        g.fillStyle = '#1e293b';
        // Swirl ring + leaf tip
        for (let a = 0; a < 360; a += 6) {
          const rad = a * Math.PI / 180;
          const r = 7 - (a / 360) * 5;
          const x = Math.round(12 + Math.cos(rad) * r);
          const y = Math.round(12 + Math.sin(rad) * r);
          g.fillRect(x, y, 2, 2);
        }
        g.fillStyle = '#a12722';
        g.fillRect(18, 8, 4, 3); g.fillRect(4, 14, 3, 4);
      }
      return c;
    }

    function processImage() {
      if (!sourceCanvas) return;
      const targetW = parseInt(widthSlider.value, 10) || 24;
      widthVal.textContent = String(targetW);
      const aspect = sourceCanvas.height / sourceCanvas.width;
      const targetH = Math.max(8, Math.min(64, Math.round(targetW * aspect)));

      const tmp = document.createElement('canvas');
      tmp.width = targetW;
      tmp.height = targetH;
      const tctx = tmp.getContext('2d');
      tctx.drawImage(sourceCanvas, 0, 0, targetW, targetH);
      const data = tctx.getImageData(0, 0, targetW, targetH).data;

      const survivalOnly = survivalCheck.checked;
      mappedGrid = [];
      const counts = {};

      for (let y = 0; y < targetH; y++) {
        const row = [];
        for (let x = 0; x < targetW; x++) {
          const idx = (y * targetW + x) * 4;
          const a = data[idx + 3];
          if (a < 40) {
            row.push(null);
            continue;
          }
          const bid = nearestBlock(data[idx], data[idx + 1], data[idx + 2], survivalOnly);
          row.push(bid);
          counts[bid] = (counts[bid] || 0) + 1;
        }
        mappedGrid.push(row);
      }

      // Render using REAL 16x16 pixel block textures!
      const wrapW = canvas.parentElement ? canvas.parentElement.clientWidth - 16 : 600;
      const maxCss = Math.min(600, Math.max(250, wrapW));
      renderCell = Math.max(8, Math.min(24, Math.floor(maxCss / Math.max(targetW, targetH))));
      const cssW = targetW * renderCell;
      const cssH = targetH * renderCell;
      const dpr = Math.min(2, window.devicePixelRatio || 1);

      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      canvas.style.width = cssW + 'px';
      canvas.style.height = cssH + 'px';

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#090c10';
      ctx.fillRect(0, 0, cssW, cssH);

      let totalBlocks = 0;
      for (let y = 0; y < targetH; y++) {
        for (let x = 0; x < targetW; x++) {
          const bid = mappedGrid[y][x];
          if (!bid) continue;
          totalBlocks++;
          const sp = atlas.getSprite(bid);
          ctx.drawImage(sp.side, x * renderCell, y * renderCell, renderCell, renderCell);
        }
      }

      statSize.textContent = targetW + ' × ' + targetH;
      statTotal.textContent = totalBlocks.toLocaleString();

      const sorted = Object.keys(counts)
        .map(function (id) { return { id: id, qty: counts[id], sp: atlas.getSprite(id) }; })
        .sort(function (a, b) { return b.qty - a.qty; });

      matList.innerHTML = sorted.map(function (item) {
        const label = lang === 'zh' ? item.sp.def.zh : item.sp.def.en;
        return (
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:7px 4px;border-bottom:1px solid var(--border)">' +
            '<span style="display:inline-flex;align-items:center;gap:10px">' +
              '<img class="px-icon" src="' + item.sp.dataUrl + '" alt="' + escapeHtml(label) + '">' +
              '<span><strong>' + escapeHtml(label) + '</strong>' +
              '<div style="font-size:0.76rem;color:var(--text-soft)">' + escapeHtml(formatStacks(item.qty, 64)) + '</div></span>' +
            '</span>' +
            '<span class="mono" style="font-weight:800">×' + item.qty + '</span>' +
          '</div>'
        );
      }).join('');
    }

    canvas.addEventListener('pointermove', function (ev) {
      if (!mappedGrid.length) return;
      const rect = canvas.getBoundingClientRect();
      const sx = parseFloat(canvas.style.width) / rect.width;
      const sy = parseFloat(canvas.style.height) / rect.height;
      const gx = Math.floor(((ev.clientX - rect.left) * sx) / renderCell);
      const gy = Math.floor(((ev.clientY - rect.top) * sy) / renderCell);
      if (gy < 0 || gy >= mappedGrid.length || gx < 0 || gx >= mappedGrid[0].length) return;
      const bid = mappedGrid[gy][gx];
      if (!bid) return;
      const def = atlas.BLOCKS[bid];
      hoverTip.textContent = t(
        '坐标 (' + (gx + 1) + ', ' + (gy + 1) + ')：' + def.zh + ' (' + def.mcId + ')',
        'Cell (' + (gx + 1) + ', ' + (gy + 1) + '): ' + def.en + ' (' + def.mcId + ')'
      );
    });

    fileInput.addEventListener('change', function () {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function (e) {
        const img = new Image();
        img.onload = function () {
          const c = document.createElement('canvas');
          c.width = img.width;
          c.height = img.height;
          c.getContext('2d').drawImage(img, 0, 0);
          sourceCanvas = c;
          processImage();
          toast(t('已将你的图片转换成真实 MC 方块蓝图！', 'Converted your image into real Minecraft blocks!'));
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });

    demoBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        sourceCanvas = makeDemoCanvas(btn.dataset.paDemo);
        processImage();
      });
    });

    widthSlider.addEventListener('input', processImage);
    survivalCheck.addEventListener('change', processImage);

    btnPng.addEventListener('click', function () {
      const a = document.createElement('a');
      a.download = 'basetools-pixelart.png';
      a.href = canvas.toDataURL('image/png');
      a.click();
      toast(t('方块像素画蓝图已保存 PNG', 'Saved pixel-art blueprint PNG'));
    });

    btnMc.addEventListener('click', function () {
      if (!mappedGrid.length) return;
      const h = mappedGrid.length;
      const lines = ['# BaseTools Image-to-Minecraft Pixel Wall (.mcfunction)'];
      for (let y = 0; y < h; y++) {
        const mcY = h - 1 - y; // top of image goes higher in Y
        for (let x = 0; x < mappedGrid[y].length; x++) {
          const bid = mappedGrid[y][x];
          if (!bid) continue;
          const mcId = atlas.BLOCKS[bid].mcId || 'minecraft:stone_bricks';
          lines.push('setblock ~' + x + ' ~' + mcY + ' ~2 ' + mcId);
        }
      }
      const blob = new Blob([lines.join('\n') + '\n'], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.download = 'basetools-pixelart.mcfunction';
      a.href = url;
      a.click();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      toast(t('已导出 .mcfunction 一键建墙指令文件！', 'Exported .mcfunction pixel wall script!'));
    });

    window.addEventListener('resize', processImage);
    sourceCanvas = makeDemoCanvas('creeper');
    processImage();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPixelArt);
  } else {
    initPixelArt();
  }
})();
