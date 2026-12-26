#!/usr/bin/env python3
"""
BaseTools V2 Zero-Dependency Static Site Generator (SSG)
Builds 22 bilingual (ZH + EN) SEO/AEO pages featuring:
- Conversational 3D Voxel Architect Studio (Homepage + Game Hubs)
- Image-to-Minecraft Block Pixel Art + .mcfunction Exporter
- Textured Raft Shipyard (Mirror X, Undo, Outer Shark Armor, Biofuel & 8 Story Islands)
- Optimal Minecraft Anvil Enchantment Order Calculator (No "Too Expensive!")
- Co-op Server RAM Calculator & Local MC Crash Helper
"""

from __future__ import annotations

import html
import json
import shutil
from datetime import date
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent
DATA_PATH = ROOT / "data" / "site_data.json"
SRC_DIR = ROOT / "src"
DIST_DIR = ROOT / "dist"


def esc(value: Any) -> str:
    return html.escape(str(value), quote=True)


def rel_prefix_for(rel_url_path: str) -> str:
    clean = rel_url_path.strip("/")
    if not clean:
        return "./"
    return "../" * len(clean.split("/"))


def write_text(path: Path, content: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding="utf-8")


# =============================================================================
# Widget Templates
# =============================================================================
def render_architect_widget(lang: str, default_template: str = "castle", default_style: str = "medieval", vip_buy_url: str = "") -> str:
    zh = lang == "zh"
    t = lambda a, b: a if zh else b
    default_prompt = (
        "造一座我的世界的中世纪石砖城堡，带4个角塔和护城河"
        if zh
        else "Build a medieval Minecraft stone brick castle with 4 towers and a moat"
    )
    chips = [
        ("造一座我的世界的中世纪石砖城堡", "Medieval MC stone brick castle"),
        ("带泳池和落地窗的现代玻璃豪宅", "Modern glass villa with swimming pool"),
        ("粉色樱花日式鸟居庭院", "Pink cherry blossom Torii shrine"),
        ("加勒比深色橡木海盗帆船", "Wooden Caribbean pirate ship"),
        ("下界岩浆黑曜石魔王要塞", "Obsidian Nether lava fortress"),
        ("中式红墙金瓦三层宝塔", "Chinese red & gold pagoda"),
        ("Raft 海上双层防鲨木筏游艇", "Raft armored double-deck yacht"),
    ]
    chips_html = "\n".join(
        f'<button type="button" class="prompt-chip" data-prompt-chip="{esc(c[0] if zh else c[1])}">{esc(c[0] if zh else c[1])}</button>'
        for c in chips
    )
    return f"""
<section id="architect-app" data-default-template="{esc(default_template)}" data-default-style="{esc(default_style)}">
  <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px">
    <span id="arch-engine-badge" class="pill pill-accent">{t("🔵 10 大实体引擎（上线 Cloudflare 自动连真 AI）", "🔵 10-Build Engine (Auto Live AI on Cloudflare)")}</span>
    <button type="button" class="btn btn-sm" id="arch-ai-settings-btn">{t("⚙ AI 引擎 / VIP 通行证", "⚙ AI Engine / VIP Pass")}</button>
  </div>

  <div id="arch-ai-settings" class="panel" style="display:none;margin-bottom:14px">
    <h3 style="margin:0 0 8px">{t("真 AI 无限建筑引擎 & VIP 通行证设置", "Live AI Architect & VIP Pass Settings")}</h3>
    <p style="margin:0 0 12px;font-size:0.84rem;color:var(--text-muted)">
      {t("上线 Cloudflare Pages 后默认自带免费每日 5 次真 AI 生成；如果你有 VIP 通行证码，或想在本地直接填自己的 DeepSeek / 硅基流动 / OpenAI 兼容 Key 测试，可在下方填入（仅保存在你的浏览器本地）：", "Deployed Cloudflare Pages includes 5 free AI builds/day automatically. Enter a VIP Pass code or your own OpenAI-compatible API key below (stored locally in your browser only):")}
    </p>
    <div class="row-2">
      <div class="control-group">
        <label for="ai-vip-code">{t("VIP 无限通行证码（解锁每日无限次真 AI）", "VIP Unlimited Pass Code")}</label>
        <input id="ai-vip-code" type="text" placeholder="{t("例如：BT-PRO-001", "e.g. BT-PRO-001")}">
      </div>
      <div class="control-group">
        <label for="ai-api-key">{t("可选：自带 API Key（本地测试用）", "Optional: Bring Your Own API Key")}</label>
        <input id="ai-api-key" type="password" placeholder="sk-...">
      </div>
    </div>
    <div class="row-2">
      <div class="control-group" style="margin-bottom:10px">
        <label for="ai-base-url">{t("API 接口地址 (OpenAI 兼容)", "API Base URL (OpenAI-compatible)")}</label>
        <input id="ai-base-url" type="text" value="https://api.deepseek.com/v1">
      </div>
      <div class="control-group" style="margin-bottom:10px">
        <label for="ai-model">{t("模型名称", "Model Name")}</label>
        <input id="ai-model" type="text" value="deepseek-chat">
      </div>
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center">
      <button type="button" class="btn btn-sm btn-primary" id="ai-save-cfg">{t("保存设置", "Save Settings")}</button>
      {f'<a class="btn btn-sm btn-success" href="{esc(vip_buy_url)}" target="_blank" rel="noopener noreferrer">{t("获取 VIP 通行证（微信/支付宝）→", "Get VIP Pass →")}</a>' if vip_buy_url else f'<span style="font-size:0.8rem;color:var(--text-soft)">{t("（提示：站长在 site_data.json 填入爱发电/面包多商品链接后，此处自动显示支付按钮）", "(Owner tip: set vip_buy_url in site_data.json to show a checkout button here)")}</span>'}
    </div>
  </div>

  <div class="prompt-bar">
    <input id="arch-prompt" type="text" value="{esc(default_prompt)}" placeholder="{t("直接说你想造什么：例如“现代泳池玻璃豪宅”“樱花日式庭院”“海盗船”“MC 城堡”...", "Describe anything: 'modern pool villa', 'cherry shrine', 'pirate ship', 'MC castle'...")}" aria-label="{t("输入你想建造的建筑描述", "Describe the building you want")}">
    <button type="button" class="btn btn-primary" id="arch-generate" style="flex-shrink:0">{t("生成 3D 实体建筑与图纸", "Generate 3D Building")}</button>
  </div>

  <div class="chip-row" aria-label="{t("快捷建筑指令", "Quick build prompts")}">
    {chips_html}
  </div>

  <div id="arch-gallery" class="gallery-strip" aria-label="{t("3D 实体建筑画廊", "3D Building Gallery")}"></div>

  <div id="arch-ai-banner" class="notice notice-ok"></div>

  <div class="architect-grid">
    <div>
      <div class="canvas-stage">
        <div class="canvas-toolbar">
          <div class="seg-group" style="max-width:340px">
            <button type="button" class="seg-btn active" data-arch-view="3d">{t("3D 实体建筑", "3D Entity View")}</button>
            <button type="button" class="seg-btn" data-arch-view="2d">{t("2D 逐层贴图图纸", "2D Textured Layer")}</button>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="btn btn-sm" id="arch-rot-left">{t("↺ 左转", "↺ Rotate L")}</button>
            <button type="button" class="btn btn-sm" id="arch-rot-right">{t("↻ 右转", "↻ Rotate R")}</button>
            <button type="button" class="btn btn-sm btn-success" id="arch-play">{t("▶ 演示逐层盖楼", "▶ Animate Build")}</button>
          </div>
        </div>

        <div class="canvas-wrap">
          <canvas id="arch-canvas" class="grid-canvas" aria-label="{t("3D 实体方块建筑与逐层贴图画布", "3D Voxel Building & Layer Blueprint Canvas")}"></canvas>
        </div>

        <div style="width:100%;display:grid;gap:10px">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
            <label for="arch-layer" style="font-size:0.86rem;font-weight:700;color:var(--text-muted)">{t("逐层建造剖切滑块", "Layer-by-Layer Slicer")}：<strong id="arch-layer-val" style="color:var(--accent)"></strong></label>
            <div style="display:flex;gap:6px">
              <button type="button" class="btn btn-sm" id="arch-layer-prev">{t("上一层 −", "Layer −")}</button>
              <button type="button" class="btn btn-sm" id="arch-layer-next">{t("下一层 +", "Layer +")}</button>
            </div>
          </div>
          <input id="arch-layer" type="range" min="1" max="15" step="1" value="15">
          <div id="arch-hover-tip" style="font-size:0.83rem;color:var(--text-muted);text-align:center"></div>
        </div>

        <div style="width:100%;display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;padding-top:6px;border-top:1px solid var(--border)">
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <select id="arch-style" aria-label="{t("切换材质风格", "Material Style")}" style="width:auto;padding:6px 10px;font-size:0.84rem">
              <option value="medieval">{t("风格：中世纪石砖", "Style: Medieval Stone")}</option>
              <option value="dark">{t("风格：暗黑深板岩", "Style: Dark Deepslate")}</option>
              <option value="oak">{t("风格：温暖原木", "Style: Cozy Oak")}</option>
              <option value="oriental">{t("风格：中式红墙金瓦", "Style: Oriental Red/Gold")}</option>
              <option value="desert">{t("风格：沙漠砂岩", "Style: Desert Sandstone")}</option>
            </select>
            <select id="arch-size" aria-label="{t("切换建筑规模", "Building Scale")}" style="width:auto;padding:6px 10px;font-size:0.84rem">
              <option value="small">{t("规模：精致省料", "Scale: Compact")}</option>
              <option value="medium" selected>{t("规模：标准版", "Scale: Standard")}</option>
              <option value="large">{t("规模：宏伟大型", "Scale: Grand")}</option>
            </select>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="btn btn-sm" id="arch-export-png">{t("保存图纸 PNG", "Save PNG")}</button>
            <button type="button" class="btn btn-sm btn-primary" id="arch-export-mc">{t("导出 MC 指令 (.mcfunction)", "Export .mcfunction")}</button>
          </div>
        </div>
      </div>
    </div>

    <div class="panel">
      <div class="row-3" style="margin-bottom:14px">
        <div class="stat-card">
          <div class="stat-label">{t("占地×层高", "Size (W×D×H)")}</div>
          <div class="stat-value" style="font-size:0.95rem;white-space:nowrap" id="arch-stat-dim">-</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">{t("总方块数", "Total Blocks")}</div>
          <div class="stat-value" style="font-size:1.05rem" id="arch-stat-total">0</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">{t("方块种类", "Block Types")}</div>
          <div class="stat-value" style="font-size:1.05rem" id="arch-stat-types">0</div>
        </div>
      </div>

      <h2 style="margin-bottom:6px">{t("游戏同款 3×3 合成台配方（点下方任意材料切换）", "Authentic 3×3 Crafting Recipe (Click any block below)")}</h2>
      <div id="arch-recipe-viewer"></div>

      <h3 style="margin:14px 0 8px">{t("所需方块清单（带真实像素图案）", "Block Shopping List (Real Pixel Icons)")}</h3>
      <div id="arch-materials" style="max-height:360px;overflow-y:auto;display:grid;gap:3px"></div>
    </div>
  </div>
</section>
"""


