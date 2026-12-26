/* BaseTools V3 — True AI + Compositional VoxelDSL 3D Architect Studio
   Supports:
   1. Live AI Generation via Cloudflare Pages Function (/api/generate) OR optional BYOK (Gemini/DeepSeek/OpenAI)
   2. Compositional VoxelDSL compiler (fill, walls, cylinder, dome, gable_roof, pyramid, arch, tree, set)
      turning AI JSON plans into 1,500+ textured 3D voxels with real 3x3 crafting recipes & .mcfunction export!
   3. Upgraded 10-template + dynamic modifier local fallback engine (works offline instantaneously!)
   4. Built-in Daily Quota & VIP Pass readiness for future subscription monetization
*/
(function () {
  'use strict';

  function clamp(v, lo, hi) {
    const n = Math.round(Number(v) || 0);
    return Math.max(lo, Math.min(hi, n));
  }

  function createVoxelSpace() {
    const map = new Map();
    const MAX_VOXELS = 7500;
    return {
      set: function (x, y, z, block) {
        const ix = clamp(x, -18, 18);
        const iy = clamp(y, 0, 26);
        const iz = clamp(z, -18, 18);
        const key = ix + ',' + iy + ',' + iz;
        if (!block || block === 'air') {
          map.delete(key);
          return;
        }
        if (!map.has(key) && map.size >= MAX_VOXELS) return;
        const safeBlock = window.PixelAtlas && window.PixelAtlas.BLOCKS[block] ? block : 'stone_bricks';
        map.set(key, { x: ix, y: iy, z: iz, block: safeBlock });
      },
      del: function (x, y, z) {
        map.delete(clamp(x, -18, 18) + ',' + clamp(y, 0, 26) + ',' + clamp(z, -18, 18));
      },
      get: function (x, y, z) {
        return map.get(clamp(x, -18, 18) + ',' + clamp(y, 0, 26) + ',' + clamp(z, -18, 18)) || null;
      },
      fill: function (x1, y1, z1, x2, y2, z2, block) {
        const ax = Math.min(x1, x2), bx = Math.max(x1, x2);
        const ay = Math.min(y1, y2), by = Math.max(y1, y2);
        const az = Math.min(z1, z2), bz = Math.max(z1, z2);
        for (let y = ay; y <= by; y++) {
          for (let z = az; z <= bz; z++) {
            for (let x = ax; x <= bx; x++) {
              this.set(x, y, z, block);
            }
          }
        }
      },
      toModel: function (meta) {
        if (map.size === 0) this.set(0, 0, 0, 'stone_bricks');
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
        const voxels = [];
        map.forEach(function (v) {
          voxels.push(v);
          if (v.x < minX) minX = v.x;
          if (v.x > maxX) maxX = v.x;
          if (v.y < minY) minY = v.y;
          if (v.y > maxY) maxY = v.y;
          if (v.z < minZ) minZ = v.z;
          if (v.z > maxZ) maxZ = v.z;
        });
        const norm = new Map();
        const list = [];
        const counts = {};
        voxels.forEach(function (v) {
          const nx = v.x - minX;
          const ny = v.y - minY;
          const nz = v.z - minZ;
          const item = { x: nx, y: ny, z: nz, block: v.block };
          norm.set(nx + ',' + ny + ',' + nz, item);
          list.push(item);
          counts[v.block] = (counts[v.block] || 0) + 1;
        });
        return {
          meta: meta,
          sizeX: maxX - minX + 1,
          sizeY: maxY - minY + 1,
          sizeZ: maxZ - minZ + 1,
          voxels: list,
          map: norm,
          counts: counts
        };
      }
    };
  }

  // =========================================================================
  // Compositional VoxelDSL Compiler (Turns AI JSON plans into real 3D models!)
  // =========================================================================
  function compileVoxelDSL(plan) {
    const v = createVoxelSpace();
    const ops = Array.isArray(plan && plan.ops) ? plan.ops.slice(0, 220) : [];

    ops.forEach(function (op) {
      if (!op || !op.op) return;
      const b = op.block === 'air' ? null : (op.block || 'stone_bricks');

      if (op.op === 'fill' && Array.isArray(op.from) && Array.isArray(op.to)) {
        v.fill(op.from[0], op.from[1], op.from[2], op.to[0], op.to[1], op.to[2], b);
      } else if (op.op === 'walls' && Array.isArray(op.from) && Array.isArray(op.to)) {
        const ax = Math.min(op.from[0], op.to[0]), bx = Math.max(op.from[0], op.to[0]);
        const ay = Math.min(op.from[1], op.to[1]), by = Math.max(op.from[1], op.to[1]);
        const az = Math.min(op.from[2], op.to[2]), bz = Math.max(op.from[2], op.to[2]);
        for (let y = ay; y <= by; y++) {
          for (let x = ax; x <= bx; x++) {
            v.set(x, y, az, b);
            v.set(x, y, bz, b);
          }
          for (let z = az; z <= bz; z++) {
            v.set(ax, y, z, b);
            v.set(bx, y, z, b);
          }
        }
      } else if (op.op === 'cylinder') {
        const cx = Number(op.cx) || 0, cz = Number(op.cz) || 0;
        const y1 = Number(op.y1) || 0, y2 = Number(op.y2) || y1;
        const r = Math.max(1, Math.min(12, Number(op.r) || 3));
        const hollow = op.hollow !== false;
        for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++) {
          for (let dx = -r; dx <= r; dx++) {
            for (let dz = -r; dz <= r; dz++) {
              const d = Math.hypot(dx, dz);
              if (d <= r + 0.25 && (!hollow || d >= r - 0.9)) {
                v.set(cx + dx, y, cz + dz, b);
              }
            }
          }
        }
      } else if (op.op === 'dome') {
        const cx = Number(op.cx) || 0, cy = Number(op.cy) || 0, cz = Number(op.cz) || 0;
        const r = Math.max(2, Math.min(10, Number(op.r) || 4));
        const hollow = op.hollow !== false;
        for (let dy = 0; dy <= r; dy++) {
          for (let dx = -r; dx <= r; dx++) {
            for (let dz = -r; dz <= r; dz++) {
              const d = Math.hypot(dx, dy, dz);
              if (d <= r + 0.25 && (!hollow || d >= r - 0.95)) {
                v.set(cx + dx, cy + dy, cz + dz, b);
              }
            }
          }
        }
      } else if (op.op === 'gable_roof') {
        const rx1 = Number(op.x1), rx2 = Number(op.x2), rz1 = Number(op.z1), rz2 = Number(op.z2);
        if (isNaN(rx1) || isNaN(rx2) || isNaN(rz1) || isNaN(rz2)) return;
        const x1 = Math.min(rx1, rx2), x2 = Math.max(rx1, rx2);
        const z1 = Math.min(rz1, rz2), z2 = Math.max(rz1, rz2);
        const baseY = Number(op.y) || 5;
        const span = op.axis === 'z' ? Math.floor((x2 - x1) / 2) : Math.floor((z2 - z1) / 2);
        for (let step = 0; step <= Math.min(10, span); step++) {
          if (op.axis === 'z') {
            for (let z = z1; z <= z2; z++) {
              v.set(x1 + step, baseY + step, z, b);
              v.set(x2 - step, baseY + step, z, b);
            }
          } else {
            for (let x = x1; x <= x2; x++) {
              v.set(x, baseY + step, z1 + step, b);
              v.set(x, baseY + step, z2 - step, b);
            }
          }
        }
      } else if (op.op === 'pyramid') {
        const rx1 = Number(op.x1), rx2 = Number(op.x2), rz1 = Number(op.z1), rz2 = Number(op.z2);
        if (isNaN(rx1) || isNaN(rx2) || isNaN(rz1) || isNaN(rz2)) return;
        const x1 = Math.min(rx1, rx2), x2 = Math.max(rx1, rx2);
        const z1 = Math.min(rz1, rz2), z2 = Math.max(rz1, rz2);
        const baseY = Number(op.y) || 1;
        const maxH = Math.min(12, Number(op.height) || Math.floor(Math.min(x2 - x1, z2 - z1) / 2) + 1);
        for (let step = 0; step < maxH; step++) {
          const ax = x1 + step, bx = x2 - step, az = z1 + step, bz = z2 - step;
          if (ax > bx || az > bz) break;
          if (op.hollow) {
            for (let x = ax; x <= bx; x++) { v.set(x, baseY + step, az, b); v.set(x, baseY + step, bz, b); }
            for (let z = az; z <= bz; z++) { v.set(ax, baseY + step, z, b); v.set(bx, baseY + step, z, b); }
          } else {
            v.fill(ax, baseY + step, az, bx, baseY + step, bz, b);
          }
        }
      } else if (op.op === 'arch') {
        const cx = Number(op.cx) || 0, cz = Number(op.cz) || 0, y = Number(op.y) || 1;
        const hw = Math.max(1, Math.floor((Number(op.width) || 3) / 2));
        const h = Math.max(2, Number(op.height) || 4);
        for (let dy = 0; dy < h; dy++) {
          for (let d = -hw; d <= hw; d++) {
            if (dy === h - 1 && Math.abs(d) === hw) continue;
            if (op.axis === 'x') v.set(cx, y + dy, cz + d, b);
            else v.set(cx + d, y + dy, cz, b);
          }
        }
      } else if (op.op === 'tree') {
        const tx = Number(op.x) || 0, ty = Number(op.y) || 1, tz = Number(op.z) || 0;
        const th = Math.max(3, Math.min(7, Number(op.height) || 4));
        const log = op.log || 'oak_log';
        const leaves = op.leaves || 'leaves';
        v.fill(tx, ty, tz, tx, ty + th - 1, tz, log);
        v.fill(tx - 1, ty + th - 2, tz - 1, tx + 1, ty + th, tz + 1, leaves);
        v.set(tx, ty + th + 1, tz, leaves);
      } else if (op.op === 'set' && Array.isArray(op.pos)) {
        v.set(op.pos[0], op.pos[1], op.pos[2], b);
      }
    });

    return v.toModel({
      id: (plan && plan.id) || 'ai_custom',
      title_zh: (plan && plan.title_zh) || 'AI 定制 3D 建筑',
      title_en: (plan && plan.title_en) || 'AI Custom 3D Building',
      summary_zh: (plan && plan.summary_zh) || '由 AI 建筑师根据你的描述实时设计生成。',
      summary_en: (plan && plan.summary_en) || 'Custom-designed in real time by the AI Voxel Architect.',
      hasBeaconBeam: !!(plan && plan.hasBeaconBeam),
      isAI: true
    });
  }

  // =========================================================================
  // 10 Rich Local Procedural 3D Templates + Dynamic Modifier Engine
  // =========================================================================
  function getPalette(style) {
    if (style === 'dark') {
      return { wall: 'deepslate_tiles', wallAlt: 'obsidian', base: 'cobblestone', pillar: 'spruce_log', roof: 'deepslate_tiles', wood: 'dark_oak_planks', accent: 'red_wool', light: 'lantern', trim: 'iron_bars', name_zh: '暗黑深板岩', name_en: 'Dark Deepslate' };
    }
    if (style === 'oriental') {
      return { wall: 'red_terracotta', wallAlt: 'red_terracotta', base: 'stone_bricks', pillar: 'spruce_log', roof: 'gold_block', wood: 'spruce_planks', accent: 'red_wool', light: 'lantern', trim: 'gold_block', name_zh: '中式红墙金瓦', name_en: 'Imperial Red & Gold' };
    }
    if (style === 'desert') {
      return { wall: 'sandstone', wallAlt: 'sandstone', base: 'sandstone', pillar: 'oak_log', roof: 'gold_block', wood: 'birch_planks', accent: 'orange_concrete', light: 'torch', trim: 'iron_bars', name_zh: '沙漠砂岩', name_en: 'Desert Sandstone' };
    }
    if (style === 'oak') {
      return { wall: 'oak_planks', wallAlt: 'oak_planks', base: 'cobblestone', pillar: 'oak_log', roof: 'spruce_planks', wood: 'oak_planks', accent: 'red_wool', light: 'torch', trim: 'glass', name_zh: '温暖原木', name_en: 'Cozy Oak' };
    }
    return { wall: 'stone_bricks', wallAlt: 'mossy_stone_bricks', base: 'cobblestone', pillar: 'spruce_log', roof: 'spruce_planks', wood: 'oak_planks', accent: 'red_wool', light: 'torch', trim: 'iron_bars', name_zh: '经典中世纪石砖', name_en: 'Classic Medieval Stone' };
  }

  function applyDynamicModifiers(v, opts, half) {
    if (opts.cherry) {
      v.fill(-half - 1, 1, half, -half - 1, 4, half, 'spruce_log');
      v.fill(-half - 2, 4, half - 1, -half, 5, half + 1, 'cherry_leaves');
      v.set(-half - 1, 6, half, 'cherry_leaves');
    }
  }

  function buildCastle(opts) {
    const v = createVoxelSpace();
    const p = getPalette(opts.style || 'medieval');
    const half = opts.size === 'small' ? 5 : opts.size === 'large' ? 8 : 6;
    const wallH = opts.size === 'small' ? 5 : opts.size === 'large' ? 7 : 6;
    const towerH = wallH + 3;
    const hasMoat = opts.moat !== false;
    const groundBlock = opts.snow ? 'snow_block' : 'grass_block';

    const pad = hasMoat ? half + 2 : half + 1;
    v.fill(-pad, 0, -pad, pad, 0, pad, groundBlock);
    if (hasMoat) {
      for (let x = -pad; x <= pad; x++) {
        for (let z = -pad; z <= pad; z++) {
          if (Math.max(Math.abs(x), Math.abs(z)) === half + 1) v.set(x, 0, z, 'water');
        }
      }
      v.fill(-1, 0, half + 1, 1, 0, half + 2, 'oak_planks');
    }

    v.fill(-half + 1, 0, -half + 1, half - 1, 0, half - 1, 'cobblestone');
    v.fill(-1, 0, -half + 2, 1, 0, half, 'stone_bricks');

    for (let y = 1; y <= wallH; y++) {
      for (let x = -half; x <= half; x++) {
        for (let z = -half; z <= half; z++) {
          if (Math.abs(x) === half || Math.abs(z) === half) {
            v.set(x, y, z, y === 1 ? p.base : (((x + y * 3 + z) % 7 === 0) ? p.wallAlt : p.wall));
          }
        }
      }
    }
    for (let x = -half; x <= half; x++) {
      if ((x + half) % 2 === 0) { v.set(x, wallH + 1, -half, p.wall); v.set(x, wallH + 1, half, p.wall); }
    }
    for (let z = -half; z <= half; z++) {
      if ((z + half) % 2 === 0) { v.set(-half, wallH + 1, z, p.wall); v.set(half, wallH + 1, z, p.wall); }
    }

    v.fill(-1, 1, half, 1, 3, half, null);
    v.set(0, 4, half, null);
    v.fill(-1, 3, half, 1, 3, half, 'iron_bars');
    v.set(-2, 3, half + 1, p.light);
    v.set(2, 3, half + 1, p.light);

    [[-half, -half], [half, -half], [-half, half], [half, half]].forEach(function (c) {
      const cx = c[0], cz = c[1], sx = cx < 0 ? 1 : -1, sz = cz < 0 ? 1 : -1;
      for (let y = 1; y <= towerH; y++) {
        for (let dx = 0; dx <= 2; dx++) {
          for (let dz = 0; dz <= 2; dz++) {
            const tx = cx + sx * dx, tz = cz + sz * dz;
            if (dx === 0 || dx === 2 || dz === 0 || dz === 2 || y === towerH) v.set(tx, y, tz, y === 1 ? p.base : p.wall);
            else v.del(tx, y, tz);
          }
        }
      }
      v.set(cx + sx, towerH - 2, cz, 'glass');
      v.set(cx, towerH - 2, cz + sz, 'glass');
      const mx = cx + sx, mz = cz + sz;
      v.set(cx, towerH + 1, cz, p.wall); v.set(cx + sx * 2, towerH + 1, cz, p.wall);
      v.set(cx, towerH + 1, cz + sz * 2, p.wall); v.set(cx + sx * 2, towerH + 1, cz + sz * 2, p.wall);
      v.set(mx, towerH + 1, mz, opts.snow ? 'snow_block' : p.roof);
      v.set(mx, towerH + 2, mz, opts.snow ? 'snow_block' : p.roof);
      v.set(mx, towerH + 3, mz, p.accent);
      v.set(cx + sx, towerH + 1, cz, p.light);
    });

    const kw = Math.max(2, half - 3);
    const kh = towerH + 1;
    for (let y = 1; y <= kh; y++) {
      for (let x = -kw; x <= kw; x++) {
        for (let z = -kw; z <= kw - 1; z++) {
          const isEdge = Math.abs(x) === kw || z === -kw || z === kw - 1;
          if (isEdge) v.set(x, y, z, (Math.abs(x) === kw && (z === -kw || z === kw - 1)) ? p.pillar : p.wall);
          else if (y === kh || y === Math.floor(kh / 2)) v.set(x, y, z, p.wood);
        }
      }
    }
    v.fill(0, 1, kw - 1, 0, 2, kw - 1, null);
    v.set(-1, 3, kw - 1, 'glass'); v.set(1, 3, kw - 1, 'glass'); v.set(0, kh - 2, kw - 1, 'glass');
    for (let step = 0; step <= kw; step++) {
      for (let x = -kw + step; x <= kw - step; x++) {
        for (let z = -kw + step; z <= kw - 1 - step; z++) {
          if (Math.abs(x) === kw - step || z === -kw + step || z === kw - 1 - step) {
            v.set(x, kh + 1 + step, z, opts.snow ? 'snow_block' : p.roof);
          }
        }
      }
    }
    v.set(0, kh + kw + 2, -1, p.pillar);
    v.set(0, kh + kw + 3, -1, p.accent);
    v.set(1, kh + kw + 3, -1, p.accent);
    applyDynamicModifiers(v, opts, half);

    return v.toModel({
      id: 'castle',
      title_zh: (opts.snow ? '雪山' : '') + p.name_zh + '城堡' + (opts.size === 'large' ? '（宏伟版）' : opts.size === 'small' ? '（精致版）' : '（标准版）'),
      title_en: (opts.snow ? 'Snowy ' : '') + p.name_en + ' Castle',
      summary_zh: '含 4 座角塔、锯齿城垛、铁栏杆拱门、中央主堡、护城河木桥与火把照明。',
      summary_en: '4 corner watchtowers, battlements, iron-bar gatehouse, central keep, moat bridge & torch lighting.',
      hasBeaconBeam: false
    });
  }

  function buildModernVilla(opts) {
    const v = createVoxelSpace();
    const w = opts.size === 'large' ? 8 : 6;
    const d = opts.size === 'large' ? 7 : 6;
    // Yard & Patio
    v.fill(-w - 2, 0, -d - 1, w + 2, 0, d + 3, 'grass_block');
    v.fill(-w, 0, -d, w, 0, d + 2, 'quartz_block');

    // Outdoor Illuminated Swimming Pool (right front yard!)
    v.fill(1, 0, 2, w - 1, 0, d + 1, 'water');
    v.set(2, 0, 3, 'sea_lantern');
    v.set(w - 2, 0, d, 'sea_lantern');
    v.fill(0, 0, 1, w, 0, 1, 'birch_planks');

    // First Floor Living Wing (left + back)
    for (let y = 1; y <= 4; y++) {
      for (let x = -w; x <= w; x++) {
        for (let z = -d; z <= 0; z++) {
          const edge = x === -w || x === w || z === -d || z === 0;
          if (!edge) continue;
          const isGlass = y >= 2 && y <= 3 && ((z === 0 && x > -w + 1 && x < w - 1) || (x === w && z > -d + 1 && z < -1));
          v.set(x, y, z, isGlass ? 'glass' : (Math.abs(x) === w && y <= 4 ? 'gray_concrete' : 'white_concrete'));
        }
      }
    }
    // Front Glass Doorway
    v.fill(-2, 1, 0, -1, 3, 0, null);
    v.fill(-w + 1, 1, -d + 1, -w + 3, 2, -d + 1, 'bookshelf');

    // Second Floor Cantilevered Modern Box (extends over patio!)
    v.fill(-w - 1, 5, -d, 2, 5, 3, 'quartz_block');
    for (let y = 6; y <= 9; y++) {
      for (let x = -w - 1; x <= 2; x++) {
        for (let z = -d; z <= 3; z++) {
          const edge = x === -w - 1 || x === 2 || z === -d || z === 3;
          if (!edge) continue;
          const isPanoramic = y >= 7 && y <= 8 && (z === 3 || x === 2) && !(x === -w - 1 || (x === 2 && z === 3));
          v.set(x, y, z, isPanoramic ? 'glass' : 'white_concrete');
        }
      }
    }
    // Flat architectural overhang roof + glowing sea lanterns + balcony glass rail
    v.fill(-w - 1, 10, -d, 3, 10, 4, 'gray_concrete');
    v.set(2, 9, 4, 'sea_lantern');
    v.set(-w, 9, 4, 'sea_lantern');
    // Right side rooftop balcony terrace
    v.fill(3, 5, -d, w, 5, 0, 'birch_planks');
    for (let x = 3; x <= w; x++) v.set(x, 6, 0, 'glass');
    for (let z = -d; z <= 0; z++) v.set(w, 6, z, 'glass');

    // Modern yard tree (cherry if requested!)
    const leaf = opts.cherry ? 'cherry_leaves' : 'leaves';
    v.fill(-w - 1, 1, 5, -w - 1, 4, 5, 'oak_log');
    v.fill(-w - 2, 4, 4, -w, 5, 6, leaf);
    v.set(-w - 1, 6, 5, leaf);

    return v.toModel({
      id: 'modern_villa',
      title_zh: '现代悬挑泳池玻璃豪宅（石英 + 混凝土）',
      title_en: 'Modern Glass Villa with Swimming Pool',
      summary_zh: '平滑石英 + 灰白混凝土悬挑二层设计，带全景落地玻璃幕墙、海晶灯发光泳池、木质观景露台与院子绿植。',
      summary_en: 'Cantilevered white concrete & quartz 2-story modern mansion with panoramic glass, lit swimming pool & terrace.',
      hasBeaconBeam: false
    });
  }

  function buildCherryShrine(opts) {
    const v = createVoxelSpace();
    v.fill(-7, 0, -6, 7, 0, 7, 'grass_block');
    v.fill(-1, 0, -2, 1, 0, 7, 'cobblestone');
    v.fill(-4, 0, -4, 4, 0, 1, 'stone_bricks');

    // Vermilion Japanese Torii Gate at entrance (+z = 6)
    v.fill(-2, 1, 6, -2, 5, 6, 'red_terracotta');
    v.fill(2, 1, 6, 2, 5, 6, 'red_terracotta');
    v.fill(-3, 4, 6, 3, 4, 6, 'red_terracotta');
    v.fill(-4, 6, 6, 4, 6, 6, 'dark_oak_planks');
    v.set(-4, 7, 6, 'dark_oak_planks');
    v.set(4, 7, 6, 'dark_oak_planks');

    // Cherry Pavilion
    for (let y = 1; y <= 4; y++) {
      for (let x = -3; x <= 3; x++) {
        for (let z = -4; z <= 1; z++) {
          const edge = Math.abs(x) === 3 || z === -4 || z === 1;
          if (!edge) continue;
          const corner = Math.abs(x) === 3 && (z === -4 || z === 1);
          v.set(x, y, z, corner ? 'spruce_log' : (y === 2 && Math.abs(x) <= 1 ? 'glass' : 'cherry_planks'));
        }
      }
    }
    v.fill(0, 1, 1, 0, 2, 1, null);
    v.set(-2, 3, 2, 'lantern');
    v.set(2, 3, 2, 'lantern');

    // Curved dark oak + cherry eaves roof
    for (let step = 0; step <= 3; step++) {
      const rx = 5 - step, rz1 = -5 + step, rz2 = 2 - step;
      if (rz1 > rz2) break;
      for (let x = -rx; x <= rx; x++) {
        v.set(x, 5 + step, rz1, 'dark_oak_planks');
        v.set(x, 5 + step, rz2, 'dark_oak_planks');
      }
      for (let z = rz1; z <= rz2; z++) {
        v.set(-rx, 5 + step, z, 'dark_oak_planks');
        v.set(rx, 5 + step, z, 'dark_oak_planks');
      }
    }
    v.fill(-2, 8, -2, 2, 8, -1, 'cherry_planks');

    // Two Lush Pink Cherry Blossom Trees
    [[-5, 3], [5, 3]].forEach(function (pos) {
      const tx = pos[0], tz = pos[1];
      v.fill(tx, 1, tz, tx, 4, tz, 'spruce_log');
      v.fill(tx - 2, 4, tz - 1, tx + 2, 5, tz + 1, 'cherry_leaves');
      v.fill(tx - 1, 5, tz - 2, tx + 1, 6, tz + 2, 'cherry_leaves');
      v.set(tx, 7, tz, 'cherry_leaves');
    });

    return v.toModel({
      id: 'cherry_shrine',
      title_zh: '粉色樱花日式鸟居庭院',
      title_en: 'Pink Cherry Blossom Shrine & Torii Gate',
      summary_zh: '朱红日式鸟居大门 + 樱花木神社主殿 + 庭院灯笼 + 两株盛放粉色樱花树。',
      summary_en: 'Crimson Torii entrance gate, cherry plank shrine pavilion, glowing lanterns & twin pink cherry blossom trees.',
      hasBeaconBeam: false
    });
  }

  function buildPirateShip(opts) {
    const v = createVoxelSpace();
    // Open sea
    v.fill(-6, 0, -10, 6, 0, 10, 'water');

    // Tapered Wooden Hull
    for (let z = -8; z <= 8; z++) {
      const halfW = Math.abs(z) >= 7 ? 1 : Math.abs(z) >= 5 ? 2 : 3;
      v.fill(-halfW, 1, z, halfW, 1, z, 'dark_oak_planks');
      for (let y = 2; y <= 3; y++) {
        v.set(-halfW, y, z, 'spruce_planks');
        v.set(halfW, y, z, 'spruce_planks');
        if (Math.abs(z) === 8) v.fill(-halfW, y, z, halfW, y, z, 'dark_oak_planks');
      }
      if (z >= -6 && z <= 6) v.fill(-halfW + 1, 2, z, halfW - 1, 2, z, 'oak_planks');
    }
    // Bowsprit front spike (+z)
    v.fill(0, 3, 9, 0, 4, 10, 'oak_log');

    // Stern Captain Cabin (-z = -8..-4)
    for (let y = 3; y <= 6; y++) {
      for (let x = -3; x <= 3; x++) {
        for (let z = -7; z <= -4; z++) {
          if (Math.abs(x) === 3 || z === -7 || z === -4) {
            const win = y === 5 && (z === -7 || Math.abs(x) === 3) && Math.abs(x) !== 3;
            v.set(x, y, z, win ? 'glass' : (y === 6 ? 'gold_block' : 'dark_oak_planks'));
          }
        }
      }
    }
    v.fill(-3, 6, -7, 3, 6, -4, 'oak_planks');
    v.set(-3, 7, -7, 'lantern'); v.set(3, 7, -7, 'lantern');

    // Main Mast + Billowing White Sails + Red Jolly Flag
    v.fill(0, 3, 1, 0, 13, 1, 'spruce_log');
    v.fill(-4, 6, 2, 4, 10, 2, 'white_wool');
    v.fill(-3, 11, 2, 3, 11, 2, 'white_wool');
    v.set(0, 14, 1, 'red_wool'); v.set(1, 14, 1, 'red_wool');

    return v.toModel({
      id: 'pirate_ship',
      title_zh: '加勒比深色橡木海盗帆船',
      title_en: 'Wooden Pirate Galleon Ship',
      summary_zh: '尖头海盗木船壳 + 船尾船长室与金边饰条 + 高耸主桅杆与巨型白帆、红旗与船尾提灯。',
      summary_en: 'Tapered dark-oak ship hull, gilded stern captain cabin, billowing white wool sails & pirate mast flag.',
      hasBeaconBeam: false
    });
  }

  function buildNetherFortress(opts) {
    const v = createVoxelSpace();
    v.fill(-7, 0, -7, 7, 0, 7, 'magma_block');
    v.fill(-5, 0, -5, 5, 0, 5, 'obsidian');
    for (let y = 1; y <= 7; y++) {
      for (let x = -5; x <= 5; x++) {
        for (let z = -5; z <= 5; z++) {
          if (Math.abs(x) === 5 || Math.abs(z) === 5) {
            v.set(x, y, z, (Math.abs(x) === 5 && Math.abs(z) === 5) ? 'obsidian' : 'nether_bricks');
          }
        }
      }
    }
    v.fill(-1, 1, 5, 1, 4, 5, null);
    v.fill(-1, 0, 5, 1, 0, 7, 'nether_bricks');
    v.set(-2, 4, 6, 'glowstone'); v.set(2, 4, 6, 'glowstone');
    [[-5, -5], [5, -5], [-5, 5], [5, 5]].forEach(function (c) {
      v.fill(c[0], 8, c[1], c[0], 11, c[1], 'obsidian');
      v.set(c[0], 12, c[1], 'magma_block');
    });
    v.fill(-2, 1, -2, 2, 6, 2, 'nether_bricks');
    v.fill(-1, 2, -1, 1, 5, 1, null);
    v.set(0, 7, 0, 'beacon');
    return v.toModel({
      id: 'nether_fortress',
      title_zh: '下界岩浆黑曜石魔王要塞',
      title_en: 'Obsidian & Nether Brick Lava Fortress',
      summary_zh: '岩浆护城池 + 下界砖堡垒 + 黑曜石尖塔 + 荧石火炬与中央信标。',
      summary_en: 'Magma lava moat, Nether Brick keep, Obsidian corner spires, Glowstone lighting & central beacon.',
      hasBeaconBeam: true
    });
  }

  function buildHouse(opts) {
    const v = createVoxelSpace();
    const p = getPalette(opts.style === 'medieval' ? 'oak' : (opts.style || 'oak'));
    const w = opts.size === 'large' ? 6 : opts.size === 'small' ? 4 : 5;
    const d = opts.size === 'large' ? 5 : 4;
    const h = 5;
    v.fill(-w - 2, 0, -d - 2, w + 2, 0, d + 3, opts.snow ? 'snow_block' : 'grass_block');
    v.fill(-1, 0, d + 1, 1, 0, d + 3, 'cobblestone');
    v.fill(-w, 1, -d, w, 1, d, p.base);
    v.fill(-w + 1, 1, -d + 1, w - 1, 1, d - 1, p.wood);
    for (let y = 2; y <= h; y++) {
      for (let x = -w; x <= w; x++) {
        for (let z = -d; z <= d; z++) {
          if (Math.abs(x) === w || Math.abs(z) === d) {
            v.set(x, y, z, (Math.abs(x) === w && Math.abs(z) === d) ? p.pillar : p.wall);
          }
        }
      }
    }
    for (let x = -w; x <= w; x++) { v.set(x, 4, d, p.pillar); v.set(x, 4, -d, p.pillar); }
    v.fill(0, 2, d, 0, 3, d, null);
    v.fill(-w + 2, 3, d, -2, 3, d, 'glass'); v.fill(2, 3, d, w - 2, 3, d, 'glass');
    v.fill(-w, 3, -1, -w, 3, 1, 'glass'); v.fill(w, 3, -1, w, 3, 1, 'glass');
    v.fill(-1, 5, d, 1, 5, d, 'glass');
    v.fill(-w + 1, 2, -d + 1, -w + 3, 3, -d + 1, 'bookshelf');
    v.set(-1, 3, d + 1, p.light); v.set(1, 3, d + 1, p.light);
    for (let step = 0; step <= d + 1; step++) {
      const y = h + step, zFront = d + 1 - step, zBack = -d - 1 + step;
      if (zBack > zFront) break;
      for (let x = -w - 1; x <= w + 1; x++) {
        v.set(x, y, zFront, opts.snow ? 'snow_block' : p.roof);
        v.set(x, y, zBack, opts.snow ? 'snow_block' : p.roof);
        if (Math.abs(x) === w && step > 0) {
          for (let z = zBack + 1; z < zFront; z++) v.set(x, y, z, p.wall);
        }
      }
    }
    v.fill(w - 1, 2, -d + 1, w - 1, h + d + 2, -d + 1, 'bricks');
    const tx = -w - 1, tz = d + 2;
    v.fill(tx, 1, tz, tx, 4, tz, 'oak_log');
    v.fill(tx - 1, 4, tz - 1, tx + 1, 5, tz + 1, opts.cherry ? 'cherry_leaves' : 'leaves');
    v.set(tx, 6, tz, opts.cherry ? 'cherry_leaves' : 'leaves');
    return v.toModel({
      id: 'house',
      title_zh: '生存双层原木别墅' + (opts.size === 'large' ? '（豪华版）' : ''),
      title_en: '2-Story Survival Timber Villa',
      summary_zh: '经典原木柱框 + 坡顶悬挑屋檐 + 全景玻璃窗 + 书架内饰 + 红砖烟囱与院子树。',
      summary_en: 'Timber-framed survival villa with pitched overhang roof, glass windows, bookshelves & brick chimney.',
      hasBeaconBeam: false
    });
  }

  function buildPagoda(opts) {
    const v = createVoxelSpace();
    const p = getPalette(opts.style === 'dark' ? 'dark' : 'oriental');
    const tiers = opts.size === 'small' ? 2 : opts.size === 'large' ? 4 : 3;
    v.fill(-6, 0, -6, 6, 0, 6, 'stone_bricks');
    v.fill(-5, 1, -5, 5, 1, 5, 'stone_bricks');
    v.fill(-1, 1, 5, 1, 1, 6, 'cobblestone');
    let curY = 2;
    for (let tier = 0; tier < tiers; tier++) {
      const r = Math.max(2, 4 - tier);
      for (let y = curY; y < curY + 3; y++) {
        for (let x = -r; x <= r; x++) {
          for (let z = -r; z <= r; z++) {
            if (Math.abs(x) === r || Math.abs(z) === r) {
              v.set(x, y, z, (Math.abs(x) === r && Math.abs(z) === r) ? p.pillar : p.wall);
            }
          }
        }
      }
      if (tier === 0) v.fill(0, curY, r, 0, curY + 1, r, null);
      else { v.set(0, curY + 1, r, 'glass'); v.set(0, curY + 1, -r, 'glass'); v.set(r, curY + 1, 0, 'glass'); v.set(-r, curY + 1, 0, 'glass'); }
      const eaveR = r + 2, roofY = curY + 3;
      for (let x = -eaveR; x <= eaveR; x++) {
        for (let z = -eaveR; z <= eaveR; z++) {
          const m = Math.max(Math.abs(x), Math.abs(z));
          if (m === eaveR) {
            const tip = Math.abs(x) === eaveR && Math.abs(z) === eaveR;
            v.set(x, tip ? roofY + 1 : roofY, z, p.roof);
            if (tip) v.set(x, roofY - 1, z, p.light);
          } else if (m === eaveR - 1) v.set(x, roofY, z, p.roof);
          else if (m <= r) v.set(x, roofY + 1, z, p.wood);
        }
      }
      curY = roofY + 1;
    }
    v.fill(-1, curY + 1, -1, 1, curY + 1, 1, p.roof);
    v.set(0, curY + 2, 0, p.roof); v.set(0, curY + 3, 0, 'gold_block'); v.set(0, curY + 4, 0, 'gold_block');
    return v.toModel({
      id: 'pagoda', title_zh: '中式古风' + tiers + '层飞檐宝塔', title_en: tiers + '-Tier Oriental Pagoda',
      summary_zh: '朱红陶瓦宫墙 + 深色木柱 + 四角飞檐翘角金瓦 + 檐下宫灯。',
      summary_en: 'Crimson terracotta walls, timber pillars, upturned golden eaves & corner lanterns.',
      hasBeaconBeam: false
    });
  }

  function buildShrine(opts) {
    const v = createVoxelSpace();
    const mineral = opts.style === 'oriental' || opts.style === 'desert' ? 'gold_block' : 'diamond_block';
    const wall = opts.style === 'dark' ? 'deepslate_tiles' : 'stone_bricks';
    v.fill(-6, 0, -6, 6, 0, 6, wall);
    v.fill(-5, 0, -5, 5, 0, 5, 'obsidian');
    for (let tier = 0; tier < 4; tier++) {
      const r = 4 - tier;
      v.fill(-r, 1 + tier, -r, r, 1 + tier, r, mineral);
    }
    v.set(0, 5, 0, 'beacon');
    [[-6, -6], [6, -6], [-6, 6], [6, 6]].forEach(function (c) {
      v.fill(c[0], 1, c[1], c[0], 6, c[1], wall);
      v.set(c[0], 7, c[1], 'gold_block'); v.set(c[0], 8, c[1], 'lantern');
    });
    for (let x = -3; x <= 3; x++) { v.set(x, 1, -6, 'bookshelf'); v.set(x, 2, -6, 'bookshelf'); }
    v.set(0, 3, -6, 'bookshelf');
    return v.toModel({
      id: 'shrine', title_zh: '满级 4 层信标神殿（精确 164 矿块 + 15 书架）', title_en: 'Full 4-Tier Beacon Shrine (Exact 164 Blocks)',
      summary_zh: '严格还原 MC 满级信标 9×9 / 7×7 / 5×5 / 3×3 精确 164 块金字塔 + 信标光柱 + 15 书架。',
      summary_en: 'Exact 164-block 4-tier beacon pyramid with glowing sky beam & 15 bookshelves.',
      hasBeaconBeam: true
    });
  }

  function buildWatchtower(opts) {
    const v = createVoxelSpace();
    const p = getPalette(opts.style || 'medieval');
    const radius = opts.size === 'large' ? 4 : 3;
    const h = opts.size === 'small' ? 9 : opts.size === 'large' ? 14 : 11;
    v.fill(-radius - 2, 0, -radius - 2, radius + 2, 0, radius + 2, 'grass_block');
    for (let y = 1; y <= h; y++) {
      for (let x = -radius; x <= radius; x++) {
        for (let z = -radius; z <= radius; z++) {
          const dist = Math.hypot(x, z);
          if (dist <= radius + 0.25 && dist >= radius - 0.85) {
            v.set(x, y, z, y <= 2 ? p.base : ((x + y + z) % 5 === 0 ? p.wallAlt : p.wall));
          }
        }
      }
      v.set(0, y, 0, p.pillar);
    }
    v.fill(0, 1, radius, 0, 2, radius, null);
    for (let y = 4; y < h - 1; y += 3) {
      v.set(0, y, radius, 'glass'); v.set(0, y, -radius, 'glass'); v.set(radius, y, 0, 'glass'); v.set(-radius, y, 0, 'glass');
    }
    const dr = radius + 1;
    for (let x = -dr; x <= dr; x++) {
      for (let z = -dr; z <= dr; z++) {
        const dist = Math.hypot(x, z);
        if (dist <= dr + 0.2) {
          v.set(x, h, z, p.wood);
          if (dist >= dr - 0.8) v.set(x, h + 1, z, (x + z) % 2 === 0 ? p.wall : p.trim);
        }
      }
    }
    v.set(0, h + 1, 0, 'beacon');
    v.set(dr, h + 2, 0, p.light); v.set(-dr, h + 2, 0, p.light); v.set(0, h + 2, dr, p.light); v.set(0, h + 2, -dr, p.light);
    for (let step = 0; step <= radius; step++) {
      const cr = radius - step;
      for (let x = -cr; x <= cr; x++) {
        for (let z = -cr; z <= cr; z++) {
          if (Math.hypot(x, z) <= cr + 0.35) v.set(x, h + 3 + step, z, p.roof);
        }
      }
    }
    v.set(0, h + 4 + radius, 0, p.accent);
    return v.toModel({
      id: 'watchtower', title_zh: '圆形中世纪瞭望灯塔', title_en: 'Round Medieval Lighthouse Tower',
      summary_zh: '圆形石砖塔身 + 中央螺旋柱 + 悬挑木质观景台 + 顶层信标灯室。',
      summary_en: 'Cylindrical stone tower with central spiral pillar, cantilevered deck & beacon crown.',
      hasBeaconBeam: true
    });
  }

  function buildRaftBoat(opts) {
    const v = createVoxelSpace();
    const w = opts.size === 'large' ? 6 : 5, l = opts.size === 'large' ? 8 : 6;
    v.fill(-w - 2, 0, -l - 2, w + 2, 0, l + 2, 'water');
    for (let x = -w; x <= w; x++) {
      for (let z = -l; z <= l; z++) {
        if (Math.abs(z) === l && Math.abs(x) >= w - 1) continue;
        const isEdge = Math.abs(x) === w || Math.abs(z) === l || (Math.abs(z) === l - 1 && Math.abs(x) >= w - 1);
        v.set(x, 0, z, isEdge ? 'raft_armor' : 'raft_plank');
      }
    }
    for (let x = -w + 1; x <= w - 1; x++) v.set(x, 0, l - 2, 'raft_net');
    v.set(-2, 1, -l + 2, 'raft_engine'); v.set(2, 1, -l + 2, 'raft_engine'); v.set(0, 0, 0, 'raft_anchor');
    for (let y = 1; y <= 3; y++) {
      for (let x = -2; x <= 2; x++) {
        for (let z = -2; z <= 1; z++) {
          if (Math.abs(x) === 2 || z === -2 || z === 1) {
            const win = y === 2 && (z === 1 || Math.abs(x) === 2) && !(Math.abs(x) === 2 && (z === -2 || z === 1));
            v.set(x, y, z, win ? 'glass' : 'oak_planks');
          }
        }
      }
    }
    v.fill(-3, 4, -3, 3, 4, 2, 'spruce_planks');
    v.set(-3, 5, 2, 'lantern'); v.set(3, 5, 2, 'lantern');
    v.fill(0, 5, 0, 0, 10, 0, 'spruce_log');
    v.fill(-2, 6, 1, 2, 9, 1, 'white_wool');
    v.set(0, 11, 0, 'red_wool');
    return v.toModel({
      id: 'raft_boat', title_zh: 'Raft 双层防鲨旗舰木筏（含收集网与双引擎）', title_en: 'Raft 2-Deck Armored Yacht',
      summary_zh: '外圈全金属防鲨加固 + 前排收集网 + 双蒸汽引擎 + 固定锚 + 二层舰桥与白帆。',
      summary_en: 'Full outer shark armor, front collection nets, twin steam engines, 2nd-floor cabin & sail.',
      hasBeaconBeam: false
    });
  }

  function parsePrompt(rawText) {
    const s = (rawText || '').toLowerCase();
    let template = 'castle';
    if (/现代|泳池|豪宅|石英|玻璃房|落地窗|modern|villa|pool|mansion/.test(s)) template = 'modern_villa';
    else if (/樱花|日式|鸟居|神社|温泉|cherry|sakura|torii|shrine|japanese/.test(s)) template = 'cherry_shrine';
    else if (/海盗|帆船|战舰|战船|大船|pirate|galleon|ship/.test(s)) template = 'pirate_ship';
    else if (/下界|地狱|岩浆|魔王|黑曜|nether|lava|hell|demon/.test(s)) template = 'nether_fortress';
    else if (/raft|木筏|游艇|船屋|yacht|raft/.test(s)) template = 'raft_boat';
    else if (/中式|古塔|宝塔|寺|庙|楼阁|飞檐|pagoda|temple|oriental|chinese/.test(s)) template = 'pagoda';
    else if (/信标|神殿|金字塔|附魔|祭坛|beacon|pyramid/.test(s)) template = 'shrine';
    else if (/灯塔|瞭望|哨塔|圆塔|法师塔|tower|lighthouse/.test(s)) template = 'watchtower';
    else if (/木屋|小屋|房子|农舍|树屋|家|cabin|house|cottage/.test(s)) template = 'house';
    else if (/城堡|要塞|堡垒|城墙|皇宫|castle|fort|citadel|keep/.test(s)) template = 'castle';

    let style = template === 'pagoda' ? 'oriental' : template === 'house' ? 'oak' : 'medieval';
    if (/暗黑|黑曜|深板岩|暗影|dark|deepslate|gothic/.test(s)) style = 'dark';
    else if (/中式|红墙|金瓦|金|皇|red|gold|oriental/.test(s)) style = 'oriental';
    else if (/沙漠|砂岩|埃及|desert|sand/.test(s)) style = 'desert';
    else if (/橡木|原木|田园|温暖|oak|wood|cozy/.test(s)) style = 'oak';

    let size = 'medium';
    if (/迷你|小|紧凑|简易|small|mini|compact/.test(s)) size = 'small';
    else if (/大|宏伟|巨型|豪华|超级|大型|large|big|mega|grand/.test(s)) size = 'large';

    return {
      template: template,
      style: style,
      size: size,
      moat: !/无护城河|不要水|no moat/.test(s),
      snow: /雪|冰|冬|极地|snow|ice|winter/.test(s),
      cherry: /樱花|粉|sakura|cherry|pink/.test(s)
    };
  }

  function generateLocalBuilding(opts) {
    switch (opts.template) {
      case 'modern_villa': return buildModernVilla(opts);
      case 'cherry_shrine': return buildCherryShrine(opts);
      case 'pirate_ship': return buildPirateShip(opts);
      case 'nether_fortress': return buildNetherFortress(opts);
      case 'house': return buildHouse(opts);
      case 'pagoda': return buildPagoda(opts);
      case 'shrine': return buildShrine(opts);
      case 'watchtower': return buildWatchtower(opts);
      case 'raft_boat': return buildRaftBoat(opts);
      default: return buildCastle(opts);
    }
  }

  // =========================================================================
  // Live AI Architect API Client (Cloudflare Pages Function OR optional BYOK)
  // =========================================================================
  function extractJsonFromText(text) {
    const clean = String(text || '').trim();
    const fence = clean.match(/```(?:json)?\s*([\s\S]*?)```/i);
    const body = fence ? fence[1] : clean;
    const start = body.indexOf('{');
    const end = body.lastIndexOf('}');
    if (start === -1 || end <= start) throw new Error('No JSON object in AI output');
    return JSON.parse(body.slice(start, end + 1));
  }

  function buildSystemPrompt() {
    const ids = window.PixelAtlas.BUILDABLE_IDS.join(', ');
    return (
      'You are BaseTools 3D Voxel Architect for Minecraft and Raft. Output ONLY valid JSON (no markdown commentary) describing a rich, architecturally impressive 3D voxel building.\n' +
      'Schema: {"title_zh":"...","title_en":"...","summary_zh":"...","summary_en":"...","hasBeaconBeam":false,"ops":[...]}\n' +
      'Coordinates: integers x in [-9..9], z in [-9..9], y in [0..18] (y=0 is ground/water).\n' +
      'Allowed ops:\n' +
      '- {"op":"fill","from":[x1,y1,z1],"to":[x2,y2,z2],"block":"..."}\n' +
      '- {"op":"walls","from":[x1,y1,z1],"to":[x2,y2,z2],"block":"..."}\n' +
      '- {"op":"cylinder","cx":0,"cz":0,"y1":1,"y2":8,"r":4,"hollow":true,"block":"..."}\n' +
      '- {"op":"dome","cx":0,"cy":6,"cz":0,"r":4,"hollow":true,"block":"..."}\n' +
      '- {"op":"gable_roof","x1":-5,"z1":-4,"x2":5,"z2":4,"y":6,"axis":"x","block":"..."}\n' +
      '- {"op":"pyramid","x1":-4,"z1":-4,"x2":4,"z2":4,"y":1,"height":4,"hollow":false,"block":"..."}\n' +
      '- {"op":"arch","cx":0,"cz":5,"y":1,"width":3,"height":4,"axis":"z","block":"air"}\n' +
      '- {"op":"tree","x":-6,"y":1,"z":5,"height":4,"log":"oak_log","leaves":"leaves"}\n' +
      '- {"op":"set","pos":[x,y,z],"block":"torch"}\n' +
      'Allowed block IDs (plus "air" to carve doors/windows): ' + ids + '.\n' +
      'Include 20-65 varied ops: foundation/ground, walls, roof, glass windows, carved doors, interior/exterior lighting (torch/lantern/sea_lantern), and decorative details.'
    );
  }

  async function requestAIBlueprint(prompt, cfg) {
    // Mode 1: User-supplied BYOK (OpenAI-compatible: DeepSeek / SiliconFlow / OpenAI / Gemini OpenAI endpoint)
    if (cfg && cfg.apiKey && cfg.baseUrl && cfg.model) {
      const endpoint = cfg.baseUrl.replace(/\/+$/, '') + '/chat/completions';
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + cfg.apiKey.trim()
        },
        body: JSON.stringify({
          model: cfg.model.trim(),
          temperature: 0.45,
          messages: [
            { role: 'system', content: buildSystemPrompt() },
            { role: 'user', content: 'Design a 3D voxel building for: ' + prompt }
          ]
        })
      });
      if (!resp.ok) throw new Error('API HTTP ' + resp.status);
      const data = await resp.json();
      const content = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
      const plan = extractJsonFromText(content);
      return { model: compileVoxelDSL(plan), source: 'byok', remaining: null };
    }

    // Mode 2: Zero-cost Cloudflare Pages Function backend (/api/generate)
    const headers = { 'Content-Type': 'application/json' };
    if (cfg && cfg.vipCode) headers['X-VIP-Code'] = cfg.vipCode.trim();
    const resp = await fetch('/api/generate', {
      method: 'POST',
      headers: headers,
      body: JSON.stringify({ prompt: prompt })
    });
    if (!resp.ok) {
      let errMsg = 'HTTP ' + resp.status;
      try {
        const j = await resp.json();
        if (j && j.error) errMsg = j.error;
        if (resp.status === 429) return { quotaExceeded: true, error: errMsg };
      } catch (_) { /* static local server 404/405/501 falls back cleanly */ }
      throw new Error(errMsg);
    }
    const payload = await resp.json();
    if (!payload || !payload.plan || !Array.isArray(payload.plan.ops)) throw new Error('Invalid AI plan');
    return {
      model: compileVoxelDSL(payload.plan),
      source: 'cloud_ai',
      remaining: payload.remaining,
      vip: !!payload.vip
    };
  }

  // =========================================================================
  // Textured 3D Isometric Voxel Renderer
  // =========================================================================
  function rotateCoord(v, rot, sx, sz) {
    const r = ((rot % 4) + 4) % 4;
    if (r === 0) return { rx: v.x, ry: v.y, rz: v.z };
    if (r === 1) return { rx: sz - 1 - v.z, ry: v.y, rz: v.x };
    if (r === 2) return { rx: sx - 1 - v.x, ry: v.y, rz: sz - 1 - v.z };
    return { rx: v.z, ry: v.y, rz: sx - 1 - v.x };
  }

  function render3DVoxelModel(canvas, model, opts) {
    const ctx = canvas.getContext('2d');
    const cssW = opts.width || 620;
    const cssH = opts.height || 440;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    canvas.style.width = cssW + 'px';
    canvas.style.height = cssH + 'px';

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;

    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    const grad = ctx.createLinearGradient(0, 0, 0, cssH);
    if (isLight) { grad.addColorStop(0, '#dbeafe'); grad.addColorStop(1, '#f8fafc'); }
    else { grad.addColorStop(0, '#0b1426'); grad.addColorStop(1, '#111827'); }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cssW, cssH);

    const rot = opts.rot || 0;
    const maxLayer = opts.maxLayer !== undefined ? opts.maxLayer : model.sizeY - 1;
    const rSizeX = rot % 2 === 0 ? model.sizeX : model.sizeZ;
    const rSizeZ = rot % 2 === 0 ? model.sizeZ : model.sizeX;

    const spanW = (rSizeX + rSizeZ);
    const spanH = (rSizeX + rSizeZ) * 0.5 + model.sizeY * 1.15;
    const zoom = opts.zoom || 1;
    const tw = Math.max(3, Math.min((cssW * 0.86) / Math.max(4, spanW), (cssH * 0.82) / Math.max(4, spanH)) * zoom);
    const th = tw * 0.52;
    const vh = tw * 1.06;

    const centerX = cssW * 0.5 + (rSizeZ - rSizeX) * tw * 0.5;
    const totalIsoH = (rSizeX + rSizeZ) * th + model.sizeY * vh;
    const originY = (cssH - totalIsoH) * 0.5 + model.sizeY * vh;

    const visible = [];
    const rotLookup = new Set();
    const rotItems = [];

    for (let i = 0; i < model.voxels.length; i++) {
      const v = model.voxels[i];
      if (v.y > maxLayer) continue;
      const rc = rotateCoord(v, rot, model.sizeX, model.sizeZ);
      const item = { rx: rc.rx, ry: rc.ry, rz: rc.rz, block: v.block };
      rotItems.push(item);
      const def = window.PixelAtlas.BLOCKS[v.block];
      if (def && !def.translucent && !def.isTorch) rotLookup.add(rc.rx + ',' + rc.ry + ',' + rc.rz);
    }

    for (let i = 0; i < rotItems.length; i++) {
      const it = rotItems[i];
      const def = window.PixelAtlas.BLOCKS[it.block];
      const occTop = rotLookup.has(it.rx + ',' + (it.ry + 1) + ',' + it.rz);
      const occLeft = rotLookup.has(it.rx + ',' + it.ry + ',' + (it.rz + 1));
      const occRight = rotLookup.has((it.rx + 1) + ',' + it.ry + ',' + it.rz);
      if (occTop && occLeft && occRight && (!def || !def.isTorch)) continue;
      it.drawTop = !occTop; it.drawLeft = !occLeft; it.drawRight = !occRight;
      visible.push(it);
    }

    visible.sort(function (a, b) {
      const da = a.rx + a.ry + a.rz, db = b.rx + b.ry + b.rz;
      if (da !== db) return da - db;
      if (a.ry !== b.ry) return a.ry - b.ry;
      if (a.rx !== b.rx) return a.rx - b.rx;
      return a.rz - b.rz;
    });

    const atlas = window.PixelAtlas;
    for (let i = 0; i < visible.length; i++) {
      const it = visible[i];
      const sp = atlas.getSprite(it.block);
      const bx = centerX + (it.rx - it.rz) * tw;
      const by = originY + (it.rx + it.rz) * th - (it.ry + 1) * vh;

      if (sp.def.isTorch) {
        const glow = ctx.createRadialGradient(bx, by + th + vh * 0.35, 1, bx, by + th + vh * 0.35, tw * 1.4);
        glow.addColorStop(0, 'rgba(255, 210, 70, 0.55)');
        glow.addColorStop(1, 'rgba(255, 210, 70, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath(); ctx.arc(bx, by + th + vh * 0.35, tw * 1.4, 0, Math.PI * 2); ctx.fill();
        const sz = tw * 1.5;
        ctx.drawImage(sp.side, bx - sz / 2, by + th * 0.3, sz, sz);
        continue;
      }

      const prevAlpha = ctx.globalAlpha;
      if (sp.def.translucent) ctx.globalAlpha = 0.78;

      if (it.drawTop) {
        ctx.save(); ctx.transform(tw / 16, th / 16, -tw / 16, th / 16, bx, by);
        ctx.imageSmoothingEnabled = false; ctx.drawImage(sp.top, 0, 0, 16, 16, -0.35, -0.35, 16.7, 16.7); ctx.restore();
      }
      if (it.drawLeft) {
        ctx.save(); ctx.transform(tw / 16, th / 16, 0, vh / 16, bx - tw, by + th);
        ctx.imageSmoothingEnabled = false; ctx.drawImage(sp.left, 0, 0, 16, 16, -0.35, -0.35, 16.7, 16.7); ctx.restore();
      }
      if (it.drawRight) {
        ctx.save(); ctx.transform(tw / 16, -th / 16, 0, vh / 16, bx, by + 2 * th);
        ctx.imageSmoothingEnabled = false; ctx.drawImage(sp.right, 0, 0, 16, 16, -0.35, -0.35, 16.7, 16.7); ctx.restore();
      }
      ctx.globalAlpha = prevAlpha;

      if (it.block === 'beacon' && model.meta.hasBeaconBeam && maxLayer >= it.ry) {
        ctx.save();
        const beamW = Math.max(4, tw * 0.55);
        const bg = ctx.createLinearGradient(bx - beamW, 0, bx + beamW, 0);
        bg.addColorStop(0, 'rgba(94, 234, 212, 0)');
        bg.addColorStop(0.5, 'rgba(165, 243, 252, 0.85)');
        bg.addColorStop(1, 'rgba(94, 234, 212, 0)');
        ctx.fillStyle = bg;
        ctx.fillRect(bx - beamW, 0, beamW * 2, by + th);
        ctx.restore();
      }
    }
  }

  // =========================================================================
  // Interactive Studio Controller
  // =========================================================================
  function initArchitect() {
    const root = document.getElementById('architect-app');
    if (!root || !window.BaseTools || !window.PixelAtlas) return;

    const { t, lang, escapeHtml, formatStacks, storageGet, storageSet, toast } = window.BaseTools;
    const atlas = window.PixelAtlas;

    const GALLERY = [
      { id: 'castle', prompt_zh: '造一座我的世界的中世纪石砖城堡，带4个角塔和护城河', prompt_en: 'Medieval stone brick castle with 4 towers and moat', label_zh: '中世纪石砖城堡', label_en: 'Medieval Castle', sub_zh: '4角塔 · 护城河', sub_en: '4 Towers + Moat', opts: { template: 'castle', style: 'medieval', size: 'medium', moat: true } },
      { id: 'modern_villa', prompt_zh: '造一座带泳池和全景落地窗的现代玻璃豪宅', prompt_en: 'Modern glass villa with lit swimming pool', label_zh: '现代泳池豪宅', label_en: 'Modern Pool Villa', sub_zh: '石英悬挑 · 发光泳池', sub_en: 'Quartz + Pool', opts: { template: 'modern_villa', style: 'medieval', size: 'medium' } },
      { id: 'cherry_shrine', prompt_zh: '造一座粉色樱花日式鸟居神社庭院', prompt_en: 'Pink cherry blossom Japanese shrine with Torii gate', label_zh: '樱花日式庭院', label_en: 'Cherry Shrine', sub_zh: '朱红鸟居 · 樱花树', sub_en: 'Torii + Sakura', opts: { template: 'cherry_shrine', style: 'oriental', size: 'medium' } },
      { id: 'pirate_ship', prompt_zh: '造一艘加勒比深色橡木海盗帆船', prompt_en: 'Wooden Caribbean pirate galleon ship', label_zh: '加勒比海盗船', label_en: 'Pirate Galleon', sub_zh: '船长室 · 巨型白帆', sub_en: 'Hull + White Sails', opts: { template: 'pirate_ship', style: 'oak', size: 'medium' } },
      { id: 'pagoda', prompt_zh: '造一座中式古风红墙金瓦三层飞檐宝塔', prompt_en: '3-tier Chinese red and gold pagoda', label_zh: '中式飞檐宝塔', label_en: 'Oriental Pagoda', sub_zh: '朱红宫墙 · 金瓦翘角', sub_en: 'Red & Gold Eaves', opts: { template: 'pagoda', style: 'oriental', size: 'medium' } },
      { id: 'raft_boat', prompt_zh: '造一座 Raft 海上双层防鲨旗舰木筏，带收集网和双引擎', prompt_en: 'Raft 2-deck armored yacht with collection nets & twin engines', label_zh: 'Raft 旗舰木筏', label_en: 'Raft Mega Yacht', sub_zh: '外圈防鲨 · 双引擎', sub_en: 'Armored + Engines', opts: { template: 'raft_boat', style: 'oak', size: 'medium' } }
    ];

    const state = {
      opts: { template: root.dataset.defaultTemplate || 'castle', style: root.dataset.defaultStyle || 'medieval', size: 'medium', moat: true },
      model: null,
      view: '3d',
      rot: 0,
      zoom: 1,
      activeLayer: 99,
      selectedBlock: 'stone_bricks',
      animTimer: null,
      checkedMap: {},
      metrics2d: { cell: 24, pad: 24, cols: 15, rows: 15 },
      isGenerating: false,
      aiCfg: storageGet('bt_ai_cfg_v3', { baseUrl: 'https://api.deepseek.com/v1', model: 'deepseek-chat', apiKey: '', vipCode: '' })
    };

    const promptInput = root.querySelector('#arch-prompt');
    const btnGenerate = root.querySelector('#arch-generate');
    const galleryEl = root.querySelector('#arch-gallery');
    const styleSelect = root.querySelector('#arch-style');
    const sizeSelect = root.querySelector('#arch-size');
    const aiBanner = root.querySelector('#arch-ai-banner');
    const engineBadge = root.querySelector('#arch-engine-badge');
    const viewBtns = root.querySelectorAll('[data-arch-view]');
    const canvas = root.querySelector('#arch-canvas');
    const layerSlider = root.querySelector('#arch-layer');
    const layerVal = root.querySelector('#arch-layer-val');
    const btnLayerPrev = root.querySelector('#arch-layer-prev');
    const btnLayerNext = root.querySelector('#arch-layer-next');
    const btnPlay = root.querySelector('#arch-play');
    const btnRotLeft = root.querySelector('#arch-rot-left');
    const btnRotRight = root.querySelector('#arch-rot-right');
    const btnExportPng = root.querySelector('#arch-export-png');
    const btnExportMc = root.querySelector('#arch-export-mc');
    const hoverTip = root.querySelector('#arch-hover-tip');

    const statDim = root.querySelector('#arch-stat-dim');
    const statTotal = root.querySelector('#arch-stat-total');
    const statTypes = root.querySelector('#arch-stat-types');
    const matListEl = root.querySelector('#arch-materials');
    const recipeSlotEl = root.querySelector('#arch-recipe-viewer');

    // AI / VIP Settings Drawer
    const btnToggleSettings = root.querySelector('#arch-ai-settings-btn');
    const settingsPanel = root.querySelector('#arch-ai-settings');
    const inpBaseUrl = root.querySelector('#ai-base-url');
    const inpModel = root.querySelector('#ai-model');
    const inpApiKey = root.querySelector('#ai-api-key');
    const inpVipCode = root.querySelector('#ai-vip-code');
    const btnSaveAi = root.querySelector('#ai-save-cfg');

    function syncEngineBadge(modeLabel, isLive) {
      if (!engineBadge) return;
      engineBadge.className = 'pill ' + (isLive ? 'pill-green' : 'pill-accent');
      engineBadge.textContent = modeLabel;
    }

    function renderGallery() {
      galleryEl.innerHTML = GALLERY.map(function (g) {
        const active = g.opts.template === state.opts.template && (!state.model || !state.model.meta.isAI) ? ' active' : '';
        return (
          '<button type="button" class="bldg-card' + active + '" data-gallery-id="' + g.id + '">' +
            '<canvas class="bldg-thumb" data-thumb-id="' + g.id + '"></canvas>' +
            '<strong>' + escapeHtml(lang === 'zh' ? g.label_zh : g.label_en) + '</strong>' +
            '<span>' + escapeHtml(lang === 'zh' ? g.sub_zh : g.sub_en) + '</span>' +
          '</button>'
        );
      }).join('');

      GALLERY.forEach(function (g) {
        const thumbCanvas = galleryEl.querySelector('[data-thumb-id="' + g.id + '"]');
        if (thumbCanvas) render3DVoxelModel(thumbCanvas, generateLocalBuilding(g.opts), { width: 170, height: 112, rot: 0, zoom: 1.05 });
      });

      galleryEl.querySelectorAll('[data-gallery-id]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const item = GALLERY.find(function (x) { return x.id === btn.dataset.galleryId; });
          if (!item) return;
          stopAnim();
          state.opts = Object.assign({}, item.opts);
          if (promptInput) promptInput.value = lang === 'zh' ? item.prompt_zh : item.prompt_en;
          applyModel(generateLocalBuilding(state.opts), false);
        });
      });
    }

    function stopAnim() {
      if (state.animTimer) {
        clearInterval(state.animTimer);
        state.animTimer = null;
        if (btnPlay) btnPlay.textContent = t('▶ 演示逐层盖楼', '▶ Animate Build');
      }
    }

    function draw2DBlueprintLayer() {
      const ctx = canvas.getContext('2d');
      const m = state.model;
      const layer = state.activeLayer;
      const cols = m.sizeX, rows = m.sizeZ;
      const wrapW = canvas.parentElement ? canvas.parentElement.clientWidth - 16 : 600;
      const targetPx = Math.min(600, Math.max(250, wrapW));
      const pad = targetPx < 360 ? 20 : 28;
      const cell = Math.max(12, Math.min(34, Math.floor((targetPx - pad * 2) / Math.max(cols, rows))));
      const cssW = cols * cell + pad * 2, cssH = rows * cell + pad * 2;
      const dpr = Math.min(2, window.devicePixelRatio || 1);

      canvas.width = Math.round(cssW * dpr); canvas.height = Math.round(cssH * dpr);
      canvas.style.width = cssW + 'px'; canvas.style.height = cssH + 'px';
      state.metrics2d = { cell: cell, pad: pad, cols: cols, rows: rows };

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;
      const isLight = document.documentElement.getAttribute('data-theme') === 'light';
      ctx.fillStyle = isLight ? '#f1f5f9' : '#090d14';
      ctx.fillRect(0, 0, cssW, cssH);

      ctx.strokeStyle = isLight ? 'rgba(15,23,42,0.12)' : 'rgba(148,163,184,0.16)';
      ctx.lineWidth = 1;
      for (let x = 0; x <= cols; x++) { ctx.beginPath(); ctx.moveTo(pad + x * cell + 0.5, pad); ctx.lineTo(pad + x * cell + 0.5, pad + rows * cell); ctx.stroke(); }
      for (let z = 0; z <= rows; z++) { ctx.beginPath(); ctx.moveTo(pad, pad + z * cell + 0.5); ctx.lineTo(pad + cols * cell, pad + z * cell + 0.5); ctx.stroke(); }

      for (let z = 0; z < rows; z++) {
        for (let x = 0; x < cols; x++) {
          const px = pad + x * cell, py = pad + z * cell;
          const cur = m.map.get(x + ',' + layer + ',' + z);
          const below = layer > 0 ? m.map.get(x + ',' + (layer - 1) + ',' + z) : null;
          if (!cur && below) {
            ctx.save(); ctx.globalAlpha = 0.24;
            ctx.drawImage(atlas.getSprite(below.block).top, px + 1, py + 1, cell - 2, cell - 2);
            ctx.restore();
          }
          if (cur) {
            ctx.drawImage(atlas.getSprite(cur.block).side, px + 1, py + 1, cell - 2, cell - 2);
            if (state.checkedMap[layer + ':' + x + ',' + z]) {
              ctx.fillStyle = 'rgba(16, 185, 129, 0.55)'; ctx.fillRect(px + 1, py + 1, cell - 2, cell - 2);
              ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
              ctx.beginPath(); ctx.moveTo(px + cell * 0.25, py + cell * 0.52); ctx.lineTo(px + cell * 0.44, py + cell * 0.72); ctx.lineTo(px + cell * 0.76, py + cell * 0.30); ctx.stroke();
            }
          }
        }
      }

      ctx.fillStyle = isLight ? '#475569' : '#94a3b8';
      ctx.font = '11px ui-monospace, monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (let x = 0; x < cols; x += (cols > 16 ? 2 : 1)) ctx.fillText(String(x + 1), pad + x * cell + cell / 2, pad - 11);
      ctx.textAlign = 'right';
      for (let z = 0; z < rows; z += (rows > 16 ? 2 : 1)) ctx.fillText(String(z + 1), pad - 6, pad + z * cell + cell / 2);
    }

    function renderStage() {
      const m = state.model;
      layerSlider.max = m.sizeY;
      layerSlider.value = state.activeLayer + 1;
      layerVal.textContent = t('第 ' + (state.activeLayer + 1) + ' / ' + m.sizeY + ' 层', 'Layer ' + (state.activeLayer + 1) + ' / ' + m.sizeY);

      if (state.view === '3d') {
        const wrapW = canvas.parentElement ? canvas.parentElement.clientWidth - 16 : 620;
        const cssW = Math.min(640, Math.max(280, wrapW));
        render3DVoxelModel(canvas, m, { width: cssW, height: Math.round(cssW * 0.74), rot: state.rot, zoom: state.zoom, maxLayer: state.activeLayer });
        hoverTip.textContent = t('3D 实体视图：点上方“左转 / 右转”360° 观察建筑，拖“建造层数”滑块可从地基逐层拆解！', '3D Entity View: Rotate 360° or slide Layer bar to peel from foundation up!');
      } else {
        draw2DBlueprintLayer();
        hoverTip.textContent = t('2D 实体贴图图纸：每格都是真实方块像素图案！悬停看方块名，点击方块打卡并查看配方。', '2D Textured Layer Blueprint: Real pixel blocks! Hover for name, click to check off & inspect recipe.');
      }
    }

    function renderMaterialsAndRecipe() {
      const m = state.model;
      const entries = Object.keys(m.counts)
        .filter(function (k) { return k !== 'grass_block' && k !== 'water'; })
        .map(function (k) { return { id: k, qty: m.counts[k], sp: atlas.getSprite(k) }; })
        .sort(function (a, b) { return b.qty - a.qty; });

      if (!entries.some(function (e) { return e.id === state.selectedBlock; }) && entries.length) {
        state.selectedBlock = entries[0].id;
      }

      statDim.textContent = m.sizeX + '×' + m.sizeZ + '×' + m.sizeY;
      statTotal.textContent = m.voxels.length.toLocaleString();
      statTypes.textContent = String(entries.length);

      matListEl.innerHTML = entries.map(function (e) {
        const name = lang === 'zh' ? e.sp.def.zh : e.sp.def.en;
        const active = e.id === state.selectedBlock ? ' active' : '';
        return (
          '<button type="button" class="mat-row-btn' + active + '" data-mat-id="' + e.id + '">' +
            '<span style="display:inline-flex;align-items:center;gap:10px">' +
              '<img class="px-icon" src="' + e.sp.dataUrl + '" alt="' + escapeHtml(name) + '">' +
              '<span><strong>' + escapeHtml(name) + '</strong>' +
              '<div style="font-size:0.76rem;color:var(--text-soft)">' + escapeHtml(formatStacks(e.qty, e.sp.def.stack)) + '</div></span>' +
            '</span>' +
            '<span class="mono" style="font-weight:800;font-size:0.98rem">×' + e.qty + '</span>' +
          '</button>'
        );
      }).join('');

      matListEl.querySelectorAll('[data-mat-id]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.selectedBlock = btn.dataset.matId;
          renderMaterialsAndRecipe();
        });
      });

      recipeSlotEl.innerHTML = atlas.renderRecipeHtml(state.selectedBlock, lang);
    }

    function applyModel(model, fromAI, extraNote) {
      state.model = model;
      state.activeLayer = model.sizeY - 1;
      state.checkedMap = storageGet('bt_arch_chk_' + model.meta.id, {});
      if (styleSelect) styleSelect.value = state.opts.style;
      if (sizeSelect) sizeSelect.value = state.opts.size;

      galleryEl.querySelectorAll('[data-gallery-id]').forEach(function (b) {
        b.classList.toggle('active', !fromAI && b.dataset.galleryId === state.opts.template);
      });

      const title = lang === 'zh' ? model.meta.title_zh : model.meta.title_en;
      const summary = lang === 'zh' ? model.meta.summary_zh : model.meta.summary_en;
      const tag = fromAI ? t('✨ 真 AI 实时原创设计：', '✨ Live AI Custom Build: ') : t('已生成实体建筑：', 'Generated 3D Building: ');
      aiBanner.className = 'notice notice-ok';
      aiBanner.innerHTML = '<strong>' + escapeHtml(tag + '【' + title + '】') + '</strong> — ' + escapeHtml(summary) + (extraNote ? ' <span style="opacity:0.8">(' + escapeHtml(extraNote) + ')</span>' : '');
      renderMaterialsAndRecipe();
      renderStage();
    }

    async function handlePromptSubmit() {
      if (state.isGenerating) return;
      stopAnim();
      const text = (promptInput.value || '').trim();
      if (!text) return;

      state.isGenerating = true;
      btnGenerate.disabled = true;
      const origLabel = btnGenerate.textContent;
      btnGenerate.textContent = t('AI 正在设计 3D 蓝图...', 'AI Designing 3D...');

      try {
        const res = await requestAIBlueprint(text, state.aiCfg);
        if (res.quotaExceeded) {
          aiBanner.className = 'notice notice-warn';
          aiBanner.textContent = t('今日免费真 AI 生成次数已用完（5次/天），已为你切换本地引擎！点右上“AI 引擎 / VIP”可输入通行证解锁无限次生成。', 'Daily free AI limit reached (5/day). Showing instant local build—click AI / VIP to unlock unlimited!');
          state.opts = parsePrompt(text);
          applyModel(generateLocalBuilding(state.opts), false);
        } else {
          const note = res.vip
            ? t('VIP 无限通行证已生效', 'VIP Unlimited Active')
            : (res.remaining !== null && res.remaining !== undefined ? t('今日剩余免费 AI 次数：' + res.remaining, 'Free AI builds left today: ' + res.remaining) : t('自定义 API 直连', 'BYOK API'));
          syncEngineBadge(t('🟢 真 AI 无限创造已激活', '🟢 Live AI Active'), true);
          applyModel(res.model, true, note);
          toast(t('真 AI 已根据你的创意生成专属 3D 实体建筑与配方！', 'Live AI generated your custom 3D building!'));
        }
      } catch (_) {
        // Offline / localhost without deployed backend: gracefully run smart 10-template + modifier local engine!
        state.opts = parsePrompt(text);
        syncEngineBadge(t('🔵 本地 10 建筑引擎（部署上线后自动连真 AI）', '🔵 Local 10-Build Engine (Deploy for Live AI)'), false);
        applyModel(generateLocalBuilding(state.opts), false);
        toast(t('已即时生成 3D 实体建筑与 3×3 合成配方！', 'Generated 3D building & 3x3 recipes!'));
      } finally {
        state.isGenerating = false;
        btnGenerate.disabled = false;
        btnGenerate.textContent = origLabel;
      }
    }

    function exportMcFunction() {
      const m = state.model;
      const lines = [
        '# Generated by BaseTools V3 (https://basetools.pages.dev)',
        '# Building: ' + m.meta.title_en + ' (' + m.sizeX + 'x' + m.sizeY + 'x' + m.sizeZ + ', ' + m.voxels.length + ' blocks)'
      ];
      m.voxels.slice().sort(function (a, b) { return a.y - b.y; }).forEach(function (v) {
        const def = atlas.BLOCKS[v.block];
        lines.push('setblock ~' + v.x + ' ~' + v.y + ' ~' + v.z + ' ' + ((def && def.mcId) || 'minecraft:stone_bricks'));
      });
      const blob = new Blob([lines.join('\n') + '\n'], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.download = 'basetools-' + m.meta.id + '.mcfunction';
      a.href = url; a.click();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      toast(t('已导出真实 .mcfunction（' + m.voxels.length + ' 条方块指令）', 'Exported .mcfunction (' + m.voxels.length + ' commands)'));
    }

    // Wire Settings / VIP Drawer
    if (btnToggleSettings && settingsPanel) {
      if (inpBaseUrl) inpBaseUrl.value = state.aiCfg.baseUrl || '';
      if (inpModel) inpModel.value = state.aiCfg.model || '';
      if (inpApiKey) inpApiKey.value = state.aiCfg.apiKey || '';
      if (inpVipCode) inpVipCode.value = state.aiCfg.vipCode || '';
      btnToggleSettings.addEventListener('click', function () {
        settingsPanel.style.display = settingsPanel.style.display === 'none' ? '' : 'none';
      });
      if (btnSaveAi) {
        btnSaveAi.addEventListener('click', function () {
          state.aiCfg = {
            baseUrl: (inpBaseUrl.value || '').trim(),
            model: (inpModel.value || '').trim(),
            apiKey: (inpApiKey.value || '').trim(),
            vipCode: (inpVipCode.value || '').trim()
          };
          storageSet('bt_ai_cfg_v3', state.aiCfg);
          settingsPanel.style.display = 'none';
          if (state.aiCfg.apiKey) syncEngineBadge(t('🟢 已连自定义真 AI API', '🟢 Custom AI Key Ready'), true);
          toast(t('AI 引擎与 VIP 设置已保存（仅存本地浏览器）', 'AI & VIP settings saved locally'));
        });
      }
    }

    btnGenerate.addEventListener('click', handlePromptSubmit);
    promptInput.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') handlePromptSubmit(); });
    root.querySelectorAll('[data-prompt-chip]').forEach(function (chip) {
      chip.addEventListener('click', function () { promptInput.value = chip.dataset.promptChip; handlePromptSubmit(); });
    });
    styleSelect.addEventListener('change', function () { stopAnim(); state.opts.style = styleSelect.value; applyModel(generateLocalBuilding(state.opts), false); });
    sizeSelect.addEventListener('change', function () { stopAnim(); state.opts.size = sizeSelect.value; applyModel(generateLocalBuilding(state.opts), false); });
    viewBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.view = btn.dataset.archView;
        viewBtns.forEach(function (b) { b.classList.toggle('active', b === btn); });
        renderStage();
      });
    });
    layerSlider.addEventListener('input', function () { stopAnim(); state.activeLayer = Math.max(0, Math.min(state.model.sizeY - 1, parseInt(layerSlider.value, 10) - 1)); renderStage(); });
    btnLayerPrev.addEventListener('click', function () { stopAnim(); if (state.activeLayer > 0) { state.activeLayer--; renderStage(); } });
    btnLayerNext.addEventListener('click', function () { stopAnim(); if (state.activeLayer < state.model.sizeY - 1) { state.activeLayer++; renderStage(); } });
    btnPlay.addEventListener('click', function () {
      if (state.animTimer) { stopAnim(); return; }
      state.activeLayer = 0; renderStage();
      btnPlay.textContent = t('⏸ 暂停盖楼演示', '⏸ Pause');
      state.animTimer = setInterval(function () {
        if (state.activeLayer < state.model.sizeY - 1) { state.activeLayer++; renderStage(); }
        else stopAnim();
      }, 420);
    });
    btnRotLeft.addEventListener('click', function () { state.rot = (state.rot + 3) % 4; state.view = '3d'; viewBtns.forEach(function (b) { b.classList.toggle('active', b.dataset.archView === '3d'); }); renderStage(); });
    btnRotRight.addEventListener('click', function () { state.rot = (state.rot + 1) % 4; state.view = '3d'; viewBtns.forEach(function (b) { b.classList.toggle('active', b.dataset.archView === '3d'); }); renderStage(); });
    btnExportPng.addEventListener('click', function () {
      const a = document.createElement('a'); a.download = 'basetools-' + state.model.meta.id + '.png'; a.href = canvas.toDataURL('image/png'); a.click();
      toast(t('已保存高清建筑图纸 PNG', 'Saved blueprint PNG'));
    });
    btnExportMc.addEventListener('click', exportMcFunction);

    canvas.addEventListener('pointermove', function (ev) {
      if (state.view !== '2d') return;
      const rect = canvas.getBoundingClientRect();
      const sx = parseFloat(canvas.style.width) / rect.width, sy = parseFloat(canvas.style.height) / rect.height;
      const gx = Math.floor(((ev.clientX - rect.left) * sx - state.metrics2d.pad) / state.metrics2d.cell);
      const gz = Math.floor(((ev.clientY - rect.top) * sy - state.metrics2d.pad) / state.metrics2d.cell);
      if (gx < 0 || gz < 0 || gx >= state.metrics2d.cols || gz >= state.metrics2d.rows) return;
      const cur = state.model.map.get(gx + ',' + state.activeLayer + ',' + gz);
      if (cur) {
        const def = atlas.BLOCKS[cur.block];
        hoverTip.textContent = t('第 ' + (state.activeLayer + 1) + ' 层 · (' + (gx + 1) + ',' + (gz + 1) + ')：' + def.zh + '（点击打卡 & 看配方）', 'Layer ' + (state.activeLayer + 1) + ' · (' + (gx + 1) + ',' + (gz + 1) + '): ' + def.en);
      } else {
        hoverTip.textContent = t('第 ' + (state.activeLayer + 1) + ' 层 · (' + (gx + 1) + ',' + (gz + 1) + ')：空气', 'Layer ' + (state.activeLayer + 1) + ' · (' + (gx + 1) + ',' + (gz + 1) + '): Air');
      }
    });

    canvas.addEventListener('click', function (ev) {
      if (state.view !== '2d') return;
      const rect = canvas.getBoundingClientRect();
      const sx = parseFloat(canvas.style.width) / rect.width, sy = parseFloat(canvas.style.height) / rect.height;
      const gx = Math.floor(((ev.clientX - rect.left) * sx - state.metrics2d.pad) / state.metrics2d.cell);
      const gz = Math.floor(((ev.clientY - rect.top) * sy - state.metrics2d.pad) / state.metrics2d.cell);
      const cur = state.model.map.get(gx + ',' + state.activeLayer + ',' + gz);
      if (!cur) return;
      const cKey = state.activeLayer + ':' + gx + ',' + gz;
      if (state.checkedMap[cKey]) delete state.checkedMap[cKey];
      else state.checkedMap[cKey] = 1;
      storageSet('bt_arch_chk_' + state.model.meta.id, state.checkedMap);
      state.selectedBlock = cur.block;
      renderMaterialsAndRecipe();
      renderStage();
    });

    const themeBtn = document.getElementById('theme-toggle');
    if (themeBtn) themeBtn.addEventListener('click', function () { setTimeout(function () { renderGallery(); renderStage(); }, 25); });
    window.addEventListener('resize', renderStage);

    if (state.aiCfg && state.aiCfg.apiKey) syncEngineBadge(t('🟢 已配置自定义真 AI Key', '🟢 Custom AI Key Ready'), true);
    else syncEngineBadge(t('🔵 10 大实体引擎（上线 Cloudflare 自动连真 AI）', '🔵 10-Build Engine (Auto Live AI on Cloudflare)'), false);

    renderGallery();
    applyModel(generateLocalBuilding(state.opts), false);
  }

  window.BaseArchitect = {
    compileVoxelDSL: compileVoxelDSL,
    parsePrompt: parsePrompt,
    generateLocalBuilding: generateLocalBuilding,
    render3DVoxelModel: render3DVoxelModel
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initArchitect);
  else initArchitect();
})();
