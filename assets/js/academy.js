// دورات وزن: تسجيل ودخول المتدرب، الدفع بشام كاش ورفع الإيصال، الحلقات، ونسخة التدريب.
(function () {
  'use strict';
  const PANEL = window.WAZN_PANEL || 'https://wazn-panel.wazn.workers.dev';
  const APP = window.WAZN_TRAIN_APP || 'https://waznsy.com/app/';
  const WA = '963968037609';
  const KEY = 'wazn.academy';
  const root = document.getElementById('academy');
  if (!root) return;
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  let token = localStorage.getItem(KEY) || '';
  let cfg = null, me = null, view = 'login', pick = null, msg = '';

  async function call(path, body) {
    const r = await fetch(PANEL + '/api/academy/' + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store',
    });
    const j = await r.json().catch(() => ({}));
    if (r.status === 401 && token) { token = ''; localStorage.removeItem(KEY); me = null; }
    if (!r.ok) throw new Error(j.error || 'ما قدرنا نوصل. جرّب مرة تانية.');
    return j;
  }
  const money = (o) => `${o.usd}$${o.syp ? ` <span class="muted">(${Number(o.syp).toLocaleString('en')} ل.س)</span>` : ''}`;
  const date = (d) => new Date(d).toLocaleDateString('ar-SY', { day: 'numeric', month: 'long' });

  function episodes(list, links) {
    return `<ul class="eps">${list.map((e, i) => {
      const t = typeof e === 'string' ? e : e.title;
      const url = links && e.url;
      return `<li><span class="n">${i + 1}</span><span>${esc(t)}</span>${url ? `<a class="btn sm primary" style="margin-inline-start:auto" href="${esc(url)}" target="_blank" rel="noopener">شاهد</a>` : links ? '<span class="soon">قريباً</span>' : ''}</li>`;
    }).join('')}</ul>`;
  }

  function intro() {
    return `<div class="card"><h2>كيف بتمشي الدورة؟</h2>
      <ol class="muted" style="margin:6px 0 0;padding-inline-start:20px;line-height:2">
        <li>بتعمل حساب برقم موبايلك، وبتختار المستوى.</li>
        <li>بتحوّل المبلغ بـ <b>شام كاش</b> وبترفع صورة الإيصال. منراجعو خلال نص ساعة لـ ${cfg.reviewHours} ساعات.</li>
        <li>بينفتحلك التدريب ${cfg.days} يوم: الحلقات بالترتيب، ونسخة تدريب من وزن على الويب تتمرّن عليها.</li>
        <li>بآخر الدورة امتحان عملي على البرنامج (${cfg.attempts} محاولات)، وكل مرة أسئلة وأرقام جديدة.</li>
        <li>اللي بينجح بياخد <b>شهادة إتمام من وزن</b> عليها اسمو ودرجتو ورقم تحقق.</li>
      </ol></div>
      <div class="card"><h2>المستويات</h2>${cfg.courses.map((c) => `<div class="course"><b>${esc(c.name)}</b> <span class="muted">— ${c.episodes.length} حلقات</span>${episodes(c.episodes, false)}</div>`).join('')}</div>`;
  }

  function authCard() {
    const reg = view === 'register';
    return `<div class="card"><div class="tabs"><button data-v="login" class="${reg ? '' : 'on'}">تسجيل الدخول</button><button data-v="register" class="${reg ? 'on' : ''}">حساب جديد</button></div>
      <form id="auth">
        ${reg ? '<label>اسمك الكامل (متل ما بدك ياه عالشهادة)<input name="name" required autocomplete="name" placeholder="الاسم والكنية" /></label>' : ''}
        <label>رقم الموبايل<input name="phone" required inputmode="tel" dir="ltr" autocomplete="tel" placeholder="09xx xxx xxx" /></label>
        <label>كلمة السر<input name="password" type="password" required minlength="${reg ? 6 : 1}" autocomplete="${reg ? 'new-password' : 'current-password'}" /></label>
        <p class="err" id="aerr">${esc(msg)}</p>
        <button class="btn primary">${reg ? 'إنشاء الحساب' : 'دخول'}</button>
        ${reg ? '' : `<p class="muted">نسيت كلمة السر؟ <a href="https://wa.me/${WA}?text=${encodeURIComponent('نسيت كلمة سر دورات وزن')}" rel="noopener">راسلنا عالواتساب</a></p>`}
      </form>
      ${cfg.open ? '' : '<p class="err">التسجيل بالدورات مسكّر حالياً.</p>'}</div>`;
  }

  function offersCard() {
    if (!cfg.open) return '';
    const o = cfg.offers.find((x) => x.id === pick);
    return `<div class="card" id="buy"><h2>سجّل بدورة</h2>
      <div class="offers">${cfg.offers.map((x) => `<button type="button" class="offer ${pick === x.id ? 'on' : ''}" data-offer="${x.id}"><b>${esc(x.name)}</b><div class="price">${x.usd}$</div>${x.syp ? `<div class="muted">${Number(x.syp).toLocaleString('en')} ل.س</div>` : ''}<div class="muted">${cfg.days} يوم تدريب + امتحان + شهادة</div></button>`).join('')}</div>
      ${o ? payBox(o, 'new') : ''}</div>`;
  }

  function payBox(o, kind, course) {
    return `<div class="pay" style="margin-top:16px">
      <div><img src="assets/img/shamcash-qr.jpg" alt="باركود شام كاش" width="640" height="640" /><a class="btn sm" style="width:100%;margin-top:8px" href="assets/img/shamcash-qr.jpg" download="wazn-shamcash.jpg">حفظ صورة الباركود</a></div>
      <div>
        <p>حوّل <span class="amount">${money(o)}</span> بـ <b>شام كاش</b>:</p>
        <ul class="muted" style="line-height:1.9;padding-inline-start:20px;margin:6px 0">
          <li>امسح الباركود من تطبيق شام كاش، أو</li>
          <li>إذا عم تسجّل من نفس الجوال: انسخ رمز الحساب والصقو بشام كاش، أو احفظ صورة الباركود وافتحها من التطبيق.</li>
        </ul>
        <div class="row"><span class="code" id="sham">${esc(cfg.shamCode)}</span><button type="button" class="btn sm" id="copysham">نسخ الرمز</button></div>
        <form id="pay" data-kind="${kind}" data-course="${esc(course || '')}">
          <label>رقم العملية (من إيصال شام كاش)<input name="txn" required dir="ltr" inputmode="text" /></label>
          <label>صورة الإيصال أو ملف PDF<input name="file" type="file" accept="image/*,application/pdf" required /></label>
          <p class="err" id="perr"></p>
          <button class="btn primary">إرسال الإيصال</button>
          <p class="muted">منراجع الإيصال خلال نص ساعة لـ ${cfg.reviewHours} ساعات، وبينفتحلك التدريب فوراً بعد القبول.</p>
        </form>
      </div></div>`;
  }

  function ordersCard() {
    if (!me.orders.length) return '';
    return `<div class="card"><h2>طلباتك</h2>${me.orders.map((o) => `<div class="course"><div class="row" style="justify-content:space-between"><b>${esc(o.name)}</b><span class="st ${o.status}">${o.status === 'approved' ? 'انقبل' : o.status === 'rejected' ? 'انرفض' : 'عم يتراجع'}</span></div>
      <div class="muted">${money(o)} · ${date(o.created)}</div>
      ${o.status === 'rejected' && o.reason ? `<p class="err">السبب: ${esc(o.reason)}. فيك ترفع إيصال جديد.</p>` : ''}
      ${o.late ? `<p class="muted">طوّلت المراجعة؟ <a class="btn sm wa" href="https://wa.me/${WA}?text=${encodeURIComponent('رفعت إيصال دورة وزن (' + o.name + ') وما انراجع لسا. رقمي: ' + me.phone)}" rel="noopener">راسلنا عالواتساب</a></p>` : ''}</div>`).join('')}</div>`;
  }

  function coursesCard() {
    const mine = me.courses.filter((c) => c.enrolled);
    if (!mine.length) return '';
    const active = mine.some((c) => c.active);
    return `<div class="card"><h2>دوراتي</h2>
      ${active ? '<div class="row" style="margin:6px 0 4px"><button class="btn primary" id="train">افتح نسخة التدريب</button><span class="muted">وزن على الويب ببياناتك التدريبية، بتنمسح لما تخلص المدة.</span></div><p class="err" id="terr"></p>' : ''}
      ${mine.map((c) => `<div class="course"><div class="row" style="justify-content:space-between"><b>${esc(c.name)}</b>${c.passed ? `<span class="st approved">ناجح ${c.passed.score}%</span>` : c.active ? `<span class="st approved">باقي ${c.daysLeft} يوم (لـ ${date(c.until)})</span>` : '<span class="st rejected">خلصت المدة</span>'}</div>
        ${c.active ? episodes(c.episodes, true) + `<p class="muted">الامتحان العملي بينفتح بعد آخر حلقة. عندك ${c.attempts} محاولات.</p>` : `<p class="muted">خلصت فترة التدريب. إذا بدك تعيد الامتحان: إعادة بـ ${money(cfg.retake.find((r) => r.course === c.id))}.</p><button type="button" class="btn sm" data-retake="${c.id}">إعادة الامتحان</button>`}
        ${pick === 'retake:' + c.id ? payBox(cfg.retake.find((r) => r.course === c.id), 'retake', c.id) : ''}</div>`).join('')}</div>`;
  }

  function render() {
    if (!cfg) return;
    if (!me) {
      root.innerHTML = authCard() + intro();
    } else {
      const has = me.courses.some((c) => c.enrolled);
      root.innerHTML = `<div class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">أهلين ${esc(me.name.split(' ')[0])}</h2><button class="btn sm" id="logout">خروج</button></div><p class="muted">الاسم عالشهادة: <b>${esc(me.name)}</b> · <span dir="ltr">+${esc(me.phone)}</span></p></div>`
        + coursesCard() + ordersCard() + offersCard() + (has ? '' : intro());
    }
    bind();
  }

  /** الصورة بتصغر لـ 1600 بكسل قبل الرفع (النت الضعيف)؛ PDF متل ما هو */
  function readFile(file) {
    return new Promise((res, rej) => {
      if (file.type === 'application/pdf') {
        if (file.size > 1_400_000) return rej(new Error('ملف الـ PDF كبير. ابعت صورة الإيصال بدالو.'));
        const fr = new FileReader();
        fr.onload = () => res(fr.result);
        fr.onerror = () => rej(new Error('ما قدرنا نقرا الملف'));
        return fr.readAsDataURL(file);
      }
      if (!/^image\//.test(file.type)) return rej(new Error('ارفع صورة أو PDF'));
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, 1600 / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k);
        c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        let q = 0.85, out = c.toDataURL('image/jpeg', q);
        while (out.length > 1_400_000 && q > 0.4) out = c.toDataURL('image/jpeg', (q -= 0.15));
        URL.revokeObjectURL(img.src);
        res(out);
      };
      img.onerror = () => rej(new Error('ما قدرنا نفتح الصورة. جرّب صورة تانية.'));
      img.src = URL.createObjectURL(file);
    });
  }

  function bind() {
    root.querySelectorAll('[data-v]').forEach((b) => (b.onclick = () => { view = b.dataset.v; msg = ''; render(); }));
    const auth = root.querySelector('#auth');
    if (auth) auth.onsubmit = async (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(auth));
      const btn = auth.querySelector('button');
      btn.disabled = true;
      try {
        const r = await call(view === 'register' ? 'register' : 'login', f);
        token = r.token;
        localStorage.setItem(KEY, token);
        msg = '';
        await refresh();
      } catch (err) {
        msg = err.message;
        root.querySelector('#aerr').textContent = msg;
        btn.disabled = false;
      }
    };
    const out = root.querySelector('#logout');
    if (out) out.onclick = async () => { await call('logout', {}).catch(() => {}); token = ''; localStorage.removeItem(KEY); me = null; render(); };
    root.querySelectorAll('[data-offer]').forEach((b) => (b.onclick = () => { pick = b.dataset.offer; render(); root.querySelector('#pay')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }));
    root.querySelectorAll('[data-retake]').forEach((b) => (b.onclick = () => { pick = 'retake:' + b.dataset.retake; render(); }));
    const cp = root.querySelector('#copysham');
    if (cp) cp.onclick = () => navigator.clipboard?.writeText(cfg.shamCode).then(() => { cp.textContent = 'انتسخ ✓'; }, () => {});
    const pay = root.querySelector('#pay');
    if (pay) pay.onsubmit = async (e) => {
      e.preventDefault();
      const err = pay.querySelector('#perr');
      const btn = pay.querySelector('button.primary');
      const file = pay.elements.file.files[0];
      err.textContent = '';
      if (!file) return (err.textContent = 'اختار صورة الإيصال');
      btn.disabled = true;
      btn.textContent = 'عم يترفع…';
      try {
        const data = await readFile(file);
        const kind = pay.dataset.kind;
        me = await call('order', { offer: kind === 'retake' ? 'retake' : pick, course: pay.dataset.course || undefined, txn: pay.elements.txn.value, file: data });
        pick = null;
        render();
        window.scrollTo({ top: root.offsetTop - 80, behavior: 'smooth' });
      } catch (x) {
        err.textContent = x.message;
        btn.disabled = false;
        btn.textContent = 'إرسال الإيصال';
      }
    };
    const train = root.querySelector('#train');
    if (train) train.onclick = async () => {
      // النافذة بتنفتح فوراً (سفاري بيمنع الفتح بعد انتظار)، والرابط بينحط بعد ما يجي التوكن
      const w = window.open('about:blank', '_blank');
      try {
        const r = await call('train', {});
        const url = `${APP}?train#t=${r.token}`;
        if (w) w.location.href = url;
        else location.href = url;
      } catch (x) {
        w?.close();
        root.querySelector('#terr').textContent = x.message;
      }
    };
  }

  async function refresh() {
    try {
      me = token ? await call('me') : null;
    } catch {
      me = null;
    }
    render();
  }

  (async () => {
    try {
      cfg = await call('config');
    } catch (e) {
      root.innerHTML = `<div class="card"><p class="err">${esc(e.message)}</p><p><a class="btn wa" href="https://wa.me/${WA}" rel="noopener">راسلنا عالواتساب</a></p></div>`;
      return;
    }
    await refresh();
    // طلب عم يتراجع: منحدّث الحالة كل دقيقة
    setInterval(() => { if (me && !root.querySelector('#pay') && me.orders.some((o) => o.status === 'pending')) refresh(); }, 60_000);
  })();
})();