def render_pixelart_widget(lang: str) -> str:
    zh = lang == "zh"
    t = lambda a, b: a if zh else b
    return f"""
<section id="pixelart-app" class="tool-shell">
  <div class="panel">
    <h2>{t("上传图片或选内置示例", "Upload Image or Try a Demo")}</h2>

    <div class="control-group">
      <label for="pa-file">{t("选择任意图片（动漫/头像/照片，不上传服务器）", "Pick Any Image (Runs 100% locally)")}</label>
      <input id="pa-file" type="file" accept="image/*" style="padding:8px">
    </div>

    <div class="control-group">
      <label>{t("一键试玩内置像素图", "Instant Built-in Demos")}</label>
      <div style="display:grid;gap:7px">
        <button type="button" class="btn btn-sm" data-pa-demo="creeper">{t("示例 1：经典苦力怕像素墙", "Demo 1: Creeper Wall Mural")}</button>
        <button type="button" class="btn btn-sm" data-pa-demo="sword">{t("示例 2：钻石剑像素画", "Demo 2: Diamond Sword")}</button>
        <button type="button" class="btn btn-sm" data-pa-demo="shinobi">{t("示例 3：木叶风格忍者徽章", "Demo 3: Leaf Ninja Crest")}</button>
      </div>
    </div>

    <div class="control-group">
      <label for="pa-width"><span>{t("目标像素墙宽度 (格)", "Target Width (blocks)")}</span><strong id="pa-width-val">24</strong></label>
      <input id="pa-width" type="range" min="16" max="56" step="2" value="24">
    </div>

    <div class="control-group">
      <label style="justify-content:flex-start;gap:8px;cursor:pointer">
        <input id="pa-survival-only" type="checkbox">
        <span>{t("仅使用生存易获取方块（避开金块/钻石块）", "Survival-friendly blocks only (no Gold/Diamond)")}</span>
      </label>
    </div>

    <div class="row-2" style="margin-top:14px">
      <button type="button" class="btn" id="pa-export-png">{t("保存图纸 PNG", "Save PNG")}</button>
      <button type="button" class="btn btn-primary" id="pa-export-mc">{t("导出 .mcfunction", "Export .mcfunction")}</button>
    </div>

    <h3 style="margin:18px 0 8px">{t("真实方块备料表", "Block Shopping List")}</h3>
    <div id="pa-materials" style="max-height:320px;overflow-y:auto"></div>
  </div>

  <div>
    <div class="stat-grid">
      <div class="stat-card">
        <div class="stat-label">{t("像素墙尺寸 (宽×高)", "Dimensions (W×H)")}</div>
        <div class="stat-value" id="pa-stat-size">24 × 24</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">{t("总计真实方块数", "Total Blocks")}</div>
        <div class="stat-value" id="pa-stat-total">0</div>
      </div>
    </div>

    <div class="canvas-stage">
      <div class="canvas-wrap">
        <canvas id="pa-canvas" class="grid-canvas" aria-label="{t("真实 MC 方块纹理像素画预览", "Real Minecraft block pixel art canvas")}"></canvas>
      </div>
      <div id="pa-hover" style="font-size:0.84rem;color:var(--text-muted);text-align:center">
        {t("把鼠标移到画面任意一格，立刻显示对应的真实 Minecraft 方块名与 ID！", "Hover any pixel to inspect the exact Minecraft block name & ID!")}
      </div>
    </div>
  </div>
</section>
"""


