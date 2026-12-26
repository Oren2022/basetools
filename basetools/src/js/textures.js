/* BaseTools V3 — Expanded 42+ Procedural 16x16 Pixel-Art Texture & 3x3 Crafting Recipe Atlas
   Covers Medieval, Modern, Oriental, Cherry, Nether, Desert, Sci-Fi & Raft blocks with authentic recipes. */
(function () {
  'use strict';

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeCanvas16(drawFn) {
    const c = document.createElement('canvas');
    c.width = 16;
    c.height = 16;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    drawFn(ctx);
    return c;
  }

  function fillNoise(ctx, colors, seed) {
    const rng = mulberry32(seed);
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        ctx.fillStyle = colors[Math.floor(rng() * colors.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  function drawPlanks(ctx, palette, lineColor, hiColor, seed) {
    fillNoise(ctx, palette, seed);
    ctx.fillStyle = lineColor;
    [3, 7, 11, 15].forEach(function (y) { ctx.fillRect(0, y, 16, 1); });
    ctx.fillRect(4, 0, 1, 4); ctx.fillRect(12, 4, 1, 4);
    ctx.fillRect(7, 8, 1, 4); ctx.fillRect(2, 12, 1, 4);
    ctx.fillStyle = hiColor;
    [0, 4, 8, 12].forEach(function (y) { ctx.fillRect(0, y, 16, 1); });
  }

  function drawMetalBlock(ctx, dark, mid, bright, hi) {
    ctx.fillStyle = dark; ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = bright; ctx.fillRect(1, 1, 14, 14);
    ctx.fillStyle = hi; ctx.fillRect(2, 2, 5, 5);
    ctx.fillStyle = mid; ctx.fillRect(4, 4, 9, 9);
    ctx.fillStyle = dark; ctx.fillRect(0, 14, 16, 2); ctx.fillRect(14, 0, 2, 16);
  }

  function shadeCanvas(src, factor) {
    const c = document.createElement('canvas');
    c.width = 16;
    c.height = 16;
    const ctx = c.getContext('2d');
    ctx.drawImage(src, 0, 0);
    const img = ctx.getImageData(0, 0, 16, 16);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      d[i] = Math.min(255, Math.round(d[i] * factor));
      d[i + 1] = Math.min(255, Math.round(d[i + 1] * factor));
      d[i + 2] = Math.min(255, Math.round(d[i + 2] * factor));
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }

  const BLOCKS = {
    // --- Stone & Castle ---
    stone_bricks: {
      mcId: 'minecraft:stone_bricks', zh: '石砖', en: 'Stone Bricks', stack: 64, rgb: [122, 122, 122], survival: true,
      draw: function (ctx) {
        fillNoise(ctx, ['#7d7d7d', '#868686', '#747474', '#8e8e8e'], 101);
        ctx.fillStyle = '#4e4e4e';
        ctx.fillRect(0, 0, 16, 1); ctx.fillRect(0, 7, 16, 1); ctx.fillRect(0, 15, 16, 1);
        ctx.fillRect(7, 0, 1, 8); ctx.fillRect(0, 7, 1, 8); ctx.fillRect(15, 7, 1, 8);
        ctx.fillStyle = '#a2a2a2';
        ctx.fillRect(1, 1, 6, 1); ctx.fillRect(8, 1, 7, 1); ctx.fillRect(1, 8, 14, 1);
      }
    },
    mossy_stone_bricks: {
      mcId: 'minecraft:mossy_stone_bricks', zh: '苔石砖', en: 'Mossy Stone Bricks', stack: 64, rgb: [110, 126, 98], survival: true,
      draw: function (ctx) {
        BLOCKS.stone_bricks.draw(ctx);
        const rng = mulberry32(102);
        const moss = ['#4d6b35', '#5e8141', '#3f5a2b'];
        for (let i = 0; i < 34; i++) {
          ctx.fillStyle = moss[Math.floor(rng() * moss.length)];
          ctx.fillRect(Math.floor(rng() * 16), Math.floor(rng() * 16), 1 + (rng() > 0.65 ? 1 : 0), 1);
        }
      }
    },
    cobblestone: {
      mcId: 'minecraft:cobblestone', zh: '圆石', en: 'Cobblestone', stack: 64, rgb: [127, 127, 127], survival: true,
      draw: function (ctx) {
        fillNoise(ctx, ['#7b7b7b', '#6d6d6d', '#8a8a8a', '#5d5d5d'], 103);
        ctx.fillStyle = '#4a4a4a';
        ctx.fillRect(0, 4, 16, 1); ctx.fillRect(0, 10, 16, 1);
        ctx.fillRect(5, 0, 1, 5); ctx.fillRect(11, 0, 1, 5);
        ctx.fillRect(3, 5, 1, 6); ctx.fillRect(9, 5, 1, 6);
        ctx.fillRect(6, 11, 1, 5); ctx.fillRect(13, 11, 1, 5);
        ctx.fillStyle = '#9c9c9c';
        ctx.fillRect(1, 1, 3, 2); ctx.fillRect(7, 1, 3, 2);
        ctx.fillRect(5, 6, 3, 2); ctx.fillRect(11, 6, 4, 2);
        ctx.fillRect(1, 12, 4, 2); ctx.fillRect(8, 12, 4, 2);
      }
    },
    stone: {
      mcId: 'minecraft:stone', zh: '石头', en: 'Stone', stack: 64, rgb: [125, 125, 125], survival: true,
      draw: function (ctx) { fillNoise(ctx, ['#7d7d7d', '#848484', '#767676', '#8d8d8d', '#6e6e6e'], 104); }
    },
    deepslate_tiles: {
      mcId: 'minecraft:deepslate_tiles', zh: '深板岩瓦', en: 'Deepslate Tiles', stack: 64, rgb: [54, 54, 62], survival: true,
      draw: function (ctx) {
        fillNoise(ctx, ['#383942', '#30313a', '#42444f', '#2a2b33'], 105);
        ctx.fillStyle = '#1b1c22';
        for (let y = 0; y < 16; y += 4) ctx.fillRect(0, y, 16, 1);
        for (let row = 0; row < 4; row++) {
          const offset = (row % 2) * 4;
          for (let x = offset; x < 16; x += 8) ctx.fillRect(x, row * 4, 1, 4);
        }
        ctx.fillStyle = '#505361';
        for (let y = 1; y < 16; y += 4) ctx.fillRect(1, y, 14, 1);
      }
    },
    bricks: {
      mcId: 'minecraft:bricks', zh: '红砖块', en: 'Bricks', stack: 64, rgb: [150, 97, 83], survival: true,
      draw: function (ctx) {
        fillNoise(ctx, ['#9a4c3e', '#8e4336', '#a85647', '#823b2f'], 131);
        ctx.fillStyle = '#c8c2b8';
        for (let y = 0; y < 16; y += 4) ctx.fillRect(0, y, 16, 1);
        for (let row = 0; row < 4; row++) {
          const offset = (row % 2) * 4;
          for (let x = offset; x < 16; x += 8) ctx.fillRect(x, row * 4, 1, 4);
        }
      }
    },
    nether_bricks: {
      mcId: 'minecraft:nether_bricks', zh: '下界砖块', en: 'Nether Bricks', stack: 64, rgb: [44, 22, 26], survival: true,
      draw: function (ctx) {
        fillNoise(ctx, ['#381c22', '#2e161b', '#44232a', '#261116'], 132);
        ctx.fillStyle = '#180a0d';
        for (let y = 0; y < 16; y += 4) ctx.fillRect(0, y, 16, 1);
        for (let row = 0; row < 4; row++) {
          const offset = (row % 2) * 4;
          for (let x = offset; x < 16; x += 8) ctx.fillRect(x, row * 4, 1, 4);
        }
      }
    },
    sandstone: {
      mcId: 'minecraft:cut_sandstone', zh: '切制砂岩', en: 'Cut Sandstone', stack: 64, rgb: [218, 207, 163], survival: true,
      draw: function (ctx) {
        fillNoise(ctx, ['#dfd2a2', '#d4c694', '#e8dcb0', '#cab985'], 113);
        ctx.fillStyle = '#b6a471';
        ctx.fillRect(0, 3, 16, 1); ctx.fillRect(0, 15, 16, 1); ctx.fillRect(8, 3, 1, 12);
      }
    },

    // --- Wood & Timber ---
    oak_planks: {
      mcId: 'minecraft:oak_planks', zh: '橡木木板', en: 'Oak Planks', stack: 64, rgb: [162, 130, 78], survival: true,
      draw: function (ctx) { drawPlanks(ctx, ['#a68550', '#9c7c49', '#b1905a', '#927241'], '#6d532d', '#c1a068', 106); }
    },
    oak_log: {
      mcId: 'minecraft:oak_log', zh: '橡木原木', en: 'Oak Log', stack: 64, rgb: [109, 85, 50], survival: true,
      draw: function (ctx) {
        fillNoise(ctx, ['#6b5232', '#5f482a', '#785d3a', '#533e23'], 107);
        ctx.fillStyle = '#47341c'; for (let x = 2; x < 16; x += 3) ctx.fillRect(x, 0, 1, 16);
        ctx.fillStyle = '#836640'; for (let x = 1; x < 16; x += 4) ctx.fillRect(x, 2, 1, 12);
      },
      drawTop: function (ctx) {
        ctx.fillStyle = '#634b2c'; ctx.fillRect(0, 0, 16, 16);
        ctx.fillStyle = '#b4945e'; ctx.fillRect(2, 2, 12, 12);
        ctx.fillStyle = '#997a49'; ctx.fillRect(4, 4, 8, 8);
        ctx.fillStyle = '#b4945e'; ctx.fillRect(6, 6, 4, 4);
      }
    },
    spruce_planks: {
      mcId: 'minecraft:spruce_planks', zh: '云杉木板', en: 'Spruce Planks', stack: 64, rgb: [114, 84, 48], survival: true,
      draw: function (ctx) { drawPlanks(ctx, ['#735330', '#694b2b', '#7e5c37', '#5e4225'], '#46301a', '#8a663e', 108); }
    },
    spruce_log: {
      mcId: 'minecraft:spruce_log', zh: '云杉原木', en: 'Spruce Log', stack: 64, rgb: [58, 37, 16], survival: true,
      draw: function (ctx) {
        fillNoise(ctx, ['#3b2511', '#311e0d', '#472e16', '#281709'], 109);
        ctx.fillStyle = '#1f1206'; for (let x = 2; x < 16; x += 3) ctx.fillRect(x, 0, 1, 16);
      },
      drawTop: function (ctx) {
        ctx.fillStyle = '#33200e'; ctx.fillRect(0, 0, 16, 16);
        ctx.fillStyle = '#755331'; ctx.fillRect(2, 2, 12, 12);
        ctx.fillStyle = '#5e4124'; ctx.fillRect(4, 4, 8, 8);
      }
    },
    dark_oak_planks: {
      mcId: 'minecraft:dark_oak_planks', zh: '深色橡木板', en: 'Dark Oak Planks', stack: 64, rgb: [66, 43, 20], survival: true,
      draw: function (ctx) { drawPlanks(ctx, ['#472d15', '#3d2511', '#51351b', '#341f0d'], '#241408', '#5e3f22', 133); }
    },
    birch_planks: {
      mcId: 'minecraft:birch_planks', zh: '白桦木板', en: 'Birch Planks', stack: 64, rgb: [192, 175, 121], survival: true,
      draw: function (ctx) { drawPlanks(ctx, ['#c9b882', '#bfa972', '#d4c490', '#b39d68'], '#8f7d4e', '#e0d3a4', 134); }
    },
    cherry_planks: {
      mcId: 'minecraft:cherry_planks', zh: '樱花木板', en: 'Cherry Planks', stack: 64, rgb: [226, 178, 172], survival: true,
      draw: function (ctx) { drawPlanks(ctx, ['#e4b2ad', '#daa39e', '#edc0bb', '#cf9691'], '#a86f6b', '#f6d4d0', 135); }
    },

    // --- Modern, Concrete & Quartz ---
    quartz_block: {
      mcId: 'minecraft:smooth_quartz', zh: '平滑石英块', en: 'Smooth Quartz', stack: 64, rgb: [236, 230, 223], survival: true,
      draw: function (ctx) {
        fillNoise(ctx, ['#efeae4', '#e8e2da', '#f5f1ec', '#e1dad2'], 136);
        ctx.fillStyle = '#d4ccc2'; ctx.fillRect(0, 15, 16, 1); ctx.fillRect(15, 0, 1, 16);
      }
    },
    white_concrete: {
      mcId: 'minecraft:white_concrete', zh: '白色混凝土', en: 'White Concrete', stack: 64, rgb: [207, 213, 214], survival: true,
      draw: function (ctx) { fillNoise(ctx, ['#cfd5d6', '#d6dcdd', '#c7cecf', '#dce1e2'], 137); }
    },
    gray_concrete: {
      mcId: 'minecraft:gray_concrete', zh: '灰色混凝土', en: 'Gray Concrete', stack: 64, rgb: [54, 57, 61], survival: true,
      draw: function (ctx) { fillNoise(ctx, ['#383b40', '#33363b', '#40444a', '#2e3136'], 138); }
    },
    black_concrete: {
      mcId: 'minecraft:black_concrete', zh: '黑色混凝土', en: 'Black Concrete', stack: 64, rgb: [14, 16, 21], survival: true,
      draw: function (ctx) { fillNoise(ctx, ['#12141a', '#0e1015', '#181b22', '#0a0b0f'], 139); }
    },
    cyan_concrete: {
      mcId: 'minecraft:cyan_concrete', zh: '青色混凝土', en: 'Cyan Concrete', stack: 64, rgb: [21, 119, 136], survival: true,
      draw: function (ctx) { fillNoise(ctx, ['#157788', '#126b7a', '#1b8597', '#105f6d'], 140); }
    },
    blue_concrete: {
      mcId: 'minecraft:blue_concrete', zh: '蓝色混凝土', en: 'Blue Concrete', stack: 64, rgb: [44, 46, 143], survival: true,
      draw: function (ctx) { fillNoise(ctx, ['#2e3496', '#282d87', '#353ca6', '#232778'], 141); }
    },
    orange_concrete: {
      mcId: 'minecraft:orange_concrete', zh: '橙色混凝土', en: 'Orange Concrete', stack: 64, rgb: [224, 97, 1], survival: true,
      draw: function (ctx) { fillNoise(ctx, ['#e06101', '#d25800', '#eb6e10', '#c45000'], 142); }
    },
    yellow_concrete: {
      mcId: 'minecraft:yellow_concrete', zh: '黄色混凝土', en: 'Yellow Concrete', stack: 64, rgb: [240, 175, 21], survival: true,
      draw: function (ctx) { fillNoise(ctx, ['#f0af15', '#e4a40e', '#f7bc2b', '#d99909'], 143); }
    },
    red_terracotta: {
      mcId: 'minecraft:red_terracotta', zh: '红色陶瓦 (中式红墙)', en: 'Red Terracotta', stack: 64, rgb: [143, 61, 46], survival: true,
      draw: function (ctx) {
        fillNoise(ctx, ['#963c2d', '#8c3728', '#a04434', '#823123'], 110);
        ctx.fillStyle = '#6c271c'; ctx.fillRect(0, 7, 16, 1); ctx.fillRect(0, 15, 16, 1);
      }
    },

    // --- Precious, Lighting & Special ---
    iron_block: {
      mcId: 'minecraft:iron_block', zh: '铁块', en: 'Block of Iron', stack: 64, rgb: [220, 220, 220], survival: true,
      draw: function (ctx) { drawMetalBlock(ctx, '#94a3b8', '#d4dce6', '#e2e8f0', '#ffffff'); }
    },
    gold_block: {
      mcId: 'minecraft:gold_block', zh: '金块 (金瓦/信标)', en: 'Block of Gold', stack: 64, rgb: [246, 208, 61], survival: false,
      draw: function (ctx) { drawMetalBlock(ctx, '#c88b14', '#f2c335', '#fae15a', '#fff59d'); }
    },
    diamond_block: {
      mcId: 'minecraft:diamond_block', zh: '钻石块', en: 'Block of Diamond', stack: 64, rgb: [98, 237, 228], survival: false,
      draw: function (ctx) { drawMetalBlock(ctx, '#2b948e', '#4adbd2', '#62ede4', '#b9fff9'); }
    },
    emerald_block: {
      mcId: 'minecraft:emerald_block', zh: '绿宝石块', en: 'Block of Emerald', stack: 64, rgb: [42, 203, 87], survival: false,
      draw: function (ctx) { drawMetalBlock(ctx, '#15803d', '#22c55e', '#4ade80', '#bbf7d0'); }
    },
    copper_block: {
      mcId: 'minecraft:cut_copper', zh: '切制铜块', en: 'Cut Copper', stack: 64, rgb: [192, 107, 79], survival: true,
      draw: function (ctx) { drawMetalBlock(ctx, '#9a4f36', '#c26b4f', '#d98265', '#f3ab93'); }
    },
    sea_lantern: {
      mcId: 'minecraft:sea_lantern', zh: '海晶灯 (现代照明)', en: 'Sea Lantern', stack: 64, rgb: [172, 215, 207], survival: true,
      draw: function (ctx) {
        ctx.fillStyle = '#6da7a0'; ctx.fillRect(0, 0, 16, 16);
        ctx.fillStyle = '#a5dcd5'; ctx.fillRect(2, 2, 12, 12);
        ctx.fillStyle = '#e0fffa'; ctx.fillRect(4, 4, 8, 8);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(6, 6, 4, 4);
      }
    },
    glowstone: {
      mcId: 'minecraft:glowstone', zh: '荧石', en: 'Glowstone', stack: 64, rgb: [224, 184, 102], survival: true,
      draw: function (ctx) { fillNoise(ctx, ['#f3cf68', '#c88d32', '#ffeb99', '#996420', '#e3b34c'], 144); }
    },
    magma_block: {
      mcId: 'minecraft:magma_block', zh: '岩浆块', en: 'Magma Block', stack: 64, rgb: [142, 63, 31], survival: true,
      draw: function (ctx) {
        fillNoise(ctx, ['#3a1814', '#4d1f17', '#2b100d', '#f97316', '#facc15'], 145);
        ctx.fillStyle = '#ff6b00'; ctx.fillRect(3, 5, 4, 2); ctx.fillRect(9, 10, 5, 2);
        ctx.fillStyle = '#fef08a'; ctx.fillRect(4, 5, 2, 1); ctx.fillRect(10, 10, 2, 1);
      }
    },
    glass: {
      mcId: 'minecraft:glass', zh: '玻璃 (落地窗)', en: 'Glass', stack: 64, rgb: [185, 225, 240], survival: true, translucent: true,
      draw: function (ctx) {
        ctx.fillStyle = 'rgba(170, 224, 248, 0.38)'; ctx.fillRect(0, 0, 16, 16);
        ctx.fillStyle = '#d6f2ff';
        ctx.fillRect(0, 0, 16, 1); ctx.fillRect(0, 15, 16, 1); ctx.fillRect(0, 0, 1, 16); ctx.fillRect(15, 0, 1, 16);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(3, 3, 2, 1); ctx.fillRect(2, 4, 2, 1); ctx.fillRect(11, 11, 2, 1); ctx.fillRect(10, 12, 2, 1);
      }
    },
    iron_bars: {
      mcId: 'minecraft:iron_bars', zh: '铁栏杆', en: 'Iron Bars', stack: 64, rgb: [137, 140, 144], survival: true,
      draw: function (ctx) {
        ctx.fillStyle = '#252930'; ctx.fillRect(0, 0, 16, 16);
        ctx.fillStyle = '#9aa3ad';
        [2, 7, 12].forEach(function (x) { ctx.fillRect(x, 0, 2, 16); });
        [3, 11].forEach(function (y) { ctx.fillRect(0, y, 16, 2); });
        ctx.fillStyle = '#d0d7df'; [2, 7, 12].forEach(function (x) { ctx.fillRect(x, 0, 1, 16); });
      }
    },
    red_wool: {
      mcId: 'minecraft:red_wool', zh: '红色羊毛 (旗帜)', en: 'Red Wool', stack: 64, rgb: [161, 39, 34], survival: true,
      draw: function (ctx) { fillNoise(ctx, ['#a62621', '#97211d', '#b52f29', '#8a1c18'], 116); }
    },
    white_wool: {
      mcId: 'minecraft:white_wool', zh: '白色羊毛 (风帆)', en: 'White Wool', stack: 64, rgb: [233, 236, 236], survival: true,
      draw: function (ctx) { fillNoise(ctx, ['#eceeee', '#e0e3e3', '#f4f6f6', '#d6dada'], 117); }
    },
    grass_block: {
      mcId: 'minecraft:grass_block', zh: '草方块', en: 'Grass Block', stack: 64, rgb: [110, 166, 72], survival: true,
      draw: function (ctx) {
        fillNoise(ctx, ['#866043', '#79553a', '#936b4c', '#6e4c33'], 118);
        const rng = mulberry32(119);
        for (let x = 0; x < 16; x++) {
          const drop = 3 + Math.floor(rng() * 3);
          for (let y = 0; y < drop; y++) {
            ctx.fillStyle = y === 0 ? '#6fb649' : (rng() > 0.5 ? '#5ea33c' : '#4f8f32');
            ctx.fillRect(x, y, 1, 1);
          }
        }
      },
      drawTop: function (ctx) { fillNoise(ctx, ['#6eb447', '#61a53d', '#79be51', '#589735'], 120); }
    },
    snow_block: {
      mcId: 'minecraft:snow_block', zh: '雪块', en: 'Snow Block', stack: 64, rgb: [245, 250, 255], survival: true,
      draw: function (ctx) { fillNoise(ctx, ['#f4f9ff', '#e8f3fe', '#ffffff', '#ddebfa'], 146); }
    },
    water: {
      mcId: 'minecraft:water', zh: '水 (泳池/护城河)', en: 'Water', stack: 64, rgb: [45, 118, 210], survival: true, translucent: true,
      draw: function (ctx) {
        fillNoise(ctx, ['#256fd1', '#2c7ae0', '#1f64c2', '#3887ea'], 121);
        ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fillRect(2, 4, 5, 1); ctx.fillRect(9, 10, 5, 1);
      }
    },
    leaves: {
      mcId: 'minecraft:oak_leaves', zh: '橡树树叶', en: 'Oak Leaves', stack: 64, rgb: [63, 122, 40], survival: true,
      draw: function (ctx) { fillNoise(ctx, ['#3c7a26', '#4a8e31', '#2d611b', '#589f3c', '#255215'], 122); }
    },
    cherry_leaves: {
      mcId: 'minecraft:cherry_leaves', zh: '樱花树叶', en: 'Cherry Leaves', stack: 64, rgb: [243, 179, 203], survival: true,
      draw: function (ctx) { fillNoise(ctx, ['#f4b6ce', '#ea9cb9', '#fbcde0', '#dd89a9', '#ffe1ed'], 147); }
    },
    bookshelf: {
      mcId: 'minecraft:bookshelf', zh: '书架', en: 'Bookshelf', stack: 64, rgb: [148, 118, 72], survival: true,
      draw: function (ctx) {
        BLOCKS.oak_planks.draw(ctx);
        ctx.fillStyle = '#332414'; ctx.fillRect(0, 2, 16, 5); ctx.fillRect(0, 9, 16, 5);
        const books = ['#c0392b', '#2980b9', '#27ae60', '#d4ac0d', '#8e44ad', '#e67e22'];
        for (let i = 0; i < 7; i++) {
          ctx.fillStyle = books[i % books.length]; ctx.fillRect(1 + i * 2, 2, 2, 5);
          ctx.fillStyle = books[(i + 3) % books.length]; ctx.fillRect(1 + i * 2, 9, 2, 5);
        }
      },
      drawTop: function (ctx) { BLOCKS.oak_planks.draw(ctx); }
    },
    obsidian: {
      mcId: 'minecraft:obsidian', zh: '黑曜石', en: 'Obsidian', stack: 64, rgb: [20, 18, 30], survival: true,
      draw: function (ctx) { fillNoise(ctx, ['#14111f', '#1e1730', '#100d19', '#31234d', '#0b0912'], 124); }
    },
    beacon: {
      mcId: 'minecraft:beacon', zh: '信标', en: 'Beacon', stack: 64, rgb: [125, 240, 232], survival: false,
      draw: function (ctx) {
        ctx.fillStyle = '#cbefff'; ctx.fillRect(0, 0, 16, 16);
        ctx.fillStyle = '#181426'; ctx.fillRect(2, 11, 12, 4);
        ctx.fillStyle = '#5eead4'; ctx.fillRect(4, 3, 8, 8);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(6, 5, 4, 4);
        ctx.strokeStyle = '#93c5fd'; ctx.strokeRect(0.5, 0.5, 15, 15);
      }
    },
    torch: {
      mcId: 'minecraft:torch', zh: '火把', en: 'Torch', stack: 64, rgb: [255, 200, 65], survival: true, isTorch: true,
      draw: function (ctx) {
        ctx.clearRect(0, 0, 16, 16);
        ctx.fillStyle = '#6d4c24'; ctx.fillRect(7, 6, 2, 9);
        ctx.fillStyle = '#8b6331'; ctx.fillRect(7, 7, 1, 8);
        ctx.fillStyle = '#ff6b00'; ctx.fillRect(6, 3, 4, 4);
        ctx.fillStyle = '#ffd500'; ctx.fillRect(7, 2, 2, 4);
        ctx.fillStyle = '#fff9c4'; ctx.fillRect(7, 4, 2, 2);
      }
    },
    lantern: {
      mcId: 'minecraft:lantern', zh: '灯笼', en: 'Lantern', stack: 64, rgb: [251, 191, 36], survival: true, isTorch: true,
      draw: function (ctx) {
        ctx.clearRect(0, 0, 16, 16);
        ctx.fillStyle = '#334155'; ctx.fillRect(5, 3, 6, 2); ctx.fillRect(4, 12, 8, 2); ctx.fillRect(7, 1, 2, 2);
        ctx.fillStyle = '#f59e0b'; ctx.fillRect(5, 5, 6, 7);
        ctx.fillStyle = '#fef08a'; ctx.fillRect(6, 6, 4, 5);
        ctx.fillStyle = '#1e293b'; ctx.fillRect(4, 5, 1, 7); ctx.fillRect(11, 5, 1, 7);
      }
    },

    // --- Raft Tiles ---
    raft_plank: {
      mcId: 'minecraft:oak_planks', zh: '木筏基础地基', en: 'Raft Foundation', stack: 20, rgb: [185, 134, 72], survival: true,
      draw: function (ctx) {
        fillNoise(ctx, ['#bd894a', '#b17e41', '#c99555', '#a67439'], 201);
        ctx.fillStyle = '#6f4c24'; ctx.fillRect(0, 5, 16, 1); ctx.fillRect(0, 11, 16, 1);
        ctx.fillStyle = '#e0b377'; ctx.fillRect(0, 0, 16, 1); ctx.fillRect(0, 6, 16, 1); ctx.fillRect(0, 12, 16, 1);
      }
    },
    raft_armor: {
      mcId: 'minecraft:iron_block', zh: '防鲨金属加固地基', en: 'Armored Foundation', stack: 20, rgb: [152, 162, 175], survival: true,
      draw: function (ctx) {
        BLOCKS.raft_plank.draw(ctx);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(0, 0, 16, 3); ctx.fillRect(0, 13, 16, 3); ctx.fillRect(0, 0, 3, 16); ctx.fillRect(13, 0, 3, 16);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(1, 1, 1, 1); ctx.fillRect(14, 1, 1, 1); ctx.fillRect(1, 14, 1, 1); ctx.fillRect(14, 14, 1, 1);
      }
    },
    raft_net: {
      mcId: 'minecraft:scaffolding', zh: '漂流物收集网', en: 'Collection Net', stack: 20, rgb: [24, 128, 152], survival: true,
      draw: function (ctx) {
        ctx.fillStyle = '#0c4a6e'; ctx.fillRect(0, 0, 16, 16);
        ctx.fillStyle = '#a16207';
        ctx.fillRect(0, 0, 16, 2); ctx.fillRect(0, 14, 16, 2); ctx.fillRect(0, 0, 2, 16); ctx.fillRect(14, 0, 2, 16);
        ctx.fillStyle = '#d6c29f';
        for (let i = 2; i < 14; i += 3) { ctx.fillRect(i, 2, 1, 12); ctx.fillRect(2, i, 12, 1); }
      }
    },
    raft_engine: {
      mcId: 'minecraft:redstone_block', zh: '木筏蒸汽引擎', en: 'Raft Engine', stack: 1, rgb: [204, 46, 46], survival: true,
      draw: function (ctx) {
        BLOCKS.raft_plank.draw(ctx);
        ctx.fillStyle = '#b91c1c'; ctx.fillRect(2, 2, 12, 12);
        ctx.fillStyle = '#ef4444'; ctx.fillRect(3, 3, 10, 5);
        ctx.fillStyle = '#fbbf24'; ctx.fillRect(5, 5, 6, 6);
        ctx.fillStyle = '#1f2937'; ctx.fillRect(7, 7, 2, 2);
      }
    },
    raft_anchor: {
      mcId: 'minecraft:anvil', zh: '固定船锚', en: 'Stationary Anchor', stack: 1, rgb: [71, 85, 105], survival: true,
      draw: function (ctx) {
        ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 0, 16, 16);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(7, 2, 2, 11); ctx.fillRect(4, 5, 8, 2);
        ctx.fillRect(3, 10, 3, 2); ctx.fillRect(10, 10, 3, 2); ctx.fillRect(5, 12, 6, 2);
      }
    },

    // --- Crafting Ingredient Icons ---
    coal: {
      zh: '煤炭', en: 'Coal', stack: 64,
      draw: function (ctx) {
        ctx.clearRect(0, 0, 16, 16);
        ctx.fillStyle = '#1f2937'; ctx.fillRect(4, 3, 8, 10); ctx.fillRect(3, 5, 10, 6);
        ctx.fillStyle = '#374151'; ctx.fillRect(5, 4, 4, 4);
      }
    },
    stick: {
      zh: '木棍', en: 'Stick', stack: 64,
      draw: function (ctx) {
        ctx.clearRect(0, 0, 16, 16);
        ctx.fillStyle = '#784f26'; for (let i = 3; i < 13; i++) ctx.fillRect(i, 15 - i, 2, 2);
        ctx.fillStyle = '#a4703c'; for (let i = 3; i < 13; i++) ctx.fillRect(i, 15 - i, 1, 1);
      }
    },
    iron_ingot: {
      zh: '铁锭', en: 'Iron Ingot', stack: 64,
      draw: function (ctx) {
        ctx.clearRect(0, 0, 16, 16);
        ctx.fillStyle = '#94a3b8'; ctx.fillRect(2, 6, 12, 6);
        ctx.fillStyle = '#e2e8f0'; ctx.fillRect(3, 5, 10, 4);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(4, 6, 6, 1);
      }
    },
    gold_ingot: {
      zh: '金锭', en: 'Gold Ingot', stack: 64,
      draw: function (ctx) {
        ctx.clearRect(0, 0, 16, 16);
        ctx.fillStyle = '#d97706'; ctx.fillRect(2, 6, 12, 6);
        ctx.fillStyle = '#facc15'; ctx.fillRect(3, 5, 10, 4);
        ctx.fillStyle = '#fef9c3'; ctx.fillRect(4, 6, 6, 1);
      }
    },
    diamond: {
      zh: '钻石', en: 'Diamond', stack: 64,
      draw: function (ctx) {
        ctx.clearRect(0, 0, 16, 16);
        ctx.fillStyle = '#22d3ee'; ctx.fillRect(5, 3, 6, 10); ctx.fillRect(3, 5, 10, 6);
        ctx.fillStyle = '#a5f3fc'; ctx.fillRect(5, 5, 3, 3);
      }
    },
    emerald: {
      zh: '绿宝石', en: 'Emerald', stack: 64,
      draw: function (ctx) {
        ctx.clearRect(0, 0, 16, 16);
        ctx.fillStyle = '#16a34a'; ctx.fillRect(5, 2, 6, 12); ctx.fillRect(4, 4, 8, 8);
        ctx.fillStyle = '#86efac'; ctx.fillRect(6, 4, 3, 4);
      }
    },
    quartz_item: {
      zh: '下界石英', en: 'Nether Quartz', stack: 64,
      draw: function (ctx) {
        ctx.clearRect(0, 0, 16, 16);
        ctx.fillStyle = '#d6cfc7'; ctx.fillRect(4, 4, 8, 8);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(5, 5, 5, 4);
      }
    },
    brick_item: {
      zh: '红砖', en: 'Brick', stack: 64,
      draw: function (ctx) {
        ctx.clearRect(0, 0, 16, 16);
        ctx.fillStyle = '#9a4336'; ctx.fillRect(2, 6, 12, 6);
        ctx.fillStyle = '#c25b4b'; ctx.fillRect(3, 5, 10, 4);
      }
    },
    book: {
      zh: '书', en: 'Book', stack: 64,
      draw: function (ctx) {
        ctx.clearRect(0, 0, 16, 16);
        ctx.fillStyle = '#7c4a22'; ctx.fillRect(3, 2, 10, 12);
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(4, 11, 8, 2);
        ctx.fillStyle = '#9a6031'; ctx.fillRect(4, 3, 8, 8);
      }
    },
    nether_star: {
      zh: '下界之星', en: 'Nether Star', stack: 64,
      draw: function (ctx) {
        ctx.clearRect(0, 0, 16, 16);
        ctx.fillStyle = '#e0f2fe'; ctx.fillRect(7, 1, 2, 14); ctx.fillRect(1, 7, 14, 2);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(5, 5, 6, 6);
        ctx.fillStyle = '#38bdf8'; ctx.fillRect(4, 4, 2, 2); ctx.fillRect(10, 4, 2, 2);
        ctx.fillRect(4, 10, 2, 2); ctx.fillRect(10, 10, 2, 2);
      }
    },
    sand: {
      zh: '沙子', en: 'Sand', stack: 64,
      draw: function (ctx) { fillNoise(ctx, ['#e4d9a5', '#dcd098', '#ede3b4', '#d2c58b'], 220); }
    },
    iron_nugget: {
      zh: '铁粒', en: 'Iron Nugget', stack: 64,
      draw: function (ctx) {
        ctx.clearRect(0, 0, 16, 16);
        ctx.fillStyle = '#94a3b8'; ctx.fillRect(5, 5, 6, 6);
        ctx.fillStyle = '#e2e8f0'; ctx.fillRect(6, 6, 3, 3);
      }
    },
    plastic: {
      zh: '塑料', en: 'Plastic', stack: 20,
      draw: function (ctx) {
        ctx.clearRect(0, 0, 16, 16);
        ctx.fillStyle = '#38bdf8'; ctx.fillRect(4, 3, 8, 10);
        ctx.fillStyle = '#bae6fd'; ctx.fillRect(5, 4, 3, 6);
      }
    },
    rope: {
      zh: '绳子', en: 'Rope', stack: 20,
      draw: function (ctx) {
        ctx.clearRect(0, 0, 16, 16);
        ctx.fillStyle = '#d6b478'; ctx.fillRect(3, 4, 10, 8);
        ctx.fillStyle = '#9c7b43'; ctx.fillRect(5, 6, 6, 4);
      }
    },
    nails: {
      zh: '钉子', en: 'Nails', stack: 20,
      draw: function (ctx) {
        ctx.clearRect(0, 0, 16, 16);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(4, 3, 4, 2); ctx.fillRect(5, 5, 2, 8);
        ctx.fillRect(9, 4, 4, 2); ctx.fillRect(10, 6, 2, 7);
      }
    },
    circuit_board: {
      zh: '电路板', en: 'Circuit Board', stack: 10,
      draw: function (ctx) {
        ctx.clearRect(0, 0, 16, 16);
        ctx.fillStyle = '#15803d'; ctx.fillRect(2, 3, 12, 10);
        ctx.fillStyle = '#facc15'; ctx.fillRect(4, 5, 3, 3); ctx.fillRect(9, 8, 3, 3);
        ctx.fillStyle = '#86efac'; ctx.fillRect(7, 6, 4, 1);
      }
    }
  };

  const RECIPES = {
    stone_bricks: {
      type: 'craft', out: 4,
      grid: ['stone', 'stone', null, 'stone', 'stone', null, null, null, null],
      zh: '工作台 2×2 石头 → 合成 4 块石砖（石头由圆石烧制）',
      en: '2×2 Stone → 4 Stone Bricks (smelt Cobblestone for Stone)'
    },
    stone: {
      type: 'smelt', out: 1, input: 'cobblestone', fuel: 'coal',
      zh: '圆石放入熔炉烧制 → 获得平滑石头', en: 'Smelt Cobblestone in a Furnace → Stone'
    },
    bricks: {
      type: 'craft', out: 1,
      grid: ['brick_item', 'brick_item', null, 'brick_item', 'brick_item', null, null, null, null],
      zh: '2×2 烧制红砖 → 合成 1 块红砖块', en: '2×2 Bricks → 1 Brick Block'
    },
    quartz_block: {
      type: 'craft', out: 1,
      grid: ['quartz_item', 'quartz_item', null, 'quartz_item', 'quartz_item', null, null, null, null],
      zh: '2×2 下界石英 → 合成石英块，再放入熔炉烧制成平滑石英',
      en: '2×2 Nether Quartz → Quartz Block (smelt for Smooth Quartz)'
    },
    oak_planks: {
      type: 'craft', out: 4, grid: [null, null, null, null, 'oak_log', null, null, null, null],
      zh: '1 块橡木原木 → 合成 4 块橡木木板', en: '1 Oak Log → 4 Oak Planks'
    },
    spruce_planks: {
      type: 'craft', out: 4, grid: [null, null, null, null, 'spruce_log', null, null, null, null],
      zh: '1 块云杉原木 → 合成 4 块云杉木板', en: '1 Spruce Log → 4 Spruce Planks'
    },
    dark_oak_planks: {
      type: 'craft', out: 4, grid: [null, null, null, null, 'spruce_log', null, null, null, null],
      zh: '1 块深色橡木原木 → 合成 4 块深色橡木板', en: '1 Dark Oak Log → 4 Dark Oak Planks'
    },
    cherry_planks: {
      type: 'craft', out: 4, grid: [null, null, null, null, 'oak_log', null, null, null, null],
      zh: '1 块樱花原木 → 合成 4 块樱花木板', en: '1 Cherry Log → 4 Cherry Planks'
    },
    torch: {
      type: 'craft', out: 4, grid: [null, 'coal', null, null, 'stick', null, null, null, null],
      zh: '煤炭在上 + 木棍在下 → 合成 4 根火把', en: 'Coal over Stick → 4 Torches'
    },
    lantern: {
      type: 'craft', out: 1,
      grid: ['iron_nugget', 'iron_nugget', 'iron_nugget', 'iron_nugget', 'torch', 'iron_nugget', 'iron_nugget', 'iron_nugget', 'iron_nugget'],
      zh: '8 个铁粒围住 1 根火把 → 合成 1 个灯笼', en: '8 Iron Nuggets around 1 Torch → 1 Lantern'
    },
    glass: {
      type: 'smelt', out: 1, input: 'sand', fuel: 'coal',
      zh: '沙子放入熔炉烧制 → 获得透明玻璃', en: 'Smelt Sand in a Furnace → Glass'
    },
    iron_bars: {
      type: 'craft', out: 16,
      grid: [null, null, null, 'iron_ingot', 'iron_ingot', 'iron_ingot', 'iron_ingot', 'iron_ingot', 'iron_ingot'],
      zh: '6 个铁锭排成两行 → 一次合成 16 个铁栏杆', en: '6 Iron Ingots in 2 rows → 16 Iron Bars'
    },
    bookshelf: {
      type: 'craft', out: 1,
      grid: ['oak_planks', 'oak_planks', 'oak_planks', 'book', 'book', 'book', 'oak_planks', 'oak_planks', 'oak_planks'],
      zh: '上下两排木板 + 中间 3 本书 → 1 个书架', en: '6 Planks + 3 Books → 1 Bookshelf'
    },
    iron_block: {
      type: 'craft', out: 1,
      grid: ['iron_ingot', 'iron_ingot', 'iron_ingot', 'iron_ingot', 'iron_ingot', 'iron_ingot', 'iron_ingot', 'iron_ingot', 'iron_ingot'],
      zh: '9 个铁锭填满工作台 → 1 块铁块', en: '9 Iron Ingots → 1 Iron Block'
    },
    gold_block: {
      type: 'craft', out: 1,
      grid: ['gold_ingot', 'gold_ingot', 'gold_ingot', 'gold_ingot', 'gold_ingot', 'gold_ingot', 'gold_ingot', 'gold_ingot', 'gold_ingot'],
      zh: '9 个金锭填满工作台 → 1 块金块', en: '9 Gold Ingots → 1 Gold Block'
    },
    diamond_block: {
      type: 'craft', out: 1,
      grid: ['diamond', 'diamond', 'diamond', 'diamond', 'diamond', 'diamond', 'diamond', 'diamond', 'diamond'],
      zh: '9 颗钻石填满工作台 → 1 块钻石块', en: '9 Diamonds → 1 Diamond Block'
    },
    emerald_block: {
      type: 'craft', out: 1,
      grid: ['emerald', 'emerald', 'emerald', 'emerald', 'emerald', 'emerald', 'emerald', 'emerald', 'emerald'],
      zh: '9 颗绿宝石填满工作台 → 1 块绿宝石块', en: '9 Emeralds → 1 Emerald Block'
    },
    beacon: {
      type: 'craft', out: 1,
      grid: ['glass', 'glass', 'glass', 'glass', 'nether_star', 'glass', 'obsidian', 'obsidian', 'obsidian'],
      zh: '5 玻璃 + 1 下界之星 + 3 黑曜石 → 合成信标', en: '5 Glass + 1 Nether Star + 3 Obsidian → 1 Beacon'
    },
    sandstone: {
      type: 'craft', out: 4, grid: ['sand', 'sand', null, 'sand', 'sand', null, null, null, null],
      zh: '2×2 沙子 → 砂岩，再 2×2 砂岩合成 4 切制砂岩', en: '2×2 Sand → Sandstone → Cut Sandstone'
    },
    deepslate_tiles: {
      type: 'craft', out: 4, grid: ['cobblestone', 'cobblestone', null, 'cobblestone', 'cobblestone', null, null, null, null],
      zh: '深板岩圆石放入切石机直接 1:1 切制深板岩瓦', en: 'Cut Cobbled Deepslate in a Stonecutter → Deepslate Tiles'
    },
    raft_plank: {
      type: 'craft', out: 1, grid: ['oak_planks', 'oak_planks', null, 'plastic', 'plastic', null, null, null, null],
      zh: 'Raft 建造锤：2 木板 + 2 塑料 = 1 块木筏地基', en: 'Raft Hammer: 2 Planks + 2 Plastic = Foundation'
    },
    raft_armor: {
      type: 'craft', out: 1, grid: ['iron_ingot', 'nails', 'nails', null, null, null, null, null, null],
      zh: 'Raft 建造锤：1 金属锭 + 2 钉子 = 防鲨加固地基', en: 'Raft Hammer: 1 Metal Ingot + 2 Nails = Shark Armor'
    },
    raft_net: {
      type: 'craft', out: 1, grid: ['oak_planks', 'rope', 'nails', null, null, null, null, null, null],
      zh: 'Raft 收集网：6 木板 + 8 绳子 + 2 钉子', en: 'Raft Collection Net: 6 Planks + 8 Ropes + 2 Nails'
    },
    raft_engine: {
      type: 'craft', out: 1, grid: ['oak_planks', 'iron_ingot', 'rope', null, 'circuit_board', null, null, null, null],
      zh: 'Raft 引擎：20 木板 + 5 金属锭 + 5 绳子 + 1 电路板', en: 'Raft Engine: 20 Planks + 5 Ingots + 5 Ropes + 1 Circuit Board'
    },
    raft_anchor: {
      type: 'craft', out: 1, grid: ['oak_planks', 'rope', 'iron_ingot', null, null, null, null, null, null],
      zh: 'Raft 固定锚：10 木板 + 6 绳子 + 3 金属锭 + 1 铰链', en: 'Raft Anchor: 10 Planks + 6 Ropes + 3 Ingots + 1 Hinge'
    }
  };

  const cache = {};

  function getSprite(id) {
    const safeId = BLOCKS[id] ? id : 'stone_bricks';
    if (cache[safeId]) return cache[safeId];
    const def = BLOCKS[safeId];
    const side = makeCanvas16(def.draw);
    const top = def.drawTop ? makeCanvas16(def.drawTop) : side;
    const left = shadeCanvas(side, 0.84);
    const right = shadeCanvas(side, 0.65);
    const topLit = shadeCanvas(top, 1.04);
    const dataUrl = side.toDataURL('image/png');
    cache[safeId] = { side: side, top: topLit, left: left, right: right, dataUrl: dataUrl, def: def };
    return cache[safeId];
  }

  function renderRecipeHtml(blockId, lang) {
    const zh = lang === 'zh';
    const def = BLOCKS[blockId];
    if (!def) return '';
    const recipe = RECIPES[blockId];
    const outUrl = getSprite(blockId).dataUrl;
    const title = zh ? def.zh : def.en;

    if (!recipe) {
      return (
        '<div class="recipe-card"><div class="recipe-header">' +
          '<img class="px-icon" src="' + outUrl + '" alt="' + title + '">' +
          '<div><strong>' + title + '</strong><div class="recipe-note">' +
            (zh ? '在世界中直接采集、挖掘、染色或合成混凝土粉末遇水固化即可获得。' : 'Gathered in the world or hardened from concrete powder with water.') +
          '</div></div></div></div>'
      );
    }

    let stationHtml = '';
    if (recipe.type === 'craft') {
      const cells = recipe.grid.map(function (slot) {
        if (!slot) return '<div class="mc-slot"></div>';
        const sp = getSprite(slot);
        const label = zh ? sp.def.zh : sp.def.en;
        return '<div class="mc-slot" title="' + label + '"><img class="px-icon" src="' + sp.dataUrl + '" alt="' + label + '"></div>';
      }).join('');
      stationHtml =
        '<div class="mc-bench"><div class="mc-grid-3x3">' + cells + '</div>' +
        '<div class="mc-arrow" aria-hidden="true">➜</div>' +
        '<div class="mc-slot mc-slot-out" title="' + title + '"><img class="px-icon" src="' + outUrl + '" alt="' + title + '">' +
        (recipe.out > 1 ? '<span class="mc-count">' + recipe.out + '</span>' : '') + '</div></div>';
    } else if (recipe.type === 'smelt') {
      const inSp = getSprite(recipe.input);
      const fuelSp = getSprite(recipe.fuel);
      stationHtml =
        '<div class="mc-bench"><div class="mc-furnace">' +
          '<div class="mc-slot" title="' + (zh ? inSp.def.zh : inSp.def.en) + '"><img class="px-icon" src="' + inSp.dataUrl + '" alt=""></div>' +
          '<div style="text-align:center;font-size:1rem">🔥</div>' +
          '<div class="mc-slot" title="' + (zh ? fuelSp.def.zh : fuelSp.def.en) + '"><img class="px-icon" src="' + fuelSp.dataUrl + '" alt=""></div>' +
        '</div><div class="mc-arrow" aria-hidden="true">➜</div>' +
        '<div class="mc-slot mc-slot-out" title="' + title + '"><img class="px-icon" src="' + outUrl + '" alt="' + title + '"></div></div>';
    }

    return (
      '<div class="recipe-card"><div class="recipe-header">' +
        '<img class="px-icon" src="' + outUrl + '" alt="' + title + '">' +
        '<div><strong>' + title + (recipe.out > 1 ? ' ×' + recipe.out : '') + '</strong>' +
        '<div class="recipe-note">' + (zh ? recipe.zh : recipe.en) + '</div></div>' +
      '</div>' + stationHtml + '</div>'
    );
  }

  window.PixelAtlas = {
    BLOCKS: BLOCKS,
    RECIPES: RECIPES,
    getSprite: getSprite,
    renderRecipeHtml: renderRecipeHtml,
    BUILDABLE_IDS: Object.keys(BLOCKS).filter(function (k) { return !!BLOCKS[k].mcId; })
  };
})();
