// وزن — متجر الموقع: الأسعار، السلة، الدفع بـ PayPal (عبر لوحة الإدارة) والأكواد فوراً، ونافذة اختيار اللغة.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const TR = document.documentElement.lang === 'tr';
  const PANEL = window.WAZN_PANEL || 'https://wazn-panel.wazn.workers.dev';
  const WA = '963968037609';
  const store = {
    get(k, d) {
      try {
        const v = localStorage.getItem(k);
        return v == null ? d : JSON.parse(v);
      } catch {
        return d;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem(k, JSON.stringify(v));
      } catch {}
    },
  };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const T = (ar, tr) => (TR ? tr : ar);

  // ───────── نافذة اختيار اللغة (أول زيارة) ─────────
  const HOME = /^\/(index\.html)?$|^\/tr\/(index\.html)?$/.test(location.pathname);
  const lang = store.get('wazn.siteLang', null);
  $$('a[href="tr/"], a[href="index.html"][lang="ar"], a[hreflang="ar"]').forEach((a) =>
    a.addEventListener('click', () => store.set('wazn.siteLang', a.getAttribute('href') === 'tr/' ? 'tr' : 'ar')),
  );
  if (HOME && lang && lang !== (TR ? 'tr' : 'ar') && !location.hash) {
    location.replace(lang === 'tr' ? 'tr/' : 'index.html');
    return;
  }
  if (HOME && !lang && typeof HTMLDialogElement === 'function' && !/bot|crawl|spider|lighthouse/i.test(navigator.userAgent)) {
    const d = document.createElement('dialog');
    d.className = 'dl-pick lang-pick';
    d.innerHTML =
      '<form method="dialog">' +
      '<img src="assets/img/logo-256.png" alt="" width="56" height="56" />' +
      '<h3>اختار اللغة · Dil seçin</h3>' +
      '<button class="dl-opt" value="ar" lang="ar" dir="rtl"><b>العربية</b><small>وزن للمحاسبة وإدارة المحلات</small></button>' +
      '<button class="dl-opt" value="tr" lang="tr" dir="ltr"><b>Türkçe</b><small>Wazn muhasebe ve mağaza yönetimi</small></button>' +
      '</form>';
    document.body.append(d);
    d.addEventListener('close', () => {
      const v = d.returnValue === 'tr' || d.returnValue === 'ar' ? d.returnValue : TR ? 'tr' : 'ar';
      store.set('wazn.siteLang', v);
      if (v !== (TR ? 'tr' : 'ar')) location.href = v === 'tr' ? 'tr/' : 'index.html';
    });
    d.showModal();
  }

  // ───────── المتجر ─────────
  // موقّف حالياً بطلب صاحب المشروع (الأسعار والشراء انشالوا من الرئيسية). للتشغيل: true + رجّع قسم #pricing تبع المتجر
  const SHOP_ON = false;
  if (!SHOP_ON) return;
  const shop = $('[data-shop]') || document.createElement('div');
  const PLANS = ['monthly', 'quarterly', 'semiannual', 'annual', 'lifetime'];
  const PLAN = {
    monthly: T('شهر', '1 ay'),
    quarterly: T('3 أشهر', '3 ay'),
    semiannual: T('6 أشهر', '6 ay'),
    annual: T('سنة', '1 yıl'),
    lifetime: T('دائم', 'Ömür boyu'),
  };
  const PER = { monthly: 1, quarterly: 3, semiannual: 6, annual: 12 };
  const PROD = {
    pc: T('وزن للكمبيوتر (جهازين)', 'Wazn Bilgisayar (2 cihaz)'),
    mobile: T('وزن للجوال', 'Wazn Telefon'),
    cloud: T('الاتصال عن بعد', 'Uzaktan bağlantı'),
  };
  // نفس أسعار اللوحة (admin/shop-core.ts)؛ اللوحة بتحسب السعر الحقيقي وقت الدفع
  let PRICES = {
    pc: { monthly: 1499, quarterly: 3499, semiannual: 5499, annual: 7500, lifetime: 11500 },
    mobile: { monthly: 899, quarterly: 2299, semiannual: 3999, annual: 5999, lifetime: 8999 },
    cloud: { monthly: 499, quarterly: 1299, semiannual: 2299, annual: 3999, lifetime: 7900 },
  };
  const usd = (c) => '$' + (c / 100).toFixed(2).replace(/\.00$/, '');
  let cfg = null; // {ready, clientId, catalog}
  let product = 'pc';
  let cart = store.get('wazn.cart', []).filter((l) => PRICES[l.product] && PLANS.includes(l.plan));
  const save = () => store.set('wazn.cart', cart);

  const plansBox = $('[data-plans]', shop);
  const renderPlans = () => {
    if (!plansBox) return;
    const monthly = PRICES[product].monthly;
    plansBox.innerHTML = PLANS.map((p) => {
      const c = PRICES[product][p];
      const save = PER[p] > 1 ? Math.round((1 - c / (monthly * PER[p])) * 100) : 0;
      const sub = p === 'lifetime' ? T('مرة وحدة وبيضل معك', 'Tek ödeme, sonsuza kadar') : PER[p] > 1 ? usd(Math.round(c / PER[p])) + T(' بالشهر', ' / ay') : T('بتجدد كل شهر', 'Aylık yenileme');
      return (
        `<div class="plan${p === 'annual' ? ' pop' : ''}">` +
        (p === 'annual' ? `<span class="badge">${T('الأكتر طلباً', 'En çok tercih')}</span>` : '') +
        `<h3>${PLAN[p]}</h3><div class="price">${usd(c)}</div><small>${sub}</small>` +
        (save > 0 ? `<span class="save">${T('وفّر', 'Tasarruf')} ${save}%</span>` : '<span class="save"></span>') +
        `<button type="button" class="btn ${p === 'annual' ? 'primary' : 'ghost'}" data-add="${p}"><svg aria-hidden="true"><use href="assets/img/icons.svg#shopping-cart"/></svg>${T('أضف للسلة', 'Sepete ekle')}</button>` +
        '</div>'
      );
    }).join('');
  };
  $$('.shop-tabs button', shop).forEach((b) =>
    b.addEventListener('click', () => {
      product = b.dataset.product;
      $$('.shop-tabs button', shop).forEach((x) => x.classList.toggle('on', x === b));
      $$('[data-desc]', shop).forEach((x) => (x.hidden = x.dataset.desc !== product));
      renderPlans();
    }),
  );
  plansBox?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-add]');
    if (!b) return;
    add(product, b.dataset.add);
    toast(`${T('انضاف للسلة', 'Sepete eklendi')}: ${PROD[product]} — ${PLAN[b.dataset.add]}`);
  });
  renderPlans();

  const add = (p, plan) => {
    const l = cart.find((x) => x.product === p && x.plan === plan && !x.forCode);
    if (l) l.qty = Math.min(20, l.qty + 1);
    else cart.push({ product: p, plan, qty: 1 });
    save();
    badge();
  };

  // زر السلة العايم
  const fab = document.createElement('button');
  fab.type = 'button';
  fab.className = 'cart-fab';
  fab.setAttribute('aria-label', T('السلة', 'Sepet'));
  fab.innerHTML = '<svg aria-hidden="true"><use href="assets/img/icons.svg#shopping-cart"/></svg><b></b>';
  document.body.append(fab);
  const badge = () => {
    const n = cart.reduce((s, l) => s + l.qty, 0);
    $('b', fab).textContent = n;
    fab.hidden = !n && !store.get('wazn.orders', []).length;
  };
  badge();

  let tm;
  const toast = (msg) => {
    let t = $('.shop-toast');
    if (!t) {
      t = document.createElement('div');
      t.className = 'shop-toast';
      t.setAttribute('role', 'status');
      document.body.append(t);
    }
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(tm);
    tm = setTimeout(() => t.classList.remove('on'), 2200);
  };

  // ───────── نافذة السلة ─────────
  const dlg = document.createElement('dialog');
  dlg.className = 'cart';
  document.body.append(dlg);
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) dlg.close();
  });
  fab.addEventListener('click', () => open());

  const total = () => cart.reduce((s, l) => s + PRICES[l.product][l.plan] * l.qty, 0);
  // الاتصال عن بعد بدون كود لازم يكون معه رخص كمبيوتر بنفس السلة
  const cloudProblem = () => {
    const free = cart.filter((l) => l.product === 'cloud' && !l.forCode).reduce((s, l) => s + l.qty, 0);
    const pcs = cart.filter((l) => l.product === 'pc').reduce((s, l) => s + l.qty, 0);
    return free > pcs;
  };
  const buyer = store.get('wazn.buyer', { name: '', phone: '', email: '' });

  const head = (title) => `<div class="cart-head"><h3>${title}</h3><button type="button" class="dl-x" data-close aria-label="${T('إغلاق', 'Kapat')}">×</button></div>`;

  const open = async () => {
    renderCart();
    if (!dlg.open) dlg.showModal();
    if (!cfg) {
      try {
        const r = await fetch(PANEL + '/api/shop/config', { cache: 'no-store' });
        cfg = await r.json();
        if (cfg.catalog) for (const p of cfg.catalog.products) for (const x of p.plans) if (PRICES[p.id]) PRICES[p.id][x.plan] = x.price;
      } catch {
        cfg = { ready: false };
      }
      renderPlans();
      if (dlg.open && !$('.cart-done', dlg)) renderCart();
    }
  };

  const waText = () =>
    encodeURIComponent(
      T('مرحبا، بدي اشتري:\n', 'Merhaba, satın almak istiyorum:\n') +
        cart.map((l) => `- ${PROD[l.product]} — ${PLAN[l.plan]} × ${l.qty}${l.forCode ? ` (${l.forCode})` : ''}`).join('\n') +
        `\n${T('المجموع', 'Toplam')}: ${usd(total())}`,
    );

  const renderCart = () => {
    const orders = store.get('wazn.orders', []);
    if (!cart.length) {
      dlg.innerHTML =
        '<div class="cart-body">' +
        head(T('السلة', 'Sepet')) +
        `<p class="cart-empty">${T('السلة فاضية. اختار المدة من «اشتري وفعّل فوراً» وكبّس «أضف للسلة».', 'Sepet boş. Süreyi seçip «Sepete ekle»ye basın.')}</p>` +
        `<a class="btn primary" href="${TR ? 'tr/' : 'index.html'}#pricing" data-close>${T('شوف الأسعار', 'Fiyatlar')}</a>` +
        (orders.length ? `<button type="button" class="link" data-orders>${T('طلباتي السابقة', 'Önceki siparişlerim')} (${orders.length})</button>` : '') +
        '</div>';
      return;
    }
    const bad = cloudProblem();
    dlg.innerHTML =
      '<div class="cart-body">' +
      head(T('السلة', 'Sepet')) +
      '<ul class="cart-lines">' +
      cart
        .map(
          (l, i) =>
            `<li><div class="cl-name"><b>${PROD[l.product]}</b><small>${PLAN[l.plan]} · ${usd(PRICES[l.product][l.plan])}</small></div>` +
            `<div class="qty"><button type="button" data-dec="${i}" aria-label="-">−</button><span>${l.qty}</span><button type="button" data-inc="${i}" aria-label="+">+</button></div>` +
            `<b class="cl-total">${usd(PRICES[l.product][l.plan] * l.qty)}</b>` +
            `<button type="button" class="cl-x" data-del="${i}" aria-label="${T('حذف', 'Sil')}">×</button>` +
            (l.product === 'cloud'
              ? `<label class="cl-code">${T('كود تفعيل وزن تبعك (إذا البرنامج مفعّل عندك)', 'Mevcut Wazn etkinleştirme kodunuz (varsa)')}<input dir="ltr" data-code="${i}" value="${esc(l.forCode || '')}" placeholder="XXXX-XXXX-XXXX-XXXX" maxlength="19" autocomplete="off" /></label>`
              : '') +
            '</li>',
        )
        .join('') +
      '</ul>' +
      (bad ? `<p class="cart-warn">${T('الاتصال عن بعد بيشتغل فوق رخصة الكمبيوتر: اكتب كود التفعيل تبعك، أو ضيف رخصة كمبيوتر للسلة.', 'Uzaktan bağlantı bir bilgisayar lisansı gerektirir: etkinleştirme kodunuzu yazın veya sepete bilgisayar lisansı ekleyin.')}</p>` : '') +
      `<div class="cart-sum"><span>${T('المجموع', 'Toplam')}</span><b>${usd(total())}</b></div>` +
      '<form class="buyer" autocomplete="on">' +
      `<label>${T('الاسم أو اسم المحل', 'Ad veya mağaza adı')}<input name="name" required minlength="2" maxlength="80" value="${esc(buyer.name)}" /></label>` +
      `<label>${T('رقم الواتساب', 'WhatsApp numarası')}<input name="phone" dir="ltr" type="tel" required pattern="[+0-9 ()\\-]{7,30}" value="${esc(buyer.phone)}" placeholder="+963 9xx xxx xxx" /></label>` +
      `<label>${T('الإيميل (اختياري)', 'E-posta (isteğe bağlı)')}<input name="email" dir="ltr" type="email" maxlength="120" value="${esc(buyer.email)}" /></label>` +
      '</form>' +
      '<p class="cart-err" role="alert" hidden></p>' +
      '<div class="pay-box" data-pay></div>' +
      `<p class="cart-note">${T('بعد الدفع بيطلعلك كود التفعيل هون فوراً، وبتلاقيه كمان بـ «طلباتي». بتقدر تدفع بفيزا أو ماستركارد بدون حساب PayPal، والدفع آمن عن طريق PayPal.', 'Ödemeden sonra etkinleştirme kodunuz burada hemen görünür, «Siparişlerim»de de bulunur. PayPal hesabı olmadan Visa veya Mastercard ile ödeyebilirsiniz; ödeme PayPal üzerinden güvenlidir.')}</p>` +
      (orders.length ? `<button type="button" class="link" data-orders>${T('طلباتي السابقة', 'Önceki siparişlerim')} (${orders.length})</button>` : '') +
      '</div>';
    renderPay(bad);
  };

  const readBuyer = () => {
    const f = $('form.buyer', dlg);
    const b = { name: f.name.value.trim(), phone: f.phone.value.trim(), email: f.email.value.trim() };
    Object.assign(buyer, b);
    store.set('wazn.buyer', buyer);
    if (!f.reportValidity()) throw new Error(T('كمّل اسمك ورقم الواتساب', 'Adınızı ve WhatsApp numaranızı yazın'));
    return b;
  };
  const showErr = (m) => {
    const p = $('.cart-err', dlg);
    if (!p) return;
    p.textContent = m || '';
    p.hidden = !m;
  };

  const post = async (path, body) => {
    const r = await fetch(PANEL + '/api/shop/' + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || T('صار خطأ بالاتصال، جرّب كمان مرة', 'Bağlantı hatası, tekrar deneyin'));
    return j;
  };

  let sdk = null;
  const loadSdk = (clientId) =>
    (sdk ??= new Promise((ok, bad) => {
      const s = document.createElement('script');
      s.src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(clientId)}&currency=USD&intent=capture&components=buttons&enable-funding=card${TR ? '&locale=tr_TR' : ''}`;
      s.onload = () => ok(window.paypal);
      s.onerror = () => {
        sdk = null;
        bad(new Error('sdk'));
      };
      document.head.append(s);
    }));

  const renderPay = async (bad) => {
    const box = $('[data-pay]', dlg);
    const wa = `<a class="btn wa" href="https://wa.me/${WA}?text=${waText()}" rel="noopener"><svg aria-hidden="true"><use href="assets/img/icons.svg#message-circle"/></svg>${T('اطلب عالواتساب', 'WhatsApp ile sipariş')}</a>`;
    if (bad) {
      box.innerHTML = '';
      return;
    }
    if (!cfg) {
      box.innerHTML = `<p class="cart-loading">${T('لحظة...', 'Bir saniye...')}</p>`;
      return;
    }
    if (!cfg.ready || !cfg.clientId) {
      box.innerHTML = `<p class="cart-note">${T('الدفع الإلكتروني رح يشتغل قريباً. هلق ابعتلنا الطلب عالواتساب ومنفعّلك فوراً.', 'Online ödeme yakında. Şimdilik siparişi WhatsApp ile gönderin, hemen etkinleştirelim.')}</p>${wa}`;
      return;
    }
    box.innerHTML =
      `<p class="pay-h">${T('ادفع ببطاقتك', 'Kartınızla ödeyin')} <span class="paycards"><i class="visa">VISA</i><i class="mc"><b></b><b></b></i></span></p><div class="pp" data-card></div>` +
      `<p class="pay-or">${T('أو بحساب PayPal', 'veya PayPal hesabıyla')}</p><div class="pp" data-pp></div>${cfg.mode === 'sandbox' ? '<p class="cart-note">(Sandbox)</p>' : ''}`;
    let paypal;
    try {
      paypal = await loadSdk(cfg.clientId);
    } catch {
      box.innerHTML = `<p class="cart-warn">${T('ما قدرنا نفتح PayPal. جرّب تحدّث الصفحة، أو اطلب عالواتساب.', 'PayPal açılamadı. Sayfayı yenileyin veya WhatsApp ile sipariş verin.')}</p>${wa}`;
      return;
    }
    const pp = $('[data-pp]', dlg);
    if (!pp || !paypal) return;
    let token = '';
    const opts = {
        onClick: (_d, actions) => {
          showErr('');
          try {
            readBuyer();
            return actions.resolve();
          } catch (e) {
            showErr(e.message);
            return actions.reject();
          }
        },
        createOrder: async () => {
          try {
            const r = await post('order', { items: cart, buyer: readBuyer() });
            token = r.token;
            const orders = store.get('wazn.orders', []);
            orders.unshift({ id: r.id, token: r.token, at: Date.now(), paid: false });
            store.set('wazn.orders', orders.slice(0, 30));
            return r.id;
          } catch (e) {
            showErr(e.message);
            throw e;
          }
        },
        onApprove: async (data) => {
          $('[data-pay]', dlg).innerHTML = `<p class="cart-loading">${T('عم نأكد الدفع ونجهّز الأكواد...', 'Ödeme onaylanıyor, kodlar hazırlanıyor...')}</p>`;
          try {
            const o = await post('capture', { id: data.orderID });
            markPaid(o.id);
            cart = [];
            save();
            badge();
            done(o);
          } catch (e) {
            renderCart();
            showErr(e.message + ' ' + T(`(رقم الطلب: ${data.orderID})`, `(Sipariş no: ${data.orderID})`));
          }
        },
        onError: () => showErr(T('صار خطأ بالدفع. ما انسحب منك شي، جرّب كمان مرة.', 'Ödeme hatası. Ücret alınmadı, tekrar deneyin.')),
    };
    // فيزا وماستركارد بدون حساب PayPal (زر البطاقة)، وتحته زر PayPal
    const F = paypal.FUNDING || {};
    const card = F.CARD && paypal.Buttons({ ...opts, fundingSource: F.CARD, style: { layout: 'vertical', shape: 'rect', color: 'black', height: 48 } });
    if (card && (!card.isEligible || card.isEligible())) card.render($('[data-card]', dlg)).catch(() => {});
    else {
      $('.pay-h', dlg)?.remove();
      $('.pay-or', dlg)?.remove();
    }
    const btn = paypal.Buttons({ ...opts, ...(F.PAYPAL ? { fundingSource: F.PAYPAL } : {}), style: { layout: 'vertical', shape: 'rect', label: 'pay', height: 45 } });
    btn.render(pp).catch(() => {});
    void token;
  };

  const markPaid = (id) => {
    const orders = store.get('wazn.orders', []);
    const o = orders.find((x) => x.id === id);
    if (o) o.paid = true;
    store.set('wazn.orders', orders);
  };

  // ───────── الأكواد بعد الدفع ─────────
  const orderHtml = (o) => {
    const r = o.result || { codes: [], cloud: [] };
    return (
      `<div class="order-card"><div class="oc-head"><b>${T('طلب', 'Sipariş')} ${esc(o.id)}</b><span>${esc(o.total)}$ · ${o.paidAt ? new Date(o.paidAt).toLocaleDateString(TR ? 'tr-TR' : 'ar-SY') : ''}</span></div>` +
      (o.status !== 'paid' ? `<p class="cart-warn">${T('هالطلب لسا ما اندفع.', 'Bu sipariş henüz ödenmedi.')}</p>` : '') +
      r.codes
        .map(
          (c) =>
            `<div class="code-row"><div><small>${PROD[c.product] || esc(c.product)} — ${PLAN[c.plan] || esc(c.plan)}${c.cloud ? ' + ' + PROD.cloud + ' (' + (PLAN[c.cloud] || c.cloud) + ')' : ''}</small><code dir="ltr">${esc(c.code)}</code></div><button type="button" class="btn sm" data-copy="${esc(c.code)}"><svg aria-hidden="true"><use href="assets/img/icons.svg#copy"/></svg>${T('نسخ', 'Kopyala')}</button></div>`,
        )
        .join('') +
      r.cloud
        .map(
          (c) =>
            `<div class="code-row"><div><small>${PROD.cloud} — ${PLAN[c.plan] || esc(c.plan)}</small><span dir="ltr">${esc(c.code)}</span> ${
              c.error ? `<em class="bad">${T('ما انطبّق، تواصل معنا', 'Uygulanamadı, bize yazın')}</em>` : c.pending ? `<em>${T('بينفتح أول ما يتفعّل الكود', 'Kod etkinleşince açılır')}</em>` : `<em class="ok">${T('انفتح ✓', 'Açıldı ✓')}${c.until ? ' ' + T('لحد', '') + ' ' + esc(c.until.slice(0, 10)) : ''}</em>`
            }</div></div>`,
        )
        .join('') +
      '</div>'
    );
  };
  const how = () =>
    `<ol class="how">${T(
      '<li>نزّل وزن من زر «تحميل» فوق ونصّبه (أو تطبيق الجوال).</li><li>بشاشة التفعيل («اشتريت؟ اكتب كود التفعيل») الصق الكود. وإذا البرنامج شغّال عندك: الإعدادات ← الترخيص.</li><li>كل كود كمبيوتر بيشتغل على جهازين. كود الجوال للجوال بس.</li><li>الاتصال عن بعد بيتفعّل لحالو مع الكود؛ من الإعدادات ← الاتصال عن بعد.</li>',
      '<li>Yukarıdaki «İndir» düğmesiyle Wazn\'ı indirip kurun (veya mobil uygulamayı).</li><li>Etkinleştirme ekranında kodu yapıştırın. Program zaten açıksa: Ayarlar → Lisans.</li><li>Her bilgisayar kodu iki cihazda çalışır. Telefon kodu yalnızca telefon içindir.</li><li>Uzaktan bağlantı kodla birlikte açılır; Ayarlar → Uzaktan bağlantı.</li>',
    )}</ol>`;
  const done = (o) => {
    dlg.innerHTML =
      '<div class="cart-body cart-done">' +
      head(T('تم الدفع ✓ هي أكوادك', 'Ödeme tamam ✓ Kodlarınız')) +
      `<p class="cart-note">${T('انسخ الأكواد واحفظها. بتلاقيها كمان بـ «طلباتي» من هالجهاز، وإذا ضاعت راسلنا برقم الطلب.', 'Kodları kopyalayıp saklayın. Bu cihazda «Siparişlerim»de de bulunur; kaybolursa sipariş numarasıyla bize yazın.')}</p>` +
      orderHtml(o) +
      how() +
      `<a class="btn wa" href="https://wa.me/${WA}?text=${encodeURIComponent(T('مرحبا، دفعت طلب رقم ', 'Merhaba, ödediğim sipariş no: ') + o.id)}" rel="noopener">${T('بدك مساعدة بالتفعيل؟ راسلنا', 'Etkinleştirmede yardım mı? Yazın')}</a>` +
      '</div>';
    if (!dlg.open) dlg.showModal();
  };

  const showOrders = async () => {
    const orders = store.get('wazn.orders', []);
    dlg.innerHTML = '<div class="cart-body">' + head(T('طلباتي', 'Siparişlerim')) + `<p class="cart-loading">${T('لحظة...', 'Bir saniye...')}</p></div>`;
    const views = [];
    for (const x of orders.slice(0, 10)) {
      try {
        views.push(await post('lookup', { id: x.id, token: x.token }));
      } catch {}
    }
    const paid = views.filter((v) => v.status === 'paid');
    dlg.innerHTML =
      '<div class="cart-body">' +
      head(T('طلباتي', 'Siparişlerim')) +
      (paid.length ? paid.map(orderHtml).join('') + how() : `<p class="cart-empty">${T('ما في طلبات مدفوعة على هالجهاز.', 'Bu cihazda ödenmiş sipariş yok.')}</p>`) +
      (cart.length ? `<button type="button" class="link" data-back>${T('رجوع للسلة', 'Sepete dön')}</button>` : '') +
      '</div>';
  };

  dlg.addEventListener('click', async (e) => {
    const t = e.target.closest('button, a');
    if (!t) return;
    if (t.hasAttribute('data-close')) return dlg.close();
    if (t.hasAttribute('data-orders')) return showOrders();
    if (t.hasAttribute('data-back')) return renderCart();
    if (t.dataset.copy) {
      try {
        await navigator.clipboard.writeText(t.dataset.copy);
      } catch {
        const i = document.createElement('textarea');
        i.value = t.dataset.copy;
        document.body.append(i);
        i.select();
        document.execCommand('copy');
        i.remove();
      }
      toast(T('انسخ ✓', 'Kopyalandı ✓'));
      return;
    }
    const keep = () => {
      const f = $('form.buyer', dlg);
      if (f) Object.assign(buyer, { name: f.name.value, phone: f.phone.value, email: f.email.value });
    };
    if (t.dataset.inc) {
      keep();
      const l = cart[+t.dataset.inc];
      l.qty = Math.min(20, l.qty + 1);
    } else if (t.dataset.dec) {
      keep();
      const l = cart[+t.dataset.dec];
      l.qty -= 1;
      if (l.qty < 1) cart.splice(+t.dataset.dec, 1);
    } else if (t.dataset.del) {
      keep();
      cart.splice(+t.dataset.del, 1);
    } else return;
    save();
    badge();
    renderCart();
  });
  dlg.addEventListener('change', (e) => {
    const i = e.target.closest('[data-code]');
    if (!i) return;
    const v = i.value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    const code = v.length === 16 ? v.match(/.{4}/g).join('-') : '';
    if (v && !code) {
      i.setCustomValidity(T('الكود 16 حرف ورقم', 'Kod 16 karakter olmalı'));
      i.reportValidity();
      return;
    }
    i.setCustomValidity('');
    const f = $('form.buyer', dlg);
    if (f) Object.assign(buyer, { name: f.name.value, phone: f.phone.value, email: f.email.value });
    cart[+i.dataset.code].forCode = code || undefined;
    save();
    renderCart();
  });

  // رابط «السلة» أو #cart بيفتحها
  if (location.hash === '#cart') open();
  window.addEventListener('hashchange', () => location.hash === '#cart' && open());
})();