def render_raft_widget(lang: str) -> str:
    zh = lang == "zh"
    t = lambda a, b: a if zh else b
    return f"""
<section id="raft-app" class="tool-shell">
  <div class="panel">
    <h2>{t("造船画笔与智能省料", "Shipyard Brushes & Tools")}</h2>

    <div class="control-group">
      <label>{t("左键拖动绘制（右键擦除）", "Drag to Paint (Right-Click Erase)")}</label>
      <div class="seg-group">
        <button type="button" class="seg-btn active" data-brush="1">{t("木板地基", "Plank Deck")}</button>
        <button type="button" class="seg-btn" data-brush="2">{t("防鲨加固", "Armor")}</button>
        <button type="button" class="seg-btn" data-brush="3">{t("收集网", "Net")}</button>
        <button type="button" class="seg-btn" data-brush="4">{t("引擎", "Engine")}</button>
        <button type="button" class="seg-btn" data-brush="5">{t("固定锚", "Anchor")}</button>
        <button type="button" class="seg-btn" data-brush="0">{t("橡皮擦", "Erase")}</button>
      </div>
    </div>

    <div class="row-2" style="margin-bottom:12px">
      <button type="button" class="seg-btn active" id="raft-mirror-toggle">{t("左右镜像对称：开", "Mirror X: ON")}</button>
      <button type="button" class="btn btn-sm" id="raft-undo">{t("↶ 撤销一步", "↶ Undo")}</button>
    </div>

    <div class="control-group">
      <label>{t("一键外圈防鲨（只加固临海那圈省铁锭）", "Smart Outer-Only Shark Armor")}</label>
      <div style="display:grid;gap:8px">
        <button type="button" class="btn btn-success" id="raft-auto-armor">{t("一键自动加固外圈防鲨地基", "Auto-Armor Outer Perimeter")}</button>
        <button type="button" class="btn" id="raft-strip-inner">{t("外圈加固 + 撤除内圈浪费铁锭", "Armor Outer & Strip Inner")}</button>
      </div>
    </div>

    <div class="control-group">
      <label>{t("直接套用成熟船型模板", "Load Ship Templates")}</label>
      <div style="display:grid;gap:7px">
        <button type="button" class="btn btn-sm" data-preset="starter">{t("前期开荒型（1引擎 + 11格收集网）", "Starter Ship (1 Engine + 11 Nets)")}</button>
        <button type="button" class="btn btn-sm" data-preset="mid">{t("中期双引擎巡洋船（~150地基）", "Midgame Cruiser (2 Engines)")}</button>
        <button type="button" class="btn btn-sm" data-preset="mega">{t("后期 6 引擎巨舰框架（27格满宽网）", "6-Engine Mega Hull (27-Wide Nets)")}</button>
      </div>
    </div>

    <div class="row-2" style="margin-top:12px">
      <button type="button" class="btn btn-primary" id="raft-export">{t("保存设计图 PNG", "Export PNG")}</button>
      <button type="button" class="btn btn-danger" id="raft-clear">{t("清空画板", "Clear")}</button>
    </div>
  </div>

  <div>
    <div class="stat-grid">
      <div class="stat-card">
        <div class="stat-label">{t("计入引擎地基", "Engine-Load Tiles")}</div>
        <div class="stat-value" id="rf-foundations">0</div>
        <div class="stat-sub">{t("收集网不计入", "Nets excluded")}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">{t("引擎 (已有/所需)", "Engines (Has/Req)")}</div>
        <div class="stat-value" id="rf-engines">0 / 0</div>
        <div class="stat-sub">{t("100格/台 · 6台上限", "100/eng · 6 cap")}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">{t("物品收集网", "Collection Nets")}</div>
        <div class="stat-value" id="rf-nets">0</div>
        <div class="stat-sub">{t("26~28格宽全拦截", "26–28 full sweep")}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">{t("外圈金属加固", "Armored Perimeter")}</div>
        <div class="stat-value" id="rf-armored">0</div>
        <div class="stat-sub">{t("1金属锭 + 2钉子", "1 Ingot + 2 Nails")}</div>
      </div>
    </div>

    <div id="rf-engine-banner" class="notice"></div>
    <div id="rf-shark-banner" class="notice"></div>
    <div id="rf-biofuel-out" class="notice"></div>

    <div class="canvas-stage" style="margin-bottom:18px">
      <div class="canvas-wrap">
        <canvas id="raft-canvas" class="grid-canvas" aria-label="{t("真实像素贴图 Raft 造船画板", "Textured Raft shipyard canvas")}"></canvas>
      </div>
    </div>

    <div class="row-2">
      <div class="panel">
        <h3>{t("造船总材料表（带游戏图标）", "Total Ship Materials")}</h3>
        <div style="overflow-x:auto">
          <table class="data-table">
            <thead>
              <tr>
                <th>{t("材料", "Material")}</th>
                <th>{t("总数", "Qty")}</th>
                <th>{t("组数", "Stacks")}</th>
              </tr>
            </thead>
            <tbody id="rf-materials-body"></tbody>
          </table>
        </div>
      </div>

      <div class="panel">
        <h3>{t("Raft 8 大剧情岛推进与蓝图解锁打卡", "Raft 8 Story Islands & Blueprint Checklist")}</h3>
        <div id="rf-story-list" style="display:grid;gap:7px;max-height:360px;overflow-y:auto"></div>
      </div>
    </div>
  </div>
</section>
"""


