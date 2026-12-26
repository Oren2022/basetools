/* BaseTools Core Utilities — Zero external dependencies */
(function () {
  'use strict';

  const htmlLang = (document.documentElement.lang || 'zh').toLowerCase();
  const lang = htmlLang.startsWith('zh') ? 'zh' : 'en';

  function t(zh, en) {
    return lang === 'zh' ? zh : en;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function storageGet(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (_) {
      return fallback;
    }
  }

  function storageSet(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (_) {
      // Ignore quota / privacy mode errors
    }
  }

  function formatStacks(count, stackSize) {
    const n = Math.max(0, Math.ceil(Number(count) || 0));
    const s = Number(stackSize) || 64;
    if (n === 0) return t('0 个', '0');
    if (s >= 9999) return t(n + ' 个', n.toLocaleString());
    const stacks = Math.floor(n / s);
    const rem = n % s;
    if (stacks === 0) return t(rem + ' 个', rem + ' pcs');
    let out = rem > 0
      ? t(stacks + ' 组 + ' + rem, stacks + ' stacks + ' + rem)
      : t(stacks + ' 组', stacks + ' stacks');
    if (s === 64 && stacks >= 27) {
      const shulkers = (n / 1728).toFixed(1);
      out += t('（约 ' + shulkers + ' 潜影盒）', ' (~' + shulkers + ' shulkers)');
    }
    return out;
  }

  let toastTimer = null;
  function toast(message) {
    let el = document.getElementById('bt-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'bt-toast';
      el.className = 'toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('show');
    }, 2400);
  }

  function copyText(text, successMsg) {
    const doneMsg = successMsg || t('已复制到剪贴板', 'Copied to clipboard');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        toast(doneMsg);
      }).catch(function () {
        fallbackCopy(text, doneMsg);
      });
    } else {
      fallbackCopy(text, doneMsg);
    }
  }

  function fallbackCopy(text, doneMsg) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      toast(doneMsg);
    } catch (_) {
      toast(t('复制失败，请手动复制', 'Copy failed, please copy manually'));
    }
    document.body.removeChild(ta);
  }

  function initTheme() {
    const saved = storageGet('bt_theme', 'dark');
    document.documentElement.setAttribute('data-theme', saved === 'light' ? 'light' : 'dark');
    const btn = document.getElementById('theme-toggle');
    if (!btn) return;
    function syncLabel() {
      const isLight = document.documentElement.getAttribute('data-theme') === 'light';
      btn.textContent = isLight ? t('深色', 'Dark') : t('浅色', 'Light');
      btn.setAttribute('aria-label', isLight ? t('切换为深色主题', 'Switch to dark theme') : t('切换为浅色主题', 'Switch to light theme'));
    }
    syncLabel();
    btn.addEventListener('click', function () {
      const next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', next);
      storageSet('bt_theme', next);
      syncLabel();
    });
  }

  window.BaseTools = {
    lang: lang,
    t: t,
    escapeHtml: escapeHtml,
    storageGet: storageGet,
    storageSet: storageSet,
    formatStacks: formatStacks,
    toast: toast,
    copyText: copyText
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTheme);
  } else {
    initTheme();
  }
})();
