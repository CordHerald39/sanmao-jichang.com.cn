/* ============================================================
   三毛机场 · 全站弹窗广告（每次打开页面 / 每次刷新 都会弹出）
   规则：
   1) 不写 cookie、不写 localStorage / sessionStorage、不做频次记忆，
      因此刷新、关闭标签再打开、从 bfcache 返回都会重新弹出；
   2) 关闭按钮只对「当前这一次页面生命周期」生效，不会记住状态；
   3) 弹窗在 DOM 就绪后立刻渲染（不依赖图片加载完成），首屏即可见；
   4) 广告位语义化 + rel="sponsored noopener noreferrer"，不阻塞 SEO 抓取。
   ============================================================ */
(function () {
  'use strict';

  var AD = {
    label: '广告',
    title: 'Clash 机场推荐',
    image: 'https://free.picui.cn/free/2026/06/05/6a229370bf0c1.png',
    alt: 'Clash 机场推荐广告',
    href: 'https://189.24.66.76/register?aff=DjVQGjJK',
    cta: '加速器下载',
    ctaAria: '打开加速器下载页面'
  };

  /* 页面内静态兜底节点：若 HTML 里已内联弹窗，则直接复用它，避免重复 DOM */
  function inlineNode() {
    var n = document.getElementById('siteAdPopup');
    if (n) return n;
    return document.querySelector('.popup-content');
  }

  function buildPopup() {
    var mask = document.createElement('div');
    mask.className = 'popup-mask';
    mask.id = 'siteAdPopup';
    mask.setAttribute('role', 'dialog');
    mask.setAttribute('aria-modal', 'true');
    mask.setAttribute('aria-labelledby', 'popup-title');
    mask.setAttribute('data-ad', 'clash-airport-recommend');

    mask.innerHTML =
      '<div class="popup-content" role="document">' +
        '<button class="popup-close" type="button" aria-label="关闭广告" data-popup-close>×</button>' +
        '<span class="popup-ad-label">' + AD.label + '</span>' +
        '<div class="popup-stack">' +
          '<a class="popup-link" href="' + AD.href + '" target="_blank" ' +
            'rel="sponsored noopener noreferrer">' +
            '<p class="popup-title" id="popup-title">' + AD.title + '</p>' +
            '<img class="popup-image" src="' + AD.image + '" alt="' + AD.alt + '" ' +
              'loading="lazy" decoding="async" referrerpolicy="no-referrer">' +
          '</a>' +
          '<div class="popup-shop-wrap">' +
            '<a class="popup-shop-btn" href="' + AD.href + '" target="_blank" ' +
              'rel="sponsored noopener noreferrer" aria-label="' + AD.ctaAria + '">' +
              AD.cta +
            '</a>' +
          '</div>' +
        '</div>' +
      '</div>';

    return mask;
  }

  /* 把内联的 .popup-content 包进遮罩层，保证“弹窗”是真弹窗（居中 + 遮罩 + 锁滚动） */
  function wrapInline(node) {
    if (node.classList && node.classList.contains('popup-mask')) return node;
    if (node.parentNode && node.parentNode.classList.contains('popup-mask')) return node.parentNode;
    var mask = document.createElement('div');
    mask.className = 'popup-mask';
    mask.id = 'siteAdPopup';
    mask.setAttribute('role', 'dialog');
    mask.setAttribute('aria-modal', 'true');
    mask.setAttribute('aria-labelledby', 'popup-title');
    mask.setAttribute('data-ad', 'clash-airport-recommend');
    node.parentNode.insertBefore(mask, node);
    mask.appendChild(node);
    return mask;
  }

  function bind(mask) {
    if (mask.getAttribute('data-bound') === '1') return;
    mask.setAttribute('data-bound', '1');

    var btn = mask.querySelector('.popup-close');
    if (btn) {
      btn.setAttribute('data-popup-close', '');
      btn.setAttribute('aria-label', '关闭广告');
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        closePopup();
      });
    }

    /* 点击遮罩空白处关闭（点击广告本身不关闭） */
    mask.addEventListener('click', function (e) {
      if (e.target === mask) closePopup();
    });

    /* ESC 关闭 */
    document.addEventListener('keydown', function (e) {
      if ((e.key === 'Escape' || e.keyCode === 27) && !mask.hidden) closePopup();
    });
  }

  function openPopup() {
    var existing = document.getElementById('siteAdPopup');
    if (existing) {
      var m = existing.classList.contains('popup-mask') ? existing : wrapInline(existing);
      m.id = 'siteAdPopup';
      bind(m);
      m.hidden = false;
      m.style.display = '';
      document.body.classList.add('ad-open');
      return m;
    }

    var inline = inlineNode();
    var mask = inline ? wrapInline(inline) : buildPopup();
    if (!mask.parentNode) document.body.appendChild(mask);

    bind(mask);
    mask.hidden = false;
    document.body.classList.add('ad-open');

    /* 曝光埋点（若页面已接入 dataLayer，不影响弹出行为） */
    if (window.dataLayer && typeof window.dataLayer.push === 'function') {
      try {
        window.dataLayer.push({ event: 'ad_impression', ad_slot: 'site_popup', ad_name: AD.title });
      } catch (err) {}
    }
    return mask;
  }

  function closePopup() {
    var mask = document.getElementById('siteAdPopup');
    if (!mask) return;
    mask.style.display = 'none';
    mask.hidden = true;
    document.body.classList.remove('ad-open');
    /* 仅本次页面生命周期内隐藏；刷新 / 重新打开页面会重新构建并立刻再次弹出 */
  }

  /* DOM 就绪即弹，不等图片 */
  function kick() {
    try { openPopup(); } catch (err) {}
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', kick);
  } else {
    kick();
  }

  /* 从 bfcache 返回（点浏览器后退）也强制再弹一次，保证“每次打开都弹” */
  window.addEventListener('pageshow', function (e) {
    if (e.persisted) { closePopup(); kick(); }
  });

  /* 兜底：若弹窗节点被意外移除，最多再补一次 */
  setTimeout(function () {
    if (!document.getElementById('siteAdPopup')) kick();
  }, 1200);

  window.SiteAdPopup = { open: openPopup, close: closePopup };
})();