def render_anvil_widget(lang: str) -> str:
    zh = lang == "zh"
    t = lambda a, b: a if zh else b
    return f"""
<section id="anvil-app" class="tool-shell">
  <div class="panel">
    <h2>{t("选择装备与想要的满级附魔", "Select Gear & Max Enchantments")}</h2>

    <div class="control-group">
      <label for="anv-gear">{t("要打造的装备", "Target Gear")}</label>
      <select id="anv-gear">
        <option value="boots">{t("靴子 Boots（7条附魔，最容易触发过于昂贵！）", "Boots (7 Enchants — Highest Cap Risk!)")}</option>
        <option value="sword">{t("下界合金剑 / 钻石剑 Sword", "Netherite / Diamond Sword")}</option>
        <option value="helmet">{t("头盔 Helmet", "Helmet")}</option>
        <option value="pickaxe">{t("镐 Pickaxe", "Pickaxe")}</option>
        <option value="leggings">{t("护腿 Leggings", "Leggings")}</option>
        <option value="bow">{t("弓 Bow", "Bow")}</option>
        <option value="elytra">{t("鞘翅 Elytra", "Elytra")}</option>
      </select>
    </div>

    <div class="control-group">
      <label>{t("勾选附魔书（自动互斥防冲突）", "Check Enchanted Books (Auto-Conflict Safe)")}</label>
      <div id="anv-enchants" style="display:grid;gap:7px"></div>
    </div>
  </div>

  <div>
    <div class="stat-grid">
      <div class="stat-card">
        <div class="stat-label">{t("总计经验消耗", "Total XP Levels")}</div>
        <div class="stat-value" id="anv-stat-total">0</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">{t("单步最高消耗 (上限39)", "Peak Step (Cap 39)")}</div>
        <div class="stat-value" id="anv-stat-max">0 / 39</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">{t("铁砧合成总步数", "Total Anvil Steps")}</div>
        <div class="stat-value" id="anv-stat-steps">0</div>
      </div>
    </div>

    <div id="anv-banner" class="notice"></div>
    <div id="anv-steps" style="display:grid;gap:10px"></div>
  </div>
</section>
"""


def render_server_widget(lang: str) -> str:
    zh = lang == "zh"
    t = lambda a, b: a if zh else b
    return f"""
<section id="server-app">
  <div class="tool-shell">
    <div class="panel">
      <h2>{t("联机参数输入", "Co-op Session Specs")}</h2>
      <div class="control-group">
        <label for="sv-game">{t("选择生存建造游戏", "Survival Game")}</label>
        <select id="sv-game">
          <option value="mc_java">{t("我的世界 Java 版 (原版/插件/Mod)", "Minecraft Java (Vanilla / Modded)")}</option>
          <option value="mc_bedrock">{t("我的世界 基岩版 (Bedrock)", "Minecraft Bedrock")}</option>
          <option value="raft">{t("木筏求生 (Raft)", "Raft")}</option>
          <option value="palworld">{t("幻兽帕鲁 (Palworld)", "Palworld")}</option>
          <option value="enshrouded">{t("雾锁王国 (Enshrouded)", "Enshrouded")}</option>
          <option value="valheim">{t("英灵神殿 (Valheim)", "Valheim")}</option>
          <option value="terraria">{t("泰拉瑞亚 (Terraria / tModLoader)", "Terraria / tModLoader")}</option>
        </select>
      </div>
      <div class="control-group">
        <label for="sv-players"><span>{t("同时在线人数", "Concurrent Players")}</span><strong id="sv-players-val">6</strong></label>
        <input id="sv-players" type="range" min="1" max="32" step="1" value="6">
      </div>
      <div class="control-group" id="sv-mods-wrap">
        <label for="sv-mods"><span>{t("模组 / 插件数量", "Mod / Plugin Count")}</span><strong id="sv-mods-val">40</strong></label>
        <input id="sv-mods" type="range" min="0" max="300" step="5" value="40">
      </div>
      <div class="control-group">
        <label for="sv-age">{t("世界探索规模", "World Age")}</label>
        <select id="sv-age">
          <option value="fresh">{t("新开荒档（1~2周）", "Fresh World")}</option>
          <option value="mid" selected>{t("中后期多基地（1~2个月）", "Mid-Late Multi-Base")}</option>
          <option value="mega">{t("长期养老巨型工程档", "Long-Term Mega World")}</option>
        </select>
      </div>
    </div>

    <div>
      <div id="sv-verdict" class="notice"></div>
      <div class="stat-grid">
        <div class="stat-card">
          <div class="stat-label">{t("推荐内存 RAM", "Recommended RAM")}</div>
          <div class="stat-value" id="sv-ram">6 GB RAM</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">{t("推荐 CPU", "CPU Spec")}</div>
          <div class="stat-value" style="font-size:0.98rem" id="sv-cpu">2–4 vCPU</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">{t("推荐硬盘", "Storage")}</div>
          <div class="stat-value" style="font-size:0.98rem" id="sv-disk">20 GB SSD</div>
        </div>
      </div>

      <div class="panel" style="margin-bottom:16px">
        <h3>{t("该游戏开服真实避坑建议", "Game-Specific Hosting Tips")}</h3>
        <ul id="sv-tips" style="margin:0;padding-left:20px;color:var(--text-muted);display:grid;gap:8px;font-size:0.92rem"></ul>
      </div>

      <div class="panel" id="sv-jvm-wrap">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px">
          <h3 style="margin:0">{t("一键复制 MC 开服防卡 JVM 参数 (Aikar's)", "Optimized Minecraft JVM Flags")}</h3>
          <button type="button" class="btn btn-sm btn-primary" id="sv-jvm-copy">{t("复制命令", "Copy Flags")}</button>
        </div>
        <textarea id="sv-jvm-code" rows="3" readonly class="mono" style="font-size:0.82rem"></textarea>
      </div>
    </div>
  </div>

  <div class="panel" style="margin-top:24px">
    <h2>{t("Minecraft 报错代码 & 崩溃日志本地秒查", "Local Minecraft Exit Code & Crash Helper")}</h2>
    <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px">
      <button type="button" class="btn btn-sm" data-crash-sample="Process crashed with exit code 1">{t("退出代码 1", "Exit Code 1")}</button>
      <button type="button" class="btn btn-sm" data-crash-sample="Exit Code: -1">{t("退出代码 -1", "Exit Code -1")}</button>
      <button type="button" class="btn btn-sm" data-crash-sample="java.lang.UnsupportedClassVersionError: class file version 65">{t("Java 版本不对", "Java Version Mismatch")}</button>
      <button type="button" class="btn btn-sm" data-crash-sample="java.lang.OutOfMemoryError: Java heap space">{t("内存溢出 OOM", "OutOfMemoryError")}</button>
      <button type="button" class="btn btn-sm" data-crash-sample="Missing or unsupported mandatory dependencies: fabric-api">{t("缺少前置 Mod", "Missing Mod Dependency")}</button>
      <button type="button" class="btn btn-sm" data-crash-sample="GLFW error 65542: WGL: The driver does not appear to support OpenGL">{t("显卡 OpenGL 65542", "GLFW 65542 / GPU")}</button>
      <button type="button" class="btn btn-sm" data-crash-sample="MixinApplyError: spongepowered.asm.mixin">{t("Mixin 模组冲突", "Mixin Conflict")}</button>
    </div>
    <textarea id="mc-crash-input" rows="4" class="mono" placeholder="{t("把 crash-reports 里的报错关键行粘贴到这里...", "Paste crash log lines here...")}"></textarea>
    <div id="mc-crash-result" style="margin-top:12px"></div>
  </div>
</section>
"""


