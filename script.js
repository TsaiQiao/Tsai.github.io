/* =========================================================
   未定型星體｜畢業作品展示平台
   js/script.js（階段 2）
   - 讀取 data/projects.json，自動產生：動畫輪播、動畫列表、遊戲卡片
   - 輪播：點待機片轉到前面；點主預覽直接播放 YouTube；轉走時自動停止
   - 遊戲卡片：點擊跳出作品介紹視窗，可前往 itch.io
   - 首頁標題逐字動畫、分類列（Uber Eats 式）、點擊漣漪、捲動進場、回到頂部

   新增作品只要：放封面圖到 images/、在 projects.json 加一筆資料。
   ========================================================= */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DATA_URL = 'data/projects.json';
  var MAX_SIDE = 3; // 輪播主預覽左右各顯示幾片

  /* =====================================================
     小工具
     ===================================================== */

  // 從各種 YouTube 網址取出影片 ID（youtu.be/ID、watch?v=ID、embed/ID、shorts/ID）
  function youtubeId(url) {
    if (!url) return '';
    var m = String(url).match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/)([\w-]{11})/);
    return m ? m[1] : '';
  }

  // 封面：有填 cover 就用自己的圖；動畫沒填就自動用 YouTube 縮圖
  function coverOf(p) {
    if (p.cover) return p.cover;
    var id = youtubeId(p.url);
    return id ? 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg' : '';
  }

  function authorText(author) {
    return Array.isArray(author) ? author.join('、') : (author || '');
  }

  // 把資料填進樣板裡 data-field 對應的位置（一律用 textContent，安全）
  function fill(root, p) {
    root.querySelectorAll('[data-field]').forEach(function (el) {
      var key = el.dataset.field;
      if (key === 'cover') {
        setImage(el, coverOf(p), p.title);
      } else if (key === 'author') {
        el.textContent = authorText(p.author);
      } else if (key in p) {
        el.textContent = p[key] == null ? '' : String(p[key]);
      }
    });
  }

  function setImage(img, src, title) {
    img.alt = title ? title + ' 封面' : '';
    img.classList.toggle('is-empty', !src);
    img.onerror = function () { img.classList.add('is-empty'); };
    if (src) img.src = src; else img.removeAttribute('src');
  }

  function cloneTemplate(id) {
    return document.getElementById(id).content.firstElementChild.cloneNode(true);
  }

  /* =====================================================
     1. 逐字動畫：把文字拆成一個個 <span>（保留裡面的金色字等標籤）
     ===================================================== */
  document.querySelectorAll('[data-split]').forEach(function (el) {
    var label = el.textContent.replace(/\s+/g, ' ').trim();
    var i = 0;

    function split(node) {
      Array.from(node.childNodes).forEach(function (child) {
        if (child.nodeType === Node.TEXT_NODE) {
          var frag = document.createDocumentFragment();
          Array.from(child.textContent).forEach(function (ch) {
            if (ch === '\n' || (ch === ' ' && node === el && !child.textContent.trim())) return;
            var span = document.createElement('span');
            span.className = 'char';
            span.setAttribute('aria-hidden', 'true');
            span.style.setProperty('--i', i++);
            span.textContent = ch === ' ' ? ' ' : ch; // 一般空白改成不換行空白，避免寬度消失
            frag.appendChild(span);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === Node.ELEMENT_NODE) {
          child.setAttribute('aria-hidden', 'true');
          split(child);
        }
      });
    }

    split(el);
    var sr = document.createElement('span'); // 給螢幕報讀器讀的完整文字
    sr.className = 'sr-only';
    sr.textContent = label;
    el.appendChild(sr);
  });

  /* =====================================================
     2. 分類列：黏在頂部、點擊捲到區塊、捲動時自動亮起目前區塊
     ===================================================== */
  var catbar = document.getElementById('catbar');
  var indicator = catbar.querySelector('.cat-tabs__indicator');
  var buttons = Array.from(catbar.querySelectorAll('.cat-btn'));
  var sections = buttons
    .map(function (btn) { return btn.dataset.cat === 'home' ? null : document.getElementById(btn.dataset.cat); })
    .filter(Boolean);
  var lockedCat = null; // 點擊後的自動捲動期間，固定亮起被點的按鈕

  function setActive(cat) {
    buttons.forEach(function (btn) {
      var on = btn.dataset.cat === cat;
      btn.classList.toggle('is-active', on);
      if (on) {
        btn.setAttribute('aria-current', 'true');
        indicator.style.setProperty('--ind-x', btn.offsetLeft + 'px');
        indicator.style.setProperty('--ind-w', btn.offsetWidth + 'px');
      } else {
        btn.removeAttribute('aria-current');
      }
    });
  }

  function barHeight() { return catbar.offsetHeight; }

  function currentCat() {
    var line = barHeight() + 80;
    var cat = 'home';
    var bestTop = -Infinity;
    sections.forEach(function (sec) {
      var top = sec.getBoundingClientRect().top;
      if (top <= line && top > bestTop) { bestTop = top; cat = sec.id; }
    });
    return cat;
  }

  function smoothTo(y) {
    window.scrollTo({ top: y, behavior: reduceMotion ? 'auto' : 'smooth' });
  }

  function scrollToEl(el) {
    smoothTo(el.getBoundingClientRect().top + window.pageYOffset - barHeight() - 16);
  }

  buttons.forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      var cat = btn.dataset.cat;
      lockedCat = cat;
      setActive(cat);
      if (cat === 'home') smoothTo(0);
      else scrollToEl(document.getElementById(cat));
    });
  });

  // 使用者自己動手捲動時，解除鎖定，改回依位置判斷
  ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (type) {
    window.addEventListener(type, function () { lockedCat = null; }, { passive: true });
  });

  /* =====================================================
     3. 捲動時要更新的東西
     ===================================================== */
  var toTop = document.getElementById('toTop');
  var ticking = false;

  function onScroll() {
    ticking = false;
    var stuck = catbar.getBoundingClientRect().top <= 0.5 && window.pageYOffset > 10;
    catbar.classList.toggle('is-stuck', stuck);
    if (!lockedCat) setActive(currentCat());
    toTop.classList.toggle('is-visible', window.pageYOffset > 600);
  }

  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; window.requestAnimationFrame(onScroll); }
  }, { passive: true });
  window.addEventListener('resize', onScroll);

  toTop.addEventListener('click', function () {
    lockedCat = 'home';
    setActive('home');
    smoothTo(0);
  });

  /* =====================================================
     4. 動畫輪播
     ===================================================== */
  var carousel = document.getElementById('carousel');
  var animList = document.getElementById('animList');
  var panels = [];
  var listItems = [];
  var animations = [];
  var front = 0;

  function stopPlayback() {
    panels.forEach(function (panel) {
      var player = panel.querySelector('.carousel__player');
      if (player) player.remove();
      var blocked = panel.querySelector('.carousel__blocked');
      if (blocked) blocked.remove();
      panel.classList.remove('is-playing');
    });
  }

  function layoutCarousel() {
    var count = panels.length;
    panels.forEach(function (panel, i) {
      // 距離主預覽幾片（頭尾相接，所以可以一直轉）
      var o = ((i - front) % count + count) % count;
      if (o > count / 2) o -= count;
      panel.style.setProperty('--o', o);
      panel.style.zIndex = String(10 - Math.abs(o));
      panel.classList.toggle('is-front', o === 0);
      panel.classList.toggle('is-far', Math.abs(o) > MAX_SIDE);
      var hit = panel.querySelector('.carousel__hit');
      var title = animations[i].title;
      hit.setAttribute('aria-label', o === 0 ? '播放：' + title : '切換到：' + title);
      hit.tabIndex = Math.abs(o) > MAX_SIDE ? -1 : 0;
      var yt = panel.querySelector('.carousel__yt');
      if (yt) yt.tabIndex = o === 0 ? 0 : -1;
    });
    listItems.forEach(function (item, i) {
      var on = i === front;
      item.classList.toggle('is-current', on);
      if (on) item.setAttribute('aria-current', 'true'); else item.removeAttribute('aria-current');
    });
  }

  function goTo(i) {
    var count = panels.length;
    if (!count) return;
    var next = ((i % count) + count) % count;
    if (next !== front) stopPlayback(); // 轉走時停止播放（其他片＝待機暫停）
    front = next;
    layoutCarousel();
  }

  function play(i) {
    var p = animations[i];
    var id = youtubeId(p.url);
    if (!id) { // 不是 YouTube 的作品：直接開新分頁
      if (p.url) window.open(p.url, '_blank', 'noopener');
      return;
    }
    var panel = panels[i];
    if (panel.querySelector('.carousel__player')) return;
    var iframe = document.createElement('iframe');
    iframe.className = 'carousel__player';
    // enablejsapi=1：讓網站可以對播放器下「暫停」指令
    iframe.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0&playsinline=1&enablejsapi=1';
    iframe.title = p.title + '（YouTube 影片）';
    iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    panel.appendChild(iframe);
    panel.classList.add('is-playing');
  }

  // 暫停正在播放的影片（保留播放器，回來後可以按播放繼續看）
  function pausePlayback() {
    var player = carousel.querySelector('.carousel__player');
    if (!player || !player.contentWindow) return;
    player.contentWindow.postMessage(
      JSON.stringify({ event: 'command', func: 'pauseVideo', args: [] }), '*'
    );
  }

  // 輪播被捲出畫面（滑到首頁、遊戲區，或點分類按鈕跳走）時，自動暫停
  if ('IntersectionObserver' in window) {
    var playerWatcher = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.intersectionRatio < 0.3) pausePlayback();
      });
    }, { threshold: [0, 0.3] });
    playerWatcher.observe(carousel);
  }

  // 播放器被所在環境擋下時（例如預覽頁面禁止嵌入 YouTube），改顯示提示與連結
  function showBlocked() {
    panels.forEach(function (panel, i) {
      if (!panel.querySelector('.carousel__player')) return;
      panel.querySelector('.carousel__player').remove();
      panel.classList.remove('is-playing');
      if (panel.querySelector('.carousel__blocked')) return;
      var box = document.createElement('div');
      box.className = 'carousel__blocked';
      var msg = document.createElement('p');
      msg.textContent = '目前的瀏覽環境無法直接在這裡播放影片，請到 YouTube 觀看。';
      var link = document.createElement('a');
      link.href = animations[i].url;
      link.target = '_blank';
      link.rel = 'noopener';
      link.textContent = '到 YouTube 觀看 ↗';
      box.appendChild(msg);
      box.appendChild(link);
      panel.appendChild(box);
    });
  }
  document.addEventListener('securitypolicyviolation', function (e) {
    if (/youtube/.test(e.blockedURI || '')) showBlocked();
  });

  function buildAnimations(list) {
    animations = list;
    carousel.textContent = '';
    animList.textContent = '';

    list.forEach(function (p, i) {
      // 輪播的一片
      var panel = cloneTemplate('tplPanel');
      fill(panel, p);
      // 備用連結：影片無法嵌入播放時，可以直接到 YouTube 觀看
      var yt = panel.querySelector('.carousel__yt');
      if (p.url) yt.href = p.url; else yt.remove();
      panel.querySelector('.carousel__hit').addEventListener('click', function () {
        if (i === front) play(i); else goTo(i);
      });
      carousel.appendChild(panel);

      // 下方列表的一項：點了讓輪播轉到這一部
      var li = cloneTemplate('tplAnimItem');
      fill(li, p);
      var ytLink = li.querySelector('.anim-item__yt');
      if (youtubeId(p.url)) {
        ytLink.href = p.url;
        ytLink.setAttribute('aria-label', '在 YouTube 開啟：' + p.title);
      } else {
        ytLink.remove();
      }
      var link = li.querySelector('.anim-item');
      link.addEventListener('click', function (e) {
        e.preventDefault();
        goTo(i);
        var rect = carousel.getBoundingClientRect();
        if (rect.top < barHeight() || rect.bottom > window.innerHeight) {
          smoothTo(rect.top + window.pageYOffset - barHeight() - 70);
        }
      });
      animList.appendChild(li);
    });

    panels = Array.from(carousel.children);
    listItems = Array.from(animList.querySelectorAll('.anim-item'));

    // 主打：featured: true 的那一部；都沒有就用第一部
    var featured = list.findIndex(function (p) { return p.featured; });
    front = featured >= 0 ? featured : 0;
    layoutCarousel();
  }

  // 鍵盤左右鍵也可以轉
  carousel.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    goTo(front + (e.key === 'ArrowRight' ? 1 : -1));
    panels[front].querySelector('.carousel__hit').focus();
  });

  /* =====================================================
     5. 遊戲卡片
     ===================================================== */
  var gameGrid = document.getElementById('gameGrid');

  function buildGames(list) {
    gameGrid.textContent = '';
    list.forEach(function (p) {
      var card = cloneTemplate('tplGameCard');
      fill(card, p);
      card.querySelector('.game-card__open').addEventListener('click', function (e) {
        openModal(p, e.currentTarget);
      });
      gameGrid.appendChild(card);
    });
  }

  /* =====================================================
     6. 作品彈出視窗
     ===================================================== */
  var modal = document.getElementById('workModal');
  var lastTrigger = null;

  function openModal(p, trigger) {
    lastTrigger = trigger || null;
    var catName = p.category === 'game' ? '遊戲' : p.category === 'animation' ? '動畫' : '其他';
    var view = Object.assign({}, p, {
      tag: [catName, p.platform, p.year].filter(Boolean).join('　·　'),
      controls: p.controls || ''
    });
    fill(modal, view);
    modal.querySelector('[data-row="controls"]').hidden = !p.controls;

    var action = modal.querySelector('.modal__action');
    var isItch = /itch\.io/.test(p.url || '');
    if (p.url) {
      action.href = p.url;
      action.removeAttribute('aria-disabled');
      action.textContent = isItch ? '前往 itch.io 遊玩 ↗'
        : youtubeId(p.url) ? '在 YouTube 觀看 ↗' : '前往作品頁面 ↗';
    } else {
      action.removeAttribute('href');
      action.setAttribute('aria-disabled', 'true');
      action.textContent = '作品連結準備中';
    }

    modal.classList.remove('is-closing');
    document.documentElement.classList.add('modal-open');
    modal.showModal();
    modal.querySelector('.modal__box').scrollTop = 0;
  }

  function closeModal() {
    if (!modal.open || modal.classList.contains('is-closing')) return;
    var finish = function () {
      modal.classList.remove('is-closing');
      modal.close();
    };
    if (reduceMotion) { finish(); return; }
    modal.classList.add('is-closing');
    modal.addEventListener('animationend', function handler(e) {
      if (e.target !== modal) return;
      modal.removeEventListener('animationend', handler);
      finish();
    });
  }

  modal.addEventListener('close', function () {
    document.documentElement.classList.remove('modal-open');
    if (lastTrigger) lastTrigger.focus();
  });
  modal.querySelector('.modal__close').addEventListener('click', closeModal);
  modal.addEventListener('cancel', function (e) { e.preventDefault(); closeModal(); }); // ESC
  modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); }); // 點背景

  /* =====================================================
     7. 按鈕點擊漣漪
     ===================================================== */
  document.addEventListener('pointerdown', function (e) {
    var btn = e.target.closest('.cat-btn, .to-top, .modal__close, .modal__action, .anim-item__yt');
    if (!btn || reduceMotion) return;
    var rect = btn.getBoundingClientRect();
    var dot = document.createElement('span');
    dot.className = 'ripple';
    dot.style.left = (e.clientX - rect.left) + 'px';
    dot.style.top = (e.clientY - rect.top) + 'px';
    btn.appendChild(dot);
    dot.addEventListener('animationend', function () { dot.remove(); });
  });

  /* =====================================================
     8. 捲動進場（卡片依序出現）
     ===================================================== */
  var io = ('IntersectionObserver' in window && !reduceMotion)
    ? new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 })
    : null;

  function observeReveals() {
    document.querySelectorAll('.game-grid, .anim-list').forEach(function (group) {
      Array.from(group.children).forEach(function (child, i) {
        child.style.setProperty('--d', (i % 3) * 0.12 + 's');
      });
    });
    document.querySelectorAll('.reveal:not(.is-visible)').forEach(function (el) {
      if (io) io.observe(el); else el.classList.add('is-visible');
    });
  }

  /* =====================================================
     9. 讀取作品資料
     ===================================================== */
  fetch(DATA_URL, { cache: 'no-cache' })
    .then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    })
    .then(function (projects) {
      buildAnimations(projects.filter(function (p) { return p.category === 'animation'; }));
      buildGames(projects.filter(function (p) { return p.category === 'game'; }));
    })
    .catch(function (err) {
      document.getElementById('loadError').hidden = false;
      console.error('projects.json 讀取失敗：', err);
    })
    .then(function () {
      observeReveals();
      onScroll();
    });

  /* ---------- 初始化 ---------- */
  setActive('home');
  onScroll();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { setActive(currentCat()); });
  }
})();
