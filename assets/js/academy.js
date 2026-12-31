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
  let exam = null, result = null, verify = null, tick = 0, editProf = false, shipEdit = null;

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

  // مشغّل جوّا الصفحة: الرابط ما بيطلع كرابط، وبلا زر تحميل ولا كليك يمين
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest && ev.target.closest('[data-play]');
    if (!b) return;
    ev.preventDefault();
    const box = document.createElement('div');
    box.className = 'ac-player';
    box.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.88);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:16px;gap:10px';
    box.innerHTML = `<div style="width:min(1100px,100%);display:flex;justify-content:space-between;align-items:center;color:#fff"><b>${esc(b.dataset.title || '')}</b><button type="button" class="btn sm" data-close>إغلاق ✕</button></div><video controls autoplay playsinline controlslist="nodownload noremoteplayback" disablepictureinpicture style="width:min(1100px,100%);max-height:80vh;background:#000;border-radius:12px"></video>`;
    const v = box.querySelector('video');
    v.src = b.dataset.play;
    v.addEventListener('contextmenu', (e) => e.preventDefault());
    const close = () => { v.pause(); v.removeAttribute('src'); v.load(); box.remove(); document.removeEventListener('keydown', onKey); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    box.addEventListener('click', (e) => { if (e.target === box || e.target.closest('[data-close]')) close(); });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(box);
  });

  function episodes(list, links) {
    return `<ul class="eps">${list.map((e, i) => {
      const t = typeof e === 'string' ? e : e.title;
      const url = links && e.url;
      return `<li><span class="n">${i + 1}</span><span>${esc(t)}</span>${url ? `<button type="button" class="btn sm primary" style="margin-inline-start:auto" data-play="${esc(url)}" data-title="${esc(t)}">شاهد</button>` : links ? '<span class="soon">قريباً</span>' : ''}</li>`;
    }).join('')}</ul>`;
  }

  function intro() {
    return `<div class="card"><h2>كيف بتمشي الدورة؟</h2>
      <ol class="muted" style="margin:6px 0 0;padding-inline-start:20px;line-height:2">
        <li>بتعمل حساب برقم موبايلك، وبتختار المستوى.</li>
        <li>بتحوّل المبلغ بـ <b>شام كاش</b> وبترفع صورة الإيصال. منراجعو خلال نص ساعة لـ ${cfg.reviewHours} ساعات.</li>
        <li>بينفتحلك التدريب ${cfg.days} يوم: الحلقات بالترتيب، ونسخة تدريب من وزن على الويب تتمرّن عليها.</li>
        <li>بآخر الدورة امتحان أونلاين ساعة: 20 سؤال نظري و5 مهام عملية بنسخة التدريب، والنجاح من 70 (${cfg.attempts} محاولات، وكل مرة أسئلة وأرقام جديدة).</li>
        <li>اللي بينجح بياخد <b>شهادة مطبوعة من وزن</b> باسمو وتقديرو، منبروزها ومنبعتلو ياها بالشحن لعندو، وعليها باركود ورمز أمان للتحقق.</li>
      </ol></div>
      <div class="card"><h2>المستويات</h2>${cfg.courses.map((c) => `<div class="course"><b>${esc(c.name)}</b> <span class="muted">— ${c.episodes.length} حلقات</span>${episodes(c.episodes, false)}</div>`).join('')}</div>`;
  }

  const GICON = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
  const field = (name, label, attrs = '') => `<label class="field"><input name="${name}" placeholder=" " ${attrs} /><span>${label}</span></label>`;
  let g = null; // {idToken, name, email, photo, need}

  function authCard() {
    const reg = view === 'register';
    if (g) {
      return `<div class="card ac-auth"><form id="gform" class="formx">
        <div class="gnote">${g.photo ? `<img src="${esc(g.photo)}" alt="" referrerpolicy="no-referrer" />` : GICON}<span>${esc(g.email)}<br><span class="muted" style="font-weight:400">${g.need === 'password' ? 'هالرقم إلو حساب. اكتب كلمة سرّو مرة وحدة لنربطو بغوغل.' : 'آخر خطوة: رقم موبايلك واسمك متل ما بدك ياه عالشهادة.'}</span></span></div>
        ${field('phone', 'رقم الموبايل', `required inputmode="tel" dir="ltr" autocomplete="tel" value="${esc(g.phone || '')}"`)}
        ${g.need === 'password' ? field('password', 'كلمة السر', 'type="password" required autocomplete="current-password"') : field('name', 'اسمك الكامل (الاسم والكنية)', `required autocomplete="name" value="${esc(g.name || '')}"`)}
        <p class="err" id="aerr">${esc(msg)}</p>
        <button class="btn primary">${g.need === 'password' ? 'ربط ودخول' : 'متابعة'}</button>
        <button type="button" class="btn sm" id="gcancel">رجوع</button>
      </form></div>`;
    }
    return `<div class="card ac-auth">
      <div class="seg ${reg ? 'reg' : ''}"><i></i><button data-v="login" class="${reg ? '' : 'on'}">تسجيل الدخول</button><button data-v="register" class="${reg ? 'on' : ''}">حساب جديد</button></div>
      <button type="button" class="gbtn" id="google">${GICON}<span>${reg ? 'سجّل بحساب غوغل' : 'ادخل بحساب غوغل'}</span></button>
      <div class="or">أو برقم الموبايل</div>
      <form id="auth" class="formx" style="margin-top:12px">
        ${reg ? field('name', 'اسمك الكامل (متل ما بدك ياه عالشهادة)', 'required autocomplete="name"') : ''}
        ${reg ? profFields(null) : ''}
        ${field('phone', 'رقم الموبايل', 'required inputmode="tel" dir="ltr" autocomplete="tel"')}
        ${field('password', 'كلمة السر', `type="password" required minlength="${reg ? 6 : 1}" autocomplete="${reg ? 'new-password' : 'current-password'}"`)}
        <p class="err" id="aerr">${esc(msg)}</p>
        <button class="btn primary">${reg ? 'إنشاء الحساب' : 'دخول'}</button>
        ${reg ? '' : `<p class="muted">نسيت كلمة السر؟ <a href="https://wa.me/${WA}?text=${encodeURIComponent('نسيت كلمة سر دورات وزن')}" rel="noopener">راسلنا عالواتساب</a></p>`}
      </form>
      ${cfg.open ? '' : '<p class="err">التسجيل بالدورات مسكّر حالياً.</p>'}</div>`;
  }

  /** البيانات الرسمية اللي بتنطبع عالشهادة */
  function profFields(p) {
    return `<p class="muted" style="margin:0">بياناتك الرسمية متل ما هي عالهوية، لأنها بتنطبع عالشهادة:</p>
      ${field('nid', 'الرقم الوطني (11 رقم)', `required inputmode="numeric" dir="ltr" maxlength="11" pattern="[0-9٠-٩]{11}" value="${esc(p?.nid || '')}"`)}
      ${field('mother', 'اسم الأم', `required value="${esc(p?.mother || '')}"`)}
      <div class="row" style="flex-wrap:nowrap;gap:10px"><label class="pf" style="flex:1">تاريخ الميلاد<input name="birth" type="date" required value="${esc(p?.birth || '')}" max="${new Date().toISOString().slice(0, 10)}" /></label>
      <label class="pf" style="flex:1">الجنس<select name="sex" required><option value="" ${p ? '' : 'selected'} disabled>اختار</option><option value="m" ${p?.sex === 'm' ? 'selected' : ''}>ذكر</option><option value="f" ${p?.sex === 'f' ? 'selected' : ''}>أنثى</option></select></label></div>`;
  }
  function profileCard() {
    if (me.profile && !editProf) return '';
    if (me.profileLocked) return '';
    return `<div class="card prof-need"><h2>${me.profile ? 'تعديل بياناتك الرسمية' : 'كمّل بياناتك الرسمية'}</h2>
      <p class="muted">الشهادة رسمية ومطبوعة، وعليها اسمك واسم أمك وتاريخ ميلادك ورقمك الوطني. بدونهن ما فيك تقدّم الامتحان.</p>
      <form id="prof" class="formx">${field('name', 'اسمك الكامل (الاسم والكنية)', `required value="${esc(me.name)}"`)}${profFields(me.profile)}
      <p class="err" id="prerr"></p><div class="row"><button class="btn primary">حفظ البيانات</button>${me.profile ? '<button type="button" class="btn sm" id="pcancel">إلغاء</button>' : ''}</div></form></div>`;
  }

  /** تسجيل الدخول بغوغل عبر Firebase (نفس مشروع التقييمات)، واللوحة بتتأكد من التوكن */
  async function googleSignIn() {
    const SDK = 'https://www.gstatic.com/firebasejs/10.12.2';
    const [{ initializeApp, getApps }, auth, { firebaseConfig }] = await Promise.all([import(`${SDK}/firebase-app.js`), import(`${SDK}/firebase-auth.js`), import('./firebase-config.js')]);
    const app = getApps()[0] || initializeApp(firebaseConfig);
    const au = auth.getAuth(app);
    const provider = new auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const r = await auth.signInWithPopup(au, provider);
    return { idToken: await r.user.getIdToken(), name: r.user.displayName || '', email: r.user.email || '', photo: r.user.photoURL || '' };
  }

  async function signedIn(tok, el) {
    token = tok;
    localStorage.setItem(KEY, token);
    msg = '';
    g = null;
    burst(el);
    await refresh();
  }

  /** شرايط ذهبية وخضرا بتطلع من الزر لما ينجح الدخول */
  function burst(el) {
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = el.getBoundingClientRect();
    const cols = ['#f2b13c', '#12785f', '#ffd479', '#0b3a32', '#e4f1ec'];
    for (let i = 0; i < 36; i++) {
      const d = document.createElement('i');
      d.className = 'ac-burst';
      d.style.background = cols[i % cols.length];
      d.style.left = r.left + r.width / 2 + 'px';
      d.style.top = r.top + r.height / 2 + 'px';
      document.body.appendChild(d);
      const a = Math.random() * Math.PI * 2, v = 120 + Math.random() * 220;
      d.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${Math.cos(a) * v}px, ${Math.sin(a) * v - 80}px) rotate(${Math.random() * 720}deg)`, opacity: 0 }], { duration: 900 + Math.random() * 500, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => d.remove();
    }
  }

  /** الميلان مع الماوس (مش عالجوال ولا مع تقليل الحركة) */
  function tilt(el, vars, max) {
    if (!el || el.dataset.tilt || matchMedia('(hover: none), (prefers-reduced-motion: reduce)').matches) return;
    el.dataset.tilt = '1';
    const host = vars.host || el;
    host.addEventListener('pointermove', (e) => {
      const r = host.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      el.style.setProperty(vars.x, (-y * max).toFixed(2) + 'deg');
      el.style.setProperty(vars.y, (x * max * 1.4 + (vars.base || 0)).toFixed(2) + 'deg');
      if (vars.glow) { el.style.setProperty('--gx', ((x + 0.5) * 100).toFixed(1) + '%'); el.style.setProperty('--gy', ((y + 0.5) * 100).toFixed(1) + '%'); }
    });
    host.addEventListener('pointerleave', () => { el.style.removeProperty(vars.x); el.style.removeProperty(vars.y); });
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
        ${c.active || c.passed ? episodes(c.episodes, c.active) : ''}
        ${examBox(c)}
        ${pick === 'retake:' + c.id ? payBox(cfg.retake.find((r) => r.course === c.id), 'retake', c.id) : ''}</div>`).join('')}</div>`;
  }

  const retakeBtn = (c) => `<button type="button" class="btn sm" data-retake="${c.id}">إعادة الامتحان (${money(cfg.retake.find((r) => r.course === c.id))})</button>`;
  function examBox(c) {
    if (c.passed) return `<div class="exam-pass"><b>مبروك، نجحت بعلامة ${c.passed.score}%</b>
      <p class="muted">رقم الشهادة: <span class="code" style="display:inline-block">${esc(c.passed.cert)}</span></p>
      ${shipBox(c)}</div>`;
    if (!me.profile && !c.exam) return `<div class="exam-cta"><h3>الامتحان</h3><p class="muted">قبل الامتحان كمّل بياناتك الرسمية فوق (الرقم الوطني واسم الأم وتاريخ الميلاد)، لأنها بتنطبع عالشهادة.</p></div>`;
    if (c.exam) return `<div class="exam-cta"><p class="ok">عندك امتحان مفتوح، كمّلو قبل ما يخلص الوقت.</p><button type="button" class="btn primary" data-exam="${c.id}">كمّل الامتحان</button></div>`;
    if (!c.active) return `<p class="muted">خلصت فترة التدريب. لتقدّم الامتحان من جديد اطلب إعادة (محاولتين و7 أيام تدريب).</p>${retakeBtn(c)}`;
    if (c.attempts <= 0) return `<p class="muted">خلصت محاولات الامتحان. فيك تطلب إعادة (محاولتين و7 أيام تدريب زيادة).</p>${retakeBtn(c)}`;
    return `<div class="exam-cta"><h3>الامتحان</h3><p class="muted">20 سؤال نظري و5 مهام عملية بتعملها بنسخة التدريب، بـ 60 دقيقة. النجاح من 70. عندك ${c.attempts} ${c.attempts === 1 ? 'محاولة' : 'محاولات'}، وكل محاولة أسئلة وأرقام جديدة.</p>
      <p class="muted">الناجح بياخد شهادة مطبوعة ومبروزة من وزن باسمو، منبعتلو ياها بالشحن.</p><button type="button" class="btn primary" data-exam="${c.id}">ابدأ الامتحان</button></div>`;
  }

  const GOVS = ['دمشق', 'ريف دمشق', 'حلب', 'إدلب', 'حماة', 'حمص', 'اللاذقية', 'طرطوس', 'دير الزور', 'الرقة', 'الحسكة', 'درعا', 'السويداء', 'القنيطرة', 'خارج سوريا'];
  /** شحن الشهادة المطبوعة: العنوان ووين صارت */
  function shipBox(c) {
    const p = c.passed, a = p.ship;
    if (p.delivered) return '<p class="ok">وصلتك الشهادة المطبوعة ✓</p>';
    if (p.shipped) return `<p class="ok">شهادتك انبعتت بالشحن مع <b>${esc(p.shipped.company)}</b>${p.shipped.ref ? `، رقم الإيصال <span dir="ltr">${esc(p.shipped.ref)}</span>` : ''}.</p>${a ? `<p class="muted">لـ ${esc(a.name)} · ${esc(a.gov)} — ${esc(a.city)}</p>` : ''}`;
    if (a && shipEdit !== c.id) return `<p class="muted">شهادتك رح تنطبع وتنبروز وتنبعتلك بالشحن${p.printed ? ' (انطبعت، وعم تتجهّز للشحن)' : ''}. العنوان:</p>
      <p><b>${esc(a.name)}</b> <span dir="ltr">+${esc(a.phone)}</span><br>${esc(a.gov)} — ${esc(a.city)}<br>${esc(a.address)}${a.note ? `<br><span class="muted">${esc(a.note)}</span>` : ''}</p>
      <button type="button" class="btn sm" data-shipedit="${c.id}">تعديل العنوان</button>`;
    return `<p>شهادتك رح تنطبع وتنبروز وتنبعتلك بالشحن. وين نبعتلك ياها؟</p>
      <form class="formx" data-ship="${c.id}">
        ${field('name', 'اسم المستلم', `required value="${esc(a?.name || me.name)}"`)}
        ${field('phone', 'موبايل المستلم (لتتواصل معو شركة الشحن)', `required inputmode="tel" dir="ltr" value="${esc(a?.phone || me.phone)}"`)}
        <label class="pf">المحافظة<select name="gov" required><option value="" disabled ${a ? '' : 'selected'}>اختار</option>${GOVS.map((g) => `<option ${a?.gov === g ? 'selected' : ''}>${g}</option>`).join('')}</select></label>
        ${field('city', 'المدينة أو المنطقة', `required value="${esc(a?.city || '')}"`)}
        <label class="pf">العنوان بالتفصيل (الحي، الشارع، أقرب معلم)<textarea name="address" rows="3" required>${esc(a?.address || '')}</textarea></label>
        ${field('note', 'ملاحظة (اختياري)', `value="${esc(a?.note || '')}"`)}
        <p class="err" data-shiperr></p>
        <div class="row"><button class="btn primary">حفظ العنوان</button>${a ? `<button type="button" class="btn sm" data-shipcancel>إلغاء</button>` : ''}</div>
      </form>`;
  }

  const saved = (id) => { try { return JSON.parse(localStorage.getItem('wazn.exam.' + id) || '{}'); } catch { return {}; } };
  function examView() {
    const a = saved(exam.id);
    const name = (me.courses.find((c) => c.id === exam.course) || {}).name || '';
    return `<div class="card exam" id="exam"><div class="exam-head"><div><h2>امتحان ${esc(name)}</h2><p class="muted">جاوب على كل الأسئلة وبعدين «تسليم». الأجوبة بتنحفظ عهالجهاز لحد التسليم.</p></div><div class="timer" id="timer"></div></div>
      <h3>القسم النظري (${exam.theory.length} سؤال، كل سؤال 3 علامات)</h3>
      <ol class="qs">${exam.theory.map((q, i) => `<li><p>${esc(q.q)}</p>${q.a.map((t, j) => `<label class="opt"><input type="radio" name="t${i}" value="${j}" ${String((a.t || [])[i]) === String(j) ? 'checked' : ''} /> <span>${esc(t)}</span></label>`).join('')}</li>`).join('')}</ol>
      <h3>القسم العملي (${exam.practical.length} مهام، كل مهمة 8 علامات)</h3>
      <p class="muted">افتح نسخة التدريب واعمل كل مهمة متل ما هي، وبعدين اكتب الرقم اللي طلعلك بالبرنامج.</p>
      <div class="row" style="margin-bottom:8px"><button type="button" class="btn sm" id="train2">افتح نسخة التدريب</button></div>
      <ol class="qs">${exam.practical.map((q, i) => `<li><p>${esc(q.text)}</p><label class="ans">${esc(q.unit)}: <input inputmode="decimal" name="p${i}" value="${esc((a.p || [])[i] ?? '')}" placeholder="الرقم" /></label></li>`).join('')}</ol>
      <p class="err" id="xerr"></p>
      <div class="row"><button type="button" class="btn primary" id="xsend">تسليم الامتحان</button><button type="button" class="btn sm" id="xback">رجوع (الوقت بيضل ماشي)</button></div></div>`;
  }
  function answers() {
    const box = root.querySelector('#exam');
    return {
      t: exam.theory.map((_, i) => { const r = box.querySelector(`input[name="t${i}"]:checked`); return r ? Number(r.value) : null; }),
      p: exam.practical.map((_, i) => box.querySelector(`input[name="p${i}"]`).value.trim()),
    };
  }
  function resultView() {
    const r = result;
    return `<div class="card exam"><h2>${r.passed ? 'مبروك، نجحت' : 'ما نجحت هالمرة'}</h2>
      <p class="big">${r.score}%</p>
      <p class="muted">النظري: ${r.theory} من 20 · العملي: ${r.practical} من 5${r.late ? ' · خلص الوقت قبل التسليم' : ''}</p>
      ${r.passed ? `<p>تقديرك: <b>${esc(r.grade || '')}</b> · رقم الشهادة: <span class="code" style="display:inline-block">${esc(r.cert || '')}</span></p><p class="muted">شهادتك رح تنطبع وتنبروز وتنبعتلك بالشحن. اكتب عنوان الشحن تحت بكرت الدورة.</p>`
        : `<p class="muted">${r.attemptsLeft > 0 ? `باقيلك ${r.attemptsLeft} ${r.attemptsLeft === 1 ? 'محاولة' : 'محاولات'}. راجع الحلقات وتمرّن بنسخة التدريب وجرّب كمان مرة.` : 'خلصت محاولاتك. فيك تطلب إعادة امتحان من «دوراتي».'}</p>`}
      <div class="row"><button type="button" class="btn primary" id="rdone">رجوع لدوراتي</button></div></div>`;
  }
  function verifyCard() {
    if (!verify) return '';
    const v = verify;
    return `<div class="card verify ${v.ok ? 'good' : 'bad'}"><h2>التحقق من شهادة</h2>${v.loading ? '<p class="muted">عم نتحقق…</p>' : v.ok
      ? `<p class="ok">شهادة صحيحة صادرة عن وزن ✓</p>${v.seal === true ? '<p class="ok">رمز الأمان مطابق ✓</p>' : v.seal === false ? '<p class="err">⚠ رمز الأمان مش مطابق: هالشهادة ممكن تكون معدّلة أو مزوّرة. قارن الاسم المكتوب عليها بالاسم هون.</p>' : ''}<p>الاسم المسجّل عنا: <b>${esc(v.name)}</b><br>${esc(v.course)}<br>بتقدير ${esc(v.grade)} · بتاريخ ${esc(new Date(v.at).toLocaleDateString('ar-SY', { year: 'numeric', month: 'long', day: 'numeric' }))}<br><span class="code" style="display:inline-block">${esc(v.cert)}</span></p>`
      : '<p class="err">ما لقينا شهادة بهالرقم. تأكد من الرقم، أو راسلنا عالواتساب.</p>'}
      <button type="button" class="btn sm" id="vclose">إغلاق</button></div>`;
  }
  function verifyForm() {
    return `<div class="card"><h2>تحقق من شهادة</h2><p class="muted">عندك شهادة من دورات وزن؟ اكتب رقمها (متل W1-ABC234) أو امسح الباركود اللي عليها.</p>
      <form id="vform" class="row" style="margin-top:8px"><input name="c" dir="ltr" placeholder="رقم الشهادة W1-XXXXXX" style="flex:1;min-width:160px" required /><input name="s" dir="ltr" placeholder="رمز الأمان XXXX-XXXX" style="flex:1;min-width:140px" /><button class="btn">تحقق</button></form>
      <p class="muted" style="margin-top:6px">رمز الأمان مطبوع جنب الباركود. إذا حدا غيّر الاسم عالشهادة ما بيطابق.</p></div>`;
  }
  async function checkCert(code, seal) {
    verify = { loading: true };
    render();
    try { verify = await call('verify?c=' + encodeURIComponent(code) + (seal ? '&s=' + encodeURIComponent(seal) : '')); } catch (e) { verify = { ok: false }; }
    render();
    root.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function render() {
    if (!cfg) return;
    clearInterval(tick);
    if (me && exam) {
      root.innerHTML = examView();
      return bindExam();
    }
    if (me && result) {
      root.innerHTML = resultView();
      root.querySelector('#rdone').onclick = () => { result = null; render(); };
      return;
    }
    if (!me) {
      root.innerHTML = verifyCard() + authCard() + intro() + verifyForm();
    } else {
      const has = me.courses.some((c) => c.enrolled);
      root.innerHTML = `<div class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">أهلين ${esc(me.name.split(' ')[0])}</h2><button class="btn sm" id="logout">خروج</button></div><p class="muted">الاسم عالشهادة: <b>${esc(me.name)}</b> · <span dir="ltr">+${esc(me.phone)}</span></p>${me.profile ? `<p class="muted">${me.profile.sex === 'f' ? 'ابنة' : 'ابن'} ${esc(me.profile.mother)} · مواليد ${esc(me.profile.birth)} · الرقم الوطني <span dir="ltr">${esc(me.profile.nid)}</span>${me.profileLocked ? '' : ' · <button type="button" class="btn sm" id="pedit">تعديل</button>'}</p>` : ''}</div>`
        + profileCard() + coursesCard() + ordersCard() + offersCard() + (has ? '' : intro()) + verifyForm();
      root.innerHTML = verifyCard() + root.innerHTML;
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
    root.querySelectorAll('[data-v]').forEach((b) => (b.onclick = () => { if (view === b.dataset.v) return; view = b.dataset.v; msg = ''; render(); }));
    tilt(root.querySelector('.ac-auth'), { x: '--tx', y: '--ty', glow: true }, 5);
    const gb = root.querySelector('#google');
    if (gb) gb.onclick = async () => {
      gb.disabled = true;
      try {
        const u = await googleSignIn();
        const r = await call('google', { idToken: u.idToken });
        if (r.token) return await signedIn(r.token, gb);
        g = { ...u, need: r.need };
        msg = '';
        render();
      } catch (err) {
        gb.disabled = false;
        if (/popup-closed|cancelled-popup/.test(err?.code || '')) return;
        msg = /popup-blocked/.test(err?.code || '') ? 'المتصفح منع نافذة غوغل. اسمحلها وجرّب مرة تانية.' : err.message || 'ما زبط الدخول بغوغل';
        const e = root.querySelector('#aerr');
        if (e) e.textContent = msg;
      }
    };
    const gf = root.querySelector('#gform');
    if (gf) {
      gf.onsubmit = async (e) => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(gf));
        const btn = gf.querySelector('button.primary');
        btn.disabled = true;
        try {
          const r = await call('google', { idToken: g.idToken, phone: f.phone, ...(f.name ? { name: f.name } : {}), ...(f.password ? { password: f.password } : {}) });
          if (r.token) return await signedIn(r.token, btn);
          if (r.need === 'password' && g.need === 'password') throw new Error('كلمة السر غلط');
          g = { ...g, need: r.need, phone: f.phone, name: f.name || g.name };
          msg = '';
          render();
        } catch (err) {
          msg = err.message;
          gf.querySelector('#aerr').textContent = msg;
          gf.classList.remove('shake'); void gf.offsetWidth; gf.classList.add('shake');
          btn.disabled = false;
        }
      };
      gf.querySelector('#gcancel').onclick = () => { g = null; msg = ''; render(); };
    }
    const auth = root.querySelector('#auth');
    if (auth) auth.onsubmit = async (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(auth));
      const btn = auth.querySelector('button');
      btn.disabled = true;
      try {
        const r = await call(view === 'register' ? 'register' : 'login', f);
        await signedIn(r.token, btn);
      } catch (err) {
        msg = err.message;
        root.querySelector('#aerr').textContent = msg;
        auth.classList.remove('shake'); void auth.offsetWidth; auth.classList.add('shake');
        btn.disabled = false;
      }
    };
    const out = root.querySelector('#logout');
    if (out) out.onclick = async () => { await call('logout', {}).catch(() => {}); token = ''; localStorage.removeItem(KEY); me = null; render(); };
    root.querySelectorAll('[data-offer]').forEach((b) => (b.onclick = () => { pick = b.dataset.offer; render(); root.querySelector('#pay')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }));
    root.querySelectorAll('[data-exam]').forEach((b) => (b.onclick = async () => {
      const c = me.courses.find((x) => x.id === b.dataset.exam);
      if (!c.exam && !confirm(`بدك تبلّش امتحان ${c.name}؟\nبتنحسب محاولة، وعندك 60 دقيقة من هلق. خلّي نسخة التدريب جاهزة للقسم العملي.`)) return;
      b.disabled = true;
      try { exam = await call('exam/start', { course: c.id }); render(); window.scrollTo({ top: root.offsetTop - 80, behavior: 'smooth' }); }
      catch (e) { b.disabled = false; alert(e.message); }
    }));
    const pe = root.querySelector('#pedit');
    if (pe) pe.onclick = () => { editProf = true; render(); root.querySelector('#prof')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
    const pc = root.querySelector('#pcancel');
    if (pc) pc.onclick = () => { editProf = false; render(); };
    const pf = root.querySelector('#prof');
    if (pf) pf.onsubmit = async (e) => {
      e.preventDefault();
      const btn = pf.querySelector('button.primary');
      btn.disabled = true;
      try { me = await call('profile', Object.fromEntries(new FormData(pf))); editProf = false; render(); }
      catch (x) { btn.disabled = false; pf.querySelector('#prerr').textContent = x.message; }
    };
    root.querySelectorAll('[data-shipedit]').forEach((b) => (b.onclick = () => { shipEdit = b.dataset.shipedit; render(); }));
    root.querySelectorAll('[data-shipcancel]').forEach((b) => (b.onclick = () => { shipEdit = null; render(); }));
    root.querySelectorAll('form[data-ship]').forEach((sf) => (sf.onsubmit = async (e) => {
      e.preventDefault();
      const btn = sf.querySelector('button.primary');
      btn.disabled = true;
      try { me = await call('ship', { ...Object.fromEntries(new FormData(sf)), course: sf.dataset.ship }); shipEdit = null; render(); }
      catch (x) { btn.disabled = false; sf.querySelector('[data-shiperr]').textContent = x.message; }
    }));
    const vf = root.querySelector('#vform');
    if (vf) vf.onsubmit = (e) => { e.preventDefault(); checkCert(vf.elements.c.value.trim(), vf.elements.s.value.trim()); };
    const vc = root.querySelector('#vclose');
    if (vc) vc.onclick = () => { verify = null; if (/cert=/.test(location.hash)) history.replaceState(null, '', location.pathname); render(); };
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

  async function openTraining(btn, errEl) {
    const w = window.open('about:blank', '_blank');
    try {
      const r = await call('train', {});
      const url = `${APP}?train#t=${r.token}`;
      if (w) w.location.href = url;
      else location.href = url;
    } catch (x) {
      w?.close();
      if (errEl) errEl.textContent = x.message;
    }
  }
  function bindExam() {
    const box = root.querySelector('#exam');
    const keep = () => localStorage.setItem('wazn.exam.' + exam.id, JSON.stringify(answers()));
    box.addEventListener('input', keep);
    box.addEventListener('change', keep);
    const timer = box.querySelector('#timer');
    const ends = Date.parse(exam.ends);
    let sent = false;
    const send = async (auto) => {
      if (sent) return;
      const a = answers();
      const blank = a.t.filter((x) => x === null).length + a.p.filter((x) => !x).length;
      if (!auto && blank && !confirm(`في ${blank} ${blank === 1 ? 'سؤال' : 'أسئلة'} بلا جواب. بدك تسلّم هيك؟`)) return;
      if (!auto && !blank && !confirm('تسليم الامتحان؟ ما فيك ترجع تعدّل بعدها.')) return;
      sent = true;
      const btn = box.querySelector('#xsend');
      btn.disabled = true;
      btn.textContent = 'عم يتصحّح…';
      try {
        result = await call('exam/submit', { id: exam.id, theory: a.t, practical: a.p });
        localStorage.removeItem('wazn.exam.' + exam.id);
        exam = null;
        me = await call('me').catch(() => me);
        render();
        window.scrollTo({ top: root.offsetTop - 80, behavior: 'smooth' });
      } catch (e) {
        sent = false;
        btn.disabled = false;
        btn.textContent = 'تسليم الامتحان';
        box.querySelector('#xerr').textContent = e.message;
      }
    };
    const draw = () => {
      const left = Math.max(0, ends - Date.now());
      const m = Math.floor(left / 60000), sec = Math.floor((left % 60000) / 1000);
      timer.textContent = `${m}:${String(sec).padStart(2, '0')}`;
      timer.classList.toggle('low', left < 5 * 60000);
      if (left <= 0) { clearInterval(tick); send(true); }
    };
    draw();
    tick = setInterval(draw, 1000);
    box.querySelector('#xsend').onclick = () => send(false);
    box.querySelector('#xback').onclick = () => { keep(); exam = null; render(); };
    box.querySelector('#train2').onclick = () => openTraining(null, box.querySelector('#xerr'));
  }

  async function refresh() {
    try {
      me = token ? await call('me') : null;
    } catch {
      me = null;
    }
    render();
  }

  const scene = document.getElementById('acScene');
  tilt(scene, { x: '--rx', y: '--ry', base: -16, host: document.querySelector('.ac-hero') }, 14);

  (async () => {
    try {
      cfg = await call('config');
    } catch (e) {
      root.innerHTML = `<div class="card"><p class="err">${esc(e.message)}</p><p><a class="btn wa" href="https://wa.me/${WA}" rel="noopener">راسلنا عالواتساب</a></p></div>`;
      return;
    }
    const hc = /[#&]cert=([A-Za-z0-9-]+)/.exec(location.hash);
    const hs = /[#&]s=([A-Za-z0-9-]+)/.exec(location.hash);
    if (hc) verify = { loading: true };
    await refresh();
    if (hc) checkCert(hc[1], hs?.[1]);
    // طلب عم يتراجع: منحدّث الحالة كل دقيقة
    setInterval(() => { if (me && !exam && !root.querySelector('#pay') && me.orders.some((o) => o.status === 'pending')) refresh(); }, 60_000);
  })();
})();