def render_faqs(faqs: list[dict[str, str]], lang: str) -> str:
    zh = lang == "zh"
    heading = "常见问题解答 (FAQ)" if zh else "Frequently Asked Questions"
    items = "\n".join(
        f'<details class="faq-item"><summary>{esc(f["q"])}</summary><p>{esc(f["a"])}</p></details>'
        for f in faqs
    )
    return f'<section aria-label="{esc(heading)}"><div class="section-head"><h2>{esc(heading)}</h2></div><div class="faq-list">{items}</div></section>'


def render_support_strip(lang: str) -> str:
    zh = lang == "zh"
    if zh:
        return """
<aside class="support-strip" aria-label="支持说明">
  <div>
    <strong>零弹窗 · 永久免费 · 纯浏览器本地运行</strong>
    <p>BaseTools 所有 3D 渲染、图片转方块和合成算法都在你电脑/手机本地秒算，无需登录。觉得顺手按 Ctrl+D 收藏分享给联机队友！</p>
  </div>
  <a class="btn btn-sm" href="#top">回到顶部</a>
</aside>
"""
    return """
<aside class="support-strip" aria-label="About BaseTools">
  <div>
    <strong>Zero Popups · 100% Free · Instant Client-Side Studio</strong>
    <p>Every 3D building, crafting recipe, pixel-art mosaic, and anvil solver runs directly in your browser. Press Ctrl+D to bookmark!</p>
  </div>
  <a class="btn btn-sm" href="#top">Back to Top</a>
</aside>
"""


def render_page(
    *,
    data: dict[str, Any],
    lang: str,
    rel_url: str,
    alt_rel_url: str,
    title: str,
    description: str,
    active_nav: str,
    body_html: str,
    json_ld_list: list[dict[str, Any]],
    extra_scripts: list[str] | None = None,
) -> str:
    zh = lang == "zh"
    site = data["site"]
    domain = site["domain"].rstrip("/")
    rel = rel_prefix_for(rel_url)

    canonical_url = f"{domain}/{rel_url.lstrip('/')}" if rel_url else f"{domain}/"
    zh_url = canonical_url if zh else (f"{domain}/{alt_rel_url.lstrip('/')}" if alt_rel_url else f"{domain}/")
    en_url = (f"{domain}/{alt_rel_url.lstrip('/')}" if alt_rel_url else f"{domain}/") if zh else canonical_url
    lang_switch_href = f"{rel}{alt_rel_url}" if alt_rel_url else rel

    nav_prefix = "" if zh else "en/"
    nav_items = [
        ("home", "3D 工坊" if zh else "3D Studio", f"{rel}{nav_prefix}"),
        ("pixel-art", "图片转方块" if zh else "Pixel Art", f"{rel}{nav_prefix}tools/pixel-art/"),
        ("raft-planner", "Raft 造船" if zh else "Raft Ship", f"{rel}{nav_prefix}tools/raft-planner/"),
        ("anvil-calc", "铁砧附魔" if zh else "Anvil Opt", f"{rel}{nav_prefix}tools/anvil-calc/"),
        ("server-calc", "开服/报错" if zh else "Server/Fix", f"{rel}{nav_prefix}tools/server-calc/"),
    ]
    nav_html = "\n".join(
        f'<a class="nav-link{" active" if nid == active_nav else ""}" href="{href}">{esc(label)}</a>'
        for nid, label, href in nav_items
    )

    ld_scripts = "\n".join(
        f'<script type="application/ld+json">{json.dumps(obj, ensure_ascii=False)}</script>'
        for obj in json_ld_list
    )

    scripts_html = f'<script src="{rel}assets/core.js" defer></script>\n'
    for s in extra_scripts or []:
        scripts_html += f'  <script src="{rel}assets/{s}" defer></script>\n'
    cf_token = (site.get("cf_analytics_token") or "").strip()
    if cf_token:
        scripts_html += f'  <script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon=\'{{"token": "{esc(cf_token)}"}}\'></script>\n'

    game_footer_links = "\n".join(
        f'<a href="{rel}{nav_prefix}games/{g["slug"]}/">{esc(g["name_zh"] if zh else g["name_en"])}</a>'
        for g in data["games"]
    )

    return f"""<!DOCTYPE html>
<html lang="{"zh-CN" if zh else "en"}" data-theme="dark">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{esc(title)}</title>
  <meta name="description" content="{esc(description)}">
  <meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large">
  <link rel="canonical" href="{esc(canonical_url)}">
  <link rel="alternate" hreflang="zh-CN" href="{esc(zh_url)}">
  <link rel="alternate" hreflang="en" href="{esc(en_url)}">
  <link rel="alternate" hreflang="x-default" href="{esc(en_url)}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="BaseTools">
  <meta property="og:title" content="{esc(title)}">
  <meta property="og:description" content="{esc(description)}">
  <meta property="og:url" content="{esc(canonical_url)}">
  <meta property="og:locale" content="{"zh_CN" if zh else "en_US"}">
  <meta name="twitter:card" content="summary">
  <meta name="twitter:title" content="{esc(title)}">
  <meta name="twitter:description" content="{esc(description)}">
  <link rel="icon" type="image/svg+xml" href="{rel}assets/favicon.svg">
  <link rel="stylesheet" href="{rel}assets/main.css">
  {ld_scripts}
</head>
<body id="top">
  <header class="site-header">
    <div class="container header-inner">
      <a class="brand" href="{rel}{nav_prefix}">
        <span class="brand-mark" aria-hidden="true">BT</span>
        <span>BaseTools</span>
        <span class="brand-sub">{"基地工具" if zh else "3D Builder"}</span>
      </a>
      <nav class="main-nav" aria-label="{"主导航" if zh else "Main navigation"}">
        {nav_html}
      </nav>
      <div class="header-actions">
        <a class="icon-btn" href="{lang_switch_href}" hreflang="{"en" if zh else "zh-CN"}">{"EN" if zh else "中文"}</a>
        <button type="button" class="icon-btn" id="theme-toggle">{"浅色" if zh else "Light"}</button>
      </div>
    </div>
  </header>

  <main>
    <div class="container">
      {body_html}
    </div>
  </main>

  <footer class="site-footer">
    <div class="container footer-grid">
      <div>
        <strong>BaseTools{" · 基地工具" if zh else ""}</strong> — {esc(site["tagline_zh"] if zh else site["tagline_en"])}
        <div style="margin-top:6px">© {site["year"]} BaseTools · {"说句话生成 3D 实体方块建筑 · 零登录纯静态" if zh else "Prompt-to-3D Voxel Studio · No Login · Fast Static"}</div>
        <div style="margin-top:4px;font-size:0.78rem;opacity:0.78">{"声明：本站为玩家自制工具与原创代码像素图示，非 Mojang / Microsoft / Redbeet Interactive 等官方产品，与各游戏厂商无隶属关系。" if zh else "Disclaimer: Unofficial fan utility with original procedural pixel icons. Not affiliated with or endorsed by Mojang, Microsoft, or Redbeet Interactive."}</div>
      </div>
      <div class="footer-links">
        {game_footer_links}
        <a href="{rel}llms.txt">llms.txt</a>
        <a href="{rel}sitemap.xml">Sitemap</a>
      </div>
    </div>
  </footer>

  {scripts_html}
</body>
</html>
"""


