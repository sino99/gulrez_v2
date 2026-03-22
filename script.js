
  /* ─── PRELOADER ─── */
  const preloader = document.getElementById('preloader');
  // Hide after animation completes (~4.2s) + small buffer
  setTimeout(() => {
    preloader.classList.add('hidden');
    document.body.style.overflow = '';
  }, 4200);

  // Block scroll while loading
  document.body.style.overflow = 'hidden';


  const header = document.getElementById('header');
  const ticker = document.querySelector('.ticker-bar');
  window.addEventListener('scroll', () => {
    const scrolled = window.scrollY > 40;
    header.classList.toggle('scrolled', scrolled);
    ticker.classList.toggle('scrolled', scrolled);
  });

  /* ─── MOBILE NAV ─── */
  const mobileNav = document.getElementById('mobileNav');

  function openMobileNav() {
    mobileNav.classList.toggle('open');
  }
  function closeMobileNav() {
    mobileNav.classList.remove('open');
  }

  // Close on outside click
  document.addEventListener('click', (e) => {
    const burger = document.querySelector('.burger');
    if (!mobileNav.contains(e.target) && !burger.contains(e.target)) {
      closeMobileNav();
    }
  });

  /* ─── LANGUAGE ─── */
  // setLang is now provided by language.js (loaded at bottom)
  // This stub keeps it safe if language.js loads after inline script
  if (typeof setLang === 'undefined') {
    window.setLang = function(lang, btn) {
      document.querySelectorAll('.lang-btn').forEach(b => b.classList.remove('active'));
      if (btn) btn.classList.add('active');
    };
  }
  if (typeof getCurrentLang === 'undefined') {
    window.getCurrentLang = function() { return 'RU'; };
  }

  /* ─── SLIDER ─── */
  const slides = document.querySelectorAll('.slide');
  const dots = document.querySelectorAll('.dot');

  // Default RU quotes — language.js will override window._heroQuotes on lang change
  window._heroQuotes = [
    'Если любовь заставляет тебя расцветать — не сомневайся, это настоящее',
    'Цветы — молчаливые поэты, которые говорят языком природы',
    'Каждый цветок — это душа расцветшей к вечности',
    'Там, где цветут цветы, расцветает и надежда'
  ];

  let current = 0;
  window._heroCurrentSlide = 0;
  let timer;

  function goToSlide(index) {
    slides[current].classList.remove('active');
    dots[current].classList.remove('active');
    current = index;
    window._heroCurrentSlide = index;
    slides[current].classList.add('active');
    dots[current].classList.add('active');
    const q = document.getElementById('heroQuote');
    q.classList.remove('visible');
    setTimeout(() => {
      q.textContent = window._heroQuotes[current];
      q.classList.add('visible');
    }, 200);
    resetTimer();
  }

  function nextSlide() {
    goToSlide((current + 1) % slides.length);
  }

  function resetTimer() {
    clearInterval(timer);
    timer = setInterval(nextSlide, 5000);
  }

  resetTimer();

  /* ─── CART ─── */
  let cartCount = 0;

  /* ══════════════════════════════════════════════════
     FULL CART SYSTEM
  ══════════════════════════════════════════════════ */

  const cartItems = new Map();   // key: productIndex → {p, qty}
  const DELIVERY_FEE = 10;
  let cartStep = 1;
  let cartRecipient = 'self';    // 'self' | 'other'

  // Extras state
  const extras = {
    card:  { selected: false, qty: 1, price: 0,  name: 'Открытка' },
    choc1: { selected: false, qty: 1, price: 10, name: 'Шоколад Люкс' },
    choc2: { selected: false, qty: 1, price: 11, name: 'Шоколад Бельгийский' },
    choc3: { selected: false, qty: 1, price: 15, name: 'Шоколад Трюфель' },
  };

  /* ── Open / close ── */
  function openCart() {
    _renderCartItems();
    _renderCartFooter();
    document.getElementById('cartPanel').classList.add('open');
    document.getElementById('cartOverlay').classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closeCart() {
    document.getElementById('cartPanel').classList.remove('open');
    document.getElementById('cartOverlay').classList.remove('open');
    document.body.style.overflow = '';
  }

  /* ── Add to cart from card ── */
  function addToCart(btn) {
    const card = btn.closest('.product-card[data-product-index]');
    if (!card) return;
    const idx = parseInt(card.getAttribute('data-product-index'));
    const p   = products[idx];
    if (cartItems.has(idx)) {
      cartItems.get(idx).qty++;
    } else {
      cartItems.set(idx, { p, qty: 1 });
    }
    _updateCartBadge();

    const added = window._i18n_btnCartAdded || '✓ Добавлено';
    const cart  = window._i18n_btnCart      || 'В корзину';
    btn.textContent = added;
    btn.style.background = 'var(--leaf)';
    showToast(window._i18n_toastAdded || 'Товар добавлен в корзину');
    setTimeout(() => { btn.textContent = cart; btn.style.background = ''; }, 1800);
  }

  /* ── Add from modal ── */
  function modalAddToCart() {
    if (!currentProduct) return;
    const idx = window._currentProductIndex;
    if (cartItems.has(idx)) {
      cartItems.get(idx).qty += modalQty;
    } else {
      cartItems.set(idx, { p: currentProduct, qty: modalQty });
    }
    _updateCartBadge();
    cartCount = Array.from(cartItems.values()).reduce((s,e)=>s+e.qty,0);
    document.getElementById('cartBadge').textContent = cartCount;
    const fn  = window._i18n_modalAddedToCart;
    const msg = fn ? fn(currentProduct.title, modalQty) : (currentProduct.title + ' × ' + modalQty + ' добавлено в корзину');
    showToast(msg);
    closeModal();
  }

  /* ── Add ALL from wishlist ── */
  function addAllToCart() {
    if (wishlist.size === 0) return;
    wishlist.forEach(({ p, qty }, idx) => {
      if (cartItems.has(idx)) cartItems.get(idx).qty += qty;
      else cartItems.set(idx, { p, qty });
    });
    let totalQty = 0;
    wishlist.forEach(({ qty }) => totalQty += qty);
    _updateCartBadge();
    const label = document.getElementById('wlAllCartLabel');
    if (label) label.textContent = '✓ Добавлено!';
    setTimeout(() => { closeWishlist(); if (label) label.textContent = 'Добавить всё в корзину'; }, 700);
    showToast(`${totalQty} товаров добавлено в корзину 🛍️`);
  }

  /* ── Wishlist single add ── */
  function wlAddToCart(idx) {
    const entry = wishlist.get(idx);
    if (!entry) return;
    const { p, qty } = entry;
    if (cartItems.has(idx)) cartItems.get(idx).qty += qty;
    else cartItems.set(idx, { p, qty });
    _updateCartBadge();
    const btn = document.getElementById(`wlCartBtn${idx}`);
    if (btn) {
      btn.classList.add('added');
      btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" width="12" height="12"><polyline points="20 6 9 17 4 12"/></svg> ✓`;
      setTimeout(() => {
        btn.classList.remove('added');
        btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" width="12" height="12"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg> ${window._i18n_btnCart || 'В корзину'}`;
      }, 1800);
    }
    const tp = _getTranslatedProduct(idx);
    const title = tp ? tp.title : p.title;
    const fn = window._i18n_modalAddedToCart;
    showToast(fn ? fn(title, qty) : `${title} × ${qty} добавлено в корзину`);
  }

  /* ── Badge update ── */
  function _updateCartBadge() {
    let count = 0;
    cartItems.forEach(({ qty }) => count += qty);
    cartCount = count;
    const badge = document.getElementById('cartBadge');
    const pill  = document.getElementById('cartCountPill');
    badge.textContent = count;
    if (pill) pill.textContent = count;
    if (count > 0) {
      badge.style.display = 'flex';
      badge.style.animation = 'none';
      requestAnimationFrame(() => { badge.style.animation = ''; });
    } else {
      badge.style.display = count > 0 ? 'flex' : 'none';
    }
    badge.style.display = 'flex';
  }

  /* ── Calc totals ── */
  function _calcTotal() {
    let sub = 0;
    cartItems.forEach(({ p, qty }) => sub += p.price * qty);
    let ext = 0;
    Object.values(extras).forEach(e => { if (e.selected) ext += e.price * e.qty; });
    return { sub, ext, delivery: cartItems.size > 0 ? DELIVERY_FEE : 0, get total() { return this.sub + this.ext + this.delivery; } };
  }

  /* ── Render items list ── */
  function _renderCartItems() {
    const list  = document.getElementById('cartItemsList');
    const empty = document.getElementById('cartEmptyState');
    const extrasSec = document.getElementById('cartExtrasSection');
    if (!list) return;

    list.innerHTML = '';
    if (cartItems.size === 0) {
      empty.style.display = 'flex';
      if (extrasSec) extrasSec.style.display = 'none';
      document.getElementById('cartFooter').classList.remove('visible');
      _updateStepIndicator(1);
      return;
    }
    empty.style.display = 'none';
    if (extrasSec) extrasSec.style.display = 'block';

    cartItems.forEach(({ p, qty }, idx) => {
      const tp    = _getTranslatedProduct(idx);
      const title = tp ? tp.title : p.title;
      const div   = document.createElement('div');
      div.className = 'cart-item';
      div.dataset.cartIdx = idx;
      div.style.animationDelay = (Array.from(cartItems.keys()).indexOf(idx) * 0.05) + 's';
      div.innerHTML = `
        <img class="cart-item-img" src="${p.images[0]}" alt="${title}"
             onclick="closeCart(); setTimeout(()=>openModal(${idx}),120)">
        <div class="cart-item-body">
          <div class="cart-item-name" onclick="closeCart(); setTimeout(()=>openModal(${idx}),120)">${title}</div>
          <div class="cart-item-row">
            <div class="cart-item-price">${p.price * qty} <span>${p.currency}</span></div>
            <div class="cart-item-controls">
              <div class="cart-qty">
                <button class="cart-qty-btn" onclick="cartChangeQty(${idx},-1)">−</button>
                <span class="cart-qty-num" id="cartQty${idx}">${qty}</span>
                <button class="cart-qty-btn" onclick="cartChangeQty(${idx},+1)">+</button>
              </div>
              <button class="cart-item-del" onclick="cartRemove(${idx})" aria-label="Удалить">
                <svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none" width="12" height="12">
                  <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            </div>
          </div>
        </div>`;
      list.appendChild(div);
    });

    _renderCartFooter();
    _updateStepIndicator(1);
    document.getElementById('cartFooter').classList.add('visible');
    document.getElementById('cartNextBtn').style.display = '';
    document.getElementById('cartBackBtn').style.display = 'none';
    document.getElementById('cartNextLabel').textContent = 'Перейти к оформлению';
  }

  /* ── Change qty ── */
  function cartChangeQty(idx, delta) {
    const entry = cartItems.get(idx);
    if (!entry) return;
    const newQty = entry.qty + delta;
    if (newQty <= 0) { cartRemove(idx); return; }
    entry.qty = newQty;
    const qtyEl   = document.getElementById(`cartQty${idx}`);
    const priceEl = document.querySelector(`.cart-item[data-cart-idx="${idx}"] .cart-item-price`);
    if (qtyEl)   qtyEl.textContent   = newQty;
    if (priceEl) priceEl.innerHTML   = `${entry.p.price * newQty} <span>${entry.p.currency}</span>`;
    _updateCartBadge();
    _renderCartFooter();
  }

  /* ── Remove ── */
  function cartRemove(idx) {
    cartItems.delete(idx);
    const el = document.querySelector(`.cart-item[data-cart-idx="${idx}"]`);
    if (el) {
      el.classList.add('removing');
      setTimeout(() => { _renderCartItems(); _updateCartBadge(); }, 310);
    } else {
      _renderCartItems(); _updateCartBadge();
    }
  }

  /* ── Extras ── */
  function toggleExtra(key) {
    const e   = extras[key];
    e.selected = !e.selected;
    const row  = document.getElementById('extra' + key.charAt(0).toUpperCase() + key.slice(1));
    if (row) row.classList.toggle('selected', e.selected);
    _renderCartFooter();
  }
  function changeExtraQty(key, delta) {
    const e = extras[key];
    e.qty   = Math.max(1, e.qty + delta);
    const numEl = document.getElementById(key + 'QtyNum');
    const prEl  = document.getElementById(key + 'Price');
    if (numEl) numEl.textContent = e.qty;
    if (prEl)  prEl.textContent  = (e.price * e.qty) + ' TJS';
    _renderCartFooter();
  }

  /* ── Footer totals ── */
  function _renderCartFooter() {
    const { sub, ext, delivery, total } = _calcTotal();
    const totalEl = document.getElementById('cartFooterTotal');
    const noteEl  = document.getElementById('cartFooterNote');
    if (totalEl) totalEl.innerHTML = total + ' <span>TJS</span>';
    if (noteEl) {
      let parts = [];
      if (sub)      parts.push('товары ' + sub + ' TJS');
      if (ext)      parts.push('добавки ' + ext + ' TJS');
      if (delivery) parts.push('доставка ' + delivery + ' TJS');
      noteEl.textContent = parts.join(' · ');
    }
  }

  /* ── Steps ── */
  function _updateStepIndicator(step) {
    cartStep = step;
    [1,2,3].forEach(n => {
      const el = document.getElementById('cartStep' + n + 'Ind');
      if (!el) return;
      el.classList.remove('active','done');
      if (n < step) el.classList.add('done');
      else if (n === step) el.classList.add('active');
    });
  }

  function cartNextStep() {
    if (cartStep === 1) {
      if (cartItems.size === 0) return;
      // Go to step 2
      document.getElementById('cartViewStep1').style.display = 'none';
      document.getElementById('cartViewStep2').style.display = 'block';
      document.getElementById('cartViewStep3').style.display = 'none';
      _renderOrderSummary();
      _updateStepIndicator(2);
      document.getElementById('cartNextLabel').textContent = 'Оформить заказ';
      document.getElementById('cartBackBtn').style.display = 'flex';
      document.getElementById('cartBody').scrollTop = 0;
    } else if (cartStep === 2) {
      // Validate form
      if (!_validateForm()) return;
      // Step 3 — confirm (no backend, just show confirmation)
      document.getElementById('cartViewStep1').style.display = 'none';
      document.getElementById('cartViewStep2').style.display = 'none';
      document.getElementById('cartViewStep3').style.display = 'block';
      _updateStepIndicator(3);
      // Generate fake order number
      document.getElementById('cartOrderNum').textContent = '#GULREZ-' + Math.floor(1000 + Math.random() * 9000);
      document.getElementById('cartNextBtn').style.display = 'none';
      document.getElementById('cartBackBtn').style.display = 'none';
      document.getElementById('cartFooter').classList.remove('visible');
      document.getElementById('cartBody').scrollTop = 0;
    }
  }

  function cartPrevStep() {
    document.getElementById('cartViewStep1').style.display = 'block';
    document.getElementById('cartViewStep2').style.display = 'none';
    document.getElementById('cartViewStep3').style.display = 'none';
    _updateStepIndicator(1);
    document.getElementById('cartNextLabel').textContent = 'Перейти к оформлению';
    document.getElementById('cartBackBtn').style.display = 'none';
    document.getElementById('cartFooter').classList.add('visible');
    document.getElementById('cartBody').scrollTop = 0;
  }

  /* ── Recipient toggle ── */
  function setRecipient(type) {
    cartRecipient = type;
    document.getElementById('recSelf').classList.toggle('active',  type === 'self');
    document.getElementById('recOther').classList.toggle('active', type === 'other');
    document.getElementById('formSelf').style.display  = type === 'self'  ? 'block' : 'none';
    document.getElementById('formOther').style.display = type === 'other' ? 'block' : 'none';
    // Clear invalid states on switch
    document.querySelectorAll('.cart-input').forEach(el => el.classList.remove('invalid'));
  }

  /* ── Order summary (mini) ── */
  function _renderOrderSummary() {
    const { sub, ext, delivery, total } = _calcTotal();
    const el = document.getElementById('cartOrderSummary');
    if (!el) return;
    let rows = '';
    cartItems.forEach(({ p, qty }, idx) => {
      const tp = _getTranslatedProduct(idx);
      const name = tp ? tp.title : p.title;
      rows += `<div class="cart-summary-row"><span>${name} × ${qty}</span><strong>${p.price * qty} TJS</strong></div>`;
    });
    Object.entries(extras).forEach(([k, e]) => {
      if (e.selected) rows += `<div class="cart-summary-row"><span>${e.name}${e.qty > 1 ? ' × ' + e.qty : ''}</span><strong>${e.price === 0 ? 'Бесплатно' : (e.price * e.qty + ' TJS')}</strong></div>`;
    });
    rows += `<div class="cart-summary-row"><span>Доставка</span><strong>${delivery} TJS</strong></div>`;
    rows += `<div class="cart-summary-row total"><span>Итого</span><span>${total} TJS</span></div>`;
    el.innerHTML = rows;
  }

  /* ── Validation ── */
  function _validateForm() {
    const fields = cartRecipient === 'self'
      ? ['selfName','selfPhone','selfAddress']
      : ['otherRecName','otherRecPhone','otherSenderPhone','otherAddress'];
    let ok = true;
    fields.forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      el.classList.remove('invalid','valid');
      if (!el.value.trim()) { el.classList.add('invalid'); ok = false; }
      else el.classList.add('valid');
    });
    if (!ok) {
      showToast('Заполните все обязательные поля');
      document.querySelector('.cart-input.invalid')?.focus();
    }
    return ok;
  }

  /* ── Swipe down to close cart (mobile) ── */
  (function() {
    const panel = document.getElementById('cartPanel');
    if (!panel) return;
    let startY = 0, dragging = false;
    panel.addEventListener('touchstart', e => {
      if (e.target.closest('.cart-body')) return;
      startY = e.touches[0].clientY; dragging = true;
      panel.style.transition = 'none';
    }, { passive: true });
    panel.addEventListener('touchmove', e => {
      if (!dragging) return;
      const dy = e.touches[0].clientY - startY;
      if (dy > 0) panel.style.transform = `translateY(${dy}px)`;
    }, { passive: true });
    panel.addEventListener('touchend', e => {
      if (!dragging) return; dragging = false;
      const dy = e.changedTouches[0].clientY - startY;
      panel.style.transition = '';
      if (dy > 110) { closeCart(); panel.style.transform = ''; }
      else panel.style.transform = '';
    });
  })();


  /* ══════════════════════════════════════════════════
     WISHLIST SYSTEM — full rewrite
  ══════════════════════════════════════════════════ */
  const wishlist = new Map(); // key: productIndex → {product, qty}

  /* ── helpers ── */
  function _getTranslatedProduct(index) {
    const lang = typeof getCurrentLang === 'function' ? getCurrentLang() : 'RU';
    const tp = (typeof GULREZ_LANG !== 'undefined' && GULREZ_LANG[lang])
      ? GULREZ_LANG[lang].products[index] : null;
    return tp;
  }

  /* ── Toggle like on product card ── */
  function toggleLike(btn) {
    const card = btn.closest('.product-card[data-product-index]');
    if (!card) return;
    const idx = parseInt(card.getAttribute('data-product-index'));
    const p   = products[idx];
    const isNowLiked = !btn.classList.contains('liked');

    btn.classList.toggle('liked', isNowLiked);

    if (isNowLiked) {
      wishlist.set(idx, { p, qty: 1 });
      _floatHearts(btn, 3);
      showToast(window._i18n_toastLiked || 'Добавлено в избранное ♡');
    } else {
      wishlist.delete(idx);
      showToast(window._i18n_modalUnlikedToast || 'Убрано из избранного');
    }

    _updateWishlistBadge();
    if (document.getElementById('wishlistPanel').classList.contains('open')) {
      _renderWishlistPanel();
    }
  }

  /* ── Modal like ── */
  function toggleModalLike(e) {
    e.stopPropagation();
    const btn = document.getElementById('modalLikeBtn');
    const idx = window._currentProductIndex;
    const isNowLiked = !btn.classList.contains('liked');

    btn.classList.toggle('liked', isNowLiked);

    if (idx !== null && idx !== undefined) {
      // Sync card on page
      const pageCard = document.querySelector(`.product-card[data-product-index="${idx}"]`);
      if (pageCard) {
        pageCard.querySelector('.like-btn')?.classList.toggle('liked', isNowLiked);
      }
      if (isNowLiked) {
        wishlist.set(idx, { p: products[idx], qty: 1 });
        _floatHearts(btn, 3);
      } else {
        wishlist.delete(idx);
      }
      _updateWishlistBadge();
    }

    const liked   = window._i18n_modalLikedToast   || 'Добавлено в избранное ♡';
    const unliked = window._i18n_modalUnlikedToast  || 'Убрано из избранного';
    showToast(isNowLiked ? liked : unliked);
  }

  /* ── Floating heart burst ── */
  function _floatHearts(btn, count) {
    const r = btn.getBoundingClientRect();
    const cx = r.left + r.width  / 2;
    const cy = r.top  + r.height / 2;
    const emojis = ['♡', '❤', '✿', '♡'];

    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        const h = document.createElement('span');
        h.className = 'wl-heart-particle';
        h.textContent = emojis[i % emojis.length];
        const angle  = -90 + (Math.random() - 0.5) * 110;  // mostly upward fan
        const dist   = 55 + Math.random() * 55;
        const rad    = angle * Math.PI / 180;
        const tx     = Math.cos(rad) * dist;
        const ty     = Math.sin(rad) * dist;
        const scale  = 0.8 + Math.random() * 0.7;
        h.style.cssText = `
          position:fixed; pointer-events:none; z-index:9999;
          left:${cx}px; top:${cy}px;
          font-size:${16 + Math.random()*10}px;
          color:var(--rose);
          transform: translate(-50%,-50%) scale(${scale});
          opacity: 1;
          transition: transform ${0.7 + Math.random()*0.4}s cubic-bezier(0.2,0.8,0.4,1),
                      opacity   ${0.6 + Math.random()*0.3}s ease ${0.25}s;
        `;
        document.body.appendChild(h);
        requestAnimationFrame(() => {
          h.style.transform = `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px)) scale(${scale * 1.1}) rotate(${(Math.random()-0.5)*30}deg)`;
          h.style.opacity   = '0';
        });
        setTimeout(() => h.remove(), 1200);
      }, i * 80);
    }
  }

  /* ── Badge on header heart icon ── */
  function _updateWishlistBadge() {
    const badge = document.getElementById('wishlistBadge');
    const count = wishlist.size;
    if (count > 0) {
      badge.textContent = count;
      badge.style.display = 'flex';
      badge.style.animation = 'none';
      requestAnimationFrame(() => { badge.style.animation = ''; });
    } else {
      badge.style.display = 'none';
    }
    const pill = document.getElementById('wishlistCountPill');
    if (pill) {
      pill.textContent = count;
      pill.classList.remove('bump');
      requestAnimationFrame(() => pill.classList.add('bump'));
    }
  }

  /* ── Open / Close panel ── */
  function openWishlist() {
    _renderWishlistPanel();
    document.getElementById('wishlistPanel').classList.add('open');
    document.getElementById('wishlistOverlay').classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closeWishlist() {
    document.getElementById('wishlistPanel').classList.remove('open');
    document.getElementById('wishlistOverlay').classList.remove('open');
    document.body.style.overflow = '';
  }

  /* ── Render panel ── */
  function _renderWishlistPanel() {
    const body   = document.getElementById('wishlistBody');
    const empty  = document.getElementById('wishlistEmpty');
    const footer = document.getElementById('wishlistFooter');
    const pill   = document.getElementById('wishlistCountPill');
    if (!body) return;

    pill.textContent = wishlist.size;

    if (wishlist.size === 0) {
      body.innerHTML = '';
      empty.classList.add('visible');
      footer.classList.remove('visible');
      return;
    }

    empty.classList.remove('visible');
    footer.classList.add('visible');

    // preserve existing cards for smooth QTY updates
    const existingCards = new Set(Array.from(body.querySelectorAll('.wl-card')).map(c => +c.dataset.wlIndex));
    const newKeys = new Set(wishlist.keys());

    // Remove cards no longer in wishlist
    existingCards.forEach(idx => {
      if (!newKeys.has(idx)) {
        const el = body.querySelector(`.wl-card[data-wl-index="${idx}"]`);
        if (el) { el.classList.add('removing'); setTimeout(() => el.remove(), 320); }
      }
    });

    let total = 0;
    wishlist.forEach(({ p, qty }, idx) => {
      total += p.price * qty;
      const tp    = _getTranslatedProduct(idx);
      const title = tp ? tp.title : p.title;
      const desc  = tp ? tp.desc  : p.desc;
      const tag   = tp ? tp.tag   : p.tag;

      let card = body.querySelector(`.wl-card[data-wl-index="${idx}"]`);

      if (!card) {
        // Create new card
        card = document.createElement('div');
        card.className = 'wl-card';
        card.dataset.wlIndex = idx;
        card.style.animationDelay = (Array.from(wishlist.keys()).indexOf(idx) * 0.06) + 's';
        body.appendChild(card);
      }

      card.innerHTML = `
        <div class="wl-img-wrap" onclick="closeWishlist(); setTimeout(()=>openModal(${idx}),120)">
          <img class="wl-img" src="${p.images[0]}" alt="${title}" loading="lazy">
          <span class="wl-img-tag" style="background:${p.tagBg}">${tag}</span>
        </div>
        <div class="wl-info">
          <div>
            <div class="wl-name" onclick="closeWishlist(); setTimeout(()=>openModal(${idx}),120)">${title}</div>
            <p class="wl-desc">${desc}</p>
          </div>
          <div class="wl-bottom">
            <div class="wl-price">${p.price * qty} <span>${p.currency}</span></div>
            <div class="wl-actions">
              <button class="wl-btn-cart" id="wlCartBtn${idx}" onclick="wlAddToCart(${idx})">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                     stroke-linecap="round" width="12" height="12">
                  <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/>
                  <line x1="3" y1="6" x2="21" y2="6"/>
                  <path d="M16 10a4 4 0 0 1-8 0"/>
                </svg>
                ${window._i18n_btnCart || 'В корзину'}
              </button>
              <button class="wl-btn-remove" onclick="wlRemove(${idx})" aria-label="Удалить">
                <svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2"
                     stroke-linecap="round" fill="none" width="13" height="13">
                  <line x1="18" y1="6" x2="6" y2="18"/>
                  <line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            </div>
          </div>
        </div>`;
    });

    // Footer total
    const note = document.getElementById('wlItemsNote');
    if (note) note.textContent = wishlist.size + ' ' + (wishlist.size === 1 ? 'товар' : 'товара');
    document.getElementById('wlFooterTotal').innerHTML = total + ' <span>TJS</span>';
  }

  /* ── Change qty in wishlist ── */
  function wlChangeQty(idx, delta) {
    const entry = wishlist.get(idx);
    if (!entry) return;
    const newQty = Math.max(1, entry.qty + delta);
    wishlist.set(idx, { ...entry, qty: newQty });

    // Update qty display and price inline without full re-render
    const qtyEl   = document.getElementById(`wlQty${idx}`);
    const priceEl = document.querySelector(`.wl-card[data-wl-index="${idx}"] .wl-price`);
    if (qtyEl)   qtyEl.textContent = newQty;
    if (priceEl) priceEl.innerHTML = `${entry.p.price * newQty} <span>${entry.p.currency}</span>`;

    // Update footer total
    let total = 0;
    wishlist.forEach(({ p, qty }) => total += p.price * qty);
    document.getElementById('wlFooterTotal').innerHTML = total + ' <span>TJS</span>';
    const note = document.getElementById('wlItemsNote');
    if (note) note.textContent = wishlist.size + ' ' + (wishlist.size === 1 ? 'товар' : 'товара');
  }

  /* ── Remove from wishlist ── */
  function wlRemove(idx) {
    wishlist.delete(idx);

    // Un-like card on page
    const pageCard = document.querySelector(`.product-card[data-product-index="${idx}"]`);
    if (pageCard) pageCard.querySelector('.like-btn')?.classList.remove('liked');

    // Animate out
    const wlCard = document.querySelector(`.wl-card[data-wl-index="${idx}"]`);
    if (wlCard) {
      wlCard.classList.add('removing');
      setTimeout(() => {
        _renderWishlistPanel();
        _updateWishlistBadge();
      }, 330);
    } else {
      _renderWishlistPanel();
      _updateWishlistBadge();
    }

    showToast(window._i18n_modalUnlikedToast || 'Убрано из избранного');
  }

  // wlAddToCart — defined in cart system above

  // addAllToCart — defined in cart system above

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      closeModal();
      closeWishlist();
      closeCart();
    }
  });

  /* ── Swipe down to close modal on mobile ── */
  (function() {
    const sheet = document.getElementById('modalSheet');
    if (!sheet) return;
    let startY = 0, isDragging = false, startTransform = 0;

    sheet.addEventListener('touchstart', e => {
      // Only from handle or top area
      if (e.target.closest('.modal-content')) return; // don't hijack scroll
      startY = e.touches[0].clientY;
      isDragging = true;
      startTransform = 0;
      sheet.style.transition = 'none';
    }, { passive: true });

    sheet.addEventListener('touchmove', e => {
      if (!isDragging) return;
      const dy = e.touches[0].clientY - startY;
      if (dy > 0) {
        sheet.style.transform = `translateY(${dy}px)`;
      }
    }, { passive: true });

    sheet.addEventListener('touchend', e => {
      if (!isDragging) return;
      isDragging = false;
      const dy = e.changedTouches[0].clientY - startY;
      sheet.style.transition = '';
      if (dy > 120) {
        closeModal();
      } else {
        sheet.style.transform = '';
      }
    });
  })();

  /* ── Swipe down to close wishlist panel on mobile ── */
  (function() {
    const panel = document.getElementById('wishlistPanel');
    if (!panel) return;
    let startY = 0, isDragging = false;

    panel.addEventListener('touchstart', e => {
      if (e.target.closest('.wishlist-body')) return;
      startY = e.touches[0].clientY;
      isDragging = true;
      panel.style.transition = 'none';
    }, { passive: true });

    panel.addEventListener('touchmove', e => {
      if (!isDragging) return;
      const dy = e.touches[0].clientY - startY;
      if (dy > 0) panel.style.transform = `translateY(${dy}px)`;
    }, { passive: true });

    panel.addEventListener('touchend', e => {
      if (!isDragging) return;
      isDragging = false;
      const dy = e.changedTouches[0].clientY - startY;
      panel.style.transition = '';
      if (dy > 100) {
        closeWishlist();
        panel.style.transform = '';
      } else {
        panel.style.transform = '';
      }
    });
  })();
  let toastTimer;
  function showToast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
  }

  /* ─── PRODUCT GALLERY ─── */
  function galleryGoTo(gallery, index) {
    const track = gallery.querySelector('.gallery-track');
    const dots = gallery.querySelectorAll('.gallery-dot');
    const counter = gallery.querySelector('.gallery-counter');
    const total = gallery.querySelectorAll('.gallery-slide').length;
    // clamp
    index = (index + total) % total;
    gallery.dataset.current = index;
    track.style.transform = `translateX(-${index * 100}%)`;
    dots.forEach((d, i) => d.classList.toggle('active', i === index));
    if (counter) counter.textContent = `${index + 1} / ${total}`;
  }

  function galleryPrev(btn, e) {
    if (e) e.stopPropagation();
    const gallery = btn.closest('.product-gallery');
    galleryGoTo(gallery, parseInt(gallery.dataset.current) - 1);
  }

  function galleryNext(btn, e) {
    if (e) e.stopPropagation();
    const gallery = btn.closest('.product-gallery');
    galleryGoTo(gallery, parseInt(gallery.dataset.current) + 1);
  }

  // Touch/swipe support for galleries
  document.querySelectorAll('.product-gallery').forEach(gallery => {
    let startX = 0;
    gallery.addEventListener('touchstart', e => { startX = e.touches[0].clientX; }, { passive: true });
    gallery.addEventListener('touchend', e => {
      const diff = startX - e.changedTouches[0].clientX;
      if (Math.abs(diff) > 40) {
        diff > 0 ? galleryGoTo(gallery, parseInt(gallery.dataset.current) + 1)
                 : galleryGoTo(gallery, parseInt(gallery.dataset.current) - 1);
      }
    });
  });
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('in-view');
        observer.unobserve(e.target);
      }
    });
  }, { threshold: 0.12 });

  document.querySelectorAll('.fade-up').forEach(el => observer.observe(el));

  /* ─── PRODUCT MODAL ─── */
  const products = [
    {
      tag: 'Хит', tagBg: 'var(--rose)',
      title: 'Красные тюльпаны',
      desc: '15 бархатных красных тюльпанов с зеленью — классика весны',
      price: 20, currency: 'TJS', likes: 47,
      images: [
        'images/5.jpg',
        'images/6.jpg',
        'images/7.jpg'
      ],
      info: [
        { icon: '🌸', label: 'Состав', value: '15 тюльпанов' },
        { icon: '📐', label: 'Размер', value: '30 × 55 см' },
        { icon: '🎨', label: 'Цвет', value: 'Красный' },
        { icon: '⏱️', label: 'Свежесть', value: '7+ дней' }
      ]
    },
    {
      tag: 'Новинка', tagBg: '#7a8f6e',
      title: "Happy Women's Day",
      desc: 'Нежный букет из роз, матиол и эвкалипта — признание без слов',
      price: 230, currency: 'TJS', likes: 128,
      images: [
        'images/8.jpg',
        'images/9.jpg',
        'images/10.jpg'
      ],
      info: [
        { icon: '🌹', label: 'Состав', value: 'Розы, матиолы' },
        { icon: '📐', label: 'Размер', value: '35 × 60 см' },
        { icon: '🎨', label: 'Цвет', value: 'Пастель' },
        { icon: '⏱️', label: 'Свежесть', value: '7+ дней' }
      ]
    },
    {
      tag: 'Топ', tagBg: '#9b7bb8',
      title: 'Пион & Фрезия',
      desc: 'Пышные пионы с веточками фрезии — аромат и роскошь в одном букете',
      price: 410, currency: 'TJS', likes: 93,
      images: [
        'images/11.jpg',
        'images/12.jpg',
        'images/13.jpg'
      ],
      info: [
        { icon: '🌸', label: 'Состав', value: 'Пионы, фрезия' },
        { icon: '📐', label: 'Размер', value: '40 × 65 см' },
        { icon: '🎨', label: 'Цвет', value: 'Розовый' },
        { icon: '⏱️', label: 'Свежесть', value: '5+ дней' }
      ]
    },
    {
      tag: 'Premium', tagBg: 'var(--bark)',
      title: 'Grand Rose Bouquet',
      desc: '51 роза в авторской упаковке — подарок, который не забудут никогда',
      price: 610, currency: 'TJS', likes: 215,
      images: [
        'images/14.jpg',
        'images/15.jpg',
        'images/16.jpg'
      ],
      info: [
        { icon: '🌹', label: 'Состав', value: '51 роза' },
        { icon: '📐', label: 'Размер', value: '50 × 75 см' },
        { icon: '🎨', label: 'Цвет', value: 'Красный' },
        { icon: '⏱️', label: 'Свежесть', value: '7+ дней' }
      ]
    },
    {
      tag: 'Свежий', tagBg: '#7a8f6e',
      title: 'Белые хризантемы',
      desc: 'Нежный букет из 20 белоснежных хризантем — символ чистоты и искренности',
      price: 180, currency: 'TJS', likes: 62,
      images: [
        'images/17.jpg',
        'images/18.jpg',
        'images/17a.jpg'
      ],
      info: [
        { icon: '🌼', label: 'Состав', value: '20 хризантем' },
        { icon: '📐', label: 'Размер', value: '30 × 50 см' },
        { icon: '🎨', label: 'Цвет', value: 'Белый' },
        { icon: '⏱️', label: 'Свежесть', value: '10+ дней' }
      ]
    },
    {
      tag: 'Топ', tagBg: '#9b7bb8',
      title: 'Лавандовый сон',
      desc: 'Букет из лаванды и эустомы — романтика в каждом стебле, аромат на весь день',
      price: 270, currency: 'TJS', likes: 84,
      images: [
        'images/19.jpg',
        'images/20.jpg',
        'images/19a.jpg'
      ],
      info: [
        { icon: '💜', label: 'Состав', value: 'Лаванда, эустома' },
        { icon: '📐', label: 'Размер', value: '35 × 55 см' },
        { icon: '🎨', label: 'Цвет', value: 'Лавандовый' },
        { icon: '⏱️', label: 'Свежесть', value: '7+ дней' }
      ]
    },
    {
      tag: 'Лето', tagBg: '#d4a84b',
      title: 'Солнечные подсолнухи',
      desc: '15 ярких подсолнухов с зеленью — заряд позитива и летнего настроения',
      price: 150, currency: 'TJS', likes: 57,
      images: [
        'images/21.jpg',
        'images/22.jpg',
        'images/21a.jpg'
      ],
      info: [
        { icon: '🌻', label: 'Состав', value: '15 подсолнухов' },
        { icon: '📐', label: 'Размер', value: '35 × 60 см' },
        { icon: '🎨', label: 'Цвет', value: 'Жёлтый' },
        { icon: '⏱️', label: 'Свежесть', value: '7+ дней' }
      ]
    },
    {
      tag: 'Хит', tagBg: 'var(--rose)',
      title: 'Пастельный микс',
      desc: 'Нежный микс из роз, ранункулюсов и альстромерий в пастельных тонах',
      price: 320, currency: 'TJS', likes: 103,
      images: [
        'images/23.jpg',
        'images/24.jpg',
        'images/23a.jpg'
      ],
      info: [
        { icon: '🌸', label: 'Состав', value: 'Розы, ранункулюсы' },
        { icon: '📐', label: 'Размер', value: '40 × 60 см' },
        { icon: '🎨', label: 'Цвет', value: 'Пастель' },
        { icon: '⏱️', label: 'Свежесть', value: '6+ дней' }
      ]
    },
    {
      tag: 'Premium', tagBg: 'var(--bark)',
      title: 'Королевская орхидея',
      desc: 'Элегантная орхидея фаленопсис в керамическом горшке — роскошь на долгие месяцы',
      price: 490, currency: 'TJS', likes: 139,
      images: [
        'images/25.jpg',
        'images/26.jpg',
        'images/25a.jpg'
      ],
      info: [
        { icon: '🌺', label: 'Состав', value: 'Орхидея фаленопсис' },
        { icon: '📐', label: 'Размер', value: '25 × 60 см' },
        { icon: '🎨', label: 'Цвет', value: 'Белый / розовый' },
        { icon: '⏱️', label: 'Свежесть', value: '2+ месяца' }
      ]
    }
  ];

  let modalQty = 1;
  let currentProduct = null;

  function openModal(index) {
    const p = products[index];
    currentProduct = p;
    window._currentProductIndex = index;
    modalQty = 1;

    // Use translated product data if available
    const lang = typeof getCurrentLang === 'function' ? getCurrentLang() : 'RU';
    const tProducts = (typeof GULREZ_LANG !== 'undefined' && GULREZ_LANG[lang]) ? GULREZ_LANG[lang].products : null;
    const tp = tProducts ? tProducts[index] : null;

    const tagEl = document.getElementById('modalTag');
    tagEl.textContent = (tp ? tp.tag : p.tag);
    tagEl.style.background = p.tagBg;

    document.getElementById('modalTitle').textContent = tp ? tp.title : p.title;
    document.getElementById('modalDesc').textContent  = tp ? tp.desc  : p.desc;
    document.getElementById('modalQty').textContent = 1;
    document.getElementById('modalPriceBtn').textContent = p.price + ' ' + p.currency;
    document.getElementById('modalLikes').innerHTML = '<strong>' + p.likes + '</strong>\u00a0' + (window._i18n_modalLikes || 'человек добавили в избранное');
    document.getElementById('modalLikeBtn').classList.remove('liked');

    const mainImg = document.getElementById('modalMainImg');
    mainImg.src = p.images[0];
    mainImg.alt = p.title;

    const thumbsEl = document.getElementById('modalThumbs');
    thumbsEl.innerHTML = p.images.map((src, i) =>
      '<div class="modal-thumb ' + (i === 0 ? 'active' : '') + '" onclick="switchModalImg(' + i + ', this)">' +
      '<img src="' + src + '" alt="' + p.title + ' ' + (i+1) + '" loading="lazy"></div>'
    ).join('');

    const gridEl = document.getElementById('modalInfoGrid');
    const infoData = p.info.map((orig, i) => ({
      icon:  orig.icon,
      label: (tp && tp.info && tp.info[i]) ? tp.info[i].label : orig.label,
      value: (tp && tp.info && tp.info[i]) ? tp.info[i].value : orig.value,
    }));
    gridEl.innerHTML = infoData.map(item =>
      '<div class="modal-info-card"><span class="modal-info-icon">' + item.icon + '</span>' +
      '<div><span class="modal-info-label">' + item.label + '</span>' +
      '<span class="modal-info-value">' + item.value + '</span></div></div>'
    ).join('');

    document.getElementById('productModal').classList.add('open');
    document.body.style.overflow = 'hidden';
    // Sync like button state with wishlist
    const modalLikeBtn = document.getElementById('modalLikeBtn');
    if (wishlist.has(index)) {
      modalLikeBtn.classList.add('liked');
    } else {
      modalLikeBtn.classList.remove('liked');
    }
    // Scroll sheet to top
    document.getElementById('modalSheet').scrollTop = 0;
  }

  function closeModal() {
    document.getElementById('productModal').classList.remove('open');
    document.body.style.overflow = '';
    window._currentProductIndex = null;
  }

  function handleModalOverlayClick(e) {
    if (e.target === document.getElementById('productModal')) closeModal();
  }

  function switchModalImg(index, thumbEl) {
    if (!currentProduct) return;
    document.getElementById('modalMainImg').src = currentProduct.images[index];
    document.querySelectorAll('.modal-thumb').forEach((t, i) => t.classList.toggle('active', i === index));
  }

  function changeQty(delta) {
    modalQty = Math.max(1, modalQty + delta);
    document.getElementById('modalQty').textContent = modalQty;
    if (currentProduct) {
      document.getElementById('modalPriceBtn').textContent = (currentProduct.price * modalQty) + ' ' + currentProduct.currency;
    }
  }

  // modalAddToCart — defined in cart system above

  /* end */
