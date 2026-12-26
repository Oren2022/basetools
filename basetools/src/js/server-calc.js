/* BaseTools — Survival Co-op Dedicated Server RAM Calculator + Client-Side Minecraft Crash Helper */
(function () {
  'use strict';

  function initServerCalc() {
    const root = document.getElementById('server-app');
    if (!root || !window.BaseTools) return;

    const { t, escapeHtml, copyText } = window.BaseTools;

    const elGame = root.querySelector('#sv-game');
    const elPlayers = root.querySelector('#sv-players');
    const elPlayersVal = root.querySelector('#sv-players-val');
    const elModsWrap = root.querySelector('#sv-mods-wrap');
    const elMods = root.querySelector('#sv-mods');
    const elModsVal = root.querySelector('#sv-mods-val');
    const elAge = root.querySelector('#sv-age');

    const outVerdict = root.querySelector('#sv-verdict');
    const outRam = root.querySelector('#sv-ram');
    const outCpu = root.querySelector('#sv-cpu');
    const outDisk = root.querySelector('#sv-disk');
    const outTips = root.querySelector('#sv-tips');
    const jvmWrap = root.querySelector('#sv-jvm-wrap');
    const jvmCode = root.querySelector('#sv-jvm-code');
    const jvmCopy = root.querySelector('#sv-jvm-copy');

    function roundEvenRam(gb) {
      if (gb <= 2) return 2;
      if (gb <= 4) return 4;
      if (gb <= 6) return 6;
      if (gb <= 8) return 8;
      if (gb <= 12) return 12;
      if (gb <= 16) return 16;
      if (gb <= 24) return 24;
      return 32;
    }

    function calculate() {
      const game = elGame.value;
      const players = parseInt(elPlayers.value, 10) || 4;
      const mods = parseInt(elMods.value, 10) || 0;
      const age = elAge.value; // fresh, mid, mega

      elPlayersVal.textContent = String(players);
      elModsVal.textContent = String(mods);

      const supportsMods = game === 'mc_java' || game === 'terraria' || game === 'valheim';
      elModsWrap.style.display = supportsMods ? '' : 'none';
      jvmWrap.style.display = game === 'mc_java' ? '' : 'none';

      const ageBonus = age === 'mega' ? 2 : age === 'mid' ? 1 : 0;

      if (game === 'raft') {
        outVerdict.className = 'notice notice-ok';
        outVerdict.textContent = t(
          '结论：Raft（木筏求生）不需要租独立服务器！游戏原生支持 Steam 好友直连（房主本地存档 P2P 联机），花钱买云服务器是纯智商税。',
          'Verdict: Raft does NOT need a dedicated server! It runs natively via Steam peer-to-peer hosting from the host player’s PC.'
        );
        outRam.textContent = t('0 GB (免租服)', '0 GB (P2P)');
        outCpu.textContent = t('房主电脑即可', 'Host PC only');
        outDisk.textContent = t('本地存档 < 50 MB', 'Local save < 50 MB');
        outTips.innerHTML = [
          t('让网络最稳、电脑内存 ≥16GB 的朋友当房主建档，其他人通过 Steam 好友列表一键加入。', 'Have the friend with the most stable connection & ≥16 GB RAM host the world.'),
          t('大型 6 引擎巨舰存档略吃房主显卡与内存，若有人连不上优先检查联机加速/NAT 类型。', 'Huge 6-engine mega-rafts tax the host PC; if friends time out, check NAT/network routing instead of renting a server.'),
          t('定期把 C:\\Users\\用户名\\AppData\\LocalLow\\Redbeet Interactive\\Raft 存档备份给队友，防电脑重装丢档。', 'Back up your Raft World folder periodically so the group never loses progress.')
        ].map(function (s) { return '<li>' + escapeHtml(s) + '</li>'; }).join('');
        return;
      }

      let rawRam = 4;
      let cpuText = t('2~4 核（高单核主频）', '2–4 vCPU (high single-thread)');
      let diskText = '15–30 GB SSD';
      let tips = [];

      if (game === 'mc_java') {
        rawRam = 2.5 + players * 0.28 + (mods > 0 ? 1.5 + mods * 0.032 : 0) + ageBonus;
        const recRam = roundEvenRam(rawRam);
        cpuText = mods > 80 || players > 10
          ? t('4 核+（优先单核主频 ≥3.8GHz）', '4+ vCPU (single-thread ≥3.8 GHz)')
          : t('2~4 核（优先高单核性能）', '2–4 vCPU (fast single-thread)');
        diskText = age === 'mega' ? '30–60 GB NVMe SSD' : '15–25 GB SSD';
        outVerdict.className = 'notice notice-ok';
        outVerdict.textContent = t(
          'Minecraft Java 服务端推荐 ' + recRam + ' GB 内存（' + players + ' 人，' + mods + ' 个模组）。切记：MC 堆内存过多（如 >16G）反而会让垃圾回收掉帧，单核 CPU 主频比核心数更重要！',
          'Recommended for Minecraft Java: ' + recRam + ' GB RAM (' + players + ' players, ' + mods + ' mods). Single-thread CPU speed matters more than core count, and over-allocating >16 GB can hurt GC pauses.'
        );
        outRam.textContent = recRam + ' GB RAM';
        const xmx = Math.max(2, recRam - (recRam >= 8 ? 1 : 0));
        jvmCode.value = 'java -Xms' + xmx + 'G -Xmx' + xmx + 'G -XX:+UseG1GC -XX:+ParallelRefProcEnabled -XX:MaxGCPauseMillis=200 -XX:+UnlockExperimentalVMOptions -XX:+DisableExplicitGC -XX:G1NewSizePercent=30 -XX:G1MaxNewSizePercent=40 -XX:G1HeapRegionSize=8M -XX:G1ReservePercent=20 -jar server.jar nogui';
        tips = [
          t('纯原版/插件服强烈推荐用 Paper / Purpur 服务端，性能比官方原版端高 2~3 倍。', 'Use Paper or Purpur instead of vanilla server.jar for 2–3× better TPS performance.'),
          t('把视距 (view-distance) 设为 8~10、模拟距离设为 6~8，跑图卡顿立刻减半。', 'Keep view-distance at 8–10 and simulation-distance at 6–8 to halve chunk lag.'),
          t('1.18~1.20.4 使用 Java 17，1.20.5 及以上务必使用 Java 21。', 'Use Java 17 for MC 1.18–1.20.4 and Java 21 for MC 1.20.5+.')
        ];
      } else if (game === 'mc_bedrock') {
        rawRam = 1.5 + players * 0.15 + ageBonus * 0.6;
        const recRam = roundEvenRam(rawRam);
        outVerdict.className = 'notice notice-ok';
        outVerdict.textContent = t(
          'Minecraft 基岩版服务端采用 C++ 编写，比 Java 版省内存得多，' + players + ' 人联机 ' + recRam + ' GB 内存已非常宽裕。',
          'Minecraft Bedrock Dedicated Server is C++ and very lightweight: ' + recRam + ' GB RAM easily supports ' + players + ' players.'
        );
        outRam.textContent = recRam + ' GB RAM';
        cpuText = t('2 核即可', '2 vCPU');
        diskText = '10–20 GB SSD';
        tips = [
          t('基岩版支持手机、电脑、主机跨平台同服，记得在防火墙放行 UDP 19132 端口。', 'Open UDP port 19132 for Bedrock cross-play between mobile, PC, and consoles.'),
          t('如果只想省心不折腾服务器，官方 Realms（领域服）适合 2~10 人纯原版小圈子。', 'For zero-maintenance small vanilla groups (2–10 players), official Realms is a simple option.')
        ];
      } else if (game === 'palworld') {
        rawRam = 10 + players * 0.9 + ageBonus * 2.5;
        const recRam = Math.max(16, roundEvenRam(rawRam));
        outVerdict.className = 'notice notice-warn';
        outVerdict.textContent = t(
          '幻兽帕鲁(Palworld)是生存游戏里的“内存怪兽”！' + players + ' 人长期联机强烈建议 ' + recRam + ' GB 内存起，8 GB 后期大概率 OOM 闪退丢档。',
          'Palworld is extremely RAM-heavy! For ' + players + ' players on a persistent world, plan for ' + recRam + ' GB RAM—8 GB frequently crashes late game.'
        );
        outRam.textContent = recRam + ' GB RAM';
        cpuText = t('4 核+ 现代处理器', '4+ modern vCPU');
        diskText = '25–40 GB NVMe SSD';
        tips = [
          t('务必配置“每 12~24 小时定时自动备份 + 重启服务端”，能完美缓解内存缓慢泄漏。', 'Schedule automatic daily backups & restarts to prevent gradual RAM creep.'),
          t('适当限制地图掉落物上限 (DropItemMaxNum)，能大幅减轻后期基地掉帧。', 'Cap DropItemMaxNum in PalWorldSettings.ini to keep late-game bases responsive.'),
          t('默认联机端口为 UDP 8211，确保云安全组放行 UDP 而非仅放行 TCP。', 'Open UDP port 8211 (not just TCP) on your server firewall.')
        ];
      } else if (game === 'enshrouded') {
        rawRam = 4.6 + players * 0.14 + ageBonus * 0.5;
        const recRam = Math.max(6, Math.min(12, roundEvenRam(rawRam)));
        outVerdict.className = 'notice notice-ok';
        outVerdict.textContent = t(
          '雾锁王国(Enshrouded) 服务端优化极佳：空载约 4.4 GB，每加 1 人仅增约 100 MB。' + players + ' 人联机推荐 ' + recRam + ' GB 内存即可丝滑运行。',
          'Enshrouded is super memory-efficient (~4.4 GB idle + ~100 MB/player). ' + recRam + ' GB RAM runs ' + players + ' players smoothly.'
        );
        outRam.textContent = recRam + ' GB RAM';
        cpuText = t('4 核（高单核主频更稳）', '4 vCPU (good single-thread)');
        diskText = '20–30 GB SSD';
        tips = [
          t('官方标称满编 16 人也基本不超 6~8 GB 内存，不必盲目买 16 GB 浪费钱。', 'Even a full 16-player server stays near 6–8 GB RAM—no need to overpay for 16 GB.'),
          t('多人同时在地图不同区域飞翔探索时吃 CPU，优先选主频高的机型。', 'Simultaneous gliding across distant regions spikes CPU—prioritize faster CPU cores over excess RAM.')
        ];
      } else if (game === 'valheim') {
        rawRam = 2.4 + players * 0.25 + (mods > 0 ? 1 + mods * 0.025 : 0) + ageBonus * 1.1;
        const recRam = Math.max(4, roundEvenRam(rawRam));
        outVerdict.className = 'notice notice-ok';
        outVerdict.textContent = t(
          '英灵神殿(Valheim) 非常轻量，' + players + ' 人联机推荐 ' + recRam + ' GB 内存。前期仅占 2 GB 左右，随着全图探索和大型石堡建造会升到 4~8 GB。',
          'Valheim is lightweight: ' + recRam + ' GB RAM is ideal for ' + players + ' players (starts near 2 GB and grows with map exploration).'
        );
        outRam.textContent = recRam + ' GB RAM';
        cpuText = t('2~4 核', '2–4 vCPU');
        diskText = '10–20 GB SSD';
        tips = [
          t('Valheim 的物理与联机同步由“第一个进入该区域的玩家客户端”承担，多人同基地卡顿往往是网络上传带宽不够，而非服务器 CPU 满载。', 'Valheim delegates zone simulation to the first player in that zone—base lag is often upload bandwidth rather than server CPU.'),
          t('默认使用 UDP 2456-2458 端口，开启跨平台联机（-crossplay）可免去部分端口转发麻烦。', 'Open UDP 2456–2458, or enable -crossplay for easier PlayFab relay connectivity.')
        ];
      } else if (game === 'terraria') {
        rawRam = 1.2 + players * 0.12 + (mods > 0 ? 1.5 + mods * 0.06 : 0) + ageBonus * 0.5;
        const recRam = Math.max(2, roundEvenRam(rawRam));
        outVerdict.className = 'notice notice-ok';
        outVerdict.textContent = t(
          '泰拉瑞亚(Terraria) 2D 服务端极度省资源：' + players + ' 人' + (mods > 0 ? '（含 tModLoader 模组）' : '原版') + '只需 ' + recRam + ' GB 内存即可畅玩。',
          'Terraria dedicated servers are ultra-light: ' + recRam + ' GB RAM easily runs ' + players + ' players' + (mods > 0 ? ' with tModLoader mods.' : ' on vanilla.')
        );
        outRam.textContent = recRam + ' GB RAM';
        cpuText = t('2 核即可', '2 vCPU');
        diskText = '5–10 GB SSD';
        tips = [
          t('如果只是 2~4 个好友固定时间玩，Steam 原生“通过 Steam 主持和开始游戏”完全免费，无需租服。', 'For 2–4 friends playing together on schedule, Steam Host & Play is free and needs no server.'),
          t('装灾厄(Calamity)+瑟银等大型模组时，务必使用 64 位 tModLoader，避免 32 位内存上限闪退。', 'For Calamity/large modpacks, run 64-bit tModLoader to avoid 4 GB memory cap crashes.')
        ];
      }

      outCpu.textContent = cpuText;
      outDisk.textContent = diskText;
      outTips.innerHTML = tips.map(function (s) { return '<li>' + escapeHtml(s) + '</li>'; }).join('');
    }

    if (jvmCopy) {
      jvmCopy.addEventListener('click', function () {
        copyText(jvmCode.value, t('Aikar JVM 启动参数已复制', 'JVM flags copied'));
      });
    }

    elGame.addEventListener('change', calculate);
    elPlayers.addEventListener('input', calculate);
    elMods.addEventListener('input', calculate);
    elAge.addEventListener('change', calculate);
    calculate();

    // ================================================================
    // Local Client-Side Minecraft Crash / Exit Code Quick Helper
    // ================================================================
    const crashInput = root.querySelector('#mc-crash-input');
    const crashResult = root.querySelector('#mc-crash-result');
    const crashQuickBtns = root.querySelectorAll('[data-crash-sample]');

    const RULES = [
      {
        test: /UnsupportedClassVersionError|class file version (61|65)|requires java (17|21)/i,
        title: t('Java 版本不匹配（最常见原因）', 'Java Version Mismatch'),
        severity: 'err',
        fix: t(
          'MC 1.16.5 及以下需 Java 8；MC 1.18~1.20.4 需 Java 17；MC 1.20.5+ 必须使用 Java 21。请在启动器（PCL2 / HMCL / 官方启动器）设置中切换对应的 Java 路径。',
          'MC ≤1.16.5 needs Java 8; MC 1.18–1.20.4 needs Java 17; MC 1.20.5+ requires Java 21. Switch the Java runtime path inside your launcher settings.'
        )
      },
      {
        test: /OutOfMemoryError|Java heap space|GC overhead limit exceeded/i,
        title: t('分配内存不足 (OutOfMemoryError)', 'Out of Memory (Heap Space)'),
        severity: 'err',
        fix: t(
          '当前分配给 MC 的最大内存（-Xmx）不够支撑模组或视距。原版建议 2~4 GB，100+ 模组整合包建议分配 6~8 GB（切记不要超过电脑总物理内存的一半）。',
          'Allocated JVM heap (-Xmx) is too low. Give vanilla 2–4 GB and large modpacks 6–8 GB (never exceed half of your PC’s total RAM).'
        )
      },
      {
        test: /Missing or unsupported mandatory dependencies|ModResolutionException|requires .* but .* is not installed|Incompatible mod set/i,
        title: t('缺少前置模组或 Mod 版本冲突', 'Missing Dependency Mod / Incompatible Mod Set'),
        severity: 'err',
        fix: t(
          '仔细看报错行里的模组名（如 GeckoLib、Fabric API、Architectury、Cloth Config），把缺失的前置 Mod 放进 mods 文件夹，并核对所有 Mod 是否匹配同一游戏版本与加载器（Forge/NeoForge/Fabric 不能混装）。',
          'Check the exact dependency name in the error line (e.g., Fabric API, GeckoLib, Architectury). Install the missing library and verify all mods match the same MC version and loader (Forge vs Fabric).'
        )
      },
      {
        test: /GLFW error 65542|WGL: The driver does not appear to support OpenGL|Pixel format not accelerated/i,
        title: t('显卡驱动过旧或未切独显 (OpenGL/GLFW 65542)', 'GPU Driver / OpenGL Error (GLFW 65542)'),
        severity: 'err',
        fix: t(
          '去 NVIDIA / AMD / Intel 官网更新最新显卡驱动（不要只靠 Windows 自动更新），并在显卡控制面板里将 javaw.exe 设为“高性能独立显卡”。',
          'Update your NVIDIA/AMD/Intel GPU driver from the official site and force javaw.exe to use your dedicated GPU in graphics settings.'
        )
      },
      {
        test: /MixinTransformerError|MixinApplyError|spongepowered\.asm\.mixin/i,
        title: t('模组底层 Mixin 注入冲突', 'Mod Mixin Conflict'),
        severity: 'warn',
        fix: t(
          '两个模组同时修改了游戏同一段代码（常见于 OptiFine 与钠/Sodium、或光影/优化模组混装）。优先移除 OptiFine 改用 Sodium/Embeddium + Iris/Oculus，或按报错堆栈里的 Mod ID 二分法排查。',
          'Two mods patched the same Minecraft class (very common when mixing OptiFine with modern optimization mods). Replace OptiFine with Sodium/Embeddium + Iris/Oculus, or disable the mod ID shown in the stack trace.'
        )
      },
      {
        test: /Ticking entity|Ticking block entity/i,
        title: t('存档中存在损坏实体/方块导致崩档 (Ticking Entity)', 'Corrupted Ticking Entity / Block Entity'),
        severity: 'warn',
        fix: t(
          '先备份存档！然后查看报错坐标，安装 Neruina 或在 Forge/NeoForge 配置中临时开启 removeErroringEntities=true 进入存档清理坏实体后再关闭。',
          'Back up your world first! Note the coordinates in the crash log, then use Neruina or temporarily enable removeErroringEntities=true in Forge config to clear the broken entity.'
        )
      },
      {
        test: /Address already in use|FAILED TO BIND TO PORT/i,
        title: t('开服端口被占用 (25565)', 'Server Port Already in Use'),
        severity: 'warn',
        fix: t(
          '后台还有未彻底关闭的旧服务端进程占着 25565 端口，或在 server.properties 里误填了公网 IP。清空 server-ip= 等号右侧（留空即可）并重启后台旧进程。',
          'Another Java server process is already using port 25565, or server-ip in server.properties has a wrong IP. Leave server-ip= blank and kill any leftover Java process.'
        )
      },
      {
        test: /exit code\s*[:=]?\s*-1|退出代码\s*[:：]?\s*-1/i,
        title: t('退出代码 -1（游戏运行中崩溃）', 'Exit Code -1 (In-Game Crash)'),
        severity: 'warn',
        fix: t(
          '代码 -1 代表游戏已经启动但运行中触发了异常，90% 是模组冲突、光影不兼容或损坏配置。打开 .minecraft/crash-reports/ 最新 txt 文件，把包含 "Caused by:" 的几行粘贴到上面输入框可进一步精确定位。',
          'Exit Code -1 means Minecraft crashed after launching—usually a mod or shader conflict. Open the latest file in .minecraft/crash-reports/ and paste the lines around "Caused by:" here.'
        )
      },
      {
        test: /exit code\s*[:=]?\s*1\b|退出代码\s*[:：]?\s*1\b/i,
        title: t('退出代码 1（启动阶段失败）', 'Exit Code 1 (Startup Failure)'),
        severity: 'warn',
        fix: t(
          '按概率从高到低排查 3 件事：① 核对 Java 版本（1.20.5+ 必须 Java 21）；② 排查 mods 文件夹是否混装了 Forge/Fabric 或不同游戏版本的 Mod；③ 更新显卡驱动并检查游戏路径是否包含中文/特殊符号。',
          'Check these 3 causes in order: (1) Java version (Java 21 for 1.20.5+); (2) Mismatched Forge/Fabric or wrong-version mods in /mods; (3) Outdated GPU drivers or special characters in the install path.'
        )
      }
    ];

    function diagnose(text) {
      const clean = (text || '').trim();
      if (!clean) {
        crashResult.innerHTML = '<div class="notice">' + escapeHtml(t('粘贴任意 MC 报错文本，或点击上方常见错误按钮立即查看中文解决方案（纯浏览器本地运行，不上传你的文件）。', 'Paste any Minecraft crash snippet or click a common error chip above (runs 100% locally in your browser).')) + '</div>';
        return;
      }
      const hits = RULES.filter(function (r) { return r.test.test(clean); });
      if (hits.length === 0) {
        crashResult.innerHTML =
          '<div class="notice notice-warn"><strong>' + escapeHtml(t('未匹配到常见关键词', 'No exact signature matched')) + '</strong><br>' +
          escapeHtml(t('建议在 crash-reports 文件夹打开最新日志，复制包含 "Caused by:" 或 "Description:" 附近的 10 行文本贴进来；如果是模组整合包，最稳的方法是把 mods 文件夹里的 Mod 分成两半做“二分法排查”。', 'Open the latest file in crash-reports and paste ~10 lines around "Caused by:" or "Description:". For modpacks, binary-search disabling half your mods at a time isolates conflicts fast.')) +
          '</div>';
        return;
      }
      crashResult.innerHTML = hits.map(function (h) {
        return '<div class="notice notice-' + h.severity + '"><strong>' + escapeHtml(h.title) + '</strong><br>' + escapeHtml(h.fix) + '</div>';
      }).join('');
    }

    if (crashInput) {
      crashInput.addEventListener('input', function () { diagnose(crashInput.value); });
      crashQuickBtns.forEach(function (btn) {
        btn.addEventListener('click', function () {
          crashInput.value = btn.dataset.crashSample;
          diagnose(crashInput.value);
        });
      });
      diagnose('');
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initServerCalc);
  } else {
    initServerCalc();
  }
})();