def build_home_page(data: dict[str, Any], lang: str) -> str:
    zh = lang == "zh"
    site = data["site"]
    rel_url = "" if zh else "en/"
    alt_url = "en/" if zh else ""
    rel = rel_prefix_for(rel_url)
    nav_prefix = "" if zh else "en/"

    tool_cards = "\n".join(
        f"""<a class="card" href="{rel}{nav_prefix}tools/{tool["slug"]}/">
  <div class="card-top"><span class="pill pill-accent">{esc(tool["badge_zh"] if zh else tool["badge_en"])}</span></div>
  <h3>{esc(tool["title_zh"] if zh else tool["title_en"])}</h3>
  <p>{esc(tool["short_zh"] if zh else tool["short_en"])}</p>
  <div class="card-meta">{"立即使用 →" if zh else "Open Tool →"}</div>
</a>"""
        for tool in data["tools"]
    )

    game_cards = "\n".join(
        f"""<a class="card" href="{rel}{nav_prefix}games/{g["slug"]}/">
  <div class="card-top">
    <h3>{esc(g["name_zh"] if zh else g["name_en"])}</h3>
    <span class="pill">{g["stack_size"]}/{"组" if zh else "stack"}</span>
  </div>
  <p>{esc(g["short_zh"] if zh else g["short_en"])}</p>
  <div class="card-meta">{"进入游戏专区 →" if zh else "Open Hub →"}</div>
</a>"""
        for g in data["games"]
    )

    body_html = f"""
<section style="margin-bottom:18px">
  <div class="hero-badge">{"说句话 → 出 3D 实体建筑 + 真实贴图图纸 + 3×3 合成台配方 + 进游戏指令" if zh else "Prompt → Rotatable 3D Voxel Building + Textured Blueprints + 3x3 Recipes + .mcfunction"}</div>
  <h1 style="margin:0 0 8px;font-size:clamp(1.6rem,3.4vw,2.3rem);line-height:1.2">{"BaseTools 3D 实体建筑工坊 — 说出你想造的建筑" if zh else "BaseTools 3D Voxel Studio — Tell Me What You Want to Build"}</h1>
  <p style="margin:0 0 16px;color:var(--text-muted);max-width:820px">{
    "不用对着空白方格子发呆！直接输入“造一座我的世界的城堡”“中式宝塔”“Raft 双层木筏”或点下方实体建筑画廊，立刻看到可旋转的 3D 实体方块建筑、逐层贴图图纸、游戏同款 3×3 合成配方，还能直接导出 .mcfunction 进游戏一键盖出。"
    if zh else
    "Skip abstract blank grids! Type 'Minecraft castle', 'Chinese pagoda', or 'Raft yacht' below to get a rotatable 3D textured voxel building, layer-by-layer pixel blueprints, authentic 3x3 crafting recipes, and downloadable .mcfunction scripts."
  }</p>
</section>

{render_architect_widget(lang, "castle", "medieval", (site.get("vip_buy_url") or "").strip())}

<div class="section-head">
  <h2>{"更多硬核生存实用工具" if zh else "More Practical Survival Tools"}</h2>
  <span>{"全是靠人脑算不清、游戏里真用得上的硬工具" if zh else "Real gameplay solvers you cannot do in your head"}</span>
</div>
<div class="card-grid">
  {tool_cards}
</div>

<div class="section-head">
  <h2>{"按生存建造游戏进入专属工坊" if zh else "Browse by Survival Building Game"}</h2>
  <span>{"覆盖 6 大热门生存建造游戏，数据持续更新" if zh else "Pre-loaded setups for 6 top survival building games"}</span>
</div>
<div class="game-grid">
  {game_cards}
</div>

{render_support_strip(lang)}
"""

    domain = site["domain"].rstrip("/")
    page_url = f"{domain}/" if zh else f"{domain}/en/"
    json_ld = [
        {
            "@context": "https://schema.org",
            "@type": "WebSite",
            "name": "BaseTools 基地工具" if zh else "BaseTools",
            "url": page_url,
            "description": site["description_zh"] if zh else site["description_en"],
            "inLanguage": "zh-CN" if zh else "en",
        },
        {
            "@context": "https://schema.org",
            "@type": "SoftwareApplication",
            "name": "BaseTools 3D 实体建筑工坊" if zh else "BaseTools 3D Voxel Building Studio",
            "applicationCategory": "UtilitiesApplication",
            "operatingSystem": "Web Browser",
            "url": page_url,
            "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"},
        },
    ]

    return render_page(
        data=data,
        lang=lang,
        rel_url=rel_url,
        alt_rel_url=alt_url,
        title=("BaseTools 基地工具 — 说句话生成 MC/Raft 3D 实体城堡、贴图图纸与 3×3 合成配方" if zh else "BaseTools — 3D Minecraft Castle, Raft Shipyard, Pixel Art & Crafting Recipes"),
        description=site["description_zh"] if zh else site["description_en"],
        active_nav="home",
        body_html=body_html,
        json_ld_list=json_ld,
        extra_scripts=["textures.js", "architect.js"],
    )


