(function () {
  'use strict';

  const shops = Array.isArray(window.SHOP_DATA) ? window.SHOP_DATA : [];
  const intro = document.getElementById('intro');
  const main = document.getElementById('main');
  const stage = document.getElementById('cardStage');
  const zone = document.getElementById('cardZone');
  const topIndex = document.getElementById('topIndex');
  const progressBar = document.getElementById('progressBar');
  const dirBtn = document.getElementById('dirBtn');
  const directory = document.getElementById('directory');
  const directoryList = document.getElementById('directoryList');
  const dirClose = document.getElementById('dirClose');

  let current = 0;
  let busy = false;
  let busyTimer = null;
  let drag = null;

  const pad = (n) => String(n).padStart(2, '0');
  const esc = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);

  function cardHTML(shop, index) {
    const notes = shop.notes
      ? `<div class="notes"><div class="section-label">补充备注</div><p>${esc(shop.notes)}</p></div>`
      : '';
    return `
      <div class="card-head">
        <div class="card-rank">NO. ${pad(shop.order || index + 1)}</div>
        <div class="card-title">
          <h2>${esc(shop.name)}</h2>
          <span class="station">
            <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M12 21s7-6.3 7-12a7 7 0 1 0-14 0c0 5.7 7 12 7 12z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="9" r="2.5" fill="currentColor"/></svg>
            ${esc(shop.station || '未标注')}
          </span>
        </div>
      </div>
      <div class="card-meta">
        <div class="meta-box">
          <span class="meta-label">参考价格</span>
          <span class="meta-value">HK$ <em>${esc(shop.price)}</em></span>
        </div>
        <div class="meta-box pay">
          <span class="meta-label">支付方式</span>
          <span class="meta-value">${esc(shop.payment)}</span>
        </div>
      </div>
      <div class="card-body">
        <div class="section-label">奶蛋测评</div>
        <p class="review-text">${esc(shop.review)}</p>
        ${notes}
      </div>
      <div class="card-foot">
        <span>${pad(index + 1)} / ${pad(shops.length)}</span>
        <span>左右滑动切换店铺</span>
      </div>`;
  }

  function makeCard(index, direction) {
    const el = document.createElement('article');
    el.className = 'card ' + (direction > 0 ? 'enter-right' : 'enter-left');
    el.innerHTML = cardHTML(shops[index], index);
    return el;
  }

  function updateIndicators() {
    topIndex.textContent = pad(current + 1);
    progressBar.style.width = ((current + 1) / shops.length * 100).toFixed(3) + '%';
    directoryList.querySelectorAll('.dir-item').forEach((item, i) => {
      const active = i === current;
      item.classList.toggle('is-current', active);
      if (active) item.setAttribute('aria-current', 'true');
      else item.removeAttribute('aria-current');
    });
  }

  function buildDirectory() {
    if (directoryList.children.length || !shops.length) return;
    const frag = document.createDocumentFragment();
    shops.forEach((shop, i) => {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'dir-item';
      item.dataset.index = String(i);
      item.innerHTML = `<span class="dir-num">${pad(i + 1)}</span><span>${esc(shop.name)}</span>`;
      frag.appendChild(item);
    });
    directoryList.appendChild(frag);
  }

  function openDirectory() {
    buildDirectory();
    updateIndicators();
    directory.hidden = false;
    dirBtn.setAttribute('aria-expanded', 'true');
    const active = directoryList.querySelector('.dir-item.is-current');
    if (active) active.scrollIntoView({ block: 'center' });
  }

  function closeDirectory() {
    if (directory.hidden) return;
    directory.hidden = true;
    dirBtn.setAttribute('aria-expanded', 'false');
  }

  function clearTransition() {
    if (busyTimer) {
      window.clearTimeout(busyTimer);
      busyTimer = null;
    }
    stage.querySelectorAll('.card').forEach((card) => card.remove());
    busy = false;
  }

  function goTo(index, direction, force) {
    if (index < 0 || index >= shops.length || index === current) return;
    if (busy && !force) return;
    if (busy) clearTransition();
    busy = true;

    const oldCard = stage.querySelector('.card:last-child');
    const nextCard = makeCard(index, direction);
    stage.appendChild(nextCard);

    if (oldCard) {
      oldCard.classList.remove('enter-right', 'enter-left');
      oldCard.classList.add(direction > 0 ? 'leave-left' : 'leave-right');
      window.setTimeout(() => oldCard.remove(), 340);
    }

    current = index;
    updateIndicators();
    busyTimer = window.setTimeout(() => { busy = false; busyTimer = null; }, 350);
  }

  function swipe(direction) {
    goTo(current + direction, direction);
  }

  function showMain() {
    if (!stage.children.length && shops.length) {
      stage.appendChild(makeCard(current, 1));
      updateIndicators();
    }
    intro.classList.remove('is-active');
    main.classList.add('is-active');
  }

  function showIntro() {
    closeDirectory();
    clearTransition();
    main.classList.remove('is-active');
    intro.classList.add('is-active');
  }

  if (new URLSearchParams(location.search).get('view') === 'main') showMain();

  document.getElementById('startBtn').addEventListener('click', showMain);
  document.getElementById('backBtn').addEventListener('click', showIntro);
  document.getElementById('prevBtn').addEventListener('click', () => swipe(-1));
  document.getElementById('nextBtn').addEventListener('click', () => swipe(1));

  dirBtn.addEventListener('click', () => {
    if (directory.hidden) openDirectory();
    else closeDirectory();
  });
  dirClose.addEventListener('click', closeDirectory);
  directory.addEventListener('click', (e) => {
    if (e.target === directory) closeDirectory();
  });
  directoryList.addEventListener('click', (e) => {
    const item = e.target.closest('.dir-item');
    if (!item) return;
    const index = Number(item.dataset.index);
    closeDirectory();
    goTo(index, index > current ? 1 : -1, true);
  });

  document.addEventListener('keydown', (e) => {
    if (!main.classList.contains('is-active')) return;
    if (e.key === 'Escape') {
      if (!directory.hidden) closeDirectory();
      else showIntro();
      return;
    }
    if (!directory.hidden) return;
    if (e.key === 'ArrowRight') swipe(1);
    if (e.key === 'ArrowLeft') swipe(-1);
  });

  zone.addEventListener('pointerdown', (e) => {
    if (busy || e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, dx: 0, active: false, card: e.target.closest('.card') };
    try { zone.setPointerCapture(e.pointerId); } catch (err) { /* 合成事件无需捕获 */ }
  });

  zone.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (!drag.active) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return;
      drag.active = true;
    }
    drag.dx = dx;
    if (drag.card) {
      const damped = dx * 0.65;
      drag.card.style.transition = 'none';
      drag.card.style.transform = `translateX(${damped}px) rotate(${damped / 40}deg)`;
      drag.card.style.opacity = String(Math.max(.45, 1 - Math.abs(dx) / 700));
    }
  });

  function endDrag() {
    if (!drag) return;
    const d = drag;
    drag = null;
    if (d.card) {
      d.card.style.transition = 'transform .28s ease, opacity .28s ease';
      d.card.style.transform = '';
      d.card.style.opacity = '';
    }
    if (!d.active) return;
    if (d.dx < -55) swipe(1);
    else if (d.dx > 55) swipe(-1);
  }

  zone.addEventListener('pointerup', endDrag);
  zone.addEventListener('pointercancel', endDrag);
})();