def build_tool_page(data: dict[str, Any], tool: dict[str, Any], lang: str) -> str:
    zh = lang == "zh"
    site = data["site"]
    domain = site["domain"].rstrip("/")
    nav_prefix = "" if zh else "en/"
    rel_url = f"{nav_prefix}tools/{tool['slug']}/"
    alt_url = f"{'en/' if zh else ''}tools/{tool['slug']}/"
    rel = rel_prefix_for(rel_url)

    title = tool["seo_title_zh"] if zh else tool["seo_title_en"]
    desc = tool["seo_desc_zh"] if zh else tool["seo_desc_en"]
    h1 = tool["title_zh"] if zh else tool["title_en"]
    aeo = tool["aeo_answer_zh"] if zh else tool["aeo_answer_en"]
    faqs = tool["faqs_zh"] if zh else tool["faqs_en"]

    script_map = {
        "pixel-art": (["textures.js", "pixel-art.js"], render_pixelart_widget(lang)),
        "raft-planner": (["textures.js", "raft-planner.js"], render_raft_widget(lang)),
        "anvil-calc": (["anvil-calc.js"], render_anvil_widget(lang)),
        "server-calc": (["server-calc.js"], render_server_widget(lang)),
    }
    scripts, widget_html = script_map[tool["id"]]

    body_html = f"""
<nav class="breadcrumb" aria-label="Breadcrumb">
  <a href="{rel}{nav_prefix}">{"3D 建筑工坊" if zh else "3D Studio"}</a>
  <span>/</span>
  <span>{esc(h1)}</span>
</nav>

<h1 style="margin:0 0 12px;font-size:clamp(1.5rem,3vw,2.05rem)">{esc(h1)}</h1>

<div class="aeo-box">
  <div class="aeo-label">{"一句话核心规律（AEO 速查）" if zh else "Direct Formula & Answer"}</div>
  <p>{esc(aeo)}</p>
</div>

{widget_html}

{render_faqs(faqs, lang)}
{render_support_strip(lang)}
"""

    page_url = f"{domain}/{rel_url}"
    home_url = f"{domain}/{nav_prefix}"
    json_ld = [
        {
            "@context": "https://schema.org",
            "@type": "SoftwareApplication",
            "name": h1,
            "applicationCategory": "UtilitiesApplication",
            "operatingSystem": "Web Browser",
            "url": page_url,
            "description": desc,
            "inLanguage": "zh-CN" if zh else "en",
            "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"},
        },
        {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            "mainEntity": [
                {"@type": "Question", "name": f["q"], "acceptedAnswer": {"@type": "Answer", "text": f["a"]}}
                for f in faqs
            ],
        },
        {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": "BaseTools", "item": home_url},
                {"@type": "ListItem", "position": 2, "name": h1, "item": page_url},
            ],
        },
    ]

    return render_page(
        data=data,
        lang=lang,
        rel_url=rel_url,
        alt_rel_url=alt_url,
        title=title,
        description=desc,
        active_nav=tool["id"],
        body_html=body_html,
        json_ld_list=json_ld,
        extra_scripts=scripts,
    )


def build_game_page(data: dict[str, Any], game: dict[str, Any], lang: str) -> str:
    zh = lang == "zh"
    site = data["site"]
    domain = site["domain"].rstrip("/")
    nav_prefix = "" if zh else "en/"
    rel_url = f"{nav_prefix}games/{game['slug']}/"
    alt_url = f"{'en/' if zh else ''}games/{game['slug']}/"
    rel = rel_prefix_for(rel_url)

    gname = game["name_zh"] if zh else game["name_en"]
    title = (
        f"{gname} 3D 实体建筑图纸、合成配方与实用工具箱 | BaseTools"
        if zh
        else f"{gname} 3D Voxel Blueprints, Recipes & Practical Tools | BaseTools"
    )
    desc = game["aeo_summary_zh"] if zh else game["aeo_summary_en"]
    tips = game["tips_zh"] if zh else game["tips_en"]
    tips_html = "\n".join(f"<li>{esc(item)}</li>" for item in tips)

    pw = game["primary_widget"]
    if pw == "raft":
        embedded_widget = render_raft_widget(lang)
        scripts = ["textures.js", "raft-planner.js"]
        active_nav = "raft-planner"
    elif pw == "pixel-art":
        embedded_widget = render_pixelart_widget(lang)
        scripts = ["textures.js", "pixel-art.js"]
        active_nav = "pixel-art"
    else:
        embedded_widget = render_architect_widget(lang, game["preset_template"], game["preset_style"], (site.get("vip_buy_url") or "").strip())
        scripts = ["textures.js", "architect.js"]
        active_nav = "home"

    body_html = f"""
<nav class="breadcrumb" aria-label="Breadcrumb">
  <a href="{rel}{nav_prefix}">{"3D 建筑工坊" if zh else "3D Studio"}</a>
  <span>/</span>
  <span>{esc(gname)}</span>
</nav>

<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px">
  <h1 style="margin:0;font-size:clamp(1.5rem,3vw,2.05rem)">{esc(gname)}{" 实体建造工坊" if zh else " 3D Builder Hub"}</h1>
  <div style="display:flex;gap:8px;flex-wrap:wrap">
    <span class="pill pill-accent">{"堆叠上限：" if zh else "Stack: "}{game["stack_size"]}</span>
    <span class="pill pill-green">{esc(game["hosting_type_zh"] if zh else game["hosting_type_en"])}</span>
  </div>
</div>

<div class="aeo-box">
  <div class="aeo-label">{esc(gname)}{" 建造速查（AEO）" if zh else " Quick Reference"}</div>
  <p>{esc(desc)}</p>
</div>

{embedded_widget}

<div class="row-2" style="margin-top:26px">
  <div class="panel">
    <h3>{esc(gname)}{" 玩家实战要点" if zh else " Practical Tips"}</h3>
    <ul style="margin:0;padding-left:20px;color:var(--text-muted);display:grid;gap:8px;font-size:0.92rem">
      {tips_html}
    </ul>
  </div>
  <div class="panel">
    <h3>{"配套实用工具" if zh else "Companion Tools"}</h3>
    <div style="display:grid;gap:10px">
      <a class="btn" href="{rel}{nav_prefix}">{"打开 3D 实体建筑工坊 →" if zh else "Open 3D Voxel Studio →"}</a>
      <a class="btn" href="{rel}{nav_prefix}tools/pixel-art/">{"图片一键转真实方块像素画 →" if zh else "Image to Real Block Pixel Art →"}</a>
      <a class="btn" href="{rel}{nav_prefix}tools/anvil-calc/">{"MC 铁砧防“过于昂贵”最优附魔 →" if zh else "MC Optimal Anvil Enchant Order →"}</a>
      <a class="btn" href="{rel}{nav_prefix}tools/server-calc/">{"联机服务器配置 & MC 报错秒查 →" if zh else "Co-op Server RAM & Crash Fixer →"}</a>
    </div>
  </div>
</div>

{render_support_strip(lang)}
"""

    page_url = f"{domain}/{rel_url}"
    home_url = f"{domain}/{nav_prefix}"
    json_ld = [
        {
            "@context": "https://schema.org",
            "@type": "WebPage",
            "name": title,
            "url": page_url,
            "description": desc,
            "inLanguage": "zh-CN" if zh else "en",
        },
        {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": "BaseTools", "item": home_url},
                {"@type": "ListItem", "position": 2, "name": gname, "item": page_url},
            ],
        },
    ]

    return render_page(
        data=data,
        lang=lang,
        rel_url=rel_url,
        alt_rel_url=alt_url,
        title=title,
        description=desc,
        active_nav=active_nav,
        body_html=body_html,
        json_ld_list=json_ld,
        extra_scripts=scripts,
    )


def build_404_page(data: dict[str, Any]) -> str:
    body_html = """
<section class="hero" style="text-align:center;border:none;padding:48px 0">
  <div class="hero-badge">404 · Not Found</div>
  <h1>页面迷失在方块世界里了</h1>
  <p class="hero-lead" style="margin:0 auto 24px">直接回到 3D 实体建筑工坊，说句话就能生成城堡和图纸。</p>
  <div class="hero-cta-row" style="justify-content:center">
    <a class="btn btn-primary" href="./">回到 3D 建筑工坊</a>
    <a class="btn" href="./tools/pixel-art/">图片转方块</a>
    <a class="btn" href="./tools/raft-planner/">Raft 造船厂</a>
    <a class="btn" href="./tools/anvil-calc/">铁砧最优附魔</a>
  </div>
</section>
"""
    return render_page(
        data=data,
        lang="zh",
        rel_url="",
        alt_rel_url="en/",
        title="404 页面未找到 | BaseTools",
        description="BaseTools 404 页面",
        active_nav="",
        body_html=body_html,
        json_ld_list=[],
    )


def build_robots_txt(domain: str) -> str:
    return f"""# BaseTools robots.txt — Welcoming Search Engines & AI Answer Engines (SEO + AEO)
User-agent: *
Allow: /

User-agent: Googlebot
Allow: /

User-agent: Baiduspider
Allow: /

User-agent: Bingbot
Allow: /

User-agent: GPTBot
Allow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: Bytespider
Allow: /

User-agent: Google-Extended
Allow: /

Sitemap: {domain}/sitemap.xml
"""


def build_sitemap_xml(domain: str, pairs: list[tuple[str, str]]) -> str:
    today = date.today().isoformat()
    entries = []
    for zh_path, en_path in pairs:
        zh_loc = f"{domain}/{zh_path}" if zh_path else f"{domain}/"
        en_loc = f"{domain}/{en_path}"
        for loc in (zh_loc, en_loc):
            entries.append(
                f"""  <url>
    <loc>{esc(loc)}</loc>
    <lastmod>{today}</lastmod>
    <xhtml:link rel="alternate" hreflang="zh-CN" href="{esc(zh_loc)}"/>
    <xhtml:link rel="alternate" hreflang="en" href="{esc(en_loc)}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="{esc(en_loc)}"/>
  </url>"""
            )
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" '
        'xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
        + "\n".join(entries)
        + "\n</urlset>\n"
    )


def build_llms_txt(data: dict[str, Any]) -> str:
    site = data["site"]
    domain = site["domain"].rstrip("/")
    lines = [
        f"# {site['brand']} ({site['brand_zh']})",
        "",
        f"> {site['tagline_en']} / {site['tagline_zh']}",
        "",
        "## Flagship Studio",
        f"- **3D Voxel Building Architect** (3D 实体建筑工坊): {domain}/en/ | {domain}/",
        "  - Prompt-to-3D rotatable voxel buildings (Castles, Survival Villas, Pagodas, 164-Block Beacon Shrines, Round Watchtowers, Raft Yachts), textured 2D layer blueprints, authentic 3x3 crafting grid recipes, and downloadable .mcfunction scripts.",
        "",
        "## Companion Tools",
    ]
    for tool in data["tools"]:
        lines.append(f"- **{tool['title_en']}** ({tool['title_zh']}): {domain}/en/tools/{tool['slug']}/ | {domain}/tools/{tool['slug']}/")
        lines.append(f"  - Key Fact: {tool['aeo_answer_en']}")
    lines.append("")
    lines.append("## Supported Games")
    for g in data["games"]:
        lines.append(f"- **{g['name_en']}** ({g['name_zh']}): {domain}/en/games/{g['slug']}/ | {domain}/games/{g['slug']}/")
        lines.append(f"  - Summary: {g['aeo_summary_en']}")
    lines.append("")
    return "\n".join(lines)


def build() -> None:
    data = json.loads(DATA_PATH.read_text(encoding="utf-8"))
    domain = data["site"]["domain"].rstrip("/")

    if DIST_DIR.exists():
        shutil.rmtree(DIST_DIR)
    (DIST_DIR / "assets").mkdir(parents=True, exist_ok=True)

    shutil.copy2(SRC_DIR / "styles" / "main.css", DIST_DIR / "assets" / "main.css")
    shutil.copy2(SRC_DIR / "favicon.svg", DIST_DIR / "assets" / "favicon.svg")
    for js_file in (SRC_DIR / "js").glob("*.js"):
        shutil.copy2(js_file, DIST_DIR / "assets" / js_file.name)

    url_pairs: list[tuple[str, str]] = [("", "en/")]
    write_text(DIST_DIR / "index.html", build_home_page(data, "zh"))
    write_text(DIST_DIR / "en" / "index.html", build_home_page(data, "en"))

    for tool in data["tools"]:
        slug = tool["slug"]
        url_pairs.append((f"tools/{slug}/", f"en/tools/{slug}/"))
        write_text(DIST_DIR / "tools" / slug / "index.html", build_tool_page(data, tool, "zh"))
        write_text(DIST_DIR / "en" / "tools" / slug / "index.html", build_tool_page(data, tool, "en"))

    for game in data["games"]:
        slug = game["slug"]
        url_pairs.append((f"games/{slug}/", f"en/games/{slug}/"))
        write_text(DIST_DIR / "games" / slug / "index.html", build_game_page(data, game, "zh"))
        write_text(DIST_DIR / "en" / "games" / slug / "index.html", build_game_page(data, game, "en"))

    write_text(DIST_DIR / "404.html", build_404_page(data))
    write_text(DIST_DIR / "robots.txt", build_robots_txt(domain))
    write_text(DIST_DIR / "sitemap.xml", build_sitemap_xml(domain, url_pairs))
    write_text(DIST_DIR / "llms.txt", build_llms_txt(data))

    print(f"[BaseTools V2] Built {len(url_pairs) * 2} bilingual HTML pages + 404 + sitemap.xml + robots.txt + llms.txt -> {DIST_DIR}")


if __name__ == "__main__":
    build()
