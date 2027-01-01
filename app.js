/* ---------- تنظیمات اتصال به Supabase ---------- */
const SB_URL = 'https://yndtbqwcslwcwossfcpo.supabase.co';
const SB_KEY = 'sb_publishable_o6wfsciJmqfwf0o1ZRLo2Q_fN-pdebf';
const SITE_URL = 'https://ofoghplus.github.io/Vizit/';
const SLOT = 30; // دقیقه

/* ---------- ابزارها ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const faD = s => String(s).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
const enD = s => String(s).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
const toMin = t => { const p = String(t).split(':'); return +p[0] * 60 + +p[1]; };
const fromMin = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
function todayStr(){ const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function nowMin(){ const d = new Date(); return d.getHours() * 60 + d.getMinutes(); }
function fmtDate(s){
  try{ return new Date(s + 'T12:00:00').toLocaleDateString('fa-IR-u-ca-persian', {weekday:'long', year:'numeric', month:'long', day:'numeric'}); }
  catch(e){ return s; }
}
function toast(msg){
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.id); toast.id = setTimeout(() => t.classList.remove('show'), 2200);
}
function copyText(txt){
  if(navigator.clipboard && window.isSecureContext){
    navigator.clipboard.writeText(txt).then(() => toast('کپی شد'), () => fallbackCopy(txt));
  } else fallbackCopy(txt);
}
function fallbackCopy(txt){
  const a = document.createElement('textarea'); a.value = txt; document.body.appendChild(a); a.select();
  try{ document.execCommand('copy'); toast('کپی شد'); }catch(e){ toast('کپی نشد'); }
  a.remove();
}
function slotsFrom(ranges){
  const s = new Set();
  ranges.forEach(r => { for(let m = toMin(r.from); m + SLOT <= toMin(r.to); m += SLOT) s.add(fromMin(m)); });
  return [...s].sort();
}
function normPhone(p){
  let d = enD(String(p == null ? '' : p)).replace(/\D/g, '');
  if(d.length === 12 && d.indexOf('98') === 0) d = '0' + d.slice(2);
  else if(d.length === 10 && d.charAt(0) === '9') d = '0' + d;
  return d;
}
const netMsg = e => (e && e.net) ? 'ارتباط با سرور برقرار نشد. اتصال اینترنت را بررسی کنید.' : 'خطای غیرمنتظره: ' + ((e && e.message) || '');

/* ---------- ارتباط با سرور ---------- */
const mem = {};
function lsGet(k){ try{ return localStorage.getItem(k); }catch(e){ return mem[k] || null; } }
function lsSet(k, v){ try{ localStorage.setItem(k, v); }catch(e){ mem[k] = v; } }
function lsDel(k){ try{ localStorage.removeItem(k); }catch(e){} delete mem[k]; }

let session = null;
try{ session = JSON.parse(lsGet('sb_session') || 'null'); }catch(e){ session = null; }
function setSession(d){ session = {access_token:d.access_token, refresh_token:d.refresh_token}; lsSet('sb_session', JSON.stringify(session)); }
function clearSession(){ session = null; lsDel('sb_session'); }

async function refreshSession(){
  if(!session || !session.refresh_token) return false;
  try{
    const res = await fetch(SB_URL + '/auth/v1/token?grant_type=refresh_token', {
      method:'POST', headers:{apikey:SB_KEY, 'Content-Type':'application/json'},
      body: JSON.stringify({refresh_token: session.refresh_token})});
    if(!res.ok){ clearSession(); return false; }
    setSession(await res.json()); return true;
  }catch(e){ return false; }
}

async function sb(path, opt){
  opt = opt || {};
  const headers = {apikey: SB_KEY, 'Content-Type': 'application/json'};
  if(opt.auth && session) headers.Authorization = 'Bearer ' + session.access_token;
  if(opt.prefer) headers.Prefer = opt.prefer;
  let res;
  try{
    res = await fetch(SB_URL + path, {method: opt.method || 'GET', headers, body: opt.body === undefined ? undefined : JSON.stringify(opt.body)});
  }catch(e){ throw {net:true, message:'net'}; }
  if(res.status === 401 && opt.auth && !opt.retried && await refreshSession()) return sb(path, Object.assign({}, opt, {retried:true}));
  const text = await res.text();
  let data = null;
  try{ data = text ? JSON.parse(text) : null; }catch(e){ data = text; }
  if(!res.ok) throw {status: res.status, message: (data && (data.message || data.msg || data.error_description)) || String(text || res.status)};
  return data;
}

/* ---------- متن دوره ویزیت ماهانه ---------- */
const DEFAULT_CYCLE = 'ویزیت‌ها به‌صورت دوره‌ای و ماهانه برگزار می‌شود: هر شرکت در هر ماه یک نوبت ویزیت دارد و نوبت‌ها به ترتیب روزهای تعیین‌شده تقسیم می‌شوند. لطفاً پیش از مراجعه، طرح فروش کالای خود را در فرم ثبت کنید تا در جلسه بررسی شود.';
let CYCLE = null; // null یعنی هنوز از سرور نیامده
const cycleNote = () => CYCLE === null ? DEFAULT_CYCLE : CYCLE;
const WARN_TITLE = 'توجه مهم — لطفاً با دقت بخوانید';
const WARN_TEXT = 'ویزیتور محترم، ثبت اطلاعات و مشخصات با شماره موبایل شما، به‌منزله توافق رسمی میان فروشگاه و شرکت شما است و تمامی موارد ثبت‌شده (از جمله نام شرکت، طرح فروش، درصدها و شرایط همکاری) حکم توافق طرفین را دارد. لطفاً همه اطلاعات را کاملاً صحیح و دقیق وارد کنید.';
const WARN_MARK = '<<<اخطار>>>', NOTE_MARK = '<<<توضیحات>>>';
let WARN = null; // null یعنی متن پیش‌فرض؛ رشته (حتی خالی) یعنی متن ذخیره‌شده توسط مدیر
const warnText = () => WARN === null ? WARN_TEXT : WARN;
function parseCycle(v){
  v = String(v == null ? '' : v);
  if(v.indexOf(WARN_MARK) === 0){ const i = v.indexOf(NOTE_MARK); if(i > -1) return {warn:v.slice(WARN_MARK.length, i), note:v.slice(i + NOTE_MARK.length)}; }
  return {warn:null, note:v};
}
const warnBox = () => warnText().trim() ? `<div class="warn" role="alert"><b>⚠️ ${WARN_TITLE} ⚠️</b><br>${esc(warnText().trim())}</div>` : '';
const cycleInner = () => warnBox() + (cycleNote().trim() ? `<div class="note"><b>دوره ویزیت ماهانه</b><br>${esc(cycleNote())}</div>` : '');
const cycleBox = () => `<div class="cyc">${cycleInner()}</div>`;
let GROUPS = [];
const parseGroups = v => String(v == null ? '' : v).split('\n').map(x => x.trim()).filter(Boolean);
const groupOpts = () => GROUPS.map(g => `<option value="${esc(g)}"></option>`).join('');
function applySettings(rows){
  (rows || []).forEach(r => {
    if(r.key === 'cycle_note'){ const c = parseCycle(r.value); CYCLE = c.note; WARN = c.warn; }
    if(r.key === 'product_groups') GROUPS = parseGroups(r.value);
    if(r.key === 'msg_templates') TPL = parseJ(r.value, {});
    if(r.key === 'visit_plan'){ const a = parseJ(r.value, []); PLAN = Array.isArray(a) ? a : []; }
  });
  document.querySelectorAll('.cyc').forEach(e => e.innerHTML = cycleInner());
  document.querySelectorAll('.grp').forEach(e => e.innerHTML = groupOpts());
}
async function loadCycle(){
  try{ applySettings(await sb('/rest/v1/settings?select=key,value&key=in.(cycle_note,product_groups)')); }catch(e){}
}

/* ---------- نقطه ورود (آدرس) ----------
   بدون پارامتر = صفحه مشتری | ?visit = ویزیتور | ?panel = پنل کارکنان | ?punch=کد = ورود و خروج */
const QS = new URLSearchParams(location.search);
const IS_APP = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
if(QS.has('panel')) lsSet('staff_dev', '1');
if(QS.has('order')&&!QS.has('punch')){location.replace('store.html')}
const ENTRY = QS.has('punch') ? 'punch' : QS.has('order') ? 'order' : QS.has('company') ? 'company' : QS.has('visit') ? 'visit' : QS.has('panel') ? 'panel' : QS.has('shop') ? 'shop' : (IS_APP && (lsGet('staff_dev') === '1' || session)) ? 'panel' : 'shop';
const STAFF_MAIL = '@orders.example.com';
/* ---------- وضعیت رابط ---------- */
let O = {avail:[], codes:{}, bookings:[], visitors:[], invites:[], loaded:false};
let ui = {mode:(ENTRY === 'punch' ? 'punch' : ENTRY === 'panel' ? 'owner' : (ENTRY === 'shop' || ENTRY === 'order' || ENTRY === 'company') ? ENTRY : 'visitor'), v:{step:'code'}, form:{}, edit:null, editB:null, editR:null, editTerms:false, lastInv:null, inv:{date:'', time:'', phone:'', name:'', hours:48}, q:'', gf:'', tab:'days', err:'', busy:false, loading:false, af:{date:todayStr(), from:'09:00', to:'12:00'}};
const errHtml = () => ui.err ? `<div class="err" role="alert">${esc(ui.err)}</div>` : '';
if(ui.mode === 'punch') document.body.classList.add('punch');
if(ui.mode === 'shop' || ui.mode === 'order' || ui.mode === 'company') document.body.classList.add('shopmode');
if(ENTRY === 'visit') document.body.classList.add('visitonly');
if(ENTRY === 'panel' || ENTRY === 'punch') document.body.classList.add('panelonly');
function setMode(m){
  ui.mode = m; ui.err = '';
  if(m === 'owner' && session && ORD.role() !== 'clerk' && ORD.role() !== 'inactive' && !O.loaded && !ui.loading) loadOwner(); else render();
}
function render(){
  $('#app').innerHTML = ui.mode === 'shop' ? SHOP.view() : ui.mode === 'order' ? '' : ui.mode === 'company' ? COINFO.view() : ui.mode === 'visitor' ? visitorView() : ui.mode === 'punch' ? ORD.punchView() : ui.mode === 'clerk' ? ORD.clerkView() : ownerView();
  $('#m-visitor').classList.toggle('on', ui.mode === 'visitor');
  $('#m-owner').classList.toggle('on', ui.mode === 'owner');
  $('#m-clerk').classList.toggle('on', ui.mode === 'clerk');
  ORD.bind();
  const f = $('#code'); if(f && ui.mode === 'visitor') f.focus();
}
const btn = (label, fn, cls) => `<button class="btn ${cls || 'block'}" ${ui.busy ? 'disabled' : ''} onclick="${fn}">${ui.busy ? 'لطفاً صبر کنید…' : label}</button>`;

/* ================= ویزیتور ================= */
function visitorView(){
  const v = ui.v, f = ui.form || {};
  if(v.step === 'code'){
    return `<section class="card">
      <h2>گرفتن نوبت ویزیت</h2>
      <p class="muted">کدی که برایتان پیامک شده را وارد کنید.</p>
      ${cycleBox()}
      <input id="code" class="codein" inputmode="numeric" autocomplete="off" maxlength="6" placeholder="۰۰۰۰" aria-label="کد نوبت‌گیری" onkeydown="if(event.key==='Enter')checkCode()">
      ${btn('ادامه', 'checkCode()')}
      ${errHtml()}
    </section>`;
  }
  if(v.step === 'slots'){
    const d = v.data, all = slotsFrom(d.ranges || []), taken = d.taken || [], isToday = d.date === todayStr(), now = nowMin();
    const off = x => taken.includes(x) || (isToday && toMin(x) <= now);
    const free = all.filter(x => !off(x)).length;
    return `<section class="card">
      <h2>${esc(fmtDate(d.date))}</h2>
      <p class="muted">${free ? 'یک زمان خالی انتخاب کنید (هر نوبت ' + faD(SLOT) + ' دقیقه).' : 'همه زمان‌های این روز پر شده است.'}</p>
      <div class="slots">${all.map(x => `<button class="slot ${off(x) ? 'off' : ''}" ${off(x) ? 'disabled' : ''} onclick="pickSlot('${x}')">${faD(x)}</button>`).join('')}</div>
      ${errHtml()}
      <button class="btn ghost" onclick="resetV()">بازگشت</button>
    </section>`;
  }
  if(v.step === 'form'){
    const rs = coResolve(f), wantShow = !!v.edit || (CO.loaded && rs.ok && !rs.isNew && rs.hasInfo);
    return `<section class="card">
      <h2>ثبت مشخصات</h2>
      <p class="muted">${esc(fmtDate(v.data.date))}، ساعت ${faD(v.time)}</p>
      <label for="f-name">نام و نام خانوادگی (ویزیتور)</label>
      <input id="f-name" autocomplete="name" value="${esc(f.name)}">
      ${companyPicker(f)}
      <label for="f-phone">شماره تماس</label>
      <input id="f-phone" inputmode="tel" autocomplete="tel" value="${esc(f.phone)}">
      <label for="f-group">گروه کالایی</label>
      <select id="f-group">${pgOptions(f.group)}</select>
      <label for="f-plan">توضیحات طرح فروش کالا</label>
      <textarea id="f-plan" rows="5" placeholder="کالا یا خدمات، شرایط فروش، تخفیف‌ها و هر نکته‌ای که لازم است قبل از جلسه بدانیم">${esc(f.plan)}</textarea>
      <label class="chk" id="want-wrap" style="${wantShow ? '' : 'display:none'}"><input type="checkbox" id="f-want" ${f.wantInfo ? 'checked' : ''}> اطلاعات شرکت (شرایط تسویه، مارژین، تخفیف‌ها و…) تغییر کرده یا می‌خواهم ثبت/اصلاح کنم</label>
      ${cycleBox()}
      ${errHtml()}
      ${btn('ادامه', 'submitBooking()')}
      ${v.edit ? `<button class="btn ghost block" ${ui.busy ? 'disabled' : ''} onclick="cancelEdit()">انصراف از ویرایش</button>` : ''}
      <button class="btn ghost block" ${ui.busy ? 'disabled' : ''} onclick="refreshSlots()">تغییر زمان</button>
    </section>`;
  }
  if(v.step === 'known'){
    return `<section class="card">
      <h2>تأیید نوبت</h2>
      <p class="muted">${esc(fmtDate(v.data.date))}، ساعت ${faD(v.time)}</p>
      <p class="muted">مشخصات شما قبلاً ثبت شده است. اگر تغییری نکرده، فقط تأیید کنید.</p>
      ${knownBox(f)}
      ${cycleBox()}
      ${errHtml()}
      ${btn('تأیید و ثبت نوبت', 'submitBooking()')}
      <button class="btn ghost block" ${ui.busy ? 'disabled' : ''} onclick="editMe()">ویرایش مشخصات</button>
      <button class="btn ghost block" ${ui.busy ? 'disabled' : ''} onclick="refreshSlots()">تغییر زمان</button>
      <div style="text-align:center;margin-top:10px"><button class="lnk muted" onclick="notMe()">این مشخصات مال من نیست</button></div>
    </section>`;
  }
  if(v.step === 'phone'){
    return `<section class="card"><h2>تأیید شماره موبایل</h2>
      <p class="muted">شماره‌ای که دعوت‌نامه برای آن ارسال شده را وارد کنید.</p>
      <input id="ph" class="codein" style="font-size:26px;letter-spacing:.08em" inputmode="tel" autocomplete="tel" placeholder="۰۹۱۲…" aria-label="شماره موبایل" onkeydown="if(event.key==='Enter')openInvite()">
      ${btn('ادامه', 'openInvite()')}${errHtml()}
      <button class="btn ghost block" onclick="resetV()">بازگشت</button></section>`;
  }
  if(v.step === 'inv'){
    const d = v.inv, conf = d.status === 'confirmed', rs = coResolve(f);
    const forced = !d.terms_done || (CO.loaded && (!rs.ok || rs.isNew || !rs.hasInfo));
    if(d.terms_done && d.name && d.company && d.product_group && !forced && !ui.invEdit){
      return `<section class="card">
      <h2>${esc(fmtDate(d.date))}</h2>
      <p><b>ساعت ${faD(d.time)}</b> ${conf ? '<span class="chip">ثبت‌شده</span>' : ''}</p>
      <p class="muted">${conf ? 'نوبت شما ثبت شده است.' : 'این زمان برای شما نگه داشته شده است. مشخصات شما قبلاً ثبت شده؛ اگر تغییری نکرده، فقط تأیید کنید.'}</p>
      ${knownBox(f)}
      ${cycleBox()}${errHtml()}
      ${conf ? '' : btn('تأیید و ثبت نوبت', 'quickInvite()')}
      <button class="btn ghost block" ${ui.busy ? 'disabled' : ''} onclick="invEditOn()">ویرایش مشخصات</button>
    </section>`;
    }
    return `<section class="card">
      <h2>${esc(fmtDate(d.date))}</h2>
      <p><b>ساعت ${faD(d.time)}</b> ${conf ? '<span class="chip">ثبت‌شده</span>' : ''}</p>
      <p class="muted">${conf ? 'نوبت شما ثبت شده است؛ در صورت نیاز اطلاعات را ویرایش کنید.' : 'این زمان برای شما نگه داشته شده است. اطلاعات را تکمیل و تأیید کنید.'}</p>
      <label for="f-name">نام و نام خانوادگی</label><input id="f-name" autocomplete="name" value="${esc(f.name)}">
      ${companyPicker(f)}
      <label for="f-group">گروه کالایی</label><select id="f-group">${pgOptions(f.group)}</select>
      ${conf ? '' : `<label for="f-plan">توضیحات طرح فروش کالا</label><textarea id="f-plan" rows="4">${esc(f.plan)}</textarea>`}
      <h3 style="margin-top:18px">اطلاعات و شرایط همکاری شرکت</h3>
      <p class="muted">اطلاعات قبلی شرکت نمایش داده نمی‌شود؛ آنچه وارد می‌کنید برای بررسی مدیر ثبت می‌شود.</p>
      ${forced ? '' : `<label class="chk"><input type="checkbox" id="f-want" ${ui.editTerms ? 'checked' : ''} onchange="toggleInvInfo()"> می‌خواهم اطلاعات شرکت را ثبت/اصلاح کنم</label>`}
      ${(forced || ui.editTerms) ? `${extraInfoHtml(f.info || {})}<div id="tedit">${teHtml()}</div>` : ''}
      ${cycleBox()}${errHtml()}
      ${btn(conf ? 'ذخیره تغییرات' : 'تأیید و ثبت نوبت', 'submitInvite()')}
      ${(d.terms_done && d.name && d.company && d.product_group && !forced) ? `<button class="btn ghost block" ${ui.busy ? 'disabled' : ''} onclick="invEditOff()">انصراف از ویرایش</button>` : ''}
    </section>`;
  }
  if(v.step === 'terms'){
    return `<section class="card"><h2>اطلاعات و شرایط همکاری شرکت</h2>
      <p class="muted">«${esc(f.company)}» — اطلاعات قبلی شرکت نمایش داده نمی‌شود؛ آنچه وارد می‌کنید به‌عنوان اطلاعات جدید برای بررسی مدیر ثبت می‌شود.</p>
      ${extraInfoHtml(f.info || {})}
      <div id="tedit">${teHtml()}</div>${errHtml()}
      ${btn('ثبت نوبت', 'submitTerms()')}
      <button class="btn ghost block" ${ui.busy ? 'disabled' : ''} onclick="backToForm()">بازگشت</button></section>`;
  }
  if(v.step === 'done'){
    const b = v.booking;
    return `<section class="card done">
      <div class="tick" aria-hidden="true">✓</div>
      <h2>${v.edited ? 'تغییرات ذخیره شد' : 'نوبت شما ثبت شد'}</h2>
      <div class="sum">
        <div><b>${esc(fmtDate(b.date))}</b></div>
        <div>ساعت ${faD(b.time)}</div>
        <div>${esc(b.name)} — ${esc(b.company)}</div>
      </div>
      ${v.infoFailed ? '<p class="muted">نوبت ثبت شد، اما ارسال اطلاعات شرکت با خطا مواجه شد؛ لطفاً هنگام مراجعه به مدیر اطلاع دهید.</p>' : ''}
      <p class="muted">لطفاً چند دقیقه زودتر مراجعه کنید.</p>
      <button class="btn ghost block" onclick="resetV()">ثبت نوبت دیگر</button>
    </section>`;
  }
  return '';
}

function resetV(){ ui.v = {step:'code'}; ui.err = ''; ui.form = {}; ui.invEdit = false; render(); }
async function checkCode(){
  const c = enD($('#code').value.trim());
  if(!c){ ui.err = 'کد را وارد کنید.'; render(); return; }
  if(c.length >= 5){ ui.v = {step:'phone', code:c}; ui.err = ''; render(); return; }
  ui.busy = true; ui.err = ''; render();
  try{
    const d = await sb('/rest/v1/rpc/get_day_slots', {method:'POST', body:{p_code:c}});
    ui.busy = false;
    if(!d){ ui.err = 'این کد معتبر نیست یا زمان آن گذشته است.'; render(); $('#code').value = c; return; }
    ui.v = {step:'slots', code:c, data:d}; render();
  }catch(e){ ui.busy = false; ui.err = netMsg(e); render(); $('#code').value = c; }
}
async function refreshSlots(){
  const v = ui.v; ui.busy = true; render();
  try{
    const d = await sb('/rest/v1/rpc/get_day_slots', {method:'POST', body:{p_code:v.code}});
    ui.busy = false;
    if(!d){ ui.err = 'کد معتبر نیست یا زمان آن گذشته است.'; ui.v = {step:'code'}; render(); return; }
    ui.v = {step:'slots', code:v.code, data:d}; render();
  }catch(e){ ui.busy = false; ui.err = netMsg(e); render(); }
}
/* ---------- فهرست شرکت‌ها (فقط نام؛ هیچ اطلاعاتی به ویزیتور نمایش داده نمی‌شود) ---------- */
const ME_KEY = 'vz_me';
function meGet(){ try{ const x = JSON.parse(lsGet(ME_KEY) || 'null'); return x && x.phone && x.name && x.company && x.group ? x : null; }catch(e){ return null; } }
function meSave(f){ const ph = normPhone(f.phone || ''); if(ph.length < 10 || !f.name || !f.company || !f.group) return; lsSet(ME_KEY, JSON.stringify({phone:ph, name:f.name, company:f.company, group:f.group, plan:f.plan || ''})); }
function meClear(){ lsSet(ME_KEY, ''); }
const knownBox = f => `<div class="sum"><div><b>${esc(f.name)}</b> — ${esc(f.company)}</div><div class="muted">${esc(faD(f.phone || ''))} · ${esc(f.group)}</div>${f.plan ? `<div class="muted" style="white-space:pre-wrap;margin-top:6px">${esc(f.plan.length > 160 ? f.plan.slice(0, 160) + '…' : f.plan)}</div>` : ''}</div>`;
function editMe(){ ui.v = Object.assign({}, ui.v, {step:'form', edit:true}); ui.err = ''; render(); loadCompanies(); }
function cancelEdit(){ ui.form = Object.assign({}, meGet() || {}); ui.v = Object.assign({}, ui.v, {step:'known', edit:false}); ui.err = ''; render(); }
function notMe(){ meClear(); ui.form = {}; ui.v = Object.assign({}, ui.v, {step:'form', edit:false}); ui.err = ''; render(); loadCompanies(); }
function invEditOn(){ ui.invEdit = true; ui.err = ''; render(); loadCompanies(); }
function invEditOff(){ ui.invEdit = false; ui.editTerms = false; ui.err = ''; render(); }
function quickInvite(){
  const f = ui.form, rs = coResolve(f);
  if(CO.loaded && (!rs.ok || rs.isNew || !rs.hasInfo)){ ui.invEdit = true; ui.editTerms = true; TE = blankTerms(); ui.err = 'اطلاعات این شرکت کامل نیست؛ لطفاً آن را تکمیل کنید.'; render(); return; }
  if(!f.plan) f.plan = 'مطابق توافق قبلی';
  submitInvite();
}
const normCo = s => String(s == null ? '' : s).replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/\u200c/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
let CO = {list:[], loaded:false};
const coOpts = () => CO.list.map(c => `<option value="${esc(c.name)}"></option>`).join('');
const coFind = n => { const k = normCo(n); return k ? CO.list.find(c => normCo(c.name) === k) : null; };
async function loadCompanies(){
  loadProductGroups().then(() => { const s = document.getElementById('f-group'); if(s) s.innerHTML = pgOptions((ui.form||{}).group); });
  if(CO.loaded) return;
  try{
    const r = await sb('/rest/v1/rpc/ord_company_names', {method:'POST', body:{}});
    if(Array.isArray(r)){ CO.list = r; CO.loaded = true; }
  }catch(e){}
  if(CO.loaded && ui.mode === 'visitor' && (ui.v.step === 'form' || ui.v.step === 'inv')){ const dl = document.getElementById('colist'); if(dl) dl.innerHTML = coOpts(); coTyping(); }
}
/* اگر تابع سرور هنوز ساخته نشده باشد (CO.loaded=false) مثل قبل متن آزاد پذیرفته می‌شود */
function coResolve(f){
  if(!CO.loaded) return {ok:!!(f.company || '').trim(), isNew:false, hasInfo:true, legacy:true};
  const k = coFind(f.company);
  if(k) return {ok:true, isNew:false, hasInfo:!!k.has_info};
  if(f.newCompany && f.newName === normCo(f.company)) return {ok:true, isNew:true, hasInfo:false};
  return {ok:false};
}
function coHintHtml(f){
  const name = (f.company || '').trim();
  if(!name || !CO.loaded) return '';
  const r = coResolve(f);
  if(r.ok && !r.isNew) return '<span class="cook">✓ شرکت در فهرست است</span>';
  if(r.ok && r.isNew) return '<span class="cook">✓ شرکت جدید ثبت می‌شود؛ اطلاعات آن را در مرحله بعد وارد کنید.</span>';
  return `<button type="button" class="btn small ghost" onclick="coAddNew()">+ «${esc(name)}» در فهرست نیست؛ افزودن شرکت جدید</button>`;
}
function coTyping(){
  const el = $('#f-company'); if(!el) return;
  const f = ui.form; f.company = el.value;
  const h = $('#co-hint'); if(h) h.innerHTML = coHintHtml(f);
  const w = $('#want-wrap'); if(w){ const r = coResolve(f); w.style.display = ((ui.v && ui.v.edit) || (CO.loaded && r.ok && !r.isNew && r.hasInfo)) ? '' : 'none'; }
}
function coAddNew(){
  const f = ui.form; f.company = $('#f-company').value.trim(); if(!f.company) return;
  f.newCompany = true; f.newName = normCo(f.company); coTyping();
}
function companyPicker(f){
  return `<label for="f-company">نام شرکت</label>
      <input id="f-company" list="colist" autocomplete="off" value="${esc(f.company)}" oninput="coTyping()" placeholder="نام شرکت را بنویسید و از فهرست انتخاب کنید">
      <datalist id="colist">${coOpts()}</datalist>
      <div id="co-hint" class="muted" style="margin-top:6px">${coHintHtml(f)}</div>`;
}
const extraInfoHtml = x => `<h3>مشخصات شرکت</h3>
  <label>لیست برندها یا کالاها (با جزئیات)</label><textarea id="x-brands" rows="3">${esc(x.brands)}</textarea>
  <label>سرپرست</label><input id="x-sup" value="${esc(x.supervisor)}"><label>شماره تماس سرپرست</label><input id="x-supph" inputmode="tel" value="${esc(x.supervisor_phone)}">
  <label>مدیر فروش</label><input id="x-sm" value="${esc(x.sales_manager)}"><label>شماره تماس مدیر فروش</label><input id="x-smph" inputmode="tel" value="${esc(x.sales_manager_phone)}">`;
function syncInfo(){
  if(!$('#x-brands')) return;
  ui.form.info = {brands:$('#x-brands').value.trim(), supervisor:$('#x-sup').value.trim(), supervisor_phone:enD($('#x-supph').value.trim()), sales_manager:$('#x-sm').value.trim(), sales_manager_phone:enD($('#x-smph').value.trim())};
}
function syncForm(){
  const g = id => { const e = document.getElementById(id); return e ? e.value.trim() : null; };
  const f = ui.form, nm = g('f-name'), co = g('f-company'), ph = g('f-phone'), gr = g('f-group'), pl = g('f-plan'), w = document.getElementById('f-want');
  if(nm !== null) f.name = nm; if(co !== null) f.company = co; if(ph !== null) f.phone = enD(ph); if(gr !== null) f.group = gr; if(pl !== null) f.plan = pl;
  if(w) f.wantInfo = w.checked;
}
async function submitCompanyInfo(f, terms){
  if(!CO.loaded) return true;
  if(!terms && !f.newCompany) return true;
  const x = f.info || {}, t = terms ? termsToText(terms) : {};
  const data = Object.assign({product_group:f.group, brand:x.brands || '', supervisor:x.supervisor || '', supervisor_phone:x.supervisor_phone || '', sales_manager:x.sales_manager || '', sales_manager_phone:x.sales_manager_phone || '', visitor:f.name, phone:f.phone, plan:f.plan}, t);
  try{ await sb('/rest/v1/rpc/ord_submit_company_info', {method:'POST', body:{p_company:f.company, p_data:data, p_name:f.name, p_phone:normPhone(f.phone)}}); return true; }
  catch(e){ return false; }
}
function pickSlot(t){ const me = meGet(); if(me){ ui.form = Object.assign({}, me); ui.v = Object.assign({}, ui.v, {step:'known', time:t, edit:false}); } else { ui.form = ui.form || {}; ui.v = Object.assign({}, ui.v, {step:'form', time:t, edit:false}); } ui.err = ''; render(); loadCompanies(); }
async function submitBooking(){
  const v = ui.v; syncForm();
  const f = ui.form;
  if(v.step === 'known' && !f.plan) f.plan = 'مطابق توافق قبلی';
  if(!f.name || !f.company || !f.phone || !f.group || !f.plan){ ui.err = 'نام، شرکت، شماره تماس، گروه کالایی و توضیحات طرح فروش را کامل وارد کنید.'; render(); return; }
  if(normPhone(f.phone).length < 10){ ui.err = 'شماره تماس معتبر نیست.'; render(); return; }
  const rs = coResolve(f);
  if(!rs.ok){ ui.err = 'شرکت را از فهرست انتخاب کنید؛ اگر در فهرست نیست، «افزودن شرکت جدید» را بزنید.'; render(); return; }
  ui.busy = true; ui.err = ''; render();
  try{
    const st = await sb('/rest/v1/rpc/phone_status', {method:'POST', body:{p_phone:f.phone}});
    ui.busy = false;
    const done = !!(st && st.terms_done), need = !rs.legacy && (rs.isNew || !rs.hasInfo || f.wantInfo);
    if(need || !done){ TE = blankTerms(); ui.v = Object.assign({}, v, {step:'terms', strict:(!done || (!rs.legacy && (rs.isNew || !rs.hasInfo)))}); render(); return; }
    await doBook(null);
  }catch(e){ ui.busy = false; ui.err = netMsg(e); render(); }
}
function backToForm(){ syncInfo(); teSync(); ui.v = Object.assign({}, ui.v, {step:'form'}); ui.err = ''; render(); }
function submitTerms(){
  syncInfo(); teSync(); const c = cleanTerms(TE), er = validateTerms(c, !ui.v.strict);
  if(er){ ui.err = er; render(); return; }
  doBook(c);
}
async function doBook(terms){
  const v = ui.v, f = ui.form;
  ui.busy = true; ui.err = ''; render();
  try{
    await sb('/rest/v1/rpc/book_slot', {method:'POST', body:{p_code:v.code, p_time:v.time, p_name:f.name, p_company:f.company, p_phone:f.phone, p_plan:f.plan, p_group:f.group, p_terms:terms ? legacyTerms(terms) : null}});
    const okInfo = await submitCompanyInfo(f, terms);
    meSave(f);
    ui.busy = false;
    ui.v = {step:'done', infoFailed:!okInfo, booking:{date:v.data.date, time:v.time, name:f.name, company:f.company}}; ui.form = {}; render();
  }catch(e){
    ui.busy = false;
    const m = (e && e.message) || '';
    if(m.indexOf('taken') > -1 || m.indexOf('invalid_time') > -1){ await refreshSlots(); ui.err = 'این زمان همین الان رزرو شد. زمان دیگری انتخاب کنید.'; render(); return; }
    if(m.indexOf('invalid_phone') > -1){ ui.err = 'شماره تماس معتبر نیست.'; ui.v = Object.assign({}, v, {step:'form'}); render(); return; }
    if(m.indexOf('invalid_code') > -1){ ui.err = 'کد معتبر نیست یا زمان آن گذشته است.'; ui.v = {step:'code'}; render(); return; }
    if(m.indexOf('terms_required') > -1){ ui.err = 'لطفاً شرایط قرارداد را کامل کنید.'; ui.v = Object.assign({}, v, {step:'terms', strict:true}); render(); return; }
    ui.err = netMsg(e); render();
  }
}

/* ---------- ورود با دعوت‌نامه شخصی ---------- */
function invErr(e){
  const m = (e && e.message) || '';
  if(m.indexOf('invalid_invite') > -1) return 'کد دعوت‌نامه معتبر نیست.';
  if(m.indexOf('phone_mismatch') > -1) return 'این شماره با دعوت‌نامه مطابقت ندارد.';
  if(m.indexOf('invite_closed') > -1) return 'این دعوت‌نامه منقضی یا لغو شده است. با مدیر تماس بگیرید.';
  if(m.indexOf('taken') > -1) return 'این زمان دیگر در دسترس نیست. با مدیر تماس بگیرید.';
  if(m.indexOf('terms_required') > -1) return 'لطفاً شرایط قرارداد را کامل کنید.';
  if(m.indexOf('invalid_input') > -1) return 'نام و شرکت را وارد کنید.';
  return netMsg(e);
}
async function openInvite(){
  const code = ui.v.code, ph = normPhone($('#ph').value);
  if(ph.length < 10){ ui.err = 'شماره موبایل معتبر نیست.'; render(); return; }
  ui.busy = true; ui.err = ''; render();
  try{
    const d = await sb('/rest/v1/rpc/invite_open', {method:'POST', body:{p_code:code, p_phone:ph}});
    ui.busy = false;
    const me = meGet();
    ui.form = {name:d.name || '', company:d.company || '', group:d.product_group || '', plan:(me && me.phone === ph) ? me.plan : '', phone:ph};
    TE = blankTerms(); ui.editTerms = !d.terms_done; ui.invEdit = false;
    ui.v = {step:'inv', code, phone:ph, inv:d}; render(); loadCompanies();
  }catch(e){
    ui.busy = false; ui.err = invErr(e);
    if(String((e && e.message) || '').indexOf('invalid_invite') > -1){ ui.v = {step:'code'}; render(); return; }
    render();
  }
}
function syncInvFields(){ syncForm(); syncInfo(); teSync(); }
function toggleInvInfo(){ syncInvFields(); ui.editTerms = document.getElementById('f-want').checked; if(ui.editTerms) TE = blankTerms(); render(); }
async function submitInvite(){
  const v = ui.v, d = v.inv, conf = d.status === 'confirmed';
  syncInvFields(); const f = ui.form;
  if(!f.name || !f.company || !f.group || (!conf && !f.plan)){ ui.err = conf ? 'نام، شرکت و گروه کالایی را وارد کنید.' : 'نام، شرکت، گروه کالایی و توضیحات طرح فروش را وارد کنید.'; render(); return; }
  const rs = coResolve(f);
  if(!rs.ok){ ui.err = 'شرکت را از فهرست انتخاب کنید؛ اگر در فهرست نیست، «افزودن شرکت جدید» را بزنید.'; render(); return; }
  const forced = !d.terms_done || (!rs.legacy && (rs.isNew || !rs.hasInfo));
  let terms = null;
  if(forced || ui.editTerms){
    const c = cleanTerms(TE), er = validateTerms(c, !forced);
    if(er){ ui.err = er; render(); return; }
    terms = c;
  }
  ui.busy = true; ui.err = ''; render();
  try{
    await sb('/rest/v1/rpc/invite_confirm', {method:'POST', body:{p_code:v.code, p_phone:v.phone, p_name:f.name, p_company:f.company, p_group:f.group, p_plan:f.plan, p_terms:terms ? legacyTerms(terms) : null}});
    f.phone = f.phone || v.phone;
    const okInfo = await submitCompanyInfo(f, terms);
    meSave(f); ui.invEdit = false;
    ui.busy = false;
    ui.v = {step:'done', edited:conf, infoFailed:!okInfo, booking:{date:d.date, time:d.time, name:f.name, company:f.company}}; ui.form = {}; render();
  }catch(e){ ui.busy = false; ui.err = invErr(e); render(); }
}

/* ================= مدیر ================= */
function ownerView(){
  if(!session){
    return `<section class="card"><h2>ورود کارکنان</h2>
      <p class="muted">مدیر: ایمیل و رمز. مسئول سفارش: نام کاربری و رمزی که مدیر داده است.</p>
      <label for="em">ایمیل یا نام کاربری</label>
      <input id="em" dir="ltr" autocapitalize="none" autocomplete="username" value="${esc(ui.cu || '')}">
      <label for="pw">رمز</label>
      <input id="pw" type="password" dir="ltr" autocomplete="current-password" onkeydown="if(event.key==='Enter')login()">
      <label class="chk"><input id="asClerk" type="checkbox" ${ui.asClerk ? 'checked' : ''}> ورود به‌عنوان مسئول سفارش</label>
      ${errHtml()}${btn('ورود', 'login()')}</section>`;
  }
  if(ORD.role() === 'clerk' || ORD.role() === 'inactive') return ORD.clerkView();
  if(ui.loading) return `<p class="muted">در حال بارگذاری…</p>`;
  if(!O.loaded){
    return `<section class="card"><p>${esc(ui.err || 'اطلاعات بارگذاری نشد.')}</p>
      <button class="btn block" onclick="loadOwner()">تلاش دوباره</button>
      <button class="btn ghost block" onclick="logout()">خروج</button></section>`;
  }
  return ORD.ownerView();
}

async function login(){
  const raw = $('#em').value.trim(), pw = $('#pw').value, ck = $('#asClerk');
  ui.cu = raw; ui.asClerk = !!(ck && ck.checked);
  if(!raw || !pw){ ui.err = 'ایمیل یا نام کاربری و رمز را وارد کنید.'; render(); return; }
  const email = raw.indexOf('@') < 0 ? raw.toLowerCase() + STAFF_MAIL : raw;
  ui.busy = true; ui.err = ''; render();
  try{
    const res = await fetch(SB_URL + '/auth/v1/token?grant_type=password', {
      method:'POST', headers:{apikey:SB_KEY, 'Content-Type':'application/json'}, body: JSON.stringify({email, password:pw})});
    const d = await res.json();
    if(!res.ok) throw {bad:true};
    setSession(d); try{sessionStorage.setItem('ord_fresh','1')}catch(e){} await ORD.afterLogin(); ui.busy = false; if(ORD.role() === 'clerk' || ORD.role() === 'inactive'){ render(); return; } await loadOwner();
  }catch(e){
    ui.busy = false;
    ui.err = (e && e.bad) ? 'نام کاربری/ایمیل یا رمز اشتباه است.' : 'ارتباط با سرور برقرار نشد.';
    render();
  }
}
function logout(){ try{sessionStorage.removeItem('ord_fresh')}catch(e){} clearSession(); ORD.reset(); O = {avail:[], codes:{}, bookings:[], visitors:[], invites:[], loaded:false}; ui.edit = null; ui.editB = null; ui.editR = null; ui.err = ''; render(); }
function ownerErr(e){
  if(e && e.status === 401){ clearSession(); O.loaded = false; ui.err = 'نشست منقضی شد؛ دوباره وارد شوید.'; }
  else ui.err = netMsg(e);
}
async function loadOwner(){
  ui.loading = true; render();
  try{
    const r = await Promise.all([
      sb('/rest/v1/avail?select=*&order=date.asc,from_time.asc', {auth:true}),
      sb('/rest/v1/day_codes?select=*', {auth:true}),
      sb('/rest/v1/bookings?select=*&order=date.asc,time.asc', {auth:true}),
      sb('/rest/v1/settings?select=key,value', {auth:true}),
      sb('/rest/v1/visitors?select=*&order=company.asc', {auth:true}),
      sb('/rest/v1/invites?select=*&order=date.asc,time.asc', {auth:true})]);
    O.avail = r[0]; O.codes = {}; r[1].forEach(x => O.codes[x.date] = x.code); O.bookings = r[2]; O.visitors = r[4]; O.invites = r[5]; O.loaded = true; ui.err = '';
    applySettings(r[3]); if(!ui.tplDirty) ui.tpl = null;
  }catch(e){ ownerErr(e); }
  ui.loading = false; render();
}
const ownerRanges = d => O.avail.filter(a => a.date === d).map(a => ({from:a.from_time, to:a.to_time}));

function daysTab(){
  const t = todayStr(), af = ui.af;
  if(!JC._req){ JC._req = 1; JC.loadCustom().then(render); }
  const dates = [...new Set(O.avail.map(a => a.date))].sort();
  let h = messagesCard(true) + (ui.editR ? rangeEditForm() : '') + `<section class="card"><h3>افزودن روز و بازه زمانی</h3>
    <label>تاریخ (تقویم شمسی با تعطیلات)</label><input id="a-date" type="hidden" value="${af.date}"><button type="button" class="datebtn" onclick="pickAvailDate()"><span>📅 ${af.date ? esc(fmtDate(af.date)) + JC.badgeIso(af.date) : 'انتخاب تاریخ از تقویم'}</span><span class="muted">تقویم ▾</span></button>
    <div class="row"><div><label for="a-from">از ساعت</label><input id="a-from" type="time" value="${af.from}"></div>
    <div><label for="a-to">تا ساعت</label><input id="a-to" type="time" value="${af.to}"></div><div></div></div>
    ${errHtml()}${btn('افزودن', 'addAvail()')}
    <p class="muted">برای یک روز می‌توانید چند بازه جدا اضافه کنید. هر نوبت ${faD(SLOT)} دقیقه است.</p></section>`;
  if(!dates.length) return h + `<p class="muted">هنوز روزی تعریف نشده.</p>`;
  return h + dates.map(d => {
    const ranges = O.avail.filter(a => a.date === d), total = slotsFrom(ownerRanges(d)).length, used = O.bookings.filter(b => b.date === d).length;
    return `<div class="day ${d < t ? 'past' : ''}">
      <div class="info"><b>${esc(fmtDate(d))}</b>${JC.badgeIso(d)}
        <div class="muted">${faD(used)} نوبت از ${faD(total)}</div>
        <div>${ranges.map(r => `<span class="chip"><button class="lnk" onclick="editRange('${r.id}')" aria-label="ویرایش بازه">${faD(r.from_time)} تا ${faD(r.to_time)} ✎</button><button class="x" onclick="delRange('${r.id}')" aria-label="حذف بازه">×</button></span>`).join('')}</div>
        <div class="actions">
          <button class="btn small" onclick="smsDay('${d}')">پیامک</button>
          <button class="btn small ghost" onclick="copyDay('${d}')">کپی پیام</button>
          <button class="btn small ghost" onclick="editCode('${d}')">تغییر کد</button>
          <button class="btn small ghost danger" onclick="delDay('${d}')">حذف روز</button>
        </div></div>
      <div class="stub"><span class="muted">کد روز</span><div class="code">${faD(O.codes[d] || '—')}</div></div>
    </div>`;
  }).join('');
}
const siteUrl = () => (location.protocol.indexOf('http') === 0 ? location.href.split('#')[0].split('?')[0] : SITE_URL) + '?visit';
function dayMsg(d){ return fillTpl(tplOf('day'), {date:d}); }
function smsDay(d){ location.href = 'sms:?&body=' + encodeURIComponent(dayMsg(d)); }
function copyDay(d){ copyText(dayMsg(d)); }

async function ensureCode(date){
  const used = new Set(Object.values(O.codes));
  for(let i = 0; i < 15; i++){
    const code = String(1000 + Math.floor(Math.random() * 9000));
    if(used.has(code)) continue;
    try{
      await sb('/rest/v1/day_codes', {method:'POST', auth:true, body:{date, code}, prefer:'return=minimal'});
      O.codes[date] = code; return;
    }catch(e){
      if(e && e.status === 409){
        used.add(code);
        const ex = await sb('/rest/v1/day_codes?date=eq.' + date + '&select=code', {auth:true});
        if(ex && ex.length){ O.codes[date] = ex[0].code; return; }
        continue;
      }
      throw e;
    }
  }
  throw {message:'ساخت کد ناموفق بود'};
}
function pickAvailDate(){ const keep = {from:($('#a-from') || {}).value || '', to:($('#a-to') || {}).value || ''}; JC.openPicker(ui.af.date, iso => { ui.af = {date:iso, from:keep.from, to:keep.to}; render(); }, {minIso:todayStr()}); }
async function addAvail(){
  const date = $('#a-date').value, from = $('#a-from').value, to = $('#a-to').value;
  ui.af = {date, from, to};
  if(!date || !from || !to){ ui.err = 'تاریخ و ساعت‌ها را کامل وارد کنید.'; render(); return; }
  if(date < todayStr()){ ui.err = 'تاریخ گذشته قابل انتخاب نیست.'; render(); return; }
  { const jd = JC.isoToJ(date), hn = JC.holiday(jd.y, jd.m, jd.d) || (JC.isFriday(jd.y, jd.m, jd.d) ? 'جمعه' : ''); if(hn && !confirm('این روز تعطیل است (' + hn + '). مطمئنید که می‌خواهید آن را اضافه کنید؟')) return; }
  if(toMin(to) - toMin(from) < SLOT){ ui.err = 'بازه باید حداقل ' + faD(SLOT) + ' دقیقه باشد.'; render(); return; }
  ui.busy = true; ui.err = ''; render();
  try{
    await sb('/rest/v1/avail', {method:'POST', auth:true, body:{date, from_time:from, to_time:to}, prefer:'return=minimal'});
    if(!O.codes[date]) await ensureCode(date);
    ui.busy = false; await loadOwner(); toast('اضافه شد');
  }catch(e){ ui.busy = false; ownerErr(e); render(); }
}
async function delRange(id){
  const r = O.avail.find(a => a.id === id); if(!r) return;
  const rest = O.avail.filter(a => a.id !== id && a.date === r.date).map(a => ({from:a.from_time, to:a.to_time}));
  const still = slotsFrom(rest);
  const orphan = O.bookings.filter(b => b.date === r.date && !still.includes(b.time));
  if(!confirm(orphan.length ? 'این بازه و ' + faD(orphan.length) + ' نوبت ثبت‌شده در آن حذف شود؟' : 'این بازه حذف شود؟')) return;
  try{
    await sb('/rest/v1/avail?id=eq.' + id, {method:'DELETE', auth:true});
    for(const b of orphan) await sb('/rest/v1/bookings?id=eq.' + b.id, {method:'DELETE', auth:true});
    if(!rest.length) await sb('/rest/v1/day_codes?date=eq.' + r.date, {method:'DELETE', auth:true});
    await loadOwner();
  }catch(e){ ownerErr(e); render(); }
}
async function delDay(d){
  const n = O.bookings.filter(b => b.date === d).length;
  if(!confirm(n ? 'این روز و ' + faD(n) + ' نوبت ثبت‌شده‌اش حذف شود؟' : 'این روز حذف شود؟')) return;
  try{
    await sb('/rest/v1/bookings?date=eq.' + d, {method:'DELETE', auth:true});
    await sb('/rest/v1/avail?date=eq.' + d, {method:'DELETE', auth:true});
    await sb('/rest/v1/day_codes?date=eq.' + d, {method:'DELETE', auth:true});
    await loadOwner();
  }catch(e){ ownerErr(e); render(); }
}

function bookingsTab(){
  const t = todayStr();
  const sorted = O.bookings.slice().sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const up = sorted.filter(b => b.date >= t), past = sorted.filter(b => b.date < t);
  if(!sorted.length) return `${errHtml()}<p class="muted">هنوز نوبتی ثبت نشده.</p><button class="btn ghost" onclick="loadOwner()">به‌روزرسانی</button>`;
  const group = list => {
    const ds = [...new Set(list.map(b => b.date))];
    return ds.map(d => `<section class="card"><h3>${esc(fmtDate(d))}</h3>` + list.filter(b => b.date === d).map(b => `
      <div class="bk"><div class="time">${faD(b.time)}</div>
        <div style="flex:1"><b>${esc(b.name)}</b><div class="muted">${esc(b.company)} · <a href="tel:${esc(b.phone)}">${esc(faD(b.phone))}</a></div>${b.product_group ? `<div class="muted">گروه کالایی: ${esc(b.product_group)}</div>` : ''}${b.plan ? `<div class="plan">${esc(b.plan)}</div>` : ''}</div>
        <div class="vstack"><button class="btn small ghost" onclick="editBooking('${b.id}')">ویرایش</button><button class="btn small ghost danger" onclick="cancelBooking('${b.id}')">لغو</button></div></div>`).join('') + `</section>`).join('');
  };
  return (ui.editB ? bookingEditForm() : errHtml()) + `<button class="btn small ghost" style="margin-bottom:12px" onclick="loadOwner()">به‌روزرسانی</button>` +
    (up.length ? group(up) : `<p class="muted">نوبت پیش‌رویی وجود ندارد.</p>`) +
    (past.length ? `<h3 class="muted" style="margin:18px 0 8px">گذشته</h3><div style="opacity:.6">${group(past)}</div>` : '');
}
async function cancelBooking(id){
  if(!confirm('این نوبت لغو شود؟')) return;
  try{ await sb('/rest/v1/bookings?id=eq.' + id, {method:'DELETE', auth:true}); await loadOwner(); }
  catch(e){ ownerErr(e); render(); }
}

/* ---------- قرارداد و شرایط ---------- */
const SETTLE_TYPES = ['نقد', 'چک', 'باروک', 'سفته', 'برات'];
function blankTerms(){ return {settlement:[{type:'نقد', days:'', discount:''}], returns:{mode:'', percent:'', notes:'', price:'', deduct:''}, margins:[], extras:[], volumes:[], tiers:[], vip:{has:'', percent:'', gifts:''}}; }
let TE = blankTerms();
function normTerms(t){
  if(!t || typeof t !== 'object') return blankTerms();
  const v = x => x == null ? '' : x, arr = a => Array.isArray(a) ? a : [], rt = t.returns || {}, vp = t.vip || {};
  const vol = r => ({scope:v(r.scope), condition:v(r.condition), kind:r.kind === 'amount' ? 'amount' : 'percent', value:v(r.value)});
  return {
    settlement: arr(t.settlement).map(r => ({type:v(r.type), days:v(r.days), discount:v(r.discount)})),
    returns: {mode:v(rt.mode), percent:v(rt.percent), notes:v(rt.notes), price:v(rt.price), deduct:v(rt.deduct)},
    margins: arr(t.margins).map(r => ({scope:v(r.scope), percent:v(r.percent)})),
    extras: arr(t.extras).map(r => ({scope:v(r.scope), kind:r.kind === 'plan' ? 'plan' : 'percent', value:v(r.value)})),
    volumes: arr(t.volumes).map(vol), tiers: arr(t.tiers).map(vol),
    vip: {has:v(vp.has), percent:v(vp.percent), gifts:v(vp.gifts)}
  };
}
const newRow = k => k === 'settlement' ? {type:'', days:'', discount:''} : k === 'margins' ? {scope:'', percent:''} :
  k === 'extras' ? {scope:'', kind:'percent', value:''} : {scope:'', condition:'', kind:'percent', value:''};
const num = x => { const n = parseFloat(enD(String(x == null ? '' : x)).replace(/٫/g, '.').replace(/,/g, '').trim()); return isFinite(n) ? n : null; };

function teHtml(){
  const t = TE;
  const I = (k, i, f, val, ph, mode, extra) => `<input data-k="${k}" data-i="${i}" data-f="${f}" value="${esc(val)}" placeholder="${esc(ph || '')}" ${mode ? 'inputmode="' + mode + '"' : ''} ${extra || ''} autocomplete="off">`;
  const S = (k, i, f, val, opts) => `<select data-k="${k}" data-i="${i}" data-f="${f}" onchange="teChange()">${opts.map(o => `<option value="${o[0]}" ${o[0] === val ? 'selected' : ''}>${o[1]}</option>`).join('')}</select>`;
  const D = (k, i) => `<button class="btn small ghost danger" onclick="teDel('${k}',${i})">حذف ردیف</button>`;
  const A = (k, label) => `<button class="btn small ghost" onclick="teAdd('${k}')">+ ${label}</button>`;
  const L = txt => `<label>${txt}</label>`;
  const volRows = k => t[k].map((r, i) => `<div class="trow">${L('کالا یا گروه کالایی')}${I(k, i, 'scope', r.scope, 'مثلاً لبنیات')}${L('شرط حجم / پله')}${I(k, i, 'condition', r.condition, 'مثلاً بالای ۱۰۰ کارتن')}<div class="g2"><div>${L('نوع')}${S(k, i, 'kind', r.kind, [['percent', 'درصد'], ['amount', 'مبلغ']])}</div><div>${L(r.kind === 'amount' ? 'مبلغ' : 'درصد')}${I(k, i, 'value', r.value, '۰', r.kind === 'amount' ? '' : 'decimal')}</div></div>${D(k, i)}</div>`).join('');
  let h = `<datalist id="stl">${SETTLE_TYPES.map(x => `<option value="${x}"></option>`).join('')}</datalist>`;
  h += `<h3>۱. شرایط تسویه</h3><p class="muted">هر روش پرداخت (نقد، چک…) با مدت و درصد تخفیف خودش. برای نقد، درصد تخفیف خرید نقدی را بنویسید.</p>`;
  h += t.settlement.map((r, i) => `<div class="trow"><div class="g3"><div>${L('روش')}${I('settlement', i, 'type', r.type, 'نقد / چک', '', 'list="stl"')}</div><div>${L('مدت (روز)')}${I('settlement', i, 'days', r.days, '۰', 'numeric')}</div><div>${L('تخفیف ٪')}${I('settlement', i, 'discount', r.discount, '۰', 'decimal')}</div></div>${D('settlement', i)}</div>`).join('') + A('settlement', 'افزودن روش تسویه');
  h += `<h3>۲. مارژین پایه</h3><p class="muted">روی یک کالا یا چند گروه کالایی، چند درصد از مصرف.</p>`;
  h += t.margins.map((r, i) => `<div class="trow"><div class="g21"><div>${L('کالا یا گروه کالایی')}${I('margins', i, 'scope', r.scope, 'مثلاً لبنیات')}</div><div>${L('درصد')}${I('margins', i, 'percent', r.percent, '۰', 'decimal')}</div></div>${D('margins', i)}</div>`).join('') + A('margins', 'افزودن مارژین');
  h += `<h3>۳. مارژین مازاد یا طرح فروش</h3><p class="muted">درصدی، یا طرح فروش ویژه روی کالا یا گروه کالایی.</p>`;
  h += t.extras.map((r, i) => `<div class="trow">${L('کالا یا گروه کالایی')}${I('extras', i, 'scope', r.scope, 'مثلاً لبنیات')}<div class="g2"><div>${L('نوع')}${S('extras', i, 'kind', r.kind, [['percent', 'درصد'], ['plan', 'طرح فروش ویژه']])}</div><div>${L(r.kind === 'plan' ? 'شرح طرح' : 'درصد')}${I('extras', i, 'value', r.value, r.kind === 'plan' ? 'مثلاً ۱۲ تا ۱ رایگان' : '۰', r.kind === 'plan' ? '' : 'decimal')}</div></div>${D('extras', i)}</div>`).join('') + A('extras', 'افزودن مورد');
  h += `<h3>۴. تخفیفات پلکانی</h3><p class="muted">تخفیف به‌صورت پله‌ای بر اساس مقدار یا مبلغ خرید.</p>` + volRows('tiers') + A('tiers', 'افزودن تخفیف پلکانی');
  h += `<h3>۵. تخفیفات حجمی</h3><p class="muted">درصد یا مبلغ، روی کالا یا گروه کالایی، بر اساس حجم خرید.</p>` + volRows('volumes') + A('volumes', 'افزودن تخفیف حجمی');
  h += `<h3>۶. طرح VIP یا هدایا</h3><select data-k="vip" data-f="has" onchange="teChange()"><option value="">انتخاب کنید</option>` +
    [['yes', 'قرارداد VIP دارد'], ['no', 'ندارد']].map(o => `<option value="${o[0]}" ${t.vip.has === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('') + `</select>`;
  if(t.vip.has === 'yes') h += L('درصد VIP') + `<input data-k="vip" data-f="percent" value="${esc(t.vip.percent)}" inputmode="decimal" autocomplete="off">`;
  h += L('هدایا یا توضیحات طرح VIP') + `<textarea data-k="vip" data-f="gifts" rows="2">${esc(t.vip.gifts)}</textarea>`;
  h += `<h3>۷. شرایط مرجوعی</h3><select data-k="returns" data-f="mode" onchange="teChange()"><option value="">انتخاب کنید</option>` +
    [['full', '۱۰۰٪ مبلغ مرجوعی'], ['percent', 'درصدی از مصرف'], ['none', 'ندارد']].map(o => `<option value="${o[0]}" ${t.returns.mode === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('') + `</select>`;
  if(t.returns.mode === 'percent') h += L('درصد مرجوعی') + `<input data-k="returns" data-f="percent" value="${esc(t.returns.percent)}" inputmode="decimal" autocomplete="off">`;
  if(t.returns.mode === 'full' || t.returns.mode === 'percent'){
    h += L('مبنای قیمت مرجوعی') + `<select data-k="returns" data-f="price" onchange="teChange()">` + [['', 'انتخاب کنید'], ['old', 'به قیمت خرید قدیم'], ['new', 'به قیمت خرید جدید']].map(o => `<option value="${o[0]}" ${t.returns.price === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('') + `</select>`;
    h += L('نحوه کسر') + `<select data-k="returns" data-f="deduct" onchange="teChange()">` + [['', 'انتخاب کنید'], ['usage', 'کسر درصد از مصرف'], ['base', 'کسر درصد از پایه']].map(o => `<option value="${o[0]}" ${t.returns.deduct === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('') + `</select>`;
  }
  h += L('توضیحات کامل مرجوعی') + `<textarea data-k="returns" data-f="notes" rows="2">${esc(t.returns.notes)}</textarea>`;
  return h;
}
function teSync(){
  if(!TE) return;
  document.querySelectorAll('#tedit [data-k]').forEach(e => {
    const k = e.getAttribute('data-k'), f = e.getAttribute('data-f'), i = e.getAttribute('data-i');
    if(i === null || i === undefined){ if(TE[k]) TE[k][f] = e.value; }
    else if(TE[k] && TE[k][+i]) TE[k][+i][f] = e.value;
  });
}
function teRender(){ const d = $('#tedit'); if(d) d.innerHTML = teHtml(); }
function teAdd(k){ teSync(); TE[k].push(newRow(k)); teRender(); }
function teDel(k, i){ teSync(); TE[k].splice(+i, 1); teRender(); }
function teChange(){ teSync(); teRender(); }

function cleanTerms(t){
  const s = x => String(x == null ? '' : x).trim();
  const vol = r => ({scope:s(r.scope), condition:s(r.condition), kind:r.kind, value:r.kind === 'percent' ? num(r.value) : s(r.value)});
  const volOk = r => r.scope || r.condition || (r.value !== null && r.value !== '');
  return {
    settlement: t.settlement.map(r => ({type:s(r.type), days:num(r.days), discount:num(r.discount)})).filter(r => r.type || r.days !== null || r.discount !== null),
    returns: {mode:t.returns.mode, percent:t.returns.mode === 'percent' ? num(t.returns.percent) : null, notes:s(t.returns.notes), price:s(t.returns.price), deduct:s(t.returns.deduct)},
    margins: t.margins.map(r => ({scope:s(r.scope), percent:num(r.percent)})).filter(r => r.scope || r.percent !== null),
    extras: t.extras.map(r => ({scope:s(r.scope), kind:r.kind, value:r.kind === 'percent' ? num(r.value) : s(r.value)})).filter(r => r.scope || (r.value !== null && r.value !== '')),
    volumes: t.volumes.map(vol).filter(volOk), tiers: (t.tiers || []).map(vol).filter(volOk),
    vip: {has:t.vip.has, percent:t.vip.has === 'yes' ? num(t.vip.percent) : null, gifts:s(t.vip.gifts)}
  };
}
function validateTerms(c, partial){
  const pct = x => x !== null && x >= 0 && x <= 100;
  if(!partial && !c.settlement.length) return 'حداقل یک روش تسویه وارد کنید.';
  for(const r of c.settlement){
    if(!r.type) return 'نوع روش تسویه را وارد کنید (مثلاً نقد یا چک).';
    if(r.days !== null && (r.days < 0 || r.days > 365)) return 'مدت تسویه باید بین ۰ تا ۳۶۵ روز باشد.';
    if(r.discount !== null && !pct(r.discount)) return 'درصد تخفیف تسویه باید بین ۰ تا ۱۰۰ باشد.';
  }
  if(!partial && !c.returns.mode) return 'شرایط مرجوعی را انتخاب کنید.';
  if(c.returns.mode === 'percent' && !pct(c.returns.percent)) return 'درصد مرجوعی را (۰ تا ۱۰۰) وارد کنید.';
  for(const r of c.margins){ if(!r.scope || !pct(r.percent)) return 'برای هر مارژین، کالا یا گروه و درصد (۰ تا ۱۰۰) را وارد کنید.'; }
  for(const r of c.extras){
    if(!r.scope || r.value === '' || r.value === null) return 'برای هر مورد مازاد/طرح فروش، کالا یا گروه و مقدار را وارد کنید.';
    if(r.kind === 'percent' && !pct(r.value)) return 'درصد مازاد باید بین ۰ تا ۱۰۰ باشد.';
  }
  for(const r of c.volumes.concat(c.tiers)){
    if(!r.scope || !r.condition || r.value === '' || r.value === null) return 'برای هر تخفیف حجمی یا پلکانی، کالا یا گروه، شرط و مقدار را وارد کنید.';
    if(r.kind === 'percent' && !pct(r.value)) return 'درصد تخفیف باید بین ۰ تا ۱۰۰ باشد.';
  }
  if(!partial && !c.vip.has) return 'وضعیت طرح VIP را انتخاب کنید.';
  if(c.vip.has === 'yes' && !pct(c.vip.percent)) return 'درصد VIP را (۰ تا ۱۰۰) وارد کنید.';
  return '';
}
/* ساختار قدیمی برای تابع‌های سرور (book_slot / invite_confirm) */
function legacyTerms(c){
  const extra = [c.returns.price === 'old' ? 'قیمت خرید قدیم' : c.returns.price === 'new' ? 'قیمت خرید جدید' : '', c.returns.deduct === 'usage' ? 'کسر از مصرف' : c.returns.deduct === 'base' ? 'کسر از پایه' : '', c.returns.notes].filter(Boolean).join(' — ');
  return {settlement:c.settlement, returns:{mode:c.returns.mode, percent:c.returns.percent, notes:extra}, margins:c.margins, extras:c.extras, volumes:c.volumes, vip:{has:c.vip.has, percent:c.vip.percent}};
}
/* تبدیل شرایط به متن برای دیتابیس اطلاعات شرکت‌ها */
function termsToText(c){
  const p = x => x === null || x === '' || x === undefined ? '' : x + '٪';
  const set = r => `${r.type}${r.days ? ' ' + r.days + ' روزه' : ''}${r.discount !== null && r.discount !== undefined ? ' — ' + r.discount + '٪ تخفیف' : ''}`;
  const vol = r => `${r.scope} — ${r.condition}: ${r.kind === 'amount' ? r.value + ' (مبلغ)' : r.value + '٪'}`;
  const cash = c.settlement.filter(r => /نقد/.test(r.type)), oth = c.settlement.filter(r => !/نقد/.test(r.type));
  const rt = c.returns, vp = c.vip;
  const ret = [rt.mode === 'full' ? '۱۰۰٪ مبلغ مرجوعی' : rt.mode === 'percent' ? p(rt.percent) + ' از مصرف' : rt.mode === 'none' ? 'مرجوعی ندارد' : '',
    rt.price === 'old' ? 'به قیمت خرید قدیم' : rt.price === 'new' ? 'به قیمت خرید جدید' : '', rt.deduct === 'usage' ? 'کسر درصد از مصرف' : rt.deduct === 'base' ? 'کسر درصد از پایه' : '', rt.notes].filter(Boolean).join(' — ');
  return {
    cash_terms: cash.map(set).join('؛ '), cheque_terms: oth.map(set).join('؛ '),
    margin: c.margins.map(r => `${r.scope}: ${p(r.percent)}`).join('؛ '),
    extra_discounts: c.extras.map(r => `${r.scope}: ${r.kind === 'plan' ? 'طرح فروش — ' + r.value : p(r.value)}`).join('؛ '),
    tier_discounts: c.tiers.map(vol).join('؛ '), volume_discounts: c.volumes.map(vol).join('؛ '),
    vip_gifts: [vp.has === 'yes' ? 'VIP دارد' + (vp.percent !== null ? ' — ' + p(vp.percent) : '') : vp.has === 'no' ? 'VIP ندارد' : '', vp.gifts ? 'هدایا: ' + vp.gifts : ''].filter(Boolean).join(' — '),
    returns_terms: ret
  };
}
function termsSummary(t){
  t = t || {};
  const li = x => `<li>${x}</li>`, p = x => faD(x) + '٪', L = a => a.length ? '<ul>' + a.join('') + '</ul>' : '<div class="muted">—</div>';
  const set = (t.settlement || []).map(r => li(`${esc(r.type)}${r.days ? ' ' + faD(r.days) + ' روزه' : ''}${r.discount ? ' — ' + p(r.discount) + ' تخفیف' : ''}`));
  const rt = t.returns || {};
  const ret = rt.mode === 'full' ? '۱۰۰٪ مرجوعی' : rt.mode === 'percent' ? p(rt.percent) + ' از مصرف' : rt.mode === 'none' ? 'ندارد' : '—';
  const mar = (t.margins || []).map(r => li(`${esc(r.scope)}: ${p(r.percent)}`));
  const ext = (t.extras || []).map(r => li(`${esc(r.scope)}: ${r.kind === 'plan' ? 'طرح فروش ویژه — ' + esc(r.value) : p(r.value)}`));
  const vol = (t.volumes || []).map(r => li(`${esc(r.scope)} — ${esc(r.condition)}: ${r.kind === 'amount' ? esc(faD(r.value)) + ' (مبلغ)' : p(r.value)}`));
  const vp = t.vip || {};
  const vip = vp.has === 'yes' ? 'دارد' + (vp.percent != null ? ' — ' + p(vp.percent) : '') : vp.has === 'no' ? 'ندارد' : '—';
  return `<div class="tsum"><b>تسویه</b>${L(set)}<b>مرجوعی</b><div>${ret}${rt.notes ? ' — ' + esc(rt.notes) : ''}</div><b>مارژین پایه</b>${L(mar)}<b>تخفیف مازاد</b>${L(ext)}<b>تخفیف حجمی</b>${L(vol)}<b>VIP افق پلاس</b><div>${vip}</div></div>`;
}

/* ---------- دعوت‌نامه‌های شخصی (مدیر) ---------- */
const invState = i => i.status === 'confirmed' ? 'confirmed' : i.status === 'cancelled' ? 'cancelled' :
  (i.status === 'sent' && new Date(i.expires_at) > new Date()) ? 'active' : 'expired';
const INV_LABEL = {active:'در انتظار ثبت', confirmed:'ثبت شد', cancelled:'لغو شده', expired:'منقضی'};
function freeSlots(date){
  const taken = new Set(O.bookings.filter(b => b.date === date).map(b => b.time));
  O.invites.filter(i => i.date === date && invState(i) === 'active').forEach(i => taken.add(i.time));
  const isToday = date === todayStr(), now = nowMin();
  return slotsFrom(ownerRanges(date)).filter(x => !taken.has(x) && !(isToday && toMin(x) <= now));
}
function invMsg(i){ return fillTpl(tplOf('invite'), {date:i.date, time:i.time, name:i.name, code:i.code}); }
/* ===== ساخت دسته‌ای دعوت‌نامه شخصی (بدون محدودیت تعداد؛ روزها و ساعت‌های آزاد به ترتیب پر می‌شوند) ===== */
function batchInvCard(dates){
  const t = todayStr();
  return `<section class="card"><h3>ساخت چند دعوت‌نامه با هم</h3>
    <p class="muted">هر خط یک ویزیتور: <b>شماره موبایل، نام</b> (نام اختیاری). از روز انتخاب‌شده شروع می‌کند و به ترتیب ساعت‌های آزاد را پر می‌کند و اگر روز پر شد به روز بعدیِ دارای زمان آزاد می‌رود؛ تعداد دعوت‌نامه محدود نیست.</p>
    <label for="bi-date">شروع از روز</label>
    <select id="bi-date">${dates.map(d => `<option value="${d}">${esc(fmtDate(d))} ${JC.badgeIso(d).replace(/<[^>]+>/g, '')}</option>`).join('')}</select>
    <label for="bi-list">شماره‌ها (هر خط یک نفر)</label>
    <textarea id="bi-list" rows="5" dir="ltr" placeholder="09121234567, علی رضایی&#10;09351234567, شرکت نمونه"></textarea>
    ${ui.batchRes ? `<div class="muted" style="margin:8px 0">${ui.batchRes.map(r => r.err ? `<div style="color:var(--bad)">✗ ${esc(r.ln || '')} — ${esc(r.err)}</div>` : `<div>✓ ${esc(r.name || r.ph)} — ${esc(fmtDate(r.date))} ساعت ${faD(r.time)} — کد ${faD(r.code)} <a href="#" onclick="batchInvSms('${r.code}');return false">پیامک</a> · <a href="#" onclick="batchInvCopy('${r.code}');return false">کپی پیام</a></div>`).join('')}</div>` : ''}
    <button class="btn block" ${ui.busy ? 'disabled' : ''} onclick="batchInvites()">ساخت دعوت‌نامه‌ها</button></section>`;
}
function batchInvFind(code){ return (O.invites || []).find(i => String(i.code) === String(code)); }
function batchInvSms(code){ const i = batchInvFind(code); if(i) smsInv(i.id); }
function batchInvCopy(code){ const i = batchInvFind(code); if(i) copyInv(i.id); }
async function batchInvites(){
  const lines = ($('#bi-list').value || '').split('\n').map(s => s.trim()).filter(Boolean);
  if(!lines.length){ toast('حداقل یک شماره وارد کنید.'); return; }
  const t = todayStr(), dates = [...new Set(O.avail.map(a => a.date))].filter(d => d >= t).sort();
  let di = Math.max(0, dates.indexOf($('#bi-date').value));
  const used = {}, results = [];
  ui.busy = true; ui.batchRes = null; render();
  for(const ln of lines){
    const parts = ln.split(/[,،\t]/), ph = normPhone(parts[0]), name = parts.slice(1).join(' ').trim();
    if(ph.length < 10){ results.push({ln, err:'شماره نامعتبر'}); continue; }
    let placed = false;
    while(di < dates.length && !placed){
      const d = dates[di], free = freeSlots(d).filter(x => !(used[d] || []).includes(x));
      if(!free.length){ di++; continue; }
      const time = free[0];
      try{
        const r = await sb('/rest/v1/rpc/create_invite', {method:'POST', auth:true, body:{p_date:d, p_time:time, p_phone:ph, p_name:name, p_hours:48}});
        (used[d] = used[d] || []).push(time);
        results.push({ph, name, date:d, time, code:(r && (r.code || (r[0] && r[0].code))) || ''}); placed = true;
      }catch(e){
        const m = (e && e.message) || '';
        if(m.indexOf('taken') > -1 || m.indexOf('invalid_time') > -1){ (used[d] = used[d] || []).push(time); continue; }
        results.push({ln, err:m || 'خطا'}); placed = true;
      }
    }
    if(!placed && !results.some(r => r.ln === ln)) results.push({ln, err:'زمان آزاد کافی نیست'});
  }
  try{ await loadOwner(); }catch(e){}
  ui.busy = false; ui.batchRes = results; render();
}

function invitesTab(){ const t = todayStr(), dates = [...new Set(O.avail.map(a => a.date))].filter(d => d >= t).sort(); return messagesCard(false) + invitesTabBase() + (dates.length ? batchInvCard(dates) : ''); }
function invitesTabBase(){
  const t = todayStr(), I = ui.inv;
  const dates = [...new Set(O.avail.map(a => a.date))].filter(d => d >= t).sort();
  const date = dates.includes(I.date) ? I.date : (dates[0] || '');
  const free = date ? freeSlots(date) : [];
  const time = free.includes(I.time) ? I.time : (free[0] || '');
  let h = '';
  if(ui.lastInv){
    const l = ui.lastInv;
    h += `<section class="card"><h3>دعوت‌نامه ساخته شد</h3><div class="stubbox"><span class="muted">کد دعوت‌نامه</span><div class="code">${faD(l.code)}</div></div>
      <p class="muted">${esc(fmtDate(l.date))}، ساعت ${faD(l.time)}${l.name ? ' — ' + esc(l.name) : ''}</p>
      <div class="actions"><button class="btn small" onclick="smsInv('${l.id}')">پیامک</button><button class="btn small ghost" onclick="copyInv('${l.id}')">کپی پیام</button>
      <button class="btn small ghost" onclick="ui.lastInv=null;render()">بستن</button></div></section>`;
  }
  if(!dates.length){
    h += `<p class="muted">برای ساخت دعوت‌نامه، اول از تب «روزها» یک روز و بازه زمانی اضافه کنید.</p>`;
  } else {
    h += `<section class="card"><h3>دعوت‌نامه شخصی</h3>
      <p class="muted">یک زمان مشخص را برای یک ویزیتور نگه می‌دارد و کد اختصاصی می‌سازد. تا وقتی ثبت نشود، برای کس دیگری قابل ارسال نیست.</p>
      <label for="iv-date">روز</label>
      <select id="iv-date" onchange="invChange()">${dates.map(d => `<option value="${d}" ${d === date ? 'selected' : ''}>${esc(fmtDate(d))}</option>`).join('')}</select>
      <label for="iv-time">ساعت (فقط زمان‌های آزاد)</label>
      <select id="iv-time">${free.length ? free.map(x => `<option value="${x}" ${x === time ? 'selected' : ''}>${faD(x)}</option>`).join('') : '<option value="">زمان آزادی نیست</option>'}</select>
      <label for="iv-phone">شماره موبایل ویزیتور</label>
      <input id="iv-phone" list="vlist" inputmode="tel" autocomplete="off" value="${esc(I.phone)}">
      <datalist id="vlist">${O.visitors.map(v => `<option value="${esc(v.phone)}">${esc(v.company)} — ${esc(v.name)}</option>`).join('')}</datalist>
      <label for="iv-name">نام (اختیاری)</label><input id="iv-name" value="${esc(I.name)}">
      <label for="iv-hours">مدت نگه‌داشتن زمان</label>
      <select id="iv-hours">${[[24, '۲۴ ساعت'], [48, '۴۸ ساعت'], [72, '۷۲ ساعت'], [168, 'یک هفته']].map(o => `<option value="${o[0]}" ${+I.hours === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('')}</select>
      ${errHtml()}${btn('ساخت دعوت‌نامه', 'createInvite()')}</section>`;
  }
  const order = {active:0, confirmed:1, expired:2, cancelled:3};
  const list = O.invites.slice().sort((a, b) => order[invState(a)] - order[invState(b)] || (a.date + a.time).localeCompare(b.date + b.time));
  const pending = list.filter(i => invState(i) === 'active').length;
  h += `<h3 style="margin:16px 0 8px">لیست دعوت‌نامه‌ها <span class="muted">(${faD(pending)} در انتظار ثبت)</span></h3>`;
  if(!list.length) return h + `<p class="muted">هنوز دعوت‌نامه‌ای ساخته نشده.</p>`;
  return h + `<section class="card">` + list.map(i => {
    const st = invState(i), open = st === 'active';
    const exp = open ? `<div class="muted">نگه‌داری تا ${esc(new Date(i.expires_at).toLocaleString('fa-IR-u-ca-persian', {month:'long', day:'numeric', hour:'2-digit', minute:'2-digit'}))}</div>` : '';
    return `<div class="bk ${open || st === 'confirmed' ? '' : 'dim'}"><div class="time">${faD(i.time)}</div>
      <div style="flex:1"><b>${esc(fmtDate(i.date))}</b>
        <div class="muted">${esc(i.name || '—')} · <a href="tel:${esc(i.phone)}">${esc(faD(i.phone))}</a></div>
        <div><span class="chip st-${st}">${INV_LABEL[st]}</span> ${open || st === 'confirmed' ? 'کد: ' + faD(i.code) : ''}</div>${exp}</div>
      <div class="vstack">${open || st === 'confirmed' ? `<button class="btn small" onclick="smsInv('${i.id}')">پیامک</button><button class="btn small ghost" onclick="copyInv('${i.id}')">کپی</button>` : ''}
        ${open ? `<button class="btn small ghost danger" onclick="cancelInv('${i.id}')">لغو</button>` : ''}</div></div>`;
  }).join('') + `</section>`;
}
function readInv(){
  ui.inv = {date:$('#iv-date').value, time:$('#iv-time') ? $('#iv-time').value : '', phone:$('#iv-phone').value, name:$('#iv-name').value, hours:+$('#iv-hours').value || 48};
}
function invChange(){ readInv(); ui.inv.time = ''; render(); }
async function createInvite(){
  readInv(); const I = ui.inv, ph = normPhone(I.phone);
  if(!I.date || !I.time){ ui.err = 'روز و ساعت را انتخاب کنید.'; render(); return; }
  if(ph.length < 10){ ui.err = 'شماره موبایل معتبر نیست.'; render(); return; }
  const known = O.visitors.find(v => v.phone === ph);
  const name = I.name.trim() || (known ? known.name : '');
  ui.busy = true; ui.err = ''; render();
  try{
    const r = await sb('/rest/v1/rpc/create_invite', {method:'POST', auth:true, body:{p_date:I.date, p_time:I.time, p_phone:ph, p_name:name, p_hours:I.hours}});
    ui.busy = false; ui.inv = {date:I.date, time:'', phone:'', name:'', hours:I.hours};
    await loadOwner();
    const made = O.invites.find(x => x.code === r.code);
    ui.lastInv = made || {id:null, code:r.code, date:I.date, time:I.time, phone:ph, name};
    render();
  }catch(e){
    ui.busy = false;
    const m = (e && e.message) || '';
    if(m.indexOf('taken') > -1) ui.err = 'این زمان قبلاً رزرو شده یا برای کس دیگری نگه داشته شده است.';
    else if(m.indexOf('invalid_time') > -1) ui.err = 'این زمان خارج از بازه‌های تعریف‌شده است.';
    else if(m.indexOf('invalid_phone') > -1) ui.err = 'شماره موبایل معتبر نیست.';
    else ownerErr(e);
    render();
  }
}
const invById = id => O.invites.find(i => i.id === id) || (ui.lastInv && ui.lastInv.id === id ? ui.lastInv : null);
function smsInv(id){ const i = invById(id); if(i) location.href = 'sms:?&body=' + encodeURIComponent(invMsg(i)); }
function copyInv(id){ const i = invById(id); if(i) copyText(invMsg(i)); }
async function cancelInv(id){
  if(!confirm('این دعوت‌نامه لغو شود و زمان آزاد شود؟')) return;
  try{ await sb('/rest/v1/invites?id=eq.' + id, {method:'PATCH', auth:true, body:{status:'cancelled'}, prefer:'return=minimal'}); await loadOwner(); }
  catch(e){ ownerErr(e); render(); }
}

/* ===================================================================
   پیام‌ها (قالب‌ها)، توضیحات ویزیت و «برنامه ویزیت» (جدول نوبت‌دهی پیامی)
   - قالب‌ها و برنامه در جدول settings ذخیره می‌شوند (کلیدهای msg_templates و visit_plan)
   =================================================================== */
const TPL_DEFAULT = {
  day: 'کد نوبت‌گیری برای {تاریخ}: {کد}\nلطفاً کد را در صفحه نوبت‌دهی وارد کنید و زمان ویزیت را انتخاب کنید.\n{اخطار}\n{لینک}',
  invite: 'سلام{نام}. نوبت ویزیت شما {تاریخ} ساعت {ساعت} نگه داشته شده است.\nکد شما: {کد}\n{اخطار}\nبرای تأیید، از لینک زیر با کد و شماره موبایل خود وارد شوید:\n{لینک}',
  plan: 'سلام{نام}. ویزیت شما برای {تاریخ} برنامه‌ریزی شده است.\n{توضیحات}\n{اخطار}\nکد نوبت‌گیری: {کد}\nبرای ثبت ساعت ویزیت، از لینک زیر وارد شوید:\n{لینک}'
};
const TPL_PH = ['تاریخ', 'تاریخ_عددی', 'روز_هفته', 'روز', 'ماه', 'سال', 'ساعت', 'کد', 'نام', 'لینک', 'اخطار', 'توضیحات'];
let TPL = {}, PLAN = [];
const parseJ = (v, d) => { try{ if(v == null || v === '') return d; const x = typeof v === 'string' ? JSON.parse(v) : v; return x == null ? d : x; }catch(e){ return d; } };
const tplOf = k => (TPL && TPL[k] != null && String(TPL[k]).trim() !== '') ? TPL[k] : TPL_DEFAULT[k];
function tplVars(o){
  const v = {}, p2 = n => String(n).padStart(2, '0');
  if(o.date){
    const j = JC.isoToJ(o.date);
    v['تاریخ'] = JC.WD[JC.wdJs(j.y, j.m, j.d)] + ' ' + faD(j.d) + ' ' + JC.MN[j.m - 1] + ' ' + faD(j.y);
    v['تاریخ_عددی'] = faD(j.y + '/' + p2(j.m) + '/' + p2(j.d));
    v['روز_هفته'] = JC.WD[JC.wdJs(j.y, j.m, j.d)];
    v['روز'] = faD(j.d); v['ماه'] = JC.MN[j.m - 1]; v['سال'] = faD(j.y);
    v['کد'] = o.code != null ? faD(o.code) : faD(O.codes[o.date] || '');
  }
  v['ساعت'] = o.time ? faD(o.time) : '';
  v['نام'] = o.name ? ' ' + o.name : '';
  v['لینک'] = siteUrl();
  v['اخطار'] = warnText().trim() ? '⚠️ ' + WARN_TITLE + ' ⚠️\n' + warnText().trim() : '';
  v['توضیحات'] = cycleNote().trim();
  return v;
}
function fillTpl(tpl, o){
  const v = tplVars(o), opt = ['کد', 'ساعت', 'توضیحات', 'اخطار'];
  return String(tpl).split('\n').map(line => {
    let drop = false;
    const out = line.replace(/\{([^}\n]+)\}/g, (m, k) => { if(!(k in v)) return m; if(v[k] === '' && opt.includes(k)) drop = true; return v[k]; });
    return drop ? null : out;
  }).filter(l => l !== null).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

/* ---- انتخاب تاریخ: هم از تقویم، هم با انتخاب متنی روز/ماه/سال ---- */
const DF = {cb:{}, val:{}, part:{}, min:{}};
function dateField(id, iso, cb, minIso){
  DF.cb[id] = cb; DF.val[id] = iso || ''; DF.min[id] = minIso || '';
  const j = iso ? JC.isoToJ(iso) : (DF.part[id] || {}), ty = JC.today().y, years = [];
  for(let y = ty - 1; y <= ty + 3; y++) years.push(y);
  const sel = (k, ph, opts) => `<div><select id="${id}-${k}" onchange="dfSel('${id}')" aria-label="${ph}"><option value="">${ph}</option>${opts}</select></div>`;
  return `<button type="button" class="datebtn" onclick="dfPick('${id}')"><span>📅 ${iso ? esc(fmtDate(iso)) + JC.badgeIso(iso) : 'انتخاب تاریخ از تقویم'}</span><span class="muted">تقویم ▾</span></button>
    <div class="row" style="margin-top:8px">
      ${sel('d', 'روز', Array.from({length:31}, (_, i) => i + 1).map(d => `<option value="${d}" ${j.d === d ? 'selected' : ''}>${faD(d)}</option>`).join(''))}
      ${sel('m', 'ماه', JC.MN.map((n, i) => `<option value="${i + 1}" ${j.m === i + 1 ? 'selected' : ''}>${n}</option>`).join(''))}
      ${sel('y', 'سال', years.map(y => `<option value="${y}" ${j.y === y ? 'selected' : ''}>${faD(y)}</option>`).join(''))}
    </div>`;
}
function dfPick(id){ JC.openPicker(DF.val[id], iso => { delete DF.part[id]; DF.cb[id](iso); }, DF.min[id] ? {minIso:DF.min[id]} : undefined); }
function dfSel(id){
  const g = k => +($('#' + id + '-' + k) || {}).value || 0, d = g('d'), m = g('m'), y = g('y');
  DF.part[id] = {d:d || undefined, m:m || undefined, y:y || undefined};
  if(d && m && y){ const iso = JC.jToIso(y, m, Math.min(d, JC.dim(y, m))); delete DF.part[id]; DF.cb[id](iso); }
  else render();
}

/* ---- ویرایش پیام‌ها و توضیحات ویزیت (بالای بخش ویزیتور) ---- */
function tplState(){
  if(!ui.tpl) ui.tpl = {day:tplOf('day'), invite:tplOf('invite'), plan:tplOf('plan'), warn:warnText(), note:cycleNote()};
  return ui.tpl;
}
function tplInput(k, v){ tplState()[k] = v; ui.tplDirty = true; }
function tplIns(text){
  const k = ui.tplFocus || 'day', el = $('#tpl-' + k); if(!el) return;
  const a = el.selectionStart == null ? el.value.length : el.selectionStart, b = el.selectionEnd == null ? a : el.selectionEnd;
  const pre = a > 0 && !/\s/.test(el.value[a - 1]) ? ' ' : '', post = b < el.value.length && !/\s/.test(el.value[b]) ? ' ' : '';
  text = pre + text + post;
  el.value = el.value.slice(0, a) + text + el.value.slice(b);
  tplInput(k, el.value); el.focus(); try{ el.setSelectionRange(a + text.length, a + text.length); }catch(e){}
}
function tplDate(kind){
  const iso = (ui.df && ui.df.tp) || todayStr(), j = JC.isoToJ(iso), p2 = n => String(n).padStart(2, '0');
  tplIns(kind === 'num' ? faD(j.y + '/' + p2(j.m) + '/' + p2(j.d)) : faD(j.d) + ' ' + JC.MN[j.m - 1] + ' ' + faD(j.y));
}
function tplReset(k){ tplState()[k] = k === 'note' ? DEFAULT_CYCLE : k === 'warn' ? WARN_TEXT : TPL_DEFAULT[k]; ui.tplDirty = true; render(); }
function toggleMsgs(){ ui.msgOpen = !ui.msgOpen; render(); }
function messagesCard(forceOpen){
  const open = forceOpen || ui.msgOpen;
  if(!open) return `<section class="card"><div class="actions" style="margin:0"><b style="flex:1">پیام‌ها و توضیحات ویزیت</b><button class="btn small ghost" onclick="toggleMsgs()">ویرایش پیام‌ها ▾</button></div></section>`;
  const T = tplState(); ui.df = ui.df || {};
  const box = (k, label, hint) => `<label for="tpl-${k}">${label}</label>${hint ? `<div class="muted">${hint}</div>` : ''}
    <textarea id="tpl-${k}" rows="${k === 'note' ? 5 : 4}" onfocus="ui.tplFocus='${k}'" oninput="tplInput('${k}',this.value)">${esc(T[k])}</textarea>
    <div class="actions" style="margin:4px 0 0"><button class="btn small ghost" onclick="tplReset('${k}')">بازگشت به متن پیش‌فرض</button></div>`;
  return `<section class="card"><h3>پیام‌ها و توضیحات ویزیت</h3>
    <p class="muted">هر پیام را اینجا بنویسید و ویرایش کنید. موقع ارسال، برچسب‌های داخل { } پر می‌شوند. لینک را خود سیستم می‌سازد.</p>
    <div class="phs">${TPL_PH.map(k => `<button type="button" onclick="tplIns('{${k}}')">{${k}}</button>`).join('')}</div>
    <label>درج یک تاریخ ثابت داخل پیام (از تقویم یا با انتخاب روز، ماه و سال)</label>
    ${dateField('tp', ui.df.tp || todayStr(), iso => { ui.df.tp = iso; render(); })}
    <div class="actions"><button class="btn small ghost" onclick="tplDate('num')">درج تاریخ عددی</button><button class="btn small ghost" onclick="tplDate('txt')">درج تاریخ متنی</button></div>
    ${box('day', 'پیام نوبت‌گیری روزها')}
    ${box('invite', 'پیام دعوت‌نامه شخصی')}
    ${box('plan', 'پیام برنامه ویزیت (جدول نوبت‌دهی)')}
    ${box('warn', 'اخطار مهم (با علامت ⚠️ نمایش داده می‌شود)', 'بالای توضیحات به ویزیتورها نشان داده می‌شود و با برچسب {اخطار} در ادامه پیام‌ها هم می‌آید. خالی بگذارید تا نمایش داده نشود.')}
    ${box('note', 'توضیحات ویزیت (دوره ویزیت ماهانه)', 'به ویزیتورها نشان داده می‌شود و با برچسب {توضیحات} داخل پیام‌ها هم می‌آید. خالی بگذارید تا نمایش داده نشود.')}
    ${errHtml()}${btn('ذخیره پیام‌ها و توضیحات', 'saveMsgs()')}
    ${forceOpen ? '' : `<div class="actions"><button class="btn small ghost" onclick="toggleMsgs()">بستن</button></div>`}</section>`;
}
async function saveMsgs(){
  const T = tplState(), up = (key, value) => sb('/rest/v1/settings?on_conflict=key', {method:'POST', auth:true, body:{key, value}, prefer:'resolution=merge-duplicates,return=minimal'});
  const val = {day:T.day.trim(), invite:T.invite.trim(), plan:T.plan.trim()}, note = T.note.trim(), warn = T.warn.trim();
  ui.busy = true; ui.err = ''; render();
  try{
    await up('msg_templates', JSON.stringify(val));
    await up('cycle_note', WARN_MARK + warn + NOTE_MARK + note);
    TPL = val; CYCLE = note; WARN = warn; ui.tpl = null; ui.tplDirty = false; ui.busy = false; render(); toast('ذخیره شد');
  }catch(e){ ui.busy = false; ownerErr(e); render(); }
}

/* ---- برنامه ویزیت: شماره + روز ویزیت + پیام؛ اول زمان‌بندی، بعد ارسال ---- */
function pfState(){ if(!ui.pf) ui.pf = {id:'', phone:'', name:'', date:'', msg:null}; return ui.pf; }
const planRow = id => PLAN.find(r => r.id === id);
const planText = r => fillTpl(r.msg || tplOf('plan'), {date:r.date, name:r.name});
function pfInput(k, v){ pfState()[k] = v; pfPrev(); }
function pfPrev(){
  const f = pfState(), el = $('#pf-prev'); if(!el) return;
  el.textContent = f.date ? fillTpl(f.msg == null ? tplOf('plan') : f.msg, {date:f.date, name:f.name || ((O.visitors.find(v => v.phone === normPhone(f.phone)) || {}).name || '')}) : 'بعد از انتخاب روز، پیش‌نمایش پیام اینجا دیده می‌شود.';
}
function pfPhone(v){ const f = pfState(); f.phone = v; const k = O.visitors.find(x => x.phone === normPhone(v)); if(k && !f.name){ f.name = k.name; const el = $('#pf-name'); if(el) el.value = k.name; } pfPrev(); }
async function persistPlan(){
  await sb('/rest/v1/settings?on_conflict=key', {method:'POST', auth:true, body:{key:'visit_plan', value:JSON.stringify(PLAN)}, prefer:'resolution=merge-duplicates,return=minimal'});
}
async function planMutate(fn, okMsg){
  const old = JSON.stringify(PLAN);
  try{ fn(); await persistPlan(); if(okMsg) toast(okMsg); }
  catch(e){ PLAN = JSON.parse(old); ownerErr(e); }
  render();
}
async function savePlan(){
  const f = pfState(), ph = normPhone(f.phone);
  if(ph.length < 10){ ui.err = 'شماره موبایل معتبر نیست.'; render(); return; }
  if(!f.date){ ui.err = 'روز ویزیت را انتخاب کنید.'; render(); return; }
  if(f.date < todayStr()){ ui.err = 'روز گذشته قابل انتخاب نیست.'; render(); return; }
  const known = O.visitors.find(v => v.phone === ph), name = (f.name || '').trim() || (known ? known.name : '');
  const msg = (f.msg == null || f.msg.trim() === tplOf('plan').trim()) ? null : f.msg.trim();
  ui.busy = true; ui.err = ''; render();
  await planMutate(() => {
    if(f.id){ const r = planRow(f.id); if(r){ Object.assign(r, {phone:ph, name, date:f.date, msg}); } }
    else PLAN.push({id:'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), phone:ph, name, date:f.date, msg, status:'pending', at:Date.now()});
  }, f.id ? 'ذخیره شد' : 'در جدول ثبت شد');
  ui.busy = false; if(!ui.err) ui.pf = {id:'', phone:'', name:'', date:f.date, msg:null}; render();
}
function planEdit(id){ const r = planRow(id); if(!r) return; ui.pf = {id, phone:r.phone, name:r.name || '', date:r.date, msg:r.msg || null}; ui.err = ''; render(); window.scrollTo({top:0, behavior:'smooth'}); }
function planCancelEdit(){ ui.pf = null; ui.err = ''; render(); }
function planDel(id){ if(!confirm('این ردیف از جدول حذف شود؟')) return; planMutate(() => { PLAN = PLAN.filter(r => r.id !== id); }, 'حذف شد'); }
function planToggle(id){ planMutate(() => { const r = planRow(id); if(r){ r.status = r.status === 'sent' ? 'pending' : 'sent'; r.sentAt = r.status === 'sent' ? Date.now() : null; } }); }
function planCopy(id){ const r = planRow(id); if(r) copyText(planText(r)); }
function planSms(id){ const r = planRow(id); if(r) location.href = 'sms:' + r.phone + '?&body=' + encodeURIComponent(planText(r)); }
function planFilter(k){ ui.pfil = k; render(); }
function planTab(){
  const f = pfState(), t = todayStr(), fil = ui.pfil || 'pending';
  const known = O.visitors.find(v => v.phone === normPhone(f.phone));
  const noCode = f.date && !O.codes[f.date];
  const form = `<section class="card"><h3>${f.id ? 'ویرایش ردیف برنامه' : 'زمان‌بندی ویزیت'}</h3>
    <p class="muted">اول شماره و روز ویزیت را در جدول ثبت کنید؛ بعد از جدول، پیام هر نفر را با یک لمس کپی و برایش بفرستید.</p>
    <label for="pf-phone">شماره موبایل</label>
    <input id="pf-phone" list="pflist" inputmode="tel" autocomplete="off" dir="ltr" value="${esc(f.phone)}" oninput="pfPhone(this.value)">
    <datalist id="pflist">${O.visitors.map(v => `<option value="${esc(v.phone)}">${esc(v.company)} — ${esc(v.name)}</option>`).join('')}</datalist>
    <label for="pf-name">نام (اختیاری)</label><input id="pf-name" value="${esc(f.name)}" oninput="pfInput('name',this.value)">
    <label>روز ویزیت</label>
    ${dateField('pf', f.date, iso => { pfState().date = iso; render(); }, t)}
    ${noCode ? `<div class="muted" style="color:var(--bad);margin-top:6px">برای این روز هنوز بازه ویزیت تعریف نشده؛ پیام بدون کد نوبت‌گیری ساخته می‌شود. از تب «روزها» بازه را اضافه کنید.</div>` : ''}
    <label for="pf-msg">پیام این نفر (برچسب‌ها خودکار پر می‌شوند)</label>
    <textarea id="pf-msg" rows="5" oninput="pfInput('msg',this.value)">${esc(f.msg == null ? tplOf('plan') : f.msg)}</textarea>
    <div class="actions" style="margin:4px 0 0"><button class="btn small ghost" onclick="pfState().msg=null;render()">پیام پیش‌فرض</button></div>
    <label>پیش‌نمایش پیام نهایی</label><div class="pvmsg" id="pf-prev"></div>
    ${errHtml()}${btn(f.id ? 'ذخیره تغییرات' : 'ثبت در جدول', 'savePlan()')}
    ${f.id ? `<div class="actions"><button class="btn small ghost" onclick="planCancelEdit()">انصراف</button></div>` : ''}</section>`;
  const all = PLAN.slice().sort((a, b) => (a.date + (a.at || 0)).localeCompare(b.date + (b.at || 0)));
  const nP = all.filter(r => r.status !== 'sent').length, nS = all.length - nP;
  const list = all.filter(r => fil === 'all' || (fil === 'sent' ? r.status === 'sent' : r.status !== 'sent'));
  const chips = [['pending', 'در انتظار ارسال (' + faD(nP) + ')'], ['sent', 'ارسال شده (' + faD(nS) + ')'], ['all', 'همه (' + faD(all.length) + ')']]
    .map(c => `<button class="btn small ${fil === c[0] ? '' : 'ghost'}" onclick="planFilter('${c[0]}')">${c[1]}</button>`).join(' ');
  const rows = list.map(r => {
    const sent = r.status === 'sent', past = r.date < t;
    return `<div class="bk ${sent ? 'dim' : ''}"><div style="flex:1">
      <b>${esc(fmtDate(r.date))}</b>${JC.badgeIso(r.date)}${past && !sent ? ' <span class="chip st-expired">گذشته</span>' : ''}
      <div class="muted">${esc(r.name || '—')} · <a href="tel:${esc(r.phone)}">${esc(faD(r.phone))}</a></div>
      <div><span class="chip st-${sent ? 'confirmed' : 'active'}">${sent ? 'ارسال شد' : 'در انتظار ارسال'}</span>${O.codes[r.date] ? ' کد روز: ' + faD(O.codes[r.date]) : ''}</div>
      <div class="actions"><button class="btn small" onclick="planCopy('${r.id}')">کپی پیام</button>
        <button class="btn small ghost" onclick="planSms('${r.id}')">پیامک</button>
        <button class="btn small ghost" onclick="planToggle('${r.id}')">${sent ? 'برگرداندن به انتظار' : 'ارسال شد ✓'}</button>
        <button class="btn small ghost" onclick="planEdit('${r.id}')">ویرایش</button>
        <button class="btn small ghost danger" onclick="planDel('${r.id}')">حذف</button></div></div></div>`;
  }).join('');
  setTimeout(pfPrev, 0);
  return messagesCard(false) + form + `<h3 style="margin:16px 0 8px">جدول نوبت‌دهی</h3><div class="actions" style="margin:0 0 8px">${chips}</div>` +
    (list.length ? `<section class="card">${rows}</section>` : `<p class="muted">${all.length ? 'موردی در این فیلتر نیست.' : 'هنوز ردیفی ثبت نشده.'}</p>`);
}


/* ---------- جدول ویزیت‌ها (نوبت‌های ثبت‌شده + دعوت‌نامه‌ها) ---------- */
function schedRows(){
  const t5 = x => String(x || '').slice(0, 5), vis = ph => O.visitors.find(v => normPhone(v.phone) === ph) || {};
  const rows = O.bookings.map(b => { const ph = normPhone(b.phone); return {date:b.date, time:t5(b.time), company:b.company || '', name:b.name || '', phone:ph, group:b.product_group || vis(ph).product_group || '', st:'ثبت‌شده'}; });
  O.invites.forEach(i => {
    const st = invState(i); if(st !== 'active' && st !== 'confirmed') return;
    const ph = normPhone(i.phone); if(rows.some(r => r.date === i.date && r.time === t5(i.time) && r.phone === ph)) return;
    const v = vis(ph);
    rows.push({date:i.date, time:t5(i.time), company:v.company || '', name:i.name || v.name || '', phone:ph, group:v.product_group || '', st:st === 'active' ? 'دعوت‌شده (در انتظار تأیید)' : 'ثبت‌شده'});
  });
  return rows.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
}
function schedFiltered(){
  const t = todayStr(), q = enD(ui.sq || '').trim().toLowerCase(), g = ui.sg || '', w = ui.sw || 'up';
  return schedRows().filter(r => (w === 'all' || (w === 'up' ? r.date >= t : r.date < t)) && (!g || r.group === g) &&
    (!q || [r.company, r.name, r.phone, r.group].join(' ').toLowerCase().indexOf(q) > -1));
}
const schedDay = d => { const j = JC.isoToJ(d); return {wd:JC.WD[JC.wdJs(j.y, j.m, j.d)], num:faD(j.y + '/' + String(j.m).padStart(2, '0') + '/' + String(j.d).padStart(2, '0'))}; };
function schedTable(){
  const list = schedFiltered(), t = todayStr();
  if(!list.length) return `<p class="muted">موردی پیدا نشد.</p>`;
  return `<p class="muted">${faD(list.length)} ویزیت</p><div class="tbl"><table><thead><tr>
    <th>تاریخ</th><th>روز</th><th>ساعت</th><th>شرکت</th><th>ویزیتور</th><th>موبایل</th><th>گروه کالایی</th><th>وضعیت</th></tr></thead><tbody>` +
    list.map(r => { const d = schedDay(r.date); return `<tr style="${r.date < t ? 'opacity:.6' : ''}"><td>${d.num}</td><td>${d.wd}</td><td>${faD(r.time)}</td><td><b>${esc(r.company || '—')}</b></td><td>${esc(r.name || '—')}</td>
      <td><a href="tel:${esc(r.phone)}">${esc(faD(r.phone))}</a></td><td>${esc(r.group || '—')}</td><td>${esc(r.st)}</td></tr>`; }).join('') + `</tbody></table></div>`;
}
function filterT(){ ui.sq = $('#sq').value; ui.sg = $('#sg').value; ui.sw = $('#sw').value; $('#stt').innerHTML = schedTable(); }
function schedCopy(){
  const c = x => String(x == null ? '' : x).replace(/[\t\r\n]+/g, ' ');
  const rows = [['تاریخ', 'روز', 'ساعت', 'شرکت', 'ویزیتور', 'موبایل', 'گروه کالایی', 'وضعیت']].concat(schedFiltered().map(r => { const d = schedDay(r.date); return [d.num, d.wd, faD(r.time), r.company, r.name, r.phone, r.group, r.st]; }));
  copyText(rows.map(r => r.map(c).join('\t')).join('\n'));
}
function schedTab(){
  const groups = [...new Set(schedRows().map(r => r.group).filter(Boolean).concat(GROUPS))].sort(), w = ui.sw || 'up';
  return `${errHtml()}<section class="card">
    <input id="sq" placeholder="جستجو: شرکت، نام، موبایل…" value="${esc(ui.sq || '')}" oninput="filterT()" aria-label="جستجو">
    <div class="row2" style="margin-top:8px">
      <select id="sg" onchange="filterT()" aria-label="فیلتر گروه"><option value="">همه گروه‌ها</option>${groups.map(g => `<option value="${esc(g)}" ${g === ui.sg ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select>
      <select id="sw" onchange="filterT()" aria-label="بازه"><option value="up" ${w === 'up' ? 'selected' : ''}>ویزیت‌های پیش‌رو</option><option value="past" ${w === 'past' ? 'selected' : ''}>گذشته</option><option value="all" ${w === 'all' ? 'selected' : ''}>همه</option></select></div>
    <div class="actions"><button class="btn small ghost" onclick="schedCopy()">کپی جدول (اکسل)</button><button class="btn small ghost" onclick="loadOwner()">به‌روزرسانی</button></div></section>
    <div id="stt">${schedTable()}</div>`;
}

/* ---------- ویرایش نوبت، بازه و کد روز ---------- */
function bookingEditForm(){
  const e = ui.editB;
  return `<section class="card"><h3>ویرایش نوبت</h3>
    <div class="row2"><div><label for="b-date">تاریخ</label><input id="b-date" type="date" value="${esc(e.date)}"></div>
    <div><label for="b-time">ساعت</label><input id="b-time" type="time" value="${esc(e.time)}"></div></div>
    <label for="b-name">نام ویزیتور</label><input id="b-name" value="${esc(e.name)}">
    <label for="b-company">نام شرکت</label><input id="b-company" value="${esc(e.company)}">
    <label for="b-phone">شماره تماس</label><input id="b-phone" inputmode="tel" value="${esc(e.phone)}">
    <label for="b-group">گروه کالایی</label><input id="b-group" list="grp" value="${esc(e.product_group)}"><datalist id="grp" class="grp">${groupOpts()}</datalist>
    <label for="b-plan">توضیحات طرح فروش</label><textarea id="b-plan" rows="4">${esc(e.plan)}</textarea>
    ${errHtml()}${btn('ذخیره', 'saveBooking()')}
    <div class="actions"><button class="btn small ghost" onclick="ui.editB=null;ui.err='';render()">انصراف</button></div></section>`;
}
function editBooking(id){ const b = O.bookings.find(x => x.id === id); if(!b) return; ui.editB = Object.assign({}, b); ui.err = ''; render(); }
async function saveBooking(){
  const e = ui.editB;
  const f = {date:$('#b-date').value, time:$('#b-time').value, name:$('#b-name').value.trim(), company:$('#b-company').value.trim(),
    phone:normPhone($('#b-phone').value), product_group:$('#b-group').value.trim(), plan:$('#b-plan').value.trim()};
  ui.editB = Object.assign({}, e, f);
  if(!f.date || !f.time || !f.name || !f.company){ ui.err = 'تاریخ، ساعت، نام و شرکت الزامی است.'; render(); return; }
  if(!/^[0-9]{10,15}$/.test(f.phone)){ ui.err = 'شماره تماس معتبر نیست.'; render(); return; }
  ui.busy = true; ui.err = ''; render();
  try{
    await sb('/rest/v1/bookings?id=eq.' + e.id, {method:'PATCH', auth:true, body:f, prefer:'return=minimal'});
    ui.busy = false; ui.editB = null; await loadOwner(); toast('ذخیره شد');
  }catch(er){
    ui.busy = false;
    if(er && er.status === 409) ui.err = 'این تاریخ و ساعت قبلاً برای نوبت دیگری رزرو شده است.'; else ownerErr(er);
    render();
  }
}
function rangeEditForm(){
  const e = ui.editR;
  return `<section class="card"><h3>ویرایش بازه — ${esc(fmtDate(e.date))}</h3>
    <div class="row2"><div><label for="r-from">از ساعت</label><input id="r-from" type="time" value="${esc(e.from_time)}"></div>
    <div><label for="r-to">تا ساعت</label><input id="r-to" type="time" value="${esc(e.to_time)}"></div></div>
    ${errHtml()}${btn('ذخیره', 'saveRange()')}
    <div class="actions"><button class="btn small ghost" onclick="ui.editR=null;ui.err='';render()">انصراف</button></div></section>`;
}
function editRange(id){ const r = O.avail.find(a => a.id === id); if(!r) return; ui.editR = Object.assign({}, r); ui.err = ''; render(); }
async function saveRange(){
  const e = ui.editR, from = $('#r-from').value, to = $('#r-to').value;
  ui.editR = Object.assign({}, e, {from_time:from, to_time:to});
  if(!from || !to || toMin(to) - toMin(from) < SLOT){ ui.err = 'بازه باید حداقل ' + faD(SLOT) + ' دقیقه باشد.'; render(); return; }
  const others = O.avail.filter(a => a.id !== e.id && a.date === e.date).map(a => ({from:a.from_time, to:a.to_time}));
  const still = slotsFrom(others.concat([{from, to}]));
  const out = O.bookings.filter(b => b.date === e.date && !still.includes(b.time)).length;
  if(out && !confirm(faD(out) + ' نوبت ثبت‌شده بیرون از بازه جدید می‌افتد (حذف نمی‌شوند). ادامه می‌دهید؟')) return;
  ui.busy = true; ui.err = ''; render();
  try{
    await sb('/rest/v1/avail?id=eq.' + e.id, {method:'PATCH', auth:true, body:{from_time:from, to_time:to}, prefer:'return=minimal'});
    ui.busy = false; ui.editR = null; await loadOwner(); toast('ذخیره شد');
  }catch(er){ ui.busy = false; ownerErr(er); render(); }
}
async function editCode(d){
  const c = prompt('کد ۴ رقمی جدید برای این روز:', O.codes[d] || '');
  if(c === null) return;
  const code = enD(c).trim();
  if(!/^[0-9]{4}$/.test(code)){ ui.err = 'کد باید ۴ رقم باشد.'; render(); return; }
  try{ await sb('/rest/v1/day_codes?date=eq.' + d, {method:'PATCH', auth:true, body:{code}, prefer:'return=minimal'}); await loadOwner(); toast('کد تغییر کرد'); }
  catch(e){ if(e && e.status === 409) ui.err = 'این کد برای روز دیگری استفاده شده است.'; else ownerErr(e); render(); }
}

/* ---------- جدول ویزیتورها ---------- */
const visitCount = v => O.bookings.filter(b => normPhone(b.phone) === v.phone).length;
function filteredVisitors(){
  const q = enD(ui.q || '').trim().toLowerCase(), g = ui.gf || '';
  return O.visitors.filter(v => (!g || v.product_group === g) &&
    (!q || [v.company, v.name, v.phone, v.product_group, v.notes].join(' ').toLowerCase().indexOf(q) > -1));
}
function visitorsTable(){
  const list = filteredVisitors();
  if(!list.length) return `<p class="muted">${O.visitors.length ? 'موردی پیدا نشد.' : 'هنوز ویزیتوری ثبت نشده. با اولین نوبت‌گیری خودکار اضافه می‌شود.'}</p>`;
  return `<p class="muted">${faD(list.length)} ویزیتور</p><div class="tbl"><table><thead><tr>
    <th>شرکت</th><th>ویزیتور</th><th>موبایل</th><th>گروه کالا</th><th>قرارداد</th><th>ویزیت</th><th>توضیحات</th><th></th></tr></thead><tbody>` +
    list.map(v => `<tr><td><b>${esc(v.company)}</b></td><td>${esc(v.name)}</td>
      <td><a href="tel:${esc(v.phone)}">${esc(faD(v.phone))}</a></td><td>${esc(v.product_group)}</td>
      <td>${v.terms_done ? '✓' : '—'}</td><td>${faD(visitCount(v))}</td><td class="nt">${esc(v.notes)}</td>
      <td><button class="btn small ghost" onclick="editVisitor('${v.id}')">ویرایش</button></td></tr>`).join('') + `</tbody></table></div>`;
}
function filterV(){ ui.q = $('#vq').value; ui.gf = $('#vg').value; $('#vt').innerHTML = visitorsTable(); }
function visitorsTab(){
  if(ui.edit) return visitorForm();
  const groups = [...new Set(O.visitors.map(v => v.product_group).filter(Boolean))].sort();
  return `${errHtml()}<section class="card">
    <input id="vq" placeholder="جستجو: شرکت، نام، موبایل…" value="${esc(ui.q)}" oninput="filterV()" aria-label="جستجو">
    <select id="vg" onchange="filterV()" style="margin-top:8px" aria-label="فیلتر گروه">
      <option value="">همه گروه‌ها</option>${groups.map(g => `<option value="${esc(g)}" ${g === ui.gf ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select>
    <div class="actions"><button class="btn small" onclick="newVisitor()">افزودن ویزیتور</button>
      <button class="btn small ghost" onclick="copyVisitors()">کپی جدول (اکسل)</button></div></section>
    <div id="vt">${visitorsTable()}</div>`;
}
function visitorForm(){
  const e = ui.edit;
  return `<section class="card"><h3>${e.id ? 'ویرایش ویزیتور' : 'ویزیتور جدید'}</h3>
    <label for="e-company">نام شرکت</label><input id="e-company" value="${esc(e.company)}">
    <label for="e-name">نام ویزیتور</label><input id="e-name" value="${esc(e.name)}">
    <label for="e-phone">شماره تماس</label><input id="e-phone" inputmode="tel" value="${esc(e.phone)}">
    <label for="e-group">گروه کالایی</label><input id="e-group" list="grp" autocomplete="off" value="${esc(e.product_group)}">
    <datalist id="grp" class="grp">${groupOpts()}</datalist>
    <label for="e-notes">توضیحات</label><textarea id="e-notes" rows="4">${esc(e.notes)}</textarea>
    <h3 style="margin-top:18px">قرارداد و شرایط همکاری</h3>
    <div id="tedit">${teHtml()}</div>
    ${errHtml()}${btn('ذخیره', 'saveVisitor()')}
    <div class="actions"><button class="btn small ghost" onclick="ui.edit=null;ui.err='';render()">انصراف</button>
      ${e.id ? `<button class="btn small ghost danger" onclick="delVisitor('${e.id}')">حذف</button>` : ''}</div></section>`;
}
function newVisitor(){ ui.edit = {id:null, company:'', name:'', phone:'', product_group:'', notes:''}; TE = blankTerms(); ui.err = ''; render(); }
function editVisitor(id){ const v = O.visitors.find(x => x.id === id); if(!v) return; ui.edit = Object.assign({}, v); TE = normTerms(v.terms); ui.err = ''; render(); }
async function saveVisitor(){
  const e = ui.edit;
  const f = {company:$('#e-company').value.trim(), name:$('#e-name').value.trim(), phone:normPhone($('#e-phone').value),
    product_group:$('#e-group').value.trim(), notes:$('#e-notes').value.trim()};
  ui.edit = Object.assign({}, e, f);
  if(!f.company || !f.name){ ui.err = 'نام شرکت و نام ویزیتور الزامی است.'; render(); return; }
  if(!/^[0-9]{10,15}$/.test(f.phone)){ ui.err = 'شماره تماس معتبر نیست.'; render(); return; }
  teSync(); const tc = cleanTerms(TE);
  const tEmpty = !tc.settlement.length && !tc.returns.mode && !tc.margins.length && !tc.extras.length && !tc.volumes.length && !tc.vip.has;
  const tErr = tEmpty ? '' : validateTerms(tc, true);
  if(tErr){ ui.err = tErr; render(); return; }
  f.terms = tEmpty ? null : tc; f.terms_done = !tEmpty && validateTerms(tc, false) === ''; f.terms_updated_at = tEmpty ? null : new Date().toISOString();
  ui.busy = true; ui.err = ''; render();
  try{
    if(e.id) await sb('/rest/v1/visitors?id=eq.' + e.id, {method:'PATCH', auth:true, body:f, prefer:'return=minimal'});
    else await sb('/rest/v1/visitors', {method:'POST', auth:true, body:f, prefer:'return=minimal'});
    ui.busy = false; ui.edit = null; await loadOwner(); toast('ذخیره شد');
  }catch(er){
    ui.busy = false;
    if(er && er.status === 409) ui.err = 'این شماره قبلاً برای ویزیتور دیگری ثبت شده است.'; else ownerErr(er);
    render();
  }
}
async function delVisitor(id){
  if(!confirm('این ویزیتور از جدول حذف شود؟ نوبت‌های قبلی او باقی می‌ماند.')) return;
  try{ await sb('/rest/v1/visitors?id=eq.' + id, {method:'DELETE', auth:true}); ui.edit = null; await loadOwner(); }
  catch(e){ ownerErr(e); render(); }
}
function copyVisitors(){
  const c = x => String(x == null ? '' : x).replace(/[\t\r\n]+/g, ' ');
  const rows = [['شرکت','ویزیتور','موبایل','گروه کالایی','قرارداد','تعداد ویزیت','توضیحات']].concat(
    filteredVisitors().map(v => [v.company, v.name, v.phone, v.product_group, v.terms_done ? 'ثبت‌شده' : '—', visitCount(v), v.notes]));
  copyText(rows.map(r => r.map(c).join('\t')).join('\n'));
}

function settingsTab(){
  return `<section class="card"><h3>تغییر رمز</h3>
      <label for="np">رمز جدید (حداقل ۶ حرف)</label><input id="np" type="password" dir="ltr" autocomplete="new-password">
      ${btn('ذخیره رمز', 'changePw()')}</section>
    <button class="btn ghost block" onclick="logout()">خروج از بخش مدیر</button>`;
}
async function saveGroups(){
  const value = parseGroups($('#gl').value).join('\n');
  ui.busy = true; ui.err = ''; render();
  try{
    await sb('/rest/v1/settings?on_conflict=key', {method:'POST', auth:true, body:{key:'product_groups', value}, prefer:'resolution=merge-duplicates,return=minimal'});
    GROUPS = parseGroups(value); ui.busy = false; render(); toast('ذخیره شد');
  }catch(e){ ui.busy = false; ownerErr(e); render(); }
}
async function changePw(){
  const p = $('#np').value;
  if(p.length < 6){ ui.err = 'رمز باید حداقل ۶ حرف باشد.'; render(); return; }
  ui.busy = true; ui.err = ''; render();
  try{ await sb('/auth/v1/user', {method:'PUT', auth:true, body:{password:p}}); ui.busy = false; render(); toast('رمز تغییر کرد'); }
  catch(e){ ui.busy = false; ownerErr(e); render(); }
}

/* ===================================================================
   تقویم شمسی، تعطیلات رسمی و انتخاب‌گر تاریخ (مشترک بین همه بخش‌ها)
   =================================================================== */
const JC = (function(){
  const div = (a, b) => ~~(a / b), mod = (a, b) => a - ~~(a / b) * b;
  const BRK = [-61,9,38,199,426,686,756,818,1111,1181,1210,1635,2060,2097,2192,2262,2324,2394,2456,3178];
  function jalCal(jy, wl){ let bl = BRK.length, gy = jy + 621, leapJ = -14, jp = BRK[0], jm, jump = 0, leap, leapG, march, n, i;
    for(i = 1; i < bl; i++){ jm = BRK[i]; jump = jm - jp; if(jy < jm) break; leapJ += div(jump, 33) * 8 + div(mod(jump, 33), 4); jp = jm; }
    n = jy - jp; leapJ += div(n, 33) * 8 + div(mod(n, 33) + 3, 4); if(mod(jump, 33) === 4 && jump - n === 4) leapJ += 1;
    leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150; march = 20 + leapJ - leapG; if(wl) return {gy, march};
    if(jump - n < 6) n = n - jump + div(jump + 4, 33) * 33; leap = mod(mod(n + 1, 33) - 1, 4); if(leap === -1) leap = 4; return {leap, gy, march}; }
  function g2d(gy, gm, gd){ let d = div((gy + div(gm - 8, 6) + 100100) * 1461, 4) + div(153 * mod(gm + 9, 12) + 2, 5) + gd - 34840408; return d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752; }
  function d2g(jdn){ let j = 4 * jdn + 139361631; j += div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908; const i = div(mod(j, 1461), 4) * 5 + 308;
    const gd = div(mod(i, 153), 5) + 1, gm = mod(div(i, 153), 12) + 1, gy = div(j, 1461) - 100100 + div(8 - gm, 6); return {gy, gm, gd}; }
  function j2d(jy, jm, jd){ const r = jalCal(jy, true); return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1; }
  function d2j(jdn){ const gy = d2g(jdn).gy; let jy = gy - 621; const r = jalCal(jy, false), j1 = g2d(gy, 3, r.march); let k = jdn - j1, jm, jd;
    if(k >= 0){ if(k <= 185){ jm = 1 + div(k, 31); jd = mod(k, 31) + 1; return {y:jy, m:jm, d:jd}; } k -= 186; }
    else { jy -= 1; k += 179; if(r.leap === 1) k += 1; }
    jm = 7 + div(k, 30); jd = mod(k, 30) + 1; return {y:jy, m:jm, d:jd}; }
  const isLeap = y => jalCal(y, false).leap === 0;
  const dim = (y, m) => m <= 6 ? 31 : (m <= 11 ? 30 : (isLeap(y) ? 30 : 29));
  const pad = n => String(n).padStart(2, '0');
  const WD = ['یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه','شنبه'];
  const MN = ['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
  const fa = s => String(s).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
  const wdJs = (y, m, d) => { const g = d2g(j2d(y, m, d)); return new Date(Date.UTC(g.gy, g.gm - 1, g.gd)).getUTCDay(); };   // 0=یکشنبه … 6=شنبه
  const today = () => { const n = new Date(); return d2j(g2d(n.getFullYear(), n.getMonth() + 1, n.getDate())); };
  const isoToJ = iso => { const p = String(iso).split('-').map(Number); return d2j(g2d(p[0], p[1], p[2])); };
  const jToIso = (y, m, d) => { const g = d2g(j2d(y, m, d)); return g.gy + '-' + pad(g.gm) + '-' + pad(g.gd); };
  /* تعطیلات رسمی ۱۴۰۵ (طبق تقویم رسمی کشور) و تعطیلات ثابت شمسی برای سال‌های دیگر */
  const H1405 = {'1/1':'عید نوروز و عید سعید فطر','1/2':'عید نوروز و تعطیل عید فطر','1/3':'عید نوروز','1/4':'عید نوروز','1/12':'روز جمهوری اسلامی','1/13':'روز طبیعت','1/25':'شهادت امام جعفر صادق (ع)',
    '3/6':'عید سعید قربان','3/14':'عید غدیر خم و رحلت امام خمینی','3/15':'قیام ۱۵ خرداد','4/3':'تاسوعای حسینی','4/4':'عاشورای حسینی','5/13':'اربعین حسینی','5/21':'رحلت پیامبر (ص) و شهادت امام حسن (ع)','5/22':'شهادت امام رضا (ع)',
    '6/8':'میلاد پیامبر (ص) و امام صادق (ع)','8/22':'شهادت حضرت زهرا (س)','10/2':'ولادت امام علی (ع) و روز پدر','10/16':'مبعث پیامبر اکرم (ص)','11/4':'ولادت امام زمان (عج) و نیمه شعبان','11/22':'پیروزی انقلاب اسلامی',
    '12/9':'شهادت امام علی (ع)','12/19':'عید سعید فطر','12/20':'تعطیل به مناسبت عید فطر','12/29':'روز ملی شدن صنعت نفت'};
  const FIXED = {'1/1':'عید نوروز','1/2':'عید نوروز','1/3':'عید نوروز','1/4':'عید نوروز','1/12':'روز جمهوری اسلامی','1/13':'روز طبیعت','3/14':'رحلت امام خمینی','3/15':'قیام ۱۵ خرداد','11/22':'پیروزی انقلاب اسلامی','12/29':'روز ملی شدن صنعت نفت'};
  let custom = {}, customLoaded = false;
  const key = (y, m, d) => y + '/' + pad(m) + '/' + pad(d);
  function holiday(y, m, d){
    const c = custom[key(y, m, d)]; if(c) return c;
    const k = m + '/' + d; if(y === 1405) return H1405[k] || '';
    return FIXED[k] || '';
  }
  const isFriday = (y, m, d) => wdJs(y, m, d) === 5;
  const isOff = (y, m, d) => isFriday(y, m, d) || !!holiday(y, m, d);
  const badgeIso = iso => { const j = isoToJ(iso), h = holiday(j.y, j.m, j.d); return h ? ` <span class="hol" title="${h}">تعطیل: ${h}</span>` : (isFriday(j.y, j.m, j.d) ? ' <span class="hol">جمعه</span>' : ''); };
  async function loadCustom(){
    if(customLoaded) return; customLoaded = true;
    try{ const r = await sb('/rest/v1/ord_holidays?select=day,title', {auth:true}); custom = {}; (r || []).forEach(x => { custom[x.day] = x.title || 'تعطیل'; }); }catch(e){ }
  }
  function setCustom(list){ custom = {}; (list || []).forEach(x => { custom[x.day] = x.title || 'تعطیل'; }); customLoaded = true; }

  /* انتخاب‌گر تاریخ شمسی با تعطیلات. onPick(iso میلادی، j شمسی) */
  function openPicker(iso, onPick, opts){
    opts = opts || {};
    const t = today(), minIso = opts.minIso || '';
    let cur = iso ? isoToJ(iso) : t, vy = cur.y, vm = cur.m, sel = iso || '';
    const m = document.createElement('div'); m.className = 'jcal-modal';
    function draw(){
      const first = (wdJs(vy, vm, 1) + 1) % 7;   // شنبه = 0
      const n = dim(vy, vm); let cells = '';
      for(let i = 0; i < first; i++) cells += '<span class="jc-e"></span>';
      const hols = [];
      for(let d = 1; d <= n; d++){
        const h = holiday(vy, vm, d), fri = isFriday(vy, vm, d), is = jToIso(vy, vm, d), past = minIso && is < minIso;
        if(h) hols.push(d);
        cells += `<button type="button" class="jc-d ${h || fri ? 'off' : ''} ${vy === t.y && vm === t.m && d === t.d ? 'today' : ''} ${sel === is ? 'sel' : ''}" ${past ? 'disabled' : ''} data-d="${d}" title="${h}">${fa(d)}</button>`;
      }
      m.innerHTML = `<div class="jcal"><div class="jc-h"><button type="button" class="jc-n" data-n="1">▶</button><b>${MN[vm - 1]} ${fa(vy)}</b><button type="button" class="jc-n" data-n="-1">◀</button></div>
        <div class="jc-w">${['ش','ی','د','س','چ','پ','ج'].map(x => `<span>${x}</span>`).join('')}</div><div class="jc-g">${cells}</div>
        <div class="jc-l">${hols.length ? hols.map(d => `<div><b>${fa(d)} ${MN[vm - 1]}</b>: ${holiday(vy, vm, d)}</div>`).join('') : '<div class="muted">تعطیل رسمی در این ماه نیست (جمعه‌ها قرمز هستند)</div>'}</div>
        <div class="jc-f"><button type="button" class="btn small ghost" id="jc-today">امروز</button><button type="button" class="btn small ghost" id="jc-close">بستن</button></div></div>`;
    }
    draw();
    m.addEventListener('click', e => {
      const b = e.target.closest('button'); if(!b){ if(e.target === m) m.remove(); return; }
      if(b.dataset.n){ vm += +b.dataset.n; if(vm > 12){ vm = 1; vy++; } if(vm < 1){ vm = 12; vy--; } draw(); }
      else if(b.dataset.d){ const d = +b.dataset.d; m.remove(); onPick(jToIso(vy, vm, d), {y:vy, m:vm, d}); }
      else if(b.id === 'jc-today'){ m.remove(); onPick(jToIso(t.y, t.m, t.d), t); }
      else if(b.id === 'jc-close') m.remove();
    });
    document.body.appendChild(m);
  }
  return {jalCal, g2d, d2g, j2d, d2j, isLeap, dim, WD, MN, wdJs, today, isoToJ, jToIso, holiday, isFriday, isOff, badgeIso, loadCustom, setCustom, openPicker, H1405, fa};
})();

/* ===== گروه‌های کالایی ثابت (قابل افزودن توسط مدیر) ===== */
const PG_DEFAULT = [
  {name:'مواد غذایی خشک و خواربار'},{name:'لبنیات و تخم‌مرغ'},{name:'گوشت، مرغ و پروتئینی'},{name:'میوه و سبزیجات'},{name:'نوشیدنی‌ها'},
  {name:'تنقلات، شیرینی و شکلات'},{name:'مواد شوینده و نظافتی'},{name:'بهداشتی'},{name:'سلولزی و محصولات کاغذی'},{name:'کنسرو، غذای آماده و نیمه‌آماده'},
  {name:'دخانیات و جانبی'},{name:'سایر کالاها'},
  {name:'بلورجات', code:25000},{name:'اسباب‌بازی', code:30000},{name:'یکبار مصرف', code:35000},{name:'لوازم جانبی', code:40000},{name:'لوازم برقی', code:45000},
  {name:'آرایشی', code:50000},{name:'پوشاک', code:55000},{name:'لوازم تحریر', code:60000},{name:'ابزارآلات', code:65000},{name:'خرازی', code:70000},{name:'پلاسکو', code:80000}
];
let PG_EXTRA = [];
const pgList = () => PG_DEFAULT.map(g => g.name).concat(PG_EXTRA.map(g => g.name).filter(n => !PG_DEFAULT.some(d => d.name === n)));
const pgOptions = cur => { const L = pgList(); if(cur && !L.includes(cur)) L.push(cur); return '<option value="">— انتخاب گروه کالایی —</option>' + L.map(n => `<option value="${String(n).replace(/"/g, '&quot;')}" ${n === cur ? 'selected' : ''}>${String(n).replace(/&/g, '&amp;').replace(/</g, '&lt;')}</option>`).join(''); };
async function loadProductGroups(){
  try{ const r = await sb('/rest/v1/rpc/ord_product_groups', {method:'POST', body:{}}); if(Array.isArray(r)){ PG_EXTRA = r.filter(x => x && x.name); GROUPS = pgList(); } }catch(e){}
}

/* ===================================================================
   بخش «سفارش‌ها» — مدیر و مسئولان سفارش (افزوده‌شده به برنامه نوبت‌دهی)
   =================================================================== */
const ORD=(function(){
'use strict';
const MAILD='@orders.example.com';
/* ================= ابزارها ================= */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const toEn=s=>String(s==null?'':s).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[٬،,]/g,'');
const FA=new Intl.NumberFormat('fa-IR');
const fa=n=>(n===null||n===undefined||n===''||isNaN(n))?'—':FA.format(n);
const faTxt=s=>String(s==null?'':s).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
const pad=n=>String(n).padStart(2,'0');
const norm=s=>toEn(String(s==null?'':s)).replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/\u200c/g,' ').replace(/\s+/g,' ').trim().toLowerCase();
const uid=()=>'L'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const STATUSES=['دریافت شده','کنسل شده','در انتظار دریافت','نامشخص'];
const SCLS={'دریافت شده':'ok','کنسل شده':'bad','در انتظار دریافت':'wait','نامشخص':'unk'};
let SETTLE=['نقد','نسیه','کارتخوان','کارت به کارت','چک','سفته','برات','باروک','رسید','نامشخص'];
const WD=['یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه','شنبه'];
const MONTHS=['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];

/* ================= تقویم شمسی (الگوریتم jalaali) ================= */
const div=(a,b)=>~~(a/b), mod=(a,b)=>a-~~(a/b)*b;
const BRK=[-61,9,38,199,426,686,756,818,1111,1181,1210,1635,2060,2097,2192,2262,2324,2394,2456,3178];
function jalCal(jy,wl){let bl=BRK.length,gy=jy+621,leapJ=-14,jp=BRK[0],jm,jump=0,leap,leapG,march,n,i;
 for(i=1;i<bl;i++){jm=BRK[i];jump=jm-jp;if(jy<jm)break;leapJ+=div(jump,33)*8+div(mod(jump,33),4);jp=jm}
 n=jy-jp;leapJ+=div(n,33)*8+div(mod(n,33)+3,4);if(mod(jump,33)===4&&jump-n===4)leapJ+=1;
 leapG=div(gy,4)-div((div(gy,100)+1)*3,4)-150;march=20+leapJ-leapG;if(wl)return{gy,march};
 if(jump-n<6)n=n-jump+div(jump+4,33)*33;leap=mod(mod(n+1,33)-1,4);if(leap===-1)leap=4;return{leap,gy,march}}
function g2d(gy,gm,gd){let d=div((gy+div(gm-8,6)+100100)*1461,4)+div(153*mod(gm+9,12)+2,5)+gd-34840408;return d-div(div(gy+100100+div(gm-8,6),100)*3,4)+752}
function d2g(jdn){let j=4*jdn+139361631;j+=div(div(4*jdn+183187720,146097)*3,4)*4-3908;const i=div(mod(j,1461),4)*5+308;
 const gd=div(mod(i,153),5)+1,gm=mod(div(i,153),12)+1,gy=div(j,1461)-100100+div(8-gm,6);return{gy,gm,gd}}
function j2d(jy,jm,jd){const r=jalCal(jy,true);return g2d(r.gy,3,r.march)+(jm-1)*31-div(jm,7)*(jm-7)+jd-1}
function d2j(jdn){const gy=d2g(jdn).gy;let jy=gy-621;const r=jalCal(jy,false);const j1=g2d(gy,3,r.march);let k=jdn-j1,jm,jd;
 if(k>=0){if(k<=185){jm=1+div(k,31);jd=mod(k,31)+1;return{y:jy,m:jm,d:jd}}k-=186}
 else{jy-=1;k+=179;if(r.leap===1)k+=1}
 jm=7+div(k,30);jd=mod(k,30)+1;return{y:jy,m:jm,d:jd}}
const isLeap=y=>jalCal(y,false).leap===0;
const dim=(y,m)=>m<=6?31:(m<=11?30:(isLeap(y)?30:29));
function weekday(o){const g=d2g(j2d(o.y,o.m,o.d));return WD[new Date(Date.UTC(g.gy,g.gm-1,g.gd)).getUTCDay()]}
function todayJ(){const n=new Date();return d2j(g2d(n.getFullYear(),n.getMonth()+1,n.getDate()))}
function parseDate(s,def){s=toEn(s).trim().replace(/[-.\s]/g,'/');if(!s)return null;let p=s.split('/').filter(x=>x!=='');
 if(p.length===1&&def)p=[def.y,def.m,p[0]];else if(p.length===2&&def)p=[def.y,p[0],p[1]];if(p.length!==3)return null;
 let[y,m,d]=p.map(Number);if([y,m,d].some(isNaN))return null;if(y<100)y+=1400;
 if(y<1300||y>1500||m<1||m>12||d<1||d>dim(y,m))return null;return{y,m,d}}
const fmtD=o=>o?`${o.y}/${pad(o.m)}/${pad(o.d)}`:'';
const keyOf=o=>o?o.y*10000+o.m*100+o.d:null;
const keyStr=s=>{const o=parseDate(s);return o?keyOf(o):null};
const keyToObj=k=>({y:Math.floor(k/10000),m:Math.floor(k/100)%100,d:k%100});
const showD=s=>{const o=parseDate(s);return o?`${weekday(o)} ${faTxt(fmtD(o))}`:(s?faTxt(s)+' ⚠':'—')};

/* ================= لایه داده (با sb و نشست برنامه نوبت‌دهی) ================= */
const TABLES={ord_orders:{order:'row_no.asc'},ord_cheques:{order:'row_no.asc'},ord_companies:{order:'name.asc'}};
const DATA_TABLES=['ord_orders','ord_cheques','ord_companies'];
const ORDER_BY={pos_invoices:'doc_no.desc',ord_orders:'row_no.asc',ord_cheques:'row_no.asc',ord_companies:'name.asc',ord_staff:'name.asc',ord_catalog:'id.asc',ord_sales:'day.asc',ord_company_submissions:'created_at.desc',hr_people:'name.asc',hr_logs:'day.asc',hr_adjust:'created_at.asc',hr_monthly_manual:'month.asc',ord_holidays:'day.asc',ord_company_lookup:'name.asc',acc_accounts:'sort.asc',acc_entries:'dkey.asc',acc_recurring:'created_at.asc',kb_receipts:'serial.asc',lt_slips:'serial.asc',cu_invoices:'created_at.desc',kb_customers:'name.asc'};
const DB={
 async all(t){let out=[],off=0;for(;;){const a=await sb(`/rest/v1/${t}?select=*&order=${ORDER_BY[t]}&limit=1000&offset=${off}`,{auth:true});out=out.concat(a||[]);if(!a||a.length<1000)break;off+=1000}if(t==='ord_orders')out.forEach(o=>{if(o.amount!=null)o.amount=+o.amount*10});return out},
 async save(t,o){o=Object.assign({},o);if(t!=='ord_staff')o.updated_at=new Date().toISOString();if(t==='ord_orders'&&o.amount!=null)o.amount=o.amount/10;
  if(o.id){const id=o.id;delete o.id;delete o.row_no;delete o.created_at;const r=await sb(`/rest/v1/${t}?id=eq.${encodeURIComponent(id)}`,{method:'PATCH',auth:true,body:o,prefer:'return=representation'});return fixO(t,r&&r[0])}
  delete o.id;if(!o.row_no)delete o.row_no;const r=await sb(`/rest/v1/${t}`,{method:'POST',auth:true,body:o,prefer:'return=representation'});return fixO(t,r&&r[0])},
 async del(t,id){await sb(`/rest/v1/${t}?id=eq.${encodeURIComponent(id)}`,{method:'DELETE',auth:true})},
 async bulk(t,arr,chunk){chunk=chunk||150;for(let i=0;i<arr.length;i+=chunk){await sb(`/rest/v1/${t}`,{method:'POST',auth:true,body:arr.slice(i,i+chunk).map(x=>{x=Object.assign({},x);delete x.id;if(t==='ord_orders'&&x.amount!=null)x.amount=x.amount/10;return x}),prefer:'return=minimal'})}},
 async clear(t){await sb(`/rest/v1/${t}?id=not.is.null`,{method:'DELETE',auth:true})}
};
/* ================= منطق کسب‌وکار ================= */
const S={staff:[],subm:[],imp:{table:'ord_companies',mode:'append',unit:'rial',tbl:null},sec:'dash',subs:{dash:'reports',visitor:'days',orders:'list',finance:'cheques',info:'companies',settings:'users'},orders:[],companies:[],cheques:[],loaded:false,syncAt:null,f:{q:'',st:'',from:'',to:'',by:'buy',visitor:''},cq:'',cf:'',ct:'',coq:'',cg:'',reqf:'pending',day:'',rf:'',rt:'',tf:'',tt:'',cashf:'',casht:'',gy:0,horizon:15,limit:0,climit:0};
function toNum(v){if(v==null||v==='')return null;const n=Number(toEn(v).replace(/[^\d.\-]/g,''));return isNaN(n)?null:n}
function findCompany(company,product){
 const c=norm(company);if(!c)return null;const rows=S.companies.filter(x=>norm(x.name)===c);if(!rows.length)return null;
 const p=norm(product);if(p){const hit=rows.find(x=>x.brand&&norm(x.brand).includes(p));if(hit)return hit;
  const hit2=rows.find(x=>x.brand&&p.split(' ').some(w=>w.length>2&&norm(x.brand).includes(w)));if(hit2)return hit2}
 return rows.find(x=>x.visitor)||rows[0]}
function lookupVisitor(company,product){const c=findCompany(company,product);return c?{visitor:c.visitor||'',phone:c.phone||'',found:true,margin:c.margin||'',cash:c.cash_terms||'',chq:c.cheque_terms||''}:{visitor:'',phone:'',found:false}}
const SETRE=/\s*⟦تسویه:([^⟧]*)⟧/;
const setDateOf=o=>{const m=SETRE.exec(o&&o.settle_terms||'');return m?m[1].trim():''};
const termsOf=o=>String(o&&o.settle_terms||'').replace(SETRE,'').trim();
const SET_TYPES=['رسید','نسیه'];
function decorate(){ // پرچم تکراری مانند اکسل
 const seen=new Set();const a=S.orders.slice().sort((x,y)=>(x.row_no||0)-(y.row_no||0));
 a.forEach(o=>{const k=[norm(o.company),norm(o.product),o.buy_date,o.ship_date,o.amount].join('|');o._dup=!!(o.company&&o.amount!=null&&seen.has(k));if(o.company&&o.amount!=null)seen.add(k);
  o._buy=keyStr(o.buy_date);o._ship=keyStr(o.ship_date);const sd=keyStr(setDateOf(o));o._set=(sd!=null&&sd!==o._ship&&SET_TYPES.includes(o.settle_type))?sd:null});
 const src=(S.chqAll&&S._ca===S.cheques)?S.chqAll:S.cheques;S.chqAll=src;
 src.forEach(c=>{c._key=keyStr(c.cheque_date);c._kind=tagOf(c,'نوع')==='in'?'in':'out';c._st=tagOf(c,'وضعیت')||'pending';c._del=!!tagOf(c,'حذف')});
 S.cheques=src.filter(c=>!c._del&&c._kind==='out');S._ca=S.cheques}
function report(from,to){
 const inR=k=>k!=null&&k>=from&&k<=to;const os=S.orders.filter(o=>!o._dup);
 const R={cash:0,chq:0,regCount:0,regSum:0,shipped:0,days:0,over:0};STATUSES.forEach(s=>{R[s]={n:0,sum:0}});
 os.forEach(o=>{const a=o.amount||0;
  if(inR(o._buy)){if(o.settle_type==='نقد')R.cash+=a;if(a>0)R.regCount++;R.regSum+=a}
  if(inR(o._ship)&&o.company){R.shipped++;const s=R[o.status]?o.status:'نامشخص';R[s].n++;R[s].sum+=a}
  if(o._ship!=null&&o._ship<=to&&o.status==='در انتظار دریافت')R.over++});
 S.cheques.forEach(c=>{if(inR(c._key))R.chq+=c.amount||0});
 R.days=j2d(...Object.values(keyToObj(to)))-j2d(...Object.values(keyToObj(from)))+1;return R}


function csv(rows,cols){const q=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"';
 return '\ufeff'+[cols.map(c=>q(c[1])).join(',')].concat(rows.map(r=>cols.map(c=>q(r[c[0]])).join(','))).join('\r\n')}
function download(name,text,type='text/csv;charset=utf-8'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}

/* ================= نقش‌ها، دسترسی‌ها و ناوبری ================= */
let role=null, me=null, roleLoading=false, setupNeeded=false;
const isMgr=()=>role==='manager'||role==='legacy';
const perms=()=>(me&&Array.isArray(me.perms))?me.perms:[];
const has=p=>isMgr()||perms().includes(p)||(role==='clerk'&&(p==='info'||p==='catalog'));
const PERMS=[['dash','داشبورد آنالیز'],['finance','مالی (چک‌ها و نمودارها)'],['info','اطلاعات (دیتابیس شرکت‌ها)'],['hr','حضور و غیاب و حقوق'],['sales','فروش روزانه'],['catalog','کالا و موجودی (مشاهده)'],['catalog_edit','ورود فایل کالا (ویرایش)'],['buyprice','دیدن قیمت خرید در بخش کالا'],['store','فروشگاه آنلاین (سفارش‌ها و موجودی)']];
function jwtSub(){try{const p=session.access_token.split('.')[1];return JSON.parse(atob(p.replace(/-/g,'+').replace(/_/g,'/'))).sub}catch(e){return null}}
const canEdit=o=>isMgr()||(!!o.created_by&&o.created_by===jwtSub());
async function loadMe(){
 if(!session){role=null;me=null;return}
 roleLoading=true;
 try{const a=await sb(`/rest/v1/ord_staff?id=eq.${jwtSub()}&select=*`,{auth:true});
  if(a&&a.length){me=a[0];role=a[0].active===false?'inactive':a[0].role;setupNeeded=false;let fresh='';try{fresh=sessionStorage.getItem('ord_fresh')||''}catch(e){}
   if(!fresh&&Array.isArray(me.perms)&&me.perms.includes('relogin')){clearSession();role=null;me=null;roleLoading=false;return}}
  else{me={name:'مدیر',perms:[]};role='legacy';setupNeeded=true}}
 catch(e){if(e&&e.status===401){clearSession();role=null;me=null}else{me={name:'مدیر',perms:[]};role='legacy';setupNeeded=true}}
 roleLoading=false;setTimeout(forceCheck,0)}
async function createStaff(name,username,password,pp){
 if(!/^[a-z0-9._-]{3,30}$/i.test(username))throw new Error('نام کاربری: حداقل ۳ حرف انگلیسی/عدد (بدون فاصله)');
 if(password.length<6)throw new Error('رمز عبور حداقل ۶ کاراکتر باشد');
 let d;try{d=await sb('/auth/v1/signup',{method:'POST',body:{email:username.toLowerCase()+MAILD,password,data:{name}}})}catch(e){throw new Error(e.message||'ساخت کاربر ناموفق')}
 const id=(d&&d.user&&d.user.id)||(d&&d.id);if(!id)throw new Error('شناسه کاربر دریافت نشد؛ در Supabase گزینه Confirm email را خاموش کنید.');
 await sb('/rest/v1/ord_staff',{method:'POST',auth:true,body:{id,name,username:username.toLowerCase(),role:'clerk',active:true,must_change:true,perms:pp||[]},prefer:'return=minimal'})}
async function changePassword(pw){if(pw.length<6)throw new Error('رمز عبور حداقل ۶ کاراکتر باشد');await sb('/auth/v1/user',{method:'PUT',auth:true,body:{password:pw}})}

const input=(id,label,val='',extra='')=>`<div class="fld"><label for="${id}">${label}</label><input id="${id}" value="${esc(val)}" ${extra}></div>`;
const area=(id,label,val='',rows=2)=>`<div class="fld" style="flex-basis:100%"><label for="${id}">${label}</label><textarea id="${id}" rows="${rows}">${esc(val)}</textarea></div>`;
const err=e=>(e&&e.message)||String(e);
const note=(m)=>window.toast(m);
function modal(html){const m=document.createElement('div');m.className='omodal ord-root';m.innerHTML=`<div class="box">${html}</div>`;
 m.addEventListener('mousedown',e=>{if(e.target===m)m.remove()});document.body.appendChild(m);m.close=()=>m.remove();return m}

async function loadAll(){loadProductGroups();
 const mg=isMgr(),inf=has('info'),fin=has('finance')||has('dash')||has('mfin');
 const [o,c,ch,st,sm,om]=await Promise.all([DB.all('ord_orders'),inf?DB.all('ord_companies').catch(()=>DB.all('ord_company_lookup')):DB.all('ord_company_lookup'),fin?DB.all('ord_cheques'):[],mg?DB.all('ord_staff'):[],inf?DB.all('ord_company_submissions').catch(()=>[]):[],sb('/rest/v1/ord_meta?key=like.oret:*&select=*',{auth:true}).catch(()=>[])]);
 S.oret={};(om||[]).forEach(r=>{if(r&&r.key&&r.value&&Array.isArray(r.value.items))S.oret[r.key.slice(5)]=r.value.items});
 S.orders=o;S.companies=c;S.cheques=ch;S.staff=st;S.subm=sm;decorate();S.loaded=true;S.syncAt=new Date();fireNotify();noteStart();settleLoad();if(catAvail())IDB.get('catalog').then(c=>{if(c&&c.rows&&c.rows.length&&!S.cat.rows.length){S.cat=c;S.catLoaded=true}})}
function ensureData(){if(S.loaded||S.loading||S.failed)return;S.loading=true;loadAll().then(()=>{S.loading=false;render()}).catch(e=>{S.loading=false;S.failed=err(e);render()})}
async function reload(){try{await loadAll();render()}catch(e){note('خطا در دریافت اطلاعات: '+err(e))}}
const retry=()=>{S.failed=null;S.loaded=false;render()};
const wrap=(inner,key,fab)=>`<div class="ord-root" data-v="${key}">${inner}${fab?'<button class="ofab" onclick="ORD.newOrder()" title="سفارش جدید">＋</button>':''}</div>`;
const pendingN=()=>(S.subm||[]).filter(x=>x.status==='pending').length;

const SEC={dash:['داشبورد',[['reports','گزارش‌ها'],['liquid','نقدینگی و چک'],['daily','جدول روز به روز'],['notes','یادداشت و برنامه']]],
 visitor:['ویزیتور',[['days','روزها (بازه زمانی)'],['plan','برنامه ویزیت'],['table','جدول ویزیت‌ها'],['invites','دعوت‌ها'],['bookings','نوبت‌ها']]],
 orders:['سفارشات',[['list','سفارش‌ها'],['table','جدول سفارش'],['qr','QR ثبت شرکت']]],
 acc:['حسابداری',[['liq','نقدینگی و سقف خرید'],['due','سررسیدها و بدهی'],['exp','هزینه‌ها'],['bill','قبوض و اقساط'],['sal','پرداخت حقوق'],['acct','حساب‌ها و صندوق'],['ledger','دفتر کل'],['pl','سود و زیان'],['set','تنظیمات']]],
 finance:['مالی',[['cheques','چک‌ها'],['growth','نمودار رشد'],['cash','جدول نقد و چک'],['accounts','حساب شرکت‌ها'],['profit','سود و مارژین']]],
 sales:['فروش',[['entry','ثبت فروش'],['import','ورود اکسل'],['table','جدول فروش'],['charts','نمودارها'],['an','تحلیل فروش (ساعتی و مقایسه)'],['gal','نمودارهای متنوع'],['methods','روش‌های تسویه'],['settle','انواع تسویه (فرم سفارش)'],['kb','کالا برگ (فیش)'],['lot','قرعه‌کشی'],['cust','مشتریان و گزارش قرعه'],['fac','فاکتورها']]],
 catalog:['کالا',[['list','جدول کالا'],['import','ورود اکسل'],['returns','لیست مرجوعی'],['groups','گروه‌های کالایی']]],
 hr:['حضور و حقوق',[['log','ورود و خروج'],['sheet','کارکرد ماهانه'],['pay','حقوق'],['slip','فیش حقوقی'],['shift','برنامه شیفت'],['people','نفرات'],['hol','تعطیلات']]],
 info:['اطلاعات',[['companies','شرکت‌ها'],['requests','درخواست‌ها']]],
 settings:['تنظیمات',[['users','کاربران'],['tools','تنظیمات ابزار']]],
 mfin:['مالی محمد',[['dash','داشبورد'],['orders','سفارشات'],['chq','ثبت چک'],['cash','جدول چک و نقد'],['rem','یادآوری و کارها']]],
 shop:['صفحه مشتری',[['edit','ویرایش صفحه'],['preview','پیش‌نمایش و انتشار'],['messages','پیام‌های مشتریان']]],
 store:['فروشگاه آنلاین',[['admin','مدیریت فروشگاه']]],
 links:['لینک‌ها و دسترسی‌ها',[['all','همه لینک‌ها']]],
 acct:['حساب من',[['main','حساب من']]]};
/* منوی اصلی ۱۰ بخشی: هر گروه چند بخش داخلی (SEC) را کنار هم نشان می‌دهد؛ دسترسی‌ها همان قبلی است */
const GRPS=[
 ['dash','📊 داشبورد',[['dash',['reports','notes']],['finance',['growth']],['sales',['gal','an','charts']]]],
 ['orders','🛒 سفارشات',[['orders'],['sales',['settle']]]],
 ['fin','💰 مالی و حسابداری',[['finance',['cheques','cash','accounts','profit']],['dash',['liquid','daily']],['acc']]],
 ['sales','🧾 فروش',[['sales',['entry','import','table','methods']]]],
 ['cust','🎟 مشتریان و قرعه',[['sales',['kb','lot','cust','fac']]]],
 ['goods','🏪 کالا و فروشگاه',[['catalog'],['store'],['shop']]],
 ['co','🚚 شرکت‌ها و ویزیتور',[['visitor'],['info']]],
 ['hr','⏱ حضور و حقوق',[['hr']]],
 ['set','⚙️ تنظیمات',[['settings'],['links'],['acct']]],
 ['mfin','📒 مالی محمد',[['mfin']]]];
const SUBL={'sales.settle':'انواع تسویه سفارش','sales.methods':'روش‌های دریافت فروش (کارت‌خوان‌ها)','finance.cash':'جدول نقد و چک (تاریخ خرید)','dash.daily':'جدول روزبه‌روز (تاریخ ارسال)','dash.liquid':'نقدینگی و چک شرکت‌ها','catalog.import':'ورود اکسل کالا','sales.import':'ورود اکسل فروش','sales.table':'جدول فروش','orders.table':'جدول سفارش','acc.set':'تنظیمات حسابداری','store.admin':'مدیریت فروشگاه آنلاین','shop.edit':'ویرایش صفحه مشتری','shop.preview':'پیش‌نمایش و انتشار صفحه','shop.messages':'پیام‌های مشتریان','links.all':'لینک‌ها و دسترسی‌ها','acct.main':'حساب من','settings.tools':'تنظیمات ابزار و پشتیبان','mfin.dash':'داشبورد محمد','mfin.orders':'سفارشات محمد','info.companies':'شرکت‌ها','catalog.list':'جدول کالا'};
function grpList(){
 const al=allowed();
 return GRPS.map(([id,label,parts])=>{const items=[];
  parts.forEach(([sec,only])=>{if(!al.includes(sec)||!SEC[sec])return;
   let subs=SEC[sec][1].filter(x=>(!only||only.includes(x[0]))&&subOk(sec,x[0]));
   subs.forEach(x=>items.push({sec,sub:x[0],label:SUBL[sec+'.'+x[0]]||x[1],first:subs[0]===x&&items.length>0}))});
  return {id,label,items}}).filter(g=>g.items.length)}
S.grpLast=S.grpLast||{};
const grpGo=id=>{const g=grpList().find(x=>x.id===id);if(!g)return;const l=S.grpLast[id];const it=(l&&g.items.find(i=>i.sec===l.sec&&i.sub===l.sub))||g.items[0];S.sec=it.sec;S.subs[it.sec]=it.sub;S.limit=0;render();window.scrollTo(0,0)};
const itemGo=(sec,sub)=>{S.sec=sec;S.subs[sec]=sub;S.limit=0;const g=grpList().find(x=>x.items.some(i=>i.sec===sec&&i.sub===sub));if(g)S.grpLast[g.id]={sec,sub};render();window.scrollTo(0,0)};
const secOk=k=>k==='catalog'?(has('catalog')||has('catalog_edit')):has(k);
const allowed=()=>{const a=allowed0();return (isMgr()||has('mfin'))?a.slice(0,a.indexOf('acct')<0?a.length:a.indexOf('acct')).concat(['mfin'],a.indexOf('acct')<0?[]:['acct']):a};
const allowed0=()=>isMgr()?['dash','visitor','orders','finance','acc','sales','catalog','hr','info','store','shop','links','settings']:['orders'].concat(['dash','finance','sales','catalog','hr','info','store'].filter(secOk),['acct']);
function shell(){
const al=allowed();if(!al.includes(S.sec))S.sec=al.includes('orders')?'orders':al[0];
 const grps=grpList();let cur=grps.find(g=>g.items.some(i=>i.sec===S.sec&&i.sub===S.subs[S.sec]))||grps.find(g=>g.items.some(i=>i.sec===S.sec));if(!cur&&grps.length){cur=grps[0];S.sec=cur.items[0].sec;S.subs[S.sec]=cur.items[0].sub}
 const subs0=SEC[S.sec][1].filter(x=>subOk(S.sec,x[0]));const subs=subs0.length?subs0:SEC[S.sec][1];let sub=S.subs[S.sec]||subs[0][0];if(!subs.some(x=>x[0]===sub))sub=subs[0][0];S.subs[S.sec]=sub;
 if(cur)S.grpLast[cur.id]={sec:S.sec,sub};
 const nav=`<div class="ord-root" data-v="nav"><div class="tabs gtabs">${grps.map(g=>`<button class="${cur&&cur.id===g.id?'on':''}" data-g="${g.id}" onclick="ORD.grp('${g.id}')">${g.label}${g.id==='co'&&isMgr()&&pendingN()?' •':''}</button>`).join('')}</div>
  <div class="row subbar">${cur&&cur.items.length>1?cur.items.map(x=>`${x.first?'<span class="sbsep"></span>':''}<button class="chip ${S.sec===x.sec&&sub===x.sub?'on':''}" onclick="ORD.item('${x.sec}','${x.sub}')">${x.label}${x.sub==='requests'&&pendingN()?' ('+fa(pendingN())+')':''}</button>`).join(''):''}<button class="chip refresh" onclick="ORD.refresh()">🔄 بروزرسانی</button></div></div>`;
 return nav+body(sub)}
function body(sub){
 if(S.sec==='visitor')return ({days:daysTab,plan:planTab,table:schedTab,invites:invitesTab,bookings:bookingsTab}[sub])();
 if(S.sec==='shop')return SHOP.admin(sub);
 if(S.sec==='links')return viewLinks();
 if(S.sec==='store')return storeFrame();
 if(S.sec==='settings'&&sub==='tools')return settingsTab()+wrap(viewTools()+exportCard(),'settings.tools');
 if(S.sec==='hr'){if(S.hrFailed)return wrap(`<div class="card"><p>${esc(S.hrFailed)}</p><p class="muted">اسکریپت پایگاه داده (supabase_schema.sql) را دوباره اجرا کنید تا جدول‌های حضور و حقوق ساخته شوند.</p><button class="btn block" onclick="ORD.refresh()">تلاش دوباره</button></div>`,'err');if(!S.hrLoaded){ensureHr();return '<p class="muted">در حال بارگذاری…</p>'}}

 if(S.sec==='sales'){if(S.salesFailed)return wrap(`<div class="card"><p>${esc(S.salesFailed)}</p><p class="muted">اسکریپت پایگاه داده (supabase_schema.sql) را دوباره اجرا کنید.</p><button class="btn block" onclick="ORD.refresh()">تلاش دوباره</button></div>`,'err');if(!S.salesLoaded){ensureSales();return '<p class="muted">در حال بارگذاری…</p>'}}
 if(S.sec==='catalog'){if(S.catFailed)return wrap(`<div class="card"><p>${esc(S.catFailed)}</p><p class="muted">اسکریپت پایگاه داده (supabase_schema.sql) را دوباره اجرا کنید.</p><button class="btn block" onclick="ORD.refresh()">تلاش دوباره</button></div>`,'err');if(!S.catLoaded){ensureCat();return '<p class="muted">در حال بارگذاری…</p>'}}
 if(S.failed)return wrap(`<div class="card"><p>${esc(S.failed)}</p><p class="muted">اگر هنوز اسکریپت پایگاه داده (supabase_schema.sql) را اجرا نکرده‌اید، ابتدا آن را اجرا کنید.</p><button class="btn block" onclick="ORD.retry()">تلاش دوباره</button></div>`,'err');
 if(!S.loaded){ensureData();return '<p class="muted">در حال بارگذاری…</p>'}
 const key=S.sec+'.'+sub;
 const V={'mfin.dash':mfDash,'mfin.orders':mfOrd,'mfin.chq':mfChq,'mfin.cash':mfCash,'mfin.rem':viewNotes,'sales.settle':viewSettle,'dash.notes':viewNotes,'dash.reports':viewReports,'dash.liquid':viewLiquid,'dash.daily':viewDaily,'orders.list':viewOrders,'orders.table':viewOrders,'finance.cheques':viewCheques,'finance.growth':viewGrowth,'finance.cash':viewCash,'finance.accounts':viewAccounts,'finance.profit':viewProfit,'sales.entry':viewSalesEntry,'sales.import':viewSalesImport,'sales.table':viewSalesTable,'sales.charts':viewSalesCharts,'sales.methods':viewSalesMethods,'catalog.list':viewCatalog,'catalog.import':viewCatImport,'catalog.returns':viewRetList,'orders.qr':viewQr,'hr.log':viewHrLog,'hr.sheet':viewHrSheet,'hr.pay':viewHrPay,'hr.slip':viewHrSlip,'catalog.groups':viewGroups,'hr.people':viewHrPeople,'hr.hol':viewHrHol,'info.companies':viewCompanies,'info.requests':viewRequests,'settings.users':viewUsers,'acct.main':viewAcct}[key]||ACC_V[key]||KBS_V[key];
 return wrap(V(),key,key.startsWith('orders.')||key==='dash.reports')}
const setupBox=()=>`<div class="note"><b>راه‌اندازی لازم است</b><br>حساب شما هنوز در جدول کاربران سفارش‌ها (ord_staff) به‌عنوان مدیر ثبت نشده یا جدول‌ها ساخته نشده‌اند. فایل supabase_schema.sql را در Supabase اجرا و دستور ثبت مدیر انتهای آن را اجرا کنید.</div>`;
function ownerView(){
 if(role===null){if(!roleLoading)loadMe().then(render);return '<p class="muted">در حال بررسی دسترسی…</p>'}
 if(role==='inactive')return `<section class="card"><p>این حساب غیرفعال است.</p><button class="btn ghost block" onclick="logout()">خروج</button></section>`;
 if(!isMgr())return `<section class="card"><h3>دسترسی ندارید</h3><p class="muted">این حساب «مسئول سفارش» است. از بخش «مسئول سفارش» (بالای صفحه) استفاده کنید.</p><button class="btn ghost block" onclick="logout()">خروج</button></section>`;
 return (setupNeeded?setupBox():'')+shell()}
function clerkView(){
 if(!session)return `<section class="card ord-root" data-v="login"><h2>ورود مسئول سفارش</h2><p class="muted">با نام کاربری و رمزی که مدیر به شما داده وارد شوید.</p>
  <label for="oc_u">نام کاربری</label><input id="oc_u" dir="ltr" autocapitalize="none" autocomplete="username" value="${esc(ui.cu||'')}">
  <label for="oc_p">رمز</label><input id="oc_p" type="password" dir="ltr" autocomplete="current-password" onkeydown="if(event.key==='Enter')ORD.clerkLogin()">
  ${errHtml()}${btn('ورود','ORD.clerkLogin()')}</section>`;
 if(role===null){if(!roleLoading)loadMe().then(render);return '<p class="muted">در حال بررسی دسترسی…</p>'}
 if(role==='inactive')return `<section class="card"><p>این حساب غیرفعال است؛ با مدیر تماس بگیرید.</p><button class="btn ghost block" onclick="logout()">خروج</button></section>`;
 if(isMgr())return `<section class="card"><h3>با حساب مدیر وارد شده‌اید</h3><p class="muted">همه بخش‌ها در «مدیر» هستند.</p><button class="btn block" onclick="setMode('owner')">رفتن به بخش مدیر</button></section>`;
 return shell()}
async function clerkLogin(){
 const u=$('#oc_u').value.trim().toLowerCase(),p=$('#oc_p').value;ui.cu=u;if(!u||!p){ui.err='نام کاربری و رمز را وارد کنید.';render();return}
 ui.busy=true;ui.err='';render();
 try{const res=await fetch(SB_URL+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:SB_KEY,'Content-Type':'application/json'},body:JSON.stringify({email:u.includes('@')?u:u+MAILD,password:p})});
  const d=await res.json();if(!res.ok)throw {bad:true};setSession(d);try{sessionStorage.setItem('ord_fresh','1')}catch(e){}ui.busy=false;S.loaded=false;S.failed=null;role=null;await loadMe();S.sec='orders';render()}
 catch(e){ui.busy=false;ui.err=(e&&e.bad)?'نام کاربری یا رمز اشتباه است.':'ارتباط با سرور برقرار نشد.';render()}}
function bind(){
 const app=document.getElementById('app');const roots=app.querySelectorAll('.ord-root[data-v]');app.classList.toggle('wide',roots.length>0&&![...roots].every(r=>r.dataset.v==='login'));
 const c=[...roots].find(r=>!['nav','login','err'].includes(r.dataset.v));if(!c||!S.loaded)return;
 const f={'mfin.dash':mfBindDash,'mfin.orders':mfBindOrd,'mfin.chq':mfBindChq,'mfin.cash':mfBindCash,'mfin.rem':bindNotes,'sales.settle':bindSettle,'dash.notes':bindNotes,'dash.reports':bindReports,'dash.daily':bindDaily,'dash.liquid':bindLiquid,'orders.list':bindOrders,'orders.table':bindOrders,'finance.cheques':bindChq,'finance.growth':bindGrowth,'finance.cash':bindCash,'finance.accounts':bindAccounts,'finance.profit':bindProfit,'sales.entry':bindSalesEntry,'sales.import':bindSalesImport,'sales.table':bindSalesTable,'sales.charts':bindSalesCharts,'sales.methods':bindSalesMethods,'catalog.list':bindCatalog,'catalog.import':bindCatImport,'catalog.returns':bindRetList,'orders.qr':bindQr,'hr.log':bindHrLog,'hr.sheet':bindHrSheet,'hr.pay':bindHrPay,'hr.slip':bindHrSlip,'catalog.groups':bindGroups,'hr.people':bindHrPeople,'hr.hol':bindHrHol,'info.companies':bindComp,'info.requests':bindReq,'settings.users':bindUsers,'settings.tools':()=>{bindTools();bindExport()},'acct.main':bindAcct}[c.dataset.v]||ACC_B[c.dataset.v]||KBS_B[c.dataset.v];if(f)f()}
function reset(){try{LT.loaded=false;LT.rows=[];LT.cfg=null;LT.failed=null;KB.loaded=false;KB.rows=[];KB.cfg=null;KB.failed=null;SH.loaded=false;SH.weeks={};SH.cfg=null;SH.failed=null;ACC.loaded=false;ACC.failed=null;ACC.loading=false;ACC.acc=[];ACC.ent=[];ACC.rec=[];ACC.cfg=null}catch(e){}role=null;me=null;roleLoading=false;setupNeeded=false;Object.assign(S,{orders:[],companies:[],cheques:[],staff:[],subm:[],hr:null,hrLoaded:false,hrFailed:null,sales:[],salesLoaded:false,salesFailed:null,cat:{cols:[],rows:[],meta:null},catLoaded:false,catFailed:null,loaded:false,loading:false,failed:null,sec:'dash'})}
const secGo=k=>{S.sec=k;render();window.scrollTo(0,0)};
const subGo=k=>{S.subs[S.sec]=k;S.limit=0;render()};
function refresh(){if(S.sec==='visitor'){window.loadOwner();return}
 if(S.sec==='sales'){S.salesFailed=null;S.salesLoaded=false;S.salesLoading=false;ensureSales();note('در حال بروزرسانی…');return}
 if(S.sec==='catalog'){S.catFailed=null;S.catLoaded=false;S.catLoading=false;ensureCat();note('در حال بروزرسانی…');return}
 if(S.sec==='hr'){SH.loaded=false;SH.failed=null;S.hrFailed=null;S.hrLoaded=false;S.hrLoading=false;ensureHr();note('در حال بروزرسانی…');return}
 if(S.sec==='sales'&&S.subs.sales==='kb'){KB.loaded=false;KB.failed=null;KB.loading=false;note('در حال بروزرسانی…');render();return}
 if(S.sec==='sales'&&S.subs.sales==='gal'){GAL.loaded=false;GAL.failed=null;GAL.loading=false;GAL.grp=null;AN._i=null;POS.loaded=false;POS.failed=null}
 if(S.sec==='sales'&&S.subs.sales==='an'){AN.loaded=false;AN.failed=null;AN.loading=false;AN._i=null;POS.loaded=false;POS.failed=null}
 if(S.sec==='sales'&&(S.subs.sales==='fac'||S.subs.sales==='inv')){FAC.loaded=false;FAC.failed=null;FAC.loading=false;POS.loaded=false;POS.failed=null;INV.loaded=false;INV.failed=null;INV.loading=false;note('در حال بروزرسانی…');render();return}
 if(S.sec==='sales'&&(S.subs.sales==='lot'||S.subs.sales==='cust')){INV.loaded=false;KC.loaded=false;LT.loaded=false;LT.failed=null;LT.loading=false;note('در حال بروزرسانی…');render();return}
 if(S.sec==='acc'){ACC.failed=null;ACC.loaded=false;ACC.loading=false;S.salesFailed=null;note('در حال بروزرسانی…');render();return}S.failed=null;reload().then(()=>note('بروزرسانی شد ✓'))}
function boot(){if(session&&role===null&&!roleLoading)loadMe().then(render)}

function mtx(R){const st=s=>R[s];return `<div class="mt">
 <div><small>مبلغ سفارش نقدی</small><b>${fa(R.cash)}</b></div><div><small>مبلغ چک</small><b>${fa(R.chq)}</b></div>
 <div><small>تعداد سفارش ثبت‌شده</small><b>${fa(R.regCount)}</b></div><div><small>مبلغ کل فاکتورها</small><b>${fa(R.regSum)}</b></div>
 <div><small>تعداد بار ارسالی</small><b>${fa(R.shipped)}</b></div>
 <div class="okc"><small>بار دریافت‌شده</small><b>${fa(st('دریافت شده').n)}</b><small>${fa(st('دریافت شده').sum)}</small></div>
 <div class="badc"><small>بار کنسل‌شده</small><b>${fa(st('کنسل شده').n)}</b><small>${fa(st('کنسل شده').sum)}</small></div>
 <div><small>در انتظار دریافت</small><b>${fa(st('در انتظار دریافت').n)}</b><small>${fa(st('در انتظار دریافت').sum)}</small></div>
 <div class="unkc"><small>نامشخص</small><b>${fa(st('نامشخص').n)}</b><small>${fa(st('نامشخص').sum)}</small></div>
 <div><small>بار معوق تا پایان بازه</small><b>${fa(R.over)}</b></div></div>`}
function statusBar(R){const tot=STATUSES.reduce((s,k)=>s+R[k].n,0)||1;const col={'دریافت شده':'#00B050','کنسل شده':'#FF0000','در انتظار دریافت':'#9fb4cf','نامشخص':'#FFE600'};
 return `<div class="bar">${STATUSES.map(k=>`<i style="width:${R[k].n/tot*100}%;background:${col[k]}" title="${k}"></i>`).join('')}</div><div class="hint">${STATUSES.map(k=>`${k}: ${fa(R[k].n)}`).join(' · ')}</div>`}
function orderCard(o){
 const cls=orderTone(o);const tel=o.phone?`<a href="tel:${esc(toEn(o.phone))}">📞 ${esc(o.visitor||'')} ${faTxt(o.phone)}</a>`:(o.visitor?esc(o.visitor):'<span class="muted">ویزیتور ثبت نشده</span>');
 return `<div class="ord ${cls==='wait'?'':cls} ${o._dup?'dup':''}" data-id="${esc(o.id)}">
 <h3><span class="tag">${faTxt(o.row_no||'')}</span>${esc(o.company)} <span class="muted" style="font-weight:400">${esc(o.product||'')}</span> <span class="st ${cls}">${cls==='bad'?'معوق · ':''}${esc(o.status||'')}</span>${o._dup?'<span class="tag warn">تکراری</span>':''}</h3>
 <div class="meta">خرید: ${showD(o.buy_date)} ← ارسال: ${showD(o.ship_date)}<br><span class="amt">${fa(o.amount)}</span> ریال · ${esc(o.settle_type||'')} ${esc(termsOf(o))}${setDateOf(o)?' · تسویه '+faTxt(setDateOf(o)):''} ${o.margin?'· مارژین '+esc(o.margin):''}<br>${tel}${o.cartons?' · کارتن: '+esc(o.cartons):''}${ordNotes(o)?'<br>📝 '+esc(ordNotes(o)):''}${ordImg(o)?'<br><a href="#" data-oi="'+esc(ordImg(o))+'">🖼 لیست سفارش</a>':''}</div>
 ${o.created_by_name?`<div class="hint">ثبت‌کننده: ${esc(o.created_by_name)}</div>`:''}
 ${canEdit(o)?`<div class="row" style="margin-top:7px"><button class="btn sm" data-a="edit">ویرایش</button>${STATUSES.filter(s=>s!==o.status).map(s=>`<button class="btn sec sm" data-a="st" data-s="${s}">${s}</button>`).join('')}<button class="btn red sm" data-a="del">حذف</button></div>`:(has('order_status')?`<div class="row" style="margin-top:7px">${STATUSES.filter(s=>s!==o.status).map(s=>`<button class="btn sec sm" data-a="st" data-s="${s}">${s}</button>`).join('')}</div>`:'<div class="hint">فقط مشاهده (سفارش ثبت‌شده توسط دیگری)</div>')}</div>`}
const ORDER_COLS=[['row_no','ردیف'],['buy_date','تاریخ خرید'],['ship_date','تاریخ ارسال'],['company','نام شرکت'],['product','محصول'],['status','وضعیت بار'],['amount','مبلغ فاکتور ریال'],['settle_type','نوع تسویه'],['settle_terms','شرایط تسویه'],['margin','مارژین'],['visitor','ویزیتور'],['phone','شماره تماس'],['cartons','تعداد کارتن'],['notes','توضیحات']];
function exportOrders(a){download('orders.csv',csv(a,ORDER_COLS))}

document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('[data-oi]');if(a){e.preventDefault();e.stopPropagation();showOrdImg(a.dataset.oi)}},true);
const ordImg=o=>tagOf(o,'img');const ordNotes=o=>String(o&&o.notes||'').replace(TAG_RE,'').trim();
const ordImgPath=u=>{const i=String(u||'').indexOf('/ord-images/');return i<0?'':u.slice(i+12)};
function showOrdImg(u){const m=modal(`<h2>🖼 تصویر لیست سفارش</h2><div style="text-align:center"><img src="${esc(u)}" style="max-width:100%;max-height:70vh;border-radius:8px"></div><div class="row" style="margin-top:8px"><a class="btn sec" href="${esc(u)}" target="_blank" rel="noopener">باز کردن در صفحهٔ جدید</a><button class="btn sec" id="oi_x">بستن</button></div>`);$('#oi_x',m).onclick=()=>m.close()}
async function purgeOrdImages(days,dry){const t=todayJ(),tj=j2d(t.y,t.m,t.d);const L=S.orders.filter(o=>ordImg(o)).filter(o=>{const p=parseDate(o.buy_date);return p&&tj-j2d(p.y,p.m,p.d)>days});if(dry)return L.length;let ok=0,fail=0;
 for(const o of L){try{const path=ordImgPath(ordImg(o));if(path){const r=await fetch(`${SB_URL}/storage/v1/object/ord-images/${path}`,{method:'DELETE',headers:{apikey:SB_KEY,Authorization:'Bearer '+session.access_token}});if(!r.ok&&r.status!==404)throw new Error('حذف فایل ناموفق ('+r.status+')')}
  await DB.save('ord_orders',{id:o.id,notes:ordNotes(o)||null});ok++}catch(e){fail++}}
 await reload();return {ok,fail}}
function compHist(name){const L=S.orders.filter(x=>norm(x.company)===norm(name)).sort((a,b)=>(a.row_no||0)-(b.row_no||0)||String(a.buy_date).localeCompare(String(b.buy_date)));const ch=[];let pm=null,pt=null;
 L.forEach(x=>{const mg=String(x.margin||'').trim(),tm=String(termsOf(x)||'').trim();if(pm!==null&&mg&&mg!==pm)ch.push({d:x.buy_date,k:'مارژین',a:pm,b:mg});if(pt!==null&&tm&&tm!==pt)ch.push({d:x.buy_date,k:'شرایط/تایم چک',a:pt,b:tm});if(mg)pm=mg;if(tm)pt=tm});
 return{last:L[L.length-1]||null,ch:ch.slice(-4).reverse(),n:L.length}}
function lastOrderModal(o){const rows=[['تاریخ خرید',o.buy_date],['تاریخ ارسال',o.ship_date],['شرکت',o.company],['محصول',o.product],['مبلغ',o.amount!=null?fa(o.amount)+' ریال':''],['نوع تسویه',o.settle_type],['شرایط تسویه / تایم چک',termsOf(o)],['مارژین',o.margin],['تعداد کارتن',o.cartons],['وضعیت',o.status],['ویزیتور',o.visitor],['توضیحات',o.notes]].filter(r=>r[1]);
 const m=modal(`<h2>آخرین سفارش ${esc(o.company||'')}</h2><div class="scroll"><table style="min-width:0">${rows.map(r=>`<tr><th style="text-align:right;width:36%">${r[0]}</th><td style="text-align:right">${esc(faTxt(String(r[1])))}</td></tr>`).join('')}</table></div><div class="row" style="margin-top:8px"><button class="btn sec" id="lo_x">بستن</button></div>`);$('#lo_x',m).onclick=()=>m.close()}
function openOrder(o){
 const isNew=!o;o=o||{buy_date:fmtD(todayJ()),status:'در انتظار دریافت',settle_type:'نقد'};let manual=!!(o.visitor||o.phone)&&!isNew;
 const m=modal(`<h2>${isNew?'سفارش جدید':'ویرایش سفارش '+faTxt(o.row_no||'')}</h2><form id="of" autocomplete="off">
 <div class="row">${input('f_buy','تاریخ خرید',o.buy_date,'inputmode="numeric"')}${input('f_ship','تاریخ ارسال',o.ship_date||'','inputmode="numeric"')}</div><div class="hint" id="dh"></div>
 <div class="row"><div class="fld" style="flex:2"><label for="f_company">نام شرکت</label><input id="f_company" list="dl_c" value="${esc(o.company||'')}"></div><div class="fld"><label for="f_product">محصول</label><div class="row" style="flex-wrap:nowrap"><input id="f_product" list="dl_p" value="${esc(o.product||'')}">${catAvail()?'<button type="button" class="btn sec sm" id="f_cat" title="جستجو در دیتابیس کالا">🔍</button>':''}</div></div></div>
 <datalist id="dl_c">${[...new Set(S.companies.map(c=>c.name))].map(n=>`<option value="${esc(n)}">`).join('')}</datalist><datalist id="dl_p">${[...new Set(S.orders.map(x=>x.product).filter(Boolean).concat(S.cat.cols.length?S.cat.rows.slice(0,3000).map(r=>r[catNameCol()]).filter(Boolean):[]))].map(n=>`<option value="${esc(n)}">`).join('')}</datalist>
 <div class="row">${moneyIn('f_amount','مبلغ فاکتور (ریال)',o.amount)}<div class="fld"><label for="f_stype">نوع تسویه</label><select id="f_stype">${SETTLE.map(s=>`<option ${o.settle_type===s?'selected':''}>${s}</option>`).join('')}</select></div></div>
 <div id="lastBox"></div><div class="hint" id="accWarn" style="color:var(--bad);font-weight:600"></div>
 <div class="row">${input('f_terms','شرایط تسویه',termsOf(o))}${input('f_margin','مارژین',o.margin||'')}${input('f_cartons','تعداد کارتن',o.cartons||'')}</div>
 <div class="row" id="sdRow" style="display:none">${input('f_sdate','تاریخ تسویه (اگر با تاریخ ارسال فرق دارد)',setDateOf(o),'inputmode="numeric"')}</div><div class="hint" id="sdHint" style="display:none">مبلغ خرید در «نسیه و تسویه متنوع» روز ارسال می‌ماند و در تاریخ تسویه، به‌عنوان نقد حساب می‌شود.</div>
 <div class="row"><div class="fld"><label for="f_status">وضعیت بار</label><select id="f_status">${STATUSES.map(s=>`<option ${o.status===s?'selected':''}>${s}</option>`).join('')}</select></div></div>
 <div class="row">${input('f_visitor','ویزیتور',o.visitor||'')}${input('f_phone','شماره تماس',o.phone||'','inputmode="tel" dir="ltr"')}</div><div class="hint" id="vh"></div>
 <div class="fld"><label for="f_notes">توضیحات</label><textarea id="f_notes">${esc(ordNotes(o))}</textarea></div>
 <div class="card" style="margin:8px 0;padding:8px"><div class="row"><b>📎 پیوست عکس لیست سفارش</b><input type="file" id="f_imgf" accept="image/*" style="max-width:220px"></div><div id="f_imgv" class="hint"></div></div>
 <div id="retBox"></div>
 <div class="row" style="margin-top:12px"><button class="btn" id="f_save">ذخیره</button><button type="button" class="btn sec" id="f_cancel">انصراف</button></div></form>`);
 const g=id=>$('#'+id,m);let imgUrl=ordImg(o)||'';
 const imgDraw=()=>{g('f_imgv').innerHTML=imgUrl?`<img src="${esc(imgUrl)}" style="max-height:90px;border-radius:6px;vertical-align:middle"> <button type="button" class="btn sec sm" id="f_imgx">✕ حذف پیوست</button>`:'';const x=g('f_imgx');if(x)x.onclick=()=>{imgUrl='';imgDraw()}};imgDraw();
 g('f_imgf').onchange=async e=>{const f=e.target.files[0];if(!f)return;g('f_imgv').textContent='در حال آپلود…';try{imgUrl=await uploadCatImage(f,'orders',1400,0.7)}catch(x){note('خطا: '+err(x),6000)}imgDraw()};
 const retCtl=mountReturns(m,o);const shipCtl=mountShipBox(m,o);
 const dateHint=()=>{const t=todayJ();const b=parseDate(g('f_buy').value,t),s=parseDate(g('f_ship').value,b||t);
  g('dh').textContent=`خرید: ${g('f_buy').value?(b?weekday(b)+' '+faTxt(fmtD(b)):'⚠ نامعتبر'):'—'}   |   ارسال: ${g('f_ship').value?(s?weekday(s)+' '+faTxt(fmtD(s)):'⚠ نامعتبر'):'—'}`};
 const vis=()=>{const v=lookupVisitor(g('f_company').value,g('f_product').value);
  if(!g('f_company').value.trim()){g('vh').textContent='';g('lastBox').innerHTML='';return}
  if(!manual){g('f_visitor').value=v.visitor;g('f_phone').value=v.phone}
  if(isNew){const last=S.orders.filter(x=>norm(x.company)===norm(g('f_company').value)).sort((x,y)=>(y.row_no||0)-(x.row_no||0))[0];
   if(last&&!g('f_terms').value)g('f_terms').value=termsOf(last);if(!g('f_margin').value)g('f_margin').value=(last&&last.margin)||v.margin||''}
  {const H=compHist(g('f_company').value),lb=g('lastBox');if(H.last&&(isNew||H.last.id!==o.id)){const l=H.last;lb.innerHTML=`<div class="card" style="margin:6px 0;padding:8px"><div class="hint" style="margin:0;font-size:13px">آخرین سفارش: <b>${faTxt(l.buy_date||'')}</b> · مارژین: <b>${esc(faTxt(String(l.margin||'—')))}</b> · شرایط/تایم چک: <b>${esc(faTxt(String(termsOf(l)||'—')))}</b></div>${H.ch.length?`<div class="hint" style="margin:4px 0 0">آخرین تغییرات: ${H.ch.map(c=>`${faTxt(c.d||'')} ${c.k}: ${esc(faTxt(c.a))} ← <b>${esc(faTxt(c.b))}</b>`).join(' | ')}</div>`:'<div class="hint" style="margin:4px 0 0">تغییری در مارژین/شرایط ثبت نشده است.</div>'}<button type="button" class="btn sec sm" id="lo_show" style="margin-top:4px">👁 نمایش آخرین سفارش</button></div>`;const b=$('#lo_show',m);if(b)b.onclick=()=>lastOrderModal(l)}else lb.innerHTML=''}
  g('vh').className='hint'+(v.found?' ok':'');g('vh').textContent=v.found?(manual?'ویزیتور دستی ثبت شده است.':'ویزیتور و شماره از مشخصات شرکت‌ها پیدا شد (قابل ویرایش).'):'این شرکت در «شرکت‌ها» پیدا نشد؛ ویزیتور را دستی بنویسید.'};
 ['f_buy','f_ship'].forEach(i=>g(i).oninput=()=>{dateHint();shipCtl.update()});['f_company','f_product'].forEach(i=>{g(i).oninput=vis;g(i).onchange=vis});
 ['f_visitor','f_phone'].forEach(i=>g(i).oninput=()=>{manual=true;g('vh').className='hint';g('vh').textContent='ویزیتور دستی ثبت شده است.'});
 dateHint();if(!isNew)vis();shipCtl.update();
 const ordWarn=()=>{try{const a=g('f_amount').value.trim()?toNum(g('f_amount').value):null;if(!a)return '';const st=g('f_stype').value;let k=null;
  if(st==='نقد'){const sp=parseDate(g('f_ship').value)||parseDate(g('f_buy').value);k=sp?keyOf(sp):null}
  else if(SET_TYPES.includes(st)&&g('f_sdate').value.trim()){const sp=parseDate(g('f_sdate').value);k=sp?keyOf(sp):null}
  if(k==null)return '';return accWarnFor(a,k,{order:o&&o.id})}catch(e){return ''}};
 const ordWarnShow=()=>{g('accWarn').textContent=ordWarn()};['f_amount','f_stype','f_ship','f_sdate'].forEach(i=>{const e=g(i);if(e){e.addEventListener('input',ordWarnShow);e.addEventListener('change',ordWarnShow)}});setTimeout(ordWarnShow,300);
 g('f_cancel').onclick=()=>m.close();
 const fc=document.getElementById('f_cat');if(fc)fc.onclick=()=>openCatPicker(n=>{g('f_product').value=n;vis()});
 m.addEventListener('keydown',e=>{if(e.key==='Escape')m.close();if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();const els=$$('input,select,textarea',m).filter(x=>!x.disabled);const i=els.indexOf(e.target);if(i===els.length-1||els[i+1].tagName==='TEXTAREA'&&false)g('f_save').click();else els[i+1].focus()}});
 setTimeout(()=>g(isNew?'f_buy':'f_company').focus(),50);
 $('#of',m).onsubmit=async e=>{e.preventDefault();const t=todayJ();
  const b=parseDate(g('f_buy').value,t);if(!b)return note('تاریخ خرید نامعتبر است');
  let s=null;if(g('f_ship').value.trim()){s=parseDate(g('f_ship').value,b);if(!s)return note('تاریخ ارسال نامعتبر است')}
  const company=g('f_company').value.trim();if(!company)return note('نام شرکت را وارد کنید');
  const amt=g('f_amount').value.trim()?toNum(g('f_amount').value):null;if(g('f_amount').value.trim()&&amt==null)return note('مبلغ نامعتبر است');
  let sdv='';if(SET_TYPES.includes(g('f_stype').value)&&g('f_sdate').value.trim()){const sp=parseDate(g('f_sdate').value,s||b);if(!sp)return note('تاریخ تسویه نامعتبر است');if(!s||fmtD(sp)!==fmtD(s))sdv=fmtD(sp)}
  {const w=ordWarn();if(w&&!confirm(w+'\n\nبا این حال ذخیره شود؟'))return}
  const rec={buy_date:fmtD(b),ship_date:s?fmtD(s):null,company,product:g('f_product').value.trim()||null,status:g('f_status').value,amount:amt,settle_type:g('f_stype').value,
   settle_terms:((g('f_terms').value.trim()+(sdv?' ⟦تسویه:'+sdv+'⟧':'')).trim())||null,margin:g('f_margin').value.trim()||null,visitor:g('f_visitor').value.trim()||null,phone:toEn(g('f_phone').value).trim()||null,cartons:g('f_cartons').value.trim()||null,notes:((g('f_notes').value.trim()+(imgUrl?' ⟦img:'+imgUrl+'⟧':'')).trim())||null};
  if(!isNew)rec.id=o.id;else{rec.created_by_name=me.name;rec.created_by=jwtSub()}g('f_save').disabled=true;
  try{const sv=await DB.save('ord_orders',rec);let rn='';try{await saveOret((sv&&sv.id)||o.id,retCtl.get())}catch(ex){rn=' (ثبت ضایعات/مرجوعی انجام نشد: '+err(ex)+')'}m.close();note((isNew?'سفارش ثبت شد ✓':'ذخیره شد ✓')+rn,rn?6000:undefined);await reload()}catch(x){note('خطا: '+err(x),5000);g('f_save').disabled=false}}}

const TAG_RE=/\s*⟦([^:⟧]+):([^⟧]*)⟧/g;
const tagOf=(c,k)=>{let r='';String(c&&c.notes||'').replace(TAG_RE,(m,a,b)=>{if(a===k)r=b.trim();return m});return r};
const ownerOf=c=>ownerFor(tagOf(c,'صاحب'),c&&c.book);
const notesOf=c=>String(c&&c.notes||'').replace(TAG_RE,'').trim();
const buildNotes=(txt,t)=>(String(txt||'').trim()+(t.ow?' ⟦صاحب:'+t.ow+'⟧':'')+(t.kind==='in'?' ⟦نوع:in⟧':'')+(t.st&&t.st!=='pending'?' ⟦وضعیت:'+t.st+'⟧':'')+(t.del?' ⟦حذف:1⟧':'')).trim()||null;
let BANKS=['بانک ملی','بانک ملت','بانک صادرات','بانک سپه','بانک تجارت','بانک کشاورزی','بانک مسکن','بانک رفاه کارگران','بانک پاسارگاد','بانک پارسیان','بانک اقتصاد نوین','بانک سامان','بانک سینا','بانک شهر','بانک آینده','بانک دی','بانک کارآفرین','بانک سرمایه','بانک گردشگری','بانک صنعت و معدن','بانک توسعه صادرات','بانک توسعه تعاون','پست بانک','بانک قوامین','بانک ایران زمین','بانک انصار','بانک مهر ایران','بانک خاورمیانه','بانک تات','بانک ملل'];
let OWNERS=['محمد ابراهیمی','مجید ابراهیمی','فاطمه عسگری'];
let CHQ_TOOLS=(()=>{try{return JSON.parse(lsGet('ord_chq_tools')||'{}')||{}}catch(e){return {}}})();
async function toolsDone(k){CHQ_TOOLS[k]=true;lsSet('ord_chq_tools',JSON.stringify(CHQ_TOOLS));try{await metaSave('chq_tools',CHQ_TOOLS)}catch(e){}}
async function bankLoad(){try{const r=await sb('/rest/v1/ord_meta?key=in.(banks,chq_owners,chq_tools)&select=*',{auth:true})||[];r.forEach(x=>{if(x.key==='chq_tools'&&x.value&&typeof x.value==='object'&&!Array.isArray(x.value)){Object.assign(CHQ_TOOLS,x.value);lsSet('ord_chq_tools',JSON.stringify(CHQ_TOOLS))}else if(Array.isArray(x.value)&&x.value.length){if(x.key==='banks')BANKS=x.value.map(String);else if(x.key==='chq_owners')OWNERS=x.value.map(String)}})}catch(e){}}
const metaSave=async(key,L)=>{await sb('/rest/v1/ord_meta?on_conflict=key',{method:'POST',auth:true,body:{key,value:L},prefer:'resolution=merge-duplicates,return=minimal'})};
const bankSave=async L=>{await metaSave('banks',L);BANKS=L.slice()};
const ownerSave=async L=>{await metaSave('chq_owners',L);OWNERS=L.slice()};
const CF_ST={pending:'در انتظار',cleared:'وصول/پاس شد',bounced:'برگشتی'};
const chqPlain=c=>({main:1,id:c.id,kind:c._kind||'out',from:c.from_date||'',days:c.days,d:c.cheque_date||'',pe:c.payee||'',n:c.company||'',nid:c.national_id||'',a:c.amount,sr:c.code1||'',no:c.code2||'',sy:c.serial||'',bank:c.book||'',ow:ownerOf(c),st:c._st||'pending',note:notesOf(c),del:!!c._del});
const chqAllP=()=>(S.chqAll||S.cheques||[]).filter(c=>!c._del).map(chqPlain).concat(MF.d.chq.filter(x=>!x.del).map(x=>Object.assign({},x,{ow:ownerFor(x.ow,x.bank)})));
const optsOf=a=>[...new Set(a.filter(Boolean))].map(n=>`<option value="${esc(n)}">`).join('');
const bankOpts=()=>optsOf(BANKS.concat(chqAllP().map(x=>x.bank)));
const ownerOpts=()=>optsOf(OWNERS);
const ownerFOpts=()=>optsOf(OWNERS.concat(chqAllP().map(x=>x.ow)));
const compOpts=()=>optsOf(chqAllP().map(x=>x.n).concat(S.companies.map(c=>c.name)));
const peOpts=()=>optsOf(chqAllP().map(x=>x.pe).concat(chqAllP().map(x=>x.n),S.companies.map(c=>c.name),OWNERS));
const cfLists=()=>`<datalist id="dl_cf_b">${bankOpts()}</datalist><datalist id="dl_cf_o">${ownerOpts()}</datalist><datalist id="dl_cf_pe">${peOpts()}</datalist><datalist id="dl_cf_n">${compOpts()}</datalist>`;
const fLists=()=>`<datalist id="dl_f_b">${bankOpts()}</datalist><datalist id="dl_f_o">${ownerFOpts()}</datalist><datalist id="dl_f_c">${compOpts()}</datalist>`;
const refreshLists=()=>{[['dl_f_b',bankOpts],['dl_f_o',ownerFOpts],['dl_f_c',compOpts]].forEach(([i,f])=>{const e=document.getElementById(i);if(e)e.innerHTML=f()})};
function listManage(title,hint,get,save,after){const m=modal(`<h2>${title}</h2><p class="muted">${hint}</p><textarea id="lm_t" rows="12" style="width:100%">${esc(get().join('\n'))}</textarea><div class="row" style="margin-top:10px"><button class="btn" id="lm_s">ذخیره</button><button type="button" class="btn sec" id="lm_c">انصراف</button></div>`);
 $('#lm_c',m).onclick=()=>m.close();$('#lm_s',m).onclick=async()=>{const L=[...new Set($('#lm_t',m).value.split('\n').map(x=>x.trim()).filter(Boolean))];if(!L.length)return note('حداقل یک مورد لازم است');try{await save(L);m.close();note('ذخیره شد ✓');refreshLists();if(after)after()}catch(e){note('خطا: '+err(e),5000)}}}
const bankEdit=after=>listManage('🏦 فهرست بانک‌ها','هر بانک در یک خط. در ثبت و فیلتر چک پیشنهاد می‌شود.',()=>BANKS,bankSave,after);
const ownerEdit=after=>listManage('👤 فهرست صاحبان چک','هر نام در یک خط. در ثبت و فیلتر چک پیشنهاد می‌شود.',()=>OWNERS,ownerSave,after);
/* ---- فرم مشترک چک (مالی اصلی و مالی محمد کاملاً یکسان) ---- */
function cfHtml(v){const nv=k=>v[k]!=null&&v[k]!==''?v[k]:'';
 return `<div class="row"><div class="fld"><label>نوع</label><select id="cf_kind"><option value="out" ${v.kind==='out'?'selected':''}>پرداختی (صادره)</option><option value="in" ${v.kind!=='out'?'selected':''}>دریافتی</option></select></div>${moneyIn('cf_a','مبلغ (ریال)',v.a||'')}</div>
 <div class="row">${input('cf_from','تاریخ ثبت چک',nv('from'),'inputmode="numeric"')}${input('cf_days','مدت چک (روز)',nv('days'),'inputmode="numeric"')}${input('cf_d','تاریخ تسویه چک',nv('d'),'inputmode="numeric"')}</div><div class="hint" id="cf_h"></div>
 <div class="row">${input('cf_pe','چک به نام',nv('pe'),'list="dl_cf_pe" autocomplete="off" placeholder="شخص یا شرکتی که چک به اسمش ثبت شده"')}${input('cf_n','شرکت / طرف حساب',nv('n'),'list="dl_cf_n" autocomplete="off"')}</div>
 <div class="row">${input('cf_nid','کد ملی',nv('nid'),'inputmode="numeric"')}${input('cf_sr','شماره سری چک',nv('sr'))}</div>
 <div class="row">${input('cf_no','شماره سریال چک',nv('no'))}${input('cf_sy','شماره صیاد چک',nv('sy'),'inputmode="numeric"')}</div>
 <div class="row">${input('cf_bank','بانک',nv('bank'),'list="dl_cf_b" autocomplete="off"')}${input('cf_ow','نام صاحب چک',nv('ow'),'list="dl_cf_o" autocomplete="off"')}</div>
 <div class="row"><div class="fld"><label>وضعیت</label><select id="cf_st">${Object.entries(CF_ST).map(([k,x])=>`<option value="${k}" ${v.st===k?'selected':''}>${x}</option>`).join('')}</select></div></div>
 <div class="fld"><label>توضیحات</label><textarea id="cf_note">${esc(v.note||'')}</textarea></div>${cfLists()}`}
function cfBind(m,selfId){const gk=id=>$('#'+id,m);
 const dh=()=>{const d=parseDate(gk('cf_d').value);gk('cf_h').textContent=d?weekday(d)+' '+faTxt(fmtD(d)):(gk('cf_d').value?'⚠ تاریخ نامعتبر':'')};
 const fromDays=()=>{const a=parseDate(gk('cf_from').value),n=parseInt(toEn(gk('cf_days').value),10);if(a&&!isNaN(n))gk('cf_d').value=fmtD(d2j(j2d(a.y,a.m,a.d)+n))};
 const fromDate=()=>{const a=parseDate(gk('cf_from').value),b=parseDate(gk('cf_d').value);if(a&&b)gk('cf_days').value=j2d(b.y,b.m,b.d)-j2d(a.y,a.m,a.d)};
 const on=(id,fn)=>['input','change'].forEach(ev=>gk(id).addEventListener(ev,()=>{fn();dh()}));
 on('cf_days',fromDays);on('cf_d',fromDate);on('cf_from',()=>gk('cf_days').value.trim()?fromDays():fromDate());dh();
 bankLoad().then(()=>{[['dl_cf_b',bankOpts],['dl_cf_o',ownerOpts],['dl_cf_pe',peOpts]].forEach(([i,f])=>{const e=$('#'+i,m);if(e)e.innerHTML=f()})});
 gk('cf_n').addEventListener('change',()=>{const nm=norm(gk('cf_n').value);if(!nm)return;const L=chqAllP().filter(x=>x.id!==selfId&&norm(x.n)===nm),last=L[L.length-1];if(!last)return;[['cf_nid','nid'],['cf_ow','ow'],['cf_bank','bank'],['cf_pe','pe']].forEach(([i,k])=>{if(!gk(i).value.trim()&&last[k])gk(i).value=last[k]})})}
function cfRead(m){const gk=id=>$('#'+id,m),dd=parseDate(gk('cf_d').value),ff=parseDate(gk('cf_from').value);
 if(gk('cf_d').value.trim()&&!dd)return{err:'تاریخ تسویه نامعتبر است'};if(gk('cf_from').value.trim()&&!ff)return{err:'تاریخ ثبت نامعتبر است'};
 return{kind:gk('cf_kind').value,from:ff?fmtD(ff):'',d:dd?fmtD(dd):'',days:gk('cf_days').value.trim()?toNum(gk('cf_days').value):null,a:gk('cf_a').value.trim()?toNum(gk('cf_a').value):null,pe:gk('cf_pe').value.trim(),n:gk('cf_n').value.trim(),nid:toEn(gk('cf_nid').value).trim(),sr:gk('cf_sr').value.trim(),no:gk('cf_no').value.trim(),sy:toEn(gk('cf_sy').value).replace(/\D/g,''),bank:gk('cf_bank').value.trim(),ow:gk('cf_ow').value.trim(),st:gk('cf_st').value,note:gk('cf_note').value.trim()}}
function cfCheck(r,selfId){
 if(r.sy){if(r.sy.length!==16&&!confirm('شماره صیاد معمولاً ۱۶ رقم است ('+fa(r.sy.length)+' رقم وارد شده). با همین ذخیره شود؟'))return false;
  if(chqAllP().some(x=>x.id!==selfId&&String(x.sy||'').replace(/\D/g,'')===r.sy)&&!confirm('⚠ این شماره صیاد قبلاً برای چک دیگری ثبت شده است. باز هم ذخیره شود؟'))return false}
 if(r.ow&&!OWNERS.includes(r.ow))ownerSave(OWNERS.concat([r.ow])).catch(()=>{});if(r.bank&&!BANKS.includes(r.bank))bankSave(BANKS.concat([r.bank])).catch(()=>{});return true}
function cfOwnerSum(L){const m=new Map();L.forEach(x=>{const k=x.ow||'— بدون صاحب —';const r=m.get(k)||{n:0,sum:0,pend:0};r.n++;r.sum+=x.a||0;if(x.st==='pending')r.pend+=x.a||0;m.set(k,r)});
 const rows=[...m.entries()].sort((a,b)=>b[1].sum-a[1].sum);
 const md=modal(`<h2>📊 به تفکیک صاحب چک</h2><p class="muted">بر اساس چک‌هایی که الان در فهرست (با فیلترها) هستند.</p><div class="scroll"><table style="min-width:0"><tr><th>صاحب چک</th><th>تعداد</th><th>جمع مبلغ</th><th>در انتظار وصول</th></tr>${rows.map(([k,r])=>`<tr><td style="text-align:right">${esc(k)}</td><td>${fa(r.n)}</td><td>${fa(r.sum)}</td><td>${fa(r.pend)}</td></tr>`).join('')||'<tr><td colspan="4" class="muted">موردی نیست</td></tr>'}</table></div><div class="row" style="margin-top:10px"><button class="btn sec" id="os_c">بستن</button></div>`);
 $('#os_c',md).onclick=()=>md.close()}
function cfDueBanner(L){const t=todayJ(),tk=j2d(t.y,t.m,t.d);const due=L.filter(x=>{if(x.st!=='pending'||x.del)return false;const p=parseDate(x.d);return p&&j2d(p.y,p.m,p.d)-tk<=3});if(!due.length)return '';
 const s=k=>due.filter(x=>(x.kind==='out')===(k==='out')).reduce((a,x)=>a+(x.a||0),0);
 return `<div class="card" style="border-color:var(--bad)"><b style="color:var(--bad)">⚠ ${fa(due.length)} چک در انتظار تا ۳ روز آینده سررسید دارد یا گذشته است</b><div class="hint">پرداختی: ${fa(s('out'))} · دریافتی: ${fa(s('in'))} ریال</div></div>`}
const DEFAULT_OWNER='محمد ابراهیمی';
const ownerFor=ow=>ow||'';
const legacyOwner=bank=>/اقتصاد\s*نوین/.test(String(bank||''))?'فاطمه عسگری':DEFAULT_OWNER;
const cfDiff=d=>{const p=parseDate(d);if(!p)return null;const t=todayJ();return j2d(p.y,p.m,p.d)-j2d(t.y,t.m,t.d)};
const cfDueTxt=p=>{if(p.st==='cleared')return 'وصول شده';if(p.st==='bounced')return 'برگشتی';const n=cfDiff(p.d);if(n==null)return '';return n>1?fa(n)+' روز تا سررسید':n===1?'فردا سررسید':n===0?'امروز سررسید':fa(-n)+' روز از سررسید گذشته'};
const cfLen=p=>{if(p.days!=null&&p.days!=='')return +p.days;const a=parseDate(p.from),b=parseDate(p.d);return a&&b?j2d(b.y,b.m,b.d)-j2d(a.y,a.m,a.d):null};
const cfTone=p=>{if(p.st!=='pending')return '';const n=cfDiff(p.d);if(n==null)return '';return n<0?'bad':n<=10?'orange':n<=20?'unk':''};
const cfDay=s=>{const d=parseDate(s);return d?weekday(d)+' '+faTxt(fmtD(d)):'—'};
function cfCard(p,btns,attr){const len=cfLen(p);
 return `<div class="ord ${cfTone(p)}" ${attr}><h3>${(p.main?p.kind==='in':p.kind==='out')?'<span class="tag">'+(p.kind==='in'?'دریافتی':'پرداختی')+'</span> ':''}چک به نام: ${esc(p.pe||'—')}${p.st!=='pending'?' <span class="tag">'+esc(CF_ST[p.st]||'')+'</span>':''}</h3>
 <div class="meta"><b>تسویه:</b> ${cfDay(p.d)}${len!=null?' · مدت '+fa(len)+' روز':''} · <b>${cfDueTxt(p)}</b><br><b>شرکت:</b> ${esc(p.n||'—')}<br><b>ثبت:</b> ${cfDay(p.from)}<br>
 <span class="amt">${fa(p.a)}</span> ریال · ${esc(p.bank||'—')} · صاحب: ${esc(p.ow||'—')}<br><b>صیاد:</b> ${esc(faTxt(p.sy||'—'))}<br><b>سری:</b> ${esc(faTxt(p.sr||'—'))} · <b>سریال:</b> ${esc(faTxt(p.no||'—'))}${p.note?'<br>📝 '+esc(p.note):''}</div>
 <div class="row" style="margin-top:7px">${btns}</div></div>`}
function cfGroups(P){const m=new Map();P.forEach(p=>{const k=p.ow||'بدون صاحب';if(!m.has(k))m.set(k,[]);m.get(k).push(p)});
 const ix=k=>{const i=OWNERS.indexOf(k);return i<0?99:i};
 return [...m.keys()].sort((a,b)=>ix(a)-ix(b)||a.localeCompare(b,'fa')).map(k=>({k,L:m.get(k).sort((x,y)=>{const a=x.st==='pending'?0:1,b=y.st==='pending'?0:1;if(a!==b)return a-b;const dx=cfDiff(x.d),dy=cfDiff(y.d);return (dx==null?9e9:dx)-(dy==null?9e9:dy)})}))}
function cfGroupsHtml(P,btnsOf,attrOf){if(!P.length)return '<div class="muted">چکی پیدا نشد</div>';S.cgo=S.cgo||{};S.cgl=S.cgl||{};
 return cfGroups(P).map(g=>{const sum=g.L.reduce((s,p)=>s+(p.a||0),0),pend=g.L.filter(p=>p.st==='pending').reduce((s,p)=>s+(p.a||0),0),lim=S.cgl[g.k]||30;
  return `<details class="cfg card" data-g="${esc(g.k)}" ${S.cgo[g.k]===false?'':'open'}><summary><b>${esc(g.k)}</b> — ${fa(g.L.length)} چک · در انتظار: ${fa(pend)} · جمع: ${fa(sum)} ریال</summary><div class="grid" style="margin-top:8px">${g.L.slice(0,lim).map(p=>cfCard(p,btnsOf(p),attrOf(p))).join('')}</div>${g.L.length>lim?`<div style="text-align:center;margin-top:8px"><button class="btn sec" data-more="${esc(g.k)}">نمایش بیشتر (${fa(g.L.length-lim)})</button></div>`:''}</details>`}).join('')}
function cfGroupsBind(root,redraw){$$('details.cfg',root).forEach(d=>d.ontoggle=()=>{S.cgo[d.dataset.g]=d.open});$$('[data-more]',root).forEach(b=>b.onclick=()=>{S.cgl[b.dataset.more]=(S.cgl[b.dataset.more]||30)+30;redraw()})}
function cfFlow(P){const pend=P.filter(p=>p.st==='pending'&&!p.del);if(!pend.length)return '';
 const W=[['گذشته',n=>n<0],['تا ۷ روز',n=>n>=0&&n<=7],['۸ تا ۳۰ روز',n=>n>7&&n<=30],['۳۱ تا ۶۰ روز',n=>n>30&&n<=60],['بعد از ۶۰ روز',n=>n>60]];
 const cells=L=>W.map(([,f])=>L.filter(p=>{const n=cfDiff(p.d);return n!=null&&f(n)}).reduce((s,p)=>s+(p.a||0),0));
 const mn=pend.some(p=>p.main),pk=mn?'out':'in';const rows=cfGroups(pend.filter(p=>p.kind===pk||(!mn&&p.kind!=='out'))).map(g=>[g.k].concat(cells(g.L)));const oth=pend.filter(p=>mn?p.kind==='in':p.kind==='out');if(oth.length)rows.push([mn?'دریافتی (همه)':'پرداختی (همه)'].concat(cells(oth)));
 return `<details class="card"><summary><b>📈 جریان چک‌های در انتظار (ریال)</b></summary><div class="scroll"><table style="min-width:0"><tr><th>صاحب</th>${W.map(([t])=>'<th>'+t+'</th>').join('')}</tr>${rows.map(r=>'<tr><td style="text-align:right">'+esc(r[0])+'</td>'+r.slice(1).map(v=>'<td>'+(v?fa(v):'—')+'</td>').join('')+'</tr>').join('')}</table></div></details>`}
function cfPrint(P){const w=window.open('','_blank');if(!w)return note('پنجره چاپ مسدود شد؛ اجازه پاپ‌آپ بدهید',4000);
 const th=['تسویه','مانده','چک به نام','شرکت','ثبت','مبلغ','بانک','صیاد','سری / سریال','وضعیت'];
 w.document.write(`<!doctype html><html dir="rtl" lang="fa"><meta charset="utf-8"><title>لیست چک‌ها</title><style>body{font-family:Tahoma,sans-serif;padding:14px}table{border-collapse:collapse;width:100%;font-size:11px;margin-bottom:18px}th,td{border:1px solid #888;padding:3px 5px;text-align:center}th{background:#eee}h2{margin:14px 0 6px;font-size:15px}</style>${cfGroups(P).map(g=>`<h2>${esc(g.k)} — ${fa(g.L.length)} چک — جمع ${fa(g.L.reduce((s,p)=>s+(p.a||0),0))} ریال</h2><table><tr>${th.map(t=>'<th>'+t+'</th>').join('')}</tr>${g.L.map(p=>`<tr><td>${cfDay(p.d)}</td><td>${esc(cfDueTxt(p))}</td><td>${esc(p.pe)}</td><td>${esc(p.n)}</td><td>${cfDay(p.from)}</td><td>${fa(p.a)}</td><td>${esc(p.bank)}</td><td>${esc(faTxt(p.sy))}</td><td>${esc(faTxt(p.sr))} / ${esc(faTxt(p.no))}</td><td>${esc(CF_ST[p.st]||'')}</td></tr>`).join('')}</table>`).join('')}`);w.document.close();w.focus();setTimeout(()=>w.print(),300)}
function cfBulkOwner(P,apply){const m=modal(`<h2>🧩 تعیین صاحب دسته‌ای</h2><p class="muted">چک‌ها را با فیلتر بانک پیدا کنید، تیک بزنید و صاحب جدید را اعمال کنید.</p><div class="row"><div class="fld"><label>بانک</label><input id="bo_b" list="dl_f_b" autocomplete="off"></div><div class="fld"><label>صاحب فعلی</label><select id="bo_cur"><option value="">همه</option>${OWNERS.map(o=>`<option>${esc(o)}</option>`).join('')}</select></div></div><div id="bo_l" class="scroll" style="max-height:38vh"></div>
 <div class="row" style="margin-top:8px"><div class="fld"><label>صاحب جدید</label><select id="bo_o">${OWNERS.map(o=>`<option>${esc(o)}</option>`).join('')}</select></div></div><div class="row" style="margin-top:8px"><button class="btn sec sm" id="bo_all">انتخاب همه</button><button class="btn" id="bo_ok">اعمال روی انتخاب‌شده‌ها</button><button type="button" class="btn sec" id="bo_c">بستن</button></div>${fLists()}`);
 const cur=()=>P.filter(p=>(!$('#bo_b',m).value.trim()||norm(p.bank).includes(norm($('#bo_b',m).value)))&&(!$('#bo_cur',m).value||p.ow===$('#bo_cur',m).value)).slice(0,300);
 const draw=()=>{const L=cur();$('#bo_l',m).innerHTML=L.length?`<table style="min-width:0">${L.map(p=>`<tr><td><input type="checkbox" data-id="${esc(p.id)}"></td><td>${faTxt(p.d||'—')}</td><td style="text-align:right">${esc(p.pe||p.n||'')}</td><td>${fa(p.a)}</td><td>${esc(p.bank||'')}</td><td>${esc(p.ow||'')}</td></tr>`).join('')}</table>`:'<div class="muted">موردی نیست</div>'};
 $('#bo_b',m).oninput=draw;$('#bo_cur',m).onchange=draw;draw();$('#bo_c',m).onclick=()=>m.close();
 $('#bo_all',m).onclick=()=>$$('#bo_l input',m).forEach(x=>x.checked=true);
 $('#bo_ok',m).onclick=async()=>{const ids=$$('#bo_l input:checked',m).map(x=>x.dataset.id);if(!ids.length)return note('هیچ چکی انتخاب نشده');const ow=$('#bo_o',m).value;try{await apply(ids,ow);m.close();note('صاحب '+fa(ids.length)+' چک روی «'+ow+'» تنظیم شد ✓');if(confirm('اگر تعیین صاحب چک‌ها تمام شده، دکمه «صاحب دسته‌ای» برای همیشه حذف شود؟ (تغییرات انجام‌شده می‌ماند)')){await toolsDone('bulk');render()}}catch(e){note('خطا: '+err(e),5000)}}}
async function chqSaveChunks(L,mk){for(let i=0;i<L.length;i+=8)await Promise.all(L.slice(i,i+8).map(c=>DB.save('ord_cheques',mk(c))))}
async function chqClearOverdue(){const tk=keyOf(todayJ());const L=(S.chqAll||[]).filter(c=>!c._del&&c._st==='pending'&&c._key!=null&&c._key<tk);
 if(!L.length)return note('چک گذشته‌ای در انتظار نیست');if(!confirm(fa(L.length)+' چک با جمع '+fa(L.reduce((s,c)=>s+(c.amount||0),0))+' ریال که تاریخ تسویه‌شان گذشته، وصول‌شده شود؟'))return;
 try{await chqSaveChunks(L,c=>({id:c.id,notes:buildNotes(notesOf(c),{ow:ownerOf(c),kind:c._kind,st:'cleared'})}));lsSet('chq_undo',JSON.stringify(L.map(c=>String(c.id))));note(fa(L.length)+' چک وصول‌شده شد ✓',5000);await reload()}catch(e){note('خطا: '+err(e),5000)}}
async function chqLegacyOwners(){const L=(S.chqAll||[]).filter(c=>!c._del&&!tagOf(c,'صاحب'));
 if(!L.length)return note('همه چک‌ها صاحب دارند');const f=L.filter(c=>legacyOwner(c.book)==='فاطمه عسگری').length;
 if(!confirm(fa(L.length)+' چک بدون صاحب پیدا شد. یک‌بار: چک‌های اقتصاد نوین ('+fa(f)+') به نام فاطمه عسگری و بقیه ('+fa(L.length-f)+') به نام محمد ابراهیمی ثبت شود؟ (از این به بعد چک‌های جدید خودکار صاحب نمی‌گیرند.)'))return;
 try{await chqSaveChunks(L,c=>({id:c.id,notes:buildNotes(notesOf(c),{ow:legacyOwner(c.book),kind:c._kind,st:c._st})}));note('صاحب '+fa(L.length)+' چک تعیین شد ✓',5000);await toolsDone('legacy');await reload()}catch(e){note('خطا: '+err(e),5000)}}
function mfLegacyOwners(){const L=MF.d.chq.filter(x=>!x.del&&!x.ow);if(!L.length)return note('همه چک‌ها صاحب دارند');const f=L.filter(x=>legacyOwner(x.bank)==='فاطمه عسگری').length;
 if(!confirm(fa(L.length)+' چک بدون صاحب پیدا شد. یک‌بار: اقتصاد نوین ('+fa(f)+') به نام فاطمه عسگری و بقیه ('+fa(L.length-f)+') به نام محمد ابراهیمی ثبت شود؟'))return;
 L.forEach(x=>{x.ow=legacyOwner(x.bank);x.u=Date.now()});mfSave();toolsDone('legacy');note('صاحب '+fa(L.length)+' چک تعیین شد ✓',5000);render()}
async function chqUndoClear(){let ids=[];try{ids=JSON.parse(lsGet('chq_undo')||'[]')}catch(e){}const L=(S.chqAll||[]).filter(c=>ids.includes(String(c.id))&&c._st==='cleared');
 if(!L.length)return note('چیزی برای برگرداندن نیست');if(!confirm(fa(L.length)+' چکِ آخرین عملیات به «در انتظار» برگردد؟'))return;
 try{await chqSaveChunks(L,c=>({id:c.id,notes:buildNotes(notesOf(c),{ow:ownerOf(c),kind:c._kind,st:'pending'})}));lsSet('chq_undo','[]');note('برگردانده شد ✓');await reload()}catch(e){note('خطا: '+err(e),5000)}}
function mfClearOverdue(){const tk=keyOf(todayJ());const L=MF.d.chq.filter(x=>!x.del&&x.st==='pending'&&mfJk(x.d)!=null&&mfJk(x.d)<tk);
 if(!L.length)return note('چک گذشته‌ای در انتظار نیست');if(!confirm(fa(L.length)+' چک با جمع '+fa(L.reduce((s,x)=>s+(x.a||0),0))+' ریال که تاریخ تسویه‌شان گذشته، وصول‌شده شود؟'))return;
 L.forEach(x=>{x.st='cleared';x.u=Date.now()});lsSet('mf_undo',JSON.stringify(L.map(x=>x.id)));mfSave();note(fa(L.length)+' چک وصول‌شده شد ✓',5000);render()}
function mfUndoClear(){let ids=[];try{ids=JSON.parse(lsGet('mf_undo')||'[]')}catch(e){}const L=MF.d.chq.filter(x=>ids.includes(x.id)&&x.st==='cleared');
 if(!L.length)return note('چیزی برای برگرداندن نیست');if(!confirm(fa(L.length)+' چکِ آخرین عملیات به «در انتظار» برگردد؟'))return;L.forEach(x=>{x.st='pending';x.u=Date.now()});lsSet('mf_undo','[]');mfSave();note('برگردانده شد ✓');render()}
const chqPlainRows=P=>[['تاریخ ثبت چک','مدت چک (روز)','تاریخ تسویه چک','چک به نام','شرکت / طرف حساب','کد ملی','مبلغ','شماره سری چک','شماره سریال چک','شماره صیاد چک','بانک','نام صاحب چک','نوع','وضعیت','توضیحات']].concat(P.map(x=>[x.from,x.days==null?'':x.days,x.d,x.pe,x.n,x.nid,x.a,x.sr,x.no,x.sy,x.bank,x.ow,x.kind==='out'?'پرداختی':'دریافتی',CF_ST[x.st]||'',x.note]));
const CHQ_F=[['from_date','تاریخ ثبت چک'],['days','مدت چک (روز)'],['cheque_date','تاریخ تسویه چک'],['payee','چک به نام'],['company','شرکت'],['national_id','کد ملی'],['amount','مبلغ'],['code1','شماره سری چک'],['code2','شماره سریال چک'],['serial','شماره صیاد چک'],['book','بانک'],['notes','توضیحات']];
function chqFiltered(incl){const q=norm(S.cq),f=parseDate(S.cf),t=parseDate(S.ct);
 return (S.chqAll||S.cheques).filter(c=>{if(c._del)return false;if(S.ck&&c._kind!==S.ck)return false;if(S.cst&&c._st!==S.cst)return false;if(!incl&&!S.cst&&!S.showCl&&c._st==='cleared')return false;
  if(q&&!norm([c.payee,ownerOf(c),c.company,c.national_id,c.serial,c.book,notesOf(c),c.code1,c.code2,c.cheque_date,c.from_date].join(' ')).includes(q))return false;
  if(S.cb&&!norm(c.book).includes(norm(S.cb)))return false;if(S.co&&!norm(ownerOf(c)).includes(norm(S.co)))return false;if(S.cc&&!norm((c.company||'')+' '+(c.payee||'')).includes(norm(S.cc)))return false;if(S.cs&&!norm([c.serial,c.code1,c.code2].join(' ')).includes(norm(S.cs)))return false;
  if(f&&(c._key==null||c._key<keyOf(f)))return false;if(t&&(c._key==null||c._key>keyOf(t)))return false;return true}).sort((x,y)=>(y.row_no||0)-(x.row_no||0))}
function openCheque(c){const isNew=!c;const v=isNew?{kind:'out',from:fmtD(todayJ()),days:'',d:'',pe:'',n:'',nid:'',a:'',sr:'',no:'',sy:'',bank:'',ow:'',st:'pending',note:''}:chqPlain(c);
 const m=modal(`<h2>${isNew?'چک جدید':'ویرایش چک'}</h2><form id="kf2" autocomplete="off">${cfHtml(v)}<div class="row" style="margin-top:12px"><button class="btn" id="k_save">ذخیره</button><button type="button" class="btn sec" id="k_cancel">انصراف</button></div></form>`);
 cfBind(m,v.id);$('#k_cancel',m).onclick=()=>m.close();
 m.addEventListener('keydown',e=>{if(e.key==='Escape')m.close();if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();const els=$$('input,textarea',m);const i=els.indexOf(e.target);if(i===els.length-1)$('#k_save',m).click();else els[i+1].focus()}});
 setTimeout(()=>$('#cf_from',m).focus(),50);
 $('#kf2',m).onsubmit=async e=>{e.preventDefault();const r=cfRead(m);if(r.err)return note(r.err);if(r.a==null)return note('مبلغ را وارد کنید');if(!cfCheck(r,v.id))return;
  if(r.kind==='out'&&r.a&&r.d){const pd=parseDate(r.d);const w=pd?accWarnFor(r.a,keyOf(pd),{cheque:v.id}):'';if(w&&!confirm(w+'\n\nبا این حال چک ثبت شود؟'))return}
  const rec={from_date:r.from||null,cheque_date:r.d||null,days:r.days,payee:r.pe||null,company:r.n||null,national_id:r.nid||null,amount:r.a,code1:r.sr||null,code2:r.no||null,serial:r.sy||null,book:r.bank||null,notes:buildNotes(r.note,{ow:r.ow,kind:r.kind,st:r.st})};
  if(!isNew)rec.id=c.id;else rec.row_no=(S.chqAll||S.cheques).reduce((mx,x)=>Math.max(mx,x.row_no||0),0)+1;
  try{await DB.save('ord_cheques',rec);m.close();note('ذخیره شد ✓');await reload()}catch(x){note('خطا: '+err(x),5000)}}}

function viewAcct(){return `<div class="card"><h2>حساب من</h2><p>${esc(me.name)} — مسئول سفارش</p>
 <form id="pf"><label>رمز عبور جدید</label><input id="a_pw" type="password" dir="ltr" autocomplete="new-password"><div class="row" style="margin-top:10px"><button class="btn" id="a_ch">تغییر رمز</button><button type="button" class="btn red" id="a_out">خروج</button></div></form></div>`}
function bindAcct(){
 $('#pf').onsubmit=async e=>{e.preventDefault();try{await changePassword($('#a_pw').value);$('#a_pw').value='';note('رمز تغییر کرد ✓')}catch(x){note(err(x),5000)}};
 $('#a_out').onclick=()=>window.logout()}

/* ---------- داشبورد: گزارش‌ها ---------- */







/* ---------- داشبورد: نقدینگی و چک ---------- */
function groupBy(items,nameOf,keyOf2,amtOf){const m=new Map();items.forEach(x=>{const n=(nameOf(x)||'نامشخص').trim()||'نامشخص';const r=m.get(n)||{name:n,n:0,sum:0,items:[]};r.n++;r.sum+=amtOf(x)||0;r.items.push({k:keyOf2(x),a:amtOf(x)||0});m.set(n,r)});
 return [...m.values()].sort((a,b)=>b.sum-a.sum)}
function liqTable(rows,title,emptyMsg){const tot=rows.reduce((s,r)=>s+r.sum,0),cnt=rows.reduce((s,r)=>s+r.n,0);
 return `<div class="card"><h2>${title}</h2><div class="hint">${fa(cnt)} مورد · جمع: <b>${fa(tot)}</b> ریال</div>${rows.length?`<div class="scroll"><table><tr><th>شرکت</th><th>تعداد</th><th>مبلغ</th><th>تاریخ‌ها</th></tr>${rows.map(r=>`<tr><td style="text-align:right">${esc(r.name)}</td><td>${fa(r.n)}</td><td><b>${fa(r.sum)}</b></td><td style="text-align:right;white-space:normal;font-size:12px">${r.items.sort((a,b)=>a.k-b.k).map(i=>faTxt(fmtD(keyToObj(i.k)).slice(5))+' ('+fa(i.a)+')').join(' · ')}</td></tr>`).join('')}<tr style="font-weight:700"><td>جمع</td><td>${fa(cnt)}</td><td>${fa(tot)}</td><td></td></tr></table></div>`:`<div class="muted">${emptyMsg}</div>`}</div>`}
/* ---------- داشبورد: جدول روز به روز ---------- */





/* ---------- سفارشات ---------- */




function ordersList(){const a=orderFilter();if(S.subs.orders==='table')return ordersTable(a);
 const sum=a.filter(o=>!o._dup).reduce((s,o)=>s+(o.amount||0),0);const lim=S.limit||60;
 return `<div class="hint" style="margin-bottom:6px">${fa(a.length)} سفارش · جمع مبلغ: <b>${fa(sum)}</b> ریال · جدیدترین تاریخ سفارش بالاتر است</div><div class="grid">${a.slice(0,lim).map(orderCard).join('')||'<div class="muted">سفارشی پیدا نشد</div>'}</div>${a.length>lim?`<div style="text-align:center;margin-top:10px"><button class="btn sec" id="more">نمایش بیشتر (${fa(a.length-lim)})</button></div>`:''}`}







/* ---------- مالی: نمودار رشد ---------- */
const abbr=n=>abbrR(n);
function monthRows(y){return MONTHS.map((nm,i)=>{const m=i+1,a=y*10000+m*100+1,b=y*10000+m*100+31;
 const os=S.orders.filter(o=>!o._dup&&o._buy!=null&&o._buy>=a&&o._buy<=b),cs=S.cheques.filter(c=>c._key!=null&&c._key>=a&&c._key<=b);
 return{nm,m,n:os.length,orders:os.reduce((s,o)=>s+(o.amount||0),0),cash:os.filter(o=>o.settle_type==='نقد').reduce((s,o)=>s+(o.amount||0),0),chq:cs.reduce((s,c)=>s+(c.amount||0),0),mix:os.filter(isMix).reduce((s,o)=>s+(o.amount||0),0)}})}




function bindGrowth(){$$('[data-gy]').forEach(b=>b.onclick=()=>{S.gy=+b.dataset.gy;render()})}

/* ---------- مالی: جدول نقد و چک روزانه ---------- */
function cashRows(from,to){const a=j2d(...Object.values(keyToObj(from))),b=j2d(...Object.values(keyToObj(to)));const m=new Map();
 const g=k=>{let r=m.get(k);if(!r){r={cash:0,chq:0,n:0,cn:0,mix:0,mn:0};m.set(k,r)}return r};
 S.orders.filter(o=>!o._dup&&o.settle_type==='نقد'&&o._buy!=null&&o._buy>=from&&o._buy<=to).forEach(o=>{const r=g(o._buy);r.cash+=o.amount||0;r.n++});
 S.cheques.filter(c=>c._key!=null&&c._key>=from&&c._key<=to).forEach(c=>{const r=g(c._key);r.chq+=c.amount||0;r.cn++});
 S.orders.filter(o=>!o._dup&&isMix(o)&&o._buy!=null&&o._buy>=from&&o._buy<=to).forEach(o=>{const r=g(o._buy);r.mix+=o.amount||0;r.mn++});
 const rows=[];let cum=0;for(let j=a;j<=b;j++){const d=d2j(j),k=keyOf(d),r=m.get(k)||{cash:0,chq:0,n:0,cn:0,mix:0,mn:0};cum+=r.cash+r.chq;rows.push({k,d,wd:weekday(d),cash:r.cash,chq:r.chq,mix:r.mix,mn:r.mn,n:r.n,cn:r.cn,tot:r.cash+r.chq,cum})}return rows}
function viewCash(){const t=todayJ();if(!S.cashf){S.cashf=fmtD({y:t.y,m:t.m,d:1});S.casht=fmtD({y:t.y,m:t.m,d:dim(t.y,t.m)})}
 const a=parseDate(S.cashf),b=parseDate(S.casht);let rows=[];if(a&&b&&keyOf(b)>=keyOf(a)&&j2d(b.y,b.m,b.d)-j2d(a.y,a.m,a.d)<=20000)rows=cashRows(keyOf(a),keyOf(b));
 const sm=k=>rows.reduce((s,r)=>s+r[k],0);
 return `<div class="card"><h2>جدول نقد و چک روزانه</h2>${presetBar('c')}<div class="row"><div class="fld"><label>از تاریخ</label><input id="kcF" value="${esc(S.cashf)}" inputmode="numeric"></div><div class="fld"><label>تا تاریخ</label><input id="kcT" value="${esc(S.casht)}" inputmode="numeric"></div><button class="chip" id="kcM">این ماه</button><button class="chip" id="kcX">خروجی CSV</button></div>
  <div class="hint">نقدی: سفارش‌های «نقد» بر اساس تاریخ خرید · چک: بر اساس تاریخ تسویه چک · ${rows.length?fa(rows.length)+' روز':'⚠ بازه نامعتبر'}</div>
  <div class="scroll"><table><tr><th>تاریخ</th><th>روز</th><th>نقدی</th><th>تعداد نقدی</th><th>چک</th><th>تعداد چک</th><th>تسویه متنوع</th><th>تعداد متنوع</th><th>جمع نقد و چک</th><th>جمع تجمعی</th></tr>
  <tr style="font-weight:700;background:var(--bg)"><td colspan="2">جمع بازه</td><td>${fa(sm('cash'))}</td><td>${fa(sm('n'))}</td><td>${fa(sm('chq'))}</td><td>${fa(sm('cn'))}</td><td>${fa(sm('mix'))}</td><td>${fa(sm('mn'))}</td><td>${fa(sm('tot'))}</td><td></td></tr>
  ${rows.map(r=>`<tr class="${r.wd==='جمعه'?'fri':''}"><td>${faTxt(fmtD(r.d))}</td><td>${r.wd}</td><td>${fa(r.cash)}</td><td>${r.n?fa(r.n):''}</td><td>${fa(r.chq)}</td><td>${r.cn?fa(r.cn):''}</td><td>${r.mix?fa(r.mix):''}</td><td>${r.mn?fa(r.mn):''}</td><td class="${sumTone(r.tot)}"><b>${fa(r.tot)}</b></td><td>${fa(r.cum)}</td></tr>`).join('')}</table></div></div>`}
function bindCash(){
 const upd=()=>{S.cashf=$('#kcF').value;S.casht=$('#kcT').value;render()};
 ['kcF','kcT'].forEach(id=>{const e=$('#'+id);e.onchange=upd;e.onkeydown=ev=>{if(ev.key==='Enter')upd()}});
 bindPresets((id,a,z)=>{S.cashf=a;S.casht=z});
 $('#kcM').onclick=()=>{S.cashf='';render()};
 $('#kcX').onclick=()=>{const a=parseDate(S.cashf),b=parseDate(S.casht);if(!a||!b)return;download('cash-cheque-daily.csv',csv(cashRows(keyOf(a),keyOf(b)).map(r=>({d:fmtD(r.d),wd:r.wd,cash:r.cash,chq:r.chq,mix:r.mix,tot:r.tot,cum:r.cum})),[['d','تاریخ'],['wd','روز'],['cash','نقدی'],['chq','چک'],['mix','تسویه متنوع'],['tot','جمع روز'],['cum','جمع تجمعی']]))}}

/* ---------- اطلاعات: شرکت‌ها (۱۵ فیلد) ---------- */
const COMP_F=[['name','نام شرکت'],['product_group','گروه کالا'],['brand','لیست برندها یا کالا (با جزئیات)'],['title','عنوان ویزیتور (آقا/خانم)'],['visitor','ویزیتور'],['phone','شماره تماس ویزیتور'],['supervisor','سرپرست'],['supervisor_phone','شماره تماس سرپرست'],['sales_manager','مدیر فروش'],['sales_manager_phone','شماره تماس مدیر فروش'],['cash_terms','شرایط تسویه نقد (درصد تخفیف خرید نقدی)'],['cheque_terms','شرایط تسویه چک (نوع و مدت زمان)'],['margin','مارژین پایه'],['extra_discounts','مارژین مازاد یا طرح فروش'],['tier_discounts','تخفیفات پلکانی'],['volume_discounts','تخفیفات حجمی'],['vip_gifts','طرح VIP یا هدایا'],['returns_terms','شرایط مرجوعی (درصد مرجوع، قیمت خرید قدیم/جدید، کسر درصد از مصرف یا پایه)'],['notes','توضیحات']];
const LONG_F=['brand','cash_terms','cheque_terms','margin','extra_discounts','tier_discounts','volume_discounts','vip_gifts','returns_terms','notes'];
const SUBM_F=COMP_F.map(f=>f[0]).filter(k=>k!=='name'&&k!=='title');
const LAB=Object.fromEntries(COMP_F);
function viewCompanies(){const q=norm(S.coq);const gs=[...new Set(S.companies.map(c=>c.product_group).filter(Boolean))].sort();
 const a=S.companies.filter(c=>(!S.cg||c.product_group===S.cg)&&(!q||norm(COMP_F.map(f=>c[f[0]]).join(' ')).includes(q)));
 const stat=new Map();S.orders.filter(o=>!o._dup).forEach(o=>{const k=norm(o.company);const r=stat.get(k)||{n:0,s:0};r.n++;r.s+=o.amount||0;stat.set(k,r)});
 return `<div class="card"><div class="row"><div class="fld" style="flex:2"><input id="cq" placeholder="جستجو در شرکت‌ها، ویزیتور، برند…" value="${esc(S.coq)}"></div><button class="btn" id="cadd">＋ شرکت جدید</button><button class="btn sec" id="cx">خروجی CSV</button></div>
 ${gs.length?`<div class="chips" style="margin-top:8px"><button class="chip ${S.cg===''?'on':''}" data-cg="">همه گروه‌ها</button>${gs.map(g=>`<button class="chip ${S.cg===g?'on':''}" data-cg="${esc(g)}">${esc(g)}</button>`).join('')}</div>`:''}
 <div class="hint">${fa(a.length)} مورد از ${fa(S.companies.length)}</div></div>
 <div class="grid">${a.slice(0,150).map(c=>{const st=stat.get(norm(c.name));return `<div class="ord" data-id="${esc(c.id)}"><h3>${esc(c.name)} ${c.product_group?`<span class="tag">${esc(c.product_group)}</span>`:''}</h3><div class="meta">${c.brand?'🏷 '+esc(c.brand)+'<br>':''}${c.visitor?`👤 ${esc((c.title||'')+' '+c.visitor)} ${c.phone?`<a href="tel:${esc(c.phone)}">📞 ${faTxt(c.phone)}</a>`:''}<br>`:''}${c.supervisor?`سرپرست: ${esc(c.supervisor)} ${esc(c.supervisor_phone||'')}<br>`:''}${c.sales_manager?`مدیر فروش: ${esc(c.sales_manager)} ${esc(c.sales_manager_phone||'')}<br>`:''}${c.margin?'مارژین: '+esc(c.margin)+' ':''}${c.cash_terms?'· نقد: '+esc(c.cash_terms)+' ':''}${c.cheque_terms?'· چک: '+esc(c.cheque_terms):''}${c.returns_terms?'<br>↩ '+esc(c.returns_terms):''}${st?`<br><span class="tag">${fa(st.n)} سفارش · ${fa(st.s)} ریال</span>`:''}</div>
 <div class="row" style="margin-top:7px"><button class="btn sm" data-a="edit">ویرایش</button><button class="btn red sm" data-a="del">حذف</button></div></div>`}).join('')}</div>`}
function bindComp(){
 $('#cq').oninput=e=>{S.coq=e.target.value;clearTimeout(bindComp.t);bindComp.t=setTimeout(()=>{const p=e.target.selectionStart;render();const i=$('#cq');i.focus();i.setSelectionRange(p,p)},250)};
 $$('[data-cg]').forEach(b=>b.onclick=()=>{S.cg=b.dataset.cg;render()});
 $('#cadd').onclick=()=>openCompany();$('#cx').onclick=()=>download('companies.csv',csv(S.companies,COMP_F));
 $$('.ord').forEach(el=>{const c=S.companies.find(x=>String(x.id)===el.dataset.id);$$('button',el).forEach(b=>b.onclick=()=>{
  if(b.dataset.a==='edit')openCompany(c);else if(confirm('این شرکت حذف شود؟'))DB.del('ord_companies',c.id).then(()=>{note('حذف شد');reload()}).catch(e=>note(err(e)))})})}
function openCompany(c,prefill,after){const isNew=!c;const v=Object.assign({},c||{},prefill||{});
 const head={name:'۱. مشخصات شرکت',visitor:'۲. ویزیتور، سرپرست و مدیر فروش',cash_terms:'۳. شرایط تسویه',margin:'۴. مارژین و تخفیفات',returns_terms:'۵. شرایط مرجوعی'};
 const m=modal(`<h2>${isNew?'شرکت جدید':'ویرایش شرکت'}</h2><datalist id="dl_grp">${(window.GROUPS||[]).map(g=>`<option value="${esc(g)}">`).join('')}</datalist><form id="cf" autocomplete="off"><div class="row">${COMP_F.map(f=>(head[f[0]]?`<h3 style="flex-basis:100%;margin:12px 0 0;color:var(--primary)">${head[f[0]]}</h3>`:'')+(f[0]==='product_group'?groupSelect('c_product_group',f[1],v[f[0]]||''):LONG_F.includes(f[0])?area('c_'+f[0],f[1],v[f[0]]||''):input('c_'+f[0],f[1],v[f[0]]||'',f[0]==='product_group'?'list="dl_grp"':(f[0].endsWith('phone')?'inputmode="tel" dir="ltr"':'')))).join('')}</div>
 <div class="row" style="margin-top:12px"><button class="btn" id="c_save">ذخیره</button><button type="button" class="btn sec" id="c_cancel">انصراف</button></div></form>`);
 $('#c_cancel',m).onclick=()=>m.close();
 m.addEventListener('keydown',e=>{if(e.key==='Escape')m.close();if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();const els=$$('input,textarea',m);const i=els.indexOf(e.target);if(i===els.length-1)$('#c_save',m).click();else els[i+1].focus()}});
 $('#cf',m).onsubmit=async e=>{e.preventDefault();const rec={};COMP_F.forEach(f=>{rec[f[0]]=$('#c_'+f[0],m).value.trim()||null});if(!rec.name)return note('نام شرکت لازم است');if(!isNew)rec.id=c.id;
  try{await DB.save('ord_companies',rec);if(after)await after();m.close();note('ذخیره شد ✓');await reload()}catch(x){note('خطا: '+err(x))}}}

/* ---------- اطلاعات: درخواست‌های ثبت/اصلاح از ویزیتورها ---------- */
function fmtTs(s){try{const d=new Date(s);const j=d2j(g2d(d.getFullYear(),d.getMonth()+1,d.getDate()));return faTxt(fmtD(j)+' '+pad(d.getHours())+':'+pad(d.getMinutes()))}catch(e){return ''}}
function viewRequests(){const f=S.reqf;const L=(S.subm||[]).filter(x=>!f||x.status===f);
 return `<div class="card"><h2>درخواست‌های ویزیتورها</h2><p class="muted">اطلاعاتی که ویزیتورها هنگام ثبت نوبت وارد کرده‌اند؛ ویزیتور اطلاعات فعلی شرکت را نمی‌بیند. هر مورد را می‌توانید روی شرکت اعمال (جایگزین)، قبل از اعمال ویرایش، یا رد کنید.</p>
 <div class="chips">${[['pending','در انتظار'],['applied','اعمال‌شده'],['rejected','ردشده'],['','همه']].map(x=>`<button class="chip ${f===x[0]?'on':''}" data-rf="${x[0]}">${x[1]}${x[0]==='pending'&&pendingN()?' ('+fa(pendingN())+')':''}</button>`).join('')}</div></div>
 <div class="grid">${L.map(x=>{const d=x.data||{};const ex=S.companies.find(c=>norm(c.name)===norm(x.company_name));
  return `<div class="ord ${x.status==='applied'?'ok':x.status==='rejected'?'bad':''}" data-id="${esc(x.id)}"><h3>${esc(x.company_name)} <span class="tag ${ex?'':'warn'}">${ex?'شرکت موجود':'شرکت جدید'}</span> <span class="st wait">${x.status==='pending'?'در انتظار':x.status==='applied'?'اعمال شد':'رد شد'}</span></h3>
  <div class="meta">ثبت‌کننده: ${esc(x.submitter_name||'')} ${x.submitter_phone?`<a href="tel:${esc(x.submitter_phone)}">📞 ${faTxt(x.submitter_phone)}</a>`:''} · ${fmtTs(x.created_at)}<br>${SUBM_F.filter(k=>d[k]!=null&&String(d[k]).trim()!=='').map(k=>`<b>${esc(LAB[k]||k)}:</b> ${esc(d[k])}`).join('<br>')||'<span class="muted">فقط نام شرکت</span>'}</div>
  <div class="row" style="margin-top:7px">${x.status==='pending'?`<button class="btn sm" data-a="apply">اعمال (جایگزینی)</button><button class="btn sec sm" data-a="edit">ویرایش و اعمال</button><button class="btn sec sm" data-a="rej">رد</button>`:''}<button class="btn red sm" data-a="del">حذف</button></div></div>`}).join('')||'<div class="muted">موردی نیست</div>'}</div>`}


async function markSubm(x,st){await DB.save('ord_company_submissions',{id:x.id,status:st})}
function bindReq(){
 $$('[data-rf]').forEach(b=>b.onclick=()=>{S.reqf=b.dataset.rf;render()});
 $$('.ord').forEach(el=>{const x=S.subm.find(s=>String(s.id)===el.dataset.id);$$('button',el).forEach(b=>b.onclick=async()=>{try{
  const a=b.dataset.a,{ex,mg}=mergedFor(x);
  if(a==='apply'){if(!confirm(ex?'اطلاعات این شرکت با موارد ثبت‌شده توسط ویزیتور جایگزین شود؟':'این شرکت جدید به دیتابیس اضافه شود؟'))return;
   const rec=ex?{id:ex.id}:{};COMP_F.forEach(f=>{if(ex){if(mg[f[0]]!==ex[f[0]])rec[f[0]]=mg[f[0]]}else rec[f[0]]=mg[f[0]]||null});rec.name=mg.name;
   await DB.save('ord_companies',rec);await markSubm(x,'applied');note('اعمال شد ✓');await reload()}
  else if(a==='edit')openCompany(ex||null,ex?mg:Object.assign({},mg),()=>markSubm(x,'applied'));
  else if(a==='rej'){await markSubm(x,'rejected');note('رد شد');await reload()}
  else if(a==='del'){if(confirm('این درخواست حذف شود؟')){await DB.del('ord_company_submissions',x.id);await reload()}}
 }catch(e){note('خطا: '+err(e))}})})}

/* ---------- تنظیمات: کاربران و دسترسی‌ها ---------- */
const permBoxes=(sel,attr)=>permTree(sel,attr);const permBoxesOld=(sel,attr)=>PERMS.map(p=>`<label class="chk"><input type="checkbox" ${attr} data-p="${p[0]}" ${sel.includes(p[0])?'checked':''}> ${p[1]}</label>`).join('');





/* ---------- تنظیمات: ابزار ---------- */
const IMPORT_FIELDS={
 ord_companies:COMP_F,
 ord_orders:ORDER_COLS,
 ord_cheques:[['row_no','ردیف']].concat(CHQ_F)
};
const importTableNames={ord_companies:'شرکت‌ها و لاین‌های فروش',ord_orders:'سفارش‌ها',ord_cheques:'چک‌ها'};
function importMapHtml(){
 const z=S.imp||{table:'ord_companies',tbl:null};const t=z.tbl;if(!t)return '';
 const fields=IMPORT_FIELDS[z.table]||[];
 const auto=(key,label)=>{let i=t.headers.findIndex(h=>norm(h)===norm(key));if(i<0)i=t.headers.findIndex(h=>norm(h)===norm(label));return i};
 return `<div class="hint">${esc(t.name)} · ${fa(t.rows.length)} ردیف و ${fa(t.headers.length)} ستون. ستون‌های فایل را به فیلدهای دیتابیس وصل کنید.</div>
 <div class="scroll" style="max-height:220px"><table><tr>${t.headers.map(h=>`<th>${esc(h)}</th>`).join('')}</tr>${t.rows.slice(0,4).map(r=>`<tr>${t.headers.map((h,i)=>`<td>${esc(r[i]==null?'':r[i])}</td>`).join('')}</tr>`).join('')}</table></div>
 <div class="grid2" style="margin-top:10px">${fields.map(([key,label])=>{const ix=auto(key,label);return `<div class="fld"><label>${esc(label)}</label><select data-imf="${key}"><option value="-1">— وارد نشود —</option>${t.headers.map((h,i)=>`<option value="${i}" ${ix===i?'selected':''}>${esc(h)}</option>`).join('')}</select></div>`}).join('')}</div>
 ${z.table!=='ord_companies'?`<div class="row"><div class="fld"><label>واحد مبلغ فایل</label><select id="impUnit"><option value="rial" ${z.unit==='rial'?'selected':''}>ریال</option><option value="toman" ${z.unit==='toman'?'selected':''}>تومان (تبدیل به ریال)</option></select></div></div>`:''}
 <div class="row"><div class="fld"><label>روش ورود</label><select id="impMode"><option value="append" ${z.mode==='append'?'selected':''}>افزودن به اطلاعات فعلی</option><option value="replace" ${z.mode==='replace'?'selected':''}>جایگزینی کامل این جدول</option></select></div>
 <button class="btn" id="impGo">ورود به دیتابیس</button></div>
 <div id="impErr" class="hint" style="color:var(--bad)"></div>`;
}
function viewTools(){return `<div class="card"><h2>🧹 پاک‌سازی تصاویر پیوست سفارش</h2><p class="muted">عکس لیست‌های سفارش حجم دیتابیس را بالا می‌برد. تصاویر سفارش‌های قدیمی‌تر از تعداد روز زیر حذف می‌شوند (خود سفارش می‌ماند).</p><div class="row"><div class="fld" style="max-width:160px"><label>قدیمی‌تر از (روز)</label><input id="pg_d" value="30" inputmode="numeric" data-nodate="1"></div><button class="btn small" id="pg_go">بررسی و حذف</button></div><div class="hint" id="pg_r">${fa(S.orders.filter(o=>ordImg(o)).length)} سفارش دارای تصویر پیوست است.</div></div>
 <div class="card"><h2>خروجی و پشتیبان سفارش‌ها</h2><div class="row"><button class="btn ghost small" id="m_xo">سفارش‌ها (CSV)</button><button class="btn ghost small" id="m_xc">شرکت‌ها (CSV)</button><button class="btn ghost small" id="m_xk">چک‌ها (CSV)</button><button class="btn small" id="m_bk">پشتیبان کامل (JSON)</button></div>
 <div class="fld" style="margin-top:10px"><label>بازیابی از فایل پشتیبان (داده‌های فعلی جایگزین می‌شود)</label><input type="file" id="m_rs" accept=".json"></div></div>
 <div class="card"><h2>ورود اطلاعات از فایل اکسل</h2><p class="muted">فایل xlsx یا CSV انتخاب کنید. ردیف اول باید عنوان ستون‌ها باشد. اطلاعات هر جدول جداگانه وارد می‌شود. نام شرکت یکسان با لاین فروش متفاوت، به‌عنوان رکورد مستقل حفظ می‌شود. مبالغ چک در دیتابیس همیشه ریال هستند.</p>
 <div class="row"><div class="fld"><label>نوع اطلاعات</label><select id="impTable">${Object.entries(importTableNames).map(([k,v])=>`<option value="${k}" ${S.imp.table===k?'selected':''}>${v}</option>`).join('')}</select></div>
 <div class="fld"><label>انتخاب فایل اکسل</label><input type="file" id="impFile" accept=".xlsx,.xlsm,.csv,.tsv,.txt"></div></div>
 <div id="impMap">${importMapHtml()}</div></div>`}
function bindTools(){
 $('#pg_go').onclick=async()=>{const d=Math.max(1,Math.round(toNum(toEn($('#pg_d').value))||30)),n=await purgeOrdImages(d,true);if(!n)return $('#pg_r').textContent='تصویری قدیمی‌تر از '+faTxt(d)+' روز پیدا نشد.';if(!confirm(fa(n)+' تصویر پیوست مربوط به سفارش‌های قدیمی‌تر از '+faTxt(d)+' روز حذف شود؟ این کار برگشت‌پذیر نیست.'))return;$('#pg_r').textContent='در حال حذف…';const r=await purgeOrdImages(d,false);$('#pg_r').textContent=fa(r.ok)+' تصویر حذف شد'+(r.fail?' ('+fa(r.fail)+' مورد ناموفق؛ اجرای pos-invoices-2.sql لازم است)':'')+'.'};
 $('#m_xo').onclick=()=>exportOrders(S.orders);$('#m_xc').onclick=()=>download('companies.csv',csv(S.companies,COMP_F));$('#m_xk').onclick=()=>download('cheques.csv',csv(S.chqAll||S.cheques,[['row_no','ردیف']].concat(CHQ_F)));
 $('#m_bk').onclick=()=>download('backup-'+fmtD(todayJ()).replace(/\//g,'-')+'.json',JSON.stringify({unit:'rial',ord_orders:S.orders,ord_companies:S.companies,ord_cheques:S.chqAll||S.cheques}),'application/json');
 $('#m_rs').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const j=JSON.parse(await f.text());if(j.unit!=='rial'&&Array.isArray(j.ord_orders))j.ord_orders.forEach(o=>{if(o.amount!=null)o.amount=o.amount*10});if(!confirm('داده‌های فعلی حذف و با فایل پشتیبان جایگزین شود؟'))return;
  for(const t of DATA_TABLES){if(!Array.isArray(j[t]))continue;await DB.clear(t);await DB.bulk(t,j[t].map(x=>{x=Object.assign({},x);delete x.id;return x}))}note('بازیابی شد ✓');reload()}catch(x){note('فایل نامعتبر: '+err(x))}};
 const it=$('#impTable'),fi=$('#impFile');
 it.onchange=()=>{S.imp.table=it.value;S.imp.tbl=null;render()};
 fi.onchange=async()=>{try{const f=fi.files[0];if(!f)return;const t=await readTable(f);t.name=f.name;S.imp.tbl=t;render()}catch(e){note('خطا در خواندن فایل: '+err(e))}};
 const go=$('#impGo');if(go)go.onclick=async()=>{
  const z=S.imp,t=z.tbl,table=z.table;if(!t)return note('ابتدا فایل را انتخاب کنید');
  const map={};$$('[data-imf]').forEach(e=>{if(+e.value>=0)map[e.dataset.imf]=+e.value});
  if(!Object.keys(map).length)return note('حداقل یک ستون را به فیلد دیتابیس وصل کنید');
  const unit=$('#impUnit')?$('#impUnit').value:'rial',mode=$('#impMode').value;
  let rows=t.rows.map(r=>{const o={};Object.entries(map).forEach(([k,i])=>{const v=r[i];if(v!==''&&v!=null)o[k]=v});
   if(table==='ord_orders'||table==='ord_cheques'){
    ['buy_date','ship_date','cheque_date','from_date'].forEach(k=>{if(o[k]){const ds=anyDateToStr(o[k]);if(ds)o[k]=ds}});
    if(o.amount!=null){const n=toNum(o.amount);o.amount=n==null?null:n*(unit==='toman'?10:1)}
   }
   return o}).filter(o=>Object.keys(o).length);
  if(!rows.length)return note('هیچ ردیف قابل ورودی پیدا نشد');
  const schemaKeys=IMPORT_FIELDS[table].map(x=>x[0]),mapped=Object.keys(map);
  const canExactDedup=schemaKeys.every(k=>mapped.includes(k))&&(table==='ord_companies'?['name','phone','brand'].every(k=>mapped.includes(k)):mapped.includes('row_no'));
  let skipped=0;
  if(canExactDedup){
   const current=table==='ord_companies'?S.companies:table==='ord_orders'?S.orders:(S.chqAll||S.cheques);
   const signature=o=>schemaKeys.map(k=>norm(o[k])).join('¦');
   const seen=new Set(current.map(signature));
   rows=rows.filter(o=>{const k=signature(o);if(seen.has(k)){skipped++;return false}seen.add(k);return true});
  }
  if(!rows.length)return note(`همه ردیف‌های فایل تکراری بودند؛ ${skipped} ردیف تکراری وارد نشد.`);
  if(mode==='replace'&&!confirm(`تمام اطلاعات فعلی جدول «${importTableNames[table]}» پاک و با ${rows.length} ردیف فایل جایگزین شود؟`))return;
  if(mode==='append'&&!confirm(`${rows.length} ردیف به جدول «${importTableNames[table]}» اضافه شود؟`))return;
  go.disabled=true;go.textContent='در حال ورود…';
  try{if(mode==='replace')await DB.clear(table);await DB.bulk(table,rows,150);S.imp.tbl=null;note(`ورود ${rows.length} ردیف انجام شد ✓${skipped?` · ${skipped} ردیف تکراری رد شد`:''}`);await reload()}
  catch(x){note('خطا: '+err(x));go.disabled=false;go.textContent='ورود به دیتابیس'}
 };
}
/* ---------- بازه‌های سریع (فردا، ۳، ۷، ۱۵، ۳۰ روز) و بازه دلخواه بدون محدودیت ---------- */
const PRESETS=[['today','امروز'],['tom','فردا'],['3','۳ روز'],['7','۷ روز'],['15','۱۵ روز'],['25','۲۵ روز'],['30','۳۰ روز'],['year','یکساله']];


const presetBar=id=>`<div class="chips" style="margin:6px 0"><span class="hint" style="margin:0">بازه سریع (از امروز):</span>${PRESETS.map(p=>`<button class="chip" data-pr="${id}:${p[0]}">${p[1]}</button>`).join('')}</div>`;
function bindPresets(set){$$('[data-pr]').forEach(b=>b.onclick=()=>{const [id,k]=b.dataset.pr.split(':');const [a,z]=presetRange(k);set(id,a,z);render()})}

function viewLiquid(){
 if(!S.lf){const r=presetRange('15');S.lf=r[0];S.lt=r[1]}
 const a=parseDate(S.lf),b=parseDate(S.lt),ok=a&&b&&keyOf(b)>=keyOf(a);
 const cd=o=>o._ship!=null?o._ship:o._buy;let chq=[],cash=[],mxL=[];
 if(ok){const ak=keyOf(a),bk=keyOf(b);chq=S.cheques.filter(c=>c._key!=null&&c._key>=ak&&c._key<=bk);
  cash=S.orders.filter(o=>!o._dup&&o.settle_type==='نقد'&&o.status!=='کنسل شده'&&(o.amount||0)>0&&cd(o)!=null&&cd(o)>=ak&&cd(o)<=bk);mxL=mixList(ak,bk)}
 const cr=groupBy(chq,c=>c.company||c.payee,c=>c._key,c=>c.amount),or=groupBy(cash,o=>o.company,cd,o=>o.amount);
 const sx=mxL.reduce((s,o)=>s+(o.amount||0),0),sc=chq.reduce((s,c)=>s+(c.amount||0),0),so=cash.reduce((s,o)=>s+(o.amount||0),0),days=ok?j2d(b.y,b.m,b.d)-j2d(a.y,a.m,a.d)+1:0;
 return `<div class="card"><h2>نقدینگی و چک</h2>${presetBar('l')}<div class="row"><div class="fld"><label>از تاریخ</label><input id="lfF" value="${esc(S.lf)}" inputmode="numeric"></div><div class="fld"><label>تا تاریخ</label><input id="lfT" value="${esc(S.lt)}" inputmode="numeric"></div></div>
  <div class="hint">${ok?`از ${weekday(a)} ${faTxt(fmtD(a))} تا ${weekday(b)} ${faTxt(fmtD(b))} — ${fa(days)} روز (بازه دلخواه بدون محدودیت؛ گذشته و آینده)`:'⚠ بازه نامعتبر'} · چک‌ها بر اساس تاریخ چک؛ نقدی بر اساس تاریخ ارسال (در نبود آن تاریخ سفارش) سفارش‌های «نقد» غیرکنسل.</div>
  <div class="mt"><div><small>جمع چک‌ها</small><b>${fa(sc)}</b></div><div><small>جمع نقدی</small><b>${fa(so)}</b></div><div><small>تسویه متنوع</small><b>${fa(sx)}</b></div><div class="okc"><small>جمع کل نقدینگی مورد نیاز</small><b>${fa(sc+so)}</b></div></div></div>
  <div class="grid2">${liqTable(cr,'چک‌ها (به تفکیک شرکت)','چکی در این بازه نیست')}${liqTable(or,'نقدی (به تفکیک شرکت)','سفارش نقدی در این بازه نیست')}</div>
  <div class="card"><h2>لیست تسویه متنوع (غیر از نقد و چک) — ${fa(mxL.length)} مورد</h2>${mixTable(mxL,100)}</div>`}
function bindLiquid(){
 const upd=()=>{S.lf=$('#lfF').value;S.lt=$('#lfT').value;render()};
 ['lfF','lfT'].forEach(id=>{const e=$('#'+id);e.onchange=upd;e.onkeydown=ev=>{if(ev.key==='Enter')upd()}});
 bindPresets((id,a,z)=>{S.lf=a;S.lt=z})}

/* ---------- رنگ سفارش بر اساس تاریخ ارسال و وضعیت ---------- */
function orderTone(o){const tk=keyOf(todayJ());
 if(o.status==='دریافت شده')return 'ok';
 if(o.status==='نامشخص')return 'unk';
 if(o.status==='کنسل شده')return 'cancel';
 if(o._ship!=null&&o._ship<tk)return 'bad';
 return 'wait'}

/* ---------- ثبت و تحلیل ساعت ورود و خروج، کارکرد و حقوق ---------- */
const KIND={work:'حضور',leave_paid:'مرخصی با حقوق',leave_unpaid:'مرخصی بدون حقوق',sick:'استعلاجی',mission:'ماموریت',absent:'غیبت'};
const PAYT={monthly:'ماهانه',daily:'روزانه',hourly:'ساعتی'};
const hrS=()=>S.hr||(S.hr={people:[],logs:[],adj:[],hol:[],manual:[]});
async function loadHr(){const [p,l,a,h,m]=await Promise.all([DB.all('hr_people'),DB.all('hr_logs'),DB.all('hr_adjust'),DB.all('ord_holidays'),DB.all('hr_monthly_manual').catch(()=>[])]);S.hr={people:p,logs:l,adj:a,hol:h,manual:m||[]};JC.setCustom(h);S.hrLoaded=true}
function ensureHr(){if(S.hrLoaded||S.hrLoading||S.hrFailed)return;S.hrLoading=true;loadHr().then(()=>{S.hrLoading=false;render()}).catch(e=>{S.hrLoading=false;S.hrFailed=err(e);render()})}
const minutes=t=>{const m=/^(\d{1,2}):(\d{2})/.exec(t||'');return m?(+m[1])*60+(+m[2]):null};
const hh=min=>min==null?'—':faTxt(Math.floor(min/60)+':'+pad(Math.round(min%60)));
function workedMin(l){const a=minutes(l.time_in),b=minutes(l.time_out);if(a==null||b==null)return null;let d=b-a;if(d<0)d+=1440;return d}
const offDays=p=>String(p.weekly_off==null?'5':p.weekly_off).split(',').filter(x=>x!=='').map(Number);
function hrMonth(){const t=todayJ();if(!S.hm)S.hm={y:t.y,m:t.m};return S.hm}
function calcPerson(p,y,m){
 const n=dim(y,m),off=offDays(p),req=Math.round((+p.daily_hours||8)*60),pre=y+'/'+pad(m)+'/';
 const idx=new Map(hrS().logs.filter(l=>l.person_id===p.id&&l.day.startsWith(pre)).map(l=>[l.day,l]));
 const R={rows:[],present:0,workMin:0,normalMin:0,otMin:0,shortMin:0,lateMin:0,absent:0,unpaidLeave:0,paidLeave:0,unlogged:0,holWork:0};
 for(let d=1;d<=n;d++){
  const day=pre+pad(d),wd=JC.wdJs(y,m,d),hol=JC.holiday(y,m,d),isOff=off.includes(wd)||!!hol,l=idx.get(day);
  const row={d,day,wd,hol,isOff,log:l||null,worked:null,normal:0,ot:0,short:0,late:0,status:''};
  if(l){const k=l.kind||'work';
   if(k==='work'){const w=workedMin(l);
    if(w==null)row.status='ناقص (ورود/خروج کامل نیست)';
    else{row.worked=w;R.present++;R.workMin+=w;
     if(isOff){row.ot=w;R.holWork++}else{row.normal=Math.min(w,req);row.ot=Math.max(0,w-req);row.short=Math.max(0,req-w);
      const ss=minutes(p.shift_start),inn=minutes(l.time_in);if(ss!=null&&inn!=null&&inn>ss+(+p.grace_min||0))row.late=inn-ss}
     row.status='حضور'}}
   else{row.status=KIND[k]||k;
    if(k==='leave_paid'||k==='sick'||k==='mission'){R.paidLeave++;if(!isOff)row.normal=req}
    else if(k==='leave_unpaid')R.unpaidLeave++;else R.absent++}}
  else if(!isOff){row.status='بدون ثبت';R.unlogged++}
  else row.status=hol?'تعطیل رسمی':'تعطیل هفتگی';
  R.normalMin+=row.normal;R.otMin+=row.ot;R.shortMin+=row.short;R.lateMin+=row.late;R.rows.push(row)}
 return R}
function calcPay(p,y,m){
 const R=calcPerson(p,y,m),base=+p.base_amount||0,dh=+p.daily_hours||8,otm=+p.ot_rate||1.4;let rate=0,basePay=0;
 if(p.pay_type==='daily'){rate=base/dh;basePay=(R.present-R.holWork+R.paidLeave)*base}
 else if(p.pay_type==='hourly'){rate=base;basePay=R.normalMin/60*base}
 else{rate=base/(30*dh);basePay=base-(R.absent+R.unpaidLeave+R.unlogged)*(base/30)}
 const otPay=R.otMin/60*rate*otm,shortDed=(p.pay_type==='monthly'&&p.late_deduct!==false)?R.shortMin/60*rate:0;
 const monthKey=y+'/'+pad(m),adj=hrS().adj.filter(a=>a.person_id===p.id&&a.month===monthKey);
 const manual=(hrS().manual||[]).find(a=>a.person_id===p.id&&a.month===monthKey)||null;
 if(manual&&manual.work_hours!=null)R.workMin=Math.round((+manual.work_hours||0)*60);
 if(manual&&manual.agreed_amount!=null)basePay=+manual.agreed_amount||0;
 const plus=adj.filter(a=>a.kind==='bonus'||a.kind==='allowance').reduce((s,a)=>s+(+a.amount||0),0)+(manual?(+manual.bonus||0):0);
 const minus=adj.filter(a=>a.kind==='advance'||a.kind==='deduction').reduce((s,a)=>s+(+a.amount||0),0);
 return{R,rate,basePay:Math.round(basePay),otPay:Math.round(otPay),shortDed:Math.round(shortDed),plus,minus,adj,manual,net:Math.round(basePay+otPay-shortDed+plus-minus)}}
const activePeople=()=>hrS().people.filter(p=>p.active!==false);
const nowHM=()=>{const d=new Date();return pad(d.getHours())+':'+pad(d.getMinutes())};

/* --- ورود و خروج روزانه --- */
function viewHrLog(){
 if(!S.hd)S.hd=fmtD(todayJ());const d=parseDate(S.hd);const hol=d?JC.holiday(d.y,d.m,d.d):'';const ppl=activePeople();
 const rows=ppl.map(p=>{const l=hrS().logs.find(x=>x.person_id===p.id&&x.day===S.hd)||{};const w=l.time_in&&l.time_out?workedMin(l):null;
  return `<tr data-pid="${esc(p.id)}"><td style="text-align:right"><b>${esc(p.name)}</b><div class="hint" style="margin:0">${esc(p.position||'')}</div></td>
  <td><input type="time" data-f="time_in" value="${esc(l.time_in||'')}"></td><td><input type="time" data-f="time_out" value="${esc(l.time_out||'')}"></td>
  <td><select data-f="kind">${Object.entries(KIND).map(([k,v])=>`<option value="${k}" ${(l.kind||'work')===k?'selected':''}>${v}</option>`).join('')}</select></td>
  <td>${w!=null?hh(w):'—'}</td><td><input data-f="note" value="${esc(l.note||'')}" placeholder="توضیح"></td>
  <td style="white-space:nowrap"><button class="btn sm" data-a="in">⏱ ورود</button> <button class="btn sm" data-a="out">⏱ خروج</button> <button class="btn sec sm" data-a="full">حضور کامل</button></td></tr>`}).join('');
 return `<div class="card"><h2>ثبت ورود و خروج</h2><div class="row"><button class="chip" id="hdPrev">◀ روز قبل</button><button class="datebtn" id="hdPick" style="flex:1;max-width:260px">📅 ${d?weekday(d)+' '+faTxt(fmtD(d)):'انتخاب تاریخ'}</button><button class="chip" id="hdNext">روز بعد ▶</button><button class="chip" id="hdToday">امروز</button></div>
  ${d&&(hol||JC.isFriday(d.y,d.m,d.d))?`<div class="hint"><span class="hol">${hol?'تعطیل: '+esc(hol):'جمعه'}</span> کارکرد این روز به‌عنوان اضافه‌کار تعطیلی حساب می‌شود.</div>`:''}
  ${ppl.length?`<div class="scroll"><table class="hrt"><tr><th>نام</th><th>ورود</th><th>خروج</th><th>وضعیت</th><th>ساعت کار</th><th>توضیح</th><th></th></tr>${rows}</table></div><div class="hint">با تغییر هر خانه، همان لحظه ذخیره می‌شود. «⏱ ورود/خروج» ساعت فعلی دستگاه را ثبت می‌کند. «حضور کامل» ساعت شروع و پایان شیفت فرد را می‌گذارد.</div>`:'<div class="muted">ابتدا در تب «نفرات» افراد را اضافه کنید.</div>'}</div>`}
async function saveLog(pid,day,fields){
 const ex=hrS().logs.find(x=>x.person_id===pid&&x.day===day);
 try{if(ex){const r=await DB.save('hr_logs',Object.assign({id:ex.id},fields));Object.assign(ex,fields,r||{})}
  else{const r=await DB.save('hr_logs',Object.assign({person_id:pid,day,kind:'work'},fields));if(r)hrS().logs.push(r)}
  render()}catch(e){note('خطا: '+err(e))}}
function bindHrLog(){
 const go=k=>{const d=parseDate(S.hd);if(!d)return;S.hd=fmtD(d2j(j2d(d.y,d.m,d.d)+k));render()};
 $('#hdPrev').onclick=()=>go(-1);$('#hdNext').onclick=()=>go(1);$('#hdToday').onclick=()=>{S.hd=fmtD(todayJ());render()};
 $('#hdPick').onclick=()=>{const d=parseDate(S.hd)||todayJ();JC.openPicker(JC.jToIso(d.y,d.m,d.d),(iso,j)=>{S.hd=fmtD(j);render()})};
 $$('tr[data-pid]').forEach(tr=>{const pid=tr.dataset.pid,p=hrS().people.find(x=>x.id===pid);
  $$('[data-f]',tr).forEach(e=>e.onchange=()=>saveLog(pid,S.hd,{[e.dataset.f]:e.value||null}));
  $$('button[data-a]',tr).forEach(b=>b.onclick=()=>{const a=b.dataset.a;
   if(a==='in')saveLog(pid,S.hd,{time_in:nowHM(),kind:'work'});else if(a==='out')saveLog(pid,S.hd,{time_out:nowHM(),kind:'work'});
   else saveLog(pid,S.hd,{time_in:p.shift_start||'08:00',time_out:p.shift_end||'17:00',kind:'work'})})})}

/* --- کارکرد ماهانه --- */
function monthBar(){const m=hrMonth();return `<div class="row"><div class="fld" style="max-width:120px"><label>سال</label><input id="hmY" value="${m.y}" inputmode="numeric"></div><div class="fld" style="max-width:160px"><label>ماه</label><select id="hmM">${MONTHS.map((x,i)=>`<option value="${i+1}" ${m.m===i+1?'selected':''}>${x}</option>`).join('')}</select></div></div>`}
function bindMonthBar(){const up=()=>{const y=+toEn($('#hmY').value);if(y>=1300&&y<=1500)S.hm={y,m:+$('#hmM').value};render()};$('#hmY').onchange=up;$('#hmM').onchange=up}
function viewHrSheet(){
 const m=hrMonth(),ppl=activePeople(),pid=S.hsp||'';const p=ppl.find(x=>x.id===pid);
 let h=`<div class="card"><h2>کارکرد ماهانه — ${MONTHS[m.m-1]} ${faTxt(m.y)}</h2>${monthBar()}<div class="row"><div class="fld"><label>نمایش</label><select id="hsP"><option value="">خلاصه همه نفرات</option>${ppl.map(x=>`<option value="${esc(x.id)}" ${x.id===pid?'selected':''}>${esc(x.name)}</option>`).join('')}</select></div><button class="chip" id="hsX">خروجی CSV</button>${p?'<button class="chip" id="hsManual">ثبت کارکرد/حقوق دستی</button>':''}</div></div>`;
 if(!p){
  h+=`<div class="card"><div class="scroll"><table><tr><th>نام</th><th>روز حاضر</th><th>ساعت کار</th><th>اضافه‌کار</th><th>کسر کار</th><th>تأخیر</th><th>غیبت</th><th>مرخصی</th><th>بدون ثبت</th></tr>
  ${ppl.map(x=>{const R=calcPay(x,m.y,m.m).R;return `<tr><td style="text-align:right"><a href="#" data-pp="${esc(x.id)}">${esc(x.name)}</a></td><td>${fa(R.present)}</td><td>${hh(R.workMin)}</td><td>${hh(R.otMin)}</td><td>${hh(R.shortMin)}</td><td>${faTxt(R.lateMin)} د</td><td>${fa(R.absent+R.unpaidLeave)}</td><td>${fa(R.paidLeave)}</td><td style="${R.unlogged?'color:var(--bad);font-weight:700':''}">${fa(R.unlogged)}</td></tr>`}).join('')||'<tr><td colspan="9" class="muted">نفری ثبت نشده</td></tr>'}</table></div><div class="hint">برای دیدن جدول روزانه، روی نام کلیک کنید. «بدون ثبت» یعنی روز کاری که ورود/خروج یا وضعیتی برایش ثبت نشده (در حقوق ماهانه غیبت حساب می‌شود).</div></div>`;return h}
 const R=calcPay(p,m.y,m.m).R;
 h+=`<div class="card"><h3>${esc(p.name)}</h3><div class="mt"><div><small>روز حاضر</small><b>${fa(R.present)}</b></div><div><small>ساعت کار</small><b>${hh(R.workMin)}</b></div><div><small>اضافه‌کار</small><b>${hh(R.otMin)}</b></div><div><small>کسر کار</small><b>${hh(R.shortMin)}</b></div><div><small>تأخیر</small><b>${faTxt(R.lateMin)} د</b></div><div><small>غیبت/بدون حقوق</small><b>${fa(R.absent+R.unpaidLeave)}</b></div></div>
 <div class="scroll" style="margin-top:10px"><table class="hrt"><tr><th>تاریخ</th><th>روز</th><th>ورود</th><th>خروج</th><th>ساعت کار</th><th>اضافه‌کار</th><th>وضعیت</th><th></th></tr>
 ${R.rows.map(r=>{const l=r.log||{};return `<tr class="${r.isOff?'fri':''} ${r.status==='بدون ثبت'?'miss':''}"><td>${faTxt(r.day)}</td><td>${WD[r.wd]}</td><td>${esc(l.time_in||'')}</td><td>${esc(l.time_out||'')}</td><td>${r.worked!=null?hh(r.worked):''}</td><td>${r.ot?hh(r.ot):''}</td><td>${esc(r.status)}${r.hol?` <span class="hol">${esc(r.hol)}</span>`:''}</td><td><button class="btn sec sm" data-ed="${r.day}">اصلاح</button></td></tr>`}).join('')}</table></div></div>`;
 return h}
function openLog(p,day){
 const l=hrS().logs.find(x=>x.person_id===p.id&&x.day===day)||{};
 const mm=modal(`<h2>${esc(p.name)} — ${faTxt(day)}</h2><form id="lf2"><div class="row">${input('lg_in','ورود',l.time_in||'','type="time"')}${input('lg_out','خروج',l.time_out||'','type="time"')}</div>
  <div class="fld"><label>وضعیت</label><select id="lg_k">${Object.entries(KIND).map(([k,v])=>`<option value="${k}" ${(l.kind||'work')===k?'selected':''}>${v}</option>`).join('')}</select></div>${input('lg_n','توضیح',l.note||'')}
  <div class="row" style="margin-top:12px"><button class="btn" id="lg_s">ذخیره</button>${l.id?'<button type="button" class="btn red" id="lg_d">حذف ثبت این روز</button>':''}<button type="button" class="btn sec" id="lg_c">انصراف</button></div></form>`);
 $('#lg_c',mm).onclick=()=>mm.close();
 const d=$('#lg_d',mm);if(d)d.onclick=async()=>{if(confirm('ثبت این روز حذف شود؟')){await DB.del('hr_logs',l.id);hrS().logs=hrS().logs.filter(x=>x.id!==l.id);mm.close();render()}};
 $('#lf2',mm).onsubmit=async e=>{e.preventDefault();await saveLog(p.id,day,{time_in:$('#lg_in',mm).value||null,time_out:$('#lg_out',mm).value||null,kind:$('#lg_k',mm).value,note:$('#lg_n',mm).value.trim()||null});mm.close()}}
function bindHrSheet(){
 bindMonthBar();$('#hsP').onchange=e=>{S.hsp=e.target.value;render()};const hm=$('#hsManual');if(hm)hm.onclick=()=>openHrManual(hrS().people.find(x=>x.id===S.hsp));
 $$('[data-pp]').forEach(a=>a.onclick=ev=>{ev.preventDefault();S.hsp=a.dataset.pp;render()});
 $$('[data-ed]').forEach(b=>b.onclick=()=>openLog(hrS().people.find(x=>x.id===S.hsp),b.dataset.ed));
 $('#hsX').onclick=()=>{const m=hrMonth();const rows=[];(S.hsp?[hrS().people.find(x=>x.id===S.hsp)]:activePeople()).forEach(p=>{calcPerson(p,m.y,m.m).rows.forEach(r=>rows.push({name:p.name,day:r.day,wd:WD[r.wd],tin:(r.log||{}).time_in||'',tout:(r.log||{}).time_out||'',worked:r.worked!=null?(r.worked/60).toFixed(2):'',ot:r.ot?(r.ot/60).toFixed(2):'',status:r.status}))});
  download('timesheet.csv',csv(rows,[['name','نام'],['day','تاریخ'],['wd','روز'],['tin','ورود'],['tout','خروج'],['worked','ساعت کار'],['ot','اضافه‌کار'],['status','وضعیت']]))}}

/* --- حقوق --- */
function openHrManual(p){
 const m=hrMonth(),key=m.y+'/'+pad(m.m),ex=(hrS().manual||[]).find(a=>a.person_id===p.id&&a.month===key)||{};
 const mm=modal(`<h2>ثبت کارکرد و حقوق توافقی — ${esc(p.name)}</h2><p class="muted">${MONTHS[m.m-1]} ${faTxt(m.y)}</p>
 <form id="hmf"><div class="row">${input('hm_hours','مجموع ساعت کارکرد ماهانه',ex.work_hours==null?'':ex.work_hours,'inputmode="decimal"')}${moneyIn('hm_agreed','حقوق ماهانه توافقی (ریال)',ex.agreed_amount==null?'':ex.agreed_amount)}</div>
 <div class="row">${moneyIn('hm_bonus','پاداش ماهانه (ریال)',ex.bonus==null?'':ex.bonus)}</div>${area('hm_note','توضیحات و جزئیات توافق',ex.notes||'',3)}
 <div class="hint">این ساعت، مجموع ماهانه را در گزارش و فیش جایگزین جمع ساعت‌های روزانه می‌کند. حقوق توافقی در صورت ثبت، جایگزین محاسبه خودکار حقوق پایه می‌شود. جزئیات اضافه مثل مزایا، مساعده و کسورات را از دکمه «تعدیلات» ثبت کنید.</div>
 <div class="row" style="margin-top:12px"><button class="btn" id="hm_save">ذخیره</button><button type="button" class="btn sec" id="hm_cancel">انصراف</button></div></form>`);
 $('#hm_cancel',mm).onclick=()=>mm.close();
 $('#hmf',mm).onsubmit=async e=>{e.preventDefault();
  const h=$('#hm_hours',mm).value.trim(),a=$('#hm_agreed',mm).value.trim(),b=$('#hm_bonus',mm).value.trim();
  const rec={person_id:p.id,month:key,work_hours:h===''?null:toNum(h),agreed_amount:a===''?null:toNum(a),bonus:b===''?0:toNum(b),notes:$('#hm_note',mm).value.trim()||null};
  if(rec.work_hours!=null&&rec.work_hours<0)return note('ساعت کارکرد نمی‌تواند منفی باشد');
  if(rec.agreed_amount!=null&&rec.agreed_amount<0)return note('حقوق توافقی نمی‌تواند منفی باشد');
  if(ex.id)rec.id=ex.id;
  try{const r=await DB.save('hr_monthly_manual',rec);if(ex.id)Object.assign(ex,rec,r||{});else if(r)hrS().manual.push(r);mm.close();note('کارکرد و حقوق توافقی ذخیره شد ✓');render()}
  catch(x){note('خطا: ابتدا اسکریپت افزودن جدول hr_monthly_manual را در Supabase اجرا کنید. '+err(x))}
 };
}
function viewHrPaySys(){
 const m=hrMonth(),ppl=activePeople(),L=ppl.map(p=>({p,c:calcPay(p,m.y,m.m)}));const T=k=>L.reduce((s,x)=>s+x.c[k],0);
 return `<div class="card"><h2>محاسبه حقوق — ${MONTHS[m.m-1]} ${faTxt(m.y)}</h2>${monthBar()}<div class="row"><button class="chip" id="hpX">خروجی CSV</button><button class="chip" id="hpSlips">چاپ همه فیش‌ها</button></div>
 <div class="hint">ماهانه: حقوق ÷ ۳۰ برای هر روز غیبت؛ نرخ ساعتی = حقوق ÷ (۳۰ × ساعت کار روزانه). اضافه‌کار و کار در تعطیلات با ضریب هر فرد. «بدون ثبت» در روز کاری غیبت حساب می‌شود.</div>
 <div class="scroll"><table><tr><th>نام</th><th>نوع</th><th>پایه</th><th>روز حاضر</th><th>ساعت کارکرد</th><th>اضافه‌کار</th><th>غیبت</th><th>حقوق پایه</th><th>اضافه‌کار (مبلغ)</th><th>کسر کار</th><th>مزایا/پاداش</th><th>مساعده/کسورات</th><th>خالص پرداختی</th><th></th></tr>
 ${L.map(({p,c})=>`<tr><td style="text-align:right"><b>${esc(p.name)}</b></td><td>${PAYT[p.pay_type]||''}</td><td>${fa(p.base_amount)}</td><td>${fa(c.R.present)}</td><td>${hh(c.R.workMin)}</td><td>${hh(c.R.otMin)}</td><td>${fa(c.R.absent+c.R.unpaidLeave+c.R.unlogged)}</td><td>${fa(c.basePay)}</td><td>${fa(c.otPay)}</td><td>${fa(c.shortDed)}</td><td>${fa(c.plus)}</td><td>${fa(c.minus)}</td><td><b>${fa(c.net)}</b></td><td style="white-space:nowrap"><button class="btn sec sm" data-manual="${esc(p.id)}">کارکرد/توافقی</button> <button class="btn sec sm" data-adj="${esc(p.id)}">جزئیات حقوق</button> <button class="btn sec sm" data-slip="${esc(p.id)}">فیش</button></td></tr>`).join('')||'<tr><td colspan="14" class="muted">نفری ثبت نشده</td></tr>'}
 <tr style="font-weight:700;background:var(--bg)"><td colspan="7">جمع</td><td>${fa(T('basePay'))}</td><td>${fa(T('otPay'))}</td><td>${fa(T('shortDed'))}</td><td>${fa(T('plus'))}</td><td>${fa(T('minus'))}</td><td>${fa(T('net'))}</td><td></td></tr></table></div></div>`}
function openAdj(p){const m=hrMonth(),mk=m.y+'/'+pad(m.m);
 const draw=()=>{const L=hrS().adj.filter(a=>a.person_id===p.id&&a.month===mk);return L.map(a=>`<div class="row" style="justify-content:space-between;border-bottom:1px solid var(--line);padding:5px 0"><span><b>${{bonus:'پاداش',allowance:'مزایا',advance:'مساعده',deduction:'کسورات'}[a.kind]}</b> ${esc(a.note||'')}</span><span>${fa(a.amount)} <button class="btn red sm" data-del="${esc(a.id)}">حذف</button></span></div>`).join('')||'<div class="muted">موردی ثبت نشده</div>'};
 const mm=modal(`<h2>تعدیلات ${esc(p.name)} — ${MONTHS[m.m-1]} ${faTxt(m.y)}</h2><div id="adjL">${draw()}</div><form id="af" autocomplete="off"><div class="row"><div class="fld"><label>نوع</label><select id="ad_k"><option value="bonus">پاداش (+)</option><option value="allowance">مزایا (+)</option><option value="advance">مساعده (−)</option><option value="deduction">کسورات (−)</option></select></div>${moneyIn('ad_a','مبلغ (ریال)','')}${input('ad_n','توضیح')}</div>
  <div class="row" style="margin-top:10px"><button class="btn" id="ad_s">افزودن</button><button type="button" class="btn sec" id="ad_c">بستن</button></div></form>`);
 const bindDel=()=>$$('[data-del]',mm).forEach(b=>b.onclick=async()=>{await DB.del('hr_adjust',b.dataset.del);hrS().adj=hrS().adj.filter(a=>a.id!==b.dataset.del);$('#adjL',mm).innerHTML=draw();bindDel();render()});bindDel();
 $('#ad_c',mm).onclick=()=>mm.close();
 $('#af',mm).onsubmit=async e=>{e.preventDefault();const a=toNum($('#ad_a',mm).value);if(!a)return note('مبلغ را وارد کنید');
  try{const r=await DB.save('hr_adjust',{person_id:p.id,month:mk,kind:$('#ad_k',mm).value,amount:a,note:$('#ad_n',mm).value.trim()||null});if(r)hrS().adj.push(r);$('#adjL',mm).innerHTML=draw();bindDel();$('#ad_a',mm).value='';$('#ad_n',mm).value='';render()}catch(x){note('خطا: '+err(x))}}}
function bindHrPaySys(){bindMonthBar();bindSlips();$$('[data-manual]').forEach(b=>b.onclick=()=>openHrManual(hrS().people.find(x=>x.id===b.dataset.manual)));$$('[data-adj]').forEach(b=>b.onclick=()=>openAdj(hrS().people.find(x=>x.id===b.dataset.adj)));
 $('#hpX').onclick=()=>{const m=hrMonth();download('payroll.csv',csv(activePeople().map(p=>{const c=calcPay(p,m.y,m.m);return{name:p.name,type:PAYT[p.pay_type]||'',base:p.base_amount,present:c.R.present,ot:(c.R.otMin/60).toFixed(2),abs:c.R.absent+c.R.unpaidLeave+c.R.unlogged,basePay:c.basePay,otPay:c.otPay,short:c.shortDed,plus:c.plus,minus:c.minus,net:c.net}}),[['name','نام'],['type','نوع'],['base','پایه'],['present','روز حاضر'],['ot','اضافه‌کار (ساعت)'],['abs','غیبت'],['basePay','حقوق پایه'],['otPay','اضافه‌کار'],['short','کسر کار'],['plus','مزایا/پاداش'],['minus','مساعده/کسورات'],['net','خالص پرداختی']]))}}

/* --- نفرات --- */
function viewHrPeople(){const L=hrS().people;
 return `<div class="card"><div class="row"><h2 style="margin:0;flex:1">نفرات</h2><button class="btn" id="hpAdd">＋ نفر جدید</button></div><div class="hint">${fa(L.length)} نفر ثبت شده</div></div>
 <div class="grid">${L.map(p=>`<div class="ord ${p.active===false?'cancel':''}" data-id="${esc(p.id)}"><h3>${esc(p.name)} ${p.active===false?'<span class="tag warn">غیرفعال</span>':''}</h3><div class="meta">${esc(p.position||'')} ${p.phone?`· <a href="tel:${esc(p.phone)}">📞 ${faTxt(p.phone)}</a>`:''}<br>${PAYT[p.pay_type]||''}: <b>${fa(p.base_amount)}</b> ریال · شیفت ${faTxt(p.shift_start||'—')} تا ${faTxt(p.shift_end||'—')} (${fa(p.daily_hours)} ساعت) · ضریب اضافه‌کار ${faTxt(p.ot_rate)}${p.phone?'<br>🔑 رمز ورود/خروج: ۸ رقم آخر موبایل · <a href="#" data-mkc="'+esc(p.id)+'">ساخت حساب مسئول سفارش</a>':''}</div>
 <div class="row" style="margin-top:7px"><button class="btn sm" data-a="edit">ویرایش</button><button class="btn red sm" data-a="del">حذف</button></div></div>`).join('')}</div>`}
function openPerson(p){const isNew=!p;p=p||{pay_type:'monthly',daily_hours:8,ot_rate:1.4,shift_start:'08:00',shift_end:'17:00',weekly_off:'5',grace_min:15,late_deduct:true,active:true};const off=offDays(p);
 const mm=modal(`<h2>${isNew?'نفر جدید':'ویرایش '+esc(p.name)}</h2><form id="pf3" autocomplete="off"><div class="row">${input('p_name','نام و نام خانوادگی',p.name||'')}${input('p_pos','سمت',p.position||'')}${input('p_ph','شماره تماس',p.phone||'','inputmode="tel" dir="ltr"')}${input('p_nid','کد ملی',p.national_id||'','dir="ltr"')}</div>
  <div class="row"><div class="fld"><label>نوع حقوق</label><select id="p_pt">${Object.entries(PAYT).map(([k,v])=>`<option value="${k}" ${p.pay_type===k?'selected':''}>${v}</option>`).join('')}</select></div>${moneyIn('p_base','مبلغ پایه (ماهانه / روزانه / ساعتی - ریال)',p.base_amount)}</div>
  <div class="row">${input('p_ss','شروع شیفت',p.shift_start||'','type="time"')}${input('p_se','پایان شیفت',p.shift_end||'','type="time"')}${input('p_dh','ساعت کار روزانه',p.daily_hours,'inputmode="decimal"')}${input('p_ot','ضریب اضافه‌کار',p.ot_rate,'inputmode="decimal"')}${input('p_gr','مهلت تأخیر (دقیقه)',p.grace_min,'inputmode="numeric"')}</div>
  <div class="row"><b>تعطیل هفتگی:</b><label class="chk"><input type="checkbox" class="po" value="5" ${off.includes(5)?'checked':''}> جمعه</label><label class="chk"><input type="checkbox" class="po" value="4" ${off.includes(4)?'checked':''}> پنجشنبه</label><label class="chk"><input type="checkbox" id="p_ld" ${p.late_deduct!==false?'checked':''}> کسر کم‌کاری از حقوق ماهانه</label><label class="chk"><input type="checkbox" id="p_ac" ${p.active!==false?'checked':''}> فعال</label></div>
  ${area('p_nt','توضیحات',p.notes||'')}<div class="row" style="margin-top:12px"><button class="btn" id="p_s">ذخیره</button><button type="button" class="btn sec" id="p_c">انصراف</button></div></form>`);
 $('#p_c',mm).onclick=()=>mm.close();
 $('#pf3',mm).onsubmit=async e=>{e.preventDefault();const g=id=>$('#'+id,mm).value.trim();if(!g('p_name'))return note('نام را وارد کنید');
  const rec={name:g('p_name'),position:g('p_pos')||null,phone:toEn(g('p_ph'))||null,national_id:toEn(g('p_nid'))||null,pay_type:g('p_pt'),base_amount:toNum(g('p_base'))||0,shift_start:g('p_ss')||null,shift_end:g('p_se')||null,
   daily_hours:toNum(g('p_dh'))||8,ot_rate:toNum(g('p_ot'))||1.4,grace_min:toNum(g('p_gr'))||0,weekly_off:$$('.po',mm).filter(x=>x.checked).map(x=>x.value).join(','),late_deduct:$('#p_ld',mm).checked,active:$('#p_ac',mm).checked,notes:g('p_nt')||null,punch_code:p.punch_code||genCode()};
  if(!isNew)rec.id=p.id;try{const r=await DB.save('hr_people',rec);if(isNew&&r)hrS().people.push(r);else Object.assign(p,rec);mm.close();note('ذخیره شد ✓');render()}catch(x){note('خطا: '+err(x))}}}
function bindHrPeople(){$$('[data-cp]').forEach(a=>a.onclick=e=>{e.preventDefault();const u=location.origin+location.pathname+'?punch='+a.dataset.cp;if(navigator.clipboard)navigator.clipboard.writeText(u).then(()=>note('لینک کپی شد ✓'),()=>prompt('لینک:',u));else prompt('لینک:',u)});$('#hpAdd').onclick=()=>openPerson();
 $$('.ord').forEach(el=>{const p=hrS().people.find(x=>x.id===el.dataset.id);$$('button',el).forEach(b=>b.onclick=async()=>{
  if(b.dataset.a==='edit')openPerson(p);else if(confirm('این نفر و همه ورود/خروج‌های ثبت‌شده‌اش حذف شود؟')){try{await DB.del('hr_people',p.id);hrS().people=hrS().people.filter(x=>x.id!==p.id);hrS().logs=hrS().logs.filter(x=>x.person_id!==p.id);render()}catch(e){note(err(e))}}})})}

/* --- تعطیلات --- */
function viewHrHol(){const L=hrS().hol.slice().sort((a,b)=>a.day<b.day?-1:1);
 return `<div class="card"><h2>تعطیلات اضافه (شرکتی یا سال‌های دیگر)</h2><p class="muted">تعطیلات رسمی ۱۴۰۵ و تعطیلات ثابت شمسی (نوروز، ۱۲ و ۱۳ فروردین، ۱۴ و ۱۵ خرداد، ۲۲ بهمن، ۲۹ اسفند) خودکار هستند. تعطیلات مذهبی سال‌های بعد یا تعطیلی خاص شرکت را اینجا اضافه کنید؛ در تقویم روزها و حقوق اثر می‌گذارد.</p>
  <form id="hf" autocomplete="off"><div class="row"><div class="fld"><label>تاریخ</label><button type="button" class="datebtn" id="hlD">📅 ${S.hlN?faTxt(S.hlN):'انتخاب تاریخ'}</button></div>${input('hl_t','عنوان')}</div><div class="row" style="margin-top:10px"><button class="btn" id="hl_s">افزودن</button></div></form>
  <table style="margin-top:10px"><tr><th>تاریخ</th><th>عنوان</th><th></th></tr>${L.map(h=>`<tr><td>${faTxt(h.day)}</td><td>${esc(h.title||'')}</td><td><button class="btn red sm" data-hd="${esc(h.id)}">حذف</button></td></tr>`).join('')||'<tr><td colspan="3" class="muted">موردی نیست</td></tr>'}</table></div>
  <div class="card"><h2>فهرست رسمی ۱۴۰۵ (داخلی)</h2><table><tr><th>تاریخ</th><th>مناسبت</th></tr>${Object.entries(JC.H1405).map(([k,v])=>{const [m,d]=k.split('/');return `<tr><td>${faTxt(d)} ${MONTHS[m-1]}</td><td style="text-align:right">${esc(v)}</td></tr>`}).join('')}</table></div>`}
function bindHrHol(){
 $('#hlD').onclick=()=>JC.openPicker('',(iso,j)=>{S.hlN=fmtD(j);S.hlT=$('#hl_t').value;render()});
 if(S.hlT)$('#hl_t').value=S.hlT;
 $('#hf').onsubmit=async e=>{e.preventDefault();if(!S.hlN)return note('تاریخ را انتخاب کنید');
  try{const r=await DB.save('ord_holidays',{day:S.hlN,title:$('#hl_t').value.trim()||'تعطیل'});if(r)hrS().hol.push(r);JC.setCustom(hrS().hol);S.hlN='';S.hlT='';note('اضافه شد ✓');render()}catch(x){note('خطا: '+err(x))}};
 $$('[data-hd]').forEach(b=>b.onclick=async()=>{try{await DB.del('ord_holidays',b.dataset.hd);hrS().hol=hrS().hol.filter(h=>h.id!==b.dataset.hd);JC.setCustom(hrS().hol);render()}catch(e){note(err(e))}})}


/* ================= واحد ریال، قالب عددی، خواندن اکسل/CSV و ذخیره آفلاین ================= */
const R10=10;   /* سفارش‌ها در دیتابیس به تومان ذخیره شده‌اند؛ در برنامه همه‌چیز ریال است */
const fmtNum=n=>(n===null||n===undefined||n===''||isNaN(n))?'':new Intl.NumberFormat('fa-IR').format(Math.round(n));
function fmtMoneyEl(el){
 const old=el.value,pos=el.selectionStart==null?old.length:el.selectionStart;
 const digitsBefore=toEn(old.slice(0,pos)).replace(/\D/g,'').length;
 const digits=toEn(old).replace(/\D/g,'').replace(/^0+(?=\d)/,'');
 if(!digits){el.value='';return}
 const out=fmtNum(+digits);el.value=out;
 let c=0,p=0;while(p<out.length&&c<digitsBefore){if(/[۰-۹]/.test(out[p]))c++;p++}
 try{el.setSelectionRange(p,p)}catch(e){}}
document.addEventListener('input',e=>{if(e.target&&e.target.matches&&e.target.matches('[data-money]'))fmtMoneyEl(e.target)});
const moneyIn=(id,label,val,extra='')=>`<div class="fld"><label for="${id}">${label}</label><input id="${id}" data-money inputmode="numeric" autocomplete="off" value="${val!=null&&val!==''?fmtNum(val):''}" ${extra}></div>`;
const RIAL='ریال';

/* --- IndexedDB (ذخیره آفلاین کالا و فروش) --- */
const IDB={db:null,
 async open(){if(this.db)return this.db;return this.db=await new Promise((res,rej)=>{const r=indexedDB.open('ordapp',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})},
 async get(k){try{const d=await this.open();return await new Promise((res,rej)=>{const q=d.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)})}catch(e){return undefined}},
 async set(k,v){try{const d=await this.open();return await new Promise((res,rej)=>{const t=d.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=()=>res(true);t.onerror=()=>rej(t.error)})}catch(e){return false}}};

/* --- خواندن فایل اکسل (xlsx) و CSV بدون هیچ کتابخانه خارجی --- */
async function inflateRaw(u8){const s=new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw'));return new Uint8Array(await new Response(s).arrayBuffer())}
async function unzip(buf){
 const u8=new Uint8Array(buf),dv=new DataView(buf);let e=u8.length-22;
 while(e>=0&&dv.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw new Error('فایل اکسل معتبر نیست (zip)');
 const n=dv.getUint16(e+10,true);let p=dv.getUint32(e+16,true);const files={};
 for(let i=0;i<n;i++){const method=dv.getUint16(p+10,true),csz=dv.getUint32(p+20,true),nl=dv.getUint16(p+28,true),el=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),lo=dv.getUint32(p+42,true);
  const name=new TextDecoder().decode(u8.subarray(p+46,p+46+nl));files[name]={method,csz,lo};p+=46+nl+el+cl}
 const get=async name=>{const f=files[name];if(!f)return null;const lo=f.lo,nl=dv.getUint16(lo+26,true),el=dv.getUint16(lo+28,true),st=lo+30+nl+el;const raw=u8.subarray(st,st+f.csz);
  const data=f.method===0?raw:await inflateRaw(raw);return new TextDecoder('utf-8').decode(data)};
 return {names:Object.keys(files),get}}
const colIdx=ref=>{const m=/^([A-Z]+)/.exec(ref);let n=0;for(const ch of m[1])n=n*26+ch.charCodeAt(0)-64;return n-1};
async function readXlsx(buf){
 const z=await unzip(buf),P=new DOMParser();const xml=async n=>{const t=await z.get(n);return t?P.parseFromString(t,'application/xml'):null};
 let shared=[];const ss=await xml('xl/sharedStrings.xml');
 if(ss)shared=[...ss.getElementsByTagName('si')].map(si=>[...si.getElementsByTagName('t')].map(t=>t.textContent).join(''));
 let path='xl/worksheets/sheet1.xml';const wb=await xml('xl/workbook.xml'),rels=await xml('xl/_rels/workbook.xml.rels');
 if(wb&&rels){const sh=wb.getElementsByTagName('sheet')[0];if(sh){const rid=sh.getAttribute('r:id')||sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id');
  const rel=[...rels.getElementsByTagName('Relationship')].find(r=>r.getAttribute('Id')===rid);if(rel){let t=rel.getAttribute('Target');path=t.startsWith('/')?t.slice(1):'xl/'+t.replace(/^\.\//,'')}}}
 const sd=await xml(path);if(!sd)throw new Error('برگه اول فایل پیدا نشد');
 const rows=[];
 for(const r of sd.getElementsByTagName('row')){const arr=[];
  for(const c of r.getElementsByTagName('c')){const t=c.getAttribute('t'),i=colIdx(c.getAttribute('r')||'A1');let v='';
   if(t==='inlineStr')v=[...c.getElementsByTagName('t')].map(x=>x.textContent).join('');
   else{const ve=c.getElementsByTagName('v')[0];v=ve?ve.textContent:'';if(t==='s')v=shared[+v]!=null?shared[+v]:'';else if(t==='b')v=v==='1'?'TRUE':'FALSE';else if(t!=='str'&&t!=='e'&&v!==''&&!isNaN(+v))v=+v}
   arr[i]=v}
  rows.push(arr)}
 return rows}
function parseCsv(text){
 text=text.replace(/^\ufeff/,'');const first=text.split(/\r?\n/)[0]||'';const delim=(first.match(/\t/g)||[]).length>(first.match(/;/g)||[]).length&&(first.match(/\t/g)||[]).length>(first.match(/,/g)||[]).length?'\t':((first.match(/;/g)||[]).length>(first.match(/,/g)||[]).length?';':',');
 const rows=[];let row=[],cur='',q=false;
 for(let i=0;i<text.length;i++){const ch=text[i];
  if(q){if(ch==='"'){if(text[i+1]==='"'){cur+='"';i++}else q=false}else cur+=ch}
  else if(ch==='"')q=true;else if(ch===delim){row.push(cur);cur=''}else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&text[i+1]==='\n')i++;row.push(cur);cur='';rows.push(row);row=[]}else cur+=ch}
 if(cur!==''||row.length){row.push(cur);rows.push(row)}
 return rows.map(r=>r.map(v=>v!==''&&!isNaN(+toEn(v))&&/^[\d٬,.\s-]+$/.test(v)&&!/^0\d/.test(v.trim())?+toEn(v):v))}
async function readTable(file){
 const name=file.name.toLowerCase(),buf=await file.arrayBuffer();let rows;
 if(name.endsWith('.xlsx')||name.endsWith('.xlsm'))rows=await readXlsx(buf);
 else if(name.endsWith('.csv')||name.endsWith('.txt')||name.endsWith('.tsv'))rows=parseCsv(new TextDecoder('utf-8').decode(buf));
 else if(name.endsWith('.xls'))throw new Error('فرمت قدیمی xls پشتیبانی نمی‌شود؛ در اکسل «ذخیره به‌عنوان» (Save As) و نوع xlsx یا CSV را انتخاب کنید.');
 else throw new Error('فقط فایل xlsx یا csv');
 rows=rows.map(r=>Array.from(r,v=>v==null?'':v)).filter(r=>r.some(v=>String(v).trim()!==''));
 if(!rows.length)throw new Error('فایل خالی است');
 const hdr=rows[0].map((h,i)=>String(h).trim()||('ستون '+(i+1)));return {headers:hdr,rows:rows.slice(1)}}
/* سریال تاریخ اکسل (میلادی) به تاریخ شمسی */
function excelSerialToJ(n){const base=Date.UTC(1899,11,30)+Math.round(n)*86400000,d=new Date(base);return d2j(g2d(d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate()))}
function anyDateToStr(v){
 if(typeof v==='number'&&v>20000&&v<80000)return fmtD(excelSerialToJ(v));
 const s=toEn(String(v)).trim();const o=parseDate(s.replace(/\./g,'/'));if(o)return fmtD(o);
 const g=/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/.exec(s);if(g&&+g[1]>1700)return fmtD(d2j(g2d(+g[1],+g[2],+g[3])));return null}

/* ================= کالا و موجودی (دیتابیس اکسلی، آفلاین با ذخیره در مرورگر) ================= */
const NAMECOL=/نام کالا|نام|کالا|محصول|عنوان|name|product|title/i;
if(!S.cat)Object.assign(S,{cat:{cols:[],rows:[],meta:null},catLoaded:false,catQ:'',catF:{},catSort:null,catLimit:100,catOffline:false});
const catEdit=()=>isMgr()||has('catalog_edit');


function ensureCat(){if(S.catLoaded||S.catLoading||S.catFailed)return;S.catLoading=true;loadCat().then(()=>{S.catLoading=false;render()}).catch(e=>{S.catLoading=false;S.catFailed=err(e);render()})}
const catNameCol=()=>S.cat.cols.find(c=>NAMECOL.test(c))||S.cat.cols[0]||'';
function matchCell(v,q){q=String(q||'').trim();if(!q)return true;
 if(/^[<>]=?\s*-?[\d.]+$/.test(toEn(q))){const m=/^([<>]=?)\s*(-?[\d.]+)$/.exec(toEn(q));const n=+v,x=+m[2];if(isNaN(n))return false;return m[1]==='>'?n>x:m[1]==='>='?n>=x:m[1]==='<'?n<x:n<=x}
 const r=/^(-?[\d.]+)\s*-\s*(-?[\d.]+)$/.exec(toEn(q));if(r){const n=+v;return !isNaN(n)&&n>=+r[1]&&n<=+r[2]}
 return norm(v).includes(norm(q))}









/* ---------- ورود اکسل کالا ---------- */
function viewCatImport(){
 if(!catEdit())return '<div class="card"><p class="muted">دسترسی ورود فایل کالا را فقط مدیر یا کاربر دارای دسترسی «ویرایش کالا» دارد.</p></div>';
 const t=S.catTbl;
 return `<div class="card"><h2>ورود اکسل کالا و موجودی</h2><p class="muted">فایل xlsx یا CSV با ردیف اول به‌عنوان عنوان ستون‌ها. هر بار فایل جدید وارد کنید، دیتابیس بروزرسانی می‌شود (مثل یک دیتابیس آفلاین که با فایل تازه جایگزین می‌شود). مبالغ را به ریال وارد کنید.</p>
  <div class="fld"><label>انتخاب فایل</label><input type="file" id="ciFile" accept=".xlsx,.xlsm,.csv,.tsv,.txt"></div><div id="ciErr" class="hint" style="color:var(--bad)"></div>
  ${t?`<div class="hint">${esc(t.name)} — ${fa(t.rows.length)} ردیف، ${fa(t.headers.length)} ستون</div>
  <div class="scroll" style="max-height:220px"><table><tr>${t.headers.map(h=>`<th>${esc(h)}</th>`).join('')}</tr>${t.rows.slice(0,5).map(r=>`<tr>${t.headers.map((h,i)=>`<td>${esc(r[i]==null?'':r[i])}</td>`).join('')}</tr>`).join('')}</table></div>
  <div class="row" style="margin-top:10px"><div class="fld"><label>روش بروزرسانی</label><select id="ciMode"><option value="replace">جایگزینی کامل (دیتابیس همان فایل جدید می‌شود)</option><option value="merge" ${S.catMode==='merge'?'selected':''}>بروزرسانی بر اساس ستون کلید (افزودن و جایگزینی؛ بقیه می‌مانند)</option></select></div>
  <div class="fld"><label>ستون کلید (مثلاً کد کالا)</label><select id="ciKey">${t.headers.map(h=>`<option ${S.catKey===h?'selected':''}>${esc(h)}</option>`).join('')}</select></div></div>
  <div class="row" style="margin-top:10px"><button class="btn" id="ciGo">ورود به دیتابیس</button></div>`:''}</div>`}



/* ---------- انتخاب کالا از دیتابیس (در فرم سفارش) ---------- */
function openCatPicker(onPick){
 const run=()=>{const nc=catNameCol(),cols=S.cat.cols;
  const m=modal(`<h2>جستجوی کالا</h2><div class="fld"><input id="cpq" placeholder="نام، کد، برند…" autocomplete="off"></div><div id="cpl" class="scroll" style="max-height:55vh;margin-top:8px"></div><div class="row" style="margin-top:10px"><button class="btn sec" id="cpc">بستن</button></div>`);
  const draw=()=>{const q=norm($('#cpq',m).value);const a=S.cat.rows.filter(r=>!q||cols.some(c=>norm(r[c]).includes(q))).slice(0,60);
   $('#cpl',m).innerHTML=`<table>${a.map((r,i)=>`<tr data-i="${i}" style="cursor:pointer"><td style="text-align:right"><b>${esc(r[nc]||'')}</b></td>${cols.filter(c=>c!==nc).slice(0,3).map(c=>`<td>${catCell(c,r[c])}</td>`).join('')}</tr>`).join('')||'<tr><td class="muted">موردی نیست</td></tr>'}</table>`;
   $$('tr[data-i]',m).forEach(tr=>tr.onclick=()=>{onPick(String(a[+tr.dataset.i][nc]||''));m.close()})};
  $('#cpq',m).oninput=draw;$('#cpc',m).onclick=()=>m.close();draw();setTimeout(()=>$('#cpq',m).focus(),50)};
 if(S.catLoaded)run();else{loadCat().then(()=>{S.catLoaded=true;run()}).catch(e=>note('دیتابیس کالا در دسترس نیست: '+err(e)))}}

/* ================= فروش روزانه: ثبت، ورود اکسل، جدول و نمودارها ================= */
const SGROUP={cash:'نقد',pos:'کارت‌خوان',voucher:'کالابرگ و کارت‌های اعتباری',c2c:'کارت به کارت',credit:'نسیه',cheque:'چک',transfer:'واریز / حواله بانکی',online:'پرداخت آنلاین (درگاه / لینک)',other:'سایر'};
const DEF_METHODS=[{k:'cash',n:'نقد',g:'cash'},{k:'pos_eghtesad',n:'کارت‌خوان اقتصاد نوین',g:'pos'},{k:'pos_mellat',n:'کارت‌خوان ملت',g:'pos'},{k:'pos_saman',n:'کارت‌خوان سامان',g:'pos'},{k:'pos_melli',n:'کارت‌خوان ملی',g:'pos'},
 {k:'kalabarg',n:'کالابرگ',g:'voucher'},{k:'tara',n:'تارا',g:'voucher'},{k:'kourosh',n:'کوروش کارت',g:'voucher'},{k:'c2c',n:'کارت به کارت',g:'c2c'},{k:'credit',n:'نسیه',g:'credit'}];
const PAL=['#1F78B4','#33A02C','#E8590C','#6A3D9A','#C2255C','#0CA678','#F59F00','#495057','#15AABF','#7048E8','#A61E4D','#2B8A3E'];
if(!S.sales)Object.assign(S,{sales:[],salesMethods:DEF_METHODS.slice(),salesLoaded:false});
async function loadSales(){const [rows,meta,inv,rtn]=await Promise.all([DB.all('ord_sales'),sb('/rest/v1/ord_meta?key=eq.sales_methods&select=*',{auth:true}),sb('/rest/v1/ord_meta?key=eq.sales_inv&select=*',{auth:true}).catch(()=>[]),sb('/rest/v1/ord_meta?key=eq.sales_retn&select=*',{auth:true}).catch(()=>[])]);
 S.salesInv=(inv&&inv[0]&&inv[0].value&&typeof inv[0].value==='object')?inv[0].value:{};S.salesRetn=(rtn&&rtn[0]&&rtn[0].value&&typeof rtn[0].value==='object')?rtn[0].value:{};S.sales=rows;S.salesMethods=(meta&&meta[0]&&Array.isArray(meta[0].value)&&meta[0].value.length)?meta[0].value:DEF_METHODS.slice();S.salesLoaded=true}
function ensureSales(){if(S.salesLoaded||S.salesLoading||S.salesFailed)return;S.salesLoading=true;loadSales().then(()=>{S.salesLoading=false;render()}).catch(e=>{S.salesLoading=false;S.salesFailed=err(e);render()})}
const sNum=v=>{const n=toNum(v);return n==null?0:n};
const saleCalc=r=>{const g=Object.values(r.amounts||{}).reduce((s,v)=>s+(+v||0),0),ret=+r.returns||0;return{gross:g,ret,net:g-ret}};
const methodName=k=>{const m=S.salesMethods.find(x=>x.k===k);return m?m.n:k};
const methodGroup=k=>{const m=S.salesMethods.find(x=>x.k===k);return m?m.g:'cash'};
async function saveMethods(){await sb('/rest/v1/ord_meta?on_conflict=key',{method:'POST',auth:true,body:{key:'sales_methods',value:S.salesMethods},prefer:'resolution=merge-duplicates,return=minimal'})}

/* ---- ثبت فروش یک روز ---- */
function viewSalesEntry(){
 if(!S.sd)S.sd=fmtD(todayJ());const d=parseDate(S.sd),r=S.sales.find(x=>x.day===S.sd)||{amounts:{}};
 const extra=Object.keys(r.amounts||{}).filter(k=>!S.salesMethods.some(m=>m.k===k));
 const list=S.salesMethods.concat(extra.map(k=>({k,n:k+' (حذف‌شده)',g:'cash'})));
 return `<div class="card"><h2>ثبت فروش روزانه</h2><div class="row"><button class="chip" id="sdPrev">◀ روز قبل</button><button class="datebtn" id="sdPick" style="flex:1;max-width:260px">📅 ${d?weekday(d)+' '+faTxt(fmtD(d)):'انتخاب تاریخ'}</button><button class="chip" id="sdNext">روز بعد ▶</button><button class="chip" id="sdToday">امروز</button></div>
  ${d&&JC.holiday(d.y,d.m,d.d)?`<div class="hint"><span class="hol">${esc(JC.holiday(d.y,d.m,d.d))}</span></div>`:''}
  <div class="hint">مبالغ را به <b>ریال</b> وارد کنید.${r.id?' · برای این روز قبلاً ثبت شده؛ ذخیره، آن را بروزرسانی می‌کند.':''}</div>
  <div class="row">${input('sm_inv','تعداد فاکتور فروش',invOf(r)||'','inputmode="numeric"')}</div>
  <div class="grid">${ordList(list).map(m=>`<div>${moneyIn('sm_'+m.k,esc(m.n),(r.amounts||{})[m.k],'data-sm="'+esc(m.k)+'"')}</div>`).join('')}</div>
  <div class="row">${input('sm_rn','تعداد مرجوعی',retn(r)||'','inputmode="numeric"')}${moneyIn('sm_ret','مبلغ مرجوعی',r.returns,'')}${input('sm_note','توضیحات',r.note||'')}</div>
  <div class="mt" style="margin-top:12px"><div><small>جمع ناخالص</small><b id="sGross">۰</b></div><div class="badc"><small>مرجوعی</small><b id="sRet">۰</b></div><div class="okc"><small>جمع خالص</small><b id="sNet">۰</b></div><div><small>میانگین سبد فروش</small><b id="sAvg">—</b></div></div>
  <div class="row" style="margin-top:12px"><button class="btn" id="sSave">ذخیره</button>${r.id?'<button class="btn red" id="sDel">حذف فروش این روز</button>':''}</div></div>`}
function bindSalesEntry(){
 const go=k=>{const d=parseDate(S.sd);if(d){S.sd=fmtD(d2j(j2d(d.y,d.m,d.d)+k));render()}};
 $('#sdPrev').onclick=()=>go(-1);$('#sdNext').onclick=()=>go(1);$('#sdToday').onclick=()=>{S.sd=fmtD(todayJ());render()};
 $('#sdPick').onclick=()=>{const d=parseDate(S.sd)||todayJ();JC.openPicker(JC.jToIso(d.y,d.m,d.d),(iso,j)=>{S.sd=fmtD(j);render()})};
 const calc=()=>{let g=0;$$('[data-sm]').forEach(i=>g+=sNum(i.value));const r=sNum($('#sm_ret').value);$('#sGross').textContent=fmtNum(g)||'۰';$('#sRet').textContent=fmtNum(r)||'۰';$('#sNet').textContent=fmtNum(g-r)||'۰';const iv=sNum($('#sm_inv').value);$('#sAvg').textContent=iv>0?fmtNum(Math.round(g/iv)):'—'};
 $$('[data-sm],#sm_ret,#sm_inv').forEach(i=>i.addEventListener('input',calc));calc();
 $('#sSave').onclick=async()=>{const amounts={};$$('[data-sm]').forEach(i=>{const v=sNum(i.value);if(v)amounts[i.dataset.sm]=v});
  const rec={day:S.sd,amounts,returns:sNum($('#sm_ret').value),note:$('#sm_note').value.trim()||null};const ex=S.sales.find(x=>x.day===S.sd);if(ex)rec.id=ex.id;
  try{const r=await DB.save('ord_sales',rec);if(ex)Object.assign(ex,rec,r||{});else if(r)S.sales.push(r);let iw='';try{await saveInv(S.sd,sNum($('#sm_inv').value));await saveRetn(S.sd,sNum($('#sm_rn').value))}catch(e2){iw=' (تعداد فاکتور ذخیره نشد: '+err(e2)+')'}note('فروش ذخیره شد ✓'+iw,iw?6000:undefined);render()}catch(e){note('خطا: '+err(e))}};
 const dl=$('#sDel');if(dl)dl.onclick=async()=>{if(!confirm('فروش این روز حذف شود؟'))return;const ex=S.sales.find(x=>x.day===S.sd);try{await DB.del('ord_sales',ex.id);S.sales=S.sales.filter(x=>x.id!==ex.id);render()}catch(e){note(err(e))}}}

/* ---- ورود اکسل فروش ---- */
const GEN=['کارت','خوان','به','کارتخوان','فروش','مبلغ'];
function matchHeader(m,headers){const full=norm(m.n).replace(/\s/g,''),toks=norm(m.n).split(' ').filter(t=>t.length>1&&!GEN.includes(t));
 let best=-1,bs=0;headers.forEach((h,i)=>{const hn=norm(h);const hs=hn.replace(/\s/g,'');let sc=0;if(hs===full)sc=10;else if(toks.length&&toks.every(t=>hn.includes(t)))sc=5+toks.length;else if(!toks.length&&hs.includes(full))sc=4;if(sc>bs){bs=sc;best=i}});return best}
function viewSalesImport(){const t=S.sTbl;
 return `<div class="card"><h2>ورود اکسل فروش روزانه</h2><p class="muted">ردیف اول فایل عنوان ستون‌هاست: یک ستون تاریخ (شمسی یا تاریخ اکسل) و یک ستون برای هر روش تسویه و مرجوعی. روزهای تکراری بروزرسانی می‌شوند. <a href="#" id="sTpl">دانلود قالب آماده</a></p>
  <div class="fld"><label>انتخاب فایل (xlsx یا csv)</label><input type="file" id="siFile" accept=".xlsx,.xlsm,.csv,.tsv,.txt"></div><div id="siErr" class="hint" style="color:var(--bad)"></div>
  ${t?salesMapping(t):''}</div>`}
function salesMapping(t){const H=t.headers,opt=sel=>`<option value="-1">— ندارد —</option>`+H.map((h,i)=>`<option value="${i}" ${sel===i?'selected':''}>${esc(h)}</option>`).join('');
 const dc=H.findIndex(h=>/تاریخ|date|روز/i.test(h));const used=new Set([dc<0?0:dc]);
 const maps=S.salesMethods.map(m=>{const i=matchHeader(m,H);if(i>=0)used.add(i);return i});
 const rc=H.findIndex(h=>/مرجوع|return/i.test(h));if(rc>=0)used.add(rc);
 const others=H.map((h,i)=>i).filter(i=>!used.has(i)&&t.rows.some(r=>typeof r[i]==='number'));
 return `<div class="hint">${esc(t.name)} — ${fa(t.rows.length)} ردیف</div><div class="grid">
  <div class="fld"><label>ستون تاریخ</label><select id="siDate">${opt(dc<0?0:dc).replace('<option value="-1">— ندارد —</option>','')}</select></div>
  <div class="fld"><label>ستون مرجوعی</label><select id="siRet">${opt(rc)}</select></div>
  <div class="fld"><label>واحد مبالغ فایل</label><select id="siUnit"><option value="1">ریال</option><option value="10">تومان (×۱۰ به ریال)</option></select></div>
  ${S.salesMethods.map((m,j)=>`<div class="fld"><label>${esc(m.n)}</label><select data-mk="${esc(m.k)}">${opt(maps[j])}</select></div>`).join('')}</div>
  ${others.length?`<div class="hint">ستون‌های عددی شناخته‌نشده — برای افزودن به‌عنوان روش تسویه جدید، تیک بزنید:</div><div>${others.map(i=>`<label class="chk"><input type="checkbox" data-new="${i}"> ${esc(H[i])}</label>`).join('')}</div>`:''}
  <div class="row" style="margin-top:12px"><button class="btn" id="siGo">ورود فروش‌ها</button></div>`}
function bindSalesImport(){
 $('#sTpl').onclick=e=>{e.preventDefault();const hdr=['تاریخ'].concat(S.salesMethods.map(m=>m.n),['مرجوعی']);download('sales-template.csv','\ufeff'+hdr.join(',')+'\r\n'+[fmtD(todayJ())].concat(S.salesMethods.map(()=>0),[0]).join(',')+'\r\n')};
 const f=$('#siFile');f.onchange=async()=>{try{$('#siErr').textContent='';const file=f.files[0];if(!file)return;const t=await readTable(file);t.name=file.name;S.sTbl=t;render()}catch(e){$('#siErr').textContent=err(e)}};
 const go=$('#siGo');if(!go)return;
 go.onclick=async()=>{const t=S.sTbl,H=t.headers,dc=+$('#siDate').value,rc=+$('#siRet').value,unit=+$('#siUnit').value;
  const map={};$$('[data-mk]').forEach(s=>{if(+s.value>=0)map[s.dataset.mk]=+s.value});
  const added=[];$$('[data-new]').forEach(c=>{if(c.checked){const i=+c.dataset.new;const k='m'+Date.now().toString(36)+i;added.push({k,n:String(H[i]).trim(),g:'cash'});map[k]=i}});
  const agg=new Map();let bad=0;
  t.rows.forEach(r=>{const day=anyDateToStr(r[dc]);if(!day){bad++;return}let o=agg.get(day);if(!o){o={day,amounts:{},returns:0};agg.set(day,o)}
   Object.keys(map).forEach(k=>{const v=r[map[k]];const n=typeof v==='number'?v:toNum(v);if(n)o.amounts[k]=(o.amounts[k]||0)+n*unit});
   if(rc>=0){const v=r[rc];const n=typeof v==='number'?v:toNum(v);if(n)o.returns+=n*unit}});
  const rows=[...agg.values()];if(!rows.length)return note('هیچ ردیف معتبری با تاریخ شمسی پیدا نشد');
  if(!confirm(`${rows.length} روز وارد شود؟ روزهای تکراری بروزرسانی می‌شوند.${bad?`\n(${bad} ردیف بدون تاریخ معتبر نادیده گرفته شد)`:''}`))return;
  go.disabled=true;go.textContent='در حال ورود…';
  try{if(added.length){S.salesMethods=S.salesMethods.concat(added);await saveMethods()}
   for(let i=0;i<rows.length;i+=200)await sb('/rest/v1/ord_sales?on_conflict=day',{method:'POST',auth:true,body:rows.slice(i,i+200),prefer:'resolution=merge-duplicates,return=minimal'});
   S.sTbl=null;await loadSales();S.subs.sales='table';note('فروش‌ها وارد شد ✓');render()}catch(e){note('خطا: '+err(e));go.disabled=false;go.textContent='ورود فروش‌ها'}}}

/* ---- روش‌های تسویه ---- */
function viewSalesMethods(){return `<div class="card"><h2>روش‌های تسویه</h2><p class="muted">نام هر کارت‌خوان یا روش پرداخت را اینجا ویرایش یا اضافه کنید (مثلاً کارت‌خوان بانک دیگر). گروه برای نمودارها استفاده می‌شود.</p>
 ${S.salesMethods.map((m,i)=>`<div class="row" style="border-bottom:1px solid var(--line);padding:6px 0" data-i="${i}"><div class="fld" style="flex:2"><input data-f="n" value="${esc(m.n)}"></div><div class="fld"><select data-f="g">${Object.entries(SGROUP).map(([k,v])=>`<option value="${k}" ${m.g===k?'selected':''}>${v}</option>`).join('')}</select></div><button class="btn red sm" data-del="${i}">حذف</button></div>`).join('')}
 <form id="smf" class="row" style="margin-top:10px"><div class="fld" style="flex:2"><input id="sm_new" placeholder="نام روش جدید، مثلاً کارت‌خوان پاسارگاد"></div><div class="fld"><select id="sm_g">${Object.entries(SGROUP).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></div><button class="btn">＋ افزودن</button></form></div>`}
function bindSalesMethods(){
 $$('[data-i]').forEach(row=>{const i=+row.dataset.i;$$('[data-f]',row).forEach(e=>e.onchange=async()=>{S.salesMethods[i][e.dataset.f]=e.value.trim();try{await saveMethods();note('ذخیره شد ✓')}catch(x){note(err(x))}})});
 $$('[data-del]').forEach(b=>b.onclick=async()=>{if(!confirm('این روش حذف شود؟ (مبالغ ثبت‌شده قبلی در جمع ناخالص می‌مانند)'))return;S.salesMethods.splice(+b.dataset.del,1);try{await saveMethods();render()}catch(x){note(err(x))}});
 $('#smf').onsubmit=async e=>{e.preventDefault();const n=$('#sm_new').value.trim();if(!n)return;S.salesMethods.push({k:'m'+Date.now().toString(36),n,g:$('#sm_g').value});try{await saveMethods();render()}catch(x){note(err(x))}}}

/* ---- جدول فروش ---- */
const SPRE=[['t','امروز'],['3','۳ روز اخیر'],['7','۷ روز اخیر'],['15','۱۵ روز اخیر'],['30','۳۰ روز اخیر'],['mo','این ماه'],['pm','ماه قبل'],['yr','امسال']];
function sPreset(k){const t=todayJ(),tj=j2d(t.y,t.m,t.d);
 if(k==='t')return[fmtD(t),fmtD(t)];if(/^\d+$/.test(k))return[fmtD(d2j(tj-(+k-1))),fmtD(t)];
 if(k==='mo')return[fmtD({y:t.y,m:t.m,d:1}),fmtD({y:t.y,m:t.m,d:dim(t.y,t.m)})];
 if(k==='pm'){const y=t.m===1?t.y-1:t.y,m=t.m===1?12:t.m-1;return[fmtD({y,m,d:1}),fmtD({y,m,d:dim(y,m)})]}
 return[fmtD({y:t.y,m:1,d:1}),fmtD({y:t.y,m:12,d:dim(t.y,12)})]}
const sBar=id=>`<div class="chips" style="margin:6px 0">${SPRE.map(p=>`<button class="chip" data-sp="${id}:${p[0]}">${p[1]}</button>`).join('')}</div>`;
function bindSBar(set){$$('[data-sp]').forEach(b=>b.onclick=()=>{const [a,z]=sPreset(b.dataset.sp.split(':')[1]);set(a,z);render()})}
function salesInRange(a,b){const ak=keyOf(a),bk=keyOf(b);return S.sales.filter(r=>{const k=keyStr(r.day);return k!=null&&k>=ak&&k<=bk}).sort((x,y)=>keyStr(x.day)-keyStr(y.day))}
function viewSalesTable(){
 if(!S.sf){const r=sPreset('mo');S.sf=r[0];S.st=r[1]}
 const a=parseDate(S.sf),b=parseDate(S.st);const ok=a&&b&&keyOf(b)>=keyOf(a);const rows=ok?salesInRange(a,b):[];
 const ms=ordMethods(),keys=ms.map(m=>m.k);const tot={};let G=0,RT=0,INV=0,RN=0;
 rows.forEach(r=>{const c=saleCalc(r);G+=c.gross;RT+=c.ret;INV+=invOf(r)||0;RN+=retn(r)||0;Object.keys(r.amounts||{}).forEach(k=>tot[k]=(tot[k]||0)+(+r.amounts[k]||0))});
 return `<div class="card"><h2>جدول فروش روزانه (ریال)</h2>${sBar('t')}<div class="row"><div class="fld"><label>از تاریخ</label><input id="stF" value="${esc(S.sf)}" inputmode="numeric"></div><div class="fld"><label>تا تاریخ</label><input id="stT" value="${esc(S.st)}" inputmode="numeric"></div><button class="chip" id="stX">خروجی CSV</button></div>
  <div class="hint">${ok?fa(rows.length)+' روز دارای فروش · بازه دلخواه بدون محدودیت':'⚠ بازه نامعتبر'} · برای ویرایش روی ردیف بزنید</div>
  <div class="scroll"><table class="cgt"><tr><th>تاریخ</th><th>روز</th><th>جمع خالص</th><th>جمع ناخالص</th><th>تعداد فاکتور</th>${ms.map(m=>`<th>${esc(m.n)}</th>`).join('')}<th>تعداد مرجوعی</th><th>مبلغ مرجوعی</th><th>توضیحات</th><th>میانگین سبد</th></tr>
  <tr style="font-weight:700;background:var(--bg)"><td colspan="2">جمع بازه</td><td>${fa(G-RT)}</td><td>${fa(G)}</td><td>${fa(INV)}</td>${keys.map(k=>`<td>${fa(tot[k]||0)}</td>`).join('')}<td>${fa(RN)}</td><td>${fa(RT)}</td><td></td><td>${INV?fa(Math.round(G/INV)):'—'}</td></tr>
  ${rows.map(r=>{const c=saleCalc(r),d=parseDate(r.day);return `<tr data-day="${esc(r.day)}" class="${d&&weekday(d)==='جمعه'?'fri':''}" style="cursor:pointer"><td>${faTxt(r.day)}</td><td>${d?weekday(d):''}</td><td><b>${fa(c.net)}</b></td><td><b>${fa(c.gross)}</b></td><td>${invOf(r)?fa(invOf(r)):''}</td>${keys.map(k=>`<td>${r.amounts&&r.amounts[k]?fa(r.amounts[k]):''}</td>`).join('')}<td>${retn(r)?fa(retn(r)):''}</td><td>${c.ret?fa(c.ret):''}</td><td style="text-align:right;font-size:12px">${esc(r.note||'')}</td><td>${invOf(r)?fa(Math.round(c.gross/invOf(r))):''}</td></tr>`}).join('')}</table></div></div>`}
function bindSalesTable(){
 const up=()=>{S.sf=$('#stF').value;S.st=$('#stT').value;render()};['stF','stT'].forEach(id=>{const e=$('#'+id);e.onchange=up;e.onkeydown=ev=>{if(ev.key==='Enter')up()}});
 bindSBar((a,z)=>{S.sf=a;S.st=z});
 $$('tr[data-day]').forEach(tr=>tr.onclick=()=>{S.sd=tr.dataset.day;S.subs.sales='entry';render()});
 $('#stX').onclick=()=>{const a=parseDate(S.sf),b=parseDate(S.st);if(!a||!b)return;const rows=salesInRange(a,b).map(r=>{const c=saleCalc(r),o={day:r.day,inv:invOf(r)||0,retn:retn(r)||0,note:r.note||'',gross:c.gross,ret:c.ret,net:c.net,avg:invOf(r)?Math.round(c.gross/invOf(r)):0};ordMethods().forEach(m=>o[m.k]=(r.amounts||{})[m.k]||0);return o});
  download('sales.csv',csv(rows,[['day','تاریخ'],['net','جمع خالص'],['gross','جمع ناخالص'],['inv','تعداد فاکتور']].concat(ordMethods().map(m=>[m.k,m.n]),[['retn','تعداد مرجوعی'],['ret','مبلغ مرجوعی'],['note','توضیحات'],['avg','میانگین سبد']])))}}

/* ---- نمودارها ---- */
const abbrR=n=>n>=1e9?faTxt((n/1e9).toFixed(1))+' میلیارد':n>=1e6?faTxt(Math.round(n/1e6))+' میلیون':n>=1e3?faTxt(Math.round(n/1e3))+' هزار':faTxt(Math.round(n));
function gridSvg(W,H,L,R,T,B,mx){let s='';const ph=H-T-B;for(let i=0;i<=4;i++){const y=T+ph*(1-i/4);s+=`<line x1="${L}" x2="${W-R}" y1="${y}" y2="${y}" style="stroke:var(--line)"/><text x="${L-5}" y="${y+4}" text-anchor="end" font-size="10" style="fill:var(--muted)">${abbrR(mx*i/4)}</text>`}return s}
function chartStack(labels,series,lines,H=260){
 const W=700,L=74,R=8,T=12,B=44,n=Math.max(labels.length,1),bw=(W-L-R)/n,ph=H-T-B;
 const tot=labels.map((_,i)=>series.reduce((s,x)=>s+x.vals[i],0));const mx=Math.max(1,...tot,...(lines||[]).flatMap(l=>l.vals));
 let s=`<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;direction:ltr" role="img">`+gridSvg(W,H,L,R,T,B,mx);const step=Math.ceil(n/16);
 labels.forEach((lb,i)=>{const x=L+(n-1-i)*bw;let y=T+ph;series.forEach(se=>{const h=ph*se.vals[i]/mx;if(h<=0)return;y-=h;s+=`<rect x="${x+bw*.1}" y="${y}" width="${bw*.8}" height="${h}" style="fill:${se.color}"><title>${esc(lb)} — ${esc(se.name)}: ${fa(se.vals[i])}</title></rect>`});
  if(i%step===0)s+=`<text x="${x+bw/2}" y="${H-B+14}" text-anchor="middle" font-size="9" style="fill:var(--ink)">${esc(lb)}</text>`});
 (lines||[]).forEach(l=>{const pts=l.vals.map((v,i)=>`${L+(n-1-i)*bw+bw/2},${T+ph-ph*v/mx}`).join(' ');s+=`<polyline points="${pts}" fill="none" stroke="${l.color}" stroke-width="2.2"/>`});
 return s+'</svg>'}
function legend(items){return `<div class="hint">${items.map(x=>`<span style="color:${x.color}">■</span> ${esc(x.name)}`).join(' &nbsp; ')}</div>`}
function chartDonut(items){const tot=items.reduce((s,x)=>s+x.v,0)||1;let a0=-Math.PI/2,s=`<svg viewBox="0 0 200 200" style="width:200px;height:200px;direction:ltr"><g>`;
 items.forEach(x=>{const a1=a0+x.v/tot*Math.PI*2,large=a1-a0>Math.PI?1:0,R=90,r=52,c=Math.cos,sn=Math.sin;
  if(x.v/tot>0.9999)s+=`<circle cx="100" cy="100" r="${(R+r)/2}" fill="none" stroke="${x.color}" stroke-width="${R-r}"/>`;
  else s+=`<path d="M${100+R*c(a0)},${100+R*sn(a0)} A${R},${R} 0 ${large} 1 ${100+R*c(a1)},${100+R*sn(a1)} L${100+r*c(a1)},${100+r*sn(a1)} A${r},${r} 0 ${large} 0 ${100+r*c(a0)},${100+r*sn(a0)} Z" style="fill:${x.color}"><title>${esc(x.name)}: ${fa(x.v)}</title></path>`;a0=a1});
 return s+`</g></svg>`}
function bucketsOf(a,b,mode){
 const aj=j2d(a.y,a.m,a.d),bj=j2d(b.y,b.m,b.d),mp=new Map(),order=[];const byDay=new Map(S.sales.map(r=>[r.day,r]));
 for(let j=aj;j<=bj;j++){const d=d2j(j);let key,label;
  if(mode==='day'){key=fmtD(d);label=pad(d.m)+'/'+pad(d.d)}
  else if(mode==='month'){key=d.y+'/'+pad(d.m);label=MONTHS[d.m-1]+(d.y!==a.y?' '+String(d.y).slice(2):'')}
  else{const wd=(JC.wdJs(d.y,d.m,d.d)+1)%7,sj=j-wd,sd=d2j(sj);key='w'+sj;label=pad(sd.m)+'/'+pad(sd.d)}
  let o=mp.get(key);if(!o){o={label,gross:0,ret:0,net:0,days:0,byM:{},byG:{}};mp.set(key,o);order.push(o)}
  const r=byDay.get(fmtD(d));if(r){const c=saleCalc(r);o.gross+=c.gross;o.ret+=c.ret;o.net+=c.net;o.days++;Object.keys(r.amounts||{}).forEach(k=>{const v=+r.amounts[k]||0;o.byM[k]=(o.byM[k]||0)+v;const g=methodGroup(k);o.byG[g]=(o.byG[g]||0)+v})}}
 return order}
function viewSalesCharts(){
 if(!S.cf2){const r=sPreset('30');S.cf2=r[0];S.ct2=r[1]}
 const a=parseDate(S.cf2),b=parseDate(S.ct2);const ok=a&&b&&keyOf(b)>=keyOf(a);if(!ok)return `<div class="card"><h2>نمودارهای فروش</h2>${sBar('c')}<div class="row"><div class="fld"><label>از تاریخ</label><input id="scF" value="${esc(S.cf2)}"></div><div class="fld"><label>تا تاریخ</label><input id="scT" value="${esc(S.ct2)}"></div></div><div class="hint">⚠ بازه نامعتبر</div></div>`;
 const days=j2d(b.y,b.m,b.d)-j2d(a.y,a.m,a.d)+1;const mode=S.cmode||(days<=62?'day':days<=400?'week':'month');
 const B=bucketsOf(a,b,mode),rows=salesInRange(a,b);
 let G=0,RT=0;const byM={},byG={},wdS=[0,0,0,0,0,0,0],wdN=[0,0,0,0,0,0,0];let best=null,worst=null;
 rows.forEach(r=>{const c=saleCalc(r);G+=c.gross;RT+=c.ret;Object.keys(r.amounts||{}).forEach(k=>{const v=+r.amounts[k]||0;byM[k]=(byM[k]||0)+v;const g=methodGroup(k);byG[g]=(byG[g]||0)+v});
  const d=parseDate(r.day);if(d){const w=(JC.wdJs(d.y,d.m,d.d)+1)%7;wdS[w]+=c.net;wdN[w]++}if(!best||c.net>best.n)best={d:r.day,n:c.net};if(c.gross>0&&(!worst||c.net<worst.n))worst={d:r.day,n:c.net}});
 const net=G-RT,pa=d2j(j2d(a.y,a.m,a.d)-days),pb=d2j(j2d(a.y,a.m,a.d)-1);let pnet=0;salesInRange(pa,pb).forEach(r=>pnet+=saleCalc(r).net);const gr=pnet?((net-pnet)/pnet*100):null;
 const gKeys=Object.keys(SGROUP);const gItems=gKeys.map((k,i)=>({k,name:SGROUP[k],color:PAL[i],v:byG[k]||0})).filter(x=>x.v>0);
 const mItems=Object.keys(byM).map(k=>({name:methodName(k),v:byM[k]})).sort((x,y)=>y.v-x.v);
 let cum=0;const cumV=B.map(o=>cum+=o.net);
 const wdNames=['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه'];
 return `<div class="card"><h2>نمودارهای فروش</h2>${sBar('c')}<div class="row"><div class="fld"><label>از تاریخ</label><input id="scF" value="${esc(S.cf2)}" inputmode="numeric"></div><div class="fld"><label>تا تاریخ</label><input id="scT" value="${esc(S.ct2)}" inputmode="numeric"></div>
  <div class="fld" style="max-width:160px"><label>تجمیع</label><select id="scM">${[['day','روزانه'],['week','هفتگی'],['month','ماهانه']].map(x=>`<option value="${x[0]}" ${mode===x[0]?'selected':''}>${x[1]}</option>`).join('')}</select></div></div><div class="hint">${fa(days)} روز (بازه دلخواه بدون محدودیت) · ${fa(rows.length)} روز دارای فروش</div></div>
 <div class="card"><div class="mt"><div><small>جمع ناخالص</small><b>${fa(G)}</b></div><div class="badc"><small>مرجوعی (${faTxt(G?(RT/G*100).toFixed(1):0)}٪)</small><b>${fa(RT)}</b></div><div class="okc"><small>جمع خالص</small><b>${fa(net)}</b></div><div><small>میانگین خالص روزانه</small><b>${fa(rows.length?net/rows.length:0)}</b></div><div><small>بهترین روز</small><b>${best?faTxt(best.d.slice(5)):'—'}</b><small>${best?fa(best.n):''}</small></div><div><small>ضعیف‌ترین روز</small><b>${worst?faTxt(worst.d.slice(5)):'—'}</b><small>${worst?fa(worst.n):''}</small></div><div><small>رشد خالص نسبت به دوره قبل</small><b style="color:${gr==null?'inherit':gr>=0?'var(--ok)':'var(--bad)'}">${gr==null?'—':(gr>=0?'▲ ':'▼ ')+faTxt(Math.abs(gr).toFixed(1))+'٪'}</b></div></div></div>
 <div class="card"><h2>روند فروش (خالص و ناخالص)</h2>${legend([{name:'خالص',color:PAL[0]},{name:'ناخالص (خط)',color:'#E03131'}])}${chartStack(B.map(o=>o.label),[{name:'خالص',color:PAL[0],vals:B.map(o=>Math.max(o.net,0))}],[{name:'ناخالص',color:'#E03131',vals:B.map(o=>o.gross)}])}</div>
 <div class="grid2"><div class="card"><h2>سهم روش‌های تسویه</h2>${gItems.length?`<div class="row" style="align-items:center">${chartDonut(gItems)}<div style="flex:1;min-width:180px">${gItems.map(x=>`<div class="row" style="justify-content:space-between;margin:3px 0"><span><span style="color:${x.color}">■</span> ${esc(x.name)}</span><span>${fa(x.v)} <small class="muted">(${faTxt((x.v/(G||1)*100).toFixed(1))}٪)</small></span></div>`).join('')}</div></div>`:'<div class="muted">داده‌ای نیست</div>'}</div>
 <div class="card"><h2>فروش به تفکیک هر روش</h2>${mItems.length?mItems.map((x,i)=>`<div style="margin:5px 0"><div class="row" style="justify-content:space-between"><span>${esc(x.name)}</span><span>${fa(x.v)}</span></div><div class="bar"><i style="width:${x.v/(mItems[0].v||1)*100}%;background:${PAL[i%PAL.length]}"></i></div></div>`).join(''):'<div class="muted">داده‌ای نیست</div>'}</div></div>
 <div class="card"><h2>روند فروش به تفکیک گروه روش تسویه</h2>${legend(gKeys.map((k,i)=>({name:SGROUP[k],color:PAL[i]})))}${chartStack(B.map(o=>o.label),gKeys.map((k,i)=>({name:SGROUP[k],color:PAL[i],vals:B.map(o=>o.byG[k]||0)})))}</div>
 <div class="grid2"><div class="card"><h2>میانگین فروش خالص هر روز هفته</h2>${chartStack(wdNames,[{name:'میانگین خالص',color:PAL[2],vals:wdNames.map((_,i)=>wdN[i]?wdS[i]/wdN[i]:0)}])}</div>
 <div class="card"><h2>مرجوعی و فروش خالص تجمعی</h2>${legend([{name:'مرجوعی',color:'#E03131'},{name:'خالص تجمعی (خط)',color:PAL[1]}])}${chartStack(B.map(o=>o.label),[{name:'مرجوعی',color:'#E03131',vals:B.map(o=>o.ret)}],[{name:'خالص تجمعی',color:PAL[1],vals:cumV}])}</div></div>`}
function bindSalesCharts(){
 const up=()=>{S.cf2=$('#scF').value;S.ct2=$('#scT').value;render()};['scF','scT'].forEach(id=>{const e=$('#'+id);if(e){e.onchange=up;e.onkeydown=ev=>{if(ev.key==='Enter')up()}}});
 bindSBar((a,z)=>{S.cf2=a;S.ct2=z;S.cmode=null});const m=$('#scM');if(m)m.onchange=()=>{S.cmode=m.value;render()}}

/* ================= یادآوری‌ها، سود و مارژین، حساب شرکت‌ها، فیش حقوقی، پشتیبان‌ها، ثبت ورود/خروج پرسنل ================= */
function reminders(){
 const t=todayJ(),tk=keyOf(t),tj=j2d(t.y,t.m,t.d),k1=keyOf(d2j(tj+1)),k3=keyOf(d2j(tj+3)),L=[];
 const os=S.orders.filter(o=>!o._dup&&o.status==='در انتظار دریافت');
 const over=os.filter(o=>o._ship!=null&&o._ship<tk);if(over.length)L.push({c:'bad',t:`${fa(over.length)} سفارش معوق (تاریخ ارسال گذشته): ${fa(over.reduce((s,o)=>s+(o.amount||0),0))} ریال`});
 const soon=os.filter(o=>o._ship!=null&&o._ship>=tk&&o._ship<=k1);if(soon.length)L.push({c:'wait',t:`${fa(soon.length)} سفارش تا فردا باید دریافت شود: ${fa(soon.reduce((s,o)=>s+(o.amount||0),0))} ریال`});
 const ch=S.cheques.filter(c=>c._key!=null&&c._key>=tk&&c._key<=k3);if(ch.length)L.push({c:'bad',t:`${fa(ch.length)} چک تا ۳ روز آینده سررسید دارد: ${fa(ch.reduce((s,c)=>s+(c.amount||0),0))} ریال`});
 const unk=S.orders.filter(o=>!o._dup&&o.status==='نامشخص');if(unk.length)L.push({c:'unk',t:`${fa(unk.length)} سفارش با وضعیت «نامشخص» نیاز به بررسی دارد`});
 if(isMgr()||has('info')){const n=pendingN();if(n)L.push({c:'wait',t:`${fa(n)} درخواست اصلاح اطلاعات شرکت از ویزیتورها در انتظار بررسی است`})}
 return L}


async function enableNotify(){if(!('Notification' in window))return note('مرورگر شما اعلان را پشتیبانی نمی‌کند');
 const p=await Notification.requestPermission();if(p==='granted'){localStorage.setItem('ord_notify','1');note('اعلان فعال شد ✓');fireNotify(true);render()}else note('اجازه اعلان داده نشد')}



/* ---------- مالی: سود و مارژین ---------- */
const parseMargin=s=>{const m=/(-?\d+(?:\.\d+)?)/.exec(toEn(String(s==null?'':s)));return m?+m[1]:null};
function viewProfit(){
 if(!S.pf){const r=sPreset('mo');S.pf=r[0];S.pt=r[1]}if(!S.pg)S.pg='company';
 const a=parseDate(S.pf),b=parseDate(S.pt),ok=a&&b&&keyOf(b)>=keyOf(a);const m=new Map();let T={sales:0,known:0,profit:0,n:0};
 if(ok)S.orders.filter(o=>!o._dup&&o.status!=='کنسل شده'&&o._buy!=null&&o._buy>=keyOf(a)&&o._buy<=keyOf(b)).forEach(o=>{
  const nm=(S.pg==='company'?o.company:o.product)||'نامشخص',pct=parseMargin(o.margin),amt=o.amount||0;let r=m.get(nm);if(!r){r={name:nm,n:0,sales:0,known:0,profit:0};m.set(nm,r)}
  r.n++;r.sales+=amt;if(pct!=null){r.known+=amt;r.profit+=amt*pct/100}});
 const rows=[...m.values()].sort((x,y)=>y.profit-x.profit||y.sales-x.sales);rows.forEach(r=>{T.sales+=r.sales;T.known+=r.known;T.profit+=r.profit;T.n+=r.n});
 return `<div class="card"><h2>سود و مارژین (برآورد)</h2>${sBar('p')}<div class="row"><div class="fld"><label>از تاریخ (تاریخ خرید)</label><input id="pfF" value="${esc(S.pf)}" inputmode="numeric"></div><div class="fld"><label>تا تاریخ</label><input id="pfT" value="${esc(S.pt)}" inputmode="numeric"></div>
  <button class="chip ${S.pg==='company'?'on':''}" data-pg="company">به تفکیک شرکت</button><button class="chip ${S.pg==='product'?'on':''}" data-pg="product">به تفکیک کالا</button><button class="chip" id="pfX">خروجی CSV</button></div>
  <div class="hint">سود برآوردی = مبلغ سفارش × درصد «مارژین» ثبت‌شده در همان سفارش. سفارش‌های بدون مارژین در سود محاسبه نمی‌شوند. (مبالغ به ریال)</div>
  <div class="mt"><div><small>جمع فروش</small><b>${fa(T.sales)}</b></div><div><small>فروش دارای مارژین</small><b>${fa(T.known)}</b></div><div class="okc"><small>سود برآوردی</small><b>${fa(T.profit)}</b></div><div><small>مارژین موزون</small><b>${T.known?faTxt((T.profit/T.known*100).toFixed(1)):'—'}٪</b></div></div></div>
  <div class="card"><div class="scroll"><table><tr><th>${S.pg==='company'?'شرکت':'کالا'}</th><th>تعداد سفارش</th><th>جمع فروش</th><th>فروش دارای مارژین</th><th>مارژین موزون</th><th>سود برآوردی</th></tr>
  ${rows.map(r=>`<tr><td style="text-align:right">${esc(r.name)}</td><td>${fa(r.n)}</td><td>${fa(r.sales)}</td><td>${fa(r.known)}</td><td>${r.known?faTxt((r.profit/r.known*100).toFixed(1))+'٪':'—'}</td><td><b>${fa(r.profit)}</b></td></tr>`).join('')||'<tr><td colspan="6" class="muted">داده‌ای نیست</td></tr>'}</table></div></div>`}
function bindProfit(){
 const up=()=>{S.pf=$('#pfF').value;S.pt=$('#pfT').value;render()};['pfF','pfT'].forEach(id=>{const e=$('#'+id);e.onchange=up;e.onkeydown=ev=>{if(ev.key==='Enter')up()}});
 bindSBar((a,z)=>{S.pf=a;S.pt=z});$$('[data-pg]').forEach(b=>b.onclick=()=>{S.pg=b.dataset.pg;render()});
 $('#pfX').onclick=()=>{const rows=[...profitRows()];download('profit.csv',csv(rows,[['name','نام'],['n','تعداد سفارش'],['sales','جمع فروش'],['known','فروش دارای مارژین'],['profit','سود برآوردی']]))}}
function profitRows(){const a=parseDate(S.pf),b=parseDate(S.pt),m=new Map();if(!a||!b)return [];
 S.orders.filter(o=>!o._dup&&o.status!=='کنسل شده'&&o._buy!=null&&o._buy>=keyOf(a)&&o._buy<=keyOf(b)).forEach(o=>{const nm=(S.pg==='company'?o.company:o.product)||'نامشخص',pct=parseMargin(o.margin),amt=o.amount||0;let r=m.get(nm);if(!r){r={name:nm,n:0,sales:0,known:0,profit:0};m.set(nm,r)}r.n++;r.sales+=amt;if(pct!=null){r.known+=amt;r.profit+=amt*pct/100}});
 return m.values()}

/* ---------- مالی: حساب شرکت‌ها ---------- */







/* ---------- فیش حقوقی ---------- */
function slipHtml(p,y,m){const c=calcPay(p,y,m),R=c.R;const row=(a,b)=>`<tr><td style="text-align:right">${a}</td><td>${b}</td></tr>`;
 return `<div class="slip"><h2 style="text-align:center">فیش حقوقی — ${MONTHS[m-1]} ${faTxt(y)}</h2><table style="min-width:0"><tbody>${row('نام و نام خانوادگی','<b>'+esc(p.name)+'</b>')}${row('سمت',esc(p.position||'—'))}${row('نوع حقوق',PAYT[p.pay_type]||'')}${row('مبلغ پایه (ریال)',fa(p.base_amount))}
  ${row('روزهای حاضر',fa(R.present))}${row('ساعت کارکرد',hh(R.workMin))}${c.manual&&c.manual.agreed_amount!=null?row('حقوق ماهانه توافقی (ریال)',fa(c.manual.agreed_amount)):''}${c.manual&&c.manual.notes?row('توضیحات توافق',esc(c.manual.notes)):''}${row('اضافه‌کار (ساعت)',hh(R.otMin))}${row('کسر کار (ساعت)',hh(R.shortMin))}${row('غیبت و مرخصی بدون حقوق (روز)',fa(R.absent+R.unpaidLeave+R.unlogged))}
  ${row('حقوق پایه',fa(c.basePay))}${row('مبلغ اضافه‌کار',fa(c.otPay))}${row('کسر کم‌کاری','−'+fa(c.shortDed))}${row('مزایا و پاداش',fa(c.plus))}${row('مساعده و کسورات','−'+fa(c.minus))}${c.adj.map(a=>row(({bonus:'پاداش',allowance:'مزایا',advance:'مساعده',deduction:'کسورات'}[a.kind]||a.kind)+' · '+esc(a.note||''),(a.kind==='bonus'||a.kind==='allowance'?'+':'−')+fa(a.amount))).join('')}${c.manual&&c.manual.bonus?row('پاداش توافقی',fa(c.manual.bonus)):''}
  <tr style="font-weight:700;background:var(--bg)"><td style="text-align:right">خالص پرداختی (ریال)</td><td>${fa(c.net)}</td></tr></tbody></table><div class="row" style="justify-content:space-between;margin-top:30px"><span>امضای کارمند</span><span>امضای مدیر</span></div></div>`}
function openSlips(list){const mo=hrMonth();const m=modal(`<div class="noprint row" style="justify-content:space-between"><h2 style="margin:0">فیش حقوقی</h2><span class="row"><button class="btn" id="slP">چاپ</button><button class="btn sec" id="slC">بستن</button></span></div>${list.map(p=>slipHtml(p,mo.y,mo.m)).join('')}`);
 m.classList.add('print-target');$('#slC',m).onclick=()=>m.close();$('#slP',m).onclick=()=>window.print()}
function bindSlips(){$$('[data-slip]').forEach(b=>b.onclick=()=>openSlips([hrS().people.find(x=>x.id===b.dataset.slip)]));const a=$('#hpSlips');if(a)a.onclick=()=>openSlips(activePeople())}

/* ---------- پشتیبان‌های خودکار سرور ---------- */

/* ---------- ثبت ورود/خروج توسط خود پرسنل (لینک شخصی) ---------- */
const genCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>'abcdefghjkmnpqrstuvwxyz23456789'[b%31]).join('');
let punchState=null,punchBusy=false;
let PCODE='';const punchCode=()=>((new URLSearchParams(location.search).get('punch')||'')||PCODE).trim().toLowerCase();
async function punchCall(action){return sb('/rest/v1/rpc/hr_punch',{method:'POST',body:{p_code:punchCode(),p_action:action,p_day:fmtD(todayJ())}})}
async function punchLoad(){punchBusy=true;try{punchState=await punchCall('status')}catch(e){punchState={error:'لینک نامعتبر است یا این فرد غیرفعال شده است.'}}punchBusy=false;render()}
async function punchDo(action){if(punchBusy)return;punchBusy=true;render();
 try{punchState=await punchCall(action);punchState.msg=action==='in'?'ورود شما ثبت شد ✓':'خروج شما ثبت شد ✓'}catch(e){punchState=Object.assign(punchState||{},{error:'ثبت انجام نشد؛ اینترنت را بررسی کنید.'})}punchBusy=false;render()}
function punchView0(){
 if(!punchState&&!punchBusy)punchLoad();
 const s=punchState;if(!s)return '<section class="card ord-root" data-v="login"><p class="muted">در حال بارگذاری…</p></section>';
 if(s.error&&!s.name)return `<section class="card ord-root" data-v="login"><h2>ثبت ورود و خروج</h2><p class="err">${esc(s.error)}</p></section>`;
 return `<section class="card ord-root" data-v="login" style="text-align:center"><h2>سلام ${esc(s.name)}</h2><p class="muted">${weekday(todayJ())} ${faTxt(fmtD(todayJ()))}</p>
  <div class="mt"><div><small>ورود امروز</small><b>${s.time_in?faTxt(s.time_in):'—'}</b></div><div><small>خروج امروز</small><b>${s.time_out?faTxt(s.time_out):'—'}</b></div></div>
  ${s.msg?`<p class="cook" style="font-size:18px;margin:14px 0">${s.msg}</p>`:''}${s.error?`<p class="err">${esc(s.error)}</p>`:''}
  <div class="row" style="margin-top:16px;justify-content:center"><button class="btn" style="background:var(--ok);font-size:20px;padding:18px 34px" ${punchBusy?'disabled':''} onclick="ORD.punch('in')">ثبت ورود</button><button class="btn" style="background:var(--bad);font-size:20px;padding:18px 34px" ${punchBusy?'disabled':''} onclick="ORD.punch('out')">ثبت خروج</button></div>
  <p class="hint" style="margin-top:14px">ساعت ثبت‌شده، ساعت سرور است و قابل تغییر توسط شما نیست.</p></section>`}

const fixO=(t,x)=>{if(x&&t==='ord_orders'&&x.amount!=null)x.amount=+x.amount*10;return x};
const catAvail=()=>isMgr()||has('catalog')||has('catalog_edit');

/* ================= نسخه جدید: بازه‌ها، گزارش یکپارچه، یادآوری ۳ روزه، فیلترها، چک‌ها، حساب شرکت‌ها ================= */
function presetRange(k){const t=todayJ(),tj=j2d(t.y,t.m,t.d);
 if(k==='today')return[fmtD(t),fmtD(t)];
 if(k==='tom'){const d=d2j(tj+1);return[fmtD(d),fmtD(d)]}
 if(k==='year')return[fmtD(t),fmtD(d2j(tj+364))];
 return[fmtD(t),fmtD(d2j(tj+(+k)))]}

/* --- گزارش یکپارچه (روزانه + بازه) --- */
function reportV2(from,to){
 const os=S.orders.filter(o=>!o._dup),inR=k=>k!=null&&k>=from&&k<=to,tk=keyOf(todayJ());
 const R={cashShip:0,mixShip:0,chq:0,shipped:0,regN:0,regSum:0,over:0,overSum:0};STATUSES.forEach(s=>{R[s]={n:0,sum:0}});
 os.forEach(o=>{const a=o.amount||0;
  if(o.company&&inR(o._buy)){R.regN++;R.regSum+=a}
  if(o.company&&inR(o._ship)){R.shipped++;const s=R[o.status]?o.status:'نامشخص';R[s].n++;R[s].sum+=a;if(o.settle_type==='نقد'&&o.status!=='کنسل شده')R.cashShip+=a;else if(isMix(o))R.mixShip+=a}
  if(o.company&&o.status==='در انتظار دریافت'&&o._ship!=null&&o._ship<tk&&o._ship<=to){R.over++;R.overSum+=a}});
 S.cheques.forEach(c=>{if(inR(c._key))R.chq+=c.amount||0});
 R.days=j2d(...Object.values(keyToObj(to)))-j2d(...Object.values(keyToObj(from)))+1;return R}
function mtx2(R){const st=s=>R[s];const cell=(t,b,sub,cls)=>`<div class="${cls||''}"><small>${t}</small><b>${b}</b>${sub!=null?`<small>${sub}</small>`:''}</div>`;
 return `<div class="mt">
 ${cell('فاکتورهای نقدِ ارسالی (ریال)',fa(R.cashShip))}${cell('چک‌ها (ریال)',fa(R.chq))}${cell('تعداد بار ارسالی',fa(R.shipped))}${cell('تسویه متنوع (ریال)',fa(R.mixShip))}${cell('جمع نقد و چک (ریال)',fa(R.cashShip+R.chq),null,'okc')}
 ${cell('تعداد سفارش ثبت‌شده',fa(R.regN))}${cell('مبلغ سفارش ثبت‌شده (ریال)',fa(R.regSum))}
 ${cell('بار دریافت‌شده',fa(st('دریافت شده').n),fa(st('دریافت شده').sum),'okc')}${cell('بار در انتظار تحویل',fa(st('در انتظار دریافت').n),fa(st('در انتظار دریافت').sum))}
 ${cell('بار نامشخص',fa(st('نامشخص').n),fa(st('نامشخص').sum),'unkc')}${cell('بار کنسل‌شده',fa(st('کنسل شده').n),fa(st('کنسل شده').sum),'badc')}
 ${cell('بار معوق',fa(R.over),fa(R.overSum),'badc')}</div>`}
function dateDefaults(){if(!S.rf){const r=presetRange('today');S.rf=r[0];S.rt=r[1]}}




function avgCard(){ensureSales();if(!S.avf){const r=sPreset('30');S.avf=r[0];S.avt=r[1]}
 const a=parseDate(S.avf),b=parseDate(S.avt),ok=a&&b&&keyOf(b)>=keyOf(a);
 const head=`<div class="card"><h2>📊 میانگین‌های فروش</h2>${sBar('a')}<div class="row"><div class="fld"><label>از تاریخ</label><input id="avF" value="${esc(S.avf)}" inputmode="numeric"></div><div class="fld"><label>تا تاریخ</label><input id="avT" value="${esc(S.avt)}" inputmode="numeric"></div></div>`;
 if(!ok)return head+'<div class="hint">⚠ بازه نامعتبر</div></div>';
 if(S.salesFailed)return head+'<div class="hint">فروش بارگذاری نشد: '+esc(S.salesFailed)+'</div></div>';
 if(!S.salesLoaded)return head+'<div class="hint">در حال بارگذاری فروش…</div></div>';
 const rows=salesInRange(a,b),days=j2d(b.y,b.m,b.d)-j2d(a.y,a.m,a.d)+1,n=rows.length;let G=0,RT=0,INV=0;const by={};
 rows.forEach(r=>{const c=saleCalc(r);G+=c.gross;RT+=c.ret;INV+=invOf(r)||0;Object.keys(r.amounts||{}).forEach(k=>by[k]=(by[k]||0)+(+r.amounts[k]||0))});
 const net=G-RT,K=(l,v,sub)=>`<div><small>${l}</small><b>${v}</b>${sub?'<small>'+sub+'</small>':''}</div>`;
 const ml=Object.keys(by).filter(k=>by[k]>0).map(k=>({k,n:methodName(k),g:methodGroup(k),v:by[k]})).sort((x,y)=>(x.g==='pos'?0:1)-(y.g==='pos'?0:1)||y.v-x.v);
 const posSum=ml.filter(x=>x.g==='pos').reduce((s,x)=>s+x.v,0);
 return head+`<div class="hint">${fa(days)} روز · ${fa(n)} روز دارای فروش</div>${n?`<div class="mt">${K('میانگین فروش خالص روزانه',fa(Math.round(net/n)),'روزهای دارای فروش')}${K('میانگین ناخالص روزانه',fa(Math.round(G/n)))}${K('میانگین هر فاکتور',INV?fa(Math.round(G/INV)):'—','ناخالص ÷ تعداد فاکتور')}${K('میانگین فاکتور در روز',INV?fa(Math.round(INV/n)):'—')}</div>
  <div class="hint" style="margin-top:8px">میانگین هر روش پرداخت و بانک در روز (روزهای دارای فروش) — جمع کارت‌خوان‌ها: <b>${fa(Math.round(posSum/n))}</b></div>
  <div class="scroll"><table style="min-width:0"><tr><th>بانک / روش</th><th>جمع بازه</th><th>میانگین روزانه</th><th>سهم از ناخالص</th></tr>${ml.map(x=>`<tr><td style="text-align:right">${esc(x.n)}</td><td>${fa(x.v)}</td><td>${fa(Math.round(x.v/n))}</td><td>${G?faTxt((x.v/G*100).toFixed(1)):'—'}٪</td></tr>`).join('')}</table></div>`:'<div class="muted">در این بازه فروشی ثبت نشده است.</div>'}</div>`}
function viewReports(){
 dateDefaults();const a=parseDate(S.rf),b=parseDate(S.rt);const ok=a&&b&&keyOf(b)>=keyOf(a);const R=ok?reportV2(keyOf(a),keyOf(b)):null;const t=todayJ();
 let h=remindCard()+`<div class="card"><h2>گزارش (روزانه و بازه زمانی)</h2>${presetBar('r')}<div class="row"><div class="fld"><label>از تاریخ</label><input id="dFrom" value="${esc(S.rf)}" inputmode="numeric"></div><div class="fld"><label>تا تاریخ</label><input id="dTo" value="${esc(S.rt)}" inputmode="numeric"></div><button class="chip" id="dMonth">این ماه</button><button class="chip" id="dYear">امسال</button></div>
  <div class="hint">${ok?`از ${weekday(a)} ${faTxt(fmtD(a))} تا ${weekday(b)} ${faTxt(fmtD(b))} — ${fa(R.days)} روز · تاریخ‌ها را دلخواه وارد کنید (بدون محدودیت)`:'⚠ بازه نامعتبر'}</div>${R?mtx2(R)+statusBar(R):''}</div>`;
 if(ok){const ML=mixList(keyOf(a),keyOf(b));h+=`<div class="card"><h2>لیست تسویه متنوع در بازه — ${fa(ML.length)} مورد · ${fa(ML.reduce((s,o)=>s+(o.amount||0),0))} ریال</h2><div class="hint">سفارش‌هایی که نوع تسویه‌شان نقد یا چک نیست (باروک، رسید، نسیه، کارت‌خوان، سفته و…) بر اساس تاریخ ارسال</div>${mixTable(ML,100)}</div>`}
 const tk=keyOf(t),over=S.orders.filter(o=>!o._dup&&o.status==='در انتظار دریافت'&&o._ship!=null&&o._ship<tk).sort((x,y)=>x._ship-y._ship);
 h+=`<div class="grid2"><div class="card"><h2>بارهای معوق — ${fa(over.length)}</h2><div class="hint">تاریخ ارسال گذشته و هنوز دریافت نشده</div>${over.length?over.slice(0,12).map(o=>`<div class="row" style="justify-content:space-between;border-bottom:1px solid var(--line);padding:5px 0"><span><b>${esc(o.company)}</b> <span class="muted">${esc(o.product||'')}</span></span><span class="muted">${faTxt(o.ship_date||'')}</span><span>${fa(o.amount)}</span></div>`).join(''):'<div class="muted">موردی نیست ✓</div>'}${over.length>12?`<div class="hint">و ${fa(over.length-12)} مورد دیگر</div>`:''}</div>`;
 if(ok){const m=new Map();S.orders.filter(o=>!o._dup&&o._buy!=null&&o._buy>=keyOf(a)&&o._buy<=keyOf(b)).forEach(o=>{const k=o.visitor||'نامشخص';const r=m.get(k)||{n:0,s:0};r.n++;r.s+=o.amount||0;m.set(k,r)});
  const arr=[...m.entries()].sort((x,y)=>y[1].s-x[1].s).slice(0,10);
  h+=`<div class="card"><h2>عملکرد ویزیتورها در بازه</h2>${arr.length?`<table><tr><th>ویزیتور</th><th>تعداد سفارش</th><th>مبلغ (ریال)</th></tr>${arr.map(([k,v])=>`<tr><td>${esc(k)}</td><td>${fa(v.n)}</td><td>${fa(v.s)}</td></tr>`).join('')}</table>`:'<div class="muted">سفارشی در این بازه نیست</div>'}</div>`}
 return h+'</div>'+avgCard()}
function bindReports(){
 const avu=()=>{S.avf=$('#avF').value;S.avt=$('#avT').value;render()};['avF','avT'].forEach(id=>{const e=$('#'+id);if(e){e.onchange=avu;e.onkeydown=ev=>{if(ev.key==='Enter')avu()}}});bindSBar((a,z)=>{S.avf=a;S.avt=z});
 const rn=$('#rmNotify');if(rn)rn.onclick=enableNotify;
 const upd=()=>{S.rf=$('#dFrom').value;S.rt=$('#dTo').value;render()};
 ['dFrom','dTo'].forEach(id=>{const e=$('#'+id);e.onchange=upd;e.onkeydown=ev=>{if(ev.key==='Enter')upd()}});
 bindPresets((id,a,z)=>{S.rf=a;S.rt=z});
 $('#dMonth').onclick=()=>{const t=todayJ();S.rf=fmtD({y:t.y,m:t.m,d:1});S.rt=fmtD({y:t.y,m:t.m,d:dim(t.y,t.m)});render()};
 $('#dYear').onclick=()=>{const t=todayJ();S.rf=fmtD({y:t.y,m:1,d:1});S.rt=fmtD({y:t.y,m:12,d:dim(t.y,12)});render()}}

/* --- جدول روز به روز: نقد کل روز و چک کل روز --- */
function dailyRows(from,to){const rows=[];const a=j2d(...Object.values(keyToObj(from))),b=j2d(...Object.values(keyToObj(to)));
 const m=new Map();const os=S.orders.filter(o=>!o._dup);const blank=()=>({reg:0,ship:0,ok:0,bad:0,wait:0,unk:0,okSum:0,waitSum:0,cash:0,chq:0,mix:0});
 const g=k=>{let r=m.get(k);if(!r){r=blank();m.set(k,r)}return r};
 os.forEach(o=>{if(o._buy!=null&&o._buy>=from&&o._buy<=to&&(o.amount||0)>0)g(o._buy).reg++;
  if(o._ship!=null&&o._ship>=from&&o._ship<=to&&o.company){const r=g(o._ship);r.ship++;if(o.settle_type==='نقد'&&o.status!=='کنسل شده')r.cash+=o.amount||0;else if(isMix(o))r.mix+=o.amount||0;
   if(o.status==='دریافت شده'){r.ok++;r.okSum+=o.amount||0}else if(o.status==='کنسل شده')r.bad++;else if(o.status==='در انتظار دریافت'){r.wait++;r.waitSum+=o.amount||0}else r.unk++}});
 os.forEach(o=>{if(o._set!=null&&o._set>=from&&o._set<=to&&!o._dup&&o.company&&o.status!=='کنسل شده')g(o._set).cash+=o.amount||0});
 S.cheques.forEach(c=>{if(c._key!=null&&c._key>=from&&c._key<=to)g(c._key).chq+=c.amount||0});
 for(let j=a;j<=b;j++){const d=d2j(j),k=keyOf(d);rows.push(Object.assign({k,d,wd:weekday(d)},m.get(k)||blank()))}return rows}
function viewDaily(){
 dateDefaults();if(!S.tf)S.tf=S.rf;const a=parseDate(S.tf);if(!S.tt&&a)S.tt=fmtD({y:a.y,m:12,d:dim(a.y,12)});const b=parseDate(S.tt);
 let rows=[];if(a&&b&&keyOf(b)>=keyOf(a)&&j2d(b.y,b.m,b.d)-j2d(a.y,a.m,a.d)<=20000)rows=dailyRows(keyOf(a),keyOf(b));
 const sm=k=>rows.reduce((s,r)=>s+r[k],0);
 return `<div class="card"><h2>جدول روزبه‌روز</h2>${presetBar('d')}<div class="row"><div class="fld"><label>از تاریخ</label><input id="dtFrom" value="${esc(S.tf)}" inputmode="numeric"></div><div class="fld"><label>تا تاریخ</label><input id="dtTo" value="${esc(S.tt)}" inputmode="numeric"></div>
  <button class="chip" id="dtYear">تا پایان اسفند</button></div><div class="hint">${rows.length?fa(rows.length)+' روز':'⚠ بازه نامعتبر'} · نقد کل روز: فاکتورهای نقدِ ارسالی همان روز · چک کل روز: چک‌های همان تاریخ · <span class="amt-ok">&nbsp;زیر ۵۰۰م&nbsp;</span> <span class="amt-yellow">&nbsp;۵۰۰م تا ۱ میلیارد&nbsp;</span> <span class="amt-bad">&nbsp;۱ تا ۱٫۵ میلیارد&nbsp;</span> <span class="amt-brown">&nbsp;۱٫۵ تا ۲ میلیارد&nbsp;</span> <span class="amt-navy">&nbsp;بالای ۲ میلیارد&nbsp;</span></div>
 <div class="scroll"><table><tr><th>تاریخ</th><th>روز</th><th>سفارش ثبت‌شده</th><th>بار ارسالی</th><th>نقد کل روز</th><th>چک کل روز</th><th>تسویه متنوع</th><th>جمع نقد و چک</th><th>دریافت‌شده</th><th>کنسل</th><th>در انتظار</th><th>نامشخص</th><th>مبلغ دریافت‌شده</th></tr>
 <tr style="font-weight:700"><td colspan="2">جمع</td>${['reg','ship','cash','chq','mix'].map(k=>`<td>${fa(sm(k))}</td>`).join('')}<td>${fa(sm('cash')+sm('chq'))}</td>${['ok','bad','wait','unk','okSum'].map(k=>`<td>${fa(sm(k))}</td>`).join('')}</tr>
 ${rows.map(r=>`<tr class="${r.wd==='جمعه'?'fri':''}"><td>${faTxt(fmtD(r.d))}</td><td>${r.wd}</td><td>${fa(r.reg)}</td><td>${fa(r.ship)}</td><td>${fa(r.cash)}</td><td>${fa(r.chq)}</td><td>${r.mix?fa(r.mix):''}</td><td class="${sumTone(r.cash+r.chq)}"><b>${fa(r.cash+r.chq)}</b></td><td>${fa(r.ok)}</td><td>${fa(r.bad)}</td><td>${fa(r.wait)}</td><td>${fa(r.unk)}</td><td>${fa(r.okSum)}</td></tr>`).join('')}</table></div></div>`}

/* --- سفارش‌ها: فیلترهای تفکیک‌شده و مرتب‌سازی --- */
let _gmapN=-1,_gmap=null;
function groupMap(){if(_gmap&&_gmapN===S.companies.length)return _gmap;_gmapN=S.companies.length;_gmap=new Map();S.companies.forEach(c=>{const k=norm(c.name);if(!_gmap.has(k))_gmap.set(k,new Set());if(c.product_group)_gmap.get(k).add(c.product_group)});return _gmap}
function orderFilter(){const f=S.f,q=norm(f.q);const fa_=parseDate(f.from),ta=parseDate(f.to);const gm=f.group?groupMap():null;
 let a=S.orders.filter(o=>{
  if(f.st&&o.status!==f.st)return false;if(f.visitor&&(o.visitor||'')!==f.visitor)return false;
  if(f.company&&norm(o.company)!==norm(f.company))return false;
  if(gm){const s=gm.get(norm(o.company));if(!s||!s.has(f.group))return false}
  if(q&&!norm([o.company,o.product,o.visitor,o.phone,o.notes,o.row_no,o.settle_terms].join(' ')).includes(q))return false;
  const k=f.by==='buy'?o._buy:o._ship;if(fa_&&(k==null||k<keyOf(fa_)))return false;if(ta&&(k==null||k>keyOf(ta)))return false;return true});
 const sk=S.subs.orders==='table'&&S.osort?S.osort:null;
 if(sk){const val={row:o=>o.row_no||0,company:o=>norm(o.company),amount:o=>o.amount||0,buy:o=>o._buy||0,ship:o=>o._ship||0,status:o=>o.status||'',terms:o=>norm(o.settle_type)}[sk.c]||(o=>0);
  a=a.slice().sort((x,y)=>{const u=val(x),v=val(y);return (typeof u==='number'?u-v:String(u).localeCompare(String(v),'fa'))*sk.d||((y.row_no||0)-(x.row_no||0))})}
 else a=a.sort((x,y)=>((y._buy||0)-(x._buy||0))||((y.row_no||0)-(x.row_no||0)));
 return a}
function ordersTable(a){const lim=S.limit||100;const sum=a.filter(o=>!o._dup).reduce((s,o)=>s+(o.amount||0),0);const sk=S.osort||{c:'buy',d:-1};
 const th=(c,t)=>`<th data-os="${c}" style="cursor:pointer">${t}${sk.c===c?(sk.d>0?' ▲':' ▼'):''}</th>`;
 return `<div class="hint">${fa(a.length)} سفارش · جمع مبلغ: <b>${fa(sum)}</b> ریال — برای مرتب‌سازی روی عنوان ستون بزنید؛ برای ویرایش روی ردیف</div><div class="scroll"><table class="otbl"><tr>${th('row','ردیف')}${th('company','شرکت')}${th('amount','مبلغ (ریال)')}${th('terms','تسویه')}${th('buy','تاریخ سفارش')}${th('ship','تاریخ ارسال')}${th('status','وضعیت')}</tr>
 ${a.slice(0,lim).map(o=>`<tr class="st-${orderTone(o)}${o._dup?' dup':''}" data-id="${esc(o.id)}"><td>${faTxt(o.row_no||'')}</td><td style="text-align:right">${esc(o.company)}${retTag(o)}</td><td>${fa(o.amount)}</td><td>${esc(o.settle_type||'')}</td><td>${faTxt(o.buy_date||'—')}</td><td>${faTxt(o.ship_date||'—')}</td><td>${orderTone(o)==='bad'?'معوق · ':''}${esc(o.status||'')}</td></tr>`).join('')}</table></div>
 ${a.length>lim?`<div style="text-align:center;margin-top:10px"><button class="btn sec" id="more">نمایش بیشتر (${fa(a.length-lim)})</button></div>`:''}`}
function viewOrders(){const f=S.f;const vis=[...new Set(S.orders.map(o=>o.visitor).filter(Boolean))].sort();
 const cos=[...new Set(S.orders.map(o=>(o.company||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'fa'));
 const sel=(id,label,opts,cur)=>`<div class="fld"><label>${label}</label><select id="${id}"><option value="">همه</option>${opts.map(v=>`<option ${cur===v?'selected':''}>${esc(v)}</option>`).join('')}</select></div>`;
 return `<div class="card"><div class="row"><div class="fld" style="flex:2"><input id="oq" placeholder="جستجو: شرکت، محصول، ویزیتور، شماره…" value="${esc(f.q)}"></div>${isMgr()?'<button class="btn sec" id="ox">خروجی CSV</button>':''}</div>
 <div class="row">${sel('ocomp','نام شرکت',cos,f.company)}${sel('ogrp','گروه کالایی',pgList(),f.group)}${sel('ovis','ویزیتور',vis,f.visitor)}</div>
 <div class="hint" style="margin-top:8px">فیلتر ۱ — بر اساس شرایط تحویل</div><div class="chips"><button class="chip ${f.st===''?'on':''}" data-st="">همه</button>${STATUSES.map(s=>`<button class="chip ${f.st===s?'on':''}" data-st="${s}">${s}</button>`).join('')}</div>
 <div class="hint" style="margin-top:8px">فیلتر ۲ — بر اساس تاریخ</div>
 <div class="row"><div class="fld" style="max-width:150px"><label>تاریخ مبنا</label><select id="oby"><option value="buy" ${f.by==='buy'?'selected':''}>تاریخ خرید</option><option value="ship" ${f.by==='ship'?'selected':''}>تاریخ ارسال</option></select></div>
 <div class="fld"><label>از تاریخ</label><input id="ofrom" value="${esc(f.from)}" inputmode="numeric" placeholder="1405/08/01"></div><div class="fld"><label>تا تاریخ</label><input id="oto" value="${esc(f.to)}" inputmode="numeric"></div></div>
 <div class="chips" style="margin-top:6px">${PRESETS.map(p=>`<button class="chip" data-op="${p[0]}">${p[1]}</button>`).join('')}<button class="chip" data-op="clear">✕ پاک کردن تاریخ</button></div></div><div id="olist">${ordersList()}</div>`}
function bindOrders(){
 const f=S.f,ref=()=>{S.limit=0;bindList()};let t;
 $('#oq').oninput=e=>{f.q=e.target.value;clearTimeout(t);t=setTimeout(ref,200)};
 $$('[data-st]').forEach(b=>b.onclick=()=>{f.st=b.dataset.st;render()});
 $('#oby').onchange=e=>{f.by=e.target.value;ref()};$('#ofrom').onchange=e=>{f.from=e.target.value;ref()};$('#oto').onchange=e=>{f.to=e.target.value;ref()};
 $('#ovis').onchange=e=>{f.visitor=e.target.value;ref()};$('#ocomp').onchange=e=>{f.company=e.target.value;ref()};$('#ogrp').onchange=e=>{f.group=e.target.value;ref()};
 $$('[data-op]').forEach(b=>b.onclick=()=>{if(b.dataset.op==='clear'){f.from='';f.to=''}else{const r=presetRange(b.dataset.op);f.from=r[0];f.to=r[1]}render()});
 const ox=$('#ox');if(ox)ox.onclick=()=>exportOrders(orderFilter());bindList()}
function bindList(){
 const l=$('#olist');l.innerHTML=ordersList();const m=$('#more');if(m)m.onclick=()=>{S.limit=(S.limit||(S.subs.orders==='table'?100:60))+(S.subs.orders==='table'?100:60);bindList()};
 if(S.subs.orders==='table'){
  $$('[data-os]',l).forEach(th=>th.onclick=()=>{const c=th.dataset.os;S.osort=S.osort&&S.osort.c===c?{c,d:-S.osort.d}:{c,d:1};bindList()});
  $$('tr[data-id]',l).forEach(tr=>{const o=S.orders.find(x=>String(x.id)===tr.dataset.id);tr.style.cursor=canEdit(o)?'pointer':'default';tr.onclick=()=>{if(canEdit(o))openOrder(o);else note('این سفارش را فقط ثبت‌کننده یا مدیر ویرایش می‌کند')}});return}
 $$('.ord',l).forEach(el=>{const o=S.orders.find(x=>String(x.id)===el.dataset.id);$$('button',el).forEach(b=>b.onclick=()=>{
  if(b.dataset.a==='edit')openOrder(o);
  else if(b.dataset.a==='del'){if(confirm('این سفارش حذف شود؟'))DB.del('ord_orders',o.id).then(()=>{delOret(o.id);note('حذف شد');reload()}).catch(e=>note(err(e)))}
  else (canEdit(o)?DB.save('ord_orders',{id:o.id,status:b.dataset.s}):sb('/rest/v1/rpc/ord_set_status',{method:'POST',auth:true,body:{p_id:String(o.id),p_status:b.dataset.s}})).then(()=>{note('وضعیت: '+b.dataset.s);reload()}).catch(e=>note(err(e)))})})}

/* --- چک‌ها: گروه‌بندی بر اساس صاحب چک --- */
const chqBtns=p=>(p.st==='pending'?'<button class="btn sm" data-a="ok">وصول شد</button>':'')+'<button class="btn sec sm" data-a="edit">ویرایش</button><button class="btn red sm" data-a="del">حذف</button>';
const chqToolbar=()=>`<div class="row"><button class="btn sec sm" id="kclr">✔ وصول‌شده‌کردن چک‌های گذشته</button><button class="btn sec sm" id="kundo">↩ برگرداندن آخرین عملیات</button>${CHQ_TOOLS.bulk?'':'<button class="btn sec sm" id="kbulk">🧩 صاحب دسته‌ای</button>'}<button class="btn sec sm" id="kprint">🖨 چاپ</button>${CHQ_TOOLS.legacy?'':'<button class="btn sec sm" id="kleg">🧰 تعیین صاحب چک‌های قدیمی (یک‌بار)</button>'}</div>`;
function chqList(){const a=chqFiltered().map(chqPlain);const all=chqFiltered(true).map(chqPlain);const hid=all.length-a.length;
 const sIn=a.filter(c=>c.kind!=='out').reduce((s,c)=>s+(c.a||0),0),sOut=a.filter(c=>c.kind==='out').reduce((s,c)=>s+(c.a||0),0);
 return `<div class="hint" style="margin-bottom:6px">${fa(a.length)} چک · پرداختی: <b>${fa(sOut)}</b>${sIn?' · دریافتی: <b>'+fa(sIn)+'</b>':''} ریال${hid?' · '+fa(hid)+' چک وصول‌شده مخفی است':''} · <span style="color:var(--bad)">■</span> گذشته &nbsp; <span style="color:#fd7e14">■</span> تا ۱۰ روز &nbsp; <span style="color:#d9b800">■</span> تا ۲۰ روز</div>${cfGroupsHtml(a,chqBtns,p=>'data-id="'+esc(p.id)+'"')}`}
function viewCheques(){return `${cfDueBanner(chqAllP().filter(x=>x.main))}<div class="card"><div class="row"><div class="fld" style="flex:2"><input id="kq" placeholder="جستجو: صاحب، بانک، شرکت، تاریخ، صیاد، سریال…" value="${esc(S.cq)}"></div><button class="btn" id="kadd">＋ چک جدید</button></div>
 <div class="row"><button class="btn sec sm" id="kx">⬇ خروجی اکسل</button><button class="btn sec sm" id="kbank">🏦 بانک‌ها</button><button class="btn sec sm" id="kown">👤 صاحبان چک</button><button class="btn sec sm" id="ksum">📊 به تفکیک صاحب</button><button class="btn sec sm" id="ktrash">🗑 حذف‌شده‌ها</button></div>${chqToolbar()}
 ${presetBar('k')}<div class="chips"><button class="chip" id="kClear">✕ پاک کردن فیلترها</button></div>
 <div class="row"><div class="fld"><label>از تاریخ تسویه چک</label><input id="kf" value="${esc(S.cf)}" inputmode="numeric"></div><div class="fld"><label>تا تاریخ تسویه چک</label><input id="kt" value="${esc(S.ct)}" inputmode="numeric"></div></div>
 <div class="row"><div class="fld"><label>نوع</label><select id="kkind"><option value="">همه</option><option value="in" ${S.ck==='in'?'selected':''}>دریافتی</option><option value="out" ${S.ck==='out'?'selected':''}>پرداختی</option></select></div><div class="fld"><label>وضعیت</label><select id="kstat"><option value="">همه</option>${Object.entries(CF_ST).map(([k,x])=>`<option value="${k}" ${S.cst===k?'selected':''}>${x}</option>`).join('')}</select></div></div>
 <div class="row"><div class="fld"><label>بانک</label><input id="kb" list="dl_f_b" autocomplete="off" value="${esc(S.cb||'')}"></div><div class="fld"><label>نام صاحب چک</label><input id="ko" list="dl_f_o" autocomplete="off" value="${esc(S.co||'')}"></div></div>
 <div class="row"><div class="fld"><label>چک به نام / شرکت</label><input id="kc" list="dl_f_c" autocomplete="off" value="${esc(S.cc||'')}"></div><div class="fld"><label>شماره صیاد / سریال / سری</label><input id="ks" inputmode="numeric" value="${esc(S.cs||'')}"></div></div>
 <label class="muted"><input type="checkbox" id="kshc" ${S.showCl?'checked':''}> نمایش چک‌های وصول‌شده</label>${fLists()}</div>${cfFlow(chqAllP().filter(x=>x.main))}<div id="klist">${chqList()}</div>`}
function chqTrash(){const L=(S.chqAll||[]).filter(c=>c._del);
 const m=modal(`<h2>🗑 چک‌های حذف‌شده</h2>${L.length?`<div class="scroll" style="max-height:55vh"><table style="min-width:0"><tr><th>تسویه</th><th>به نام</th><th>مبلغ</th><th></th></tr>${L.map(c=>`<tr><td>${faTxt(c.cheque_date||'')}</td><td style="text-align:right">${esc(c.payee||c.company||'')}</td><td>${fa(c.amount)}</td><td style="white-space:nowrap"><button class="btn sm" data-r="${esc(c.id)}">بازگردانی</button> <button class="btn red sm" data-x="${esc(c.id)}">حذف نهایی</button></td></tr>`).join('')}</table></div>`:'<p class="muted">موردی نیست</p>'}<div class="row" style="margin-top:10px"><button class="btn sec" id="tr_c">بستن</button></div>`);
 $('#tr_c',m).onclick=()=>m.close();const get=el=>L.find(x=>String(x.id)===el);
 $$('[data-r]',m).forEach(b=>b.onclick=()=>{const c=get(b.dataset.r);DB.save('ord_cheques',{id:c.id,notes:buildNotes(notesOf(c),{ow:ownerOf(c),kind:c._kind,st:c._st})}).then(()=>{m.close();note('بازگردانی شد ✓');reload()}).catch(e=>note(err(e),4000))});
 $$('[data-x]',m).forEach(b=>b.onclick=()=>{const c=get(b.dataset.x);if(confirm('برای همیشه حذف شود؟'))DB.del('ord_cheques',c.id).then(()=>{m.close();note('حذف نهایی شد');reload()}).catch(e=>note(err(e),4000))})}
function bindKList(){const l=$('#klist');l.innerHTML=chqList();cfGroupsBind(l,bindKList);
 $$('.ord',l).forEach(el=>{const c=(S.chqAll||S.cheques).find(x=>String(x.id)===el.dataset.id);$$('button[data-a]',el).forEach(b=>b.onclick=()=>{const a=b.dataset.a;
  if(a==='edit')openCheque(c);
  else if(a==='ok')DB.save('ord_cheques',{id:c.id,notes:buildNotes(notesOf(c),{ow:ownerOf(c),kind:c._kind,st:'cleared'})}).then(()=>{note('وصول شد ✓');reload()}).catch(e=>note(err(e),4000));
  else if(confirm('این چک به «حذف‌شده‌ها» منتقل شود؟ (قابل بازگردانی است)'))DB.save('ord_cheques',{id:c.id,notes:buildNotes(notesOf(c),{ow:ownerOf(c),kind:c._kind,st:c._st,del:true})}).then(()=>{note('حذف شد (در حذف‌شده‌ها)');reload()}).catch(e=>note(err(e),4000))})})}
function bindChq(){let t;const lazy=()=>{clearTimeout(t);t=setTimeout(()=>{S.cgl={};bindKList()},200)};
 $('#kq').oninput=e=>{S.cq=e.target.value;lazy()};
 [['kb','cb'],['ko','co'],['kc','cc'],['ks','cs']].forEach(([i,k])=>{$('#'+i).oninput=e=>{S[k]=e.target.value;lazy()}});
 $('#kkind').onchange=e=>{S.ck=e.target.value;bindKList()};$('#kstat').onchange=e=>{S.cst=e.target.value;bindKList()};$('#kshc').onchange=e=>{S.showCl=e.target.checked;bindKList()};
 $('#kf').onchange=e=>{S.cf=e.target.value;bindKList()};$('#kt').onchange=e=>{S.ct=e.target.value;bindKList()};
 bindPresets((id,a,z)=>{S.cf=a;S.ct=z});$('#kClear').onclick=()=>{S.cf='';S.ct='';S.cq='';S.cb='';S.co='';S.cc='';S.cs='';S.ck='';S.cst='';render()};
 bankLoad().then(refreshLists);
 $('#kbank').onclick=()=>bankEdit();$('#kown').onclick=()=>ownerEdit();$('#ksum').onclick=()=>cfOwnerSum(chqFiltered(true).map(chqPlain));$('#ktrash').onclick=chqTrash;
 $('#kclr').onclick=chqClearOverdue;{const e=$('#kleg');if(e)e.onclick=chqLegacyOwners}$('#kundo').onclick=chqUndoClear;$('#kprint').onclick=()=>cfPrint(chqFiltered(true).map(chqPlain));
 {const e=$('#kbulk');if(e)e.onclick=()=>cfBulkOwner((S.chqAll||[]).filter(c=>!c._del).map(chqPlain),async(ids,ow)=>{const L=(S.chqAll||[]).filter(c=>ids.includes(String(c.id)));await chqSaveChunks(L,c=>({id:c.id,notes:buildNotes(notesOf(c),{ow,kind:c._kind,st:c._st})}));await reload()});}
 $('#kadd').onclick=()=>openCheque();$('#kx').onclick=()=>xfDlBlob('چک‌ها.xlsx',buildXlsx([{name:'چک‌ها',rows:chqPlainRows(chqFiltered(true).map(chqPlain))}]));bindKList()}

/* --- نمودار ماهانه نقد (آبی) و چک (نارنجی) --- */
function growthChart(rows){const W=660,H=270,L=70,R=8,T=14,B=34,bw=(W-L-R)/12,ph=H-T-B;const mx=Math.max(1,...rows.map(r=>Math.max(r.cash,r.chq)));
 let s=`<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;direction:ltr" role="img" aria-label="نمودار نقد و چک ماهانه">`;
 for(let i=0;i<=4;i++){const y=T+ph*(1-i/4);s+=`<line x1="${L}" x2="${W-R}" y1="${y}" y2="${y}" style="stroke:var(--line)"/><text x="${L-5}" y="${y+4}" text-anchor="end" font-size="10" style="fill:var(--muted)">${abbrR(mx*i/4)}</text>`}
 rows.forEach((r,i)=>{const x=L+(11-i)*bw,h1=ph*r.cash/mx,h2=ph*r.chq/mx;
  s+=`<rect x="${x+bw*.1}" y="${T+ph-h1}" width="${bw*.38}" height="${h1}" rx="3" style="fill:#1c7ed6"><title>${r.nm}: نقد ${fa(r.cash)} ریال</title></rect><rect x="${x+bw*.5}" y="${T+ph-h2}" width="${bw*.38}" height="${h2}" rx="3" style="fill:#fd7e14"><title>${r.nm}: چک ${fa(r.chq)} ریال</title></rect><text x="${x+bw/2}" y="${H-B+15}" text-anchor="middle" font-size="10" style="fill:var(--ink)">${r.nm}</text>`});
 return s+'</svg>'}
function viewGrowth(){const t=todayJ();const y=S.gy||t.y;const rows=monthRows(y);const tot=k=>rows.reduce((s,r)=>s+r[k],0);
 const gp=i=>{const p=rows[i-1];if(!p||!p.orders)return '—';const g=(rows[i].orders-p.orders)/p.orders*100;return `<span style="color:${g>=0?'var(--ok)':'var(--bad)'}">${g>=0?'▲':'▼'} ${faTxt(Math.abs(g).toFixed(0))}٪</span>`};
 return `<div class="card"><div class="row"><h2 style="margin:0">نمودار نقد و چک ماهانه — سال ${faTxt(y)}</h2><button class="chip" data-gy="${y-1}">◀ ${faTxt(y-1)}</button><button class="chip" data-gy="${y+1}">${faTxt(y+1)} ▶</button></div>
  <div class="hint"><span style="color:#1c7ed6">■</span> مبلغ نقد (فاکتورهای نقد، تاریخ خرید) &nbsp; <span style="color:#fd7e14">■</span> مبلغ چک (تاریخ چک) — مبالغ به ریال، ماه‌ها روی محور افقی</div>${growthChart(rows)}</div>
  <div class="card"><h2>جدول ماهانه و درصد رشد سفارش‌ها</h2><div class="scroll"><table><tr><th>ماه</th><th>تعداد سفارش</th><th>مبلغ سفارش</th><th>رشد نسبت به ماه قبل</th><th>نقدی</th><th>چک</th><th>تسویه متنوع</th></tr>
  ${rows.map((r,i)=>`<tr><td>${r.nm}</td><td>${fa(r.n)}</td><td>${fa(r.orders)}</td><td>${gp(i)}</td><td>${fa(r.cash)}</td><td>${fa(r.chq)}</td><td>${fa(r.mix)}</td></tr>`).join('')}
  <tr style="font-weight:700"><td>جمع سال</td><td>${fa(tot('n'))}</td><td>${fa(tot('orders'))}</td><td></td><td>${fa(tot('cash'))}</td><td>${fa(tot('chq'))}</td><td>${fa(tot('mix'))}</td></tr></table></div></div>`}

/* --- حساب شرکت‌ها: ستون‌های کامل و مرتب‌سازی --- */
const ACC_COLS=[['name','شرکت'],['total','مجموع خرید'],['n','تعداد سفارش'],['cash','خرید نقد'],['chk','خرید چک'],['rasid','خرید رسید'],['baruk','خرید باروک'],['chqPast','چک تا امروز (تسویه‌شده)'],['chqFuture','چک آینده (تسویه‌نشده)'],['unk','نامشخص'],['bal','مانده برآوردی']];
function accountRows(){const tk=keyOf(todayJ()),m=new Map();const get=name=>{const k=norm(name)||'نامشخص';let r=m.get(k);if(!r){r={name:name||'نامشخص',k,n:0,total:0,cash:0,chk:0,baruk:0,rasid:0,unk:0,cn:0,chqPast:0,chqFuture:0,orders:[],chq:[]};m.set(k,r)}return r};
 S.orders.filter(o=>!o._dup&&o.status!=='کنسل شده').forEach(o=>{const r=get(o.company),a=o.amount||0;r.n++;r.total+=a;const t=o.settle_type;if(t==='نقد')r.cash+=a;else if(t==='چک')r.chk+=a;else if(t==='باروک')r.baruk+=a;else if(t==='رسید')r.rasid+=a;else r.unk+=a;r.orders.push(o)});
 S.cheques.forEach(c=>{const r=get(c.company||c.payee),a=c.amount||0;r.cn++;if(c._key!=null&&c._key<=tk)r.chqPast+=a;else r.chqFuture+=a;r.chq.push(c)});
 return [...m.values()].map(r=>Object.assign(r,{bal:r.total-r.cash-r.chqPast-r.chqFuture}))}
function viewAccounts(){const q=norm(S.accQ||'');const sk=S.accSort||{c:'bal',d:-1};
 let rows=accountRows().filter(r=>!q||norm(r.name).includes(q));
 rows.sort((x,y)=>{const u=x[sk.c],v=y[sk.c];return (typeof u==='number'?u-v:String(u).localeCompare(String(v),'fa'))*sk.d});
 const T=k=>rows.reduce((s,r)=>s+r[k],0);const cell=(t,b,c)=>`<div class="${c||''}"><small>${t}</small><b>${fa(b)}</b></div>`;
 return `<div class="card"><h2>حساب شرکت‌ها (ریال)</h2><div class="row"><div class="fld" style="flex:2"><input id="acQ" placeholder="جستجوی شرکت…" value="${esc(S.accQ||'')}"></div><button class="chip" id="acX">خروجی CSV</button></div>
  <div class="hint">چک‌های تاریخ‌گذشته/امروز «تسویه‌شده» و چک‌های تاریخ آینده «تسویه‌نشده (چک آینده)» حساب می‌شوند (از بخش چک‌ها). مانده برآوردی = مبلغ کل خرید − خرید نقد − مجموع چک‌های ثبت‌شده برای شرکت (مثبت = هنوز بدهکار).</div>
  <div class="mt">${cell('تعداد سفارش',T('n'))}${cell('مبلغ کل خرید',T('total'))}${cell('خرید نقد',T('cash'))}${cell('خرید چک',T('chk'))}${cell('چک تا امروز',T('chqPast'))}${cell('چک آینده',T('chqFuture'))}${cell('باروک',T('baruk'))}${cell('رسید',T('rasid'))}${cell('نامشخص',T('unk'))}${cell('مانده برآوردی',T('bal'),'okc')}</div></div>
  <div class="card"><div class="scroll"><table><tr>${ACC_COLS.map(c=>`<th data-as="${c[0]}" style="cursor:pointer">${c[1]}${sk.c===c[0]?(sk.d>0?' ▲':' ▼'):''}</th>`).join('')}</tr>
  ${rows.map(r=>`<tr data-ac="${esc(r.k)}" style="cursor:pointer"><td style="text-align:right">${esc(r.name)}</td><td><b>${fa(r.total)}</b></td><td>${fa(r.n)}</td><td>${fa(r.cash)}</td><td>${fa(r.chk)}</td><td>${fa(r.rasid)}</td><td>${fa(r.baruk)}</td><td>${fa(r.chqPast)}</td><td>${fa(r.chqFuture)}</td><td>${fa(r.unk)}</td><td style="color:${r.bal>0?'var(--bad)':'var(--ok)'}"><b>${fa(r.bal)}</b></td></tr>`).join('')||'<tr><td colspan="11" class="muted">داده‌ای نیست</td></tr>'}</table></div></div>`}
function bindAccounts(){
 let t;$('#acQ').oninput=e=>{S.accQ=e.target.value;clearTimeout(t);t=setTimeout(()=>{const p=e.target.selectionStart;render();const i=$('#acQ');i.focus();i.setSelectionRange(p,p)},250)};
 $('#acX').onclick=()=>download('accounts.csv',csv(accountRows(),ACC_COLS));
 $$('[data-as]').forEach(th=>th.onclick=()=>{const c=th.dataset.as;S.accSort=S.accSort&&S.accSort.c===c?{c,d:-S.accSort.d}:{c,d:c==='name'?1:-1};render()});
 $$('tr[data-ac]').forEach(tr=>tr.onclick=()=>{const r=accountRows().find(x=>x.k===tr.dataset.ac);if(!r)return;
  const m=modal(`<h2>${esc(r.name)}</h2><div class="mt"><div><small>مبلغ کل خرید</small><b>${fa(r.total)}</b></div><div><small>چک‌ها</small><b>${fa(r.chqPast+r.chqFuture)}</b></div><div class="okc"><small>مانده برآوردی</small><b>${fa(r.bal)}</b></div></div>
   <h3>سفارش‌ها</h3><div class="scroll" style="max-height:25vh"><table><tr><th>تاریخ</th><th>محصول</th><th>مبلغ</th><th>تسویه</th><th>وضعیت</th></tr>${r.orders.sort((x,y)=>(y._buy||0)-(x._buy||0)).map(o=>`<tr><td>${faTxt(o.buy_date||'')}</td><td>${esc(o.product||'')}</td><td>${fa(o.amount)}</td><td>${esc(o.settle_type||'')}</td><td>${esc(o.status||'')}</td></tr>`).join('')}</table></div>
   <h3>چک‌ها</h3><div class="scroll" style="max-height:25vh"><table><tr><th>تاریخ تسویه چک</th><th>نام</th><th>مبلغ</th><th>وضعیت</th></tr>${r.chq.sort((x,y)=>(y._key||0)-(x._key||0)).map(c=>`<tr><td>${faTxt(c.cheque_date||'')}</td><td>${esc(c.payee||'')}</td><td>${fa(c.amount)}</td><td>${c._key!=null&&c._key<=keyOf(todayJ())?'تسویه‌شده':'آینده'}</td></tr>`).join('')||'<tr><td colspan="4" class="muted">چکی نیست</td></tr>'}</table></div>
   <div class="row" style="margin-top:10px"><button class="btn sec" id="acc">بستن</button></div>`);$('#acc',m).onclick=()=>m.close()})}

/* --- فیش حقوقی داخل بخش حقوق --- */
function viewHrSlipSys(){const m=hrMonth(),ppl=activePeople(),pid=S.hslp||'';const list=pid?ppl.filter(p=>p.id===pid):ppl;
 return `<div class="card"><h2>فیش حقوقی — ${MONTHS[m.m-1]} ${faTxt(m.y)}</h2>${monthBar()}<div class="row"><div class="fld"><label>نمایش فیش</label><select id="hlP"><option value="">همه نفرات</option>${ppl.map(x=>`<option value="${esc(x.id)}" ${x.id===pid?'selected':''}>${esc(x.name)}</option>`).join('')}</select></div><button class="btn" id="hlPrint">چاپ</button></div></div>
 <div class="print-area">${list.map(p=>`<div class="card">${slipHtml(p,m.y,m.m)}</div>`).join('')||'<div class="muted">نفری ثبت نشده</div>'}</div>`}
function bindHrSlipSys(){bindMonthBar();$('#hlP').onchange=e=>{S.hslp=e.target.value;render()};$('#hlPrint').onclick=()=>{const html=$('.print-area').innerHTML;const m=modal(`<div class="noprint row" style="justify-content:space-between"><h2 style="margin:0">چاپ فیش‌ها</h2><span class="row"><button class="btn" id="pp">چاپ</button><button class="btn sec" id="pc">بستن</button></span></div>${html}`);m.classList.add('print-target');$('#pc',m).onclick=()=>m.close();$('#pp',m).onclick=()=>window.print()}}

/* --- درخواست‌ها: ادغام با شرکت (و گروه کالایی) موجود --- */
function findCompanyFor(x){const rows=S.companies.filter(c=>norm(c.name)===norm(x.company_name));if(!rows.length)return null;
 const g=norm((x.data||{}).product_group||'');if(!g)return rows[0];
 return rows.find(c=>norm(c.product_group||'')===g)||rows.find(c=>!c.product_group)||null}
function mergedFor(x){const d=x.data||{};const ex=findCompanyFor(x);const mg=Object.assign({},ex||{});mg.name=ex?ex.name:x.company_name;
 SUBM_F.forEach(k=>{if(d[k]!=null&&String(d[k]).trim()!=='')mg[k]=String(d[k]).trim()});return{ex,mg}}

/* --- گروه‌های کالایی --- */
function viewGroups(){
 return `<div class="card"><h2>گروه‌های کالایی</h2><p class="muted">گروه‌های ثابت زیر در فرم ویزیتور و دیتابیس شرکت‌ها استفاده می‌شوند. در صورت نیاز گروه جدید اضافه کنید.</p>
 <table style="min-width:0"><tr><th>گروه</th><th>کد</th><th></th></tr>${PG_DEFAULT.map(g=>`<tr><td style="text-align:right">${esc(g.name)}</td><td>${g.code?faTxt(g.code):''}</td><td class="muted">ثابت</td></tr>`).join('')}
 ${PG_EXTRA.map((g,i)=>`<tr><td style="text-align:right">${esc(g.name)}</td><td>${g.code?faTxt(g.code):''}</td><td><button class="btn red sm" data-gdel="${i}">حذف</button></td></tr>`).join('')}</table>
 <form id="gf" class="row" style="margin-top:12px"><div class="fld" style="flex:2"><input id="g_name" placeholder="نام گروه جدید"></div><div class="fld"><input id="g_code" placeholder="کد (اختیاری)" inputmode="numeric"></div><button class="btn">＋ افزودن</button></form></div>`}
async function saveGroups(){await sb('/rest/v1/ord_meta?on_conflict=key',{method:'POST',auth:true,body:{key:'product_groups',value:PG_EXTRA},prefer:'resolution=merge-duplicates,return=minimal'})}
function bindGroups(){
 $('#gf').onsubmit=async e=>{e.preventDefault();const n=$('#g_name').value.trim();if(!n)return;if(pgList().includes(n))return note('این گروه قبلاً هست');
  PG_EXTRA.push({name:n,code:toNum($('#g_code').value)||undefined});try{await saveGroups();note('اضافه شد ✓');render()}catch(x){PG_EXTRA.pop();note('خطا: '+err(x))}};
 $$('[data-gdel]').forEach(b=>b.onclick=async()=>{if(!confirm('این گروه حذف شود؟'))return;const i=+b.dataset.gdel,g=PG_EXTRA.splice(i,1)[0];try{await saveGroups();render()}catch(x){PG_EXTRA.splice(i,0,g);note(err(x))}})}
const groupSelect=(id,label,val)=>`<div class="fld"><label for="${id}">${label}</label><select id="${id}">${pgOptions(val)}</select></div>`;
function bindDaily(){
 const upd=()=>{S.tf=$('#dtFrom').value;S.tt=$('#dtTo').value;render()};
 ['dtFrom','dtTo'].forEach(id=>{const e=$('#'+id);e.onchange=upd;e.onkeydown=ev=>{if(ev.key==='Enter')upd()}});
 bindPresets((id,a,z)=>{S.tf=a;S.tt=z});
 $('#dtYear').onclick=()=>{const a=parseDate($('#dtFrom').value);if(a){S.tf=$('#dtFrom').value;S.tt=fmtD({y:a.y,m:12,d:dim(a.y,12)});render()}}}

/* ================= کالا و موجودی: مطابق اکسل (عنوان‌ها همان است)، ویرایش، عکس، ستون‌ها ================= */
const NUMCOL=/قیمت|مبلغ|price|موجودی|انبار|stock|تعداد|qty|مقدار|فروش|خرید|سود|میانگین|ضایعات/i;
const IMGCOL=/عکس|تصویر|image|img|photo/i;
const catImgCol=()=>S.cat.cols.find(c=>IMGCOL.test(c))||'';
const isImgUrl=v=>typeof v==='string'&&/^(https?:\/\/|data:image\/)/i.test(v.trim());
const visCols=()=>{virtCols();return S.cat.cols.filter(c=>!(S.catHidden||[]).includes(c)&&((isMgr()||has('buyprice')||!isBuyCol(c))))};
const _sc=new WeakMap();
const rowS=r=>{let s=_sc.get(r);if(s==null){s=norm(S.cat.cols.map(c=>r[c]).join(' '));_sc.set(r,s)}return s};
function catCell(c,v){if(v==null||v==='')return '';
 if(IMGCOL.test(c))return isImgUrl(v)?`<img class="cimg" src="${esc(v)}" loading="lazy" alt="">`:esc(v);
 if(typeof v==='number'&&NUMCOL.test(c))return Number.isInteger(v)?fmtNum(v):faTxt(String(v));
 return esc(v)}
S.catHidden=(()=>{try{return JSON.parse(localStorage.getItem('ord_cat_hidden')||'[]')}catch(e){return []}})();
async function loadCat(){
 const cached=await IDB.get('catalog');
 if(cached&&!S.cat.rows.length&&cached.rows&&cached.rows.length){S.cat=cached;S.catLoaded=true;render()}
 try{const meta=await sb('/rest/v1/ord_meta?key=eq.catalog&select=*',{auth:true});const m=meta&&meta[0]?meta[0].value:null;
  if(!m){S.cat={cols:[],rows:[],meta:null}}
  else if(cached&&cached.meta&&cached.meta.batch===m.batch&&cached.rows&&cached.rows.length&&cached.rows[0].__id){S.cat=cached}
  else{const all=await DB.all('ord_catalog');S.cat={cols:m.columns||[],rows:all.map(r=>Object.assign({},r.data,{__id:r.id})),meta:m};await IDB.set('catalog',S.cat)}
  S.catOffline=false;S.catLoaded=true}
 catch(e){if(cached&&cached.rows){S.cat=cached;S.catOffline=true;S.catLoaded=true}else throw e}}
function catFiltered(){
 const f=S.catF,q=norm(S.catQ),cols=S.cat.cols;let a=S.cat.rows.filter(r=>{
  if(q&&!rowS(r).includes(q))return false;
  for(const c of Object.keys(f)){if(f[c]&&!matchCell(r[c],f[c]))return false}return true});
 if(S.catSort){const {c,d}=S.catSort;a=a.slice().sort((x,y)=>{const u=x[c],v=y[c];const nu=typeof u==='number'&&typeof v==='number';return (nu?u-v:String(u==null?'':u).localeCompare(String(v==null?'':v),'fa'))*d})}
 return a}
function viewCatalog(){
 const cols=S.cat.cols,m=S.cat.meta;
 if(!cols.length)return `<div class="card"><h2>کالا و موجودی</h2><p class="muted">هنوز فایلی وارد نشده است.${catEdit()?' از زیرتب «ورود اکسل» فایل کالا و موجودی را وارد کنید.':' مدیر باید فایل کالا را وارد کند.'}</p></div>`;
 return `<div class="card"><div class="row"><div class="fld" style="flex:2"><input id="cgq" placeholder="جستجو در همه ستون‌ها (نام، کد، بارکد…)" value="${esc(S.catQ)}"></div><button class="chip" id="cgClear">پاک کردن فیلترها</button><button class="chip" id="cgCols">ستون‌ها</button><button class="chip" id="cgX">خروجی CSV</button>${isMgr()?'':''}${catEdit()||role==='clerk'?'<button class="chip" id="cgWs">ضایعات از لیست مرجوعی</button>':''}${catEdit()?'<button class="chip" id="cgIx">خروجی برای لینک تصویر</button><button class="chip" id="cgIi">ورود لینک تصویر</button>':''}${catEdit()?'<button class="btn" id="cgAdd">＋ کالای جدید</button>':''}</div>
  <div class="hint"><span id="cgCount"></span> · آخرین بروزرسانی با اکسل: ${m&&m.updated_at?fmtTs(m.updated_at):'—'}${m&&m.filename?' ('+esc(m.filename)+')':''}${S.catOffline?' · <b style="color:var(--bad)">حالت آفلاین: نسخه ذخیره‌شده در دستگاه</b>':' · نسخه برای استفاده آفلاین در دستگاه ذخیره می‌شود'}</div>
  <div class="hint">در ردیف زیر عنوان ستون‌ها هر ستون را جداگانه فیلتر کنید؛ برای ستون‌های عددی <b>&gt;100</b>، <b>&lt;=50</b> یا <b>10-20</b> هم کار می‌کند. روی عنوان بزنید تا مرتب شود. ${catEdit()?'برای اصلاح، دکمه ✎ ابتدای ردیف را بزنید.':''}</div></div><div id="cgbox"></div>`}
function drawCatalog(){
 const cols=visCols(),a=catFiltered(),lim=S.catLimit,ed=catEdit()||role==='clerk';
 $('#cgCount').textContent=fa(a.length)+' کالا از '+fa(S.cat.rows.length);
 $('#cgbox').innerHTML=`<div class="scroll"><table class="cgt"><tr>${ed?'<th></th>':''}${cols.map(c=>`<th data-sort="${esc(c)}" style="cursor:pointer">${esc(c)}${S.catSort&&S.catSort.c===c?(S.catSort.d>0?' ▲':' ▼'):''}</th>`).join('')}</tr>
  <tr class="flt">${ed?'<td></td>':''}${cols.map(c=>`<td>${IMGCOL.test(c)?'':`<input data-fc="${esc(c)}" value="${esc(S.catF[c]||'')}" placeholder="فیلتر" style="min-width:80px;padding:4px 6px;min-height:32px">`}</td>`).join('')}</tr>
  ${a.slice(0,lim).map(r=>`<tr>${ed?`<td><button class="btn sec sm" data-ce="${esc(r.__id||'')}">✎</button></td>`:''}${cols.map(c=>`<td>${catCell(c,r[c])}</td>`).join('')}</tr>`).join('')}</table></div>${a.length>lim?`<div style="text-align:center;margin-top:10px"><button class="btn sec" id="cgMore">نمایش بیشتر (${fa(a.length-lim)})</button></div>`:''}`;
 $$('[data-sort]').forEach(th=>th.onclick=()=>{const c=th.dataset.sort;S.catSort=S.catSort&&S.catSort.c===c?{c,d:-S.catSort.d}:{c,d:1};drawCatalog()});
 let t;$$('[data-fc]').forEach(i=>i.oninput=()=>{S.catF[i.dataset.fc]=i.value;clearTimeout(t);t=setTimeout(()=>{S.catLimit=100;const pos=i.selectionStart,c=i.dataset.fc;drawCatalog();const n=$(`[data-fc="${c}"]`);if(n){n.focus();n.setSelectionRange(pos,pos)}},250)});
 $$('[data-ce]').forEach(b=>b.onclick=()=>openCatRow(S.cat.rows.find(r=>r.__id===b.dataset.ce)));
 $$('img.cimg',$('#cgbox')).forEach(im=>im.onclick=()=>{const m=modal(`<div style="text-align:center"><img src="${esc(im.src)}" style="max-width:100%;max-height:70vh"></div><div class="row" style="margin-top:10px"><button class="btn sec" id="imc">بستن</button></div>`);$('#imc',m).onclick=()=>m.close()});
 const mb=$('#cgMore');if(mb)mb.onclick=()=>{S.catLimit+=200;drawCatalog()}}
function bindCatalog(){
 if(!S.cat.cols.length)return;let t;
 $('#cgq').oninput=e=>{S.catQ=e.target.value;clearTimeout(t);t=setTimeout(()=>{S.catLimit=100;drawCatalog()},200)};
 $('#cgClear').onclick=()=>{S.catQ='';S.catF={};S.catSort=null;render()};
 $('#cgX').onclick=()=>download('catalog.csv',csv(catFiltered(),visCols().map(c=>[c,c])));
 $('#cgCols').onclick=()=>{const m=modal(`<h2>ستون‌های قابل نمایش</h2><div>${S.cat.cols.map(c=>`<label class="chk" style="display:flex"><input type="checkbox" data-cc="${esc(c)}" ${(S.catHidden||[]).includes(c)?'':'checked'}> ${esc(c)}</label>`).join('')}</div><div class="row" style="margin-top:12px"><button class="btn" id="ccs">اعمال</button><button class="btn sec" id="ccc">بستن</button></div>`);
  $('#ccc',m).onclick=()=>m.close();$('#ccs',m).onclick=()=>{S.catHidden=$$('[data-cc]',m).filter(x=>!x.checked).map(x=>x.dataset.cc);localStorage.setItem('ord_cat_hidden',JSON.stringify(S.catHidden));m.close();render()}};
 const ad=$('#cgAdd');if(ad)ad.onclick=()=>openCatRow(null);bindWasteSync();bindImgTools();drawCatalog()}
/* ---- ویرایش یک کالا + عکس (لینک یا آپلود) ---- */
async function uploadCatImage(file,folder,max0,q0){
 const img=await new Promise((res,rej)=>{const u=URL.createObjectURL(file),i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(new Error('فایل تصویر معتبر نیست'));i.src=u});
 const max=max0||700,sc=Math.min(1,max/Math.max(img.width,img.height)),cv=document.createElement('canvas');cv.width=Math.round(img.width*sc);cv.height=Math.round(img.height*sc);cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);
 const blob=await new Promise(r=>cv.toBlob(r,'image/jpeg',q0||0.82));const path=(folder||'catalog')+'/'+Date.now().toString(36)+Math.random().toString(36).slice(2,7)+'.jpg';
 const res=await fetch(`${SB_URL}/storage/v1/object/ord-images/${path}`,{method:'POST',headers:{apikey:SB_KEY,Authorization:'Bearer '+session.access_token,'Content-Type':'image/jpeg'},body:blob});
 if(!res.ok)throw new Error('آپلود عکس انجام نشد؛ اسکریپت SQL (بخش ذخیره‌سازی عکس) را اجرا کنید.');
 return `${SB_URL}/storage/v1/object/public/ord-images/${path}`}
function openCatRow(row){
 virtCols();const own=catEdit(),isNew=!row,cols=S.cat.cols,ic=catImgCol();const v=Object.assign({},row||{});const lk=c=>(!isNew&&c===catCodeCol())?'disabled':(own||STOCK_RE.test(c)?'':'disabled');
 const m=modal(`<h2>${isNew?'کالای جدید':'اصلاح کالا'}</h2><form id="crf" autocomplete="off"><div class="row">${cols.filter(c=>c!==ic&&((isMgr()||has('buyprice')||!isBuyCol(c)))).map(c=>input('ce_'+cols.indexOf(c),esc(c),v[c]==null?'':v[c],lk(c))).join('')}</div>
  ${ic?`<h3>عکس کالا</h3><div class="row" style="align-items:flex-start"><div class="fld" style="flex:2"><label>لینک عکس (از سایت دیگر)</label><input id="ce_img" dir="ltr" value="${esc(v[ic]||'')}" placeholder="https://…"><div class="row" style="margin:6px 0"><button type="button" class="btn sec sm" data-is="digikala">🔎 دیجی‌کالا</button><button type="button" class="btn sec sm" data-is="torob">🔎 ترب</button><button type="button" class="btn sec sm" data-is="okala">🔎 اوکالا</button></div><label style="margin-top:8px">یا آپلود عکس</label><input type="file" id="ce_file" accept="image/*"></div><div style="min-width:110px;text-align:center"><img id="ce_prev" class="cimg" style="width:100px;height:100px;object-fit:contain;background:var(--bg);border-radius:8px" src="${isImgUrl(v[ic])?esc(v[ic]):''}" alt=""></div></div>`:''}
  <div class="row" style="margin-top:12px"><button class="btn" id="cr_s">ذخیره</button>${isNew||!own?'':'<button type="button" class="btn red" id="cr_d">حذف کالا</button>'}<button type="button" class="btn sec" id="cr_c">انصراف</button></div></form>`);
 $('#cr_c',m).onclick=()=>m.close();
 const prev=()=>{const u=($('#ce_img',m)||{}).value||'';const p=$('#ce_prev',m);if(p)p.src=isImgUrl(u)?u:''};const ei=$('#ce_img',m);if(ei)ei.oninput=prev;$$('[data-is]',m).forEach(b=>b.onclick=()=>{const nc=catNameCol(),el=$('#ce_'+cols.indexOf(nc),m);imgSearch(b.dataset.is,(el?el.value:'')||v[nc]||'')});
 const ef=$('#ce_file',m);if(ef)ef.onchange=async()=>{if(!ef.files[0])return;try{note('در حال آپلود عکس…');const u=await uploadCatImage(ef.files[0]);ei.value=u;prev();note('عکس آپلود شد ✓')}catch(e){note(err(e))}};
 const del=$('#cr_d',m);if(del)del.onclick=async()=>{if(!confirm('این کالا حذف شود؟'))return;try{await sb(`/rest/v1/ord_catalog?id=eq.${row.__id}`,{method:'DELETE',auth:true});S.cat.rows=S.cat.rows.filter(r=>r!==row);await IDB.set('catalog',S.cat);m.close();note('حذف شد');render()}catch(e){note(err(e))}};
 $('#crf',m).onsubmit=async e=>{e.preventDefault();const d={};cols.forEach((c,i)=>{if(c===ic)return;if(!$('#ce_'+i,m)){if(row&&row[c]!=null)d[c]=row[c];return}const raw=$('#ce_'+i,m).value.trim();if(raw!=='')d[c]=(/^-?\d+(\.\d+)?$/.test(toEn(raw))&&NUMCOL.test(c))?+toEn(raw):raw});
  if(ic){const u=$('#ce_img',m).value.trim();if(u)d[ic]=u}
  try{if(isNew){const r=await sb('/rest/v1/ord_catalog',{method:'POST',auth:true,body:{batch:(S.cat.meta&&S.cat.meta.batch)||'manual',data:d},prefer:'return=representation'});S.cat.rows.unshift(Object.assign({},d,{__id:r[0].id}))}
   else{await sb(`/rest/v1/ord_catalog?id=eq.${row.__id}`,{method:'PATCH',auth:true,body:{data:d}});cols.forEach(c=>{delete row[c]});Object.assign(row,d);_sc.delete(row)}
   await IDB.set('catalog',S.cat);m.close();note('ذخیره شد ✓');render()}catch(x){note('خطا: '+err(x))}}}
/* ---- ورود اکسل ---- */
function prepCatTable(t){
 t.headers.forEach((h,i)=>{const vals=t.rows.map(r=>r[i]).filter(v=>v!==''&&v!=null);if(vals.length&&vals.every(v=>v==='TRUE'||v==='FALSE'||v===true||v===false))t.rows.forEach(r=>{if(r[i]==='TRUE'||r[i]===true)r[i]='بله';else if(r[i]==='FALSE'||r[i]===false)r[i]='خیر'})});return t}
function bindCatImport(){
 const f=$('#ciFile');if(!f)return;
 f.onchange=async()=>{try{$('#ciErr').textContent='';const file=f.files[0];if(!file)return;const t=prepCatTable(await readTable(file));t.name=file.name;S.catTbl=t;S.catKey=t.headers.find(h=>/کد کالا|کد|code|بارکد|barcode/i.test(h))||t.headers[0];render()}catch(e){$('#ciErr').textContent=err(e)}};
 const go=$('#ciGo');if(!go)return;
 const ms=$('#ciMode');ms.onchange=()=>{S.catMode=ms.value};$('#ciKey').onchange=e=>{S.catKey=e.target.value};
 go.onclick=async()=>{const t=S.catTbl,mode=ms.value,key=$('#ciKey').value;
  if(mode==='replace'&&S.cat.rows.length&&!confirm('همه کالاهای فعلی با این فایل جایگزین شود؟'))return;
  go.disabled=true;go.textContent='در حال ورود… لطفاً صبر کنید (فایل‌های بزرگ چند دقیقه طول می‌کشد)';
  try{let rows=t.rows.map(r=>{const o={};t.headers.forEach((h,i)=>{if(r[i]!==''&&r[i]!=null)o[h]=r[i]});return o}).filter(o=>Object.keys(o).length);
   let cols=t.headers.slice();
   {const old=new Map(S.cat.rows.map(r=>[String(r[key]),r])),ics=[...new Set(S.cat.cols.concat(cols).filter(c=>IMGCOL.test(c)))];
    rows.forEach(r=>{const o=old.get(String(r[key]));if(!o)return;ics.forEach(c=>{if(o[c]!=null&&o[c]!=='')r[c]=o[c]})})}
   if(mode==='merge'){const m=new Map(S.cat.rows.map(r=>{const x=Object.assign({},r);delete x.__id;return [String(x[key]),x]}));rows.forEach(r=>{const k=String(r[key]);m.set(k,Object.assign({},m.get(k)||{},r))});rows=[...m.values()];S.cat.cols.forEach(c=>{if(!cols.includes(c))cols.push(c)})}
   const batch=Date.now().toString(36);
   await DB.bulk('ord_catalog',rows.map(d=>({batch,data:d})),500);
   await sb(`/rest/v1/ord_catalog?batch=neq.${batch}`,{method:'DELETE',auth:true});
   const meta={columns:cols,rows:rows.length,batch,updated_at:new Date().toISOString(),filename:t.name,keyCol:key,mode};
   await sb('/rest/v1/ord_meta?on_conflict=key',{method:'POST',auth:true,body:{key:'catalog',value:meta},prefer:'resolution=merge-duplicates,return=minimal'});
   await IDB.set('catalog',null);S.cat={cols:[],rows:[],meta:null};S.catLoaded=false;S.catLoading=false;S.catFailed=null;S.catTbl=null;S.subs.catalog='list';
   await loadCat();note('کالاها بروزرسانی شد ✓ ('+rows.length+' ردیف)');render()}
  catch(e){note('خطا: '+err(e));go.disabled=false;go.textContent='ورود به دیتابیس'}}}


/* ================= خروجی کامل همه داده‌ها: اکسل یک‌فایله، JSON و اسکریپت SQL ================= */
const CRC_T=(()=>{const t=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
const crc32=u8=>{let c=0xFFFFFFFF;for(let i=0;i<u8.length;i++)c=CRC_T[(c^u8[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0};
function zipStore(files){
 const enc=new TextEncoder(),parts=[],central=[];let off=0;
 files.forEach(f=>{const name=enc.encode(f.name),data=typeof f.data==='string'?enc.encode(f.data):f.data,crc=crc32(data);
  const lh=new DataView(new ArrayBuffer(30));lh.setUint32(0,0x04034b50,true);lh.setUint16(4,20,true);lh.setUint16(6,0x0800,true);lh.setUint32(14,crc,true);lh.setUint32(18,data.length,true);lh.setUint32(22,data.length,true);lh.setUint16(26,name.length,true);
  parts.push(new Uint8Array(lh.buffer),name,data);
  const ch=new DataView(new ArrayBuffer(46));ch.setUint32(0,0x02014b50,true);ch.setUint16(4,20,true);ch.setUint16(6,20,true);ch.setUint16(8,0x0800,true);ch.setUint32(16,crc,true);ch.setUint32(20,data.length,true);ch.setUint32(24,data.length,true);ch.setUint16(28,name.length,true);ch.setUint32(42,off,true);
  central.push(new Uint8Array(ch.buffer),name);off+=30+name.length+data.length});
 const cdSize=central.reduce((s,x)=>s+x.length,0),end=new DataView(new ArrayBuffer(22));
 end.setUint32(0,0x06054b50,true);end.setUint16(8,files.length,true);end.setUint16(10,files.length,true);end.setUint32(12,cdSize,true);end.setUint32(16,off,true);
 return new Blob([...parts,...central,new Uint8Array(end.buffer)],{type:'application/zip'})}
const xesc=s=>String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const xcol=i=>{let s='';i++;while(i>0){const m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26)}return s};
function sheetXml(rows){
 let x='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView rightToLeft="1" workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetData>';
 rows.forEach((r,ri)=>{x+=`<row r="${ri+1}">`;r.forEach((v,ci)=>{if(v===null||v===undefined||v==='')return;const ref=xcol(ci)+(ri+1);
  if(typeof v==='number'&&isFinite(v))x+=`<c r="${ref}"><v>${v}</v></c>`;else x+=`<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xesc(typeof v==='object'?JSON.stringify(v):v)}</t></is></c>`});x+='</row>'});
 return x+'</sheetData></worksheet>'}
function buildXlsx(sheets){
 const used=new Set(),names=sheets.map(s=>{let n=s.name.replace(/[\\\/\?\*\[\]:]/g,' ').slice(0,31)||'Sheet';let k=n,i=2;while(used.has(k)){k=n.slice(0,28)+' '+i++}used.add(k);return k});
 const files=[{name:'[Content_Types].xml',data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'+sheets.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')+'</Types>'},
  {name:'_rels/.rels',data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'},
  {name:'xl/workbook.xml',data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>'+names.map((n,i)=>`<sheet name="${xesc(n)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')+'</sheets></workbook>'},
  {name:'xl/_rels/workbook.xml.rels',data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+sheets.map((_,i)=>`<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')+'</Relationships>'}];
 sheets.forEach((s,i)=>files.push({name:`xl/worksheets/sheet${i+1}.xml`,data:sheetXml(s.rows)}));
 return zipStore(files)}
/* ترتیب جدول‌ها مهم است (جدول‌های وابسته بعد از والد) */
const EXPORT_TABLES=[['kb_customers','مشتریان (قرعه‌کشی/کالا برگ)'],['pos_invoices','فاکتورهای فروشگاه (اسناد)'],['cu_invoices','فاکتور مشتریان'],['kb_receipts','کالا برگ: فیش‌ها'],['lt_slips','قرعه‌کشی: برگه‌ها'],['acc_accounts','حسابداری: حساب‌ها'],['acc_entries','حسابداری: دفتر کل'],['acc_recurring','حسابداری: تکرارشونده'],['ord_companies','شرکت‌ها'],['ord_orders','سفارش‌ها'],['ord_cheques','چک‌ها'],['ord_company_submissions','درخواست‌ها'],['ord_sales','فروش روزانه'],['hr_people','نفرات'],['hr_logs','ورود و خروج'],['hr_adjust','تعدیلات حقوق'],['hr_monthly_manual','کارکرد و حقوق توافقی ماهانه'],['ord_holidays','تعطیلات'],['ord_staff','کاربران'],['ord_meta','تنظیمات برنامه'],['avail','روزهای نوبت'],['day_codes','کدهای روز'],['bookings','نوبت‌ها'],['invites','دعوت‌نامه‌ها'],['visitors','ویزیتورهای قدیمی'],['settings','تنظیمات نوبت‌دهی']];
async function fetchAllRaw(t){
 const get=async order=>{let out=[],off=0;for(;;){const a=await sb(`/rest/v1/${t}?select=*${order?'&order='+order:''}&limit=1000&offset=${off}`,{auth:true});out=out.concat(a||[]);if(!a||a.length<1000)break;off+=1000}return out};
 try{return await get('id.asc')}catch(e){return await get('')}}
function flatRows(t,list,ctx){
 const toCell=v=>v==null?'':(typeof v==='object'?JSON.stringify(v):v);
 if(t==='ord_sales'){const ms=ctx.methods||[],keys=ms.map(m=>m.k);const extra=[...new Set(list.flatMap(r=>Object.keys(r.amounts||{})))].filter(k=>!keys.includes(k));
  const allk=keys.concat(extra);const head=['تاریخ',...allk.map(k=>(ms.find(m=>m.k===k)||{n:k}).n),'مرجوعی','جمع ناخالص','جمع خالص','توضیحات'];
  return [head].concat(list.sort((a,b)=>String(a.day).localeCompare(b.day)).map(r=>{const a=r.amounts||{};const g=allk.reduce((s,k)=>s+(+a[k]||0),0),ret=+r.returns||0;return [r.day,...allk.map(k=>+a[k]||0),ret,g,g-ret,r.note||'']}))}
 if(t==='ord_catalog'){const cols=ctx.catCols&&ctx.catCols.length?ctx.catCols:[...new Set(list.flatMap(r=>Object.keys(r.data||{})))];
  return [cols].concat(list.map(r=>cols.map(c=>toCell((r.data||{})[c]))))}
 const cols=[];list.forEach(r=>Object.keys(r).forEach(k=>{if(!cols.includes(k))cols.push(k)}));
 return [cols].concat(list.map(r=>cols.map(c=>{let v=r[c];if(t==='ord_orders'&&c==='amount'&&v!=null)v=+v*10;return toCell(v)})))}
/* ---- اسکریپت SQL (INSERT برای همه جدول‌ها؛ قابل اجرا در SQL Editor همان پروژه) ---- */
const SQL_TEXT_ARRAYS={ord_staff:['perms']};
function sqlVal(t,c,v){
 if(v===null||v===undefined)return 'NULL';
 if(typeof v==='number')return isFinite(v)?String(v):'NULL';
 if(typeof v==='boolean')return v?'true':'false';
 if(Array.isArray(v)&&(SQL_TEXT_ARRAYS[t]||[]).includes(c))return "'{"+v.map(x=>'"'+String(x).replace(/\\/g,'\\\\').replace(/"/g,'\\"').replace(/'/g,"''")+'"').join(',')+"}'";
 if(typeof v==='object')return `'${JSON.stringify(v).replace(/'/g,"''")}'::jsonb`;
 return `'${String(v).replace(/'/g,"''").replace(/\u0000/g,'')}'`}
function buildSql(data){
 const out=['-- پشتیبان کامل پایگاه داده (INSERT) — '+new Date().toISOString(),'-- برای بازیابی: ابتدا supabase_schema.sql را اجرا کنید (ساخت جدول‌ها)، سپس این فایل را در SQL Editor اجرا کنید.','-- ردیف‌های موجود (با همان id) دوباره درج نمی‌شوند. مبالغ سفارش‌ها همان مقدار خام دیتابیس (تومان) است.','begin;'];
 const skipNote=[];
 EXPORT_TABLES.forEach(([t,label])=>{const L=data[t];if(!L||!L.length)return;
  const cols=[];L.forEach(r=>Object.keys(r).forEach(k=>{if(!cols.includes(k))cols.push(k)}));
  out.push(`-- ${label} (${L.length} ردیف)`);
  for(let i=0;i<L.length;i+=100){
   out.push(`insert into public.${t} (${cols.map(c=>'"'+c+'"').join(', ')}) values`);
   out.push(L.slice(i,i+100).map(r=>'  ('+cols.map(c=>sqlVal(t,c,r[c])).join(', ')+')').join(',\n')+'\non conflict do nothing;')}
  if(t==='ord_staff'){const k=out.length-Math.ceil(L.length/100)*2;for(let z=k;z<out.length;z++)out[z]=out[z].split('\n').map(x=>'-- '+x).join('\n');out.splice(k,0,'-- ord_staff به کاربران Authentication وابسته است؛ فقط اگر همان کاربران در همان پروژه هستند، علامت -- را بردارید و اجرا کنید.')}
  });
 ['ord_orders','ord_cheques'].forEach(t=>{if(data[t]&&data[t].length)out.push(`select setval(pg_get_serial_sequence('public.${t}','row_no'), (select coalesce(max(row_no),1) from public.${t}));`)});
 out.push('commit;');return out.join('\n')}
const exportCard0=()=>`<div class="card"><h2>خروجی کامل همه داده‌ها (پشتیبان)</h2><p class="muted">همه‌ی جدول‌های پایگاه داده (سفارش‌ها، شرکت‌ها، چک‌ها، فروش، کالا، حضور و حقوق، نوبت‌ها، دعوت‌نامه‌ها و…) را یک‌جا دریافت کنید.</p>
 <div class="row"><button class="btn" id="exAll">⬇ اکسل کامل (یک فایل)</button><button class="btn" id="exSql">⬇ اسکریپت SQL</button><button class="btn sec" id="exJson">⬇ JSON کامل</button></div><div id="exInfo" class="hint"></div></div>`;
async function collectAll(onStep,tabs){const data={},skipped=[];
 for(const [t,label] of (tabs||EXPORT_TABLES)){onStep(label);try{data[t]=await fetchAllRaw(t)}catch(e){skipped.push([t,label,String((e&&e.message)||e).slice(0,100)])}}
 return {data,skipped}}
function bindExport(){
 const info=$('#exInfo'),a=$('#exAll'),j=$('#exJson'),q=$('#exSql');if(!a)return;
 const run=async kind=>{a.disabled=j.disabled=q.disabled=true;try{
   const {data,skipped}=await collectAll(l=>{info.textContent='در حال دریافت: '+l+' …'});const day=fmtD(todayJ()).replace(/\//g,'-');
   if(kind==='json'){download('full-backup-'+day+'.json',JSON.stringify({exported_at:new Date().toISOString(),unit_note:'ord_orders.amount به تومان (مقدار خام دیتابیس)؛ سایر مبالغ ریال',data}),'application/json');info.textContent='فایل JSON دریافت شد ✓'}
   else if(kind==='sql'){download('full-backup-'+day+'.sql',buildSql(data),'text/plain;charset=utf-8');info.textContent='اسکریپت SQL دریافت شد ✓'+(skipped.length?' · '+skipped.length+' جدول در دسترس نبود':'')}
   else{const meta=data.ord_meta||[],mm=k=>{const r=meta.find(x=>x.key===k);return r?r.value:null};
    const ctx={methods:Array.isArray(mm('sales_methods'))?mm('sales_methods'):DEF_METHODS,catCols:(mm('catalog')||{}).columns};info.textContent='در حال ساخت فایل اکسل…';
    const sheets=[{name:'راهنما',rows:[['خروجی کامل برنامه سفارش و نوبت‌دهی'],['تاریخ خروجی',fmtD(todayJ())],['مبالغ سفارش‌ها در این فایل به «ریال» است (در دیتابیس به تومان ذخیره می‌شود)؛ مبالغ چک، فروش و حقوق ریال هستند.'],['جدول‌های غیرموجود یا دارای خطا:'],...skipped.map(s=>[s[1],s[2]])]}];
    EXPORT_TABLES.forEach(([t,label])=>{if(data[t]&&data[t].length)sheets.push({name:label,rows:flatRows(t,data[t].slice(),ctx)})});
    const blob=buildXlsx(sheets),u=URL.createObjectURL(blob),el=document.createElement('a');el.href=u;el.download='full-export-'+day+'.xlsx';document.body.appendChild(el);el.click();setTimeout(()=>{URL.revokeObjectURL(u);el.remove()},800);
    info.textContent=`فایل اکسل دریافت شد ✓ (${sheets.length-1} برگه)${skipped.length?' · '+skipped.length+' جدول در دسترس نبود':''}`}
  }catch(e){info.textContent='خطا: '+err(e)}a.disabled=j.disabled=q.disabled=false};
 a.onclick=()=>run('xlsx');j.onclick=()=>run('json');q.onclick=()=>run('sql')}


/* ===================================================================
   افزونه‌ها (این بخش آخرِ ماژول سفارش‌هاست و نسخه‌های قبلی هم‌نام را بازنویسی می‌کند)
   ۱) گزارش ۵‌روزه  ۲) رنگ‌بندی مبلغ روز  ۳) اعلان ۷ صبح و ۲۱ شب
   ۴) ضایعات و مرجوعی + لیست مرجوعی  ۵) حقوق: جدول مجموع دستی و فیش دستی
   همه‌ی داده‌های جدید در جدول موجود ord_meta به‌صورت JSON ذخیره می‌شوند (بدون نیاز به SQL).
   =================================================================== */
if(!S.oret)S.oret={};
if(!S.hman)S.hman={};
if(!S.ret)S.ret={cols:[],rows:[],meta:null,loaded:false,q:'',lim:100};
if(!S.hmode)S.hmode='sys';

/* ---------- آمار یک روز (بر اساس تاریخ ارسال؛ سفارش‌های کنسل‌شده حساب نمی‌شوند) ---------- */
/* تسویه متنوع = هر نوع تسویه غیر از «نقد» و «چک» */
const isMix=o=>{const x=String(o.settle_type||'').trim();return !!x&&x!=='نقد'&&x!=='چک'&&o.status!=='کنسل شده'&&(o.amount||0)>0};
function mixList(from,to,by){return S.orders.filter(o=>!o._dup&&o.company&&isMix(o)).filter(o=>{const k=by==='buy'?o._buy:(o._ship!=null?o._ship:o._buy);return k!=null&&k>=from&&k<=to}).sort((a,b)=>((by==='buy'?a._buy:(a._ship!=null?a._ship:a._buy))||0)-((by==='buy'?b._buy:(b._ship!=null?b._ship:b._buy))||0))}
const mixRowsHtml=(L,lim)=>L.slice(0,lim||50).map(o=>`<tr><td>${faTxt(o.ship_date||o.buy_date||'')}</td><td style="text-align:right">${esc(o.company)}</td><td style="text-align:right">${esc(o.product||'')}</td><td><b>${fa(o.amount)}</b></td><td>${esc(o.settle_type||'')} ${esc(termsOf(o))}${setDateOf(o)?' · تسویه '+faTxt(setDateOf(o)):''}</td><td>${esc(o.status||'')}</td></tr>`).join('');
const mixTable=(L,lim)=>L.length?`<div class="scroll" style="max-height:34vh"><table style="min-width:0"><tr><th>تاریخ</th><th>شرکت</th><th>محصول</th><th>مبلغ (ریال)</th><th>نوع تسویه</th><th>وضعیت</th></tr>${mixRowsHtml(L,lim)}</table></div>${L.length>(lim||50)?`<div class="hint">و ${fa(L.length-(lim||50))} مورد دیگر</div>`:''}`:'<div class="muted">تسویه متنوعی در این بازه نیست ✓</div>';
function dayStats(k,skipId){
 let n=0,cash=0,mix=0,mixN=0;
 S.orders.forEach(o=>{if(o._dup||!o.company||o._ship!==k||o.status==='کنسل شده'||(skipId&&o.id===skipId))return;n++;if(o.settle_type==='نقد')cash+=o.amount||0;else if(isMix(o)){mix+=o.amount||0;mixN++}});
 let sc=0,scN=0;S.orders.forEach(o=>{if(o._dup||!o.company||o._set!==k||o.status==='کنسل شده'||!(o.amount>0)||(skipId&&o.id===skipId))return;sc+=o.amount;scN++});
 cash+=sc;let chq=0;S.cheques.forEach(c=>{if(c._key===k)chq+=c.amount||0});
 return{n,cash,chq,mix,mixN,sc,scN,tot:cash+chq}}
/* آستانه‌ها (ریال) */
const DAY_RED=1e9,DAY_WARN=7e8,DAY_MID=4e8,SUM_GREEN=5e8;
const dayTone=v=>v>=DAY_RED?'bad':v>=DAY_WARN?'warn2':v>=DAY_MID?'orange':'ok';
const sumTone=v=>v>=2e9?'amt-navy':v>=1.5e9?'amt-brown':v>=DAY_RED?'amt-bad':v>=SUM_GREEN?'amt-yellow':v>0?'amt-ok':'';

/* ---------- ۱) گزارش ۵‌روزه داشبورد ---------- */
function remind3(){const t=todayJ(),tj=j2d(t.y,t.m,t.d);
 return [0,1,2,3,7].map(n=>{const d=d2j(tj+n),s=dayStats(keyOf(d));return{d,n:s.n,cash:s.cash,chq:s.chq,mix:s.mix,mixN:s.mixN}})}
function remindCard(){const L=reminders(),R3=remind3(),LB=['امروز','فردا','پس‌فردا','۳ روز بعد','۷ روز بعد'];
 const sum=(k)=>R3.reduce((s,r)=>s+r[k],0);
 return `<div class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">یادآوری و گزارش ۷ روز آینده</h2>${'Notification' in window&&localStorage.getItem('ord_notify')!=='1'?'<button class="chip" id="rmNotify">🔔 فعال‌سازی اعلان ۷ صبح و ۲۱ شب</button>':'<span class="muted" style="font-size:12px">🔔 اعلان: ۷ صبح (امروز) و ۲۱ (فردا)</span>'}</div>
 <div class="scroll" style="margin-top:8px"><table style="min-width:0"><tr><th>روز</th><th>تعداد سفارش (ارسال)</th><th>مبلغ نقد روز (ریال)</th><th>مبلغ چک روز (ریال)</th><th>تسویه متنوع (ریال)</th><th>جمع نقد و چک (ریال)</th></tr>
 ${R3.map((r,i)=>`<tr><td style="text-align:right">${LB[i]} — ${weekday(r.d)} ${faTxt(fmtD(r.d))}${JC.holiday(r.d.y,r.d.m,r.d.d)?' <span class="hol">تعطیل</span>':''}</td><td>${fa(r.n)}</td><td>${fa(r.cash)}</td><td>${fa(r.chq)}</td><td>${r.mix?fa(r.mix)+' <small class="muted">('+fa(r.mixN)+')</small>':'—'}</td><td><b>${fa(r.cash+r.chq)}</b></td></tr>`).join('')}</table></div>
 ${(()=>{const t0=todayJ(),a=keyOf(t0),b=keyOf(d2j(j2d(t0.y,t0.m,t0.d)+7)),M=mixList(a,b);return M.length?`<h3 style="margin:10px 0 4px">تسویه متنوع ۷ روز آینده (${fa(M.length)} مورد)</h3>${mixTable(M,15)}`:''})()}
 ${L.length?L.map(x=>`<div style="margin:6px 0"><span class="st ${x.c}">●</span> ${x.t}</div>`).join(''):'<div class="muted" style="margin-top:6px">مورد دیگری برای پیگیری نیست ✓</div>'}</div>`}

/* ---------- ۳) اعلان ۷ صبح (امروز) و ۲۱ شب (فردا) ---------- */
const DG_T=['گزارش امروز','گزارش فردا'];
function digestText(off){const t=todayJ(),d=d2j(j2d(t.y,t.m,t.d)+off),s=dayStats(keyOf(d));
 return{title:DG_T[off]+' — '+weekday(d)+' '+faTxt(fmtD(d)),
  body:'تعداد سفارش: '+fa(s.n)+'\nمبلغ نقد روز: '+fa(s.cash)+' ریال\nمبلغ چک روز: '+fa(s.chq)+' ریال\nتسویه متنوع: '+fa(s.mix)+' ریال'+(s.mixN?' ('+fa(s.mixN)+' مورد)':'')+'\nجمع نقد و چک: '+fa(s.tot)+' ریال'}}
async function showNote(title,body,tag){
 try{const reg=navigator.serviceWorker&&await navigator.serviceWorker.getRegistration();
  if(reg&&reg.showNotification){await reg.showNotification(title,{body,tag,icon:'icon-192.png',badge:'icon-192.png',lang:'fa',dir:'rtl'});return true}}catch(e){}
 try{new Notification(title,{body,tag,lang:'fa',dir:'rtl'});return true}catch(e){return false}}
function fireNotify(force){
 try{
  accDaily();
  if(!window.__dgT)window.__dgT=setInterval(()=>fireNotify(false),60000);
  if(!S.loaded||!('Notification' in window)||localStorage.getItem('ord_notify')!=='1'||Notification.permission!=='granted')return;
  if(!(isMgr()||has('dash')))return;
  const now=new Date(),mins=now.getHours()*60+now.getMinutes(),day=fmtD(todayJ());
  const due=mins>=21*60?1:mins>=7*60?0:-1;
  if(due<0&&!force)return;
  const off=due<0?0:due,key='ord_dg_'+day+'_'+off;
  if(!force&&localStorage.getItem(key))return;
  localStorage.setItem(key,'1');if(off===1)localStorage.setItem('ord_dg_'+day+'_0','1');
  const x=digestText(off);showNote(x.title,x.body,key);
 }catch(e){}}

/* ---------- ۲) رنگ و پیام مبلغ روز ارسال هنگام ثبت سفارش ---------- */
function mountShipBox(m,o){
 const g=id=>$('#'+id,m),ship=g('f_ship'),box=document.createElement('div');
 box.id='shipBox';g('dh').insertAdjacentElement('afterend',box);
 const COL={bad:'#B03A2E',warn2:'#E8590C',orange:'#F08C00',ok:'#2C7A57'};
 const MSG={bad:'⛔ جمع نقد و چک این روز از ۱ میلیارد ریال بیشتر می‌شود؛ بهتر است تاریخ ارسال دیگری انتخاب کنید.',
  warn2:'⚠ جمع نقد و چک این روز به سقف ۱ میلیارد ریال نزدیک است.',
  orange:'🟠 جمع نقد و چک این روز متوسط است (بالای ۴۰۰ میلیون ریال).',
  ok:'✅ جمع نقد و چک این روز کم است (زیر ۴۰۰ میلیون ریال).'};
 let openL='',curS=null,curT=null;
 const row=(a,b,c,d)=>`<tr><td>${a}</td><td style="text-align:right">${b}</td><td><b>${c}</b></td><td>${d}</td></tr>`;
 const tbl=(h,rows)=>rows.length?`<div class="scroll" style="max-height:30vh"><table style="min-width:0"><tr>${h.map(x=>'<th>'+x+'</th>').join('')}</tr>${rows.join('')}</table></div>`:'<div class="muted" style="font-weight:400">موردی نیست</div>';
 const others=()=>S.orders.filter(x=>!x._dup&&x.company&&x.status!=='کنسل شده'&&!(o&&x.id===o.id));
 const shipList=k=>{const L=others().filter(x=>x._ship===k);return tbl(['تاریخ ارسال','شرکت','مبلغ (ریال)','تسویه'],L.map(x=>row(faTxt(x.ship_date||''),esc(x.company),fa(x.amount||0),esc(x.settle_type||'')+(x._set?' · تسویه '+faTxt(setDateOf(x)):''))))};
 const cashList=k=>{const R=[];others().forEach(x=>{if(x._ship===k&&x.settle_type==='نقد')R.push(row(faTxt(x.ship_date||''),'نقد · '+esc(x.company),fa(x.amount||0),''));if(x._set===k&&(x.amount||0)>0)R.push(row(faTxt(setDateOf(x)),'نقد تسویه · '+esc(x.company),fa(x.amount||0),esc(x.settle_type)))});
  S.cheques.forEach(c=>{if(c._key===k)R.push(row(faTxt(c.cheque_date||''),'چک · '+esc(c.payee||c.company||''),fa(c.amount||0),''))});return tbl(['تاریخ','شرح','مبلغ (ریال)',''],R)};
 const dayKeys=()=>{const a=[];if(curS!=null)a.push(['ارسال',curS]);if(curT!=null&&curT!==curS)a.push(['تسویه',curT]);return a};
 const panel=()=>{const ks=dayKeys();if(!openL||!ks.length)return '';
  return '<div class="card" style="margin:6px 0;padding:8px;font-weight:400;color:var(--text)">'+ks.map(([n,k])=>'<div style="margin:4px 0"><b>'+(openL==='ship'?'سفارش‌های ارسالی ':'نقد و چک ')+'روز '+n+' ('+faTxt(fmtJ(k))+')</b></div>'+(openL==='ship'?shipList(k):cashList(k))).join('')+'</div>'};
 const fmtJ=k=>{const y=Math.floor(k/10000),mo=Math.floor(k/100)%100,d=k%100;return y+'/'+String(mo).padStart(2,'0')+'/'+String(d).padStart(2,'0')};
 const sdRowShow=()=>{const on=SET_TYPES.includes(g('f_stype').value);g('sdRow').style.display=on?'':'none';g('sdHint').style.display=on?'':'none'};
 const update=()=>{
  sdRowShow();
  const b=parseDate(g('f_buy').value,todayJ()),s=parseDate(g('f_ship').value,b||todayJ());
  curS=s?keyOf(s):null;const live=g('f_status').value!=='کنسل شده';
  const sp=SET_TYPES.includes(g('f_stype').value)&&g('f_sdate').value.trim()?parseDate(g('f_sdate').value,s||b):null;
  curT=(sp&&keyOf(sp)!==curS)?keyOf(sp):null;
  if(!s){ship.style.cssText='';box.style.cssText='';box.innerHTML='';return}
  const st=dayStats(curS,o&&o.id);
  const amt=toNum(g('f_amount').value)||0,add=(live&&g('f_stype').value==='نقد')?amt:0;
  const total=st.tot+add,tone=dayTone(total),C=COL[tone];
  ship.style.cssText='border-color:'+C+';background:color-mix(in srgb,'+C+' 20%,var(--surface));font-weight:700';
  box.style.cssText='line-height:1.8;margin:2px 0 6px';
  let h='<div style="color:'+C+';font-weight:600">'+MSG[tone]+'<br><span class="muted" style="font-weight:400">'+weekday(s)+' '+faTxt(fmtD(s))+': نقد '+fa(st.cash+add)+' + چک '+fa(st.chq)+' = <b>'+fa(total)+'</b> ریال'+(add?' (با احتساب همین سفارش)':'')+' · '+fa(st.n+(live?1:0))+' سفارش ارسالی</span></div>';
  if(curT!=null){const t2=dayStats(curT,o&&o.id),c2=t2.cash+(live?amt:0),tt=c2+t2.chq;h+='<div class="muted" style="color:'+COL[dayTone(tt)]+'">📅 روز تسویه ('+weekday(sp)+' '+faTxt(fmtD(sp))+'): نقد '+fa(c2)+' + چک '+fa(t2.chq)+' = <b>'+fa(tt)+'</b> ریال (با احتساب همین سفارش به‌عنوان نقد)</div>'}
  h+='<div class="row" style="margin:6px 0;gap:6px"><button type="button" class="btn sec sm" data-l="ship">'+(openL==='ship'?'▲ بستن':'▼')+' لیست سفارش‌های ارسالی روز</button><button type="button" class="btn sec sm" data-l="cash">'+(openL==='cash'?'▲ بستن':'▼')+' لیست نقد و چک روز</button></div>'+panel();
  if(box.dataset.h===h)return;box.dataset.h=h;box.innerHTML=h;
  $$('[data-l]',box).forEach(bt=>bt.onclick=()=>{openL=openL===bt.dataset.l?'':bt.dataset.l;update()})};
 ['f_buy','f_ship','f_amount','f_stype','f_status','f_sdate'].forEach(i=>{g(i).addEventListener('input',update);g(i).addEventListener('change',update)});
 return{update}}

/* ---------- ۴) ضایعات و مرجوعی ---------- */
async function loadRet(){
 const r=await sb('/rest/v1/ord_meta?key=eq.returns_list&select=*',{auth:true});const v=r&&r[0]&&r[0].value;
 if(v&&Array.isArray(v.cols)&&Array.isArray(v.rows)){
  S.ret.cols=v.cols;S.ret.rows=v.rows.map(a=>{const o={};v.cols.forEach((c,i)=>{if(a[i]!=null&&a[i]!=='')o[c]=a[i]});return o});
  S.ret.meta={updated_at:v.updated_at,filename:v.filename}}
 else{S.ret.cols=[];S.ret.rows=[];S.ret.meta=null}
 S.ret.loaded=true}
const ensureRet=()=>S.ret.loaded?Promise.resolve():(S.ret.p||(S.ret.p=loadRet().finally(()=>{S.ret.p=null})));
function pickFromList(title,loader,onPick){
 const m=modal(`<h2>${title}</h2><div class="fld"><input id="plq" placeholder="نام یا کد…" autocomplete="off"></div><div id="pll" class="scroll" style="max-height:55vh;margin-top:8px"><p class="muted">در حال بارگذاری…</p></div><div class="row" style="margin-top:10px"><button type="button" class="btn sec" id="plc">بستن</button></div>`);
 $('#plc',m).onclick=()=>m.close();
 loader().then(({cols,rows})=>{
  if(!cols.length){$('#pll',m).innerHTML='<p class="muted">این لیست هنوز خالی است.</p>';return}
  const nc=cols.find(c=>NAMECOL.test(c))||cols[0],cc=cols.find(c=>/کد|code|بارکد|barcode/i.test(c)&&c!==nc)||'';
  const draw=()=>{const q=norm($('#plq',m).value);const a=rows.filter(r=>!q||cols.some(c=>norm(r[c]).includes(q))).slice(0,60);
   $('#pll',m).innerHTML='<table style="min-width:0">'+(a.map((r,i)=>`<tr data-i="${i}" style="cursor:pointer"><td style="text-align:right"><b>${esc(r[nc]||'')}</b></td><td>${esc(cc?(r[cc]||''):'')}</td></tr>`).join('')||'<tr><td class="muted">موردی نیست</td></tr>')+'</table>';
   $$('tr[data-i]',m).forEach(tr=>tr.onclick=()=>{const r=a[+tr.dataset.i];onPick({name:String(r[nc]||''),code:cc?String(r[cc]||''):''});m.close()})};
  $('#plq',m).oninput=draw;draw();setTimeout(()=>$('#plq',m).focus(),50)
 }).catch(e=>{$('#pll',m).innerHTML='<p class="muted">در دسترس نیست: '+esc(err(e))+'</p>'})}
function mountReturns(m,o){
 const box=$('#retBox',m);
 let items=(o&&o.id&&S.oret[o.id])?S.oret[o.id].map(x=>Object.assign({},x)):[];
 const sync=()=>{$$('[data-rk]',box).forEach(e=>items[+e.dataset.rk].kind=e.value);$$('[data-rq]',box).forEach(e=>items[+e.dataset.rq].qty=e.value);$$('[data-rn]',box).forEach(e=>items[+e.dataset.rn].note=e.value)};
 const draw=()=>{
  box.innerHTML=`<div class="card" style="margin:10px 0;padding:12px"><h3 style="margin:0 0 6px">ضایعات و مرجوعی</h3>
  ${items.length?`<div class="scroll"><table style="min-width:0"><tr><th>نوع</th><th>کالا</th><th>تعداد</th><th>توضیح</th><th></th></tr>${items.map((x,i)=>`<tr><td><select data-rk="${i}"><option ${x.kind==='ضایعات'?'selected':''}>ضایعات</option><option ${x.kind!=='ضایعات'?'selected':''}>مرجوعی</option></select></td><td style="text-align:right">${esc(x.name)}${x.code?'<div class="muted" style="font-size:12px">'+esc(x.code)+'</div>':''}</td><td><input data-rq="${i}" value="${esc(x.qty||'')}" inputmode="decimal" style="width:70px"></td><td><input data-rn="${i}" value="${esc(x.note||'')}" style="min-width:110px"></td><td><button type="button" class="btn red sm" data-rd="${i}">✕</button></td></tr>`).join('')}</table></div>`:'<div class="muted">موردی ثبت نشده است.</div>'}
  <div class="row" style="margin-top:8px"><button type="button" class="btn sec sm" id="rtCat">＋ از لیست کالا</button><button type="button" class="btn sec sm" id="rtRet">＋ از لیست مرجوعی</button><button type="button" class="btn sec sm" id="rtMan">＋ دستی</button></div></div>`;
  $$('[data-rd]',box).forEach(b=>b.onclick=()=>{sync();items.splice(+b.dataset.rd,1);draw()});
  const add=(x)=>{sync();items.push({kind:'مرجوعی',name:x.name,code:x.code||'',qty:'1',note:''});draw()};
  $('#rtCat',box).onclick=()=>{sync();pickFromList('انتخاب از لیست کالا',()=>S.catLoaded?Promise.resolve({cols:S.cat.cols,rows:S.cat.rows}):loadCat().then(()=>{S.catLoaded=true;return{cols:S.cat.cols,rows:S.cat.rows}}),add)};
  $('#rtRet',box).onclick=()=>{sync();pickFromList('انتخاب از لیست مرجوعی',()=>ensureRet().then(()=>({cols:S.ret.cols,rows:S.ret.rows})),add)};
  $('#rtMan',box).onclick=()=>{sync();const n=prompt('نام کالا:');if(n&&n.trim())add({name:n.trim(),code:''})};
 };
 draw();
 return{get:()=>{sync();return items}}}
async function saveOret(id,items){
 if(!id)return;
 const clean=items.filter(x=>String(x.name||'').trim()).map(x=>({kind:x.kind==='ضایعات'?'ضایعات':'مرجوعی',name:String(x.name).trim(),code:x.code||'',qty:String(x.qty||'').trim(),note:String(x.note||'').trim()}));
 const key='oret:'+id;
 if(!clean.length){if(S.oret[id]){await sb('/rest/v1/ord_meta?key=eq.'+encodeURIComponent(key),{method:'DELETE',auth:true,prefer:'return=minimal'});delete S.oret[id]}return}
 await sb('/rest/v1/ord_meta?on_conflict=key',{method:'POST',auth:true,body:{key,value:{items:clean,by:(me&&me.name)||'',at:new Date().toISOString()}},prefer:'resolution=merge-duplicates,return=minimal'});
 S.oret[id]=clean}
function delOret(id){if(!id||!S.oret[id])return;delete S.oret[id];sb('/rest/v1/ord_meta?key=eq.'+encodeURIComponent('oret:'+id),{method:'DELETE',auth:true,prefer:'return=minimal'}).catch(()=>{})}
const retTag=o=>(o&&S.oret&&S.oret[o.id]&&S.oret[o.id].length)?` <span class="tag warn" title="ضایعات/مرجوعی">↩ ${fa(S.oret[o.id].length)}</span>`:'';

/* ---- لیست مرجوعی (زیرتب «کالا») ---- */
function viewRetList(){
 if(!S.ret.loaded){ensureRet().then(()=>render()).catch(e=>{S.ret.loaded=true;note('خطا: '+err(e));render()});return '<p class="muted">در حال بارگذاری…</p>'}
 const ed=catEdit(),t=S.retTbl;
 return `${ed?`<div class="card"><h2>ورود اکسل لیست مرجوعی</h2><p class="muted">فایل xlsx یا CSV با ردیف اول به‌عنوان عنوان ستون‌ها (مثلاً کد کالا، نام کالا). این لیست در فرم سفارش، بخش «ضایعات و مرجوعی» قابل انتخاب است.</p>
  <div class="fld"><input type="file" id="rtFile" accept=".xlsx,.xlsm,.csv,.tsv,.txt"></div><div id="rtErr" class="hint" style="color:var(--bad)"></div>
  ${t?`<div class="hint">${esc(t.name)} — ${fa(t.rows.length)} ردیف، ${fa(t.headers.length)} ستون</div><div class="scroll" style="max-height:200px"><table><tr>${t.headers.map(h=>`<th>${esc(h)}</th>`).join('')}</tr>${t.rows.slice(0,4).map(r=>`<tr>${t.headers.map((h,i)=>`<td>${esc(r[i]==null?'':r[i])}</td>`).join('')}</tr>`).join('')}</table></div>
  <div class="row" style="margin-top:10px"><div class="fld"><label>روش</label><select id="rtMode"><option value="replace">جایگزینی کامل لیست</option><option value="merge">افزودن/بروزرسانی بر اساس ستون کلید</option></select></div><div class="fld"><label>ستون کلید</label><select id="rtKey">${t.headers.map(h=>`<option ${S.retKey===h?'selected':''}>${esc(h)}</option>`).join('')}</select></div></div>
  <div class="row" style="margin-top:10px"><button class="btn" id="rtGo">ورود به لیست مرجوعی</button></div>`:''}</div>`:''}
  <div class="card"><div class="row"><div class="fld" style="flex:2"><input id="rtq" placeholder="جستجو در لیست مرجوعی…" value="${esc(S.ret.q)}"></div><button class="chip" id="rtX">خروجی CSV</button>${ed&&S.ret.rows.length?'<button class="chip" id="rtClr">پاک کردن لیست</button>':''}</div>
  <div class="hint"><span id="rtCount"></span>${S.ret.meta&&S.ret.meta.updated_at?' · آخرین بروزرسانی: '+fmtTs(S.ret.meta.updated_at)+(S.ret.meta.filename?' ('+esc(S.ret.meta.filename)+')':''):''}</div></div><div id="rtbox"></div>`}
function drawRet(){
 const R=S.ret,cols=R.cols,q=norm(R.q),a=R.rows.filter(r=>!q||cols.some(c=>norm(r[c]).includes(q)));
 $('#rtCount').textContent=fa(a.length)+' مورد از '+fa(R.rows.length);
 $('#rtbox').innerHTML=R.rows.length?`<div class="scroll"><table class="cgt"><tr>${cols.map(c=>`<th>${esc(c)}</th>`).join('')}</tr>${a.slice(0,R.lim).map(r=>`<tr>${cols.map(c=>`<td>${r[c]==null?'':(typeof r[c]==='number'?fmtNum(r[c]):esc(r[c]))}</td>`).join('')}</tr>`).join('')}</table></div>${a.length>R.lim?`<div style="text-align:center;margin-top:10px"><button class="btn sec" id="rtMore">نمایش بیشتر (${fa(a.length-R.lim)})</button></div>`:''}`:'<div class="card muted">لیست مرجوعی هنوز خالی است.</div>';
 const mb=$('#rtMore');if(mb)mb.onclick=()=>{R.lim+=200;drawRet()}}
function bindRetList(){
 if(!$('#rtq'))return;
 let tm;const q=$('#rtq');q.oninput=e=>{S.ret.q=e.target.value;clearTimeout(tm);tm=setTimeout(()=>{S.ret.lim=100;drawRet()},200)};
 $('#rtX').onclick=()=>download('returns-list.csv',csv(S.ret.rows,S.ret.cols.map(c=>[c,c])));
 const clr=$('#rtClr');if(clr)clr.onclick=async()=>{if(!confirm('کل لیست مرجوعی پاک شود؟'))return;try{await sb('/rest/v1/ord_meta?key=eq.returns_list',{method:'DELETE',auth:true,prefer:'return=minimal'});S.ret.cols=[];S.ret.rows=[];S.ret.meta=null;render()}catch(e){note('خطا: '+err(e))}};
 const f=$('#rtFile');
 if(f){
  f.onchange=async()=>{try{$('#rtErr').textContent='';const file=f.files[0];if(!file)return;const t=await readTable(file);t.name=file.name;S.retTbl=t;S.retKey=t.headers.find(h=>/کد کالا|کد|code|بارکد|barcode/i.test(h))||t.headers[0];render()}catch(e){$('#rtErr').textContent=err(e)}};
  const go=$('#rtGo');
  if(go){const ms=$('#rtMode');$('#rtKey').onchange=e=>{S.retKey=e.target.value};
   go.onclick=async()=>{const t=S.retTbl,mode=ms.value,key=$('#rtKey').value;
    if(mode==='replace'&&S.ret.rows.length&&!confirm('لیست مرجوعی فعلی با این فایل جایگزین شود؟'))return;
    go.disabled=true;go.textContent='در حال ذخیره…';
    try{let rows=t.rows.map(r=>{const o={};t.headers.forEach((h,i)=>{if(r[i]!==''&&r[i]!=null)o[h]=r[i]});return o}).filter(o=>Object.keys(o).length);
     let cols=t.headers.slice();
     if(mode==='merge'){const mp=new Map(S.ret.rows.map(r=>[String(r[key]),r]));rows.forEach(r=>{const k=String(r[key]);mp.set(k,Object.assign({},mp.get(k)||{},r))});rows=[...mp.values()];S.ret.cols.forEach(c=>{if(!cols.includes(c))cols.push(c)})}
     const value={cols,rows:rows.map(o=>cols.map(c=>o[c]==null?'':o[c])),updated_at:new Date().toISOString(),filename:t.name};
     if(JSON.stringify(value).length>6e6)throw new Error('حجم فایل بیش از حد است؛ فقط ستون‌های لازم (کد و نام) را وارد کنید.');
     await sb('/rest/v1/ord_meta?on_conflict=key',{method:'POST',auth:true,body:{key:'returns_list',value},prefer:'resolution=merge-duplicates,return=minimal'});
     S.ret.cols=cols;S.ret.rows=rows;S.ret.meta={updated_at:value.updated_at,filename:t.name};S.retTbl=null;note('لیست مرجوعی ذخیره شد ✓ ('+rows.length+' ردیف)');render()}
    catch(e){note('خطا: '+err(e));go.disabled=false;go.textContent='ورود به لیست مرجوعی'}}}}
 drawRet()}

/* ---------- ۵) حقوق: انتخاب «سیستمی (روزانه)» یا «مجموع (ورود دستی)» ---------- */
const hrModeBar=()=>`<div class="chips" style="margin-bottom:8px"><button class="chip ${S.hmode!=='man'?'on':''}" data-hmode="sys">روزانه (سیستمی)</button><button class="chip ${S.hmode==='man'?'on':''}" data-hmode="man">مجموع (ورود دستی)</button></div>`;
const bindHrModeBar=()=>$$('[data-hmode]').forEach(b=>b.onclick=()=>{S.hmode=b.dataset.hmode;render()});
function viewHrPay(){return hrModeBar()+(S.hmode==='man'?viewHrManual():viewHrPaySys())}
function bindHrPay(){bindHrModeBar();if(S.hmode==='man')bindHrManual();else bindHrPaySys()}
function viewHrSlip(){return hrModeBar()+(S.hmode==='man'?viewHrSlipMan():viewHrSlipSys())}
function bindHrSlip(){bindHrModeBar();if(S.hmode==='man')bindHrSlipMan();else bindHrSlipSys()}

const hmKey=()=>{const m=hrMonth();return m.y+'/'+pad(m.m)};
async function loadHman(k){
 const r=await sb('/rest/v1/ord_meta?key=eq.'+encodeURIComponent('hrman:'+k)+'&select=*',{auth:true});
 const v=r&&r[0]&&r[0].value;S.hman[k]={rows:(v&&v.rows)||{},loaded:true}}
function ensureHman(k){
 const H=S.hman[k];if(H&&H.loaded)return true;
 if(!H||!H.loading){S.hman[k]={rows:{},loaded:false,loading:true};loadHman(k).then(()=>render()).catch(e=>{S.hman[k]={rows:{},loaded:true,err:err(e)};render()})}
 return false}
function manRow(p,rec){
 rec=rec||{};const mode=rec.mode||(p.pay_type==='hourly'?'hourly':'amount');
 const h=+rec.h||0,rate=(rec.rate!=null&&rec.rate!=='')?+rec.rate:(mode==='hourly'?(+p.base_amount||0):0);
 const sal=mode==='hourly'?Math.round(h*rate):((rec.sal!=null&&rec.sal!=='')?+rec.sal:(p.pay_type==='monthly'?(+p.base_amount||0):0));
 const bonus=+rec.bonus||0,adv=+rec.adv||0,ins=+rec.ins||0,total=sal+bonus;
 return{mode,h,rate,sal,bonus,adv,ins,total,rem:total-adv-ins}}
function manList(){const m=hrMonth(),k=hmKey(),H=S.hman[k]||{rows:{}};return activePeople().map(p=>({p,c:manRow(p,H.rows[p.id])}))}
function viewHrManual(){
 const m=hrMonth(),k=hmKey();
 if(!ensureHman(k))return `<div class="card"><h2>جدول حقوق (مجموع ورود دستی)</h2>${monthBar()}</div><p class="muted">در حال بارگذاری…</p>`;
 const H=S.hman[k],L=manList(),T=f=>L.reduce((s,x)=>s+x.c[f],0);
 const num=(f,c,dis)=>`<input data-f="${f}" data-money inputmode="numeric" value="${c[f]?fmtNum(c[f]):''}" ${dis?'disabled':''} style="min-width:105px">`;
 return `<div class="card"><h2>جدول حقوق (مجموع ورود دستی) — ${MONTHS[m.m-1]} ${faTxt(m.y)}</h2>${monthBar()}
 <div class="row"><button class="chip" id="hmFill">پر کردن از محاسبه سیستمی</button><button class="chip" id="hmXl">خروجی اکسل</button><button class="chip" id="hmCsv">خروجی CSV</button><button class="chip" id="hmPr">چاپ لیست</button><span class="muted" id="hmSt" style="font-size:12px"></span></div>
 <div class="hint">همه مبالغ ریال. «ساعتی»: مبلغ حقوق = ساعت کارکرد × نرخ ساعتی. «مبلغ ثابت»: حقوق را مستقیم وارد کنید (برای ماهانه‌ها پیش‌فرض حقوق پایه نفر است). جمع کل حقوق = حقوق + پاداش؛ مانده = جمع کل − (مساعده و خرید + کسر بیمه). تغییرات خودکار ذخیره می‌شود.</div>${H.err?`<div class="err">${esc(H.err)}</div>`:''}
 <div class="scroll"><table class="hrt" id="hmT"><tr><th>نام</th><th>ساعت کارکرد</th><th>نوع محاسبه</th><th>نرخ ساعتی</th><th>مبلغ حقوق</th><th>پاداش</th><th>مساعده و خرید</th><th>کسر بیمه</th><th>جمع کل حقوق</th><th>مانده</th></tr>
 ${L.map(({p,c})=>`<tr data-p="${esc(p.id)}"><td style="text-align:right;white-space:nowrap"><b>${esc(p.name)}</b></td>
  <td><input data-f="h" inputmode="decimal" value="${c.h||''}" style="width:80px"></td>
  <td><select data-f="mode"><option value="amount" ${c.mode==='amount'?'selected':''}>مبلغ ثابت</option><option value="hourly" ${c.mode==='hourly'?'selected':''}>ساعتی</option></select></td>
  <td>${num('rate',c,c.mode!=='hourly')}</td><td>${num('sal',c,c.mode==='hourly')}</td><td>${num('bonus',c)}</td><td>${num('adv',c)}</td><td>${num('ins',c)}</td>
  <td class="tot"><b>${fa(c.total)}</b></td><td class="rem"><b>${fa(c.rem)}</b></td></tr>`).join('')||'<tr><td colspan="10" class="muted">نفری ثبت نشده</td></tr>'}
 <tr style="font-weight:700;background:var(--bg)" id="hmTot"><td>جمع</td><td>${faTxt(+T('h').toFixed(2))}</td><td></td><td></td><td>${fa(T('sal'))}</td><td>${fa(T('bonus'))}</td><td>${fa(T('adv'))}</td><td>${fa(T('ins'))}</td><td>${fa(T('total'))}</td><td>${fa(T('rem'))}</td></tr></table></div>
 <div class="mt" style="margin-top:12px"><div><small>جمع کل حقوق</small><b id="hmGT">${fa(T('total'))}</b></div><div class="okc"><small>جمع کل مانده</small><b id="hmGR">${fa(T('rem'))}</b></div></div></div>`}
function manHeaderRows(){
 const m=hrMonth(),L=manList(),T=f=>L.reduce((s,x)=>s+x.c[f],0);
 const head=['نام','سمت','ساعت کارکرد','نوع محاسبه','نرخ ساعتی','مبلغ حقوق','پاداش','مساعده و خرید','کسر بیمه','جمع کل حقوق','مانده'];
 const rows=[head].concat(L.map(({p,c})=>[p.name,p.position||'',c.h,c.mode==='hourly'?'ساعتی':'مبلغ ثابت',c.mode==='hourly'?c.rate:'',c.sal,c.bonus,c.adv,c.ins,c.total,c.rem]));
 rows.push(['جمع','',+T('h').toFixed(2),'','',T('sal'),T('bonus'),T('adv'),T('ins'),T('total'),T('rem')]);
 return rows}
async function saveHman(k){
 const H=S.hman[k];const el=$('#hmSt');if(el)el.textContent='در حال ذخیره…';
 try{await sb('/rest/v1/ord_meta?on_conflict=key',{method:'POST',auth:true,body:{key:'hrman:'+k,value:{rows:H.rows,at:new Date().toISOString(),by:(me&&me.name)||''}},prefer:'resolution=merge-duplicates,return=minimal'});
  const e2=$('#hmSt');if(e2)e2.textContent='ذخیره شد ✓'}
 catch(e){const e2=$('#hmSt');if(e2)e2.textContent='';note('ذخیره نشد: '+err(e),5000)}}
function bindHrManual(){
 bindMonthBar();const k=hmKey(),H=S.hman[k];if(!H||!H.loaded)return;
 let tm;const sched=()=>{clearTimeout(tm);tm=setTimeout(()=>saveHman(k),700);const el=$('#hmSt');if(el)el.textContent='…'};
 const tbl=$('#hmT');
 const recalcTotals=()=>{const L=manList(),T=f=>L.reduce((s,x)=>s+x.c[f],0),r=$('#hmTot');
  if(r){const tds=r.children;tds[1].textContent=faTxt(+T('h').toFixed(2));tds[4].textContent=fa(T('sal'));tds[5].textContent=fa(T('bonus'));tds[6].textContent=fa(T('adv'));tds[7].textContent=fa(T('ins'));tds[8].textContent=fa(T('total'));tds[9].textContent=fa(T('rem'))}
  $('#hmGT').textContent=fa(T('total'));$('#hmGR').textContent=fa(T('rem'))};
 $$('tr[data-p]',tbl).forEach(tr=>{
  const pid=tr.dataset.p,p=hrS().people.find(x=>x.id===pid);
  const upd=(ev)=>{
   const g=f=>tr.querySelector('[data-f="'+f+'"]'),rec=H.rows[pid]||{};
   const mode=g('mode').value;
   rec.mode=mode;rec.h=toNum(g('h').value)||0;rec.bonus=toNum(g('bonus').value)||0;rec.adv=toNum(g('adv').value)||0;rec.ins=toNum(g('ins').value)||0;
   if(mode==='hourly'){rec.rate=g('rate').value.trim()===''?(+p.base_amount||0):(toNum(g('rate').value)||0);delete rec.sal}
   else{rec.sal=g('sal').value.trim()===''?null:(toNum(g('sal').value)||0)}
   H.rows[pid]=rec;
   const c=manRow(p,rec);
   g('rate').disabled=mode!=='hourly';g('sal').disabled=mode==='hourly';
   if(ev&&ev.target&&ev.target.dataset.f==='mode'){g('rate').value=c.rate?fmtNum(c.rate):'';}
   if(mode==='hourly')g('sal').value=c.sal?fmtNum(c.sal):''; else if(rec.sal==null)g('sal').value=c.sal?fmtNum(c.sal):'';
   tr.querySelector('.tot').innerHTML='<b>'+fa(c.total)+'</b>';tr.querySelector('.rem').innerHTML='<b>'+fa(c.rem)+'</b>';
   recalcTotals();sched()};
  $$('input,select',tr).forEach(e=>{e.addEventListener('input',upd);e.addEventListener('change',upd)})});
 $('#hmFill').onclick=()=>{if(!confirm('اطلاعات این ماه با محاسبه سیستمی روزانه پر شود؟ (مقادیر فعلی همین ماه جایگزین می‌شود)'))return;
  const m=hrMonth();activePeople().forEach(p=>{const c=calcPay(p,m.y,m.m);H.rows[p.id]={mode:'amount',h:+(c.R.workMin/60).toFixed(2),sal:c.basePay+c.otPay-c.shortDed,bonus:c.plus,adv:c.minus,ins:(H.rows[p.id]&&H.rows[p.id].ins)||0}});
  saveHman(k);render()};
 const fname=()=>{const m=hrMonth();return 'payroll-'+m.y+'-'+pad(m.m)};
 $('#hmCsv').onclick=()=>{const r=manHeaderRows(),h=r[0];download(fname()+'.csv','﻿'+r.map(x=>x.map(v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"').join(',')).join('\r\n'))};
 $('#hmXl').onclick=()=>{const blob=buildXlsx([{name:'لیست حقوق',rows:manHeaderRows()}]),u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=fname()+'.xlsx';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(u);a.remove()},800)};
 $('#hmPr').onclick=()=>{const m=hrMonth(),r=manHeaderRows();
  const html=`<div class="slip"><h2 style="text-align:center">لیست حقوق — ${MONTHS[m.m-1]} ${faTxt(m.y)}</h2><table style="min-width:0">${r.map((row,i)=>`<tr${i===0||i===r.length-1?' style="font-weight:700;background:var(--bg)"':''}>${row.map((v,j)=>`<${i===0?'th':'td'}>${typeof v==='number'?(j===2?faTxt(v):fa(v)):esc(v)}</${i===0?'th':'td'}>`).join('')}</tr>`).join('')}</table></div>`;
  const md=modal(`<div class="noprint row" style="justify-content:space-between"><h2 style="margin:0">چاپ لیست حقوق</h2><span class="row"><button class="btn" id="pp">چاپ</button><button class="btn sec" id="pc">بستن</button></span></div>${html}`);md.classList.add('print-target');$('#pc',md).onclick=()=>md.close();$('#pp',md).onclick=()=>window.print()}}

/* ---- فیش حقوقی دستی ---- */
function slipManHtml(p,y,m,c){
 const row=(a,b,bold)=>`<tr${bold?' style="font-weight:700;background:var(--bg)"':''}><td style="text-align:right">${a}</td><td>${b}</td></tr>`;
 return `<div class="slip"><h2 style="text-align:center">فیش حقوقی (مجموع ماهانه) — ${MONTHS[m-1]} ${faTxt(y)}</h2><table style="min-width:0"><tbody>${row('نام و نام خانوادگی','<b>'+esc(p.name)+'</b>')}${row('سمت',esc(p.position||'—'))}
  ${row('ساعت کارکرد',faTxt(+c.h.toFixed(2)))}${c.mode==='hourly'?row('نرخ ساعتی (ریال)',fa(c.rate)):''}${row('مبلغ حقوق (ریال)',fa(c.sal))}${row('پاداش',fa(c.bonus))}${row('جمع کل حقوق',fa(c.total),true)}
  ${row('مساعده و خرید','−'+fa(c.adv))}${row('کسر بیمه','−'+fa(c.ins))}${row('مانده قابل پرداخت (ریال)',fa(c.rem),true)}</tbody></table>
  <div class="row" style="justify-content:space-between;margin-top:30px"><span>امضای کارمند</span><span>امضای مدیر</span></div></div>`}
function viewHrSlipMan(){
 const m=hrMonth(),k=hmKey();
 if(!ensureHman(k))return `<div class="card"><h2>فیش حقوقی (مجموع دستی)</h2>${monthBar()}</div><p class="muted">در حال بارگذاری…</p>`;
 const ppl=activePeople(),pid=S.hslp||'',H=S.hman[k];const list=pid?ppl.filter(p=>p.id===pid):ppl;
 return `<div class="card"><h2>فیش حقوقی (مجموع ورود دستی) — ${MONTHS[m.m-1]} ${faTxt(m.y)}</h2>${monthBar()}<div class="row"><div class="fld"><label>نمایش فیش</label><select id="hlP"><option value="">همه نفرات</option>${ppl.map(x=>`<option value="${esc(x.id)}" ${x.id===pid?'selected':''}>${esc(x.name)}</option>`).join('')}</select></div><button class="btn" id="hlPrint">چاپ</button></div><div class="hint">اطلاعات این فیش‌ها از «حقوق ← مجموع (ورود دستی)» خوانده می‌شود.</div></div>
 <div class="print-area">${list.map(p=>`<div class="card">${slipManHtml(p,m.y,m.m,manRow(p,H.rows[p.id]))}</div>`).join('')||'<div class="muted">نفری ثبت نشده</div>'}</div>`}
function bindHrSlipMan(){bindMonthBar();const sel=$('#hlP');if(!sel)return;sel.onchange=e=>{S.hslp=e.target.value;render()};
 $('#hlPrint').onclick=()=>{const html=$('.print-area').innerHTML;const m=modal(`<div class="noprint row" style="justify-content:space-between"><h2 style="margin:0">چاپ فیش‌ها</h2><span class="row"><button class="btn" id="pp">چاپ</button><button class="btn sec" id="pc">بستن</button></span></div>${html}`);m.classList.add('print-target');$('#pc',m).onclick=()=>m.close();$('#pp',m).onclick=()=>window.print()}}

/* ---------- ۶) فروش: تعداد فاکتور و میانگین سبد ---------- */
function invOf(r){const v=(S.salesInv||{})[r.day];if(v!=null&&v!=='')return +v||0;
 const mm=/(\d+)\s*فاکتور/.exec(toEn(r.note||''));return mm?(+mm[1]||0):0}
async function saveInv(day,n){
 const cur=await sb('/rest/v1/ord_meta?key=eq.sales_inv&select=*',{auth:true}).catch(()=>[]);
 const map=Object.assign({},(cur&&cur[0]&&cur[0].value&&typeof cur[0].value==='object')?cur[0].value:(S.salesInv||{}));
 if(n>0)map[day]=n;else delete map[day];
 await sb('/rest/v1/ord_meta?on_conflict=key',{method:'POST',auth:true,body:{key:'sales_inv',value:map},prefer:'resolution=merge-duplicates,return=minimal'});
 S.salesInv=map}

/* ---------- ۷) خلاصه‌ی مبلغ روز در سطر «یادآوری ۳ روز» ---------- */

/* ---- QR (بایت‌مد، سطح M، نسخه ۱ تا ۱۰) ---- */
function qrMatrix(text){
 const data=Array.from(new TextEncoder().encode(text));
 const ECC=[0,10,16,26,18,24,16,18,22,22,26],NB=[0,1,1,2,2,2,4,4,4,5,5];
 const raw=v=>{let r=(16*v+128)*v+64;if(v>=2){const a=Math.floor(v/7)+2;r-=(25*a-10)*a-55;if(v>=7)r-=36}return r};
 let ver=0;for(let v=1;v<=6;v++){const dc=Math.floor(raw(v)/8)-ECC[v]*NB[v];if(4+(v<10?8:16)+8*data.length<=dc*8){ver=v;break}}
 if(!ver)throw new Error('آدرس برای QR بیش از حد طولانی است (حداکثر ۱۰۶ بایت)');
 const dcw=Math.floor(raw(ver)/8)-ECC[ver]*NB[ver],bits=[];
 const put=(val,n)=>{for(let i=n-1;i>=0;i--)bits.push((val>>>i)&1)};
 put(4,4);put(data.length,ver<10?8:16);data.forEach(b=>put(b,8));
 put(0,Math.min(4,dcw*8-bits.length));while(bits.length%8)bits.push(0);
 const cw=[];for(let i=0;i<bits.length;i+=8){let b=0;for(let j=0;j<8;j++)b=(b<<1)|bits[i+j];cw.push(b)}
 for(let p=0xEC;cw.length<dcw;p^=0xEC^0x11)cw.push(p);
 const mul=(x,y)=>{let z=0;for(let i=7;i>=0;i--){z=(z<<1)^((z>>>7)*0x11D);z^=((y>>>i)&1)*x}return z};
 const divisor=d=>{const r=new Array(d).fill(0);r[d-1]=1;let root=1;for(let i=0;i<d;i++){for(let j=0;j<d;j++){r[j]=mul(r[j],root);if(j+1<d)r[j]^=r[j+1]}root=mul(root,2)}return r};
 const remd=(d,dv)=>{const r=dv.map(()=>0);for(const b of d){const f=b^r.shift();r.push(0);dv.forEach((c,i)=>{r[i]^=mul(c,f)})}return r};
 const nb=NB[ver],el=ECC[ver],rc=Math.floor(raw(ver)/8),ns=nb-rc%nb,sl=Math.floor(rc/nb),dv=divisor(el),blocks=[];
 for(let i=0,k=0;i<nb;i++){const d=cw.slice(k,k+sl-el+(i<ns?0:1));k+=d.length;const e=remd(d,dv);if(i<ns)d.push(0);blocks.push(d.concat(e))}
 const all=[];for(let i=0;i<blocks[0].length;i++)blocks.forEach((b,j)=>{if(i!==sl-el||j>=ns)all.push(b[i])});
 const size=ver*4+17,M=[],F=[];for(let i=0;i<size;i++){M.push(new Array(size).fill(false));F.push(new Array(size).fill(false))}
 const set=(x,y,v)=>{M[y][x]=!!v;F[y][x]=true};
 for(let i=0;i<size;i++){set(6,i,i%2===0);set(i,6,i%2===0)}
 const finder=(x,y)=>{for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const d=Math.max(Math.abs(dx),Math.abs(dy)),xx=x+dx,yy=y+dy;if(xx>=0&&xx<size&&yy>=0&&yy<size)set(xx,yy,d!==2&&d!==4)}};
 finder(3,3);finder(size-4,3);finder(3,size-4);
 let ap=[];if(ver>1){const n=Math.floor(ver/7)+2,st=Math.ceil((ver*4+4)/(n*2-2))*2;ap=[6];for(let p=size-7;ap.length<n;p-=st)ap.splice(1,0,p)}
 ap.forEach((a,i)=>ap.forEach((b,j)=>{if((i===0&&j===0)||(i===0&&j===ap.length-1)||(i===ap.length-1&&j===0))return;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(a+dx,b+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1)}));
 const fmt=mask=>{const d=(0<<3)|mask;let r=d;for(let i=0;i<10;i++)r=(r<<1)^((r>>>9)*0x537);const b=((d<<10)|r)^0x5412,g=i=>((b>>>i)&1)!==0;
  for(let i=0;i<=5;i++)set(8,i,g(i));set(8,7,g(6));set(8,8,g(7));set(7,8,g(8));for(let i=9;i<15;i++)set(14-i,8,g(i));
  for(let i=0;i<8;i++)set(size-1-i,8,g(i));for(let i=8;i<15;i++)set(8,size-15+i,g(i));set(8,size-8,true)};
 fmt(0);
 if(ver>=7){let r=ver;for(let i=0;i<12;i++)r=(r<<1)^((r>>>11)*0x1F25);const b=(ver<<12)|r;for(let i=0;i<18;i++){const v=((b>>>i)&1)!==0,a=size-11+i%3,c=Math.floor(i/3);set(a,c,v);set(c,a,v)}}
 let i=0;for(let right=size-1;right>=1;right-=2){if(right===6)right=5;for(let vert=0;vert<size;vert++)for(let j=0;j<2;j++){const x=right-j,up=((right+1)&2)===0,y=up?size-1-vert:vert;if(!F[y][x]&&i<all.length*8){M[y][x]=((all[i>>>3]>>>(7-(i&7)))&1)!==0;i++}}}
 const mk=[(x,y)=>(x+y)%2===0,(x,y)=>y%2===0,(x,y)=>x%3===0,(x,y)=>(x+y)%3===0,(x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2===0,(x,y)=>x*y%2+x*y%3===0,(x,y)=>(x*y%2+x*y%3)%2===0,(x,y)=>((x+y)%2+x*y%3)%2===0];
 const apply=m=>{for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(!F[y][x]&&mk[m](x,y))M[y][x]=!M[y][x]};
 const pen=()=>{let p=0;for(let y=0;y<size;y++){let run=1;for(let x=1;x<size;x++){if(M[y][x]===M[y][x-1]){run++;if(run===5)p+=3;else if(run>5)p++}else run=1}}
  for(let x=0;x<size;x++){let run=1;for(let y=1;y<size;y++){if(M[y][x]===M[y-1][x]){run++;if(run===5)p+=3;else if(run>5)p++}else run=1}}
  for(let y=0;y<size-1;y++)for(let x=0;x<size-1;x++)if(M[y][x]===M[y][x+1]&&M[y][x]===M[y+1][x]&&M[y][x]===M[y+1][x+1])p+=3;return p};
 let best=0,bp=1e9;for(let m=0;m<8;m++){apply(m);fmt(m);const p=pen();if(p<bp){bp=p;best=m}apply(m)}
 apply(best);fmt(best);return M}
function qrSvg(text,px){const M=qrMatrix(text),n=M.length,q=4;let d='';
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(M[y][x])d+=`M${x+q},${y+q}h1v1h-1z`;
 const s=n+q*2;return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s} ${s}" width="${px||260}" height="${px||260}" shape-rendering="crispEdges"><rect width="${s}" height="${s}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`}
/* ================= نسخه ۳: کالا برای مسئول، QR شرکت، انتشار کاتالوگ، پشتیبان روزانه ================= */
const WASTE_COL='ضایعات',IMG_COL='لینک تصویر',STOCK_RE=/موجودی|انبار|stock|ضایعات|تعداد|qty|مقدار/i;
function isBuyCol(c){return /خرید|cost|purchase|buy/i.test(String(c))}
function virtCols(){const c=S.cat&&S.cat.cols;if(!c||!c.length)return;
 if(!c.some(x=>/ضایعات/.test(x)))c.push(WASTE_COL);
 if(!c.some(x=>IMGCOL.test(x)))c.push(IMG_COL)}
function catCodeCol(){const c=S.cat.cols;return (S.cat.meta&&S.cat.meta.keyCol&&c.includes(S.cat.meta.keyCol)?S.cat.meta.keyCol:null)||c.find(x=>/بارکد|کد|code|barcode/i.test(x))||''}
function imgSearch(kind,q){const e=encodeURIComponent(q||'');
 const u={digikala:'https://www.digikala.com/search/?q='+e,torob:'https://torob.com/search/?query='+e,okala:'https://www.okala.com/search?q='+e}[kind];
 if(u){const w=window.open(u,'_blank');if(w){try{w.opener=null}catch(e){}}else location.href=u}}
/* همگام‌سازی ضایعات ستون کالا از لیست مرجوعی */
function bindWasteSync(){const b=$('#cgWs');if(!b)return;
 b.onclick=async()=>{try{await ensureRet();const R=S.ret;if(!R.rows.length){note('لیست مرجوعی خالی است؛ ابتدا از زیرتب «لیست مرجوعی» فایل را وارد کنید');return}
  const qc=R.cols.find(c=>/ضایعات|مرجوع|تعداد|qty|مقدار/i.test(c));if(!qc){note('ستون تعداد/ضایعات در لیست مرجوعی پیدا نشد');return}
  const rk=R.cols.find(c=>/بارکد|کد|code/i.test(c)),rn=R.cols.find(c=>/نام|عنوان|شرح|کالا/i.test(c)),ck=catCodeCol(),cn=catNameCol();
  const sum=new Map();R.rows.forEach(r=>{const q=toNum(r[qc]);if(!q)return;const k=rk&&ck?'c:'+norm(String(r[rk]||'')):'n:'+norm(String(r[rn]||'')),k2='n:'+norm(String(r[rn]||''));
   sum.set(k,(sum.get(k)||0)+q);if(k!==k2)sum.set(k2,(sum.get(k2)||0)+0)});
  const chg=[];S.cat.rows.forEach(r=>{const k=rk&&ck?'c:'+norm(String(r[ck]||'')):'n:'+norm(String(r[cn]||''));if(!sum.has(k))return;const v=sum.get(k);if((+r[WASTE_COL]||0)!==v)chg.push([r,v])});
  if(!chg.length){note('کالایی برای تغییر پیدا نشد (مطابقت با بارکد/کد یا نام)');return}
  if(!confirm(fa(chg.length)+' کالا ستون ضایعات‌شان از لیست مرجوعی بروز شود؟'))return;
  b.disabled=true;let ok=0;
  for(let i=0;i<chg.length;i+=8){await Promise.all(chg.slice(i,i+8).map(async([r,v])=>{const d=Object.assign({},r);delete d.__id;d[WASTE_COL]=v;await sb(`/rest/v1/ord_catalog?id=eq.${r.__id}`,{method:'PATCH',auth:true,body:{data:d}});r[WASTE_COL]=v;_sc.delete(r);ok++}))}
  await IDB.set('catalog',S.cat);note(fa(ok)+' کالا بروز شد ✓');render()}catch(e){note('خطا: '+err(e))}finally{b.disabled=false}}}
/* QR ثبت مشخصات شرکت */
const siteBase=()=>location.protocol.indexOf('http')===0?location.href.split('#')[0].split('?')[0]:'https://ofoghplus.github.io/Vizit/';
function viewQr(){const u=siteBase()+'?company';let svg='';try{svg=qrSvg(u,280)}catch(e){svg='<p class="muted">'+esc(err(e))+'</p>'}
 return `<div class="card" style="text-align:center"><h2>QR ثبت مشخصات شرکت</h2><p class="muted">ویزیتور با اسکن این کد، فرم ثبت و اصلاح مشخصات شرکت را باز می‌کند (نام شرکت، برندها، سرپرست، مدیر فروش و شماره‌ها). مشخصات با شماره موبایل خودش ثبت می‌شود و در «اطلاعات ← درخواست‌ها» برای بررسی و اعمال دیده می‌شود.</p>
 <div id="qrBox" style="display:inline-block;background:#fff;padding:8px;border-radius:12px;border:1px solid var(--line)">${svg}</div>
 <p dir="ltr" style="word-break:break-all"><b>${esc(u)}</b></p>
 <div class="row" style="justify-content:center"><button class="btn" id="qrCopy">کپی لینک</button><button class="btn sec" id="qrPrint">چاپ</button><button class="btn sec" id="qrDl">دانلود SVG</button></div></div>`}
function bindQr(){const u=siteBase()+'?company';const c=$('#qrCopy');if(!c)return;
 c.onclick=async()=>{try{await navigator.clipboard.writeText(u);note('کپی شد ✓')}catch(e){prompt('لینک را کپی کنید',u)}};
 $('#qrDl').onclick=()=>download('company-qr.svg',qrSvg(u,600),'image/svg+xml');
 $('#qrPrint').onclick=()=>{const w=window.open('','_blank');if(!w){note('پنجره چاپ مسدود شد');return}
  w.document.write(`<!doctype html><html dir="rtl" lang="fa"><meta charset="utf-8"><title>QR</title><body style="font-family:Tahoma,sans-serif;text-align:center;padding:30px"><h2>ثبت مشخصات شرکت — افق پلاس</h2><p>برای ثبت یا اصلاح مشخصات شرکت، کد را اسکن کنید</p>${qrSvg(u,360)}<p dir="ltr">${esc(u)}</p><script>setTimeout(function(){print()},300)<\/script>`);w.document.close()}}
/* پشتیبان خودکار روزانه (هنگام باز شدن برنامه توسط مدیر) */
/* انتشار کاتالوگ برای سفارش‌گیری آنلاین مشتری */
/* ---- فروش: تعداد مرجوعی و ترتیب روش‌ها ---- */
const SM_ORDER=[/^نقد/,/کارت\s*به\s*کارت|c2c/i,/اقتصاد/,/کالا\s*برگ|kalabarg/i,/کوروش|kourosh/i,/تارا|tara/i,/تخفیف/,/نسیه|credit/i];
function ordMethods(){const ix=m=>{const i=SM_ORDER.findIndex(r=>r.test(m.n||'')||r.test(m.k||''));return i<0?2.5:i};return S.salesMethods.map((m,i)=>[m,i]).sort((a,b)=>ix(a[0])-ix(b[0])||a[1]-b[1]).map(x=>x[0])}
function ordList(list){const ex=list.filter(m=>!S.salesMethods.some(s=>s.k===m.k));return ordMethods().concat(ex)}
function retn(r){const v=(S.salesRetn||{})[r.day];return v!=null&&v!==''?(+v||0):0}
async function saveRetn(day,n){const cur=await sb('/rest/v1/ord_meta?key=eq.sales_retn&select=*',{auth:true}).catch(()=>[]);
 const map=Object.assign({},(cur&&cur[0]&&cur[0].value&&typeof cur[0].value==='object')?cur[0].value:(S.salesRetn||{}));
 if(n>0)map[day]=n;else delete map[day];
 await sb('/rest/v1/ord_meta?on_conflict=key',{method:'POST',auth:true,body:{key:'sales_retn',value:map},prefer:'resolution=merge-duplicates,return=minimal'});S.salesRetn=map}

/* ---- لینک تصویر: خروجی و ورود ---- */
function bindImgTools(){const ex=$('#cgIx'),im=$('#cgIi');if(!ex)return;
 const cols=()=>{virtCols();const ic=catImgCol(),ck=catCodeCol(),cn=catNameCol();return {ic,ck,cn}};
 ex.onclick=()=>{const {ic,ck,cn}=cols(),l=[];if(ck)l.push([ck,ck]);l.push([cn,cn],[ic,ic]);download('catalog-images.csv',csv(S.cat.rows.map(r=>r),l))};
 im.onclick=()=>{const f=document.createElement('input');f.type='file';f.accept='.xlsx,.xlsm,.csv,.txt,.tsv';
  f.onchange=async()=>{try{const file=f.files[0];if(!file)return;const t=await readTable(file),{ic,ck,cn}=cols();
   const hi=t.headers.findIndex(h=>IMGCOL.test(h)||/لینک|url|link/i.test(h)),hk=ck?t.headers.findIndex(h=>h===ck||/بارکد|کد|code/i.test(h)):-1,hn=t.headers.findIndex(h=>h===cn||/نام|عنوان|شرح/i.test(h));
   if(hi<0||(hk<0&&hn<0))throw new Error('ستون لینک تصویر و ستون کد یا نام در فایل پیدا نشد');
   const mk=new Map(),mn=new Map();t.rows.forEach(r=>{const u=String(r[hi]||'').trim();if(!/^https?:\/\//i.test(u))return;if(hk>=0&&r[hk]!=='')mk.set(norm(String(r[hk])),u);if(hn>=0)mn.set(norm(String(r[hn])),u)});
   const chg=[];S.cat.rows.forEach(r=>{const u=(ck&&mk.get(norm(String(r[ck]||''))))||mn.get(norm(String(r[cn]||'')));if(u&&r[ic]!==u)chg.push([r,u])});
   if(!chg.length){note('لینک جدیدی برای کالاها پیدا نشد');return}
   if(!confirm(fa(chg.length)+' کالا لینک تصویر بگیرند؟'))return;let ok=0;
   for(let i=0;i<chg.length;i+=8){await Promise.all(chg.slice(i,i+8).map(async([r,u])=>{const d=Object.assign({},r);delete d.__id;d[ic]=u;await sb(`/rest/v1/ord_catalog?id=eq.${r.__id}`,{method:'PATCH',auth:true,body:{data:d}});r[ic]=u;ok++}))}
   await IDB.set('catalog',S.cat);note(fa(ok)+' لینک تصویر ثبت شد ✓');render()}catch(e){note('خطا: '+err(e))}};f.click()}}
/* ================= یادداشت و برنامه‌ریزی (داشبورد) ================= */
const NOTE_RM=[[-1,'بدون یادآوری'],[0,'سر وقت'],[5,'۵ دقیقه قبل'],[15,'۱۵ دقیقه قبل'],[30,'نیم ساعت قبل'],[60,'یک ساعت قبل'],[1440,'یک روز قبل']];
const NOTE_REP=[['none','بدون تکرار'],['daily','هر روز'],['weekly','هر هفته'],['monthly','هر ماه']];
const NOTE_PR=[[0,'کم'],[1,'معمولی'],[2,'مهم']];
const nKey=()=>(S.sec==='mfin'?'notes:mf:':'notes:')+((me&&me.id)||'local');
function nInit(){if(S.notes&&S.notes.k===nKey())return;let items=[];try{items=JSON.parse(localStorage.getItem('ord_'+nKey())||'[]')}catch(e){}
 S.notes={k:nKey(),items:Array.isArray(items)?items:[],tab:'today',cat:'',q:'',synced:false}}
async function nSync(){nInit();if(S.notes.synced)return;S.notes.synced=true;
 try{const r=await sb('/rest/v1/ord_meta?key=eq.'+encodeURIComponent(nKey())+'&select=*',{auth:true});const rem=r&&r[0]&&r[0].value&&Array.isArray(r[0].value.items)?r[0].value.items:null;
  if(rem){const m=new Map();S.notes.items.concat(rem).forEach(x=>{const o=m.get(x.id);if(!o||(x.u||0)>(o.u||0))m.set(x.id,x)});S.notes.items=[...m.values()].filter(x=>!x.del||(Date.now()-(x.u||0))<30*864e5);nSave(true)}}catch(e){}
 if((S.sec==='dash'&&S.subs.dash==='notes')||(S.sec==='mfin'&&S.subs.mfin==='rem'))render()}
let nTm;
function nSave(skipRender){try{localStorage.setItem('ord_'+nKey(),JSON.stringify(S.notes.items))}catch(e){}
 clearTimeout(nTm);nTm=setTimeout(()=>{sb('/rest/v1/ord_meta?on_conflict=key',{method:'POST',auth:true,body:{key:nKey(),value:{items:S.notes.items,at:Date.now()}},prefer:'resolution=merge-duplicates,return=minimal'}).catch(()=>{})},800)}
const nLive=()=>S.notes.items.filter(x=>!x.del);
function nDue(x){if(!x.d)return null;const p=parseDate(x.d);if(!p)return null;try{return new Date(JC.jToIso(p.y,p.m,p.d)+'T'+(x.tm||'09:00')+':00+03:30').getTime()}catch(e){return null}}
function nWhen(x){if(!x.d)return 'بدون تاریخ';const tk=fmtD(todayJ()),p=parseDate(x.d),t=parseDate(tk);let lab=faTxt(x.d);
 if(p&&t){const df=j2d(p.y,p.m,p.d)-j2d(t.y,t.m,t.d);lab=df===0?'امروز':df===1?'فردا':df===-1?'دیروز':weekday(p)+' '+faTxt(x.d)}return lab+(x.tm?' · '+faTxt(x.tm):'')}
function nOverdue(x){if(x.done||!x.d)return false;const t=nDue(x);return t!=null&&(x.tm?t<Date.now():x.d<fmtD(todayJ()))}
function nShift(x){const p=parseDate(x.d||fmtD(todayJ()));const k={daily:1,weekly:7,monthly:30}[x.rep]||0;if(!k)return false;const tk=j2d(parseDate(fmtD(todayJ())).y,parseDate(fmtD(todayJ())).m,parseDate(fmtD(todayJ())).d);let n=j2d(p.y,p.m,p.d)+k;while(n<tk)n+=k;x.d=fmtD(d2j(n));x.fired=null;return true}
function nList(){const N=S.notes,tk=fmtD(todayJ()),q=norm(N.q||'');
 let a=nLive().filter(x=>(!N.cat||x.c===N.cat)&&(!q||norm((x.t||'')+' '+(x.b||'')).includes(q)));
 const f={today:x=>!x.done&&x.d&&x.d<=tk,soon:x=>!x.done&&x.d&&x.d>tk,nodate:x=>!x.done&&!x.d,done:x=>x.done,all:()=>true}[N.tab]||(()=>true);
 a=a.filter(f);return a.sort((x,y)=>(x.done-y.done)||((nDue(x)||9e15)-(nDue(y)||9e15))||((y.p||0)-(x.p||0)))}
function viewNotes(){nInit();nSync();const N=S.notes,tk=fmtD(todayJ()),L=nLive();
 const cnt={today:L.filter(x=>!x.done&&x.d&&x.d<=tk).length,soon:L.filter(x=>!x.done&&x.d&&x.d>tk).length,nodate:L.filter(x=>!x.done&&!x.d).length,done:L.filter(x=>x.done).length,all:L.length};
 const tabs=[['today','امروز و عقب‌افتاده'],['soon','پیش‌رو'],['nodate','بدون تاریخ'],['done','انجام‌شده'],['all','همه']];
 const perm=typeof Notification!=='undefined'?Notification.permission:'denied';
 const rows=nList().map(x=>`<div class="ord ${x.done?'ok':nOverdue(x)?'bad':''}" data-nid="${esc(x.id)}" style="${x.done?'opacity:.65':''}"><div class="row" style="align-items:flex-start;gap:8px;flex-wrap:nowrap"><input type="checkbox" data-nd="${esc(x.id)}" ${x.done?'checked':''} style="width:22px;height:22px;margin-top:3px"><div style="flex:1;min-width:0;cursor:pointer" data-ne="${esc(x.id)}"><b style="${x.done?'text-decoration:line-through':''}">${esc(x.t||'(بدون عنوان)')}</b>
   <div class="meta"><span class="tag">${x.c==='personal'?'🏠 شخصی':'💼 کاری'}</span> ${x.p===2?'<span class="tag warn">مهم</span>':x.p===0?'<span class="tag">کم</span>':''} <span style="${nOverdue(x)?'color:var(--bad);font-weight:700':''}">🕒 ${esc(nWhen(x))}</span>${x.rm>=0&&x.d?' · 🔔':''}${x.rep&&x.rep!=='none'?' · 🔁':''}</div>${x.b?`<div class="muted" style="white-space:pre-line;margin-top:4px">${esc(x.b)}</div>`:''}</div></div></div>`).join('');
 return `<div class="card"><h2>یادداشت و برنامه‌ریزی</h2><p class="muted">برنامه کاری و شخصی خودتان؛ فقط برای حساب خودتان ذخیره می‌شود. یادآوری‌ها هنگام باز بودن برنامه اعلان می‌دهند.</p>
  <div class="row"><button class="btn" id="nAdd">＋ یادداشت / کار جدید</button>${perm==='default'?'<button class="chip" id="nPerm">🔔 فعال‌سازی اعلان</button>':perm==='granted'?'<span class="muted">🔔 اعلان فعال است</span>':'<span class="muted">اعلان مرورگر مسدود است</span>'}</div>
  <div class="chips" style="margin-top:8px">${tabs.map(t=>`<button class="chip ${N.tab===t[0]?'on':''}" data-nt="${t[0]}">${t[1]} (${fa(cnt[t[0]])})</button>`).join('')}</div>
  <div class="row" style="margin-top:6px"><div class="fld" style="flex:2"><input id="nQ" placeholder="جستجو در یادداشت‌ها…" value="${esc(N.q||'')}"></div><div class="fld"><select id="nC"><option value="">همه دسته‌ها</option><option value="work" ${N.cat==='work'?'selected':''}>💼 کاری</option><option value="personal" ${N.cat==='personal'?'selected':''}>🏠 شخصی</option></select></div></div></div>
  <div class="grid">${rows||'<div class="muted">موردی نیست</div>'}</div>`}
function openNote(x){const isNew=!x;x=Object.assign({c:'work',p:1,rm:15,rep:'none',d:fmtD(todayJ()),tm:'',t:'',b:''},x||{});
 const opt=(arr,v)=>arr.map(o=>`<option value="${o[0]}" ${String(o[0])===String(v)?'selected':''}>${o[1]}</option>`).join('');
 const m=modal(`<h2>${isNew?'یادداشت / کار جدید':'ویرایش'}</h2><div class="row">${input('nt_t','عنوان',x.t)}</div><div class="fld"><label>توضیحات</label><textarea id="nt_b" rows="3">${esc(x.b)}</textarea></div>
  <div class="row"><div class="fld"><label>دسته</label><select id="nt_c"><option value="work" ${x.c==='work'?'selected':''}>💼 کاری</option><option value="personal" ${x.c==='personal'?'selected':''}>🏠 شخصی</option></select></div><div class="fld"><label>اولویت</label><select id="nt_p">${opt(NOTE_PR,x.p)}</select></div></div>
  <div class="row"><div class="fld"><label>تاریخ</label><button type="button" class="datebtn" id="nt_dp">${x.d?'📅 '+esc(faTxt(x.d)):'📅 انتخاب تاریخ'}</button></div><div class="fld"><label>ساعت</label><input type="time" id="nt_tm" value="${esc(x.tm||'')}"></div><button type="button" class="chip" id="nt_dc">بدون تاریخ</button></div>
  <div class="row"><div class="fld"><label>یادآوری</label><select id="nt_rm">${opt(NOTE_RM,x.rm)}</select></div><div class="fld"><label>تکرار</label><select id="nt_rp">${opt(NOTE_REP,x.rep)}</select></div></div>
  <div class="row" style="margin-top:10px"><button class="btn" id="nt_s">ذخیره</button>${isNew?'':'<button class="btn red" id="nt_x">حذف</button>'}<button class="btn sec" id="nt_c2">انصراف</button></div>`);
 let d=x.d;$('#nt_c2',m).onclick=()=>m.close();
 $('#nt_dp',m).onclick=()=>{const p=parseDate(d)||todayJ();JC.openPicker(JC.jToIso(p.y,p.m,p.d),(iso,j)=>{d=fmtD(j);$('#nt_dp',m).textContent='📅 '+faTxt(d)})};
 $('#nt_dc',m).onclick=()=>{d='';$('#nt_dp',m).textContent='📅 انتخاب تاریخ'};
 $('#nt_s',m).onclick=()=>{const t=$('#nt_t',m).value.trim();if(!t){note('عنوان را بنویسید');return}
  const o=isNew?{id:'n'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),done:false}:x;
  Object.assign(o,{t,b:$('#nt_b',m).value.trim(),c:$('#nt_c',m).value,p:+$('#nt_p',m).value,d,tm:$('#nt_tm',m).value,rm:+$('#nt_rm',m).value,rep:$('#nt_rp',m).value,u:Date.now(),fired:null});
  if(isNew)S.notes.items.push(o);else{const i=S.notes.items.findIndex(z=>z.id===o.id);if(i>=0)S.notes.items[i]=o}
  nSave();m.close();render();noteTick()};
 const dx=$('#nt_x',m);if(dx)dx.onclick=()=>{if(!confirm('حذف شود؟'))return;const it=S.notes.items.find(z=>z.id===x.id);if(it){it.del=true;it.u=Date.now()}nSave();m.close();render()}}
function bindNotes(){const N=S.notes;if(!$('#nAdd'))return;
 $('#nAdd').onclick=()=>openNote(null);const pm=$('#nPerm');if(pm)pm.onclick=async()=>{try{await Notification.requestPermission()}catch(e){}render()};
 $$('[data-nt]').forEach(b=>b.onclick=()=>{N.tab=b.dataset.nt;render()});
 $('#nC').onchange=e=>{N.cat=e.target.value;render()};let t;$('#nQ').oninput=e=>{N.q=e.target.value;clearTimeout(t);t=setTimeout(()=>{const p=e.target.selectionStart;render();const i=$('#nQ');i.focus();i.setSelectionRange(p,p)},250)};
 $$('[data-ne]').forEach(el=>el.onclick=()=>openNote(S.notes.items.find(z=>z.id===el.dataset.ne)));
 $$('[data-nd]').forEach(c=>c.onchange=()=>{const it=S.notes.items.find(z=>z.id===c.dataset.nd);if(!it)return;it.u=Date.now();
  if(c.checked&&it.rep&&it.rep!=='none'){nShift(it);note('تکرار بعدی: '+nWhen(it))}else it.done=c.checked;nSave();render()})}
function noteTick(){try{if(!me&&!session)return;nInit();const now=Date.now();let fired={};try{fired=JSON.parse(localStorage.getItem('ord_nfired')||'{}')}catch(e){}let ch=false;
 nLive().forEach(x=>{if(x.done||!(x.rm>=0)||!x.d)return;const due=nDue(x);if(due==null)return;const at=due-x.rm*60000,key=x.id+'|'+due+'|'+x.rm;
  if(now>=at&&now<due+6*3600e3&&!fired[key]){fired[key]=now;ch=true;const msg=(x.c==='personal'?'🏠 ':'💼 ')+(x.t||'')+(x.b?' — '+x.b:'');showNote('یادآوری: '+(x.t||''),nWhen(x)+(x.b?'\n'+x.b:''),key).then(ok=>{if(!ok)note('🔔 '+msg,8000)})}});
 if(ch){Object.keys(fired).forEach(k=>{if(now-fired[k]>3*864e5)delete fired[k]});localStorage.setItem('ord_nfired',JSON.stringify(fired))}}catch(e){}}
function noteStart(){if(!window.__ntT){window.__ntT=setInterval(noteTick,30000)}setTimeout(noteTick,1500)}

/* ---- لینک‌ها و دسترسی‌ها (فقط مدیر) ---- */
function viewLinks(){
 if(!isMgr())return '<div class="card"><p class="muted">فقط مدیر</p></div>';
 const B=location.href.split('#')[0].split('?')[0].replace(/[^\/]*$/,'');
 const G=[['مشتریان',[['صفحه معرفی فروشگاه',B+'?shop'],['فروشگاه آنلاین',B+'store.html']]],
  ['ویزیتورها',[['ورود ویزیتور',B+'?visit'],['ثبت اطلاعات شرکت (QR)',B+'?company']]],
  ['مدیریت و مسئولین',[['ورود مدیر / مسئول سفارش',B+'?panel'],['مدیریت فروشگاه آنلاین (سفارش‌ها، کالا، اکسل، تصاویر)',B+'store-admin.html']]],
  ['کارکنان',[['حضور و غیاب (یک لینک برای همه؛ رمز هر نفر = ۸ رقم آخر موبایلش)',B+'?punch']]]];
 return '<div class="card"><h2>لینک‌ها و دسترسی‌ها</h2><p class="muted">هر لینک را کپی کنید و برای گروه مربوط بفرستید.</p></div>'+G.map(g=>`<div class="card"><h3>${esc(g[0])}</h3>${g[1].map(l=>`<div style="margin:8px 0"><b>${esc(l[0])}</b><br><code dir="ltr" style="word-break:break-all">${esc(l[1])}</code><div class="row" style="margin-top:4px"><button class="chip" data-u="${esc(l[1])}" onclick="navigator.clipboard.writeText(this.dataset.u).then(()=>this.textContent='کپی شد ✓')">کپی</button><a class="chip" href="${esc(l[1])}" target="_blank" rel="noopener">باز کردن</a></div></div>`).join('')}</div>`).join('');
}

/* ---- فروشگاه آنلاین داخل پنل ---- */
function storeFrame(){return '<div class="card" style="padding:0"><iframe src="store-admin.html?embed" style="width:100%;height:78vh;border:0;border-radius:14px" title="مدیریت فروشگاه"></iframe></div>'}

/* ---- حضور و غیاب با رمز شخصی (لینک یکسان برای همه) ---- */
function punchSet(){const v=($('#pc_code')||{}).value||'';if(!v.trim())return;PCODE=v.trim();punchState=null;render()}
function punchView(){
 if(!punchCode())return `<section class="card ord-root" data-v="login" style="text-align:center"><h2>ثبت ورود و خروج</h2><p class="muted">رمز شخصی خود را وارد کنید (۸ رقم آخر شمارهٔ موبایلی که در لیست نفرات ثبت شده).</p>
  <div class="row" style="justify-content:center;margin-top:10px"><input id="pc_code" type="password" autocomplete="current-password" placeholder="رمز شخصی" style="max-width:220px" onkeydown="if(event.key==='Enter')ORD.punchSet()"><button class="btn" onclick="ORD.punchSet()">ادامه</button></div></section>`;
 return punchView0()}

/* ---- کاربران: تغییر رمز و دسترسی‌های بیشتر ---- */
function viewUsers(){return `<div class="card"><h2>مسئولان سفارش</h2><p class="muted">هر مسئول همیشه می‌تواند سفارش ثبت کند و فقط سفارش‌های خودش را ویرایش کند و بقیه را ببیند. دسترسی به بخش‌های زیر را برای هر نفر جداگانه تعیین کنید. می‌توانید یک کارمند را هم از «حضور و حقوق ← نفرات» به مسئول سفارش تبدیل کنید.</p>
 <form id="uf" autocomplete="off"><div class="row">${input('u_name','نام و نام خانوادگی')}${input('u_user','نام کاربری (انگلیسی)','','dir="ltr"')}${input('u_pass','رمز عبور (حداقل ۸ حرف)','','dir="ltr"')}</div>
 <div style="margin-top:6px"><b>دسترسی‌ها:</b>${permTree([])}</div>
 <div class="row" style="margin-top:10px"><button class="btn" id="u_add">＋ ساخت مسئول جدید</button></div></form></div>
 <div class="card"><h2>فهرست کاربران</h2>${S.staff.map(u=>`<div style="border-bottom:1px solid var(--line);padding:9px 0" data-id="${esc(u.id)}"><div class="row" style="justify-content:space-between"><span><b>${esc(u.name)}</b> <span class="muted" dir="ltr">${esc(u.username||'')}</span> <span class="tag">${u.role==='manager'?'مدیر':'مسئول سفارش'}</span>${u.active===false?' <span class="tag warn">غیرفعال</span>':''}${u.must_change?' <span class="tag warn">رمز موقت؛ هنوز تغییر نداده</span>':''}</span>
 <span class="row"><button class="btn sec sm" data-a="pw">تغییر رمز</button>${u.role==='manager'?'':'<button class="btn sec sm" data-a="rs">ریست به موبایل</button>'}${u.role==='manager'?'':`<button class="btn sec sm" data-a="tg">${u.active===false?'✔ فعال‌سازی':'⛔ غیرفعال‌کردن'}</button><button class="btn red sm" data-a="rm">حذف</button>`}</span></div>
 ${u.role==='manager'?'<div class="hint">دسترسی کامل</div>':`<details><summary class="hint" style="cursor:pointer">دسترسی‌ها (برای ویرایش باز کنید)</summary>${permTree(u.perms||[])}</details>`}</div>`).join('')}</div>`}
function bindUsers(){
 permBind($('#uf'));
 $('#uf').onsubmit=async e=>{e.preventDefault();$('#u_add').disabled=true;const pp=permCollect($('#uf'));
  try{await createStaff($('#u_name').value.trim()||$('#u_user').value.trim(),$('#u_user').value.trim(),$('#u_pass').value,pp);note('مسئول ساخته شد ✓ نام کاربری و رمز را به او بدهید');await reload()}catch(x){note(err(x));$('#u_add').disabled=false}};
 $$('[data-id]').forEach(el=>{const u=S.staff.find(x=>String(x.id)===el.dataset.id);if(!u)return;
  permBind(el,async()=>{const pp=permCollect(el);try{await DB.save('ord_staff',{id:u.id,perms:pp});u.perms=pp;note('دسترسی‌ها ذخیره شد ✓')}catch(x){note(err(x))}});
  $$('button',el).forEach(b=>b.onclick=async()=>{try{
   if(b.dataset.a==='rs'){const dg=x=>String(x||'').replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace(/\D/g,'');let ph=dg(u.username);if(ph.length<10){const pp=(hrS().people||[]).find(x=>x.name===u.name);ph=dg(pp&&pp.phone)}
    if(ph.length<10){ph=dg(prompt('شمارهٔ موبایل «'+u.name+'» را وارد کنید:')||'');if(ph.length<10)return note('شمارهٔ موبایل کامل نیست')}
    const pw=ph.slice(-8);if(!confirm('رمز «'+u.name+'» به ۸ رقم آخر موبایل ('+pw+') برگردد؟\nدر اولین ورود مجبور به تغییر رمز می‌شود.'))return;
    await sb('/rest/v1/rpc/ord_admin_set_password',{method:'POST',auth:true,body:{p_user:u.id,p_password:pw}});note('رمز ریست شد ✓ رمز موقت: '+pw,8000);await reload();return}
   if(b.dataset.a==='pw'){const pw=prompt('رمز جدید برای «'+u.name+'» (حداقل ۸ حرف):');if(pw===null)return;if(pw.length<8)return note('رمز باید حداقل ۸ حرف باشد');
    if(String(u.id)===String(jwtSub()))await changePassword(pw);else await sb('/rest/v1/rpc/ord_admin_set_password',{method:'POST',auth:true,body:{p_user:u.id,p_password:pw}});note('رمز تغییر کرد ✓ رمز جدید: '+pw+' (به کاربر بدهید؛ در اولین ورود باید عوضش کند)',9000);await reload();return}
   if(b.dataset.a==='tg'){await DB.save('ord_staff',{id:u.id,active:u.active===false});note('انجام شد')}
   else if(confirm('این کاربر حذف شود؟ (سفارش‌های ثبت‌شده‌اش می‌مانند)')){await DB.del('ord_staff',u.id);note('حذف شد')}
   await reload()}catch(x){note(err(x))}})})}

/* ---- تبدیل کارمند (نفرات) به مسئول سفارش ---- */
document.addEventListener('click',async e=>{const a=e.target.closest&&e.target.closest('[data-mkc]');if(!a)return;e.preventDefault();
 try{const p=hrS().people.find(x=>String(x.id)===a.dataset.mkc);if(!p)return;const d=String(p.phone||'').replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace(/\D/g,'');
  if(d.length<10)return note('شمارهٔ موبایل این نفر کامل نیست');const pw=d.slice(-8);
  if(!confirm('برای «'+p.name+'» حساب مسئول سفارش ساخته شود؟\nنام کاربری: '+d+'\nرمز: ۸ رقم آخر موبایل ('+pw+')\nاختیار: ثبت و مشاهدهٔ سفارش‌ها (دسترسی‌های بیشتر را در تنظیمات ← کاربران بدهید).'))return;
  await createStaff(p.name,d,pw,[]);note('حساب مسئول ساخته شد ✓');S.loaded=false}catch(x){note(err(x),5000)}});

/* ---- انواع تسویه سفارش (قابل افزودن) ---- */
const SETTLE_DEF=['نقد','نسیه','کارتخوان','کارت به کارت','چک','سفته','برات','باروک','رسید','نامشخص'];
async function settleLoad(){try{const r=await sb('/rest/v1/ord_meta?key=eq.settle_methods&select=*',{auth:true});const v=r&&r[0]&&r[0].value;if(Array.isArray(v)&&v.length)SETTLE=v.map(String)}catch(e){}}
async function settleSave(L){await sb('/rest/v1/ord_meta?on_conflict=key',{method:'POST',auth:true,body:{key:'settle_methods',value:L},prefer:'resolution=merge-duplicates,return=minimal'});SETTLE=L.slice()}
function viewSettle(){if(!isMgr())return '<div class="card"><p class="muted">فقط مدیر</p></div>';
 return `<div class="card"><h2>انواع تسویه سفارش</h2><p class="muted">گزینه‌هایی که هنگام ثبت سفارش در «نوع تسویه» دیده می‌شود. مثلاً سفته، برات، کارت‌خوان، واریز…  (حذف یک گزینه روی سفارش‌های قبلی اثری ندارد.)</p>
 <div class="row" style="margin:8px 0">${SETTLE.map((s,i)=>`<span class="tag">${esc(s)} <a href="#" data-sdel="${i}" style="text-decoration:none">✕</a></span>`).join(' ')}</div>
 <form id="sf" class="row"><div class="fld" style="flex:2"><input id="s_new" placeholder="نوع تسویهٔ جدید"></div><button class="btn">＋ افزودن</button><button type="button" class="btn sec" id="s_def">بازگشت به پیش‌فرض</button></form></div>`}
function bindSettle(){
 $('#sf').onsubmit=async e=>{e.preventDefault();const n=$('#s_new').value.trim();if(!n)return;if(SETTLE.includes(n))return note('این گزینه هست');try{await settleSave(SETTLE.concat(n));note('اضافه شد ✓');render()}catch(x){note(err(x))}};
 $('#s_def').onclick=async()=>{try{await settleSave(SETTLE_DEF);render()}catch(x){note(err(x))}};
 $$('[data-sdel]').forEach(a=>a.onclick=async e=>{e.preventDefault();const L=SETTLE.filter((_,i)=>i!==+a.dataset.sdel);if(!L.length)return note('حداقل یک گزینه لازم است');try{await settleSave(L);render()}catch(x){note(err(x))}})}

/* ---- اجبار تغییر رمز در اولین ورود مسئول ---- */
function forceCheck(){try{if(!me||role!=='clerk'||!me.must_change||document.getElementById('fpw'))return;
 const d=document.createElement('div');d.id='fpw';d.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px';
 d.innerHTML='<div style="background:var(--card,#fff);color:inherit;border-radius:14px;padding:18px;max-width:380px;width:100%;direction:rtl"><h3 style="margin:0 0 6px">تغییر رمز عبور</h3><p class="muted" style="margin:0 0 10px">رمز فعلی شما موقت است. برای امنیت، یک رمز جدید (حداقل ۸ حرف) انتخاب کنید.</p><input id="fp1" type="password" placeholder="رمز جدید" dir="ltr" style="width:100%;margin-bottom:6px"><input id="fp2" type="password" placeholder="تکرار رمز جدید" dir="ltr" style="width:100%"><div id="fpm" class="err" style="margin:6px 0"></div><button class="btn" id="fpb" style="width:100%">ذخیرهٔ رمز جدید</button></div>';
 document.body.appendChild(d);
 $('#fpb').onclick=async()=>{const a=$('#fp1').value,c=$('#fp2').value,m=$('#fpm');if(a.length<8){m.textContent='رمز باید حداقل ۸ حرف باشد';return}if(a!==c){m.textContent='دو رمز یکسان نیست';return}
  if(/^\d{8}$/.test(a)){m.textContent='رمز نباید فقط ۸ رقم باشد؛ حرف هم بگذارید';return}
  $('#fpb').disabled=true;try{await changePassword(a);await sb('/rest/v1/rpc/ord_clear_must_change',{method:'POST',auth:true,body:{}});me.must_change=false;d.remove();note('رمز جدید ذخیره شد ✓')}catch(x){m.textContent=err(x);$('#fpb').disabled=false}}}catch(e){}}

/* ---- دسترسی‌ها: بخش ← زیربخش ← جزئیات ---- */
const PT_SECS=['orders','dash','finance','sales','catalog','hr','info'];
const PT_DETAILS=[['relogin','🔐 هر بار که برنامه را باز می‌کند، دوباره نام کاربری و رمز بزند (برای کارهای حساس؛ با بستن مرورگر/برگه خارج می‌شود)'],['order_status','تأیید / تغییر وضعیت / کنسل‌کردن فاکتور همهٔ سفارش‌ها (نه فقط سفارش‌های خودش)'],['buyprice','دیدن قیمت خرید در جدول کالا'],['catalog_edit','ورود فایل کالا و ویرایش کالا'],['store','مدیریت فروشگاه آنلاین (کالاها، سفارش‌های آنلاین)']];
const subOk=(sec,sub)=>isMgr()||!perms().some(p=>String(p).startsWith(sec+'.'))||perms().includes(sec+'.'+sub);
function permTree(sel,attr){sel=sel||[];
 const sec=PT_SECS.map(k=>{const subs=SEC[k][1],on=k==='orders'||sel.includes(k),rs=sel.some(p=>String(p).startsWith(k+'.'));
  const ck=subs.map(s=>k==='orders'&&s[0]==='list'?true:(on&&(!rs||sel.includes(k+'.'+s[0]))));const n=ck.filter(Boolean).length;
  return `<div class="ptsec" style="border:1px solid var(--line);border-radius:10px;padding:8px;margin:6px 0"><label class="chk"><input type="checkbox" data-pp="${k}" ${n===subs.length?'checked':''} ${k==='orders'?'disabled checked':''}> <b>${esc(SEC[k][0])}</b>${k==='orders'?' <span class="muted">(همیشه فعال؛ زیربخش‌ها قابل محدود شدن)</span>':''}</label>
  <div class="row" style="margin-top:4px;padding-right:18px">${subs.map((s,i)=>`<label class="chk"><input type="checkbox" data-pc="${k}.${s[0]}" ${ck[i]?'checked':''} ${k==='orders'&&s[0]==='list'?'disabled':''}> ${esc(s[1])}</label>`).join('')}</div></div>`}).join('');
 const det=PT_DETAILS.map(d=>`<label class="chk" style="display:block;margin:4px 0"><input type="checkbox" data-pd="${d[0]}" ${sel.includes(d[0])?'checked':''}> ${esc(d[1])}</label>`).join('');
 return `<div class="ptree" ${attr||''}><div class="hint">بخش را بزنید تا همهٔ زیربخش‌هایش فعال شود، یا فقط زیربخش‌های لازم را انتخاب کنید.</div>${sec}<div class="ptsec" style="border:1px solid var(--line);border-radius:10px;padding:8px;margin:6px 0"><b>جزئیات و اختیارات ویژه</b>${det}</div></div>`}
function permCollect(root){const out=[];
 PT_SECS.forEach(k=>{const cs=$$('input[data-pc^="'+k+'."]',root);if(!cs.length)return;const on=cs.filter(c=>c.checked);
  if(k==='orders'){if(on.length!==cs.length){out.push('orders.list');on.forEach(c=>{if(!c.disabled)out.push(c.dataset.pc)})}return}
  if(!on.length)return;out.push(k);if(on.length!==cs.length)on.forEach(c=>out.push(c.dataset.pc))});
 $$('input[data-pd]',root).forEach(c=>{if(c.checked)out.push(c.dataset.pd)});return out}
function permBind(root,cb){const t=$('.ptree',root);if(!t)return;
 t.addEventListener('change',e=>{const x=e.target;let k=null;
  if(x.dataset.pp){k=x.dataset.pp;$$('input[data-pc^="'+k+'."]',t).forEach(c=>{if(!c.disabled)c.checked=x.checked})}
  else if(x.dataset.pc)k=x.dataset.pc.split('.')[0];
  if(k&&k!=='orders'){const cs=$$('input[data-pc^="'+k+'."]',t),n=cs.filter(c=>c.checked).length,p=$('input[data-pp="'+k+'"]',t);p.checked=n>0;p.indeterminate=n>0&&n<cs.length}
  if(cb)cb()})}

/* ---- ارسال کالاهای بخش «کالا» به فروشگاه آنلاین (ورودی واحد) ---- */
const SHOPC={b:['کد کالا','بارکد','barcode'],n:['نام کالا','نام'],p:['قیمت افق کلاک','قیمت افق'],cp:['قیمت مصرف کننده','قیمت مصرف‌کننده'],s:['انبار فروشگاه','موجودی'],g:['گروه'],g2:['زیرگروه']};
let shopSyncing=false;
async function shopSync(){
 if(!isMgr()||shopSyncing)return;const cols=(S.cat&&S.cat.cols)||[];
 if(!cols.length)return note('ابتدا فایل کالا را در همین بخش وارد کنید',5000);
 const f={};Object.keys(SHOPC).forEach(k=>{f[k]=cols.find(c=>SHOPC[k].includes(norm(c)))});
 if(!f.b||!f.n)return note('ستون «کد کالا» و «نام کالا» در فایل کالا پیدا نشد',6000);
 const rows=S.cat.rows.map(r=>({b:String(r[f.b]==null?'':r[f.b]).trim(),n:String(r[f.n]==null?'':r[f.n]).trim(),p:f.p?(toNum(r[f.p])||0):0,cp:f.cp?(toNum(r[f.cp])||0):0,s:f.s?Math.max(0,toNum(r[f.s])||0):0,g:f.g?String(r[f.g]==null?'':r[f.g]).trim():'',g2:f.g2?String(r[f.g2]==null?'':r[f.g2]).trim():''})).filter(r=>r.b&&r.n);
 if(!rows.length)return note('ردیف معتبری برای ارسال نبود',5000);
 shopSyncing=true;let n=0;
 try{for(let i=0;i<rows.length;i+=300){note('ارسال به فروشگاه… '+fa(Math.min(i+300,rows.length))+' از '+fa(rows.length),60000);
   n+=Number(await sb('/rest/v1/rpc/shop_import',{method:'POST',auth:true,body:{p_rows:rows.slice(i,i+300)}}))||0}
  note('به فروشگاه ارسال شد ✓ ('+fa(n)+' کالا؛ گروه‌ها و تصاویر قبلی حفظ شد)',7000)}
 catch(e){note('خطا در ارسال به فروشگاه: '+err(e),7000)}
 shopSyncing=false}
document.addEventListener('click',e=>{if(e.target&&e.target.id==='cgShop')note('کالاها و فروشگاه یک جدول‌اند؛ نیازی به ارسال نیست')});

/* ================= فیلتر مثل اکسل (مرتب‌سازی + تیک مقادیر) + فیلتر گروه/زیرگروه ================= */
const XF={st:{}};
const xfS=k=>XF.st[k]||(XF.st[k]={sel:{}});
const xfVal=v=>(v==null||v==='')?'(خالی)':String(v);
function xfFilter(rows,k,skipCol){const s=xfS(k).sel,cs=Object.keys(s).filter(c=>c!==skipCol);if(!cs.length)return rows;return rows.filter(r=>cs.every(c=>s[c].has(xfVal(r[c]))))}
const xfActive=(k,c)=>!!xfS(k).sel[c];
const xfGCol=cols=>cols.find(c=>/^\s*گروه\s*$/.test(c))||'';
const xfSCol=cols=>cols.find(c=>/^\s*زیر\s*گروه\s*$/.test(c))||'';
/* پنجرهٔ فیلتر یک ستون */
function xfOpen(o){ // {key,col,rows,sortDir,onSort,onChange}
 const st=xfS(o.key),base=xfFilter(o.rows,o.key,o.col),cnt=new Map();
 base.forEach(r=>{const v=xfVal(r[o.col]);cnt.set(v,(cnt.get(v)||0)+1)});
 let vals=[...cnt.keys()];const numeric=vals.length&&vals.every(v=>v==='(خالی)'||isFinite(+String(v).replace(/[,٬]/g,'')));
 vals.sort((a,b)=>numeric?((+String(a).replace(/[,٬]/g,'')||0)-(+String(b).replace(/[,٬]/g,'')||0)):a.localeCompare(b,'fa'));
 const cur=st.sel[o.col],chk=new Set(cur?[...cur].filter(v=>cnt.has(v)):vals);
 const LIM=400;let q='';
 const m=modal(`<h2 style="margin-top:0">فیلتر ستون «${esc(o.col)}»</h2>
  <div class="row"><button class="chip" id="xfA">⬆ مرتب‌سازی صعودی (الف→ی / کم→زیاد)</button><button class="chip" id="xfD">⬇ مرتب‌سازی نزولی</button></div>
  <div class="fld" style="margin-top:8px"><input id="xfQ" placeholder="جستجو در مقادیر…"></div>
  <div class="row" style="margin:6px 0"><label class="chk" style="display:flex"><input type="checkbox" id="xfAll"> <b>(انتخاب همه)</b></label><span class="muted" id="xfN" style="margin-right:auto"></span></div>
  <div class="scroll" id="xfL" style="max-height:42vh;border:1px solid var(--line,#ddd);border-radius:8px;padding:4px 8px"></div>
  <div class="row" style="margin-top:12px"><button class="btn" id="xfOk">تأیید</button><button class="btn sec" id="xfClr">حذف فیلتر این ستون</button><button class="btn sec" id="xfX">بستن</button></div>`);
 const vis=()=>{const n=norm(q);return vals.filter(v=>!n||norm(v).includes(n))};
 const paint=()=>{const v=vis(),sh=v.slice(0,LIM);
  $('#xfL',m).innerHTML=sh.map((x,i)=>`<label class="chk" style="display:flex;align-items:center;gap:6px"><input type="checkbox" data-xv="${i}" ${chk.has(x)?'checked':''}> <span style="flex:1">${esc(x)}</span><small class="muted">${fa(cnt.get(x))}</small></label>`).join('')||'<div class="muted">موردی نیست</div>'+(v.length>LIM?`<div class="hint">${fa(LIM)} مورد اول نمایش داده شد؛ برای دیدن بقیه جستجو کنید.</div>`:'');
  if(v.length>LIM)$('#xfL',m).insertAdjacentHTML('beforeend',`<div class="hint">${fa(LIM)} مورد اول نمایش داده شد؛ برای دیدن بقیه جستجو کنید.</div>`);
  $$('[data-xv]',m).forEach(c=>c.onchange=()=>{const x=sh[+c.dataset.xv];c.checked?chk.add(x):chk.delete(x);sync()});
  sync(v)};
 const sync=v=>{v=v||vis();const all=v.length&&v.every(x=>chk.has(x));$('#xfAll',m).checked=!!all;$('#xfN',m).textContent=fa(chk.size)+' از '+fa(vals.length)+' انتخاب'};
 $('#xfQ',m).oninput=e=>{q=e.target.value;chk.clear();(norm(q)?vis():vals).forEach(x=>chk.add(x));paint()};
 $('#xfAll',m).onchange=e=>{vis().forEach(x=>e.target.checked?chk.add(x):chk.delete(x));paint()};
 $('#xfA',m).onclick=()=>{m.close();o.onSort(1)};$('#xfD',m).onclick=()=>{m.close();o.onSort(-1)};
 $('#xfX',m).onclick=()=>m.close();
 $('#xfClr',m).onclick=()=>{delete st.sel[o.col];m.close();o.onChange()};
 $('#xfOk',m).onclick=()=>{if(chk.size>=vals.length&&vals.every(x=>chk.has(x)))delete st.sel[o.col];else st.sel[o.col]=new Set(chk);m.close();o.onChange()};
 paint()}
/* دکمهٔ ▾ کنار عنوان ستون‌ها */
function xfHeads(tbl,cols,off,o){const ths=[...tbl.querySelectorAll('tr:first-child th')].slice(off);
 ths.forEach((th,i)=>{const c=cols[i];if(c==null||/لینک تصویر|تصویر|عکس/.test(c))return;const b=document.createElement('span');b.className='xfb'+(xfActive(o.key,c)?' on':'');b.textContent='▾';b.title='فیلتر و مرتب‌سازی مثل اکسل';
  b.style.cssText='display:inline-block;margin-right:4px;padding:0 5px;border-radius:4px;cursor:pointer;'+(xfActive(o.key,c)?'background:var(--pri,#f26a00);color:#fff':'background:rgba(0,0,0,.08)');
  b.onclick=e=>{e.stopPropagation();xfOpen({key:o.key,col:c,rows:o.rows(),onSort:d=>o.onSort(c,d),onChange:o.onChange})};th.appendChild(b)})}
/* نوار فیلتر گروه / زیرگروه */
function xfGroupBar(host,key,cols,rows,onChange){
 let box=document.getElementById('xfbar_'+key);if(!box){box=document.createElement('div');box.id='xfbar_'+key;box.className='card';box.style.margin='8px 0';host.parentNode.insertBefore(box,host)}
 const g=xfGCol(cols),s=xfSCol(cols);if(!g){box.remove();return}
 const st=xfS(key),selG=st.sel[g]&&st.sel[g].size===1?[...st.sel[g]][0]:'',selS=s&&st.sel[s]&&st.sel[s].size===1?[...st.sel[s]][0]:'';
 const gc=new Map();rows.forEach(r=>{const v=xfVal(r[g]);gc.set(v,(gc.get(v)||0)+1)});
 const sc=new Map();rows.filter(r=>!selG||xfVal(r[g])===selG).forEach(r=>{if(!s)return;const v=xfVal(r[s]);sc.set(v,(sc.get(v)||0)+1)});
 const opt=(m,sel)=>[...m.entries()].sort((a,b)=>a[0].localeCompare(b[0],'fa')).map(([k,n])=>`<option value="${esc(k)}" ${k===sel?'selected':''}>${esc(k)} (${fa(n)})</option>`).join('');
 box.innerHTML=`<div class="row"><div class="fld"><label>گروه</label><select id="xg_${key}"><option value="">همهٔ گروه‌ها</option>${opt(gc,selG)}</select></div>${s?`<div class="fld"><label>زیرگروه</label><select id="xs_${key}"><option value="">همهٔ زیرگروه‌ها</option>${opt(sc,selS)}</select></div>`:''}<button class="chip" id="xr_${key}" style="align-self:flex-end">همهٔ فیلترها پاک شود</button></div>`;
 $('#xg_'+key).onchange=e=>{const v=e.target.value;if(v)st.sel[g]=new Set([v]);else delete st.sel[g];if(s)delete st.sel[s];onChange()};
 if(s)$('#xs_'+key).onchange=e=>{const v=e.target.value;if(v)st.sel[s]=new Set([v]);else delete st.sel[s];onChange()};
 $('#xr_'+key).onclick=()=>{XF.st[key]={sel:{}};if(key==='cat'){S.catF={};S.catQ=''}onChange()}}
/* ---- جدول کالا ---- */
const _xfCF=catFiltered;catFiltered=function(){return xfFilter(_xfCF(),'cat')};
const _xfDC=drawCatalog;
drawCatalog=function(){_xfDC();
 const tb=document.querySelector('#cgbox table.cgt'),cols=visCols();if(!tb)return;
 xfHeads(tb,cols,catEdit()?1:0,{key:'cat',rows:()=>S.cat.rows,onSort:(c,d)=>{S.catSort={c,d};S.catLimit=100;drawCatalog()},onChange:()=>{S.catLimit=100;drawCatalog()}});
 const host=$('#cgbox');if(host)xfGroupBar(host,'cat',S.cat.cols,S.cat.rows,()=>{S.catLimit=100;drawCatalog()});
 const c=$('#cgClear');if(c&&!c._xf){c._xf=1;c.addEventListener('click',()=>{XF.st.cat={sel:{}}},true)}};
/* ---- لیست ضایعات / مرجوعی: اضافه‌شدن گروه و زیرگروه از جدول کالا ---- */
function retEnrich(){const R=S.ret,cc=S.cat||{cols:[],rows:[]},g=xfGCol(cc.cols),s=xfSCol(cc.cols);
 if(R._en&&R._en.a===R.rows&&R._en.b===cc.rows)return R._en;
 let cols=R.cols.slice(),rows=R.rows;
 if(g&&cc.rows.length){const kc=catCodeCol(),nc=cc.cols.find(c=>/نام کالا|^نام$/.test(c))||'';
  const rk=R.cols.find(c=>/کد|code|بارکد|barcode/i.test(c)),rn=R.cols.find(c=>/نام/.test(c));
  const mk=new Map(),mn=new Map();cc.rows.forEach(r=>{const v={g:r[g],s:s?r[s]:''};if(kc&&r[kc]!=null)mk.set(String(r[kc]).trim(),v);if(nc&&r[nc]!=null)mn.set(norm(r[nc]),v)});
  const add=[];if(!cols.includes(g))add.push(g);if(s&&!cols.includes(s))add.push(s);
  rows=R.rows.map(r=>{const v=(rk&&mk.get(String(r[rk]==null?'':r[rk]).trim()))||(rn&&mn.get(norm(r[rn])))||null;const o=Object.assign({},r);if(add.includes(g))o[g]=v?v.g:'';if(s&&add.includes(s))o[s]=v?v.s:'';return o});
  cols=cols.concat(add)}
 return R._en={a:R.rows,b:cc.rows,cols,rows}}
drawRet=function(){
 const R=S.ret;if(!$('#rtbox'))return;
 if(!S.catLoaded&&!S.catLoading&&typeof loadCat==='function'&&!R._cl){R._cl=1;Promise.resolve(loadCat()).then(()=>{if($('#rtbox'))drawRet()}).catch(()=>{})}
 const E=retEnrich(),q=norm(R.q);
 let a=xfFilter(E.rows.filter(r=>!q||E.cols.some(c=>norm(r[c]).includes(q))),'ret');
 if(R.sort){const {c,d}=R.sort;a=a.slice().sort((x,y)=>{const u=x[c],v=y[c],nu=typeof u==='number'&&typeof v==='number';return (nu?u-v:String(u==null?'':u).localeCompare(String(v==null?'':v),'fa'))*d})}
 $('#rtCount').textContent=fa(a.length)+' مورد از '+fa(R.rows.length);
 $('#rtbox').innerHTML=R.rows.length?`<div class="scroll"><table class="cgt"><tr>${E.cols.map(c=>`<th>${esc(c)}</th>`).join('')}</tr>${a.slice(0,R.lim).map(r=>`<tr>${E.cols.map(c=>`<td>${r[c]==null?'':(typeof r[c]==='number'?fmtNum(r[c]):esc(r[c]))}</td>`).join('')}</tr>`).join('')}</table></div>${a.length>R.lim?`<div style="text-align:center;margin-top:10px"><button class="btn sec" id="rtMore">نمایش بیشتر (${fa(a.length-R.lim)})</button></div>`:''}`:'<div class="card muted">لیست مرجوعی هنوز خالی است.</div>';
 const mb=$('#rtMore');if(mb)mb.onclick=()=>{R.lim+=200;drawRet()};
 if(R.rows.length){const redraw=()=>{R.lim=100;drawRet()};
  xfHeads(document.querySelector('#rtbox table.cgt'),E.cols,0,{key:'ret',rows:()=>E.rows,onSort:(c,d)=>{R.sort={c,d};redraw()},onChange:redraw});
  xfGroupBar($('#rtbox'),'ret',E.cols,E.rows,redraw)}
 const x=$('#rtX');if(x)x.onclick=()=>download('returns-list.csv',csv(a,E.cols.map(c=>[c,c])))};

/* ================= گروه/زیرگروه همیشه از روی کد (و در نبود آن نام) به کالا وصل می‌شود ================= */
const _xfVC=virtCols;
virtCols=function(){_xfVC();const c=S.cat&&S.cat.cols;if(!c||!c.length)return;if(!xfGCol(c))c.push('گروه');if(!xfSCol(c))c.push('زیرگروه')};
const _xfPC=prepCatTable;
prepCatTable=function(t){t=_xfPC(t);
 try{const oc=S.cat.cols,orows=S.cat.rows,og=xfGCol(oc),os=xfSCol(oc);if(!orows.length||!og)return t;
  const H=t.headers,ci=H.findIndex(h=>/کد کالا|^کد$|code|بارکد|barcode/i.test(h)),ni=H.findIndex(h=>/نام کالا|^نام$/.test(h));
  if(ci<0&&ni<0)return t;
  let gi=H.findIndex(h=>/^\s*گروه\s*$/.test(h)),si=H.findIndex(h=>/^\s*زیر\s*گروه\s*$/.test(h));
  if(gi<0){H.push('گروه');gi=H.length-1;t.rows.forEach(r=>{while(r.length<gi)r.push('');r[gi]=''})}
  if(si<0){H.push('زیرگروه');si=H.length-1;t.rows.forEach(r=>{while(r.length<si)r.push('');r[si]=''})}
  const kc=(S.cat.meta&&S.cat.meta.keyCol&&oc.includes(S.cat.meta.keyCol)?S.cat.meta.keyCol:oc.find(x=>/کد کالا|^کد$|code|بارکد|barcode/i.test(x)))||'',nc=oc.find(x=>/نام کالا|^نام$/.test(x))||'';
  const mk=new Map(),mn=new Map();orows.forEach(r=>{if(r[og]==null||r[og]==='')return;const v=[r[og],os&&r[os]!=null?r[os]:''];if(kc&&r[kc]!=null)mk.set(String(r[kc]).trim(),v);if(nc&&r[nc]!=null)mn.set(norm(r[nc]),v)});
  let byCode=0,byName=0,miss=0;
  t.rows.forEach(r=>{if(r[gi]!==''&&r[gi]!=null)return;let v=ci>=0&&r[ci]!=null?mk.get(String(r[ci]).trim()):null,w=0;if(!v&&ni>=0&&r[ni]!=null){v=mn.get(norm(r[ni]));w=1}
   if(v){r[gi]=v[0];if(r[si]===''||r[si]==null)r[si]=v[1];w?byName++:byCode++}else miss++});
  t.gmatch={byCode,byName,miss};
  setTimeout(()=>note('گروه و زیرگروه: '+fa(byCode)+' کالا با کد، '+fa(byName)+' کالا با نام شناسایی شد'+(miss?' و '+fa(miss)+' کالا بدون گروه ماند (بعداً در جدول کالا ویرایش کنید)':'')),50)}catch(e){}
 return t};
/* ویرایش کالا: پیشنهاد گروه‌ها و زیرگروه‌های موجود */
const _xfOC=openCatRow;
openCatRow=function(row){_xfOC(row);try{const cols=S.cat.cols,g=xfGCol(cols),s=xfSCol(cols);
 const mk=(col,id)=>{const i=cols.indexOf(col),inp=document.getElementById('ce_'+i);if(!inp)return;const set=[...new Set(S.cat.rows.map(r=>r[col]).filter(v=>v!=null&&v!==''))].sort((a,b)=>String(a).localeCompare(String(b),'fa'));
  let dl=document.getElementById(id);if(dl)dl.remove();dl=document.createElement('datalist');dl.id=id;dl.innerHTML=set.map(v=>`<option value="${esc(v)}">`).join('');inp.after(dl);inp.setAttribute('list',id);inp.placeholder='انتخاب از موجود یا نوشتن گروه جدید'};
 if(g)mk(g,'dl_g');if(s)mk(s,'dl_s')}catch(e){}};
/* خروجی اکسل از بخش کالا */
function xfDlBlob(name,blob){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}
function catXlsx(rows,cols,name){const data=[cols].concat(rows.map(r=>cols.map(c=>r[c]==null?'':r[c])));xfDlBlob(name,buildXlsx([{name:'کالاها',rows:data}]))}
const _xfDC2=drawCatalog;
drawCatalog=function(){_xfDC2();
 const x=$('#cgX');if(x&&!$('#cgXx')){x.insertAdjacentHTML('afterend','<button class="chip" id="cgXx" title="با ستون‌ها و ردیف‌های فیلترشدهٔ فعلی">خروجی اکسل (فیلتر فعلی)</button><button class="chip" id="cgXa" title="همهٔ کالاها با همهٔ ستون‌ها">خروجی اکسل کامل</button>');
  $('#cgXx').onclick=()=>catXlsx(catFiltered(),visCols(),'catalog-filtered.xlsx');
  $('#cgXa').onclick=()=>{virtCols();catXlsx(S.cat.rows,S.cat.cols,'catalog-full.xlsx')}}};

/* ================= حقوق: جدول ماهانه (دریافت/پرداخت) + ماتریس نفرات × ۱۲ ماه ================= */
viewHrPaySys=function(){
 const y=hrMonth().y,ppl=activePeople();
 const rows=[];for(let mo=1;mo<=12;mo++){const mk=y+'/'+pad(mo);const o={mo,n:0,base:0,ot:0,bonus:0,allow:0,short:0,adv:0,ded:0,net:0,cells:{}};
  ppl.forEach(p=>{const c=calcPay(p,y,mo);o.cells[p.id]=c.net;if(!c.net&&!c.basePay&&!c.adj.length&&!c.R.present&&!c.manual)return;o.n++;o.base+=c.basePay;o.ot+=c.otPay;o.short+=c.shortDed;
   c.adj.forEach(a=>{const v=+a.amount||0;if(a.kind==='bonus')o.bonus+=v;else if(a.kind==='allowance')o.allow+=v;else if(a.kind==='advance')o.adv+=v;else if(a.kind==='deduction')o.ded+=v});
   if(c.manual&&c.manual.bonus)o.bonus+=+c.manual.bonus||0;o.net+=c.net});
  o.get=o.base+o.ot+o.bonus+o.allow;o.pay=o.short+o.adv+o.ded;rows.push(o)}
 const T=k=>rows.reduce((s,r)=>s+r[k],0);
 const t1=`<div class="card"><h2>حقوق سال ${faTxt(y)} — جدول ماهانه</h2><div class="row"><div class="fld" style="max-width:120px"><label>سال</label><input id="hmY" value="${y}" inputmode="numeric"></div><select id="hmM" style="display:none"><option value="${hrMonth().m}" selected></option></select><button class="chip" id="hpX">خروجی اکسل</button></div>
 <div class="hint">هر ردیف یک ماه است. «دریافت‌ها» = حقوق پایه + اضافه‌کار + پاداش + مزایا؛ «پرداخت‌ها/کسورات» = کسر کم‌کاری + مساعده + کسورات. روی نام ماه بزنید تا فیش‌های همان ماه چاپ شود.</div>
 <div class="scroll"><table><tr><th>ماه</th><th>تعداد نفر</th><th>حقوق پایه</th><th>اضافه‌کار</th><th>پاداش</th><th>مزایا</th><th>جمع دریافت‌ها</th><th>کسر کم‌کاری</th><th>مساعده</th><th>کسورات</th><th>جمع کسورات و پرداخت‌ها</th><th>خالص حقوق ماه</th></tr>
 ${rows.map(r=>`<tr><td style="text-align:right"><a href="#" data-mo="${r.mo}"><b>${MONTHS[r.mo-1]}</b></a></td><td>${fa(r.n)}</td><td>${fa(r.base)}</td><td>${fa(r.ot)}</td><td>${fa(r.bonus)}</td><td>${fa(r.allow)}</td><td><b>${fa(r.get)}</b></td><td>${fa(r.short)}</td><td>${fa(r.adv)}</td><td>${fa(r.ded)}</td><td>${fa(r.pay)}</td><td><b>${fa(r.net)}</b></td></tr>`).join('')}
 <tr style="font-weight:700;background:var(--bg)"><td>جمع سال</td><td></td><td>${fa(T('base'))}</td><td>${fa(T('ot'))}</td><td>${fa(T('bonus'))}</td><td>${fa(T('allow'))}</td><td>${fa(T('get'))}</td><td>${fa(T('short'))}</td><td>${fa(T('adv'))}</td><td>${fa(T('ded'))}</td><td>${fa(T('pay'))}</td><td>${fa(T('net'))}</td></tr></table></div></div>`;
 const t2=`<div class="card"><h2>خالص حقوق هر نفر در ۱۲ ماه سال ${faTxt(y)}</h2><div class="hint">روی هر مبلغ بزنید تا جزئیات تعدیلات (پاداش، مزایا، مساعده، کسورات) آن ماه باز شود؛ روی نام نفر بزنید تا فیش ماه جاری او باز شود.</div>
 <div class="scroll"><table><tr><th>نام</th>${MONTHS.map(x=>`<th>${x}</th>`).join('')}<th>جمع سال</th></tr>
 ${ppl.map(p=>{const tot=rows.reduce((s,r)=>s+(r.cells[p.id]||0),0);return `<tr><td style="text-align:right"><b>${esc(p.name)}</b></td>${rows.map(r=>`<td><a href="#" data-pm="${esc(p.id)}|${r.mo}">${r.cells[p.id]?fa(r.cells[p.id]):'—'}</a></td>`).join('')}<td><b>${fa(tot)}</b></td></tr>`}).join('')||'<tr><td colspan="14" class="muted">نفری ثبت نشده</td></tr>'}
 <tr style="font-weight:700;background:var(--bg)"><td>جمع</td>${rows.map(r=>`<td>${fa(r.net)}</td>`).join('')}<td>${fa(T('net'))}</td></tr></table></div></div>`;
 window._hrRows=rows;return t1+t2};
bindHrPaySys=function(){
 $('#hmY').onchange=()=>{const y=+toEn($('#hmY').value);if(y>=1300&&y<=1500){S.hm={y,m:hrMonth().m};render()}};
 $$('[data-mo]').forEach(a=>a.onclick=e=>{e.preventDefault();S.hm={y:hrMonth().y,m:+a.dataset.mo};openSlips(activePeople())});
 $$('[data-pm]').forEach(a=>a.onclick=e=>{e.preventDefault();const [id,mo]=a.dataset.pm.split('|');S.hm={y:hrMonth().y,m:+mo};openAdj(hrS().people.find(x=>x.id===id))});
 $('#hpX').onclick=()=>{const rows=window._hrRows||[],ppl=activePeople();
  const s1=[['ماه','تعداد نفر','حقوق پایه','اضافه‌کار','پاداش','مزایا','جمع دریافت‌ها','کسر کم‌کاری','مساعده','کسورات','جمع کسورات','خالص']].concat(rows.map(r=>[MONTHS[r.mo-1],r.n,r.base,r.ot,r.bonus,r.allow,r.get,r.short,r.adv,r.ded,r.pay,r.net]));
  const s2=[['نام'].concat(MONTHS,['جمع'])].concat(ppl.map(p=>[p.name].concat(rows.map(r=>r.cells[p.id]||0),[rows.reduce((s,r)=>s+(r.cells[p.id]||0),0)])));
  xfDlBlob('حقوق-'+hrMonth().y+'.xlsx',buildXlsx([{name:'ماهانه',rows:s1},{name:'نفرات در ماه',rows:s2}]))}};

/* ===== ماتریس حقوق نفرات × ۱۲ ماه برای حالت «مجموع (ورود دستی)» ===== */
(function(){const oV=viewHrManual,oB=bindHrManual;
 const FL=[['rem','مانده (قابل پرداخت)'],['total','جمع کل حقوق'],['sal','مبلغ حقوق'],['bonus','پاداش'],['adv','مساعده و خرید'],['ins','کسر بیمه']];
 const mx=()=>{const y=hrMonth().y,f=S.hmx||'rem',ppl=activePeople();let wait=0;const cell={};
  for(let mo=1;mo<=12;mo++){const k=y+'/'+pad(mo);if(!ensureHman(k)){wait++;continue}const H=S.hman[k];ppl.forEach(p=>{const c=manRow(p,H.rows[p.id]);cell[p.id+'|'+mo]=c[f]})}
  const col=mo=>ppl.reduce((s,p)=>s+(cell[p.id+'|'+mo]||0),0);window._hmx={ppl,cell,f,y};
  return `<div class="card"><h2>جدول حقوق اشخاص در ۱۲ ماه سال ${faTxt(y)}</h2><div class="row"><div class="fld" style="max-width:220px"><label>نمایش</label><select id="hmxF">${FL.map(([k,t])=>`<option value="${k}" ${k===f?'selected':''}>${t}</option>`).join('')}</select></div><button class="chip" id="hmxX">خروجی اکسل</button>${wait?'<span class="muted">در حال بارگذاری ماه‌ها…</span>':''}</div>
  <div class="hint">هر ردیف یک نفر و هر ستون یک ماه است. روی مبلغ بزنید تا همان ماه برای ویرایش باز شود. ماه‌هایی که چیزی ثبت نشده «—» نمایش داده می‌شوند.</div>
  <div class="scroll"><table><tr><th>نام</th>${MONTHS.map(x=>`<th>${x}</th>`).join('')}<th>جمع سال</th></tr>
  ${ppl.map(p=>{let t=0;const tds=MONTHS.map((_,i)=>{const v=cell[p.id+'|'+(i+1)]||0;t+=v;return `<td><a href="#" data-hx="${i+1}">${v?fa(v):'—'}</a></td>`}).join('');return `<tr><td style="text-align:right"><b>${esc(p.name)}</b></td>${tds}<td><b>${fa(t)}</b></td></tr>`}).join('')||'<tr><td colspan="14" class="muted">نفری ثبت نشده</td></tr>'}
  <tr style="font-weight:700;background:var(--bg)"><td>جمع</td>${MONTHS.map((_,i)=>`<td>${fa(col(i+1))}</td>`).join('')}<td>${fa(MONTHS.reduce((s,_,i)=>s+col(i+1),0))}</td></tr></table></div></div>`};
 viewHrManual=function(){return oV()+mx()};
 bindHrManual=function(){oB();const s=$('#hmxF');if(!s)return;s.onchange=()=>{S.hmx=s.value;render()};
  $$('[data-hx]').forEach(a=>a.onclick=e=>{e.preventDefault();S.hm={y:hrMonth().y,m:+a.dataset.hx};render();window.scrollTo(0,0)});
  $('#hmxX').onclick=()=>{const d=window._hmx;if(!d)return;const rows=[['نام'].concat(MONTHS,['جمع سال'])].concat(d.ppl.map(p=>{const v=MONTHS.map((_,i)=>d.cell[p.id+'|'+(i+1)]||0);return [p.name].concat(v,[v.reduce((a,b)=>a+b,0)])}));xfDlBlob('حقوق-اشخاص-'+d.y+'.xlsx',buildXlsx([{name:'نفرات در ماه',rows}]))}}})();

if(!PT_SECS.includes("mfin"))PT_SECS.push("mfin");
/* ================= داشبورد: کارهای امروز من + اعلان ================= */
(function(){const oV=viewReports,oB=bindReports;
 const mine=()=>{try{nInit()}catch(e){return null}const tk=fmtD(todayJ()),tk3=fmtD(d2j(j2d(parseDate(tk).y,parseDate(tk).m,parseDate(tk).d)+3));
  const L=nLive().filter(x=>!x.done&&x.d&&x.d<=tk3).sort((a,b)=>((nDue(a)||9e15)-(nDue(b)||9e15))||((b.p||0)-(a.p||0)));return L};
 const card=()=>{let L;try{L=mine()}catch(e){return ''}if(!L)return '';
  try{nSync()}catch(e){}
  const perm=typeof Notification!=='undefined'?Notification.permission:'denied',late=L.filter(nOverdue).length;
  return `<div class="card" id="tkCard"><div class="row" style="justify-content:space-between"><h2 style="margin:0">📋 کارهای من ${late?`<span class="tag warn">${fa(late)} عقب‌افتاده</span>`:''}</h2><span class="row">${perm==='default'?'<button class="chip" id="tkPerm">🔔 فعال‌سازی اعلان</button>':perm==='granted'?'<span class="muted">🔔 اعلان فعال</span>':'<span class="muted">اعلان مرورگر مسدود است</span>'}<button class="chip" id="tkAll">همه کارها و یادآوری‌ها</button><button class="chip" id="tkNew">＋ کار جدید</button></span></div>
  <div class="hint">فقط کارهای خود شما (امروز، عقب‌افتاده و ۳ روز آینده) — هر مسئول لیست مخصوص خودش را می‌بیند و اعلان یادآوری برای خودش می‌آید.</div>
  ${L.slice(0,8).map(x=>`<div class="row" style="align-items:center;gap:8px;border-top:1px solid var(--line);padding:6px 0;flex-wrap:nowrap"><input type="checkbox" data-tkd="${esc(x.id)}" style="width:20px;height:20px"><a href="#" data-tke="${esc(x.id)}" style="flex:1;${nOverdue(x)?'color:var(--bad);font-weight:700':''}">${esc(x.t||'')}</a><small class="muted">${esc(nWhen(x))}</small></div>`).join('')||'<div class="muted">کاری برای امروز و روزهای نزدیک ندارید ✓</div>'}${L.length>8?`<div class="muted">و ${fa(L.length-8)} مورد دیگر…</div>`:''}</div>`};
 viewReports=function(){return card()+oV.apply(this,arguments)};
 window.__tkCard=card;
 const tkBind=function(){if(!$('#tkCard'))return;
  const go=()=>{S.sec=(S.sec==='mfin')?'mfin':'dash';S.subs[S.sec]=S.sec==='mfin'?'rem':'notes';render()};
  $('#tkAll').onclick=go;$('#tkNew').onclick=()=>{try{nInit();openNote(null)}catch(e){}};
  const p=$('#tkPerm');if(p)p.onclick=async()=>{try{await Notification.requestPermission()}catch(e){}render()};
  $$('[data-tke]').forEach(a=>a.onclick=e=>{e.preventDefault();openNote(S.notes.items.find(z=>z.id===a.dataset.tke))});
  $$('[data-tkd]').forEach(c=>c.onchange=()=>{const it=S.notes.items.find(z=>z.id===c.dataset.tkd);if(!it)return;it.u=Date.now();if(it.rep&&it.rep!=='none'){nShift(it);note('تکرار بعدی: '+nWhen(it))}else it.done=true;nSave();render()})};window.__tkBind=tkBind;
 bindReports=function(){oB.apply(this,arguments);tkBind()}})();

/* ================= پشتیبان‌گیری کامل و بازیابی ================= */
['shop_orders','shop_order_items','shop_products'].forEach((t,i)=>{if(!EXPORT_TABLES.some(x=>x[0]===t))EXPORT_TABLES.push([t,['سفارش‌های آنلاین','اقلام سفارش آنلاین','کالاها (جدول واحد کالا بر اساس بارکد)'][i]])});
/* سه سطح پشتیبان: سبک = داده‌های روزمره | متوسط = سبک + کالاها و تنظیمات | کامل = متوسط + گزارش تغییرات و تصاویر */
const BK_HEAVY=['shop_products','settings','pos_invoices'];
const BK_TABLES={light:EXPORT_TABLES.filter(x=>!BK_HEAVY.includes(x[0])),medium:EXPORT_TABLES,full:EXPORT_TABLES.concat([['shop_audit','گزارش تغییرات فروشگاه'],['acc_log','گزارش حسابداری'],['acc_photos','تصاویر حسابداری'],['pos_lines','اقلام فاکتورهای فروشگاه']])};
const BK_NAME={light:'سبک',medium:'متوسط',full:'کامل'};
const exportCard=()=>exportCard0()+`<div class="card"><h2>پشتیبان‌گیری (سبک / متوسط / کامل)</h2><p class="muted">
 <b>سبک</b>: داده‌های روزمره (سفارش، چک، فروش، حسابداری، حقوق، مشتریان…) — کم‌حجم.<br>
 <b>متوسط</b>: سبک + کالاها (با بارکد) + تنظیمات و صفحهٔ فروشگاه.<br>
 <b>کامل</b>: همه‌چیز + گزارش تغییرات و تصاویر حسابداری + تنظیمات همین مرورگر.<br>
 پشتیبان خودکار روی سرور: هر روز سبک، هر جمعه متوسط و اول هر ماه کامل، به ایمیل شما فرستاده می‌شود (راه‌اندازی یک‌باره در گیت‌هاب؛ راهنما در فایل daily-backup-setup).</p>
 <div class="row" style="flex-wrap:wrap">${['light','medium','full'].map(l=>`<button class="btn ${l==='light'?'sec':''}" data-bkl="${l}">⬇ ${BK_NAME[l]}</button>`).join('')}</div>
 <div class="row" style="flex-wrap:wrap"><button class="btn sec" id="bkMail">📧 آماده‌سازی برای ایمیل (سطح کامل)</button><button class="btn sec" id="bkRest">⬆ بازیابی از فایل پشتیبان</button><input type="file" id="bkFile" accept=".json,application/json" style="display:none"></div><div id="bkInfo" class="hint"></div></div>`;
const LOCAL_SKIP=/sess|token|auth|bk_day|nfired|supabase/i;
const localPrefs=()=>{const o={};try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^ord_/.test(k)&&!LOCAL_SKIP.test(k))o[k]=localStorage.getItem(k)}}catch(e){}return o};
const RS_ORDER=['settings','ord_meta','kb_customers','pos_invoices','pos_lines','cu_invoices','kb_receipts','lt_slips','acc_accounts','acc_entries','acc_recurring','ord_companies','ord_staff','ord_orders','ord_cheques','ord_company_submissions','ord_sales','ord_holidays','hr_people','hr_logs','hr_adjust','hr_monthly_manual','avail','day_codes','bookings','invites','visitors','shop_products','shop_orders','shop_order_items'];
async function restoreUpsert(t,rows){let done=0,pk=(t==='ord_meta'||t==='settings')?'?on_conflict=key':'';let drop=[];
 for(let i=0;i<rows.length;i+=100){let chunk=rows.slice(i,i+100);
  for(let tr=0;tr<4;tr++){const body=drop.length?chunk.map(r=>{const o=Object.assign({},r);drop.forEach(c=>delete o[c]);return o}):chunk;
   try{await sb('/rest/v1/'+t+pk,{method:'POST',auth:true,body,prefer:'resolution=merge-duplicates,return=minimal'});done+=chunk.length;break}
   catch(e){const m=String((e&&e.message)||''),c=(m.match(/column "([^"]+)"/)||[])[1];if(c&&/generated|identity|cannot insert|non-DEFAULT/i.test(m)&&!drop.includes(c)){drop.push(c);continue}throw e}}}
 return done}
const _bkExp=bindExport;
bindExport=function(){_bkExp();const info=$('#bkInfo'),file=$('#bkFile');if(!info)return;
 const bkPackOf=async lv=>{const {data,skipped}=await collectAll(l=>{info.textContent='در حال دریافت: '+l+' …'},BK_TABLES[lv]);
  return {skipped,data,text:JSON.stringify({app:'ofogh-plus',version:3,level:lv,exported_at:new Date().toISOString(),unit_note:'ord_orders.amount به تومان (مقدار خام دیتابیس)؛ سایر مبالغ ریال',data,local:lv==='light'?{}:localPrefs()})}};
 $$('[data-bkl]').forEach(b=>b.onclick=async()=>{const lv=b.dataset.bkl;b.disabled=true;try{const r=await bkPackOf(lv);const day=fmtD(todayJ()).replace(/\//g,'-');download('backup-'+lv+'-'+day+'.json',r.text,'application/json');
  info.textContent='پشتیبان '+BK_NAME[lv]+' دریافت شد ✓ ('+Object.keys(r.data).filter(k=>r.data[k]&&r.data[k].length).length+' جدول، '+Math.round(r.text.length/1048576*10)/10+' مگابایت'+(r.skipped.length?' · '+r.skipped.length+' جدول در دسترس نبود':'')+')'}catch(e){info.textContent='خطا: '+err(e)}b.disabled=false});
 const BK_MAIL='se09307991325@gmail.com';let bkPack=null;const bkm=$('#bkMail');
 if(bkm)bkm.onclick=async()=>{const day=fmtD(todayJ()).replace(/\//g,'-');
  if(bkPack){const {f,text,name}=bkPack,subj='پشتیبان سوپر اپ افق پلاس '+day;
   try{if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:subj,text:'پشتیبان کامل — ارسال به '+BK_MAIL})}
    else{download(name,text,'application/json');location.href='mailto:'+BK_MAIL+'?subject='+encodeURIComponent(subj)+'&body='+encodeURIComponent('فایل پشتیبان دانلودشده ('+name+') را به این ایمیل پیوست کنید.')}
    info.textContent='ارسال شروع شد؛ در برنامه ایمیل گیرنده را '+BK_MAIL+' بگذارید.'}catch(e){info.textContent=(e&&e.name==='AbortError')?'ارسال لغو شد':'خطا: '+err(e)}
   bkPack=null;bkm.textContent='📧 آماده‌سازی پشتیبان برای ایمیل';return}
  bkm.disabled=true;try{const {text}=await bkPackOf('full');const name='backup-full-'+day+'.json';
   bkPack={text,name,f:new File([text],name,{type:'application/json'})};bkm.textContent='📤 ارسال به ایمیل ('+BK_MAIL+')';info.textContent='پشتیبان آماده است؛ دوباره دکمه را بزنید و برنامه ایمیل (Gmail) را انتخاب کنید.'}catch(e){info.textContent='خطا: '+err(e)}bkm.disabled=false};
 $('#bkRest').onclick=()=>file.click();
 file.onchange=async()=>{const f=file.files[0];file.value='';if(!f)return;let obj;try{obj=JSON.parse(await f.text())}catch(e){info.textContent='فایل JSON معتبر نیست';return}
  const data=obj.data||obj;const tabs=RS_ORDER.concat(Object.keys(data).filter(k=>!RS_ORDER.includes(k))).filter(t=>Array.isArray(data[t])&&data[t].length);
  if(!tabs.length){info.textContent='داده‌ای برای بازیابی در فایل پیدا نشد';return}
  if(!confirm('بازیابی از فایل «'+f.name+'»:\n'+tabs.map(t=>t+': '+data[t].length+' ردیف').join('\n')+'\n\nردیف‌های موجود به‌روز و ردیف‌های ازبین‌رفته برگردانده می‌شوند (چیزی حذف نمی‌شود). ادامه می‌دهید؟'))return;
  const rep=[];for(const t of tabs){info.textContent='در حال بازیابی: '+t+' …';try{
   if(t==='ord_catalog'){rep.push('ord_catalog: ردشد (داده در shop_products است)');continue}
   const rows=t==='shop_customers'?data[t].map(r=>({mobile:r.phone,name:r.name||'بدون نام',address:r.address,location:r.location,note:r.note,first_at:r.first_at,last_at:r.last_at})):data[t];
   const n=await restoreUpsert(t==='shop_customers'?'kb_customers':t,rows);rep.push(t+': '+n+' ✓')}catch(e){rep.push(t+': ناموفق — '+String((e&&e.message)||e).slice(0,90))}}
  if(obj.local&&typeof obj.local==='object'){try{Object.entries(obj.local).forEach(([k,v])=>{if(/^ord_/.test(k)&&!LOCAL_SKIP.test(k))localStorage.setItem(k,v)});rep.push('تنظیمات مرورگر ✓')}catch(e){}}
  info.innerHTML='<b>نتیجهٔ بازیابی:</b><br>'+rep.map(esc).join('<br>');try{await reload()}catch(e){}}};

/* ================= کار آفلاین: صف ثبت، ذخیرهٔ خواندنی‌ها، همگام‌سازی خودکار ================= */
(function(){const raw=sb,TO_R=25000,TO_W=15000;
 const OF={q:[],failed:[],busy:false,loaded:false,cached:false};
 const save=()=>IDB.set('offq',{q:OF.q,failed:OF.failed});
 const ld=async()=>{if(OF.loaded)return;OF.loaded=true;const v=await IDB.get('offq');if(v){OF.q=v.q||[];OF.failed=v.failed||[]}ui_()};
 const rawT=(path,opt,ms)=>{const ctl=typeof AbortController!=='undefined'?new AbortController():null;let t;
  const headers={apikey:SB_KEY,'Content-Type':'application/json'};if(opt.auth&&session)headers.Authorization='Bearer '+session.access_token;if(opt.prefer)headers.Prefer=opt.prefer;
  return (async()=>{let res;try{t=setTimeout(()=>ctl&&ctl.abort(),ms);res=await fetch(SB_URL+path,{method:opt.method||'GET',headers,body:opt.body===undefined?undefined:JSON.stringify(opt.body),signal:ctl&&ctl.signal})}catch(e){throw {net:true,message:'net'}}finally{clearTimeout(t)}
   if(res.status===401&&opt.auth&&!opt.retried&&await refreshSession())return rawT(path,Object.assign({},opt,{retried:true}),ms);
   const text=await res.text();let d=null;try{d=text?JSON.parse(text):null}catch(e){d=text}
   if(!res.ok)throw {status:res.status,message:(d&&(d.message||d.msg||d.error_description))||String(text||res.status),code:d&&d.code};return d})()};
 const isData=p=>/^\/rest\/v1\/(ord_|hr_|shop_|settings)/.test(p)&&!/\/rpc\//.test(p);
 function ui_(){let b=document.getElementById('ofBar');const n=OF.q.length,f=OF.failed.length,off=typeof navigator!=='undefined'&&navigator.onLine===false;
  if(!n&&!f&&!off&&!OF.cached){if(b)b.remove();return}
  if(!b){b=document.createElement('div');b.id='ofBar';b.style.cssText='position:fixed;bottom:0;left:0;right:0;z-index:99999;background:#1f2937;color:#fff;padding:8px 12px;font-size:13px;display:flex;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap';document.body.appendChild(b)}
  b.innerHTML=`<span>${off?'📴 آفلاین':OF.cached&&!n?'⚠️ اینترنت ضعیف — اطلاعات ذخیره‌شده نمایش داده می‌شود':'🔄 اتصال'}${n?' — '+fa(n)+' تغییر در صف ارسال (پس از وصل شدن اینترنت خودکار ارسال می‌شود)':''}${f?' — '+fa(f)+' مورد ناموفق':''}</span>${n?'<button id="ofGo" style="background:#0f9d7a;color:#fff;border-radius:8px;padding:3px 10px">ارسال اکنون</button>':''}${f?'<button id="ofFail" style="background:#b45309;color:#fff;border-radius:8px;padding:3px 10px">مشاهده ناموفق‌ها</button>':''}`;
  const g=b.querySelector('#ofGo');if(g)g.onclick=()=>drain(true);const x=b.querySelector('#ofFail');if(x)x.onclick=()=>{const m=modal(`<h2>تغییرات ناموفق</h2><p class="muted">این موارد هنگام ارسال از سرور خطا گرفتند (مثلاً ردیف تکراری یا دسترسی). می‌توانید فایلشان را بگیرید یا حذفشان کنید.</p>${OF.failed.map(i=>`<div class="hint" style="border-bottom:1px solid var(--line);padding:4px 0"><b>${esc(i.method)} ${esc(i.path.split('?')[0])}</b><br>${esc(i.err||'')}</div>`).join('')}<div class="row" style="margin-top:8px"><button class="btn sec" id="ofDl">دریافت فایل</button><button class="btn red" id="ofClr">پاک کردن لیست</button><button class="btn sec" id="ofX">بستن</button></div>`);
   $('#ofX',m).onclick=()=>m.close();$('#ofDl',m).onclick=()=>download('failed-offline.json',JSON.stringify(OF.failed),'application/json');$('#ofClr',m).onclick=()=>{OF.failed=[];save();ui_();m.close()}}}
 async function drain(manual){await ld();if(OF.busy||!OF.q.length||!session)return;OF.busy=true;let okN=0;
  try{while(OF.q.length){const it=OF.q[0];
    try{await rawT(it.path,{method:it.method,auth:true,body:it.body,prefer:it.prefer},TO_W);OF.q.shift();okN++}
    catch(e){if(e&&e.net)break;
     if(it.tmp&&it.body&&!it.retriedNoId&&(e.status===400||/uuid|integer|invalid input/i.test(e.message||''))){const strip=b=>Array.isArray(b)?b.map(strip):(b&&typeof b==='object'?(delete b.id,b):b);strip(it.body);it.retriedNoId=true;continue}
     OF.q.shift();if(e&&(e.status===409||e.code==='23505')){okN++}else OF.failed.push(Object.assign({},it,{err:(e&&e.message)||String(e)}))}
    await save()}
  }finally{OF.busy=false;await save();ui_()}
  if(okN){try{note('✓ '+fa(okN)+' تغییر آفلاین ارسال شد');await reload()}catch(e){}}else if(manual&&OF.q.length)note('هنوز اتصال برقرار نیست')}
 function enqueue(path,opt){const method=opt.method||'POST';let body=opt.body,tmp=false;
  if(method==='POST'&&body&&!/on_conflict/.test(path)&&/\/rest\/v1\/ord_(orders|cheques|companies|sales)\b/.test(path)){const add=o=>{if(o&&typeof o==='object'&&o.id==null){o.id=(crypto.randomUUID?crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return (c==='x'?r:(r&3|8)).toString(16)}));tmp=true}};Array.isArray(body)?body.forEach(add):add(body)}
  OF.q.push({path,method,body,prefer:opt.prefer,tmp,at:Date.now()});save();ui_();
  const echo=Array.isArray(body)?body:[body];return method==='DELETE'?null:(/return=representation/.test(opt.prefer||'')||method==='PATCH'?echo:null)}
 sb=async function(path,opt){opt=opt||{};if(!opt.auth||!isData(path))return raw(path,opt);await ld();const method=opt.method||'GET';
  if(method==='GET'){try{const r=await rawT(path,opt,TO_R);if(OF.cached){OF.cached=false;ui_()}try{IDB.set('gc:'+path,{v:r,t:Date.now()})}catch(e){}if(OF.q.length)drain();return r}
   catch(e){if(e&&e.net){const c=await IDB.get('gc:'+path);if(c!==undefined){OF.cached=true;ui_();return c.v}}throw e}}
  try{const r=await rawT(path,opt,TO_W);if(OF.q.length)drain();return r}
  catch(e){if(e&&e.net){return enqueue(path,opt)}throw e}};
 window.addEventListener('online',()=>{ui_();drain(false)});window.addEventListener('offline',ui_);
 setInterval(()=>{if(OF.q.length)drain(false);else ui_()},20000);setTimeout(()=>{ld().then(()=>drain(false))},3000)})();

/* ================= «مالی محمد»: دفتر مالی مستقل (سفارش، چک، نقد) با داده‌های جدا + ورود از اکسل ================= */
const MF={loaded:false,loading:false,err:null,d:{orders:[],chq:[],cash:[]},q:{orders:'',chq:'',cash:''},f:{chk:'',cst:'',b:'',o:'',c:'',s:'',shc:false},tm:null,msg:''};
const MF_KEY='mfin:data',MF_CAT={orders:'سفارش‌ها',chq:'چک‌ها',cash:'نقد'};
const mfId=()=>'m'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const mfLive=k=>MF.d[k].filter(x=>!x.del);
const mfJk=s=>{const p=parseDate(s);return p?keyOf(p):null};
const mfDays=s=>{const p=parseDate(s),t=todayJ();return p?j2d(p.y,p.m,p.d)-j2d(t.y,t.m,t.d):null};
function mfMerge(a,b){const m=new Map();(a||[]).concat(b||[]).forEach(x=>{const o=m.get(x.id);if(!o||(x.u||0)>=(o.u||0))m.set(x.id,x)});return [...m.values()].filter(x=>!x.del||Date.now()-(x.u||0)<60*864e5)}
async function mfLoad(){if(MF.loading)return;MF.loading=true;
 try{const r=await sb('/rest/v1/ord_meta?key=eq.'+encodeURIComponent(MF_KEY)+'&select=*',{auth:true});const v=r&&r[0]&&r[0].value;if(v){['orders','chq','cash'].forEach(k=>{MF.d[k]=Array.isArray(v[k])?v[k]:[]})}MF.loaded=true;MF.err=null}
 catch(e){MF.err=err(e);MF.loaded=true}MF.loading=false;render()}
const mfEnsure=()=>{if(!MF.loaded&&!MF.loading)mfLoad();return MF.loaded};
function mfSave(){clearTimeout(MF.tm);MF.msg='در حال ذخیره…';MF.tm=setTimeout(async()=>{
 try{let rem=null;try{const r=await sb('/rest/v1/ord_meta?key=eq.'+encodeURIComponent(MF_KEY)+'&select=*',{auth:true});rem=r&&r[0]&&r[0].value}catch(e){}
  if(rem)['orders','chq','cash'].forEach(k=>{MF.d[k]=mfMerge(MF.d[k],rem[k])});
  await sb('/rest/v1/ord_meta?on_conflict=key',{method:'POST',auth:true,body:{key:MF_KEY,value:{orders:MF.d.orders,chq:MF.d.chq,cash:MF.d.cash,at:Date.now()}},prefer:'resolution=merge-duplicates,return=minimal'});MF.msg='ذخیره شد ✓'}
 catch(e){MF.msg='ذخیره نشد: '+err(e)}const el=$('#mfSt');if(el)el.textContent=MF.msg},500)}
const mfWait=()=>`<div class="ord-root" data-v="mf-wait"><p class="muted">${MF.err?'خطا: '+esc(MF.err):'در حال بارگذاری دفتر مالی…'}</p></div>`;
const mfHead=(t,extra)=>`<div class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">${t}</h2><span class="muted" id="mfSt" style="font-size:12px">${esc(MF.msg)}</span></div><div class="hint">دفتر مستقل مالی محمد — داده‌های این بخش جدا از بقیهٔ برنامه ثبت و نگهداری می‌شود.</div>${extra||''}</div>`;
const mfDateF=(id,v)=>`<div class="fld"><label>تاریخ</label><button type="button" class="datebtn" id="${id}">${v?'📅 '+esc(faTxt(v)):'📅 انتخاب تاریخ'}</button></div>`;
function mfDateBind(m,id,get,set){$('#'+id,m).onclick=()=>{const p=parseDate(get())||todayJ();JC.openPicker(JC.jToIso(p.y,p.m,p.d),(iso,j)=>{set(fmtD(j));$('#'+id,m).textContent='📅 '+faTxt(get())})}}
const mfSum=(L,f)=>L.reduce((s,x)=>s+(+x[f]||0),0);

/* ---- ورود از اکسل ---- */
const MF_FIELDS={
 orders:[['d','تاریخ',/تاریخ|date/i],['n','مشتری / شرکت',/مشتری|شرکت|نام|طرف|customer/i],['t','شرح / کالا',/شرح|کالا|محصول|توضیح|عنوان/i],['a','مبلغ',/مبلغ|قیمت|جمع|amount|price/i],['paid','پرداخت‌شده',/پرداخت|دریافت|واریز|paid/i],['note','یادداشت',/یادداشت|ملاحظات|note/i]],
 chq:[['d','تاریخ سررسید',/سررسید|تاریخ|date/i],['no','شماره / سریال',/شماره|سریال|serial|no/i],['bank','بانک',/بانک|bank/i],['n','طرف حساب',/طرف|نام|صاحب|شرکت|وجه/i],['a','مبلغ',/مبلغ|amount/i],['kind','نوع (دریافتی/پرداختی)',/نوع|kind|type/i],['st','وضعیت',/وضعیت|status/i],['note','توضیحات',/توضیح|یادداشت|note/i]],
 cash:[['d','تاریخ',/تاریخ|date/i],['kind','نوع (دریافت/پرداخت)',/نوع|kind|type/i],['a','مبلغ',/مبلغ|amount/i],['method','روش',/روش|method/i],['note','شرح',/شرح|توضیح|یادداشت|note/i]]};
const mfIsOut=v=>/پرداخت|خروج|out|برداشت|هزینه/i.test(String(v||''));
function mfConv(k,o,unit){const a=v=>{const n=toNum(v);return n==null?0:Math.round(n*unit)};const dt=v=>v===''||v==null?'':(anyDateToStr(v)||'');
 const b={id:mfId(),u:Date.now()};
 if(k==='orders')return Object.assign(b,{d:dt(o.d),n:String(o.n||'').trim(),t:String(o.t||'').trim(),a:a(o.a),paid:a(o.paid),st:'open',note:String(o.note||'').trim()});
 if(k==='chq'){const s=String(o.st||'');return Object.assign(b,{kind:mfIsOut(o.kind)?'out':'in',d:dt(o.d),no:String(o.no||'').trim(),bank:String(o.bank||'').trim(),n:String(o.n||'').trim(),a:a(o.a),st:/وصول|پاس|نقد|cleared/i.test(s)?'cleared':/برگشت|bounce/i.test(s)?'bounced':'pending',note:String(o.note||'').trim()})}
 return Object.assign(b,{d:dt(o.d),kind:mfIsOut(o.kind)?'out':'in',a:a(o.a),method:String(o.method||'نقد').trim(),note:String(o.note||'').trim()})}
function mfImport(k){const f=document.createElement('input');f.type='file';f.accept='.xlsx,.xlsm,.csv,.tsv,.txt';
 f.onchange=async()=>{try{const file=f.files[0];if(!file)return;const t=await readTable(file);const F=MF_FIELDS[k],used=new Set();
  const auto=F.map(([c,l,re])=>{const i=t.headers.findIndex((h,ix)=>!used.has(ix)&&re.test(h));if(i>=0)used.add(i);return i});
  const m=modal(`<h2>ورود از اکسل — ${MF_CAT[k]}</h2><p class="muted">${fa(t.rows.length)} ردیف در فایل «${esc(file.name)}». ستون هر فیلد را مشخص کنید (خودکار حدس زده شد):</p>
   ${F.map(([c,l],j)=>`<div class="row"><div class="fld" style="flex:1"><label>${l}</label><select data-mc="${c}"><option value="-1">— نادیده —</option>${t.headers.map((h,i)=>`<option value="${i}" ${auto[j]===i?'selected':''}>${esc(h)}</option>`).join('')}</select></div></div>`).join('')}
   <div class="row"><div class="fld"><label>واحد مبالغ در فایل</label><select id="mfUnit"><option value="1">ریال</option><option value="10">تومان</option></select></div></div>
   <div class="row" style="margin-top:10px"><button class="btn" id="mfGo">ورود ${fa(t.rows.length)} ردیف</button><button class="btn sec" id="mfX">انصراف</button></div>`);
  $('#mfX',m).onclick=()=>m.close();
  $('#mfGo',m).onclick=()=>{const idx={};$$('[data-mc]',m).forEach(s=>idx[s.dataset.mc]=+s.value);const unit=+$('#mfUnit',m).value;let n=0;
   t.rows.forEach(r=>{const o={};Object.keys(idx).forEach(c=>{o[c]=idx[c]>=0?r[idx[c]]:''});const x=mfConv(k,o,unit);if(!x.a&&!x.n&&!x.t&&!x.no)return;MF.d[k].push(x);n++});
   mfSave();m.close();note(fa(n)+' ردیف وارد شد ✓');render()}}catch(e){note('خطا در خواندن فایل: '+err(e))}};f.click()}
function mfExport(k){const L=mfLive(k).sort((a,b)=>(mfJk(a.d)||0)-(mfJk(b.d)||0));
 const rows={orders:[['تاریخ','مشتری / شرکت','شرح','مبلغ','پرداخت‌شده','مانده','وضعیت','یادداشت']].concat(L.map(x=>[x.d,x.n,x.t,x.a,x.paid,(x.a||0)-(x.paid||0),MF_ST[x.st]||'',x.note||''])),
  chq:chqPlainRows(L),
  cash:[['تاریخ','نوع','مبلغ','روش','شرح']].concat(L.map(x=>[x.d,x.kind==='out'?'پرداخت':'دریافت',x.a,x.method||'',x.note||'']))}[k];
 xfDlBlob('مالی-محمد-'+MF_CAT[k]+'.xlsx',buildXlsx([{name:MF_CAT[k],rows}]))}
const MF_ST={open:'در جریان',done:'تحویل/انجام شد',cancel:'لغو'},MF_CST={pending:'در انتظار',cleared:'وصول/پاس شد',bounced:'برگشتی'};
const mfBar=k=>`<div class="row"><button class="btn" id="mfAdd">＋ ثبت جدید</button><button class="chip" id="mfImp">⬆ ورود از اکسل</button><button class="chip" id="mfExp">⬇ خروجی اکسل</button><div class="fld" style="flex:1;min-width:140px"><input id="mfQ" placeholder="جستجو…" value="${esc(MF.q[k])}"></div></div>`;
function mfBindBar(k,open){$('#mfAdd').onclick=()=>open(null);$('#mfImp').onclick=()=>mfImport(k);$('#mfExp').onclick=()=>mfExport(k);let t;$('#mfQ').oninput=e=>{MF.q[k]=e.target.value;clearTimeout(t);t=setTimeout(()=>{const p=e.target.selectionStart;render();const i=$('#mfQ');if(i){i.focus();i.setSelectionRange(p,p)}},250)}}
const mfDel=(k,id)=>{const it=MF.d[k].find(x=>x.id===id);if(it){it.del=true;it.u=Date.now()}mfSave()};

/* ---- سفارشات ---- */
function mfOrd(){if(!mfEnsure())return mfWait();const q=norm(MF.q.orders);const L=mfLive('orders').filter(x=>!q||norm([x.n,x.t,x.note].join(' ')).includes(q)).sort((a,b)=>(mfJk(b.d)||0)-(mfJk(a.d)||0));
 return `<div class="ord-root" data-v="mfin.orders">${mfHead('سفارشات مالی محمد',mfBar('orders'))}<div class="card"><div class="hint">${fa(L.length)} سفارش · جمع مبلغ: <b>${fa(mfSum(L,'a'))}</b> · پرداخت‌شده: <b>${fa(mfSum(L,'paid'))}</b> · مانده: <b>${fa(mfSum(L,'a')-mfSum(L,'paid'))}</b></div>
 <div class="scroll"><table><tr><th>تاریخ</th><th>مشتری / شرکت</th><th>شرح</th><th>مبلغ</th><th>پرداخت‌شده</th><th>مانده</th><th>وضعیت</th><th></th></tr>
 ${L.slice(0,300).map(x=>`<tr><td>${esc(faTxt(x.d||''))}</td><td style="text-align:right">${esc(x.n||'')}</td><td style="text-align:right">${esc(x.t||'')}</td><td>${fa(x.a)}</td><td>${fa(x.paid)}</td><td><b style="color:${(x.a||0)-(x.paid||0)>0?'var(--bad)':'inherit'}">${fa((x.a||0)-(x.paid||0))}</b></td><td>${MF_ST[x.st]||''}</td><td style="white-space:nowrap"><button class="btn sm" data-me="${x.id}">ویرایش</button> <button class="btn red sm" data-md="${x.id}">حذف</button></td></tr>`).join('')||'<tr><td colspan="8" class="muted">هنوز سفارشی ثبت نشده؛ «ثبت جدید» یا «ورود از اکسل» را بزنید.</td></tr>'}</table></div></div></div>`}
function mfOrdOpen(x){const isNew=!x;x=Object.assign({d:fmtD(todayJ()),n:'',t:'',a:0,paid:0,st:'open',note:''},x||{});let d=x.d;
 const m=modal(`<h2>${isNew?'سفارش جدید':'ویرایش سفارش'}</h2><div class="row">${mfDateF('mo_d',d)}${input('mo_n','مشتری / شرکت',x.n)}</div><div class="row">${input('mo_t','شرح / کالا',x.t)}</div><div class="row">${moneyIn('mo_a','مبلغ (ریال)',x.a||'')}${moneyIn('mo_p','پرداخت‌شده (ریال)',x.paid||'')}<div class="fld"><label>وضعیت</label><select id="mo_s">${Object.entries(MF_ST).map(([k,v])=>`<option value="${k}" ${x.st===k?'selected':''}>${v}</option>`).join('')}</select></div></div><div class="row">${input('mo_o','یادداشت',x.note)}</div>
 <div class="row" style="margin-top:10px"><button class="btn" id="mo_ok">ذخیره</button><button class="btn sec" id="mo_x">انصراف</button></div>`);
 mfDateBind(m,'mo_d',()=>d,v=>{d=v});$('#mo_x',m).onclick=()=>m.close();
 $('#mo_ok',m).onclick=()=>{const o=isNew?{id:mfId()}:x;Object.assign(o,{d,n:$('#mo_n',m).value.trim(),t:$('#mo_t',m).value.trim(),a:toNum($('#mo_a',m).value)||0,paid:toNum($('#mo_p',m).value)||0,st:$('#mo_s',m).value,note:$('#mo_o',m).value.trim(),u:Date.now()});
  if(isNew)MF.d.orders.push(o);else{const i=MF.d.orders.findIndex(z=>z.id===o.id);if(i>=0)MF.d.orders[i]=o}mfSave();m.close();render()}}
function mfBindOrd(){if(!$('#mfAdd'))return;mfBindBar('orders',mfOrdOpen);$$('[data-me]').forEach(b=>b.onclick=()=>mfOrdOpen(MF.d.orders.find(z=>z.id===b.dataset.me)));$$('[data-md]').forEach(b=>b.onclick=()=>{if(confirm('حذف شود؟')){mfDel('orders',b.dataset.md);render()}})}

/* ---- چک‌ها ---- */
function mfChq(){if(!mfEnsure())return mfWait();const q=norm(MF.q.chq);
 let L=mfLive('chq').filter(x=>(!MF.f.chk||x.kind===MF.f.chk)&&(!MF.f.cst||x.st===MF.f.cst)&&(!q||norm([x.n,x.no,x.bank,x.note,x.ow,x.sr,x.sy,x.d,x.from,x.pe,x.nid].join(' ')).includes(q))&&(!MF.f.b||norm(x.bank).includes(norm(MF.f.b)))&&(!MF.f.o||norm(ownerFor(x.ow,x.bank)).includes(norm(MF.f.o)))&&(!MF.f.c||norm((x.n||'')+' '+(x.pe||'')).includes(norm(MF.f.c)))&&(!MF.f.s||norm([x.no,x.sr,x.sy].join(' ')).includes(norm(MF.f.s)))).sort((a,b)=>(mfJk(a.d)||9e9)-(mfJk(b.d)||9e9));
 const L0=L;L=L0.filter(x=>MF.f.cst||MF.f.shc||x.st!=='cleared');const hidN=L0.length-L.length;const toP=z=>z.map(x=>Object.assign({},x,{ow:ownerFor(x.ow,x.bank)}));const P=toP(L),P0=toP(L0);MF._L=P0;const bar=mfBar('chq').replace('</div>',`<div class="fld"><select id="mfFk"><option value="">همه</option><option value="in" ${MF.f.chk==='in'?'selected':''}>دریافتی</option><option value="out" ${MF.f.chk==='out'?'selected':''}>پرداختی</option></select></div><div class="fld"><select id="mfFs"><option value="">همه وضعیت‌ها</option>${Object.entries(MF_CST).map(([k,v])=>`<option value="${k}" ${MF.f.cst===k?'selected':''}>${v}</option>`).join('')}</select></div></div>`);
 return `<div class="ord-root" data-v="mfin.chq">${mfHead('ثبت و جدول چک‌ها',bar)}${cfDueBanner(MF.d.chq.filter(x=>!x.del))}<div class="card"><div class="row"><button class="btn sec sm" id="mfBk">🏦 بانک‌ها</button><button class="btn sec sm" id="mfOw">👤 صاحبان چک</button><button class="btn sec sm" id="mfSumB">📊 به تفکیک صاحب</button><button class="btn sec sm" id="mfTr">🗑 حذف‌شده‌ها</button></div><div class="row"><div class="fld"><label>بانک</label><input id="mfFb" list="dl_f_b" autocomplete="off" value="${esc(MF.f.b)}"></div><div class="fld"><label>نام صاحب چک</label><input id="mfFo" list="dl_f_o" autocomplete="off" value="${esc(MF.f.o)}"></div></div><div class="row"><div class="fld"><label>چک به نام / شرکت</label><input id="mfFc" list="dl_f_c" autocomplete="off" value="${esc(MF.f.c)}"></div><div class="fld"><label>شماره صیاد / سریال / سری</label><input id="mfFq" inputmode="numeric" value="${esc(MF.f.s)}"></div></div><div class="row"><button class="btn sec sm" id="mfFclr">✕ پاک کردن فیلترها</button></div>${fLists()}<div class="row"><button class="btn sec sm" id="mfClr">✔ وصول‌شده‌کردن چک‌های گذشته</button><button class="btn sec sm" id="mfUndo">↩ برگرداندن آخرین عملیات</button>${CHQ_TOOLS.bulk?'':'<button class="btn sec sm" id="mfBulk">🧩 صاحب دسته‌ای</button>'}<button class="btn sec sm" id="mfPrint">🖨 چاپ</button>${CHQ_TOOLS.legacy?'':'<button class="btn sec sm" id="mfLeg">🧰 تعیین صاحب چک‌های قدیمی (یک‌بار)</button>'}</div><label class="muted"><input type="checkbox" id="mfShc" ${MF.f.shc?'checked':''}> نمایش چک‌های وصول‌شده${hidN?' ('+fa(hidN)+' مخفی)':''}</label><div class="hint">${fa(L.length)} چک · دریافتی: <b>${fa(mfSum(L.filter(x=>x.kind!=='out'),'a'))}</b> · پرداختی: <b>${fa(mfSum(L.filter(x=>x.kind==='out'),'a'))}</b></div></div>${cfFlow(toP(mfLive('chq')))}<div id="mfList">${cfGroupsHtml(P,p=>(p.st==='pending'?`<button class="btn sm" data-mok="${esc(p.id)}">وصول شد</button> `:'')+`<button class="btn sec sm" data-me="${esc(p.id)}">ویرایش</button> <button class="btn red sm" data-md="${esc(p.id)}">حذف</button>`,p=>'')}</div></div>`}
function mfTrash(){const L=MF.d.chq.filter(x=>x.del);
 const m=modal(`<h2>🗑 چک‌های حذف‌شده</h2>${L.length?`<div class="scroll" style="max-height:55vh"><table style="min-width:0"><tr><th>تسویه</th><th>به نام</th><th>مبلغ</th><th></th></tr>${L.map(c=>`<tr><td>${faTxt(c.d||'')}</td><td style="text-align:right">${esc(c.pe||c.n||'')}</td><td>${fa(c.a)}</td><td style="white-space:nowrap"><button class="btn sm" data-r="${esc(c.id)}">بازگردانی</button> <button class="btn red sm" data-x="${esc(c.id)}">حذف نهایی</button></td></tr>`).join('')}</table></div>`:'<p class="muted">موردی نیست</p>'}<div class="row" style="margin-top:10px"><button class="btn sec" id="tr_c">بستن</button></div>`);
 $('#tr_c',m).onclick=()=>m.close();
 $$('[data-r]',m).forEach(b=>b.onclick=()=>{const c=MF.d.chq.find(z=>z.id===b.dataset.r);if(c){delete c.del;c.u=Date.now();mfSave()}m.close();render()});
 $$('[data-x]',m).forEach(b=>b.onclick=()=>{if(confirm('برای همیشه حذف شود؟')){const i=MF.d.chq.findIndex(z=>z.id===b.dataset.x);if(i>=0)MF.d.chq.splice(i,1);mfSave();m.close();render()}})}
function mfChqOpen(x){const isNew=!x;const v=Object.assign({kind:'in',from:fmtD(todayJ()),d:'',days:'',pe:'',n:'',nid:'',a:'',sr:'',no:'',sy:'',bank:'',ow:'',st:'pending',note:''},x||{});
 const m=modal(`<h2>${isNew?'چک جدید':'ویرایش چک'}</h2>${cfHtml(v)}<div class="row" style="margin-top:10px"><button class="btn" id="mc_ok">ذخیره</button><button class="btn sec" id="mc_x">انصراف</button></div>`);
 cfBind(m,v.id);$('#mc_x',m).onclick=()=>m.close();
 $('#mc_ok',m).onclick=()=>{const r=cfRead(m);if(r.err)return note(r.err);if(!cfCheck(r,v.id))return;
  const o=isNew?{id:mfId()}:x;Object.assign(o,{kind:r.kind,from:r.from,d:r.d,days:r.days,pe:r.pe,n:r.n,nid:r.nid,a:r.a||0,sr:r.sr,no:r.no,sy:r.sy,bank:r.bank,ow:r.ow,st:r.st,note:r.note,u:Date.now()});
  if(isNew)MF.d.chq.push(o);else{const i=MF.d.chq.findIndex(z=>z.id===o.id);if(i>=0)MF.d.chq[i]=o}mfSave();m.close();render()}}
function mfBindChq(){if(!$('#mfAdd'))return;mfBindBar('chq',mfChqOpen);
 [['mfFb','b'],['mfFo','o'],['mfFc','c'],['mfFq','s']].forEach(([i,k])=>{const e=$('#'+i);if(e)e.oninput=ev=>{MF.f[k]=ev.target.value;clearTimeout(MF._t);MF._t=setTimeout(()=>{render();const n=$('#'+i);if(n){n.focus();try{n.setSelectionRange(n.value.length,n.value.length)}catch(x){}}},350)}});
 if($('#mfShc'))$('#mfShc').onchange=e=>{MF.f.shc=e.target.checked;render()};cfGroupsBind(document,render);if($('#mfClr')){$('#mfClr').onclick=mfClearOverdue;{const e=$('#mfLeg');if(e)e.onclick=mfLegacyOwners}$('#mfUndo').onclick=mfUndoClear;$('#mfPrint').onclick=()=>cfPrint(MF._L||[]);{const e=$('#mfBulk');if(e)e.onclick=()=>cfBulkOwner((MF.d.chq.filter(x=>!x.del)).map(x=>Object.assign({},x,{ow:ownerFor(x.ow,x.bank)})),async(ids,ow)=>{MF.d.chq.forEach(x=>{if(ids.includes(String(x.id))){x.ow=ow;x.u=Date.now()}});mfSave();render()})}}if($('#mfBk')){$('#mfBk').onclick=()=>bankEdit();$('#mfOw').onclick=()=>ownerEdit();$('#mfSumB').onclick=()=>cfOwnerSum(MF._L||[]);$('#mfTr').onclick=mfTrash}if($('#mfFclr'))$('#mfFclr').onclick=()=>{MF.f.b=MF.f.o=MF.f.c=MF.f.s='';MF.q.chq='';render()};
 bankLoad().then(refreshLists);$('#mfFk').onchange=e=>{MF.f.chk=e.target.value;render()};$('#mfFs').onchange=e=>{MF.f.cst=e.target.value;render()};
 $$('[data-me]').forEach(b=>b.onclick=()=>mfChqOpen(MF.d.chq.find(z=>z.id===b.dataset.me)));$$('[data-md]').forEach(b=>b.onclick=()=>{if(confirm('حذف شود؟')){mfDel('chq',b.dataset.md);render()}});
 $$('[data-mok]').forEach(b=>b.onclick=()=>{const it=MF.d.chq.find(z=>z.id===b.dataset.mok);if(it){it.st='cleared';it.u=Date.now();mfSave();render()}})}

/* ---- جدول نقد و چک (ماهانه) + دفتر نقد ---- */
function mfMonthly(){const mp={};const g=(d)=>{const p=parseDate(d);return p?p.y+'/'+pad(p.m):'بدون تاریخ'};
 const z=k=>mp[k]||(mp[k]={ci:0,co:0,hi:0,ho:0});
 mfLive('cash').forEach(x=>{const r=z(g(x.d));if(x.kind==='out')r.co+=+x.a||0;else r.ci+=+x.a||0});
 mfLive('chq').forEach(x=>{if(x.st==='bounced')return;const r=z(g(x.d));if(x.kind==='out')r.ho+=+x.a||0;else r.hi+=+x.a||0});
 return Object.keys(mp).sort().reverse().map(k=>Object.assign({m:k},mp[k]))}
MF.rg='7';
function mfRange(){const t=todayJ(),T=j2d(t.y,t.m,t.d),r=MF.rg;let a=T,b=T;
 if(r==='tom'){a=b=T+1}else if(r==='7')b=T+6;else if(r==='14')b=T+13;else if(r==='30')b=T+29;else if(r==='month'){a=j2d(t.y,t.m,1);b=j2d(t.y,t.m,dim(t.y,t.m))}
 else if(r==='c'){const x=parseDate(MF.rf||''),y=parseDate(MF.rt||'');if(x)a=j2d(x.y,x.m,x.d);if(y)b=j2d(y.y,y.m,y.d);else b=a+6;if(b<a)b=a}
 return[a,b]}
function mfDaily(){const[a,b]=mfRange(),mp={};const z=n=>mp[n]||(mp[n]={ci:0,co:0,hi:0,ho:0});
 const dn=d=>{const p=parseDate(d);return p?j2d(p.y,p.m,p.d):null};
 mfLive('cash').forEach(x=>{const n=dn(x.d);if(n==null||n<a||n>b)return;const r=z(n);if(x.kind==='out')r.co+=+x.a||0;else r.ci+=+x.a||0});
 mfLive('chq').forEach(x=>{if(x.st==='bounced')return;const n=dn(x.d);if(n==null||n<a||n>b)return;const r=z(n);if(x.kind==='out')r.ho+=+x.a||0;else r.hi+=+x.a||0});
 const rows=[];let cum=0;const tot={ci:0,co:0,hi:0,ho:0};
 for(let n=a;n<=Math.min(b,a+400);n++){const r=mp[n]||{ci:0,co:0,hi:0,ho:0},net=r.ci+r.hi-r.co-r.ho;cum+=net;['ci','co','hi','ho'].forEach(k=>tot[k]+=r[k]);const o=d2j(n);rows.push({n,o,r,net,cum})}
 const chips=[['today','امروز'],['tom','فردا'],['7','۷ روز'],['14','۱۴ روز'],['30','۳۰ روز'],['month','این ماه'],['c','بازهٔ دلخواه']];
 const nz=r=>r.ci||r.co||r.hi||r.ho;
 return `<div class="card"><h3>جدول روزانهٔ نقد و چک</h3><div class="row" style="flex-wrap:wrap;gap:6px">${chips.map(([k,t])=>`<button class="btn ${MF.rg===k?'':'sec'} sm" data-mrg="${k}">${t}</button>`).join('')}</div>
 ${MF.rg==='c'?`<div class="row"><div class="fld"><label>از تاریخ</label><input id="mfRf" value="${esc(MF.rf||fmtD(d2j(a)))}"></div><div class="fld"><label>تا تاریخ</label><input id="mfRt" value="${esc(MF.rt||fmtD(d2j(b)))}"></div></div>`:''}
 <div class="hint">چک‌ها بر اساس تاریخ سررسید (چک برگشتی حساب نمی‌شود). «تجمعی» جمع خالص از اول بازه است.</div><div class="scroll"><table style="min-width:0"><tr><th>روز</th><th>نقد دریافتی</th><th>نقد پرداختی</th><th>چک دریافتی</th><th>چک پرداختی</th><th>خالص</th><th>تجمعی</th></tr>
 ${rows.map(w=>{const r=w.r,f=JC.isFriday?'':'';return `<tr style="${nz(r)?'':'opacity:.55'}"><td style="white-space:nowrap">${esc(weekday(w.o))} ${faTxt(fmtD(w.o))}</td><td>${r.ci?fa(r.ci):'—'}</td><td>${r.co?fa(r.co):'—'}</td><td>${r.hi?fa(r.hi):'—'}</td><td>${r.ho?fa(r.ho):'—'}</td><td><b style="color:${w.net<0?'var(--bad)':'inherit'}">${nz(r)?fa(w.net):'—'}</b></td><td style="color:${w.cum<0?'var(--bad)':'inherit'}">${fa(w.cum)}</td></tr>`}).join('')}
 <tr style="font-weight:700;background:var(--bg)"><td>جمع بازه</td><td>${fa(tot.ci)}</td><td>${fa(tot.co)}</td><td>${fa(tot.hi)}</td><td>${fa(tot.ho)}</td><td>${fa(tot.ci+tot.hi-tot.co-tot.ho)}</td><td></td></tr></table></div></div>`}
function mfCash(){if(!mfEnsure())return mfWait();const q=norm(MF.q.cash),M=mfMonthly();
 const L=mfLive('cash').filter(x=>!q||norm([x.method,x.note].join(' ')).includes(q)).sort((a,b)=>(mfJk(b.d)||0)-(mfJk(a.d)||0));const T=f=>M.reduce((s,r)=>s+r[f],0);
 return `<div class="ord-root" data-v="mfin.cash">${mfHead('جدول نقد و چک',mfBar('cash'))}
 ${mfDaily()}
 <div class="card"><h3>خلاصهٔ ماهانه</h3><div class="hint">چک‌ها بر اساس تاریخ سررسید حساب می‌شوند (چک برگشتی حساب نمی‌شود).</div><div class="scroll"><table><tr><th>ماه</th><th>نقد دریافتی</th><th>نقد پرداختی</th><th>چک دریافتی</th><th>چک پرداختی</th><th>خالص</th></tr>
 ${M.map(r=>`<tr><td>${esc(faTxt(r.m))}</td><td>${fa(r.ci)}</td><td>${fa(r.co)}</td><td>${fa(r.hi)}</td><td>${fa(r.ho)}</td><td><b style="color:${r.ci+r.hi-r.co-r.ho<0?'var(--bad)':'inherit'}">${fa(r.ci+r.hi-r.co-r.ho)}</b></td></tr>`).join('')||'<tr><td colspan="6" class="muted">دادهای نیست</td></tr>'}
 <tr style="font-weight:700;background:var(--bg)"><td>جمع</td><td>${fa(T('ci'))}</td><td>${fa(T('co'))}</td><td>${fa(T('hi'))}</td><td>${fa(T('ho'))}</td><td>${fa(T('ci')+T('hi')-T('co')-T('ho'))}</td></tr></table></div></div>
 <div class="card"><h3>دفتر نقد (دریافت و پرداخت)</h3><div class="scroll"><table><tr><th>تاریخ</th><th>نوع</th><th>مبلغ</th><th>روش</th><th>شرح</th><th></th></tr>
 ${L.slice(0,300).map(x=>`<tr><td>${esc(faTxt(x.d||''))}</td><td>${x.kind==='out'?'پرداخت':'دریافت'}</td><td>${fa(x.a)}</td><td>${esc(x.method||'')}</td><td style="text-align:right">${esc(x.note||'')}</td><td style="white-space:nowrap"><button class="btn sm" data-me="${x.id}">ویرایش</button> <button class="btn red sm" data-md="${x.id}">حذف</button></td></tr>`).join('')||'<tr><td colspan="6" class="muted">موردی ثبت نشده</td></tr>'}</table></div></div></div>`}
function mfCashOpen(x){const isNew=!x;x=Object.assign({kind:'in',d:fmtD(todayJ()),a:0,method:'نقد',note:''},x||{});let d=x.d;
 const m=modal(`<h2>${isNew?'ثبت نقد':'ویرایش'}</h2><div class="row"><div class="fld"><label>نوع</label><select id="mk_k"><option value="in" ${x.kind!=='out'?'selected':''}>دریافت</option><option value="out" ${x.kind==='out'?'selected':''}>پرداخت</option></select></div>${mfDateF('mk_d',d)}${moneyIn('mk_a','مبلغ (ریال)',x.a||'')}</div><div class="row">${input('mk_m','روش (نقد، کارت، …)',x.method)}${input('mk_o','شرح',x.note)}</div>
 <div class="row" style="margin-top:10px"><button class="btn" id="mk_ok">ذخیره</button><button class="btn sec" id="mk_x">انصراف</button></div>`);
 mfDateBind(m,'mk_d',()=>d,v=>{d=v});$('#mk_x',m).onclick=()=>m.close();
 $('#mk_ok',m).onclick=()=>{const o=isNew?{id:mfId()}:x;Object.assign(o,{kind:$('#mk_k',m).value,d,a:toNum($('#mk_a',m).value)||0,method:$('#mk_m',m).value.trim(),note:$('#mk_o',m).value.trim(),u:Date.now()});
  if(isNew)MF.d.cash.push(o);else{const i=MF.d.cash.findIndex(z=>z.id===o.id);if(i>=0)MF.d.cash[i]=o}mfSave();m.close();render()}}
function mfBindCash(){if(!$('#mfAdd'))return;$$('[data-mrg]').forEach(b=>b.onclick=()=>{MF.rg=b.dataset.mrg;render()});const rf=$('#mfRf'),rt=$('#mfRt');if(rf)rf.onchange=()=>{MF.rf=rf.value;render()};if(rt)rt.onchange=()=>{MF.rt=rt.value;render()};mfBindBar('cash',mfCashOpen);$$('[data-me]').forEach(b=>b.onclick=()=>mfCashOpen(MF.d.cash.find(z=>z.id===b.dataset.me)));$$('[data-md]').forEach(b=>b.onclick=()=>{if(confirm('حذف شود؟')){mfDel('cash',b.dataset.md);render()}})}

/* ---- داشبورد ---- */
function mfDash(){if(!mfEnsure())return mfWait();const pend=mfLive('chq').filter(x=>x.st==='pending'),pi=pend.filter(x=>x.kind!=='out'),po=pend.filter(x=>x.kind==='out');
 const soon=pend.filter(x=>{const d=mfDays(x.d);return d!=null&&d<=7}).sort((a,b)=>(mfJk(a.d)||0)-(mfJk(b.d)||0));
 const tm=todayJ(),mk=tm.y+'/'+pad(tm.m),inM=x=>{const p=parseDate(x.d);return p&&p.y+'/'+pad(p.m)===mk};
 const cin=mfSum(mfLive('cash').filter(x=>x.kind!=='out'&&inM(x)),'a'),cout=mfSum(mfLive('cash').filter(x=>x.kind==='out'&&inM(x)),'a');
 const os=mfLive('orders').filter(x=>x.st==='open'),unpaid=os.reduce((s,x)=>s+Math.max(0,(x.a||0)-(x.paid||0)),0);
 const K=(t,v,c)=>`<div><small>${t}</small><b${c?` style="color:${c}"`:''}>${v}</b></div>`;
 return `<div class="ord-root" data-v="mfin.dash">${(window.__tkCard&&window.__tkCard())||''}${mfHead('داشبورد مالی محمد')}<div class="card"><div class="mt">${K('چک دریافتی در انتظار',fa(mfSum(pi,'a')))}${K('چک پرداختی در انتظار',fa(mfSum(po,'a')))}${K('نقد دریافتی این ماه',fa(cin))}${K('نقد پرداختی این ماه',fa(cout))}${K('سفارش‌های در جریان',fa(os.length))}${K('مانده بدهی سفارش‌ها',fa(unpaid),unpaid>0?'var(--bad)':'')}</div></div>
 <div class="card"><h3>چک‌های سررسید نزدیک و عقب‌افتاده</h3>${soon.map(x=>{const d=mfDays(x.d);return `<div class="row" style="border-top:1px solid var(--line);padding:6px 0;justify-content:space-between"><span><b>${x.kind==='out'?'پرداختی':'دریافتی'}</b> · ${esc(x.n||'')} · ${fa(x.a)}</span><span style="color:${d<0?'var(--bad)':'#b45309'};font-weight:700">${d<0?fa(-d)+' روز گذشته':d===0?'امروز':fa(d)+' روز دیگر'}</span></div>`}).join('')||'<div class="muted">چک نزدیکی نداریم ✓</div>'}</div></div>`}
function mfBindDash(){if(window.__tkBind)window.__tkBind()}

/* ---- کمک‌کننده تاریخ و فهرست شرکت (برای همه فیلدهای تاریخ برنامه) ----
   - قالب ۰۰۰۰/۰۰/۰۰ هنگام تایپ: بعد از سال و بعد از ماه خودکار «/» می‌آید
   - دکمه «امروز» هنگام انتخاب هر فیلد تاریخ
   - فهرست پیشنهادی نام شرکت در فیلدهای «شرکت» */
(function dateAssist(){
  const IDS = new Set(['f_buy','f_ship','k_cheque_date','k_from_date','cf_from','cf_d','kf','kt','dDay','dFrom','dTo','dtFrom','dtTo','kcF','kcT','lfF','lfT','stF','stT','scF','scT','pfF','pfT','ofrom','oto','fvF','fvT','flF','flT','frF','frT','posF','posT','fe_day']);
  const labelOf = el => { try{ let l = el.id ? document.querySelector('label[for="' + el.id + '"]') : null; if(!l){ const p = el.parentElement; if(p) l = p.querySelector(':scope > label'); } return l ? l.textContent : ''; }catch(e){ return ''; } };
  const isDate = el => {
    if(!el || el.tagName !== 'INPUT') return false;
    const t = el.type || 'text'; if(t !== 'text' && t !== 'tel') return false;
    if(el.dataset.nodate) return false;
    if(el.dataset.date || IDS.has(el.id)) return true;
    if(/(1[34]\d\d|۱[۳۴]\d\d)\/(0[0-9]|۰[۰-۹])\/(0[0-9]|۰[۰-۹])/.test(el.placeholder||'')) return true;
    const lb = labelOf(el); return /تاریخ/.test(lb) && !/مدت/.test(lb);
  };
  const typing = (v, ins) => {
    v = toEn(v).replace(/[‎‏\s.\-\\]/g, '/').replace(/[^0-9/]/g, '').replace(/\/{2,}/g, '/').replace(/^\//, '');
    let p = v.split('/');
    if(p.length === 1 && p[0].length > 4){ const d = p[0]; p = [d.slice(0, 4), d.slice(4, 6), d.slice(6, 8)]; }
    p = p.slice(0, 3).map((x, i) => x.slice(0, i === 0 ? 4 : 2));
    let tail = '';
    if(ins){
      if(p.length === 1 && p[0].length === 4) tail = '/';
      else if(p.length === 2 && p[1].length === 1 && +p[1] > 1){ p[1] = '0' + p[1]; tail = '/'; }
      else if(p.length === 2 && p[1].length === 2) tail = '/';
      else if(p.length === 3 && p[2].length === 1 && +p[2] > 3) p[2] = '0' + p[2];
    }
    return p.join('/') + tail;
  };
  document.addEventListener('input', e => {
    const el = e.target; if(e.isComposing || !isDate(el)) return;
    const ins = !/^delete/.test(e.inputType || '') && el.selectionStart === el.value.length;
    const nv = typing(el.value, ins);
    if(nv !== el.value){ const atEnd = el.selectionStart === el.value.length; el.value = nv; if(atEnd){ try{ el.setSelectionRange(nv.length, nv.length); }catch(_){} } }
  }, true);
  document.addEventListener('change', e => {
    const el = e.target; if(!isDate(el)) return;
    const d = parseDate(el.value); if(d && el.value !== fmtD(d)) el.value = fmtD(d);
  }, true);
  /* دکمه «امروز» شناور بالای فیلد تاریخ */
  let chip = null, cur = null;
  const place = () => {
    if(!chip || !cur) return;
    if(!document.body.contains(cur)){ chip.hidden = true; cur = null; return; }
    const r = cur.getBoundingClientRect();
    chip.style.top = (r.top > 44 ? r.top - 34 : r.bottom + 4) + 'px';
    chip.style.left = Math.max(4, r.left + 4) + 'px';
  };
  const mkChip = () => {
    if(chip) return chip;
    chip = document.createElement('button'); chip.type = 'button'; chip.className = 'dtchip'; chip.textContent = '📅 امروز'; chip.hidden = true;
    const keep = e => e.preventDefault();
    chip.addEventListener('mousedown', keep); chip.addEventListener('touchstart', keep, {passive:false});
    chip.addEventListener('pointerdown', e => {
      e.preventDefault(); if(!cur) return;
      const el = cur; el.value = fmtD(todayJ());
      el.dispatchEvent(new Event('input', {bubbles:true})); el.dispatchEvent(new Event('change', {bubbles:true}));
      try{ el.setSelectionRange(el.value.length, el.value.length); }catch(_){}
      setTimeout(place, 60);
    });
    document.body.appendChild(chip); return chip;
  };
  /* فهرست پیشنهادی نام شرکت */
  const coNames = () => {
    const a = [];
    try{ S.companies.forEach(c => c.name && a.push(c.name)); }catch(_){}
    try{ O.visitors.forEach(v => v.company && a.push(v.company)); }catch(_){}
    try{ CO.list.forEach(c => c.name && a.push(c.name)); }catch(_){}
    return [...new Set(a.map(x => String(x).trim()).filter(Boolean))].sort((x, y) => x.localeCompare(y, 'fa'));
  };
  const coList = el => {
    let dl = document.getElementById('dl_auto_co');
    if(!dl){ dl = document.createElement('datalist'); dl.id = 'dl_auto_co'; document.body.appendChild(dl); }
    dl.innerHTML = coNames().map(n => `<option value="${esc(n)}">`).join('');
    el.setAttribute('list', 'dl_auto_co'); el.setAttribute('autocomplete', 'off');
  };
  document.addEventListener('focusin', e => {
    const el = e.target;
    if(el && el.tagName === 'INPUT' && !el.getAttribute('list') && /^\s*(نام )?شرکت\s*$/.test(labelOf(el))) coList(el);
    if(isDate(el)){ cur = el; mkChip().hidden = false; place(); }
  });
  document.addEventListener('focusout', e => { if(chip && e.target === cur){ chip.hidden = true; cur = null; } });
  window.addEventListener('scroll', place, true); window.addEventListener('resize', place);
  /* قالب و راهنما روی فیلدهای تاریخ */
  let pend = false;
  const sweep = () => document.querySelectorAll('input').forEach(el => {
    if(el.dataset.dtok || !isDate(el)) return;
    el.dataset.dtok = '1'; el.placeholder = '۰۰۰۰/۰۰/۰۰'; el.setAttribute('inputmode', 'numeric'); el.setAttribute('autocomplete', 'off'); el.dir = 'ltr'; el.style.textAlign = 'right';
  });
  new MutationObserver(() => { if(pend) return; pend = true; requestAnimationFrame(() => { pend = false; sweep(); }); }).observe(document.body, {childList:true, subtree:true});
  sweep();
})();

const accW=(h,k)=>h;
/* ================= حسابداری (کاملاً مستقل از «مالی محمد») ================= */
const ACC={loaded:false,loading:false,failed:null,acc:[],ent:[],rec:[],log:[],cfg:null,photos:{}};
const ACC_CATS=['اجاره','برق','آب','گاز','تلفن و اینترنت','حمل و نقل','تعمیرات','بسته‌بندی','تبلیغات','مالیات و عوارض','بیمه','اقساط','کارمزد بانکی','متفرقه'];
const ACC_KIND={expense:'هزینه',bill:'قبض',salary:'حقوق',transfer:'انتقال',income:'درآمد متفرقه',adjust:'تعدیل موجودی'};
const ACC_OUT=['expense','bill','salary'];
const accCfgDef=()=>({methods:null,floor:1e9,margin:10,hz:30,hist:90,pct:20,floorHol:false,cats:ACC_CATS.slice(),budgets:{},lock:''});
const accCfg=()=>Object.assign(accCfgDef(),ACC.cfg||{});
const accMethods=()=>{const c=accCfg();if(Array.isArray(c.methods))return c.methods;return (S.salesMethods||[]).filter(m=>['cash','pos','c2c'].includes(m.g)).map(m=>m.k)};
const accJdn=o=>j2d(o.y,o.m,o.d);
const accToday=()=>{const t=todayJ();return{o:t,n:accJdn(t),k:keyOf(t)}};
const accDate=n=>d2j(n);
const accIsOff=o=>JC.isOff(o.y,o.m,o.d);
const accLockedKey=k=>{const l=accCfg().lock;if(!l||k==null)return false;const p=String(l).split('/');const lk=(+p[0])*10000+(+p[1])*100+99;return k<=lk};
async function accLoad(){
 const [a,e,r,l,m]=await Promise.all([DB.all('acc_accounts'),DB.all('acc_entries'),DB.all('acc_recurring'),sb('/rest/v1/acc_log?select=*&order=at.desc&limit=150',{auth:true}),sb('/rest/v1/ord_meta?key=eq.acc_cfg&select=value',{auth:true})]);
 ACC.acc=a||[];ACC.ent=e||[];ACC.rec=r||[];ACC.log=l||[];ACC.cfg=(m&&m[0]&&m[0].value&&typeof m[0].value==='object')?m[0].value:null;ACC.loaded=true}
function accEnsure(){if(ACC.loaded||ACC.loading||ACC.failed)return;ACC.loading=true;accLoad().then(()=>{ACC.loading=false;accGen().catch(()=>{}).then(()=>render())}).catch(e=>{ACC.loading=false;ACC.failed=err(e);render()})}
function accGate(){
 if(!S.salesLoaded){ensureSales();return '<p class="muted">در حال بارگذاری فروش…</p>'}
 if(ACC.failed)return `<div class="card"><p>${esc(ACC.failed)}</p><p class="muted">فایل <b>accounting.sql</b> را یک‌بار در Supabase (SQL Editor) اجرا کنید؛ سپس تلاش دوباره.</p><button class="btn block" id="accRetry">تلاش دوباره</button></div>`;
 if(!ACC.loaded){accEnsure();return '<p class="muted">در حال بارگذاری حسابداری…</p>'}
 return ''}
const accLog=(action,row,detail)=>{try{sb('/rest/v1/acc_log',{method:'POST',auth:true,body:{who:(me&&me.name)||'',action,tbl:row&&row.tbl||'',row_id:row&&row.id?String(row.id):'',detail:detail||null},prefer:'return=minimal'}).catch(()=>{});ACC.log.unshift({at:new Date().toISOString(),who:(me&&me.name)||'',action,tbl:row&&row.tbl||'',row_id:row&&row.id||'',detail:detail||null})}catch(e){}};
async function accMetaSave(){await metaSave('acc_cfg',ACC.cfg||accCfgDef())}
const accAcName=id=>{const a=ACC.acc.find(x=>x.id===id);return a?a.name:'—'};
const accActive=()=>ACC.acc.filter(a=>a.active!==false);
const accEnt=()=>ACC.ent.filter(e=>!e.del);
/* موجودی حساب تا یک تاریخ (کلید yyyymmdd) */
function accBal(id,upto){const a=ACC.acc.find(x=>x.id===id);if(!a)return 0;let b=+a.opening||0;
 accEnt().forEach(e=>{if(e.status==='due'||(upto!=null&&e.dkey>upto))return;const v=+e.amount||0;
  if(e.kind==='transfer'){if(e.account_id===id)b-=v;if(e.to_account_id===id)b+=v}
  else if(e.account_id===id){if(ACC_OUT.includes(e.kind))b-=v;else b+=v}});return b}
const accTotal=()=>accActive().reduce((s,a)=>s+accBal(a.id),0);
/* ---------- پیش‌بینی نقدینگی ---------- */
function accPct(arr,p){if(!arr.length)return 0;const s=arr.slice().sort((a,b)=>a-b);return s[Math.max(0,Math.min(s.length-1,Math.floor((s.length-1)*p/100)))]}
function accInflowModel(){
 const C=accCfg(),T=accToday(),tick=new Set(accMethods()),arr=new Map();
 (S.sales||[]).forEach(r=>{const p=parseDate(r.day);if(!p)return;const dn=accJdn(p);
  Object.entries(r.amounts||{}).forEach(([m,v])=>{v=+v||0;if(!v||!tick.has(m))return;const pos=methodGroup(m)==='pos';const ak=keyOf(accDate(dn+(pos?1:0)));arr.set(ak,(arr.get(ak)||0)+v)})});
 const cls={},pool=[],poolH=[];
 for(let i=1;i<=C.hist;i++){const d=accDate(T.n-i),k=keyOf(d),v=arr.get(k)||0,h=accIsOff(d),w=JC.wdJs(d.y,d.m,d.d);const c=h?'h':'w'+w;(cls[c]=cls[c]||[]).push(v);(h?poolH:pool).push(v)}
 const pc=(c,h)=>{const L=cls[c]||[];if(L.length>=4)return accPct(L,C.pct);const P=h?poolH:pool;return P.length>=3?accPct(P,C.pct):0};
 const of=(d)=>{const h=accIsOff(d),w=JC.wdJs(d.y,d.m,d.d);const base=pc(h?'h':'w'+w,h);const fl=(h&&!C.floorHol)?0:(+C.floor||0);return{v:Math.max(base,fl),base,h}};
 return{of,arr}}
function accOutflows(from,to,ex){
 ex=ex||{};const T=accToday(),O=new Map();const add=(k,t,v,label)=>{if(!v)return;if(k==null)return;if(k<T.k)k=T.k;const o=O.get(k)||{chq:0,ord:0,bill:0,det:[]};o[t]+=v;o.det.push({t,v,label});O.set(k,o)};
 (S.cheques||[]).forEach(c=>{if(c._st!=='pending'||c._key==null||String(c.id)===String(ex.cheque))return;add(c._key,'chq',c.amount||0,'چک '+(c.payee||c.company||''))});
 (S.orders||[]).forEach(o=>{if(o._dup||o.status==='کنسل شده'||String(o.id)===String(ex.order))return;
  if(o.settle_type==='نقد'){const k=o._ship!=null?o._ship:null;if(k!=null&&k>=T.k)add(k,'ord',o.amount||0,'سفارش نقد '+(o.company||''))}
  else if(o._set!=null&&o._set>=T.k)add(o._set,'ord',o.amount||0,'تسویه '+(o.company||''))});
 accEnt().forEach(e=>{if(e.status!=='due'||!ACC_OUT.includes(e.kind))return;add(e.dkey,'bill',+e.amount||0,(ACC_KIND[e.kind]||'')+' '+(e.category||e.party||''))});
 return O}
function accFc(o){
 o=o||{};const C=accCfg(),T=accToday(),hz=o.hz||C.hz,M=accInflowModel(),O=accOutflows(null,null,o.ex);
 let bal=accTotal();const start=bal,days=[];let minBal=bal,minI=-1;
 for(let i=0;i<=hz;i++){const d=accDate(T.n+i),k=keyOf(d),inf=M.of(d),out=O.get(k)||{chq:0,ord:0,bill:0,det:[]};
  const net=inf.v-out.chq-out.ord-out.bill;bal+=net;if(minI<0||bal<minBal){minBal=bal;minI=i}
  days.push({i,d,k,off:inf.h,inflow:inf.v,base:inf.base,chq:out.chq,ord:out.ord,bill:out.bill,det:out.det,bal,wd:weekday(d),hol:JC.holiday(d.y,d.m,d.d)||(JC.isFriday(d.y,d.m,d.d)?'جمعه':'')})}
 const wk=days.slice(0,8).reduce((s,x)=>s+x.chq+x.ord+x.bill,0),margin=Math.round(wk*(+C.margin||0)/100);
 const short=days.filter(x=>x.bal<0);
 const ceilFrom=(k)=>{let i=days.findIndex(x=>x.k>=k);if(i<0)i=days.length-1;let m=Infinity;for(let j=i;j<days.length;j++)m=Math.min(m,days[j].bal);return Math.max(0,Math.floor(m-margin))};
 return{days,start,minBal,minDay:days[minI],margin,short,first:short[0]||null,ceiling:ceilFrom(T.k),ceilFrom,hz}}
const accFcCache=()=>{const key=[ACC.ent.length,(ACC.cfg&&JSON.stringify(ACC.cfg)).length,(S.cheques||[]).length,(S.orders||[]).length,(S.sales||[]).length,ACC.acc.length].join('|')+accToday().k;
 if(!accFcCache.c||accFcCache.k!==key){accFcCache.c=accFc();accFcCache.k=key}return accFcCache.c};
const accNeedFc=()=>ACC.loaded&&S.salesLoaded&&accActive().length>=0;
/* هشدار سقف خرید در فرم سفارش و چک (کاملاً اختیاری؛ فقط اگر حسابداری بارگذاری شده باشد) */
function accWarnFor(amount,dateKey,ex){try{if(!ACC.loaded||!S.salesLoaded||!amount)return '';const f=accFc({ex});const c=f.ceilFrom(dateKey!=null?dateKey:accToday().k);
 if(amount>c)return '⚠ این مبلغ ('+fa(amount)+') از «سقف خرید» ('+fa(c)+' ریال) بیشتر است؛ طبق پیش‌بینی نقدینگی ممکن است موجودی منفی شود.';return ''}catch(e){return ''}}
async function accBoot(){if(ACC.loaded||ACC.loading||ACC.failed||!isMgr())return;try{ACC.loading=true;await accLoad();ACC.loading=false}catch(e){ACC.loading=false;ACC.failed=err(e)}}
/* ---------- تولید سررسیدهای تکرارشونده ---------- */
async function accGen(){
 if(!isMgr()||!ACC.rec.length)return;const T=accToday();let made=0;
 for(const r of ACC.rec){if(r.active===false)continue;const st=parseDate(r.start)||T.o;const sn=accJdn(st);
  for(let n=Math.max(sn,T.n);n<=T.n+35;n++){const d=accDate(n);let hit=false;
   if(r.every==='week')hit=((n-sn)%7===0);else{const dom=Math.min(+r.dom||1,JC.dim?JC.dim(d.y,d.m):30);hit=d.d===dom}
   if(!hit)continue;const ref='rec:'+r.id+':'+fmtD(d);if(ACC.ent.some(e=>e.ref===ref))continue;
   const rec={day:fmtD(d),dkey:keyOf(d),kind:r.kind||'expense',category:r.category||null,amount:+r.amount||0,account_id:r.account_id||null,party:r.title||null,note:'تکرارشونده',status:'due',ref,del:false};
   const sv=await DB.save('acc_entries',rec);if(sv){ACC.ent.push(sv);made++}}}
 if(made)accLog('gen',{tbl:'acc_entries'},{n:made})}
/* ---------- نمایش‌های کمکی ---------- */
const accSel=(id,opts,val,empty)=>`<select id="${id}">${empty!=null?`<option value="">${empty}</option>`:''}${opts.map(o=>{const v=Array.isArray(o)?o[0]:o,t=Array.isArray(o)?o[1]:o;return `<option value="${esc(v)}" ${String(v)===String(val)?'selected':''}>${esc(t)}</option>`}).join('')}</select>`;
const accAcOpts=()=>accActive().map(a=>[a.id,a.name]);
const accDay=s=>{const d=parseDate(s);return d?weekday(d)+' '+faTxt(fmtD(d)):'—'};
const accMonthKey=s=>{const d=parseDate(s);return d?d.y+'/'+pad(d.m):''};
const accTbl=(heads,rows)=>`<div class="scroll"><table style="min-width:0"><tr>${heads.map(h=>'<th>'+h+'</th>').join('')}</tr>${rows.join('')||`<tr><td colspan="${heads.length}" class="muted">موردی نیست</td></tr>`}</table></div>`;
const accKpi=(t,v,c)=>`<div class="card" style="flex:1;min-width:150px;${c?'border-color:'+c:''}"><div class="hint" style="margin:0">${t}</div><div style="font-size:1.15em;font-weight:700;${c?'color:'+c:''}">${v}</div></div>`;
const accRed='var(--bad)';
const faN=n=>'<bdi dir="ltr">'+fa(n)+'</bdi>';
const accXl=(name,rows)=>xfDlBlob(name+'.xlsx',buildXlsx([{name:name.slice(0,28),rows}]));
function accPhotoPrompt(cb){const inp=document.createElement('input');inp.type='file';inp.accept='image/*';inp.onchange=()=>{const f=inp.files[0];if(!f)return;const im=new Image(),u=URL.createObjectURL(f);im.onload=()=>{const sc=Math.min(1,900/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*sc);c.height=Math.round(im.height*sc);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);cb(c.toDataURL('image/jpeg',.6))};im.src=u};inp.click()}
/* ================= ۱) نقدینگی و سقف خرید ================= */
function viewAccLiq(){const g=accGate();if(g)return accW(g,'acc.liq');
 const C=accCfg(),f=accFc({hz:S.accHz||C.hz}),T=accToday();S.accHz=S.accHz||C.hz;
 const ms=ordMethods().filter(m=>['cash','pos','c2c','voucher','credit'].includes(m.g)||true);
 const tick=new Set(accMethods());
 const W=f.days;const mx=Math.max(...W.map(x=>x.bal),1),mn=Math.min(...W.map(x=>x.bal),0),rg=(mx-mn)||1;
 const svg=`<svg viewBox="0 0 300 80" style="width:100%;height:90px;direction:ltr"><line x1="0" x2="300" y1="${80-((0-mn)/rg)*74-3}" y2="${80-((0-mn)/rg)*74-3}" stroke="#999" stroke-dasharray="3"/><polyline fill="none" stroke="#1F78B4" stroke-width="1.6" points="${W.map((x,i)=>(i*300/Math.max(1,W.length-1)).toFixed(1)+','+(80-((x.bal-mn)/rg)*74-3).toFixed(1)).join(' ')}"/>${W.filter(x=>x.bal<0).map(x=>`<circle r="2" fill="#d00" cx="${(x.i*300/Math.max(1,W.length-1)).toFixed(1)}" cy="${(80-((x.bal-mn)/rg)*74-3).toFixed(1)}"/>`).join('')}</svg>`;
 const alert=f.short.length?`<div class="card" style="border-color:${accRed}"><b style="color:${accRed}">🔴 کمبود نقدینگی پیش‌بینی می‌شود</b><div class="hint" style="margin:4px 0 0">${f.short.slice(0,8).map(x=>`${accDay(fmtD(x.d))}: <b>${faN(x.bal)}</b>`).join(' · ')}${f.short.length>8?' · …':''}</div><div class="hint">بیشترین کمبود: ${faN(Math.min(...f.short.map(x=>x.bal)))} ریال — برای جبران، واریز/وام یا جابه‌جایی سررسیدها لازم است.</div></div>`:`<div class="card" style="border-color:#2b8a3e"><b style="color:#2b8a3e">✅ در ${fa(f.hz)} روز آینده کمبودی پیش‌بینی نمی‌شود</b></div>`;
 const tr=W.map(x=>`<tr style="${x.bal<0?'background:rgba(220,0,0,.09)':''}"><td style="text-align:right;white-space:nowrap">${x.wd} ${faTxt(fmtD(x.d))}${x.hol?' <span class="hol">'+esc(x.hol)+'</span>':''}</td><td>${fa(x.inflow)}${x.off?'<div class="hint" style="margin:0">واریز کارتخوان ۱۶:۰۰</div>':''}</td><td>${x.chq?fa(x.chq):'—'}</td><td>${x.ord?fa(x.ord):'—'}</td><td>${x.bill?fa(x.bill):'—'}</td><td><b style="${x.bal<0?'color:'+accRed:''}">${faN(x.bal)}</b></td></tr>`);
 return accW(`${alert}
 <div class="row">${accKpi('موجودی فعلی حساب‌ها',fa(f.start)+' ریال')}${accKpi('سقف خرید امروز',fa(f.ceiling)+' ریال',f.ceiling<=0?accRed:'#2b8a3e')}${accKpi('کمترین موجودی پیش‌بینی',faN(f.minBal)+' ریال',f.minBal<0?accRed:'')}${accKpi('حاشیهٔ اطمینان',fa(f.margin)+' ریال')}</div>
 <div class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">پیش‌بینی روزانه</h2><div class="chips">${[30,60,90].map(n=>`<button class="chip ${S.accHz===n?'on':''}" data-hz="${n}">${fa(n)} روز</button>`).join('')}</div></div>${svg}
 <div class="hint">ورودی هر روز = «حداقل محتاطانهٔ» همان نوع روز (صدک ${fa(C.pct)}ام ${fa(C.hist)} روز گذشته) با کف ${fa(C.floor)} ریال. کارتخوان‌ها فردا صبح واریز می‌شوند و در روز تعطیل ساعت ۱۶:۰۰.</div>
 ${accTbl(['روز','ورودی نقدشونده','چک‌های صادره','سفارش نقد/تسویه','قبض و هزینه','موجودی پایان روز'],tr)}</div>
 <details class="card"><summary><b>⚙ تنظیم گزارش</b></summary>
 <div class="hint">روش‌هایی که جزو درآمد نقدشونده حساب شوند:</div><div class="chips">${ms.map(m=>`<label class="chip"><input type="checkbox" data-am="${esc(m.k)}" ${tick.has(m.k)?'checked':''}> ${esc(m.n)}${m.g==='pos'?' (فردا)':''}</label>`).join('')}</div>
 <div class="row">${moneyIn('ac_floor','حداقل درآمد روزانه (ریال) — کف',C.floor)}${input('ac_margin','حاشیهٔ اطمینان (٪ تعهدات هفتهٔ آینده)',C.margin,'inputmode="numeric" data-nodate="1"')}${input('ac_pct','صدک محافظه‌کاری (۱۰ تا ۵۰)',C.pct,'inputmode="numeric" data-nodate="1"')}${input('ac_hist','تعداد روز تاریخچه',C.hist,'inputmode="numeric" data-nodate="1"')}</div>
 <label class="muted"><input type="checkbox" id="ac_fh" ${C.floorHol?'checked':''}> کف حداقل درآمد در روزهای تعطیل هم اعمال شود</label>
 <div class="row" style="margin-top:8px"><button class="btn" id="ac_save">ذخیرهٔ تنظیمات</button><button class="btn sec" id="ac_x">⬇ اکسل پیش‌بینی</button></div></details>`,'acc.liq')}
function bindAccLiq(){
 const r=$('#accRetry');if(r)r.onclick=()=>{ACC.failed=null;render()};if(!ACC.loaded)return;
 $$('[data-hz]').forEach(b=>b.onclick=()=>{S.accHz=+b.dataset.hz;render()});
 const sv=$('#ac_save');if(!sv)return;
 sv.onclick=async()=>{const C=accCfg();C.methods=$$('[data-am]').filter(x=>x.checked).map(x=>x.dataset.am);C.floor=toNum($('#ac_floor').value)||0;C.margin=Math.max(0,Math.min(100,toNum($('#ac_margin').value)||0));C.pct=Math.max(1,Math.min(90,toNum($('#ac_pct').value)||20));C.hist=Math.max(14,Math.min(365,toNum($('#ac_hist').value)||90));C.floorHol=$('#ac_fh').checked;
  try{ACC.cfg=Object.assign({},ACC.cfg||{},C);await accMetaSave();accLog('cfg',{tbl:'ord_meta'},{liq:1});note('ذخیره شد ✓');render()}catch(e){note('خطا: '+err(e))}};
 $('#ac_x').onclick=()=>{const f=accFc({hz:S.accHz});accXl('پیش‌بینی-نقدینگی',[['روز','تاریخ','ورودی','چک','سفارش نقد/تسویه','قبض/هزینه','موجودی']].concat(f.days.map(x=>[x.wd,fmtD(x.d),x.inflow,x.chq,x.ord,x.bill,x.bal])))}}
/* ================= فرم ثبت (هزینه/قبض/حقوق/درآمد) ================= */
function accForm(kind,e,pre){
 const isNew=!e;e=Object.assign({day:fmtD(todayJ()),amount:'',category:'',party:'',note:'',status:kind==='bill'?'due':'paid',account_id:(accActive()[0]||{}).id||'',person_id:'',month:''},pre||{},e||{});
 const C=accCfg();const cats=[...new Set(C.cats.concat(e.category?[e.category]:[]))];
 const isSal=kind==='salary';
 const m=modal(`<h2>${isNew?'ثبت ':'ویرایش '}${ACC_KIND[kind]}</h2><form id="af" autocomplete="off">
 <div class="row">${accSelFld('af_st','وضعیت',[['paid','پرداخت شده'],['due','در انتظار پرداخت (سررسید)']],e.status)}${input('af_day',e.status==='due'?'تاریخ سررسید':'تاریخ پرداخت',e.day,'inputmode="numeric"')}</div>
 <div class="row">${moneyIn('af_a','مبلغ (ریال)',e.amount)}${accSelFld('af_ac','پرداخت از حساب',accAcOpts(),e.account_id,'—')}</div>
 ${isSal?`<div class="row">${accSelFld('af_pe','فرد',(S.hr?S.hr.people:[]).map(p=>[p.id,p.name]),e.person_id,'—')}${input('af_mo','ماه حقوق (مثلاً ۱۴۰۵/۰۹)',e.month||'','inputmode="numeric" data-nodate="1"')}</div>`:`<div class="row">${accSelFld('af_cat','دسته',cats,e.category,'—')}${input('af_cn','یا دستهٔ جدید','')}</div><div class="row">${input('af_party',kind==='bill'?'شناسه/نام قبض':'طرف حساب',e.party)}</div>`}
 <div class="fld"><label for="af_note">توضیحات</label><textarea id="af_note">${esc(e.note||'')}</textarea></div>
 <div class="row"><button type="button" class="btn sec sm" id="af_ph">📎 عکس رسید</button><span class="hint" id="af_phs">${e.id?'(برای تغییر عکس دوباره انتخاب کنید)':''}</span></div>
 <div class="row" style="margin-top:10px"><button class="btn" id="af_save">ذخیره</button><button type="button" class="btn sec" id="af_cancel">انصراف</button></div></form>`);
 let photo=null;$('#af_cancel',m).onclick=()=>m.close();$('#af_ph',m).onclick=()=>accPhotoPrompt(d=>{photo=d;$('#af_phs',m).textContent='✓ عکس انتخاب شد'});
 const st=$('#af_st',m),lb=document.querySelector('label[for="af_day"]');st.onchange=()=>{lb.textContent=st.value==='due'?'تاریخ سررسید':'تاریخ پرداخت'};
 $('#af',m).onsubmit=async ev=>{ev.preventDefault();const p=parseDate($('#af_day',m).value);if(!p)return note('تاریخ نامعتبر است');const a=toNum($('#af_a',m).value);if(!a||a<=0)return note('مبلغ را وارد کنید');
  if(accLockedKey(keyOf(p))||(!isNew&&accLockedKey(e.dkey)))return note('این ماه قفل شده است');
  const rec={day:fmtD(p),dkey:keyOf(p),kind,amount:a,status:st.value,account_id:$('#af_ac',m).value||null,note:$('#af_note',m).value.trim()||null};
  if(isSal){rec.person_id=$('#af_pe',m).value||null;rec.month=toEn($('#af_mo',m).value).trim()||null;const pp=(S.hr?S.hr.people:[]).find(x=>String(x.id)===String(rec.person_id));rec.party=pp?pp.name:null;rec.category='حقوق'}
  else{rec.category=($('#af_cn',m).value.trim()||$('#af_cat',m).value)||null;rec.party=$('#af_party',m).value.trim()||null;
   if(rec.category&&!C.cats.includes(rec.category)){ACC.cfg=Object.assign({},ACC.cfg||{},{cats:C.cats.concat([rec.category])});accMetaSave().catch(()=>{})}}
  if(!isNew)rec.id=e.id;else rec.created_by=(me&&me.name)||null;$('#af_save',m).disabled=true;
  try{const sv=await DB.save('acc_entries',rec);if(isNew){ACC.ent.push(sv)}else Object.assign(ACC.ent.find(x=>x.id===e.id)||{},sv||rec);
   if(photo&&sv)await sb('/rest/v1/acc_photos',{method:'POST',auth:true,body:{entry_id:(sv.id||e.id),data:photo},prefer:'return=minimal'}).catch(()=>note('عکس ذخیره نشد'));
   accLog(isNew?'add':'edit',{tbl:'acc_entries',id:sv&&sv.id||e.id},{kind,amount:a,day:rec.day,status:rec.status,cat:rec.category||rec.party});m.close();note('ذخیره شد ✓');render()}
  catch(x){$('#af_save',m).disabled=false;note('خطا: '+err(x),5000)}}}
const accSelFld=(id,label,opts,val,empty)=>`<div class="fld"><label for="${id}">${label}</label>${accSel(id,opts,val,empty)}</div>`;
async function accDel(e){if(accLockedKey(e.dkey))return note('این ماه قفل شده است');if(!confirm('این مورد حذف شود؟ (در دفتر کل قابل بازگردانی است)'))return;
 try{await DB.save('acc_entries',{id:e.id,del:true});e.del=true;accLog('del',{tbl:'acc_entries',id:e.id},{amount:e.amount,kind:e.kind});render()}catch(x){note('خطا: '+err(x))}}
async function accPayDue(e){const ac=accActive();const m=modal(`<h2>ثبت پرداخت</h2><div class="muted">${esc(ACC_KIND[e.kind]||'')} ${esc(e.category||e.party||'')} — ${fa(e.amount)} ریال</div><div class="row">${input('pd_day','تاریخ پرداخت',fmtD(todayJ()),'inputmode="numeric"')}${accSelFld('pd_ac','از حساب',ac.map(a=>[a.id,a.name]),e.account_id||(ac[0]||{}).id,'—')}</div><div class="row" style="margin-top:10px"><button class="btn" id="pd_ok">پرداخت شد ✓</button><button class="btn sec" id="pd_c">انصراف</button></div>`);
 $('#pd_c',m).onclick=()=>m.close();$('#pd_ok',m).onclick=async()=>{const p=parseDate($('#pd_day',m).value);if(!p)return note('تاریخ نامعتبر');if(accLockedKey(keyOf(p)))return note('این ماه قفل شده است');
  try{const sv=await DB.save('acc_entries',{id:e.id,status:'paid',day:fmtD(p),dkey:keyOf(p),account_id:$('#pd_ac',m).value||null});Object.assign(e,sv||{status:'paid',day:fmtD(p),dkey:keyOf(p)});accLog('pay',{tbl:'acc_entries',id:e.id},{amount:e.amount});m.close();note('ثبت شد ✓');render()}catch(x){note('خطا: '+err(x))}}}
async function accPhotoShow(id){try{const r=await sb('/rest/v1/acc_photos?entry_id=eq.'+id+'&select=data&order=created_at.desc&limit=1',{auth:true});if(!r||!r.length)return note('عکسی ثبت نشده');const m=modal(`<img src="${r[0].data}" style="max-width:100%;border-radius:8px"><div class="row" style="margin-top:8px"><button class="btn sec" id="ph_c">بستن</button></div>`);$('#ph_c',m).onclick=()=>m.close()}catch(e){note('خطا: '+err(e))}}
/* ---------- لیست مشترک هزینه/قبض ---------- */
function accList(kind){
 const g=accGate();if(g)return accW(g,'acc.'+(kind==='expense'?'exp':'bill'));
 S.accF=S.accF||{};const F=S.accF[kind]=S.accF[kind]||{q:'',cat:'',st:'',mo:''};
 let L=accEnt().filter(e=>e.kind===kind);const months=[...new Set(L.map(e=>accMonthKey(e.day)))].sort().reverse();
 const cats=[...new Set(L.map(e=>e.category).filter(Boolean))];
 L=L.filter(e=>(!F.cat||e.category===F.cat)&&(!F.st||e.status===F.st)&&(!F.mo||accMonthKey(e.day)===F.mo)&&(!F.q||norm((e.party||'')+(e.category||'')+(e.note||'')).includes(norm(F.q)))).sort((a,b)=>(a.status==='due'?0:1)-(b.status==='due'?0:1)||(a.status==='due'?a.dkey-b.dkey:b.dkey-a.dkey));
 const paid=L.filter(e=>e.status==='paid').reduce((s,e)=>s+(+e.amount||0),0),due=L.filter(e=>e.status==='due').reduce((s,e)=>s+(+e.amount||0),0);
 const byCat={};L.forEach(e=>{const k=e.category||'بدون دسته';byCat[k]=(byCat[k]||0)+(+e.amount||0)});
 const bud=accCfg().budgets||{};
 const catRows=Object.entries(byCat).sort((a,b)=>b[1]-a[1]).map(([k,v])=>{const b=+bud[k]||0;return `<tr><td style="text-align:right">${esc(k)}</td><td>${fa(v)}</td><td>${b?fa(b):'—'}</td><td>${b?`<span style="color:${v>b?accRed:'#2b8a3e'}">${v>b?'⚠ '+fa(v-b)+' بیشتر':'در بودجه'}</span>`:''}</td></tr>`});
 const rows=L.slice(0,400).map(e=>`<tr><td style="white-space:nowrap">${e.status==='due'?'⏳ ':''}${accDay(e.day)}</td><td>${esc(e.category||'—')}</td><td style="text-align:right">${esc(e.party||'')}${e.note?'<div class="hint" style="margin:0">'+esc(e.note)+'</div>':''}</td><td>${fa(e.amount)}</td><td>${esc(accAcName(e.account_id))}</td><td style="white-space:nowrap">${e.status==='due'?`<button class="btn sm" data-pay="${e.id}">پرداخت</button> `:''}<button class="btn sec sm" data-ed="${e.id}">ویرایش</button> <button class="btn sec sm" data-ph="${e.id}">📎</button> <button class="btn red sm" data-dl="${e.id}">حذف</button></td></tr>`);
 return accW(`<div class="card"><div class="row"><button class="btn" id="al_add">＋ ${kind==='bill'?'قبض جدید':'هزینهٔ جدید'}</button><button class="btn sec sm" id="al_x">⬇ اکسل</button></div>
 <div class="row"><div class="fld" style="flex:2"><input id="al_q" placeholder="جستجو…" value="${esc(F.q)}"></div>${accSel('al_cat',cats,F.cat,'همهٔ دسته‌ها')}${accSel('al_mo',months,F.mo,'همهٔ ماه‌ها')}${accSel('al_st',[['paid','پرداخت‌شده'],['due','در انتظار']],F.st,'همهٔ وضعیت‌ها')}</div>
 <div class="hint">پرداخت‌شده: <b>${fa(paid)}</b> · در انتظار: <b style="color:${accRed}">${fa(due)}</b> ریال · ${fa(L.length)} مورد</div>${accTbl(['تاریخ','دسته','طرف حساب / توضیح','مبلغ','حساب','عملیات'],rows)}</div>
 <details class="card"><summary><b>📊 به تفکیک دسته و بودجه</b></summary>${accTbl(['دسته','مجموع','بودجه','وضعیت'],catRows)}<div class="hint">بودجهٔ هر دسته را در «تنظیمات حسابداری» وارد کنید.</div></details>`,'acc.'+(kind==='expense'?'exp':'bill'))}
function bindAccList(kind){
 const r=$('#accRetry');if(r)r.onclick=()=>{ACC.failed=null;render()};if(!ACC.loaded)return;const F=S.accF[kind];
 $('#al_add').onclick=()=>accForm(kind);const rd=()=>render();
 $('#al_q').onchange=e=>{F.q=e.target.value;rd()};['cat','mo','st'].forEach(k=>$('#al_'+k).onchange=e=>{F[k]=e.target.value;rd()});
 const get=id=>ACC.ent.find(x=>String(x.id)===String(id));
 $$('[data-ed]').forEach(b=>b.onclick=()=>accForm(kind,get(b.dataset.ed)));$$('[data-pay]').forEach(b=>b.onclick=()=>accPayDue(get(b.dataset.pay)));$$('[data-dl]').forEach(b=>b.onclick=()=>accDel(get(b.dataset.dl)));$$('[data-ph]').forEach(b=>b.onclick=()=>accPhotoShow(b.dataset.ph));
 $('#al_x').onclick=()=>accXl(kind==='bill'?'قبوض':'هزینه‌ها',[['تاریخ','وضعیت','دسته','طرف حساب','مبلغ','حساب','توضیح']].concat(accEnt().filter(e=>e.kind===kind).sort((a,b)=>a.dkey-b.dkey).map(e=>[e.day,e.status==='due'?'در انتظار':'پرداخت‌شده',e.category||'',e.party||'',+e.amount||0,accAcName(e.account_id),e.note||''])))}
/* ================= حقوق (متصل به «حضور و حقوق») ================= */
function viewAccSal(){const g=accGate();if(g)return accW(g,'acc.sal');
 if(!S.hrLoaded){if(S.hrFailed)return accW('<div class="card"><p>'+esc(S.hrFailed)+'</p></div>','acc.sal');ensureHr();return accW('<p class="muted">در حال بارگذاری حضور و حقوق…</p>','acc.sal')}
 const t=todayJ();S.accSm=S.accSm||(t.m>1?t.y+'/'+pad(t.m-1):(t.y-1)+'/12');const mo=S.accSm;const [y,m]=mo.split('/').map(Number);
 const opts=[];for(let i=0;i<14;i++){let mm=t.m-i,yy=t.y;while(mm<1){mm+=12;yy--}opts.push(yy+'/'+pad(mm))}
 const rows=activePeople().map(p=>{let net=0;try{net=calcPay(p,y,m).net}catch(e){}
  const paid=accEnt().filter(e=>e.kind==='salary'&&String(e.person_id)===String(p.id)&&e.month===mo&&e.status==='paid').reduce((s,e)=>s+(+e.amount||0),0);
  const pend=accEnt().filter(e=>e.kind==='salary'&&String(e.person_id)===String(p.id)&&e.month===mo&&e.status==='due').reduce((s,e)=>s+(+e.amount||0),0);const rem=Math.max(0,net-paid-pend);
  return `<tr><td style="text-align:right"><b>${esc(p.name)}</b></td><td>${fa(net)}</td><td>${fa(paid)}</td><td>${pend?fa(pend):'—'}</td><td><b style="color:${rem>0?accRed:'#2b8a3e'}">${fa(rem)}</b></td><td><button class="btn sm" data-sp="${esc(p.id)}" data-rem="${rem}">ثبت پرداخت</button></td></tr>`});
 const all=accEnt().filter(e=>e.kind==='salary'&&e.month===mo);
 return accW(`<div class="card"><div class="row"><div class="fld"><label>ماه حقوق</label>${accSel('as_mo',opts,mo)}</div></div><div class="hint">مبلغ خالص از «حضور و حقوق» محاسبه می‌شود؛ پرداخت‌ها (کامل یا علی‌الحساب) اینجا ثبت می‌شوند. حقوق جزو هزینه‌ها در سود و زیان حساب می‌شود.</div>
 ${accTbl(['نفر','حقوق خالص','پرداخت‌شده','در انتظار','مانده','عملیات'],rows)}</div>
 <div class="card"><h3>پرداخت‌های ثبت‌شده این ماه</h3>${accTbl(['تاریخ','نفر','مبلغ','حساب','وضعیت','عملیات'],all.map(e=>`<tr><td>${accDay(e.day)}</td><td>${esc(e.party||'')}</td><td>${fa(e.amount)}</td><td>${esc(accAcName(e.account_id))}</td><td>${e.status==='due'?'⏳ در انتظار':'پرداخت‌شده'}</td><td>${e.status==='due'?`<button class="btn sm" data-pay="${e.id}">پرداخت</button> `:''}<button class="btn sec sm" data-ed="${e.id}">ویرایش</button> <button class="btn red sm" data-dl="${e.id}">حذف</button></td></tr>`))}</div>`,'acc.sal')}
function bindAccSal(){const r=$('#accRetry');if(r)r.onclick=()=>{ACC.failed=null;render()};const sel=$('#as_mo');if(!sel)return;sel.onchange=e=>{S.accSm=e.target.value;render()};
 const get=id=>ACC.ent.find(x=>String(x.id)===String(id));
 $$('[data-sp]').forEach(b=>b.onclick=()=>accForm('salary',null,{person_id:b.dataset.sp,month:S.accSm,amount:+b.dataset.rem||''}));
 $$('[data-ed]').forEach(b=>b.onclick=()=>accForm('salary',get(b.dataset.ed)));$$('[data-pay]').forEach(b=>b.onclick=()=>accPayDue(get(b.dataset.pay)));$$('[data-dl]').forEach(b=>b.onclick=()=>accDel(get(b.dataset.dl)))}
/* ================= حساب‌ها، انتقال، بستن صندوق ================= */
function viewAccAcct(){const g=accGate();if(g)return accW(g,'acc.acct');
 const T=accToday();
 const rows=ACC.acc.map(a=>{const b=accBal(a.id);return `<tr style="${a.active===false?'opacity:.5':''}"><td style="text-align:right"><b>${esc(a.name)}</b><div class="hint" style="margin:0">${a.kind==='cash'?'صندوق نقد':'بانک'}</div></td><td>${fa(a.opening||0)}</td><td><b style="color:${b<0?accRed:''}">${fa(b)}</b></td><td style="white-space:nowrap"><button class="btn sm" data-cl="${a.id}">✔ بستن/تطبیق</button> <button class="btn sec sm" data-ea="${a.id}">ویرایش</button></td></tr>`});
 return accW(`<div class="card"><div class="row"><button class="btn" id="aa_add">＋ حساب جدید (صندوق یا بانک)</button><button class="btn sec" id="aa_tr">⇄ انتقال بین حساب‌ها</button></div>
 <div class="hint">موجودی هر حساب = موجودی اولیه + درآمد − پرداخت‌ها ± انتقال‌ها. «بستن/تطبیق» موجودی واقعی (شمارش صندوق یا موجودی بانک) را با محاسبه مقایسه و در صورت اختلاف تعدیل ثبت می‌کند.</div>
 ${accTbl(['حساب','موجودی اولیه','موجودی فعلی','عملیات'],rows)}<div class="hint">جمع همهٔ حساب‌های فعال: <b>${fa(accTotal())}</b> ریال</div></div>`,'acc.acct')}
function accAcctForm(a){const isNew=!a;a=a||{name:'',kind:'bank',opening:0,active:true};
 const m=modal(`<h2>${isNew?'حساب جدید':'ویرایش حساب'}</h2><div class="row">${input('ax_n','نام حساب (مثلاً صندوق فروشگاه / ملت)',a.name)}${accSelFld('ax_k','نوع',[['cash','صندوق نقد'],['bank','بانک']],a.kind)}</div><div class="row">${moneyIn('ax_o','موجودی اولیه (ریال)',a.opening||0)}</div><label class="muted"><input type="checkbox" id="ax_on" ${a.active!==false?'checked':''}> فعال</label><div class="row" style="margin-top:10px"><button class="btn" id="ax_s">ذخیره</button><button class="btn sec" id="ax_c">انصراف</button></div>`);
 $('#ax_c',m).onclick=()=>m.close();$('#ax_s',m).onclick=async()=>{const n=$('#ax_n',m).value.trim();if(!n)return note('نام حساب را وارد کنید');const rec={name:n,kind:$('#ax_k',m).value,opening:toNum($('#ax_o',m).value)||0,active:$('#ax_on',m).checked};if(!isNew)rec.id=a.id;else rec.sort=ACC.acc.length;
  try{const sv=await DB.save('acc_accounts',rec);if(isNew)ACC.acc.push(sv);else Object.assign(a,sv||rec);accLog(isNew?'add':'edit',{tbl:'acc_accounts',id:sv&&sv.id||a.id},{name:n,opening:rec.opening});m.close();render()}catch(x){note('خطا: '+err(x))}}}
function accTransfer(){const ac=accAcOpts();if(ac.length<2)return note('حداقل دو حساب لازم است');
 const m=modal(`<h2>انتقال بین حساب‌ها</h2><div class="row">${accSelFld('tr_f','از حساب',ac,ac[0][0])}${accSelFld('tr_t','به حساب',ac,ac[1][0])}</div><div class="row">${moneyIn('tr_a','مبلغ (ریال)','')}${input('tr_d','تاریخ',fmtD(todayJ()),'inputmode="numeric"')}</div><div class="row">${input('tr_n','توضیح (مثلاً واریز فروش روز به بانک)','')}</div><div class="row" style="margin-top:10px"><button class="btn" id="tr_s">ثبت انتقال</button><button class="btn sec" id="tr_c">انصراف</button></div>`);
 $('#tr_c',m).onclick=()=>m.close();$('#tr_s',m).onclick=async()=>{const a=toNum($('#tr_a',m).value),p=parseDate($('#tr_d',m).value),f=$('#tr_f',m).value,t=$('#tr_t',m).value;if(!a||a<=0||!p)return note('مبلغ و تاریخ را درست وارد کنید');if(f===t)return note('حساب مبدأ و مقصد یکی است');if(accLockedKey(keyOf(p)))return note('این ماه قفل شده است');
  try{const sv=await DB.save('acc_entries',{day:fmtD(p),dkey:keyOf(p),kind:'transfer',amount:a,account_id:f,to_account_id:t,note:$('#tr_n',m).value.trim()||null,status:'paid',created_by:(me&&me.name)||null});ACC.ent.push(sv);accLog('add',{tbl:'acc_entries',id:sv&&sv.id},{kind:'transfer',amount:a});m.close();note('انتقال ثبت شد ✓');render()}catch(x){note('خطا: '+err(x))}}}
function accClose(a){const comp=accBal(a.id);const m=modal(`<h2>بستن / تطبیق «${esc(a.name)}»</h2><div class="row"><div class="fld"><label>موجودی محاسبه‌شده</label><b>${fa(comp)}</b> ریال</div></div><div class="row">${moneyIn('cl_a','موجودی واقعی (شمارش صندوق / موجودی بانک)','')}${input('cl_d','تاریخ',fmtD(todayJ()),'inputmode="numeric"')}</div><div class="hint" id="cl_h"></div><div class="row" style="margin-top:10px"><button class="btn" id="cl_s">ثبت تطبیق</button><button class="btn sec" id="cl_c">انصراف</button></div>`);
 $('#cl_a',m).oninput=()=>{const v=toNum($('#cl_a',m).value);$('#cl_h').textContent=v==null?'':(v===comp?'✓ مطابق است':'اختلاف: '+fa(v-comp)+' ریال ('+(v>comp?'اضافه':'کسری')+')')};
 $('#cl_c',m).onclick=()=>m.close();$('#cl_s',m).onclick=async()=>{const v=toNum($('#cl_a',m).value),p=parseDate($('#cl_d',m).value);if(v==null||!p)return note('موجودی و تاریخ را وارد کنید');const diff=v-comp;if(!diff){m.close();return note('مطابق است ✓')}if(accLockedKey(keyOf(p)))return note('این ماه قفل شده است');
  try{const sv=await DB.save('acc_entries',{day:fmtD(p),dkey:keyOf(p),kind:'adjust',amount:diff,account_id:a.id,note:'تطبیق موجودی (شمارش '+fa(v)+' / محاسبه '+fa(comp)+')',status:'paid',created_by:(me&&me.name)||null});ACC.ent.push(sv);accLog('close',{tbl:'acc_entries',id:sv&&sv.id},{acct:a.name,diff});m.close();note('تعدیل '+fa(diff)+' ثبت شد ✓');render()}catch(x){note('خطا: '+err(x))}}}
function bindAccAcct(){const r=$('#accRetry');if(r)r.onclick=()=>{ACC.failed=null;render()};if(!ACC.loaded)return;
 $('#aa_add').onclick=()=>accAcctForm();$('#aa_tr').onclick=accTransfer;const get=id=>ACC.acc.find(x=>x.id===id);
 $$('[data-ea]').forEach(b=>b.onclick=()=>accAcctForm(get(b.dataset.ea)));$$('[data-cl]').forEach(b=>b.onclick=()=>accClose(get(b.dataset.cl)))}
/* ================= دفتر کل ================= */
function viewAccLedger(){const g=accGate();if(g)return accW(g,'acc.ledger');
 S.accL=S.accL||{q:'',k:'',ac:'',mo:'',del:false};const F=S.accL;
 let L=ACC.ent.filter(e=>(F.del?e.del:!e.del)&&(!F.k||e.kind===F.k)&&(!F.ac||e.account_id===F.ac||e.to_account_id===F.ac)&&(!F.mo||accMonthKey(e.day)===F.mo)&&(!F.q||norm((e.party||'')+(e.category||'')+(e.note||'')).includes(norm(F.q)))).sort((a,b)=>b.dkey-a.dkey);
 const months=[...new Set(ACC.ent.map(e=>accMonthKey(e.day)))].sort().reverse();
 const sign=e=>e.kind==='transfer'?0:ACC_OUT.includes(e.kind)?-1:1;
 const inn=L.filter(e=>!e.del&&e.status==='paid'&&sign(e)>0).reduce((s,e)=>s+(+e.amount||0),0),out=L.filter(e=>!e.del&&e.status==='paid'&&sign(e)<0).reduce((s,e)=>s+(+e.amount||0),0);
 const rows=L.slice(0,500).map(e=>`<tr><td style="white-space:nowrap">${e.status==='due'?'⏳ ':''}${accDay(e.day)}</td><td>${esc(ACC_KIND[e.kind]||e.kind)}</td><td>${esc(e.category||'—')}</td><td style="text-align:right">${esc(e.party||'')}${e.note?'<div class="hint" style="margin:0">'+esc(e.note)+'</div>':''}</td><td>${e.kind==='transfer'?esc(accAcName(e.account_id))+' ← '+esc(accAcName(e.to_account_id)):esc(accAcName(e.account_id))}</td><td style="color:${sign(e)<0?accRed:sign(e)>0?'#2b8a3e':''}">${sign(e)<0?'−':sign(e)>0?'+':''}${fa(Math.abs(e.amount))}</td><td>${e.del?`<button class="btn sm" data-rs="${e.id}">بازگردانی</button>`:`<button class="btn red sm" data-dl="${e.id}">حذف</button>`}</td></tr>`);
 return accW(`<div class="card"><div class="row"><button class="btn sec sm" id="lg_x">⬇ اکسل</button><button class="btn sec sm" id="lg_inc">＋ درآمد متفرقه</button></div>
 <div class="row"><div class="fld" style="flex:2"><input id="lg_q" placeholder="جستجو…" value="${esc(F.q)}"></div>${accSel('lg_k',Object.entries(ACC_KIND),F.k,'همهٔ انواع')}${accSel('lg_ac',accAcOpts(),F.ac,'همهٔ حساب‌ها')}${accSel('lg_mo',months,F.mo,'همهٔ ماه‌ها')}</div>
 <label class="muted"><input type="checkbox" id="lg_del" ${F.del?'checked':''}> نمایش حذف‌شده‌ها</label>
 <div class="hint">ورودی: <b>${fa(inn)}</b> · خروجی: <b>${fa(out)}</b> ریال (فقط پرداخت‌شده‌ها؛ انتقال‌ها خنثی)</div>${accTbl(['تاریخ','نوع','دسته','طرف حساب / توضیح','حساب','مبلغ','عملیات'],rows)}</div>`,'acc.ledger')}
function bindAccLedger(){const r=$('#accRetry');if(r)r.onclick=()=>{ACC.failed=null;render()};if(!ACC.loaded)return;const F=S.accL;
 $('#lg_q').onchange=e=>{F.q=e.target.value;render()};['k','ac','mo'].forEach(k=>$('#lg_'+k).onchange=e=>{F[k]=e.target.value;render()});$('#lg_del').onchange=e=>{F.del=e.target.checked;render()};
 const get=id=>ACC.ent.find(x=>String(x.id)===String(id));
 $$('[data-dl]').forEach(b=>b.onclick=()=>accDel(get(b.dataset.dl)));
 $$('[data-rs]').forEach(b=>b.onclick=async()=>{const e=get(b.dataset.rs);if(accLockedKey(e.dkey))return note('این ماه قفل شده است');try{await DB.save('acc_entries',{id:e.id,del:false});e.del=false;accLog('restore',{tbl:'acc_entries',id:e.id});render()}catch(x){note('خطا: '+err(x))}});
 $('#lg_inc').onclick=()=>accForm('income');
 $('#lg_x').onclick=()=>accXl('دفتر-کل',[['تاریخ','نوع','وضعیت','دسته','طرف حساب','حساب','به حساب','مبلغ','توضیح']].concat(ACC.ent.filter(e=>!e.del).sort((a,b)=>a.dkey-b.dkey).map(e=>[e.day,ACC_KIND[e.kind]||e.kind,e.status==='due'?'در انتظار':'پرداخت‌شده',e.category||'',e.party||'',accAcName(e.account_id),e.to_account_id?accAcName(e.to_account_id):'',+e.amount||0,e.note||''])))}
/* ================= سود و زیان ماهانه ================= */
function viewAccPL(){const g=accGate();if(g)return accW(g,'acc.pl');
 const t=todayJ();S.accY=S.accY||t.y;const Y=S.accY,mk=m=>Y+'/'+pad(m);
 const M=[...Array(12)].map((_,i)=>({sale:0,buy:0,exp:0,sal:0}));
 (S.sales||[]).forEach(r=>{const p=parseDate(r.day);if(p&&p.y===Y)M[p.m-1].sale+=saleCalc(r).net});
 (S.orders||[]).forEach(o=>{if(o._dup||o.status==='کنسل شده'||o._buy==null)return;const y=Math.floor(o._buy/10000),m=Math.floor(o._buy/100)%100;if(y===Y)M[m-1].buy+=o.amount||0});
 accEnt().forEach(e=>{if(!ACC_OUT.includes(e.kind))return;const p=parseDate(e.day);if(!p||p.y!==Y)return;const v=+e.amount||0;if(e.kind==='salary'){const mo=e.month&&/^\d{4}\/\d{1,2}$/.test(e.month)?e.month.split('/').map(Number):[p.y,p.m];if(mo[0]===Y)M[mo[1]-1].sal+=v}else M[p.m-1].exp+=v});
 const MN=JC.MN||[];const rows=M.map((r,i)=>{const pr=r.sale-r.buy-r.exp-r.sal;return {i,r,pr}});
 const tot=M.reduce((a,r)=>({sale:a.sale+r.sale,buy:a.buy+r.buy,exp:a.exp+r.exp,sal:a.sal+r.sal}),{sale:0,buy:0,exp:0,sal:0});const tp=tot.sale-tot.buy-tot.exp-tot.sal;
 const html=rows.map(({i,r,pr})=>`<tr><td style="text-align:right">${esc(MN[i]||fa(i+1))}</td><td>${fa(r.sale)}</td><td>${fa(r.buy)}</td><td>${fa(r.exp)}</td><td>${fa(r.sal)}</td><td><b style="color:${pr<0?accRed:'#2b8a3e'}">${fa(pr)}</b></td></tr>`);
 html.push(`<tr style="font-weight:700"><td>جمع سال</td><td>${fa(tot.sale)}</td><td>${fa(tot.buy)}</td><td>${fa(tot.exp)}</td><td>${fa(tot.sal)}</td><td style="color:${tp<0?accRed:'#2b8a3e'}">${fa(tp)}</td></tr>`);
 return accW(`<div class="card"><div class="row"><div class="fld"><label>سال</label>${accSel('pl_y',[Y+1,Y,Y-1,Y-2].filter(y=>y<=t.y+1),Y)}</div><button class="btn sec sm" id="pl_x">⬇ اکسل</button></div>
 <div class="hint">سود تقریبی = فروش خالص − خرید (سفارش‌ها بر اساس تاریخ خرید، غیر از کنسل‌شده) − هزینه و قبض − حقوق. این عدد «سود دفتری ساده» است نه بهای تمام‌شدهٔ دقیق (موجودی انبار لحاظ نشده). چک و نقد روش پرداخت‌اند و جداگانه هزینه حساب نمی‌شوند.</div>
 ${accTbl(['ماه','فروش خالص','خرید','هزینه و قبض','حقوق','سود تقریبی'],html)}</div>`,'acc.pl')}
function bindAccPL(){const r=$('#accRetry');if(r)r.onclick=()=>{ACC.failed=null;render()};const s=$('#pl_y');if(!s)return;s.onchange=e=>{S.accY=+e.target.value;render()};
 $('#pl_x').onclick=()=>{const t=$$('table')[0];const rows=[...t.querySelectorAll('tr')].map(tr=>[...tr.children].map(c=>c.textContent.trim()));accXl('سود-و-زیان-'+S.accY,rows)}}
/* ================= سررسیدها، بدهی و مطالبات ================= */
function viewAccDue(){const g=accGate();if(g)return accW(g,'acc.due');
 const T=accToday();S.accD=S.accD||30;const hz=S.accD;const items=[];
 (S.cheques||[]).forEach(c=>{if(c._st==='pending'&&c._key!=null)items.push({k:c._key,t:'چک صادره',w:(c.payee||c.company||'')+(c.book?' · '+c.book:''),v:c.amount||0})});
 (S.orders||[]).forEach(o=>{if(o._dup||o.status==='کنسل شده')return;if(o.settle_type==='نقد'&&o._ship!=null&&o._ship>=T.k)items.push({k:o._ship,t:'سفارش نقد (روز ارسال)',w:o.company||'',v:o.amount||0});else if(o._set!=null&&o._set>=T.k)items.push({k:o._set,t:'تسویهٔ سفارش',w:o.company||'',v:o.amount||0})});
 accEnt().forEach(e=>{if(e.status==='due'&&ACC_OUT.includes(e.kind))items.push({k:e.dkey,t:ACC_KIND[e.kind],w:(e.category||'')+' '+(e.party||''),v:+e.amount||0,e})});
 const end=keyOf(accDate(T.n+hz));const over=items.filter(x=>x.k<T.k),soon=items.filter(x=>x.k>=T.k&&x.k<=end).sort((a,b)=>a.k-b.k);
 const row=x=>`<tr style="${x.k<T.k?'background:rgba(220,0,0,.08)':''}"><td>${accDay(fmtD(keyToObj(x.k)))}</td><td>${esc(x.t)}</td><td style="text-align:right">${esc(x.w)}</td><td>${fa(x.v)}</td><td>${x.e?`<button class="btn sm" data-pay="${x.e.id}">پرداخت</button>`:''}</td></tr>`;
 const undated=(S.orders||[]).filter(o=>!o._dup&&o.status!=='کنسل شده'&&SET_TYPES.includes(o.settle_type)&&o._set==null).sort((a,b)=>(b._buy||0)-(a._buy||0));
 const chqPend=(S.cheques||[]).filter(c=>c._st==='pending').reduce((s,c)=>s+(c.amount||0),0),billDue=accEnt().filter(e=>e.status==='due'&&ACC_OUT.includes(e.kind)).reduce((s,e)=>s+(+e.amount||0),0);
 const rcv=(S.chqAll||[]).filter(c=>!c._del&&c._kind==='in'&&c._st==='pending').reduce((s,c)=>s+(c.amount||0),0);
 return accW(`<div class="row">${accKpi('بدهی: چک‌های صادرهٔ در انتظار',fa(chqPend)+' ریال')}${accKpi('بدهی: قبض و هزینهٔ سررسیدنشده',fa(billDue)+' ریال')}${accKpi('بدهی: سفارش نسیه/رسید بدون تاریخ',fa(undated.reduce((s,o)=>s+(o.amount||0),0))+' ریال ('+fa(undated.length)+' مورد)',undated.length?'#d9822b':'')}${accKpi('مطالبات: چک دریافتی در انتظار',fa(rcv)+' ریال')}</div>
 ${over.length?`<div class="card" style="border-color:${accRed}"><b style="color:${accRed}">⏰ سررسید گذشته (${fa(over.length)} مورد — ${fa(over.reduce((s,x)=>s+x.v,0))} ریال)</b>${accTbl(['تاریخ','نوع','شرح','مبلغ',''],over.sort((a,b)=>a.k-b.k).map(row))}</div>`:''}
 <div class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">سررسیدهای پیش‌رو</h2><div class="chips">${[7,14,30,60].map(n=>`<button class="chip ${hz===n?'on':''}" data-dz="${n}">${fa(n)} روز</button>`).join('')}</div></div><div class="hint">جمع: <b>${fa(soon.reduce((s,x)=>s+x.v,0))}</b> ریال · شامل چک‌های صادره، سفارش نقد، تسویهٔ سفارش‌ها، قبض و اقساط</div>${accTbl(['تاریخ','نوع','شرح','مبلغ',''],soon.map(row))}</div>
 <details class="card" ${undated.length?'open':''}><summary><b>🕳 سفارش‌های نسیه/رسید بدون تاریخ تسویه (${fa(undated.length)})</b></summary><div class="hint">این سفارش‌ها در پیش‌بینی نقدینگی دیده نمی‌شوند؛ تاریخ تسویه را در ویرایش سفارش وارد کنید.</div>${accTbl(['تاریخ خرید','شرکت','مبلغ','نوع',''],undated.slice(0,150).map(o=>`<tr><td>${esc(faTxt(o.buy_date||''))}</td><td style="text-align:right">${esc(o.company||'')}</td><td>${fa(o.amount)}</td><td>${esc(o.settle_type||'')}</td><td><button class="btn sec sm" data-oo="${o.id}">ویرایش</button></td></tr>`))}</details>`,'acc.due')}
function bindAccDue(){const r=$('#accRetry');if(r)r.onclick=()=>{ACC.failed=null;render()};if(!ACC.loaded)return;
 $$('[data-dz]').forEach(b=>b.onclick=()=>{S.accD=+b.dataset.dz;render()});
 $$('[data-pay]').forEach(b=>b.onclick=()=>accPayDue(ACC.ent.find(x=>String(x.id)===b.dataset.pay)));
 $$('[data-oo]').forEach(b=>b.onclick=()=>openOrder(S.orders.find(x=>String(x.id)===b.dataset.oo)))}
/* ================= تنظیمات حسابداری ================= */
function viewAccSet(){const g=accGate();if(g)return accW(g,'acc.set');
 const C=accCfg(),mos=[];const t=todayJ();for(let i=0;i<18;i++){let m=t.m-i,y=t.y;while(m<1){m+=12;y--}mos.push(y+'/'+pad(m))}
 const rec=ACC.rec.map(r=>`<tr><td style="text-align:right">${esc(r.title||'')}${r.active===false?' (غیرفعال)':''}</td><td>${esc(r.category||'')}</td><td>${fa(r.amount)}</td><td>${r.every==='week'?'هفتگی':'ماهانه — روز '+fa(r.dom||1)}</td><td><button class="btn sec sm" data-re="${r.id}">ویرایش</button></td></tr>`);
 return accW(`<div class="card"><h2>دسته‌های هزینه و بودجه ماهانه</h2><div class="hint">هر دسته در یک خط؛ برای بودجه بنویسید: <code>نام دسته = مبلغ ریال</code></div><div class="fld" style="flex-basis:100%"><textarea id="st_cats" rows="8">${esc(C.cats.map(c=>C.budgets&&C.budgets[c]?c+' = '+C.budgets[c]:c).join('\n'))}</textarea></div><button class="btn" id="st_sv">ذخیره</button></div>
 <div class="card"><h2>هزینه‌های تکرارشونده (اجاره، اقساط…)</h2><div class="hint">سررسیدهای ۳۵ روز آینده خودکار به‌صورت «در انتظار پرداخت» ساخته می‌شوند و در پیش‌بینی نقدینگی دیده می‌شوند.</div><button class="btn sm" id="st_re">＋ مورد تکرارشونده</button>${accTbl(['عنوان','دسته','مبلغ','تکرار',''],rec)}</div>
 <div class="card"><h2>قفل ماه</h2><div class="hint">ثبت، ویرایش و حذف در ماه‌های قفل‌شده (و قبل‌تر) ممکن نیست.</div><div class="row"><div class="fld">${accSel('st_lk',mos,C.lock,'بدون قفل')}</div><button class="btn sec" id="st_lks">اعمال</button></div></div>
 <details class="card"><summary><b>🕘 تاریخچهٔ تغییرات (۱۵۰ مورد آخر)</b></summary>${accTbl(['زمان','کاربر','عملیات','جدول','جزئیات'],ACC.log.map(l=>`<tr><td style="white-space:nowrap">${esc(new Date(l.at).toLocaleString('fa-IR'))}</td><td>${esc(l.who||'')}</td><td>${esc(l.action||'')}</td><td>${esc(l.tbl||'')}</td><td style="text-align:right;direction:ltr">${esc(l.detail?JSON.stringify(l.detail):'')}</td></tr>`))}</details>`,'acc.set')}
function accRecForm(r){const isNew=!r;r=r||{title:'',category:'',amount:'',every:'month',dom:1,start:fmtD(todayJ()),active:true,account_id:'',kind:'expense'};
 const m=modal(`<h2>${isNew?'مورد تکرارشونده':'ویرایش'}</h2><div class="row">${input('rc_t','عنوان',r.title)}${accSelFld('rc_c','دسته',accCfg().cats,r.category,'—')}</div><div class="row">${moneyIn('rc_a','مبلغ (ریال)',r.amount)}${accSelFld('rc_k','نوع',[['expense','هزینه'],['bill','قبض']],r.kind||'expense')}</div><div class="row">${accSelFld('rc_e','تکرار',[['month','ماهانه'],['week','هفتگی']],r.every)}${input('rc_d','روز ماه (برای ماهانه)',r.dom||1,'inputmode="numeric" data-nodate="1"')}${input('rc_s','تاریخ شروع',r.start||'','inputmode="numeric"')}</div><div class="row">${accSelFld('rc_ac','حساب پیش‌فرض',accAcOpts(),r.account_id,'—')}</div><label class="muted"><input type="checkbox" id="rc_on" ${r.active!==false?'checked':''}> فعال</label><div class="row" style="margin-top:10px"><button class="btn" id="rc_s2">ذخیره</button>${isNew?'':'<button class="btn red" id="rc_d2">حذف</button>'}<button class="btn sec" id="rc_c2">انصراف</button></div>`);
 $('#rc_c2',m).onclick=()=>m.close();if(!isNew)$('#rc_d2',m).onclick=async()=>{if(!confirm('حذف شود؟'))return;try{await DB.del('acc_recurring',r.id);ACC.rec=ACC.rec.filter(x=>x.id!==r.id);accLog('del',{tbl:'acc_recurring',id:r.id});m.close();render()}catch(x){note('خطا: '+err(x))}};
 $('#rc_s2',m).onclick=async()=>{const a=toNum($('#rc_a',m).value);if(!$('#rc_t',m).value.trim()||!a)return note('عنوان و مبلغ را وارد کنید');const rec={title:$('#rc_t',m).value.trim(),category:$('#rc_c',m).value||null,amount:a,kind:$('#rc_k',m).value,every:$('#rc_e',m).value,dom:Math.max(1,Math.min(31,toNum($('#rc_d',m).value)||1)),start:$('#rc_s',m).value,account_id:$('#rc_ac',m).value||null,active:$('#rc_on',m).checked};if(!isNew)rec.id=r.id;
  try{const sv=await DB.save('acc_recurring',rec);if(isNew)ACC.rec.push(sv);else Object.assign(r,sv||rec);accLog(isNew?'add':'edit',{tbl:'acc_recurring',id:sv&&sv.id||r.id},{title:rec.title,amount:a});await accGen();m.close();render()}catch(x){note('خطا: '+err(x))}}}
function bindAccSet(){const r=$('#accRetry');if(r)r.onclick=()=>{ACC.failed=null;render()};if(!ACC.loaded)return;
 $('#st_sv').onclick=async()=>{const cats=[],bud={};$('#st_cats').value.split('\n').forEach(l=>{l=l.trim();if(!l)return;const p=l.split('=');const n=p[0].trim();if(!n)return;cats.push(n);if(p[1]){const v=toNum(p[1]);if(v)bud[n]=v}});
  try{ACC.cfg=Object.assign({},ACC.cfg||{},{cats,budgets:bud});await accMetaSave();accLog('cfg',{tbl:'ord_meta'},{cats:cats.length});note('ذخیره شد ✓');render()}catch(e){note('خطا: '+err(e))}};
 $('#st_re').onclick=()=>accRecForm();$$('[data-re]').forEach(b=>b.onclick=()=>accRecForm(ACC.rec.find(x=>String(x.id)===b.dataset.re)));
 $('#st_lks').onclick=async()=>{try{ACC.cfg=Object.assign({},ACC.cfg||{},{lock:$('#st_lk').value});await accMetaSave();accLog('lock',{tbl:'ord_meta'},{lock:$('#st_lk').value});note('اعمال شد ✓');render()}catch(e){note('خطا: '+err(e))}}}
const ACC_V={'acc.liq':viewAccLiq,'acc.exp':()=>accList('expense'),'acc.bill':()=>accList('bill'),'acc.sal':viewAccSal,'acc.acct':viewAccAcct,'acc.ledger':viewAccLedger,'acc.pl':viewAccPL,'acc.due':viewAccDue,'acc.set':viewAccSet};
const ACC_B={'acc.liq':bindAccLiq,'acc.exp':()=>bindAccList('expense'),'acc.bill':()=>bindAccList('bill'),'acc.sal':bindAccSal,'acc.acct':bindAccAcct,'acc.ledger':bindAccLedger,'acc.pl':bindAccPL,'acc.due':bindAccDue,'acc.set':bindAccSet};
/* هشدار روزانهٔ کمبود نقدینگی (اعلان مرورگر) */
async function accDaily(){try{if(!isMgr()||!S.loaded||localStorage.getItem('ord_notify')!=='1'||!('Notification' in window)||Notification.permission!=='granted')return;
 const k='acc_alert_'+fmtD(todayJ());if(localStorage.getItem(k))return;const h=new Date().getHours();if(h<7)return;
 if(!S.salesLoaded){ensureSales();return}await accBoot();if(!ACC.loaded)return;localStorage.setItem(k,'1');
 const f=accFc();if(f.first)showNote('🔴 هشدار نقدینگی','کمبود پیش‌بینی‌شده در '+accDay(fmtD(f.first.d))+' به مبلغ '+fa(-f.first.bal)+' ریال. سقف خرید امروز: '+fa(f.ceiling)+' ریال',k)}catch(e){}}

/* ================= کالا برگ: ثبت و چاپ فیش (حرارتی ۸ سانتی) ================= */
/* ================= مشتریان (مرجع: شمارهٔ موبایل) — مشترک بین کالا برگ و قرعه‌کشی ================= */
const KB_LOGO='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAWgAAAFoBAMAAACIy3zmAAAAMFBMVEVMaXEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACbsZG/AAAAD3RSTlMAAgsFBggSHW5SwIc/LKN9xMhcAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAgAElEQVR4nM19fZhjV3nfPfpw2rQ0OvderUsbyuroXjk0GI+upE3TAh5dSUuaL+9cSeOmKQ9e7cwQN1Bg1jZpypPgxTikhtTeGKcOIeBNug8fblMvxoFACF4bx02fJtmNTSFpG2xsXD5S2NndGY000u0jaWZ0z3vecz8kzez+/pvRvVc/nfue97zn/TqKMhtUHYOZFmNvffoLv+dy6Hz7/V92FmyT5SqFeeVqAm1WU/rNT3/LleCTHzhaz+VYRrl6oBVTzP4KGGGI/ocNRgtUuQpAKG1UUvSN/94NgY89o9BChVKaurKkVaPpZG/9IzckumcNxzHMK0uaLDaNV4emPED3bIOxuSvIOEXzudf9Bzci2qst7UqJNslTO1/+U3cCfCdfbhbyV4I4YWzlVd+dhLPrdp60ci3jCnBWF8w/mYzyAN9Ztsz956wfeMuEwzxC/8uZ8n4qEUJpvr7wQ+6UuLts032Ua6I32BSisYOH6yy7f5zTxVxkRYeh3TD2TULihe+bSpzH6N+m7QtrmrUrr3Vnhi9bZnnPOZOsmvuZ2XF23bPWsb0nbS//81lydt2TA3N1T4UkpTn/YracXfdebW4vSVOaZq+aNWfXPdloHdlD0sXMHnB23SfUvSS9cP1ecHbdZ7N7JR+UVq4N2AdOis4t2h7twaqtUqQ9ShR0l1llT0TEzsxk7caxaeYO7gHnuPXX7h6iN3sNQqiWf00ECv/l25/73Oc+94VvRZgDj8apQmYq13qlFlLZ9T/7xwcHVvKOd0N9138MaV092cynZ0vacsIM2v99KqM2KpQWitVqpVitVgvULKdU8y2/FuLmTmZhpnuCVPpw8CTs/kY6a1YZM/Le8arqLWakM/TfBmuerWR+hus5rbC3BX3jN4+WDMs0tGo579W4pE4bZj1tVHR27W8GPeOUXeF+8FRQAy2Ob94yTwp5v2dohRS57rcDHvMlNis7lSjpVX+Bbh9fUKuBQ0QsM3Ozv5T1G7fPaqRp+c/8vqnzQIvZYeZQorrC2K2+v39LnQlpQtXsz/t9z8PZvLmghnEGkGqxalYs33383bXKbEjn/Ib5ZEqPpKhonvhNkA5jsyCtNnyEo31LNRPxhdKS6ueA6NkzEBBS+Pvyb3ipZtpR7RyqMVbxEZG7pt6dk4Jalc+cEwv2QmTHBaVatqL+nPShnaYzJelkNfPL0sefrSxM+lxdlQv2em5K0vFDr5aOyDnVnDwuyMyfkr7Bx6cUkLgpmzP948tm8IIiRenNuetk1t9maRrDKWawn5Y8uLtUy9MpHMxUy1ZyMtYvOvbkg504bEreYb+lT62Z4oZsrDuNhcljG4n6DZKntmagTZNL1VdIxmStVZjwoYQm3ih5f8+y2tScFVI1nbdKvmDVmHDnRZysZCv7hDkLs5dQquVfjn9Db1nLT/ZQ9nfxJ54wZ7YtIuyH8e943JiQdOsj6PNOl8xp16xdxMzD/xr9kq3WJPqDUMlS22NNZ7JRQEB0leH22MnsBH4yUnTQdaVr5SklyqxAqaaiW95NZk0Q9rfwQOFts7B3PSCKhbti71uI/j6Jgw7AXYdnTFpRYsf+IfZN7VZk0tRCJbpnWjMPsiZzDirWd2Wimr3OCibRXZpP7YEbWbWw9XyzFVGqKe7pODuxAe0LbRE1gO/PRHSkHsR09Gm2N1EGNW1jW43NVqSvq7MfRB7STjf3hjQp1Axs2j9ej2JLagyzOp6Y2ZoiQsNGqWc1I+yNrB9BHrF24OAexiibmIuzFYU05iTtm2wPo32K1UA0yFp4qU7nGfKrTxilvUynKzQx/4oa2qtStP6xePvWHmmOMWxEYb0QnnQLeVOrUd1fkWEj25juUti7VcRU2rCm38kGgGEz6d5wIlmjBmIKsPqep+KmK4h7tqeHYq1pyL3Pr+5Hkrn9i4hYhiJN9VeKosWM/UjENZg4mdZCTcX0guiMOLNU2Y+sLtURLeu+HsaubInTsJ3kwmx7Bk3LiCbIe8Lk7tniNLwzc4uyP2BihlTPDl6IyQFxoM29TNfxgjBkqJeDdYAuuu9OHDu2X9mVjP0z4etPZ4JkUzeEbVY7vX/Jt5QeE4Z6czmo8AFZSx/JHt0vzopCWmLQ8lyQ8z4tKOl+U91D4x+CHBZd7etLvqQpFW95/pj/PTOGyQQTs+svHrQkbotZeXZOsBCgpChQOOurvDRLMLTWJnJfTgEi7swv+ydlvFlYwlcndBRPDMIWhWml+d2gCy6ajVplv4toFuuCK+Bxvx1I+k3w8pN1Zd+REIbucsOHtA2lo8uuQLFSgsEFpu+zKydCkOVU5gqQjjv/FPJ4Vko6LoYNGb6CE6r5p1lNBaI3II91U1YRowuvZV1SX0X2uHqTwqnYZTKpPnCzMA2RHTzVCtVqpVAoVgt7VjGbEKbiimyQVGh3dHMw9YJohcHNlOrF4VMKs0v+8yIubBZP4bnsSSq4eC4UvUNJq+XDrDx/89N/sP3xJ3/1fLxuMtXH3qUtxsFCrkwyi7+IZbPC+EkcXHFqw3dylLvQbK5kW0+DSz5/VFv0ifgVbLPpgZ1BNvUxjXmvaTbtozb5PsgFT9gj+t+Bv67JXVCza3+FlUOWtHpKEn4npa8+yOPt4jUquOTBBx88T0vwrd+F+jDiC1DhveiJvqWIpr0WT8/oPJ4vEwVXjVl48dvhryPa94uPPJeKQQN1Df0C1YScPDXHtO6k5HmQL7FcBs8qCSYdQ8JobVOJQ1ntM0z9Jl8BLut57OhDtcpfSjm77lZuCZtiipIJJJ28TnzcaUNJHoaejNux5UWFxtKnPVKkMz/Orrt5yJyQdAxxlToZhQjZUw8hpGkBrkL27mdEy+MJDmP0VLQOPJA0LYsTpVfKKvFsTfgG4ekkA0MWvcO7z9ezwaVxL6H1skGk482X48V+hKahfIhB+WQN7g6fHwu+GqZk66QzAWliCha82x+xi/0b8P9zggDGzBvBNeNidJIOU0rUWZ6LTjqB+MIvjhRREuqPC8LzEwxo863S8ogxoUVJohtAL61FJE00LFKyMiKtHoOMBPssboJbT23/LkLU14Xi7LoPmFFJN5HI8NbO6hr/AfCJA2dNAor0Hdu3kjQWKkPRFTdF/qSTVeFz1z2z4yQV7I8n4ayJARHolnZu1X2SvgFO5aORjttwsrmuu2sNk5uBNrzA20IKUcF7urzjf48fjFDQlyhHEw9TfImXx5oN2qc93lQgWhHswx/Y2d7EojRqWDOijTQTH/HHY8FNgHfc4TU1oS8D99rO8OmElKNUTnZakUjHRLXUXhwLLl30te9J+u/xH2/pxe1fK0kGleC5+Sik58QBOWVWdz/WcmBRfI7T1KQBfvPl8qg5VSwTrdyzbZVDkyb2y7DI8LgrluZAVmnvTCcN4Dw4v/3spOAMDMATC6FJx5FYOF/lQkC6TZvr8xV3+E87O9vIZGBJn7+nxJd0Toyy3s/vX5vgY+YdkhiQ3I3a9r2HIhdd10OTjolZdP0WX9pXBML5hNcPkwTCc2qkXEjzJ6Nydh8xM+FIq3nxLa6BjT3cmHAbAQqc728fmSZxW2IqffZ//O//9SH8o61r58ORtsrizceA8kkCm3jdOxHz/ILZ2XbSxDLo/vsPabFZYiyDORRcl+VDkY7bPx+cPZg4yl/Q9awDROU/623XQsfQQoYnMzWHsSarMjTZ8lMLoUgTpODgOUg6DTPCx9OctMCUWD84Eq2kuK1w3fsbtTKhhKZoI4WxXjfCka6Ltxqw2ofoYGty3+4FxAFT4qntjyhilG54/FOajRQcdSqhSCfFrTInsdvUgFr7T7trIimAebjtwyC6SKnPcp7RsOB+Z4A/T4UhPSfe+SUkXAg09dquL4aA7NTN7cHELOlPGV5NmmZIWtpD8yFIUyRDw0JyJGzePGnv7ugSwEJcG9nShIki3eUrgEleDJ+5PU+1mIw0ccREqYfqiL9HBZLb2pnmceAQO2MMfzJhohH2NegmVsUGRx0WTFpBklGKCxjp1/MXHd9ZumI/wX+wOsrFTyImurmzvu/gQEv8ZbfPB4/0vxLu6nEe/F3SP8Vf9eiCxBZXR6GCpJjSvJaFbp50S8xLffRoEGlKkfwdNKBgGfxVF3dGOsXL5db2L078uPDgs/NwNAgFBqL3wVLSdkYw8DoMTVUiQMts7FgfNV6+Lm2rS2Q0bMSJJBaBb2pBpB1RL60dw9MVKT9j243t/+f5289sq8u8wGYDC+YJMR23oweRLos65x0VnHT8H/HXjQaE6Nfy/95OK9WgBe66z2MhaktsRDdOw0dJawUhQOBuGpJKHAJm4vHRfMv9LP/vkVYjTHTR34I9l1aE6+71J61a4ur/aWlKKdBh7x6+EGLxstvebkrLbvW1KsakF4QF+aPzvqQLSNmTPF0R1JBdGpEGdQ/r2yNtCRZND00MSmnChL1AfEmXWgLnNSZNDC3zhtGlof4iGX6kLo6iJyQn7IbW0dGg+s+K60TKj3RNNA+ewBXecKT5MdlqDIaOgFDcSGgUInphT+CvkLwBXti1fUk7glrq+iQppfkq3H5rsArEV9DZRhaFRx+XjIa43Ot+pAmM/bnuKZ8cNh0ohGsGy0sCbB63ZxuBXvYdtYKQFn7eobwf6RvFJ/uQho1cbh9YH0neLdre/j4izJZuLBVqqgw88kfkpNWssFvu+dXQwNSZ+wbikeAtno1t6yIuqOmerCpfvQleeue8nLQl+mje7ZshneLH5OsD8dDehBYOJH4UPvpyVVLMoAsh+ecPyknbglbq+BfPA5V6wRDzhc5sf19SqCm41JKsWpZg/qxn5KQX/azCENbHRlW0i3aSURPC2vKILA2xIaiDS2UZ6dtNMfh73r8IFvhONwcjPcebtqbUX/pF2WzJL7iy5AyB9PHjgvrfxKKmitSV1B/IdIp/xI4hR24KTCDYARW0Y09K+jZRqb+QDThdAui8hqKQa7j/dGvbgpsSLApps5diGe5DNqV6+jZxO7QksaR3YfM672BKcXjXVm+n44+Qz+dKu3LTebi17hZlpM8LJuF6Oaj/CHDofTGlWPxW/EJpe6SpYD6OIzgQQsCnr8tIr8J/uE8G1qKn+Zf+7jnF5iPQl+vbI536SPjM6xT8gR1NRvoG+I+uHXheisrf9NF5xeAn3COj+KGizAmv3Ie0IEoFGenvwn9c9Lh2JGjyBTuXFhTGL5Jf3Jn38/DxbRp2oR2Q3nEkuUHIBGfaOvzCv1ZRQIDxyM4j5qFG2HGHIKCC3UbDku6FaPpY5RN3e3UF9OHalQGB9I4lhYC8SaYeA0m/JwTpEp9O3V5Wshy5zm5Ebd6NQPqGiUmfPR5MWj/I3dJnCu8ra1cmIR1/5cTisRbmrCWgFHKA9FhwpyM9F5Z0Z8fN5QegUlXlzfwPnxHpVGjtcV+IrPEUb7wtK/wqvnZkv0lvhGiCA4y388qPSXLf9ou0K9tayJ9/v8JvC17Y95F27w6eigk+heYRhVexJw7us/Zw3Y3gfn5xfuv3ECB9fjLSN06sp13XXVaDpBpEaC4pvIyP4lqRV8SbpiH9SODZYYRfxy8qvDYZe7YF0rtbKOSh04iHu7UUSJpyN6wpvFU5vl+w8jblVavi1iwfgbTLJVugpHnjY0PhF5vGrkwL9nQ001SJQPpUoP7gwx09hdug9GO7pCPtXP469M4Fw1Zgy+mDnKxuKZxl2o3t6mlhj9hJyEn/Weg9IorAdjhZ7rVvKpzobo47PGjCFioRfmPbjUb6owFCTXijv6vwAz+OIgAjZaARZM8UKyg2I8m0uxnUlsrihVjh7u6Zc/LdiLSjCc2H9zC5bhvJazka0A2jxMlfhye9NvabJG4I7xabg5eu+5C+hJTMrAcYTXlePQHSY9eX6IC8V1YwmbbgpRelbjHXXUUyMtpL/is5yDvkSV/wZIIKrV1fNCXjYb82vH/a3dSQ7CV31b8JGKhnl5MWogxrWLrOAEIho3tKGglwv3EQSclwL/g3lkjf6EP6e57sZiHmsi7rS5iOEHNxnXmYujhA95CvVIMQi5z0HfDBmzWJYVMUxP+8NLrVWzmiYHlxz/gaTdpNfqTHtxLh+zoyE9IQSByWTsT/OpdSsM52480pBvbKkKTFjjeyjipi8vZuTkHYgL7b93UlOH6kP+odaWEd/3VJGomQxdT3j42nq4h8PD43C9ItQVJPo69QqwoRuXGRN0raTv9LkfSl3cyFyKTHyylp3SBd5zikxSK6i/75HgpB1peO4zPUzj/wIf01D2lbKCXajaRwMJpCoON7/pk1CoyiDPFBn6lohyStaIeE56L+b1NMV9hOGZGTzvEkZInIY9LfH5J0WlwYHsXyX6xX+yRoyfLyqiJptynv8eJL2iPTWJHS2iIid5aY3FMMzDVNIfLxbjYhaS8pKqiPPvZYcX1rF4JIpxKIfGwYMyANEkEkraeI0KvCvRyYa6ogeTuu60P6B0KTFoV1nTkhsnq/HpjVq5AsIh9nylgGNVKkI13GsYQgt7NdaTzGAeSkx79YCCbNkP1LLys7tQ/kO/qQTiD53Ge8ZQzDMUCqRsxg0kp6SbzPdZz5CUaaqyePMzEXeVNN8d6xhthXfMsKlmnlUB6Rj+dlh6xaIe3pgfj/E/G5J7lGHnoNqb646JFMKem8+kvinVuyxlYgpO9HWtHE53bT3gT79FHEXvNm4PhUFOXEOz2eZh76TeH2iLKKotM7LnCiKNT54YCKRB/SBiIfu3tLgLwfadAYJoHVbt2nLQxqXejgCBmsIK3nNef9Rvr14r3tBu5KWPBzIazzSf94ldzZjFFrVguHciZIIh/h+ZBFlJT3lI+wgu/Ka/yGhPflgdPnxMZTQ/zhXKPYsDNF/LwXruGrX7kqReRjDbc/+AMaO8Brylvi8Rxe+dl5/x0r7/wK3uBoM2zlp5JEGiG0d3JkeFSAA5LbvrZ52zMuO6XIB7/LlUn7FgZnkdvPo0daQlcv/yfwEhBQxxoCfNNn32J3hslHFktK4xN7N0H4Ar4dWOYciB7/nb6kHUQ+ug6WlMYnpWyB6BacB3G/ozMx3LUUvhcCw+Tjf2IZb7z521N42wHaQ/GFaL0Q+lwNfZB4FFD9gZDmt6vrIPh5CK6j8b8ViTTs4BPQ/uU12M9WgjYaawrvBlkVNI4VqbEA7DAWvSmJe7+o9Ajf6uciCOh/Sdi5xoQqligZSQHtXxgmH2JkOP4z/BXKj+OO5TFppLBUChaV9OvFZ3RsQekl+HzYFxQ+JfLrws6ViMnzUoiN+II6Xmmh2jmBvfudCj/yl0TStBa2D1NHtHaCSOuIfGzAxjewjdSXlOsDDm1IUidMO7QBHhNzZIJIX4O1OxT0B+FJnwe567thqfGvTKnBJ6QPsakWIpOOiRW6rvueYt03y6Gl8HdtYXnBBD9XD+IdE3RxIw6yePUaYOhARgRTTEnZvufBRBUrUkU8liPRSSdN7PC7HPApg9wTVeHt/A56qqmalRxy6cFGi03SmZCJlbyu+w0QgOHD2F0LdkhA80WIZgWZIJtqHUtiCRQPCpuaDbDF//4qn7m2mQABfrz2V1HUlu+J9G77ZjZpt81/hzyOjw1X+SrNDaKU3yYpROZJ16t+rNsLzUMTko5j9sfvcAuzzjuNLlAF+L4GwUkE6ZpZ+T9Szg8vOwbeMD7ESLcQ+djktj8qX7H9vXnF4V21F3AnTzxFNbEf/zbublQ1yUEkwaSJJqQDDFSxI693fG5OqfwQ1pAEg2Vnfxt5/seW4/IDjPSn38fhM0iltXrP+wSc89ofGi/B756Dvtot+UnRRYcdvQ7S/tgz+VpFXvVRXaQ85sVrYnYGXEQptwEC1fTnUgo4tGFcPS1AyxqOwYx33bOzy+x8+8MZPWOaPk3hq6xR9cDBzhuKMaMKUfGuiaAod+APBt2y4C7Rg8EQaHmSomQgwEQhSipep/7H6oQ4oYQoQQVnPMPBcjnH/w6sgTj3FbRYGfKkVK+iTYVnDcJva/uGaI2c3KeDn8KD/JhY6wg6uO0WIl81iPNBxPVhsTsowb7qRpryWVcXhsXur5E2Jb86kOINiDMD0km++Ug3rlxlKPOa4uyw6wTIZdNl6XdXCGlgCrBBPJiA9kzv8MvLuQI4APbVwxO9SY7fzHxalp15hXCA98x0V44gvqnL5tWlP9K8t3Fr6MUiwKLuyQLUVwgl3t6+WB+KR5W3qLuLV5dMM156Hxq1NGKgzyIeYNo7EP9PQU/HXx+RPgw6bpzzl+moB9sHIB5UxAA66213TdRBpws/68OpGdWhzpkV5cyilvM7MkgHeYQdB08LW/Mpma9WDvzS8zs94mcA4vzyiZzjU1Gk6bxptKni1SE+9U4ai33E7dkzJG3/kfufc0X5u7NBv6T1HW9SHAQL8ZOpUpTq9PrvDk5LnyHpI4NROkrLCsH3bDrYtgxtvAFiIDJ/PofsXrR83SmPdu4zPHk8NnRtds5qdQM3eTTg+7zzuCTC+Q3MjUBL7OC2u+aDsyOd3H7JjxkGfsZuGlQ9HDsqyQdcx0jr5d0+ZuJxHxMjtTOdtkyGKi2L31d1druBwOZzXXjGFUlpxfT1u/HpjfiM9rPE0zimu1quULERDFgPN2O7pBsgPgFbW+mmueCR+/7QpJ0F6Yr3HZ+smMJiDMtLxvEzAsshTgLSqmH+iW+4cEIk+eN6XmoJ2epxfifufm1cEOeApfIiuDf2TtBIbWFGpEt8ccCmMJlgRfr4yB+yCNTHlsadfJCG7tLLwfXpoUBgt+7+OV5bUzDbXO8X50H4yvbmTyaEo8+GPclmQboKw2Y9vidfGuTotr1xDVjm+ZQ3PJ0QeoDunlAzJeJCCsw6n8aggne8VvXJ7+YyzcTg52aYTiIhEBPe4Tf4FFnYPvBF7xfHwI53y+s7TTLQLvfh5RmdfByvtsBL/HO+Eo+vrXXdc96IYRyGGTiFCdtjnjEDC73DIn0AtDXgPz4MaOneVS0OW42e5H8w/2HX8j0rOTyIkjT5vEDevRUHG8HNkpd0zLlRUiQ7hAbe0okZLS4KPAEJJIxoQEtfynv3k/E0CFG3i15LEbaQ37Q95z1OgbgFOm7zTVl12DD1zjL3tSTGf+yqnP4AM9F9MjOTNTHu8Cky7lluKVaBw24YbfGiAJTPp7xq3IIHs23N5pzpJCzs4Q0mFaQRdOGWCZ7osu5dXnQhhnn/TKQ6CdaONm8Tq5CTcCwbWF464yMdFWV4+NbvewV7kxlT62pi5bwD3Xfdjes84hGvwqzO52ByUwJKwOPeH01v6Jxc4o7+ubM1tdEUZ5zqePbn3FMr3jVNhUd+3QY37TFY3TtqA74zKG9cZYw7u7Wdnn6ks14dvckab1z1roeJQ0DhdaowaSC5DJIB2nGvTnRaK8YBLjjz9UxQk8wAUI3TSZ9eWXWy3i6kiUVgAm440OFCSrBL8JJXgmieUo2P7bLcVM53YnPb6U66QHUu+Cu0ZT4tJrELRyiu8T0DU/CIho2VqTQIMblXeyEf0GNzfOqa9yEWEOr2YeES3n55airSOn+miuhAKAId3hfPsRU1tWsKofpl7pJuZeIT0inV+c3SOmxZQDR4tM46tvMQKsBO1eFarfF6cc2v1NsXqg42Fm+HnrzYIqxmehTb48Xg3qedHh+8MUI2w8eUHpe27w1AAbQqBeUPAzZVWAyZg2wGSPLNjgbt3KEqztp8Gk4/P6GyVlu8qfOs4MeL8T3QBks8JtNEqKW+CE4zVUiWW3hdt2fltegiolVN/o1twZZGhB6A3ezWc2iLKQ0um+3d01l3Yb2Fv+QxsxCddC4LThn5InwGKYCILNxLjSGUzT8uaHMLZkI+YR8JyuYBSBHz5UGtb+M6MLTdjixNSejMdVEgnRVOB7sjavyf5MGhN552iLvXvOFtPqfB+Z5x5XaERofprA3UefcWayFClE7TDRXsN9bFYwLiDaF9oaynry6kjZ8Q7E+iwd4+3WUnQjyjxISTMpAJlvyJUA0vhqMgtDXYEo1mLQN7J262wsd4CWtCzqcQZQ9SjQcuUdkT46AJj3BG7/BrtbrQTrsSVj5IWRW61CGGObk2/NkpZEG4+JJQqUs1pMVKxjYyBE1y9zy9mreyYlHVvU2BNBEHr+WjWEHauut2LDHFmMwLqdT91aVcUGJhPM+ctwo1mVu759V4vkDokdT2mzXWjSFqV4hgpQx0f8En7DqEaswjuczYVjMmFM9tH/aEIy00FBsejwEQb0Hnjeu635lLS49sUAZpA7TGxW1GOLOITEPx4O3jflOditVlz+REmVPzSGVU/1ndymoVcUuk0XLaMTKvQMp1t5o1gTQ5IDSyaBf8xkPRhSmwgeUIwJPcRvg4o7Wm4C8jVDVzNfab2B2YcBBDyLdf809Q0kQ2uwdWep4bM/HSuc9bWqNYpqmxOUJpsaJnYv8dvfwu0xTzapDODqvz/ipV0B/upbzYsTLBkL4eQ3zz9tTgcPtKIU8pLVYLVCHkFVhW/uAlMi63e4QUFbrvgWp2ESpfkDZAQwzQEpoGR7yN0fnV85lSlqZStUo5ZZau/5B4QPcI7XhBTBgnVbEE7aGgFTctlp08hDUAJjmkHckuOt9+34MPPvjgPV/4PZ9rjmI6kojnLrlq0IKbbggrRweUVQ+RtIy/7U6FB8QtxjC5QPidPZ+ag52RFgws97msaOcTZjlRSoYF4NEmKh6H5T5qBJEmKVGm+paYyUko1VK/6E6M0yq6gNb4/sdDYAcJQyBCdWoJddvpYvPCsOjlzDA95gZYkzWy8eKQ2Fmps30MKEDMwOq+w2BLF227AciiONB/UQ1h9xYWxJ5Rp9CjYkjVQg7CDIEea1axrSV2Jm9bDZPPnYojHdYM1MyiRMNqIIOwpUliYxbS2vfFcInRSE8x96KNO6OJlf3LqJxfKsum1hJSNr0YMpsbbrgHOC7xoJhRzOEAAAXlSURBVKutElb67YPHls0S+sJT8HjJAdYWQ7ru9ZeJN/cM3K+rl2ulMLXOO+g8aZsFvMMcBe7NIc7lwqagz4tT0b1Pem6CVnlD6B4P7aNEusFhyMbGc8xzEBJIxXVXXipQWJz7q3Ccf5/J9RcsqBjivRHiOljTqIekG9dyw8lcG2Kwu8eLPkZmHlFafTtCfQITD0B13WVDIiDULNgNequPRTdA54FSvC7boNJyCTqkB/jdTBTSWF/JrQM+2ocUtMQv+NDu/0qG4inOQ2hF0boMc+qBF0YJ67/0mG8WkFZP2W/5A5zyJ59ijuHnF9EW+RKcES5EStBQNaz/Use3KpTqRjOj2l8ReH/yA0dq1PE/SiQNs5WGaEUqE9JpFluee3ZFHmShNE+bVUoVeuCr93zhE4PrP/H/PvPh4zRFtFomnfchrbIVrFvLetRCDxvdTX3KCvLqElrIpxSiNgqFgp0fHN6nDf7hj3QVEw5PYmk4kGYDtYRW+S5cOKhWcAyn6TSrzQrfH02Cw8I52sP3Gjng17RBSGiEthkuSqsyo9qsFnaOSfQF0dLICuy65yOHsTUdswRc97QdakYPailoyr+kfARSLWbQnjg9LnMwHEj6Xdij3JMzrL0YIJZ2xDOEBzg3QbEeqUsauN0e4DyPiERO8NSOBnqSEDapWrg7pk19XZgRv4WmNdxqiS7RA9C06L4cYotlZ5ReryhJVsF3mesT5lgS+53o89zTlUmzDwTEwOGuk1kdHhB9UdIB8kx2RuU5cUvSK+nypMNC0jZM9tzBe/X89CmyhOplSYe4juibD/1UUkCCK0PcZ03+2B2Qpsk3BxjjhSmS/ki6LNuQnFVDHEDrj9gy0iV8iLa8nUsI0tT6Uclz3bPGlFWrekHWbcj94DR5aITqTOpBOknqsvN/AkErVC3BnJhd9NQp62jAwe9evPdQ4GmMMhSzWT47lsPRqXWTjvSW3MYZIm/a5I86q2AtxUZ4HmsHFw0JIT9jjIcziYkUH20yJHq7jfbh1vSkbVBCx33BEjXKEdVTidpFIYHCg3PNWZSziSdUjdE52arKzluSka41f9LH14BmZ0bHNU0/79HfmGoUO4HodVveDm5Q+FOJmH2GQ2XozmsH/S8fDL+ka3n6Ot8+3M80Z1M2mF6ykdM1PPhOhtpZiwY4OIlWKLJC4k99H/U7qqTp/gS0F30mzkCyf8NmuVbApE8ajbzt5zkbeHaFnNyJkdJVdI/vQf8Bymy/jTrVSgulW4M6tK/ydU5TIVFHz4vgaf9KOUUKo15pkDAtFlLKNb8Q2FT+BMvMjjTJW0ckOwwvPnt8oVlhLJs28xodNHmjBUprjlnNl8rXStInvNgoNsI4HcJD81sPdtH57Kqascr5ks2GMCs0b9XZWz8U4l63nZ15WyIH3+mL6H/mw62SYRvVSqFWrVz31XtCHjXQWWYHZ90tp2Tw5RIzx1NsYqNRCkpDNOydAo/wpTmzAluZOOkgGBthvKsTwGzCIv/ZYcuYUSMLCLXgZMOokAnQbvllwE4DSmnBjnzqSBh0M9k9ko4BSBPJIpka/eXWzJWdF6Z53cxZ98+V8nvaoq9azF47Y9b9FWZM45wJBkmR/I/MVK77tw2ORNjrxnHEyM2QdTdTmlmPAj/SLHt4ZpqvzXKl8n6Qztfq6RmtMpt5i2n7MdKjejC/HXVo/I22n+1I46yAH28WCXdna/vRCnqXtLnCfnDK6dg/b9TpfjYGJjRfWiqhaf5h8fGMbqA7yr0lXk5OISIn5mfcADMsa6vgTKhFPn5Um96fOxlUdTXzqgkW9f4TC9b0TSsmBKFaI18OmZI3xuczlOUrM2owNBG0vJr7UCTKuVZ9v6efCKealdTeYJQzjLWuggbGtt5kjdxXQsh2/wNGhrGjEzcjmCF0mtIKZUW/VlqFM0Tn8+9IKXolT5FGj1cIRKuy/JHrnpaskv3333EkT6oTd6nYK5BCqcW0Onnzf/u1b3n5fuIzv7U617QYy85u+v1/be8PqM0nEuYAAAAASUVORK5CYII=';
const KC={loaded:false,loading:false,rows:[],map:new Map(),q:''};
const kcMob=v=>{let m=toEn(v||'').replace(/[^\d]/g,'');if(/^9\d{9}$/.test(m))m='0'+m;return m};
const kcOk=m=>/^09\d{9}$/.test(m);
const kcIdx=()=>{KC.map=new Map();KC.rows.forEach(r=>{if(r.mobile)KC.map.set(r.mobile,r)})};
async function kcLoad(){if(KC.loaded)return;KC.rows=await DB.all('kb_customers')||[];kcIdx();KC.loaded=true}
/* ذخیرهٔ مشتری: اگر نبود اضافه، اگر نام فرق داشت در دیتابیس اصلاح می‌شود */
async function kcSave(name,mobile){try{if(!kcOk(mobile)||!name)return;await kcLoad();const ex=KC.map.get(mobile);
 if(!ex){const sv=await DB.save('kb_customers',{name,mobile});if(sv){KC.rows.push(sv);kcIdx()}}
 else if(ex.name!==name){const sv=await DB.save('kb_customers',{id:ex.id,name});Object.assign(ex,sv||{name})}}catch(e){}}
/* پر شدن خودکار نام بر اساس موبایل */
function kcSuggest(inp,getList,onPick){const host=inp.closest('.fld')||inp.parentNode;host.style.position='relative';
 const box=document.createElement('div');box.className='kcsug';box.style.cssText='display:none;position:absolute;z-index:60;right:0;left:0;top:100%;max-height:380px;overflow-y:auto;background:var(--card,#fff);color:inherit;border:1px solid var(--line,#ccc);border-radius:8px;box-shadow:0 8px 22px rgba(0,0,0,.3)';host.appendChild(box);
 const show=()=>{const L=getList(inp.value);if(!L.length){box.style.display='none';return}
  box.innerHTML=L.map((c,i)=>`<div data-i="${i}" style="padding:0 10px;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:8px;border-bottom:1px solid var(--line,#eee);height:38px;box-sizing:border-box;overflow:hidden;white-space:nowrap"><b style="overflow:hidden;text-overflow:ellipsis">${esc(c.name)}</b><span style="direction:ltr;opacity:.8">${esc(faTxt(c.mobile))}</span></div>`).join('');box.style.display='block';box.scrollTop=0};
 box.addEventListener('mousedown',e=>{const d=e.target.closest('[data-i]');if(d){e.preventDefault();const L=getList(inp.value);onPick(L[+d.dataset.i]);box.style.display='none'}});
 inp.addEventListener('input',show);inp.addEventListener('focus',show);inp.addEventListener('blur',()=>setTimeout(()=>{box.style.display='none'},160))}
/* پر شدن خودکار نام بر اساس موبایل و برعکس + فهرست پیشنهادی (۱۰ مورد در دید، اسکرول برای بقیه) */
function kcBind(root,mobId,nameId,hintId){const mi=$('#'+mobId,root),ni=$('#'+nameId,root),h=hintId?$('#'+hintId,root):null;if(!mi||!ni)return;
 kcLoad().then(()=>chk()).catch(()=>{});let auto=false;
 const chk=()=>{const m=kcMob(mi.value);if(m.length<11){if(h)h.textContent='';return}const c=KC.map.get(m);
  if(c){if(!ni.value.trim()||auto){ni.value=c.name;auto=true}if(h)h.textContent=(ni.value.trim()===c.name?'✓ از دیتابیس مشتریان':'⚠ نام با دیتابیس فرق دارد؛ با ثبت، در دیتابیس اصلاح می‌شود')}
  else if(h)h.textContent='شمارهٔ جدید — با ثبت به دیتابیس مشتریان اضافه می‌شود'};
 const pick=c=>{mi.value=c.mobile;ni.value=c.name;auto=true;chk()};
 kcSuggest(mi,v=>{const d=toEn(v||'').replace(/\D/g,'');if(d.length<2||(d.length>=11&&KC.map.has(kcMob(d))))return[];return KC.rows.filter(c=>c.mobile&&c.mobile.replace(/^0/,'').includes(d.replace(/^0/,''))).slice(0,100)},pick);
 kcSuggest(ni,v=>{const q=norm(v||'');if(!q)return[];const A=[],B=[];KC.rows.forEach(c=>{const n=norm(c.name||'');if(!n)return;if(n.startsWith(q))A.push(c);else if(n.includes(q))B.push(c)});const L=A.concat(B);return (L.length===1&&norm(L[0].name)===q)?[]:L.slice(0,100)},pick);
 mi.addEventListener('input',chk);mi.addEventListener('change',chk);ni.addEventListener('input',()=>{auto=false;chk()});
 ni.addEventListener('change',()=>{if(mi.value.trim())return;const q=norm(ni.value),L=KC.rows.filter(c=>c.mobile&&norm(c.name||'')===q);if(L.length===1){mi.value=L[0].mobile;auto=true;chk()}})}
const kcPrompt='<div class="hint" id="kc_h" style="margin:0"></div>';

/* ================= کالا برگ: ثبت و چاپ فیش (حرارتی ۸ سانتی) ================= */
const KB={loaded:false,loading:false,failed:null,rows:[],cfg:null,f:{day:'',q:'',t:''}};
const kbCfgDef=()=>({types:['کالا برگ','تارا','کوروش کارت','اوانو'],titleTpl:'فیش خرید {نوع} افق پلاس',foot:'مشتریان گرامی، حتما فیش به صندوقدار تحویل شود.',rh:79,last:'',resp:{dry:[],plasco:[],store:[]}});
const kbCfg=()=>{const d=kbCfgDef(),c=Object.assign({},KB.cfg||{});if(c.rh&&!c.rh2){c.rh=Math.max(60,(+c.rh||88)-9);c.rh2=1;c.rh2=1}return Object.assign(d,c,{types:(c.types&&c.types.length)?c.types:d.types,resp:Object.assign(d.resp,c.resp||{})})};
const KB_BOOTH=[['dry','خشکبار','غرفه خشکبار'],['plasco','پلاسکو','غرفه پلاسکو'],['store','فروشگاه','فروشگاه']];
const PRINT_FONT="@font-face{font-family:BTX;src:local('B Titr'),local('BTitr'),local('B Titr Bold'),local('BTitrBold')}*{font-family:BTX,'B Titr','BTitr',Tahoma,sans-serif!important}";
async function kbLoad(){const [r,m]=await Promise.all([DB.all('kb_receipts'),sb('/rest/v1/ord_meta?key=eq.kb_cfg&select=value',{auth:true})]);KB.rows=r||[];KB.cfg=(m&&m[0]&&m[0].value&&typeof m[0].value==='object')?m[0].value:null;KB.loaded=true;kcLoad().catch(()=>{});if(!LT.loaded&&!LT.loading)ltLoad().catch(()=>{})}
function kbEnsure(){if(KB.loaded||KB.loading||KB.failed)return;KB.loading=true;kbLoad().then(()=>{KB.loading=false;render()}).catch(e=>{KB.loading=false;KB.failed=err(e);render()})}
const kbNum=v=>+v||0;
function kbCalc(r){const total=kbNum(r.dry)+kbNum(r.plasco)+kbNum(r.store),c1=kbNum(r.credit),c2=kbNum(r.credit2),credit=c1+c2;return{total,credit,c1,c2,rem:credit-total}}
const kbLive=()=>KB.rows.filter(r=>!r.del);
const kbSerial=r=>r.serial!=null?r.serial:'—';
const kbType=r=>r.ptype||'کالا برگ';
const kbFlt=()=>{const F=KB.f;return kbLive().filter(r=>(!F.day||r.jday===F.day)&&(!F.t||kbType(r)===F.t)&&(!F.q||norm((r.name||'')+(r.mobile||'')+(r.serial||'')).includes(norm(F.q))))};
function kbByType(L){const M={};L.forEach(r=>{const t=kbType(r),c=kbCalc(r),o=M[t]||(M[t]={n:0,credit:0,dry:0,plasco:0,store:0,total:0});o.n++;o.credit+=c.credit;o.dry+=kbNum(r.dry);o.plasco+=kbNum(r.plasco);o.store+=kbNum(r.store);o.total+=c.total});return M}
function viewKb(){
 if(KB.failed)return `<div class="card"><p>${esc(KB.failed)}</p><p class="muted">فایل <b>kalabarg.sql</b> را (دوباره) در Supabase (SQL Editor) اجرا کنید؛ سپس تلاش دوباره.</p><button class="btn block" id="kbRetry">تلاش دوباره</button></div>`;
 if(!KB.loaded){kbEnsure();return '<p class="muted">در حال بارگذاری…</p>'}
 const F=KB.f,C=kbCfg();if(F.day===''&&!F.set){F.day=fmtD(todayJ());F.set=1}
 const days=[...new Set(kbLive().map(r=>r.jday))].sort().reverse();
 const L=kbFlt().sort((a,b)=>(b.serial||0)-(a.serial||0));const BT=kbByType(L);
 const sum=L.reduce((s,r)=>{const c=kbCalc(r);s.n++;s.credit+=c.credit;s.total+=c.total;return s},{n:0,credit:0,total:0});
 const rows=L.slice(0,500).map(r=>{const c=kbCalc(r);return `<tr><td><b>${fa(kbSerial(r))}</b></td><td><span class="tag">${esc(kbType(r))}</span><div style="margin-top:4px"><button class="tag" data-cb="${r.id}" style="cursor:pointer;font:inherit;font-size:12px" title="کپی: نوع، نام، تاریخ و ساعت، اعتبار اصلی، اعتبار مازاد">📋 کپی</button></div></td><td style="white-space:nowrap">${faTxt(r.jday||'')}<div class="hint" style="margin:0">${faTxt(r.jtime||'')}</div></td><td style="text-align:right"><b>${esc(r.name||'')}</b><div class="hint" style="margin:0;direction:ltr;text-align:right">${esc(faTxt(r.mobile||''))}</div></td><td>${fa(c.c1)}</td><td>${c.c2?fa(c.c2):'—'}</td><td>${fa(kbNum(r.dry))||'—'}</td><td>${fa(kbNum(r.plasco))||'—'}</td><td>${fa(kbNum(r.store))||'—'}</td><td><b>${fa(c.total)}</b></td><td style="white-space:nowrap"><button class="btn sm" data-pr="${r.id}">🧾 چاپ${r.rec_printed?' ('+fa(r.rec_printed)+')':''}</button> <button class="btn sec sm" data-lt="${r.id}">${(LT.loaded&&LT.rows.some(x=>!x.del&&x.grp==='kb'+r.id))?'🎟 قرعه ثبت شده':'🎟 ثبت قرعه'}</button> <button class="btn sec sm" data-ed="${r.id}">ویرایش</button> <button class="btn red sm" data-dl="${r.id}">حذف</button></td></tr>`});
 const kpi=(t,v)=>`<div class="card" style="flex:1;min-width:140px"><div class="hint" style="margin:0">${t}</div><div style="font-weight:700">${v}</div></div>`;
 const tr=Object.entries(BT).sort((a,b)=>b[1].total-a[1].total).map(([t,o])=>`<tr><td style="text-align:right"><b>${esc(t)}</b></td><td>${fa(o.n)}</td><td>${fa(o.credit)}</td><td>${fa(o.dry)}</td><td>${fa(o.plasco)}</td><td>${fa(o.store)}</td><td><b>${fa(o.total)}</b></td></tr>`);
 return `<div class="card"><div class="row"><button class="btn" id="kbAdd">＋ فیش جدید</button><button class="btn sec sm" id="kbPrintAll">🖨 چاپ جدول</button><button class="btn sec sm" id="kbX">⬇ اکسل</button><button class="btn sec sm" id="kbCfg">⚙ تنظیمات</button></div>
 <div class="row"><div class="fld"><select id="kbDay"><option value="">همهٔ روزها</option>${[...new Set(days.concat([fmtD(todayJ())]))].sort().reverse().map(d=>`<option value="${d}" ${F.day===d?'selected':''}>${faTxt(d)}</option>`).join('')}</select></div><div class="fld"><select id="kbT"><option value="">همهٔ انواع</option>${C.types.map(t=>`<option ${F.t===t?'selected':''}>${esc(t)}</option>`).join('')}</select></div><div class="fld" style="flex:2"><input id="kbQ" placeholder="جستجو: نام، موبایل یا شمارهٔ فیش" value="${esc(F.q)}"></div></div></div>
 <div class="row">${kpi('تعداد فیش',fa(sum.n))}${kpi('جمع اعتبار',fa(sum.credit)+' ریال')}${kpi('جمع خرید',fa(sum.total)+' ریال')}</div>
 <div class="card"><h3 style="margin:0 0 6px">تفکیک بر اساس نوع تسویه</h3><div class="scroll"><table style="min-width:0"><tr><th>نوع</th><th>تعداد</th><th>اعتبار</th><th>خشکبار</th><th>پلاسکو</th><th>فروشگاه</th><th>جمع خرید</th></tr>${tr.join('')||'<tr><td colspan="7" class="muted">—</td></tr>'}</table></div><div class="row" style="margin-top:6px"><button class="btn sec sm" id="kbRep">🖨 چاپ گزارش تفکیکی</button></div></div>
 <div class="card"><div class="scroll"><table style="min-width:0"><tr><th>فیش</th><th>نوع</th><th>تاریخ / ساعت</th><th>مشتری</th><th>اعتبار اصلی</th><th>اعتبار مازاد</th><th>خشکبار</th><th>پلاسکو</th><th>فروشگاه</th><th>جمع خرید</th><th>عملیات</th></tr>${rows.join('')||'<tr><td colspan="11" class="muted">فیشی ثبت نشده</td></tr>'}</table></div></div>`}
function kbCopyBale(r){const c=kbCalc(r),t=[kbType(r),r.name||'',faTxt((r.jday||'')+' '+(r.jtime||'')).trim(),fa(c.c1)].concat(c.c2?[fa(c.c2)]:[]).join('\n');
 const ok=()=>note('کپی شد ✓',2500);
 (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(ok,()=>{const ta=document.createElement('textarea');ta.value=t;document.body.appendChild(ta);ta.select();try{document.execCommand('copy');ok()}catch(e){note('کپی نشد')}ta.remove()})}
function kbForm(r){
 const isNew=!r,C=kbCfg();r=r||{name:'',mobile:'',credit:'',credit2:'',dry:'',dry_by:'',plasco:'',plasco_by:'',store:'',store_by:'',ptype:C.types[0]};
 const booth=KB_BOOTH.map(([k,t])=>`<div class="row">${moneyIn('kb_'+k,'مبلغ '+t+' (ریال)',r[k]||'')}<div class="fld"><label for="kb_${k}_by">مسئول تأییدکنندهٔ ${t}</label><input id="kb_${k}_by" list="kbdl_${k}" value="${esc(r[k+'_by']||'')}" autocomplete="off"><datalist id="kbdl_${k}">${[...new Set(C.resp[k].concat(KB.rows.map(x=>x[k+'_by']).filter(Boolean)))].map(x=>`<option value="${esc(x)}">`).join('')}</datalist></div></div>`).join('');
 const m=modal(`<h2>${isNew?'ثبت فیش جدید':'ویرایش فیش شمارهٔ '+fa(kbSerial(r))}</h2><form id="kbf" autocomplete="off">
 <div class="fld"><label for="kb_type"><b>نوع تسویه / برگ</b></label><select id="kb_type" style="font-weight:700;font-size:1.1em">${C.types.map(t=>`<option ${kbType(r)===t?'selected':''}>${esc(t)}</option>`).join('')}</select></div>
 <div class="row">${input('kb_mob','شمارهٔ موبایل (مرجع مشتری)',r.mobile||'','inputmode="tel" data-nodate="1"')}${input('kb_name','نام و نام خانوادگی',r.name)}</div>${kcPrompt}
 <div class="row">${moneyIn('kb_credit','اعتبار حساب اصلی (ریال)',r.credit||'')}${moneyIn('kb_credit2','اعتبار مازاد (ریال)',r.credit2||'')}</div>${booth}
 <div class="card" id="kb_sum" style="margin:8px 0"></div>${isNew?'<label class="muted"><input type="checkbox" id="kb_lt" checked> هم‌زمان برگه قرعه هم ثبت و چاپ شود (هر ۱۰ میلیون ریال یک برگه؛ مبلغ و موبایل خودکار)</label>':''}
 <div class="row"><button class="btn" id="kb_save">${isNew?'ثبت و چاپ':'ذخیره'}</button><button type="button" class="btn sec" id="kb_c">انصراف</button></div></form>`);
 kcBind(m,'kb_mob','kb_name','kc_h');
 const cur=()=>({credit:toNum($('#kb_credit',m).value)||0,credit2:toNum($('#kb_credit2',m).value)||0,dry:toNum($('#kb_dry',m).value)||0,plasco:toNum($('#kb_plasco',m).value)||0,store:toNum($('#kb_store',m).value)||0});
 const upd=()=>{const c=kbCalc(cur());$('#kb_sum',m).innerHTML=`جمع خرید: <b>${fa(c.total)}</b> ریال${c.total>c.credit?' <b style="color:var(--bad)">— بیش از اعتبار</b>':''}`};
 ['kb_credit','kb_credit2','kb_dry','kb_plasco','kb_store'].forEach(i=>$('#'+i,m).addEventListener('input',upd));upd();
 $('#kb_c',m).onclick=()=>m.close();
 $('#kbf',m).onsubmit=async ev=>{ev.preventDefault();const name=$('#kb_name',m).value.trim(),mob=kcMob($('#kb_mob',m).value),c=cur();
  if(!name)return note('نام را وارد کنید');if(!(c.credit+c.credit2))return note('اعتبار حساب اصلی یا مازاد را وارد کنید');
  if(mob&&!kcOk(mob)&&!confirm('شمارهٔ موبایل معتبر به نظر نمی‌رسد. با همین ذخیره شود؟'))return;
  const tot=c.dry+c.plasco+c.store,cr=c.credit+c.credit2;if(tot>cr&&!confirm('جمع خرید ('+fa(tot)+') از اعتبار ('+fa(cr)+') بیشتر است. ذخیره شود؟'))return;
  if(isNew&&mob&&KB.rows.some(x=>!x.del&&x.mobile===mob&&x.jday===fmtD(todayJ()))&&!confirm('برای این شماره امروز فیش ثبت شده است. فیش جدید هم ثبت شود؟'))return;
  const rec={ptype:$('#kb_type',m).value,name,mobile:mob||null,credit:c.credit,credit2:c.credit2||null,dry:c.dry||null,dry_by:$('#kb_dry_by',m).value.trim()||null,plasco:c.plasco||null,plasco_by:$('#kb_plasco_by',m).value.trim()||null,store:c.store||null,store_by:$('#kb_store_by',m).value.trim()||null};
  if(isNew){rec.jday=fmtD(todayJ());rec.jtime=nowHM();rec.created_by=(me&&me.name)||null}else rec.id=r.id;
  $('#kb_save',m).disabled=true;
  try{const sv=await DB.save('kb_receipts',rec);let row=r;if(isNew){row=sv;KB.rows.push(sv)}else Object.assign(r,sv||rec);
   kcSave(name,mob);
   const wantLt=isNew&&$('#kb_lt',m)&&$('#kb_lt',m).checked;m.close();render();if(isNew)kbPrintReceipt(row);if(wantLt)setTimeout(()=>kbAutoLottery(row),600)}
  catch(x){$('#kb_save',m).disabled=false;note('خطا: '+err(x),5000)}}}
const kbWin=(title,css,body)=>{const w=window.open('','_blank');if(!w){note('پنجرهٔ چاپ مسدود شد؛ اجازهٔ پاپ‌آپ بدهید',4000);return null}
 w.document.write(`<!doctype html><html dir="rtl" lang="fa"><meta charset="utf-8"><title>${esc(title)}</title><style>*{box-sizing:border-box}body{margin:0;color:#000}${css}</style>${body}`);w.document.close();w.focus();setTimeout(()=>w.print(),450);return w};
async function kbCount(r,f,tbl){try{const v=(+r[f]||0)+1;await DB.save(tbl||'kb_receipts',{id:r.id,[f]:v});r[f]=v;render()}catch(e){}}
/* فیش حرارتی ۸ سانتی؛ همان رنگ‌بندی فایل اکسل (نوار مشکی، ردیف خاکستری) ولی فشرده و کوتاه‌تر */
function kbPrintReceipt(r){const C=kbCfg(),c=kbCalc(r),H=+C.rh||79,PH=Math.max(H+3,81);
 const title=String(C.titleTpl||'فیش خرید {نوع} افق پلاس').replace('{نوع}',kbType(r));
 const rows=KB_BOOTH.map(([k,t,l])=>`<tr><td class="a">${l}</td><td class="v">${r[k]?fa(r[k]):''}</td><td>${esc(r[k+'_by']||'')}</td></tr>`).join('');
 if(!kbWin('فیش '+kbSerial(r),`@page{size:80mm ${PH}mm;margin:0}${PRINT_FONT}body{width:80mm}.p{width:80mm;height:${PH}mm;padding:1.5mm 4mm 0;overflow:hidden}.bx{border:.5mm solid #000;height:${H-3}mm;overflow:hidden;display:flex;flex-direction:column}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}.t{background:#000;color:#fff;text-align:center;font-weight:700;font-size:19px;padding:1.5mm 1mm;line-height:1.3}.g{background:#fff;display:flex;justify-content:space-between;padding:1.1mm 2mm;font-size:11.5px;border-bottom:.3mm solid #000;font-weight:700}.c{background:#000;color:#fff;display:flex;justify-content:space-between;align-items:center;padding:1.1mm 2mm;font-weight:700;font-size:12px}.c b{font-size:19px}table{width:100%;border-collapse:collapse;font-size:12px;font-weight:700}th{background:#000;color:#fff;padding:.8mm 1mm;font-size:11px}td{border:.3mm solid #000;text-align:center;height:6.3mm;padding:.2mm}td.a{width:32%}td.v{font-size:17px}.s{flex:1;display:flex;flex-direction:column;justify-content:space-evenly;padding:1mm 2mm;font-size:11px;font-weight:700}.f{text-align:center;font-size:10.5px}`,
 `<div class="p"><div class="bx"><div class="t">${esc(title)}</div><div class="g"><span>شماره فیش: ${fa(kbSerial(r))}</span><span>تاریخ: ${faTxt(r.jday||'')}</span><span>ساعت: ${faTxt(r.jtime||'')}</span></div><div class="g"><span>نام: ${esc(r.name||'')}</span><span style="direction:ltr">${esc(faTxt(r.mobile||''))}</span></div><div class="c"><span>مبلغ کل اعتبار (ریال)</span><b>${fa(c.credit)}</b></div>
 <table><tr><th>بخش خرید</th><th>مبلغ (ریال)</th><th>تأییدکننده</th></tr>${rows}</table><div class="s"><div>تأیید نهایی صندوق: ..............................</div><div class="f">${esc(C.foot)}</div></div></div></div>`))return;kbCount(r,'rec_printed')}
function kbPrintTable(L){kbWin('جدول کالا برگ','@page{size:A4 landscape;margin:8mm}body{padding:6px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #444;padding:4px 5px;text-align:center;font-size:11px}th{background:#ddd}h2{font-size:15px;text-align:center}',`<h2>دفتر ثبت فیش${KB.f.day?' — '+faTxt(KB.f.day):''}${KB.f.t?' — '+esc(KB.f.t):''}</h2><table><tr><th>فیش</th><th>نوع</th><th>تاریخ</th><th>ساعت</th><th>نام</th><th>موبایل</th><th>اعتبار اصلی</th><th>اعتبار مازاد</th><th>خشکبار</th><th>پلاسکو</th><th>فروشگاه</th><th>جمع خرید</th></tr>${L.map(r=>{const c=kbCalc(r);return `<tr><td>${fa(kbSerial(r))}</td><td>${esc(kbType(r))}</td><td>${faTxt(r.jday||'')}</td><td>${faTxt(r.jtime||'')}</td><td>${esc(r.name||'')}</td><td>${esc(faTxt(r.mobile||''))}</td><td>${fa(c.c1)}</td><td>${fa(c.c2)}</td><td>${fa(kbNum(r.dry))}</td><td>${fa(kbNum(r.plasco))}</td><td>${fa(kbNum(r.store))}</td><td>${fa(c.total)}</td></tr>`}).join('')}</table>`)}
function kbSettings(){const C=kbCfg();const m=modal(`<h2>⚙ تنظیمات فیش</h2><div class="fld"><label>انواع تسویه / برگ (هر مورد در یک خط؛ هر چیزی می‌توانید اضافه کنید)</label><textarea id="kc_ty" rows="5">${esc(C.types.join('\n'))}</textarea></div><div class="row">${input('kc_t','قالب عنوان فیش ({نوع} جایگزین می‌شود)',C.titleTpl)}</div><div class="row">${input('kc_f','متن پایین فیش',C.foot)}</div><div class="row">${input('kc_h','ارتفاع کاغذ فیش (میلی‌متر)',C.rh,'inputmode="numeric" data-nodate="1"')}</div><div class="hint">عرض فیش ۸۰ میلی‌متر است. فونت «B Titr» باید روی همان کامپیوتر نصب باشد. اگر برش کاغذ جلو یا عقب بود ارتفاع را کم یا زیاد کنید.</div>${KB_BOOTH.map(([k,t])=>`<div class="fld"><label>فهرست مسئولان ${t} (هر نفر در یک خط)</label><textarea id="kc_r_${k}" rows="3">${esc(C.resp[k].join('\n'))}</textarea></div>`).join('')}<div class="row" style="margin-top:10px"><button class="btn" id="kc_s">ذخیره</button><button class="btn sec" id="kc_c">انصراف</button></div>`);
 $('#kc_c',m).onclick=()=>m.close();$('#kc_s',m).onclick=async()=>{const types=$('#kc_ty',m).value.split('\n').map(x=>x.trim()).filter(Boolean);const cfg={rh2:1,types:types.length?types:C.types,titleTpl:$('#kc_t',m).value.trim()||C.titleTpl,foot:$('#kc_f',m).value.trim(),rh:Math.max(60,Math.min(400,toNum($('#kc_h',m).value)||79)),last:C.last,resp:{}};
  KB_BOOTH.forEach(([k])=>{cfg.resp[k]=$('#kc_r_'+k,m).value.split('\n').map(x=>x.trim()).filter(Boolean)});
  try{await metaSave('kb_cfg',cfg);KB.cfg=cfg;m.close();note('ذخیره شد ✓');render()}catch(e){note('خطا: '+err(e))}}}
function bindKb(){
 const rt=$('#kbRetry');if(rt)rt.onclick=()=>{KB.failed=null;render()};if(!KB.loaded||!$('#kbAdd'))return;const F=KB.f;
 $('#kbAdd').onclick=()=>kbForm();$('#kbCfg').onclick=kbSettings;
 $('#kbDay').onchange=e=>{F.day=e.target.value;render()};$('#kbT').onchange=e=>{F.t=e.target.value;render()};$('#kbQ').onchange=e=>{F.q=e.target.value;render()};
 const get=id=>KB.rows.find(x=>String(x.id)===String(id));
 const flt=()=>kbFlt().sort((a,b)=>(a.serial||0)-(b.serial||0));
 $$('[data-ed]').forEach(b=>b.onclick=()=>kbForm(get(b.dataset.ed)));
 $$('[data-lt]').forEach(b=>b.onclick=()=>kbToLottery(get(b.dataset.lt)));
 $$('[data-pr]').forEach(b=>b.onclick=()=>kbPrintReceipt(get(b.dataset.pr)));
 $$('[data-cb]').forEach(b=>b.onclick=()=>kbCopyBale(get(b.dataset.cb)));
 $$('[data-dl]').forEach(b=>b.onclick=async()=>{const r=get(b.dataset.dl);if(!confirm('فیش شمارهٔ '+kbSerial(r)+' ('+r.name+') حذف شود؟'))return;try{await DB.save('kb_receipts',{id:r.id,del:true});r.del=true;render()}catch(e){note('خطا: '+err(e))}});
 $('#kbPrintAll').onclick=()=>kbPrintTable(flt());
 $('#kbRep').onclick=()=>{const BT=kbByType(flt());kbWin('گزارش تفکیکی','@page{size:A4;margin:10mm}body{padding:6px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #444;padding:6px;text-align:center;font-size:12px}th{background:#ddd}h2{font-size:15px;text-align:center}',`<h2>گزارش تفکیکی بر اساس نوع تسویه${F.day?' — '+faTxt(F.day):''}</h2><table><tr><th>نوع</th><th>تعداد</th><th>اعتبار</th><th>خشکبار</th><th>پلاسکو</th><th>فروشگاه</th><th>جمع خرید</th></tr>${Object.entries(BT).map(([t,o])=>`<tr><td>${esc(t)}</td><td>${fa(o.n)}</td><td>${fa(o.credit)}</td><td>${fa(o.dry)}</td><td>${fa(o.plasco)}</td><td>${fa(o.store)}</td><td><b>${fa(o.total)}</b></td></tr>`).join('')}</table>`)};
 $('#kbX').onclick=()=>{const L=flt();
  xfDlBlob('کالا-برگ'+(F.day?'-'+F.day.replace(/\//g,'-'):'')+'.xlsx',buildXlsx([{name:'فیش‌ها',rows:[['شماره فیش','نوع','تاریخ ثبت','ساعت ثبت','نام و نام خانوادگی','شماره موبایل','اعتبار اصلی (ریال)','اعتبار مازاد (ریال)','مبلغ خشکبار (ریال)','مسئول خشکبار','مبلغ پلاسکو (ریال)','مسئول پلاسکو','مبلغ فروشگاه (ریال)','مسئول فروشگاه','جمع خرید (ریال)']].concat(L.map(r=>{const c=kbCalc(r);return[r.serial,kbType(r),r.jday,r.jtime,r.name,r.mobile||'',c.c1,c.c2,kbNum(r.dry),r.dry_by||'',kbNum(r.plasco),r.plasco_by||'',kbNum(r.store),r.store_by||'',c.total]}))},{name:'تفکیک نوع',rows:[['نوع','تعداد','اعتبار','خشکبار','پلاسکو','فروشگاه','جمع خرید']].concat(Object.entries(kbByType(L)).map(([t,o])=>[t,o.n,o.credit,o.dry,o.plasco,o.store,o.total]))}]))}}

/* ================= قرعه‌کشی (مستقل از کالا برگ): هر ۱۰ میلیون ریال خرید = یک برگه ================= */
const LT={loaded:false,loading:false,failed:null,rows:[],cfg:null,f:{day:'',q:'',set:0},sel:new Set()};
const ltCfgDef=()=>({unit:10000000,title:'برگه قرعه کشی افق پلاس کلاک',sub:'معادل خرید یک میلیون تومانی',sh:40,mw:70});
const ltCfg=()=>{const c=Object.assign({},LT.cfg||{});if(c.sh&&!c.sh2){c.sh=Math.max(30,(+c.sh||50)-10);c.sh2=1}return Object.assign(ltCfgDef(),c)};
async function ltLoad(){const [r,m]=await Promise.all([DB.all('lt_slips'),sb('/rest/v1/ord_meta?key=eq.lt_cfg&select=value',{auth:true})]);LT.rows=r||[];LT.cfg=(m&&m[0]&&m[0].value&&typeof m[0].value==='object')?m[0].value:null;LT.loaded=true;kcLoad().catch(()=>{})}
function ltEnsure(){if(LT.loaded||LT.loading||LT.failed)return;LT.loading=true;ltLoad().then(()=>{LT.loading=false;render()}).catch(e=>{LT.loading=false;LT.failed=err(e);render()})}
const ltLive=()=>LT.rows.filter(r=>!r.del);
function ltFiltered(){const F=LT.f;return ltLive().filter(r=>(!F.day||r.jday===F.day)&&(!F.q||norm((r.name||'')+(r.mobile||'')+(r.serial||'')).includes(norm(F.q)))).sort((a,b)=>(b.serial||0)-(a.serial||0))}
function ltGroups(rows){const M=new Map();rows.forEach(r=>{const k=r.grp||r.id;let g=M.get(k);if(!g){g={k,rows:[],name:r.name,mobile:r.mobile,amount:+r.amount||0,jday:r.jday,jtime:r.jtime};M.set(k,g)}g.rows.push(r)});M.forEach(g=>{g.rows.sort((a,b)=>a.serial-b.serial);g.s1=g.rows[0].serial;g.s2=g.rows[g.rows.length-1].serial;g.pr=Math.min(...g.rows.map(r=>+r.printed||0))});return[...M.values()]}
/* شمارهٔ ثبت = ترتیب ثبت (بر اساس اولین شمارهٔ برگه)؛ ثابت می‌ماند */
function ltRegMap(){const m=new Map();ltGroups(ltLive()).sort((a,b)=>a.s1-b.s1).forEach((g,i)=>m.set(g.k,i+1));return m}
const ltGF=()=>ltGroups(ltFiltered()).sort((a,b)=>b.s1-a.s1);
const ltRange=g=>g.s1===g.s2?fa(g.s1):fa(g.s1)+' تا '+fa(g.s2);
function viewLt(){
 if(LT.failed)return `<div class="card"><p>${esc(LT.failed)}</p><p class="muted">فایل <b>kalabarg.sql</b> را (دوباره) در Supabase اجرا کنید؛ سپس تلاش دوباره.</p><button class="btn block" id="ltRetry">تلاش دوباره</button></div>`;
 if(!LT.loaded){ltEnsure();return '<p class="muted">در حال بارگذاری…</p>'}
 const F=LT.f;if(F.day===''&&!F.set){F.day=fmtD(todayJ());F.set=1}
 const days=[...new Set(ltLive().map(r=>r.jday))].concat([fmtD(todayJ())]);
 const G=ltGF(),reg=ltRegMap(),nsel=G.filter(g=>LT.sel.has(g.k)).length;
 const all=ltLive(),prn=all.filter(r=>+r.printed>0).length,last=all.reduce((m,r)=>Math.max(m,r.serial||0),0);
 const rows=G.slice(0,400).map(g=>`<tr><td><input type="checkbox" data-gs="${esc(g.k)}" ${LT.sel.has(g.k)?'checked':''}></td><td><b>${fa(reg.get(g.k)||'')}</b></td><td style="text-align:right"><b>${esc(g.name||'')}</b><div class="hint" style="margin:0;direction:ltr;text-align:right">${esc(faTxt(g.mobile||''))}</div></td><td>${fa(g.amount)}</td><td><b>${fa(g.rows.length)}</b></td><td>${ltRange(g)}</td><td style="white-space:nowrap">${faTxt(g.jday||'')}<div class="hint" style="margin:0">${faTxt(g.jtime||'')}</div></td><td style="white-space:nowrap"><button class="btn sm" data-gp="${esc(g.k)}">🖨 چاپ${g.pr?' ('+fa(g.pr)+')':''}</button> <button class="btn sec sm" data-ge="${esc(g.k)}">✏ ویرایش</button> <button class="btn red sm" data-gd="${esc(g.k)}">حذف</button></td></tr>`);
 const kpi=(t,v)=>`<div class="card" style="flex:1;min-width:130px"><div class="hint" style="margin:0">${t}</div><div style="font-weight:700">${v}</div></div>`;
 return `<div class="card"><div class="row"><button class="btn" id="ltAdd">＋ ثبت قرعه جدید</button><button class="btn sec sm" id="ltPrintSel" ${nsel?'':'disabled'}>🖨 چاپ انتخاب‌شده‌ها (${fa(nsel)})</button><button class="btn sec sm" id="ltPrintNew">🖨 چاپ‌نشده‌های این فهرست</button><button class="btn sec sm" id="ltTbl">📄 چاپ جدول</button><button class="btn sec sm" id="ltX">⬇ اکسل</button><button class="btn sec sm" id="ltChk">🔍 استعلام برگه</button><button class="btn sec sm" id="ltGift">🎁 کارت هدیه</button><button class="btn sec sm" id="ltCfg">⚙ تنظیمات</button></div>
 <div class="row"><div class="fld"><select id="ltDay"><option value="">همهٔ روزها</option>${[...new Set(days)].sort().reverse().map(d=>`<option value="${d}" ${F.day===d?'selected':''}>${faTxt(d)}</option>`).join('')}</select></div><div class="fld" style="flex:2"><input id="ltQ" placeholder="جستجو: نام، موبایل یا شمارهٔ برگه" value="${esc(F.q)}"></div></div></div>
 <div class="row">${kpi('کل برگه‌های صادرشده تا امروز',fa(all.length))}${kpi('چاپ‌شده',fa(prn))}${kpi('آخرین شمارهٔ برگه',fa(last))}${kpi('ثبت‌های این فهرست',fa(G.length))}</div>
 <div class="card"><div class="hint">هر ثبت یک ردیف است؛ شمارهٔ برگه‌ها پشت‌سرهم و بدون تکرار صادر می‌شود. مبلغ‌ها به ریال.</div><div class="scroll"><table style="min-width:0"><tr><th><input type="checkbox" id="ltAll"></th><th>شمارهٔ ثبت</th><th>مشتری</th><th>مبلغ خرید (ریال)</th><th>تعداد برگه</th><th>شمارهٔ برگه‌ها</th><th>تاریخ / ساعت</th><th>عملیات</th></tr>${rows.join('')||'<tr><td colspan="8" class="muted">ثبتی نیست</td></tr>'}</table></div></div>`}
async function ltCreate(o){const n=o.n,base={name:o.name,mobile:o.mobile||null,amount:o.amount,grp:o.grp||(String(Date.now())+Math.floor(Math.random()*1e4)),jday:fmtD(todayJ()),jtime:nowHM(),created_by:(me&&me.name)||null};
 const res=await sb('/rest/v1/lt_slips',{method:'POST',auth:true,body:Array.from({length:n},()=>Object.assign({},base)),prefer:'return=representation'});const sv=(res||[]).sort((a,b)=>a.serial-b.serial);LT.rows=LT.rows.concat(sv);kcSave(o.name,o.mobile);return sv}
/* ثبت قرعه از روی فیش کالا برگ: مبلغ = جمع خرید فیش (ریال)، هر «واحد» ریال یک برگه */
async function kbAutoLottery(row){try{if(!LT.loaded)await ltLoad();const C=ltCfg(),t=kbCalc(row).total,amt=t>0?t:kbNum(row.credit),n=Math.floor(amt/(+C.unit||10000000));
 if(n<1)return note('مبلغ کمتر از '+fa(C.unit)+' ریال است؛ برگه قرعه صادر نشد',5000);
 const sv=await ltCreate({name:row.name,mobile:row.mobile,amount:amt,n:Math.min(n,200),grp:'kb'+row.id});note('✓ '+fa(sv.length)+' برگه قرعه ثبت شد (شمارهٔ '+fa(sv[0].serial)+(sv.length>1?' تا '+fa(sv[sv.length-1].serial):'')+')',5000);render();setTimeout(()=>ltPrint(sv),900)}catch(e){note('ثبت خودکار قرعه ناموفق بود: '+err(e)+' — از دکمهٔ «🎟 ثبت قرعه» استفاده کنید',7000)}}
async function kbToLottery(r){try{if(!LT.loaded)await ltLoad()}catch(e){return note('خطا در بارگذاری قرعه‌کشی: '+err(e)+' — kalabarg.sql را اجرا کرده‌اید؟',6000)}
 const C=ltCfg(),gk='kb'+r.id,ex=LT.rows.filter(x=>!x.del&&x.grp===gk),t0=kbCalc(r).total,total=t0>0?t0:kbNum(r.credit),def=Math.max(0,Math.floor(total/(+C.unit||10000000)));
 if(ex.length){const g=ltGroups(ex)[0];if(!confirm('برای این فیش قبلاً '+fa(ex.length)+' برگه ثبت شده (شمارهٔ '+ltRange(g)+'). فقط چاپ دوباره‌اش را بزنید؟\nOK = چاپ همان برگه‌ها   Cancel = انصراف'))return;return ltPrint(ex)}
 const m=modal(`<h2>🎟 ثبت قرعه از فیش ${fa(kbSerial(r))}</h2><div class="card" style="margin:6px 0">مشتری: <b>${esc(r.name||'')}</b> <span class="muted" style="direction:ltr;display:inline-block">${esc(faTxt(r.mobile||''))}</span><br>${t0>0?'جمع خرید فیش':'مبلغ کل اعتبار فیش'}: <b>${fa(total)}</b> ریال</div><div class="row">${moneyIn('kl_a','مبلغ خرید برای برگه قرعه (ریال) — قابل ویرایش',total||'')}${input('kl_n','تعداد برگه',String(def||''),'inputmode="numeric" data-nodate="1"')}</div><div class="hint" id="kl_h">هر ${fa(C.unit)} ریال یک برگه. با تغییر مبلغ، تعداد خودکار حساب می‌شود (می‌توانید دستی هم تغییر دهید). شمارهٔ برگه‌ها خودکار و پشت‌سرهم از جدول قرعه‌کشی می‌خورد.</div><label class="muted"><input type="checkbox" id="kl_p" checked> بعد از ثبت چاپ شود</label><div class="row" style="margin-top:10px"><button class="btn" id="kl_s">ثبت قرعه</button><button class="btn sec" id="kl_c">انصراف</button></div>`);
 let tch=false;$('#kl_n',m).addEventListener('input',()=>tch=true);$('#kl_a',m).addEventListener('input',()=>{if(!tch)$('#kl_n',m).value=String(Math.floor((toNum($('#kl_a',m).value)||0)/(+C.unit||10000000))||'')});
 $('#kl_c',m).onclick=()=>m.close();$('#kl_s',m).onclick=async()=>{const n=Math.floor(toNum($('#kl_n',m).value)||0),amt=toNum($('#kl_a',m).value)||0;if(!amt)return note('مبلغ را وارد کنید');if(n<1||n>200)return note('تعداد برگه بین ۱ تا ۲۰۰ باشد');if(!r.name)return note('فیش نام ندارد');
  $('#kl_s',m).disabled=true;try{const sv=await ltCreate({name:r.name,mobile:r.mobile,amount:amt,n,grp:gk});const pr=$('#kl_p',m).checked;m.close();note('✓ '+fa(sv.length)+' برگه ثبت شد (شمارهٔ '+fa(sv[0].serial)+(sv.length>1?' تا '+fa(sv[sv.length-1].serial):'')+')',5000);render();if(pr)ltPrint(sv)}catch(x){$('#kl_s',m).disabled=false;note('خطا: '+err(x),6000)}}}
function ltAdd(){const C=ltCfg();
 const m=modal(`<h2>ثبت قرعهٔ جدید</h2><form id="ltf" autocomplete="off"><div class="row">${input('lt_mob','شمارهٔ موبایل (مرجع مشتری)','','inputmode="tel" data-nodate="1"')}${input('lt_name','اسم و فامیل','')}</div>${kcPrompt}<div class="row">${moneyIn('lt_amt','مبلغ خرید (ریال)','')}${input('lt_n','تعداد برگه','1','inputmode="numeric" data-nodate="1"')}</div><div class="hint" id="lt_h"></div>
 <label class="muted"><input type="checkbox" id="lt_pr" checked> بعد از ثبت، چاپ شود</label><div class="row" style="margin-top:10px"><button class="btn" id="lt_s">ثبت</button><button type="button" class="btn sec" id="lt_c">انصراف</button></div></form>`);
 kcBind(m,'lt_mob','lt_name','kc_h');let touched=false;const nIn=$('#lt_n',m),aIn=$('#lt_amt',m);
 const calc=()=>Math.max(0,Math.floor((toNum(aIn.value)||0)/(+C.unit||10000000)));
 aIn.addEventListener('input',()=>{if(!touched)nIn.value=String(Math.max(1,calc()));$('#lt_h',m).textContent='طبق مبلغ، '+fa(calc())+' برگه می‌شود (هر '+fa(C.unit)+' ریال یک برگه). می‌توانید تعداد را دستی تغییر دهید.'});nIn.addEventListener('input',()=>touched=true);
 $('#lt_c',m).onclick=()=>m.close();
 $('#ltf',m).onsubmit=async ev=>{ev.preventDefault();const name=$('#lt_name',m).value.trim(),mob=kcMob($('#lt_mob',m).value),amt=toNum(aIn.value)||0,n=Math.floor(toNum(nIn.value)||0);
  if(!name)return note('نام را وارد کنید');if(!amt)return note('مبلغ خرید را وارد کنید');if(n<1||n>200)return note('تعداد برگه بین ۱ تا ۲۰۰ باشد');
  if(mob&&!kcOk(mob)&&!confirm('شمارهٔ موبایل معتبر به نظر نمی‌رسد. با همین ثبت شود؟'))return;
  const grp=String(Date.now())+Math.floor(Math.random()*1e4);
  const base={name,mobile:mob||null,amount:amt,grp,jday:fmtD(todayJ()),jtime:nowHM(),created_by:(me&&me.name)||null};
  $('#lt_s',m).disabled=true;
  try{const res=await sb('/rest/v1/lt_slips',{method:'POST',auth:true,body:Array.from({length:n},()=>Object.assign({},base)),prefer:'return=representation'});const sv=(res||[]).sort((a,b)=>a.serial-b.serial);LT.rows=LT.rows.concat(sv);kcSave(name,mob);const pr=$('#lt_pr',m).checked;m.close();render();if(pr)ltPrint(sv)}
  catch(x){$('#lt_s',m).disabled=false;note('خطا: '+err(x),5000)}}}
/* برگهٔ قرعه برای فیش‌پرینتر ۸ سانتی (عرض محتوا حدود ۷۲ میلی‌متر تا حاشیه محو نشود)؛ لوگو واترمارک */
function ltPrint(list){if(!list.length)return note('برگه‌ای برای چاپ نیست');if(list.length>300&&!confirm(fa(list.length)+' برگه چاپ می‌شود. ادامه می‌دهید؟'))return;const C=ltCfg(),H=+C.sh||50,W=Math.min(78,Math.max(50,+C.mw||70)),pad=(80-W)/2,PH=Math.max(H+3,81);
 /* اگر صفحه از عرضش کوتاه‌تر باشد مرورگر آن را «افقی» می‌فرستد و درایور چرخانده چاپ می‌کند؛ پس ارتفاع صفحه حداقل ۸۱ میلی‌متر است تا عمودی بماند */
 const sl=r=>`<div class="p"><div class="in"><img class="wm" src="${KB_LOGO}"><div class="h">${esc(C.title)}</div><div class="u">${esc(C.sub)}</div>${(+r.printed||0)>0?`<div class="re">المثنی — نسخهٔ ${fa((+r.printed||0)+1)}</div>`:''}<div class="l"><span>اسم و فامیل:</span><b>${esc(r.name||'')}</b></div><div class="l"><span>شماره موبایل:</span><b style="direction:ltr">${esc(faTxt(r.mobile||''))}</b></div><div class="l"><span>مبلغ خرید به تومان:</span><b>${fa(Math.round((+r.amount||0)/10))}</b></div><table><tr><td>${fa(r.serial)}</td><td>${r.code?faTxt(r.code):''}</td><td>${faTxt(r.jday||'')}</td><td>${faTxt(r.jtime||'')}</td></tr></table></div></div>`;
 if(!kbWin('برگه‌های قرعه‌کشی',`@page{size:80mm ${PH}mm;margin:0}${PRINT_FONT}body{width:80mm}.p{position:relative;width:80mm;height:${PH}mm;padding:1.5mm ${pad}mm 0;page-break-after:always;overflow:hidden}.p:last-child{page-break-after:auto}.in{position:relative;height:${H}mm;border:.4mm solid #000;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden}.wm{position:absolute;left:50%;top:50%;width:${Math.round(H*0.8)}mm;height:${Math.round(H*0.8)}mm;transform:translate(-50%,-50%);opacity:.32}.in>*{position:relative}.in>.wm{position:absolute}.h{text-align:center;font-weight:700;font-size:18px;padding-top:1.2mm;line-height:1.3}.u{text-align:center;font-size:15px;font-weight:700;line-height:1.3}.l{display:flex;justify-content:space-between;font-size:11.5px;gap:2mm;padding:0 2.5mm}.l b{font-weight:700}table{width:100%;border-collapse:collapse;table-layout:fixed}td{width:25%;border-top:.4mm solid #000;border-left:.3mm solid #000;text-align:center;font-weight:700;font-size:11px;padding:1mm 0}.re{align-self:center;background:#000;color:#fff;font-weight:700;font-size:12px;padding:.3mm 4mm;border-radius:1mm}td:last-child{border-left:0}`,list.map(sl).join('')))return;
 list.forEach(r=>kbCount(r,'printed','lt_slips'))}
function ltSettings(){const C=ltCfg();const m=modal(`<h2>⚙ تنظیمات قرعه‌کشی</h2><div class="row">${moneyIn('ls_u','هر چند ریال خرید = یک برگه',C.unit)}</div><div class="row">${input('ls_t','عنوان برگه',C.title)}</div><div class="row">${input('ls_s','زیرعنوان برگه',C.sub)}</div><div class="row">${input('ls_h','ارتفاع هر برگه (میلی‌متر)',C.sh,'inputmode="numeric" data-nodate="1"')}${input('ls_w','عرض محتوا (میلی‌متر؛ کاغذ ۸۰ است)',C.mw,'inputmode="numeric" data-nodate="1"')}</div><div class="hint">کاغذ ۸۰ میلی‌متر است و محتوا پیش‌فرض ۷۰ میلی‌متر (۵ میلی‌متر حاشیه از هر طرف) تا لبه‌ها محو نشود. هر برگه جدا چاپ و بریده می‌شود. فونت «B Titr» باید روی همان کامپیوتر نصب باشد.</div><div class="row" style="margin-top:10px"><button class="btn" id="ls_ok">ذخیره</button><button class="btn sec" id="ls_c">انصراف</button></div>`);
 $('#ls_c',m).onclick=()=>m.close();$('#ls_ok',m).onclick=async()=>{const cfg={sh2:1,unit:toNum($('#ls_u',m).value)||10000000,title:$('#ls_t',m).value.trim()||C.title,sub:$('#ls_s',m).value.trim(),sh:Math.max(30,Math.min(200,toNum($('#ls_h',m).value)||50)),mw:Math.max(50,Math.min(78,toNum($('#ls_w',m).value)||70))};try{await metaSave('lt_cfg',cfg);LT.cfg=cfg;m.close();note('ذخیره شد ✓');render()}catch(e){note('خطا: '+err(e))}}}
function ltCheck(){const m=modal(`<h2>🔍 استعلام اصالت برگه</h2><div class="row">${input('lk_n','شمارهٔ برگه','','inputmode="numeric" data-nodate="1"')}${input('lk_c','کد امنیتی','','inputmode="numeric" data-nodate="1"')}</div><div id="lk_r" style="margin:10px 0;min-height:60px"></div><div class="row"><button class="btn" id="lk_g">استعلام</button><button class="btn sec" id="lk_x">بستن</button></div>`);
 $('#lk_x',m).onclick=()=>m.close();let cur=null;
 const go=()=>{const n=Math.floor(toNum($('#lk_n',m).value)||0),c=toEn($('#lk_c',m).value).replace(/\D/g,''),r=LT.rows.find(x=>+x.serial===n),el=$('#lk_r',m);cur=null;
  const box=(col,t,sub)=>el.innerHTML=`<div class="card" style="border:2px solid ${col};margin:0"><b style="color:${col};font-size:1.15em">${t}</b>${sub?'<div>'+sub+'</div>':''}</div>`;
  if(!n||!c)return box('#888','شمارهٔ برگه و کد را وارد کنید');
  if(!r)return box('#d23b2f','❌ چنین برگه‌ای ثبت نشده (جعلی)');
  if(String(r.code||'')!==c.padStart(6,'0'))return box('#d23b2f','❌ کد امنیتی اشتباه است (جعلی)');
  if(r.del)return box('#d23b2f','⛔ این برگه باطل شده است',esc(r.name||''));
  cur=r;const info=esc(r.name||'')+' — '+esc(faTxt(r.mobile||''))+'<br>ثبت: '+faTxt(r.jday||'')+' '+faTxt(r.jtime||'')+' · چاپ: '+fa(+r.printed||0)+' بار';
  if(r.used)return box('#e08a00','⚠ قبلاً استفاده شده است',info+(r.used_at?'<br>در: '+esc(faTxt(String(r.used_at).slice(0,16).replace('T',' '))):''));
  box('#16a05a','✅ برگه معتبر است',info+'<br><button class="btn sm" id="lk_u" style="margin-top:6px">ثبت «استفاده‌شد»</button>');
  const u=$('#lk_u',m);if(u)u.onclick=async()=>{try{const sv=await DB.save('lt_slips',{id:cur.id,used:true,used_at:new Date().toISOString()});Object.assign(cur,sv||{used:true});note('ثبت شد ✓');go()}catch(e){note('خطا: '+err(e))}}};
 $('#lk_g',m).onclick=go;$('#lk_c',m).onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();go()}}}
function ltEdit(g){const C=ltCfg(),unit=+C.unit||10000000,m=modal(`<h2>✏ ویرایش ثبت قرعه</h2><div class="row">${input('le_name','اسم و فامیل',g.name||'')}${input('le_mob','شمارهٔ موبایل',g.mobile||'','inputmode="tel" data-nodate="1"')}</div><div class="row">${moneyIn('le_a','مبلغ خرید (ریال)',g.amount||'')}</div><div class="hint" id="le_h">شمارهٔ برگه‌ها: ${ltRange(g)} (${fa(g.rows.length)} برگه) — شماره‌ها تغییر نمی‌کنند. اگر مبلغ را بیشتر کنید، می‌توانید برگهٔ اضافه هم صادر شود.</div><div class="row" style="margin-top:10px"><button class="btn" id="le_s">ذخیره</button><button class="btn sec" id="le_c">انصراف</button></div>`);
 $('#le_c',m).onclick=()=>m.close();$('#le_s',m).onclick=async()=>{const name=$('#le_name',m).value.trim(),mob=kcMob($('#le_mob',m).value),amt=toNum($('#le_a',m).value)||0;if(!name||!amt)return note('نام و مبلغ را وارد کنید');if(mob&&!kcOk(mob)&&!confirm('شمارهٔ موبایل معتبر به نظر نمی‌رسد. با همین ذخیره شود؟'))return;
  const need=Math.floor(amt/unit)-g.rows.length;let extra=0;if(need>0&&confirm('با این مبلغ '+fa(need)+' برگهٔ دیگر هم می‌شود. برگهٔ اضافه صادر شود؟'))extra=need;
  $('#le_s',m).disabled=true;try{const ids=g.rows.map(r=>r.id),patch={name,mobile:mob||null,amount:amt,updated_at:new Date().toISOString()};
   for(let i=0;i<ids.length;i+=50)await sb('/rest/v1/lt_slips?id=in.('+ids.slice(i,i+50).join(',')+')',{method:'PATCH',auth:true,body:patch,prefer:'return=minimal'});g.rows.forEach(r=>Object.assign(r,patch));
   let ns=[];if(extra)ns=await ltCreate({name,mobile:mob,amount:amt,n:Math.min(extra,200),grp:g.rows[0].grp||String(g.k)});else kcSave(name,mob);
   m.close();render();if(ns.length){note('✓ '+fa(ns.length)+' برگهٔ اضافه ثبت شد',4000);ltPrint(ns)}else note('ذخیره شد ✓ (برای چاپ مجدد، دکمهٔ چاپ را بزنید — با علامت المثنی)',5000)}catch(e){$('#le_s',m).disabled=false;note('خطا: '+err(e),6000)}}}
function bindLt(){
 const rt=$('#ltRetry');if(rt)rt.onclick=()=>{LT.failed=null;render()};if(!LT.loaded||!$('#ltAdd'))return;const F=LT.f;
 $('#ltAdd').onclick=ltAdd;$('#ltCfg').onclick=ltSettings;$('#ltChk').onclick=ltCheck;$('#ltGift').onclick=giftModal;$('#ltDay').onchange=e=>{F.day=e.target.value;render()};$('#ltQ').onchange=e=>{F.q=e.target.value;render()};
 const grp=k=>ltGF().find(g=>String(g.k)===String(k));
 $$('[data-gs]').forEach(c=>c.onchange=()=>{c.checked?LT.sel.add(c.dataset.gs):LT.sel.delete(c.dataset.gs);render()});
 $('#ltAll').onchange=e=>{ltGF().forEach(g=>e.target.checked?LT.sel.add(String(g.k)):LT.sel.delete(String(g.k)));render()};
 $$('[data-gp]').forEach(b=>b.onclick=()=>ltPrint(grp(b.dataset.gp).rows));
 $$('[data-ge]').forEach(b=>b.onclick=()=>ltEdit(grp(b.dataset.ge)));
 $$('[data-gd]').forEach(b=>b.onclick=async()=>{const g=grp(b.dataset.gd);if(!g||!confirm('ثبت «'+g.name+'» ('+fa(g.rows.length)+' برگه، شمارهٔ '+ltRange(g)+') حذف شود؟'))return;try{const ids=g.rows.map(r=>r.id);for(let i=0;i<ids.length;i+=50)await sb('/rest/v1/lt_slips?id=in.('+ids.slice(i,i+50).join(',')+')',{method:'PATCH',auth:true,body:{del:true,updated_at:new Date().toISOString()},prefer:'return=minimal'});g.rows.forEach(r=>r.del=true);LT.sel.delete(String(g.k));render()}catch(e){note('خطا: '+err(e))}});
 const selRows=f=>ltGF().filter(f).sort((a,b)=>a.s1-b.s1).flatMap(g=>g.rows);
 $('#ltPrintSel').onclick=()=>ltPrint(selRows(g=>LT.sel.has(String(g.k))));
 $('#ltPrintNew').onclick=()=>ltPrint(ltGF().sort((a,b)=>a.s1-b.s1).flatMap(g=>g.rows.filter(r=>!r.printed)));
 const reg=ltRegMap(),asc=()=>ltGF().sort((a,b)=>a.s1-b.s1);
 $('#ltTbl').onclick=()=>kbWin('جدول قرعه‌کشی','@page{size:A4;margin:10mm}body{padding:6px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #444;padding:5px;text-align:center;font-size:12px}th{background:#ddd}h2{font-size:15px;text-align:center}',`<h2>جدول قرعه‌کشی${F.day?' — '+faTxt(F.day):''}</h2><table><tr><th>شمارهٔ ثبت</th><th>نام</th><th>موبایل</th><th>مبلغ خرید (ریال)</th><th>تعداد برگه</th><th>شمارهٔ برگه‌ها</th><th>تاریخ</th></tr>${asc().map(g=>`<tr><td>${fa(reg.get(g.k)||'')}</td><td>${esc(g.name||'')}</td><td>${esc(faTxt(g.mobile||''))}</td><td>${fa(g.amount)}</td><td>${fa(g.rows.length)}</td><td>${ltRange(g)}</td><td>${faTxt(g.jday||'')} ${faTxt(g.jtime||'')}</td></tr>`).join('')}</table>`);
 $('#ltX').onclick=()=>xfDlBlob('قرعه-کشی'+(F.day?'-'+F.day.replace(/\//g,'-'):'')+'.xlsx',buildXlsx([{name:'ثبت‌ها',rows:[['شمارهٔ ثبت','نام','موبایل','مبلغ خرید (ریال)','تعداد برگه','از شمارهٔ برگه','تا شمارهٔ برگه','تاریخ','ساعت']].concat(asc().map(g=>[reg.get(g.k),g.name,g.mobile||'',g.amount,g.rows.length,g.s1,g.s2,g.jday,g.jtime]))},{name:'برگه‌ها',rows:[['شمارهٔ برگه','کد امنیتی','شمارهٔ ثبت','نام','موبایل','تاریخ','ساعت']].concat(asc().flatMap(g=>g.rows.map(r=>[r.serial,r.code||'',reg.get(g.k),r.name,r.mobile||'',r.jday,r.jtime])))}]))}

/* ================= مشتریان و گزارش قرعه‌کشی (مرجع: موبایل) ================= */
function kcReport(){const M=new Map();
 LT.rows.filter(r=>!r.del).forEach(r=>{const k=r.mobile||('ن:'+r.name);const o=M.get(k)||{mobile:r.mobile||'',name:r.name,slips:0,grps:new Set(),buy:0,last:'',nums:[]};o.slips++;const g=r.grp||r.id;if(!o.grps.has(g)){o.grps.add(g);o.buy+=+r.amount||0}if((r.jday||'')>o.last)o.last=r.jday;o.nums.push(r.serial);M.set(k,o)});
 KC.rows.forEach(c=>{if(c.mobile&&!M.has(c.mobile))M.set(c.mobile,{mobile:c.mobile,name:c.name,slips:0,grps:new Set(),buy:0,last:'',nums:[]});else if(c.mobile){const o=M.get(c.mobile);o.name=c.name}});
 return [...M.values()]}
function viewCust(){
 if(!LT.loaded){ltEnsure();return '<p class="muted">در حال بارگذاری…</p>'}
 if(LT.failed)return `<div class="card"><p>${esc(LT.failed)}</p><button class="btn block" id="ltRetry">تلاش دوباره</button></div>`;
 if(!KC.loaded){kcLoad().then(()=>render()).catch(e=>{KC.loaded=true;note('خطا: '+err(e))});return '<p class="muted">در حال بارگذاری مشتریان…</p>'}
 if(!POS.loaded&&!POS.loading&&!POS.failed)posEnsure();const PM=posByMobile();const q=norm(KC.q||'');const L=kcReport().filter(o=>!q||norm(o.name+o.mobile).includes(q)).sort((a,b)=>b.buy-a.buy||b.slips-a.slips);
 const tot=L.reduce((s,o)=>({slips:s.slips+o.slips,buy:s.buy+o.buy}),{slips:0,buy:0});
 return `<div class="card"><div class="row"><button class="btn" id="kcAdd">＋ مشتری جدید</button><button class="btn sec sm" id="kcImp">⬆ ورود از اکسل / CSV</button><button class="btn sec sm" id="kcX">⬇ خروجی اکسل</button><button class="btn sec sm" id="kcP">🖨 چاپ گزارش</button></div>
 <div class="fld"><input id="kcQ" placeholder="جستجوی نام یا موبایل…" value="${esc(KC.q||'')}"></div><div class="hint">${fa(KC.rows.length)} مشتری در دیتابیس · شمارهٔ موبایل مرجع است؛ نامی که هنگام ثبت فیش یا قرعه اصلاح شود، در دیتابیس هم اصلاح می‌شود.</div></div>
 <div class="card"><h3 style="margin:0 0 6px">گزارش برگه‌های قرعه به تفکیک مشتری</h3><div class="hint">جمع: ${fa(tot.slips)} برگه · ${fa(tot.buy)} ریال خرید</div><div class="scroll"><table style="min-width:0"><tr><th>نام</th><th>موبایل</th><th>تعداد برگه</th><th>جمع خرید قرعه (ریال)</th><th>تعداد فاکتور</th><th>جمع خرید فاکتورها (ریال)</th><th>آخرین ثبت</th><th>شمارهٔ برگه‌ها</th><th></th></tr>${L.slice(0,500).map(o=>{const pa=PM.get(o.mobile)||{n:0,pay:0};return `<tr><td style="text-align:right"><a href="#" data-cp="${esc(o.mobile)}" style="text-decoration:none"><b>${esc(o.name||'')}</b></a></td><td style="direction:ltr"><a href="#" data-cp="${esc(o.mobile)}" style="text-decoration:none">${esc(faTxt(o.mobile))}</a></td><td><b>${fa(o.slips)}</b></td><td>${fa(o.buy)}</td><td>${fa(pa.n)}</td><td>${fa(pa.pay)}</td><td>${faTxt(o.last||'')}</td><td style="text-align:right;font-size:.85em">${esc(faTxt(o.nums.slice(0,12).join('، ')))}${o.nums.length>12?'…':''}</td><td>${o.mobile?`<button class="btn sec sm" data-ce="${esc(o.mobile)}">ویرایش</button>`:''}</td></tr>`}).join('')||'<tr><td colspan="9" class="muted">مشتری‌ای نیست</td></tr>'}</table></div></div>`}
function kcForm(c){const isNew=!c;c=c||{name:'',mobile:''};const m=modal(`<h2>${isNew?'مشتری جدید':'ویرایش مشتری'}</h2><div class="row">${input('cu_m','شمارهٔ موبایل',c.mobile,'inputmode="tel" data-nodate="1"')}${input('cu_n','نام و نام خانوادگی',c.name)}</div><div class="row" style="margin-top:10px"><button class="btn" id="cu_s">ذخیره</button><button class="btn sec" id="cu_c">انصراف</button></div>`);
 $('#cu_c',m).onclick=()=>m.close();$('#cu_s',m).onclick=async()=>{const mob=kcMob($('#cu_m',m).value),name=$('#cu_n',m).value.trim();if(!kcOk(mob))return note('شمارهٔ موبایل معتبر نیست (۰۹…)');if(!name)return note('نام را وارد کنید');
  try{const ex=KC.map.get(mob);if(isNew&&ex&&!confirm('این شماره قبلاً با نام «'+ex.name+'» ثبت شده؛ نام اصلاح شود؟'))return;
   if(isNew&&!ex){const sv=await DB.save('kb_customers',{name,mobile:mob});KC.rows.push(sv)}else{const t=isNew?ex:c;const sv=await DB.save('kb_customers',{id:t.id,name,mobile:mob});Object.assign(t,sv||{name,mobile:mob})}
   kcIdx();m.close();render()}catch(e){note('خطا: '+err(e),5000)}}}
function kcImport(){const f=document.createElement('input');f.type='file';f.accept='.xlsx,.xlsm,.csv,.tsv,.txt';
 f.onchange=async()=>{try{const file=f.files[0];if(!file)return;const t=await readTable(file);
  const gi=re=>t.headers.findIndex(h=>re.test(h));let ni=gi(/نام|name|فامیل/i),mi=gi(/موبایل|تلفن|تماس|mobile|phone|شماره/i);
  const m=modal(`<h2>ورود مشتریان از اکسل</h2><p class="muted">${fa(t.rows.length)} ردیف در «${esc(file.name)}». ستون‌ها را مشخص کنید:</p><div class="row"><div class="fld"><label>ستون نام</label><select id="ci_n">${t.headers.map((h,i)=>`<option value="${i}" ${i===ni?'selected':''}>${esc(h)}</option>`).join('')}</select></div><div class="fld"><label>ستون موبایل</label><select id="ci_m">${t.headers.map((h,i)=>`<option value="${i}" ${i===mi?'selected':''}>${esc(h)}</option>`).join('')}</select></div></div><div class="hint">شمارهٔ تکراری، نامش اصلاح می‌شود (موبایل مرجع است).</div><div class="row" style="margin-top:10px"><button class="btn" id="ci_s">ورود</button><button class="btn sec" id="ci_c">انصراف</button></div>`);
  $('#ci_c',m).onclick=()=>m.close();$('#ci_s',m).onclick=async()=>{const n=+$('#ci_n',m).value,mm=+$('#ci_m',m).value;const mp=new Map();let bad=0;
   t.rows.forEach(r=>{const mob=kcMob(r[mm]),name=String(r[n]==null?'':r[n]).trim();if(!kcOk(mob)||!name){bad++;return}mp.set(mob,name)});
   const arr=[...mp].map(([mobile,name])=>({mobile,name,updated_at:new Date().toISOString()}));
   try{for(let i=0;i<arr.length;i+=200)await sb('/rest/v1/kb_customers?on_conflict=mobile',{method:'POST',auth:true,body:arr.slice(i,i+200),prefer:'resolution=merge-duplicates,return=minimal'});
    KC.loaded=false;await kcLoad();m.close();note(fa(arr.length)+' مشتری وارد شد'+(bad?' ('+fa(bad)+' ردیف نامعتبر رد شد)':''),5000);render()}catch(e){note('خطا: '+err(e),6000)}}}catch(e){note('خطا: '+err(e))}};f.click()}
function bindCust(){
 const rt=$('#ltRetry');if(rt)rt.onclick=()=>{LT.failed=null;render()};if(!$('#kcAdd'))return;
 $('#kcAdd').onclick=()=>kcForm();$$('[data-cp]').forEach(b=>b.onclick=e=>{e.preventDefault();posCust(b.dataset.cp)});$('#kcImp').onclick=kcImport;$('#kcQ').onchange=e=>{KC.q=e.target.value;render()};
 $$('[data-ce]').forEach(b=>b.onclick=()=>{const c=KC.map.get(b.dataset.ce);c?kcForm(c):kcForm({name:(kcReport().find(o=>o.mobile===b.dataset.ce)||{}).name||'',mobile:b.dataset.ce,_new:1})});
 const rep=()=>kcReport().sort((a,b)=>b.buy-a.buy);
 $('#kcX').onclick=()=>xfDlBlob('مشتریان-قرعه-کشی.xlsx',buildXlsx([{name:'مشتریان',rows:[['نام','موبایل','تعداد برگه','جمع خرید قرعه (ریال)','تعداد فاکتور','جمع خرید فاکتورها (ریال)','آخرین ثبت','شمارهٔ برگه‌ها']].concat(rep().map(o=>{const pa=posByMobile().get(o.mobile)||{n:0,pay:0};return [o.name,o.mobile,o.slips,o.buy,pa.n,pa.pay,o.last,o.nums.join(' ')]}))}]));
 $('#kcP').onclick=()=>kbWin('گزارش قرعه‌کشی','@page{size:A4;margin:10mm}body{padding:6px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #444;padding:5px;text-align:center;font-size:11px}th{background:#ddd}h2{font-size:15px;text-align:center}',`<h2>گزارش برگه‌های قرعه‌کشی به تفکیک مشتری</h2><table><tr><th>نام</th><th>موبایل</th><th>تعداد برگه</th><th>جمع خرید (ریال)</th><th>شمارهٔ برگه‌ها</th></tr>${rep().filter(o=>o.slips).map(o=>`<tr><td>${esc(o.name||'')}</td><td>${esc(faTxt(o.mobile))}</td><td>${fa(o.slips)}</td><td>${fa(o.buy)}</td><td style="text-align:right">${esc(faTxt(o.nums.join('، ')))}</td></tr>`).join('')}</table>`)}

/* ================= برنامهٔ هفتگی و شیفت‌بندی ================= */
const SH={loaded:false,loading:false,failed:null,cfg:null,weeks:{},wk:null};
const shCfgDef=()=>({people:{},cols:[],presets:['10-15','14-22','10-22','9-17']});
const shCfg=()=>{const d=shCfgDef(),c=SH.cfg||{};return{people:Object.assign({},c.people||{}),cols:Array.isArray(c.cols)?c.cols.slice():[],presets:Array.isArray(c.presets)&&c.presets.length?c.presets:d.presets}};
const shPerm=(id,k)=>{const p=shCfg().people[id];return p&&p[k]!=null?!!p[k]:true};
async function shLoad(){const r=await sb('/rest/v1/ord_meta?key=like.shift*&select=*',{auth:true})||[];r.forEach(x=>{if(x.key==='shift_cfg')SH.cfg=x.value;else if(/^shift:/.test(x.key))SH.weeks[x.key.slice(6)]=(x.value&&x.value.cells)?x.value:{cells:{}}});SH.loaded=true}
function shEnsure(){if(SH.loaded||SH.loading||SH.failed)return;SH.loading=true;shLoad().then(()=>{SH.loading=false;render()}).catch(e=>{SH.loading=false;SH.failed=err(e);render()})}
const shSat=o=>{const w=JC.wdJs(o.y,o.m,o.d);return j2d(o.y,o.m,o.d)-((w+1)%7)};   /* شمارهٔ روز شنبهٔ همان هفته */
function shParse(txt){const t=toEn(txt||'').replace(/[–—‑]/g,'-').replace(/\s*(تا|الی|to)\s*/gi,'-');const re=/(\d{1,2})(?::(\d{2}))?\s*-\s*(\d{1,2})(?::(\d{2}))?/g;const rg=[];let m;
 while((m=re.exec(t))){const a=(+m[1])*60+(+(m[2]||0));let b=(+m[3])*60+(+(m[4]||0));if(+m[1]>24||+m[3]>24)continue;if(b<=a)b+=1440;rg.push([a,b])}
 const rest=t.replace(re,' ').replace(/[،,;\/\\|]|(^|\s)و(\s|$)/g,' ').replace(/\s+/g,' ').trim();return{rg,rest}}
const shHM=n=>{n=n%1440;const h=Math.floor(n/60),m=n%60;return m?h+':'+pad(m):String(h)};
function shNorm(txt){const p=shParse(txt);const a=p.rg.map(([x,y])=>shHM(x)+'-'+shHM(y)).join('، ');return (a+(a&&p.rest?' ':'')+p.rest).trim()}
const shShow=s=>faTxt(String(s||'').replace(/-/g,'–'));
const shMin=txt=>shParse(txt).rg.reduce((s,[a,b])=>s+(b-a),0);
const shHrs=min=>min?faTxt((Math.round(min/6)/10).toString().replace('.',',')):'—';
const shWeek=()=>{const k=SH.wk;const t=todayJ();const sat=k==null?shSat(t):k;SH.wk=sat;return{sat,key:String(keyOf(d2j(sat))),days:[...Array(7)].map((_,i)=>{const d=d2j(sat+i);return{i,d,wd:JC.WD[JC.wdJs(d.y,d.m,d.d)],hol:JC.holiday(d.y,d.m,d.d)||(JC.isFriday(d.y,d.m,d.d)?'جمعه':'')}})}};
function viewShift(){
 if(SH.failed)return `<div class="card"><p>${esc(SH.failed)}</p><button class="btn block" id="shRetry">تلاش دوباره</button></div>`;
 if(!S.hrLoaded){if(S.hrFailed)return `<div class="card"><p>${esc(S.hrFailed)}</p></div>`;ensureHr();return '<p class="muted">در حال بارگذاری…</p>'}
 if(!SH.loaded){shEnsure();return '<p class="muted">در حال بارگذاری…</p>'}
 const W=shWeek(),cells=(SH.weeks[W.key]||{cells:{}}).cells,all=activePeople(),C=shCfg(),ppl=C.cols.map(id=>all.find(p=>String(p.id)===String(id))).filter(Boolean),rest=all.filter(p=>!C.cols.some(id=>String(id)===String(p.id)));
 const head=`<tr><th style="position:sticky;right:0;min-width:84px">روز / تاریخ</th>${ppl.map((p,i)=>`<th>${esc(p.name)}<div style="white-space:nowrap"><button class="btn sec sm" style="padding:0 6px" data-mv="${esc(p.id)}|-1" ${i?'':'disabled'}>›</button><button class="btn red sm" style="padding:0 6px" data-rm="${esc(p.id)}">✕</button><button class="btn sec sm" style="padding:0 6px" data-mv="${esc(p.id)}|1" ${i<ppl.length-1?'':'disabled'}>‹</button></div></th>`).join('')}</tr>`;
 const body=W.days.map(x=>`<tr style="${x.hol?'background:rgba(220,0,0,.07)':''}"><td style="text-align:right;position:sticky;right:0;background:var(--card,#fff);min-width:84px;max-width:110px"><b>${x.wd}</b><div class="hint" style="margin:0;white-space:normal">${faTxt(fmtD(x.d))}${x.hol?' · '+esc(x.hol):''}</div></td>${ppl.map(p=>{const k=p.id+'|'+x.i,ed=shPerm(p.id,'edit');return `<td><input class="shc" data-c="${esc(k)}" list="shdl" value="${esc(shShow(cells[k]||''))}" ${ed?'':'disabled'} style="min-width:74px;width:74px;padding:6px 2px;text-align:center;font-size:13px"></td>`}).join('')}</tr>`).join('');
 const foot=`<tr style="font-weight:700"><td>جمع ساعت</td>${ppl.map(p=>`<td data-tot="${esc(p.id)}">${shHrs(W.days.reduce((s,x)=>s+shMin(cells[p.id+'|'+x.i]),0))}</td>`).join('')}</tr>`;
 const a=W.days[0].d,b=W.days[6].d;
 const perm=ppl.map(p=>`<tr><td style="text-align:right"><b>${esc(p.name)}</b></td>${[['edit'],['out']].map(([k])=>`<td><input type="checkbox" data-pm="${esc(p.id)}|${k}" ${shPerm(p.id,k)?'checked':''}></td>`).join('')}</tr>`).join('');
 return `<div class="card"><div class="row"><div class="fld"><label for="shAddSel">افزودن ستون (نفر)</label><select id="shAddSel"><option value="">— انتخاب از لیست نفرات —</option>${rest.map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</select></div><button class="btn sm" id="shAdd">＋ افزودن</button></div>${ppl.length?'':'<p class="muted">هنوز ستونی اضافه نشده؛ نفرات را از بالا انتخاب کنید.</p>'}<div class="row" style="justify-content:space-between"><div class="chips"><button class="chip" id="shPrev">‹ هفتهٔ قبل</button><button class="chip" id="shNow">این هفته</button><button class="chip" id="shNext">هفتهٔ بعد ›</button></div><b>${faTxt(fmtD(a))} تا ${faTxt(fmtD(b))}</b></div>
 <div class="hint">در هر خانه بازهٔ ساعت بنویسید، مثلاً <b>۱۰ تا ۱۵</b> یا <b>10-15</b>؛ برای چند شیفت با «،» یا «و» جدا کنید: <b>۱۰-۱۵ و ۱۸-۲۲</b>. خانهٔ خالی یعنی استراحت. متن دیگر (مثل «مرخصی») هم ثبت می‌شود. ذخیره خودکار است.</div>
 <div class="scroll"><table style="min-width:0">${head}${body}${foot}</table></div><datalist id="shdl">${C.presets.map(x=>`<option value="${esc(shShow(x))}">`).join('')}</datalist>
 <div class="row" style="margin-top:8px"><button class="btn sec sm" id="shCopy">📋 کپی از هفتهٔ قبل</button><button class="btn sec sm" id="shClr">🗑 پاک‌کردن هفته</button><button class="btn sm" id="shPrint">🖨 چاپ</button><button class="btn sec sm" id="shX">⬇ اکسل</button><button class="btn sec sm" id="shMsg">✉ پیام هر نفر</button></div></div>
 <details class="card"><summary><b>🔐 دسترسی‌ها و تنظیمات</b></summary><div class="hint">ستون‌ها را از نوار بالای جدول به ترتیب اضافه کنید (با ‹ › جابه‌جا و با ✕ حذف می‌شوند). برای هر نفر: «قابل ویرایش» = خانه‌هایش قابل تغییر باشد (قفل با برداشتن تیک) · «چاپ و پیام» = در چاپ، اکسل و پیام‌ها بیاید.</div>
 <div class="scroll"><table style="min-width:0"><tr><th>نفر</th><th>قابل ویرایش</th><th>چاپ و پیام</th></tr>${perm}</table></div>
 <div class="fld"><label>پیشنهادهای سریع ساعت (هر مورد در یک خط)</label><textarea id="shPre" rows="3">${esc(C.presets.join('\n'))}</textarea></div><button class="btn sm" id="shPreS">ذخیرهٔ پیشنهادها</button></details>`}
async function shSaveWeek(){const W=shWeek();await metaSave('shift:'+W.key,SH.weeks[W.key]||{cells:{}})}
async function shSaveCfg(){await metaSave('shift_cfg',SH.cfg||shCfgDef())}
function shTable(out){const W=shWeek(),cells=(SH.weeks[W.key]||{cells:{}}).cells;const all=activePeople(),ppl=shCfg().cols.map(id=>all.find(p=>String(p.id)===String(id))).filter(p=>p&&(!out||shPerm(p.id,'out')));return{W,ppl,cells,rows:W.days.map(x=>[x.wd+' '+fmtD(x.d)+(x.hol?' ('+x.hol+')':'')].concat(ppl.map(p=>shNorm(cells[p.id+'|'+x.i]||''))))}}
function bindShift(){
 const rt=$('#shRetry');if(rt)rt.onclick=()=>{SH.failed=null;render()};if(!SH.loaded||!$('#shPrev'))return;
 const mv=k=>{SH.wk=shWeek().sat+k;render()};$('#shPrev').onclick=()=>mv(-7);$('#shNext').onclick=()=>mv(7);$('#shNow').onclick=()=>{SH.wk=null;render()};
 $$('.shc').forEach(inp=>inp.onchange=async()=>{const W=shWeek();const wk=SH.weeks[W.key]=SH.weeks[W.key]||{cells:{}};const v=shNorm(inp.value);if(v)wk.cells[inp.dataset.c]=v;else delete wk.cells[inp.dataset.c];inp.value=shShow(v);
  const pid=inp.dataset.c.split('|')[0],tot=$$('[data-tot]').find(x=>x.dataset.tot===pid);if(tot)tot.textContent=shHrs(W.days.reduce((s,x)=>s+shMin(wk.cells[pid+'|'+x.i]),0));
  inp.style.outline='2px solid #e0a800';try{await shSaveWeek();inp.style.outline='2px solid #2b8a3e';setTimeout(()=>inp.style.outline='',900)}catch(e){inp.style.outline='2px solid #d00';note('ذخیره نشد: '+err(e))}});
 $('#shCopy').onclick=async()=>{const W=shWeek(),pw=SH.weeks[String(keyOf(d2j(W.sat-7)))];if(!pw||!Object.keys(pw.cells).length)return note('هفتهٔ قبل برنامه‌ای ندارد');const cur=SH.weeks[W.key];if(cur&&Object.keys(cur.cells).length&&!confirm('برنامهٔ این هفته جایگزین شود؟'))return;SH.weeks[W.key]={cells:Object.assign({},pw.cells)};try{await shSaveWeek();render()}catch(e){note('خطا: '+err(e))}};
 $('#shClr').onclick=async()=>{if(!confirm('برنامهٔ این هفته پاک شود؟'))return;const W=shWeek();SH.weeks[W.key]={cells:{}};try{await shSaveWeek();render()}catch(e){note('خطا: '+err(e))}};
 $('#shPrint').onclick=()=>{const T=shTable(true),a=T.W.days[0].d,b=T.W.days[6].d;kbWin('برنامه شیفت',`@page{size:A4 landscape;margin:10mm}body{padding:8px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #444;padding:8px 6px;text-align:center;font-size:13px}th{background:#eee}h2{font-size:16px;text-align:center}.s{background:#fdeaea}`,`<h2>برنامهٔ شیفت هفتگی افق پلاس — ${faTxt(fmtD(a))} تا ${faTxt(fmtD(b))}</h2><table><tr><th>روز / تاریخ</th>${T.ppl.map(p=>`<th>${esc(p.name)}</th>`).join('')}</tr>${T.W.days.map((x,i)=>`<tr class="${x.hol?'s':''}"><td><b>${x.wd}</b><br>${faTxt(fmtD(x.d))}${x.hol?'<br>'+esc(x.hol):''}</td>${T.ppl.map(p=>`<td>${esc(shShow(T.cells[p.id+'|'+i]||''))||'—'}</td>`).join('')}</tr>`).join('')}<tr><th>جمع ساعت</th>${T.ppl.map(p=>`<th>${shHrs(T.W.days.reduce((s,x)=>s+shMin(T.cells[p.id+'|'+x.i]),0))}</th>`).join('')}</tr></table>`)};
 $('#shX').onclick=()=>{const T=shTable(true);xfDlBlob('برنامه-شیفت-'+T.W.key+'.xlsx',buildXlsx([{name:'شیفت هفتگی',rows:[['روز / تاریخ'].concat(T.ppl.map(p=>p.name))].concat(T.rows)}]))};
 $('#shMsg').onclick=()=>{const T=shTable(true),a=T.W.days[0].d,b=T.W.days[6].d;
  const msgs=T.ppl.map(p=>{const L=T.W.days.map((x,i)=>{const v=shNorm(T.cells[p.id+'|'+i]||'');return v?x.wd+' '+faTxt(fmtD(x.d))+': '+shShow(v):''}).filter(Boolean);return{p,t:`سلام ${p.name}\nبرنامهٔ شیفت هفتهٔ ${faTxt(fmtD(a))} تا ${faTxt(fmtD(b))}:\n${L.join('\n')||'این هفته شیفتی ثبت نشده'}`}});
  const m=modal(`<h2>پیام هر نفر</h2>${msgs.map((x,i)=>`<div class="card"><b>${esc(x.p.name)}</b><pre style="white-space:pre-wrap;margin:6px 0">${esc(x.t)}</pre><button class="btn sm" data-cp="${i}">کپی</button></div>`).join('')||'<p class="muted">کسی انتخاب نشده</p>'}<button class="btn sec" id="ms_c">بستن</button>`);
  $('#ms_c',m).onclick=()=>m.close();$$('[data-cp]',m).forEach(b=>b.onclick=()=>{const t=msgs[+b.dataset.cp].t;(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>note('کپی شد ✓'),()=>{const ta=document.createElement('textarea');ta.value=t;document.body.appendChild(ta);ta.select();try{document.execCommand('copy');note('کپی شد ✓')}catch(e){}ta.remove()})})};
 $('#shAdd').onclick=async()=>{const v=$('#shAddSel').value;if(!v)return note('یک نفر را انتخاب کنید');const cfg=shCfg();cfg.cols.push(v);SH.cfg=cfg;try{await shSaveCfg();render()}catch(e){note('خطا: '+err(e))}};
 $$('[data-rm]').forEach(b=>b.onclick=async()=>{const cfg=shCfg();cfg.cols=cfg.cols.filter(x=>String(x)!==b.dataset.rm);SH.cfg=cfg;try{await shSaveCfg();render()}catch(e){note('خطا: '+err(e))}});
 $$('[data-mv]').forEach(b=>b.onclick=async()=>{const [id,d]=b.dataset.mv.split('|');const cfg=shCfg(),i=cfg.cols.findIndex(x=>String(x)===id),j=i+(+d);if(i<0||j<0||j>=cfg.cols.length)return;[cfg.cols[i],cfg.cols[j]]=[cfg.cols[j],cfg.cols[i]];SH.cfg=cfg;try{await shSaveCfg();render()}catch(e){note('خطا: '+err(e))}});
 $$('[data-pm]').forEach(c=>c.onchange=async()=>{const [id,k]=c.dataset.pm.split('|');const cfg=shCfg();cfg.people[id]=Object.assign({},cfg.people[id]||{},{[k]:c.checked});SH.cfg=cfg;try{await shSaveCfg();render()}catch(e){note('خطا: '+err(e))}});
 $('#shPreS').onclick=async()=>{const cfg=shCfg();cfg.presets=$('#shPre').value.split('\n').map(x=>shNorm(x)||x.trim()).filter(Boolean);SH.cfg=cfg;try{await shSaveCfg();note('ذخیره شد ✓');render()}catch(e){note('خطا: '+err(e))}}}
/* ================= فاکتورهای فروشگاه (ورود از اکسل صندوق: اسناد + اقلام) ================= */
const POS={loaded:false,loading:false,failed:null,rows:[],q:'',f:'',t:'',noMob:false};
async function posLoad(){POS.rows=await DB.all('pos_invoices')||[];POS.loaded=true;kcLoad().catch(()=>{})}
function posEnsure(){if(POS.loaded||POS.loading||POS.failed)return;POS.loading=true;posLoad().then(()=>{POS.loading=false;render()}).catch(e=>{POS.loading=false;POS.failed=err(e);render()})}
const posNum=v=>v===''||v==null?0:(typeof v==='number'?v:(toNum(v)||0));
const posDT=v=>{const m=toEn(String(v||'')).match(/(\d{4}\/\d{1,2}\/\d{1,2})\s*-?\s*(\d{1,2}:\d{2})?/);return m?[m[1],m[2]||'']:['','']};
function posNameMap(){const M=new Map(),D=new Set();(KC.rows||[]).forEach(c=>{const k=norm(c.name||'');if(!k||!c.mobile)return;if(M.has(k)&&M.get(k)!==c.mobile)D.add(k);else M.set(k,c.mobile)});D.forEach(k=>M.delete(k));return M}
const posSum=L=>L.reduce((s,r)=>{s.n++;s.payable+=+r.payable||0;s.cash+=+r.cash||0;s.card+=+r.card||0;s.credit+=+r.credit||0;s.profit+=+r.profit||0;return s},{n:0,payable:0,cash:0,card:0,credit:0,profit:0});
const posFlt=()=>{const q=norm(POS.q||'');return POS.rows.filter(r=>(!POS.f||(r.jday||'')>=POS.f)&&(!POS.t||(r.jday||'')<=POS.t)&&(!POS.noMob||!r.mobile)&&(!q||norm((r.customer||'')+' '+(r.mobile||'')+' '+r.doc_no+' '+(r.inv_no||'')).includes(q)))};
function posByMobile(){const M=new Map();POS.rows.forEach(r=>{if(!r.mobile)return;const o=M.get(r.mobile)||{n:0,pay:0,last:''};o.n++;o.pay+=+r.payable||0;if((r.jday||'')>o.last)o.last=r.jday;M.set(r.mobile,o)});return M}
function viewPos(){
 if(POS.failed)return `<div class="card"><p>${esc(POS.failed)}</p><p class="muted">فایل <b>all-in-one-4.sql</b> را (دوباره) در Supabase اجرا کنید؛ سپس تلاش دوباره.</p><button class="btn block" id="posRetry">تلاش دوباره</button></div>`;
 if(!POS.loaded){posEnsure();return '<p class="muted">در حال بارگذاری…</p>'}
 const L=posFlt().sort((a,b)=>(b.jday||'').localeCompare(a.jday||'')||(b.jtime||'').localeCompare(a.jtime||'')||b.doc_no-a.doc_no),S0=posSum(L);
 const kpi=(t,v)=>`<div class="card" style="flex:1;min-width:130px"><div class="hint" style="margin:0">${t}</div><div style="font-weight:700">${v}</div></div>`;
 return `<div class="card"><div class="row"><button class="btn" id="posImp">⬆ ورود اکسل (اسناد یا اقلام)</button><button class="btn sec sm" id="posRelink">🔗 اتصال خودکار موبایل با نام مشتری</button><button class="btn sec sm" id="posX">⬇ خروجی اکسل</button></div>
 <div class="hint">هر دو فایل صندوق (فایل «اسناد» با ستون شماره سند و فایل «اقلام» با ستون کد کالا) را می‌توانید یکجا انتخاب کنید؛ نوع فایل خودکار تشخیص داده می‌شود و با «شماره سند» به هم وصل می‌شوند. ورود دوباره، همان سند را به‌روز می‌کند.</div>
 <div class="row"><div class="fld"><label>از تاریخ</label><input id="posF" value="${esc(POS.f)}" inputmode="numeric" placeholder="۱۴۰۵/۰۱/۰۱"></div><div class="fld"><label>تا تاریخ</label><input id="posT" value="${esc(POS.t)}" inputmode="numeric"></div><div class="fld" style="flex:2"><label>جستجو</label><input id="posQ" placeholder="نام، موبایل، شمارهٔ سند یا فاکتور" value="${esc(POS.q)}"></div></div>
 <label class="muted"><input type="checkbox" id="posNM" ${POS.noMob?'checked':''}> فقط فاکتورهای بدون موبایل مشتری</label></div>
 <div class="row">${kpi('تعداد فاکتور',fa(S0.n))}${kpi('جمع قابل پرداخت',fa(S0.payable))}${kpi('نقدی',fa(S0.cash))}${kpi('کارت',fa(S0.card))}${kpi('اعتباری',fa(S0.credit))}${kpi('سود',fa(S0.profit))}</div>
 <div class="card"><div class="scroll"><table style="min-width:0"><tr><th>سند</th><th>فاکتور</th><th>تاریخ / ساعت</th><th>مشتری</th><th>نقدی</th><th>کارت</th><th>اعتباری</th><th>قابل پرداخت</th><th>سود</th><th>عملیات</th></tr>${L.slice(0,400).map(r=>`<tr><td>${fa(r.doc_no)}</td><td>${fa(r.inv_no||'')}</td><td style="white-space:nowrap">${faTxt(r.jday||'')}<div class="hint" style="margin:0">${faTxt(r.jtime||'')}</div></td><td style="text-align:right"><b>${esc(r.customer||'')}</b><div class="hint" style="margin:0;direction:ltr;text-align:right">${r.mobile?esc(faTxt(r.mobile)):'<span style="color:var(--bad)">بدون موبایل</span>'}</div></td><td>${r.cash?fa(r.cash):'—'}</td><td>${r.card?fa(r.card):'—'}</td><td>${r.credit?fa(r.credit):'—'}</td><td><b>${fa(r.payable)}</b></td><td>${fa(r.profit)}</td><td style="white-space:nowrap"><button class="btn sm" data-ps="${r.doc_no}">🧾 فاکتور</button> <button class="btn sec sm" data-pm="${r.doc_no}">📱 موبایل</button></td></tr>`).join('')||'<tr><td colspan="10" class="muted">فاکتوری وارد نشده؛ از «ورود اکسل» شروع کنید.</td></tr>'}</table></div>${L.length>400?'<div class="hint">۴۰۰ فاکتور اول نمایش داده شد؛ جستجو یا بازهٔ تاریخ را محدودتر کنید.</div>':''}</div>`}
async function posPost(tbl,rows,conf){for(let i=0;i<rows.length;i+=300)await sb('/rest/v1/'+tbl+(conf?'?on_conflict='+conf:''),{method:'POST',auth:true,body:rows.slice(i,i+300),prefer:(conf?'resolution=merge-duplicates,':'')+'return=minimal'})}
async function posImpHead(t,H){const ix=n=>H.indexOf(n),all=n=>H.map((h,i)=>h===n?i:-1).filter(i=>i>=0),g=(r,n)=>{const i=ix(n);return i>=0?r[i]:''};
 const old=new Map(POS.rows.map(r=>[r.doc_no,r])),nm=posNameMap(),arr=[];let bad=0,linked=0;const now=new Date().toISOString();
 t.rows.forEach(r=>{const doc=Math.round(posNum(g(r,'شماره سند')));if(!doc){bad++;return}
  const [d,tm]=posDT(g(r,'تاریخ ثبت')),cust=String(g(r,'مشتری')||'').trim(),ex=old.get(doc),mob=(ex&&ex.mobile)||nm.get(norm(cust))||null;if(mob)linked++;
  arr.push({doc_no:doc,inv_no:Math.round(posNum(g(r,'شماره فاکتور')))||null,jday:d,jtime:tm,customer:cust,mobile:mob,total:posNum(g(r,'مبلغ کل')),card:all('دریافت با کارت').reduce((s,i)=>s+posNum(r[i]),0),cash:posNum(g(r,'دریافت نقدی')),credit:posNum(g(r,'اعتباری')),bank:all('نام بانک').map(i=>String(r[i]||'').trim()).filter(Boolean).join('، ')||null,discount:Math.max(posNum(g(r,'جمع تخفیف')),posNum(g(r,'تخفیف روی فاکتور'))),vat:posNum(g(r,'جمع ارزش افزوده')),payable:posNum(g(r,'قابل پرداخت')),warehouse:String(g(r,'انبار')||'')||null,note:String(g(r,'توضیحات')||'')||null,register:String(g(r,'نام صندوق')||'').trim()||null,cashier:String(g(r,'کاربر')||'').trim()||null,finalized_at:String(g(r,'تاریخ قطعی شده')||'')||null,profit:posNum(g(r,'سود و زیان')),updated_at:now})});
 POSIMP.heads=POSIMP.heads.concat(arr.map(a=>({doc:a.doc_no,pay:a.payable,isNew:!old.has(a.doc_no)})));await posPost('pos_invoices',arr,'doc_no');const nn=arr.filter(a=>!old.has(a.doc_no)).length;return fa(arr.length)+' سند وارد شد ('+fa(nn)+' جدید، '+fa(arr.length-nn)+' تکراری/به‌روز؛ '+fa(linked)+' مورد با موبایل مشتری وصل شد'+(bad?'، '+fa(bad)+' ردیف نامعتبر':'')+')'}
async function posImpLines(t,H){const ix=n=>H.indexOf(n),g=(r,n)=>{const i=ix(n);return i>=0?r[i]:''};const arr=[],docs=new Set();let bad=0;
 t.rows.forEach(r=>{const doc=Math.round(posNum(g(r,'شماره سند')));const bc=String(g(r,'کد کالا')==null?'':g(r,'کد کالا')).trim();if(!doc||!bc){bad++;return}docs.add(doc);const [d,tm]=posDT(g(r,'تاریخ ثبت'));
  const fp=g(r,'سود نهایی');arr.push({doc_no:doc,inv_no:Math.round(posNum(g(r,'شماره فاکتور')))||null,customer:String(g(r,'مشتری')||'').trim(),barcode:bc,name:String(g(r,'نام کالا')||'').trim(),grp:String(g(r,'نام گروه')||'').trim()||null,qty:posNum(g(r,'مقدار')),unit_price:posNum(g(r,'قیمت واحد')),discount:posNum(g(r,'تخفیف')),vat:posNum(g(r,'ارزش افزوده')),total:posNum(g(r,'مبلغ کل')),avg_buy:posNum(g(r,'میانگین قیمت خرید')),profit:posNum(g(r,'سود و زیان')),final_profit:fp===true||/true|بله|1/i.test(String(fp)),stock:posNum(g(r,'انبار فروشگاه')),jday:d,jtime:tm})});
 const ids=[...docs];ids.forEach(d=>POSIMP.ldocs.add(d));for(let i=0;i<ids.length;i+=100)await sb('/rest/v1/pos_lines?doc_no=in.('+ids.slice(i,i+100).join(',')+')',{method:'DELETE',auth:true,prefer:'return=minimal'});
 await posPost('pos_lines',arr);const miss=ids.filter(d=>!POS.rows.some(r=>r.doc_no===d)).length;
 return fa(arr.length)+' قلم کالا برای '+fa(ids.length)+' سند وارد شد'+(miss?' — '+fa(miss)+' سند هنوز فایل «اسناد»ش وارد نشده':'')+(bad?' ('+fa(bad)+' ردیف نامعتبر)':'')}
function posImport(){const f=document.createElement('input');f.type='file';f.multiple=true;f.accept='.xlsx,.xlsm,.csv,.tsv';
 f.onchange=async()=>{const files=[...f.files];if(!files.length)return;POSIMP.heads=[];POSIMP.ldocs=new Set();note('در حال ورود…',3000);try{await kcLoad()}catch(e){}const rep=[];
  const tabs=[];for(const file of files){try{const t=await readTable(file);tabs.push({file,t,H:t.headers.map(h=>String(h||'').trim())})}catch(e){rep.push(file.name+': '+err(e))}}
  tabs.sort((a,b)=>(a.H.includes('کد کالا')?1:0)-(b.H.includes('کد کالا')?1:0));   /* اول اسناد، بعد اقلام */
  for(const x of tabs){try{if(x.H.includes('کد کالا'))rep.push('«'+x.file.name+'»: '+await posImpLines(x.t,x.H));else if(x.H.includes('شماره سند'))rep.push('«'+x.file.name+'»: '+await posImpHead(x.t,x.H));else rep.push('«'+x.file.name+'»: ستون‌های شناخته‌شده (شماره سند / کد کالا) پیدا نشد');POS.loaded=false;await posLoad()}catch(e){rep.push('«'+x.file.name+'»: خطا — '+err(e))}}
  render();const sm=await facImpSummary().catch(()=>[]);const m=modal(`<h2>نتیجهٔ ورود</h2>${sm.length?`<div class="card" style="margin:6px 0">${sm.map(x=>`<p style="margin:4px 0">${x}</p>`).join('')}</div>`:''}${rep.map(x=>`<p class="muted">${esc(x)}</p>`).join('')}<button class="btn" id="pr_c">باشه</button>`);$('#pr_c',m).onclick=()=>m.close()};f.click()}
async function posLines(doc){return await sb('/rest/v1/pos_lines?doc_no=eq.'+doc+'&select=*&order=id.asc',{auth:true})||[]}
async function posShowOld(doc){const r=POS.rows.find(x=>x.doc_no===doc);if(!r)return;let L;try{L=await posLines(doc)}catch(e){return note('خطا: '+err(e),5000)}
 const inv={inv_no:r.inv_no||r.doc_no,jday:r.jday,jtime:r.jtime,mobile:r.mobile||'',name:r.customer,discount:+r.discount||0,lines:L.map(x=>({n:x.name,q:+x.qty,p:+x.unit_price,t:+x.total}))};
 const m=modal(`<h2>فاکتور ${fa(r.inv_no||r.doc_no)} <span class="muted">· سند ${fa(r.doc_no)}</span></h2><div class="hint">${esc(r.customer||'')} ${r.mobile?'· '+esc(faTxt(r.mobile)):''} · ${faTxt(r.jday||'')} ${faTxt(r.jtime||'')} · صندوق: ${esc(r.register||'—')} · ${esc(r.cashier||'')}</div>
 <div class="scroll"><table style="min-width:0"><tr><th>کالا</th><th>مقدار</th><th>قیمت واحد</th><th>مبلغ</th></tr>${L.map(x=>`<tr><td style="text-align:right">${esc(x.name)}<div class="hint" style="margin:0;direction:ltr;text-align:right">${esc(x.barcode||'')}</div></td><td>${faTxt(x.qty)}</td><td>${fa(x.unit_price)}</td><td>${fa(x.total)}</td></tr>`).join('')||'<tr><td colspan="4" class="muted">اقلام این سند هنوز وارد نشده (فایل اقلام را وارد کنید)</td></tr>'}</table></div>
 <div class="hint">نقدی ${fa(r.cash)} · کارت ${fa(r.card)}${r.bank?' ('+esc(r.bank)+')':''} · اعتباری ${fa(r.credit)} · تخفیف ${fa(r.discount)} · ارزش افزوده ${fa(r.vat)} · <b>قابل پرداخت ${fa(r.payable)}</b></div>
 <div class="row" style="margin-top:8px"><button class="btn" id="ps_p">🖨 چاپ فاکتور</button><button class="btn sec" id="ps_x">بستن</button></div>`);
 $('#ps_x',m).onclick=()=>m.close();$('#ps_p',m).onclick=()=>kbWin('فاکتور '+inv.inv_no,INV_CSS,invHtml(inv,r.customer))}
async function posSetMobile(doc){const r=POS.rows.find(x=>x.doc_no===doc);if(!r)return;const v=prompt('شمارهٔ موبایل مشتری «'+(r.customer||'')+'»:',r.mobile||'');if(v==null)return;const mob=kcMob(v);if(mob&&!kcOk(mob))return note('شمارهٔ موبایل معتبر نیست');
 let all=false;if(mob&&r.customer&&POS.rows.some(x=>x.doc_no!==doc&&x.customer===r.customer&&x.mobile!==mob))all=confirm('همهٔ فاکتورهای دیگر «'+r.customer+'» هم به این شماره وصل شود؟');
 const ids=POS.rows.filter(x=>x.doc_no===doc||(all&&x.customer===r.customer)).map(x=>({doc_no:x.doc_no,mobile:mob||null}));
 try{await posPost('pos_invoices',ids,'doc_no');ids.forEach(o=>{const x=POS.rows.find(y=>y.doc_no===o.doc_no);if(x)x.mobile=o.mobile});if(mob&&r.customer)kcSave(r.customer,mob);note('ذخیره شد ✓');render()}catch(e){note('خطا: '+err(e),5000)}}
async function posRelink(){await kcLoad();const nm=posNameMap(),ids=POS.rows.filter(r=>!r.mobile&&nm.get(norm(r.customer||''))).map(r=>({doc_no:r.doc_no,mobile:nm.get(norm(r.customer))}));if(!ids.length)return note('موردی برای اتصال پیدا نشد (نام مشتری باید دقیقاً در دیتابیس مشتریان و یکتا باشد)',5000);
 try{await posPost('pos_invoices',ids,'doc_no');ids.forEach(o=>{const x=POS.rows.find(y=>y.doc_no===o.doc_no);if(x)x.mobile=o.mobile});note(fa(ids.length)+' فاکتور به موبایل مشتری وصل شد ✓',5000);render()}catch(e){note('خطا: '+err(e),5000)}}
function posCustOld(mobile){const c=KC.map.get(mobile)||{name:'',mobile},L=POS.rows.filter(r=>r.mobile===mobile).sort((a,b)=>(b.jday||'').localeCompare(a.jday||'')||(b.jtime||'').localeCompare(a.jtime||'')),S0=posSum(L);
 const m=modal(`<h2>${esc(c.name||'')} <span class="muted" style="direction:ltr;display:inline-block">${esc(faTxt(mobile))}</span></h2><div class="hint">${fa(S0.n)} فاکتور · جمع خرید <b>${fa(S0.payable)}</b> ریال · سود ${fa(S0.profit)}</div>
 <div class="scroll"><table style="min-width:0"><tr><th>فاکتور</th><th>تاریخ / ساعت</th><th>قابل پرداخت</th><th></th></tr>${L.map(r=>`<tr><td>${fa(r.inv_no||r.doc_no)}</td><td>${faTxt(r.jday||'')} ${faTxt(r.jtime||'')}</td><td>${fa(r.payable)}</td><td><button class="btn sm" data-ps="${r.doc_no}">🧾 مشاهده</button></td></tr>`).join('')||'<tr><td colspan="4" class="muted">فاکتوری برای این شماره ثبت نشده</td></tr>'}</table></div><div class="row" style="margin-top:8px"><button class="btn sec" id="pc_x">بستن</button></div>`);
 $('#pc_x',m).onclick=()=>m.close();$$('[data-ps]',m).forEach(b=>b.onclick=()=>posShow(+b.dataset.ps))}
function bindPos(){
 const rt=$('#posRetry');if(rt)rt.onclick=()=>{POS.failed=null;render()};if(!POS.loaded||!$('#posImp'))return;
 $('#posImp').onclick=posImport;$('#posRelink').onclick=posRelink;
 const rr=()=>{POS.f=toEn($('#posF').value.trim());POS.t=toEn($('#posT').value.trim());POS.q=$('#posQ').value;POS.noMob=$('#posNM').checked;render()};['#posF','#posT','#posQ','#posNM'].forEach(s=>$(s).onchange=rr);
 $$('[data-ps]').forEach(b=>b.onclick=()=>posShow(+b.dataset.ps));$$('[data-pm]').forEach(b=>b.onclick=()=>posSetMobile(+b.dataset.pm));
 $('#posX').onclick=()=>xfDlBlob('فاکتورهای-فروشگاه.xlsx',buildXlsx([{name:'فاکتورها',rows:[['سند','فاکتور','تاریخ','ساعت','مشتری','موبایل','نقدی','کارت','اعتباری','بانک','تخفیف','ارزش افزوده','قابل پرداخت','صندوق','کاربر','سود']].concat(posFlt().map(r=>[r.doc_no,r.inv_no,r.jday,r.jtime,r.customer,r.mobile,r.cash,r.card,r.credit,r.bank,r.discount,r.vat,r.payable,r.register,r.cashier,r.profit]))}]))}

/* ================= فاکتور مشتریان + ورود مشتری با موبایل و رمز ================= */
const INV={loaded:false,loading:false,failed:null,rows:[],acc:{},q:''};
const invCfg=()=>Object.assign({name:'افق پلاس کلاک',addr:'کرج، کلاک نو، ایستگاه شهرداری، ابتدای محمودی‌منش',tel:'09307991325',tel2:'02632317151',plabel:'قیمت افق کلاک',foot:'از خرید شما سپاسگزاریم.'},INV.cfg||{});
async function invLoad(){const [r,a,m]=await Promise.all([DB.all('cu_invoices'),sb('/rest/v1/cu_accounts?select=mobile,last_login,updated_at',{auth:true}),sb('/rest/v1/ord_meta?key=eq.inv_cfg&select=value',{auth:true})]);INV.rows=(r||[]).filter(x=>!x.del);INV.acc={};(a||[]).forEach(x=>INV.acc[x.mobile]=x);INV.cfg=(m&&m[0]&&m[0].value)||null;INV.loaded=true;kcLoad().catch(()=>{})}
function invEnsure(){if(INV.loaded||INV.loading||INV.failed)return;INV.loading=true;invLoad().then(()=>{INV.loading=false;render()}).catch(e=>{INV.loading=false;INV.failed=err(e);render()})}
const invCalc=i=>{const L=i.lines||[],sum=L.reduce((s,x)=>s+(+x.t||0),0),ds=+i.discount||0;return{sum,ds,pay:sum-ds,items:L.length}};
function invByCust(){const M=new Map();INV.rows.forEach(i=>{const o=M.get(i.mobile)||{mobile:i.mobile,name:i.name||'',n:0,pay:0,last:''};o.n++;o.pay+=invCalc(i).pay;if(!o.name&&i.name)o.name=i.name;if((i.jday||'')>o.last)o.last=i.jday;M.set(i.mobile,o)});
 M.forEach(o=>{const c=KC.map.get(o.mobile);if(c&&c.name)o.name=c.name});return[...M.values()]}
function viewInv(){
 if(INV.failed)return `<div class="card"><p>${esc(INV.failed)}</p><p class="muted">فایل <b>customer-portal.sql</b> را یک‌بار در Supabase (SQL Editor) اجرا کنید؛ سپس تلاش دوباره.</p><button class="btn block" id="invRetry">تلاش دوباره</button></div>`;
 if(!INV.loaded){invEnsure();return '<p class="muted">در حال بارگذاری…</p>'}
 const q=norm(INV.q||'');const L=invByCust().filter(o=>!q||norm(o.name+o.mobile).includes(q)).sort((a,b)=>(b.last||'').localeCompare(a.last||''));
 const link=location.origin+location.pathname.replace(/[^/]*$/,'')+'my.html';
 return `<div class="card"><div class="row"><button class="btn" id="invImp">⬆ ورود فاکتورها از اکسل</button><button class="btn sec sm" id="invSample">⬇ نمونهٔ اکسل</button><button class="btn sec sm" id="invAllPw">🔑 ساخت رمز برای همهٔ بدون رمز</button><button class="btn sec sm" id="invCfg">⚙ سربرگ فاکتور</button></div>
 <div class="hint">لینک ورود مشتریان: <b style="direction:ltr;display:inline-block">${esc(link)}</b> <button class="btn sec sm" id="invCopy">کپی لینک</button></div>
 <div class="fld"><input id="invQ" placeholder="جستجوی نام یا موبایل…" value="${esc(INV.q||'')}"></div></div>
 <div class="card"><div class="scroll"><table style="min-width:0"><tr><th>مشتری</th><th>موبایل</th><th>تعداد فاکتور</th><th>جمع (ریال)</th><th>آخرین فاکتور</th><th>دسترسی</th><th>عملیات</th></tr>${L.slice(0,500).map(o=>{const a=INV.acc[o.mobile];return `<tr><td style="text-align:right"><b>${esc(o.name||'')}</b></td><td style="direction:ltr">${esc(faTxt(o.mobile))}</td><td>${fa(o.n)}</td><td>${fa(o.pay)}</td><td>${faTxt(o.last||'')}</td><td>${a?'<span class="tag">فعال</span>'+(a.last_login?'<div class="hint" style="margin:0">آخرین ورود: '+esc(faTxt(String(a.last_login).slice(0,10)))+'</div>':''):'<span class="muted">رمز ندارد</span>'}</td><td style="white-space:nowrap"><button class="btn sm" data-iv="${esc(o.mobile)}">فاکتورها</button> <button class="btn sec sm" data-ipw="${esc(o.mobile)}">${a?'رمز جدید':'ساخت رمز'}</button></td></tr>`}).join('')||'<tr><td colspan="7" class="muted">فاکتوری وارد نشده؛ از «ورود فاکتورها از اکسل» شروع کنید.</td></tr>'}</table></div></div>`}
function invNewPw(){return String(Math.floor(100000+crypto.getRandomValues(new Uint32Array(1))[0]/4294967296*900000))}
async function invSetPw(mobile,pw){await sb('/rest/v1/rpc/cu_set_password',{method:'POST',auth:true,body:{p_mobile:mobile,p_pass:pw}});INV.acc[mobile]=Object.assign(INV.acc[mobile]||{mobile},{updated_at:new Date().toISOString()})}
function invMsg(name,mobile,pw){const link=location.origin+location.pathname.replace(/[^/]*$/,'')+'my.html';return `سلام ${name||''} عزیز\nبرای مشاهدهٔ فاکتورهای خرید خود از افق پلاس وارد این لینک شوید:\n${link}\nشمارهٔ موبایل: ${mobile}\nرمز: ${pw}`}
async function invPwModal(mobile,name){if(!confirm('برای '+(name||mobile)+' رمز جدید ساخته شود؟ (رمز قبلی از کار می‌افتد)'))return;const pw=invNewPw();
 try{await invSetPw(mobile,pw)}catch(e){return note('خطا: '+err(e),6000)}
 const txt=invMsg(name,mobile,pw);const m=modal(`<h2>رمز ساخته شد</h2><p class="muted">این رمز فقط همین‌جا نشان داده می‌شود؛ همین حالا برای مشتری بفرستید.</p><textarea id="ip_t" rows="6" readonly style="direction:rtl">${esc(txt)}</textarea><div class="row" style="margin-top:8px"><button class="btn" id="ip_c">کپی پیام</button><button class="btn sec" id="ip_x">بستن</button></div>`);
 $('#ip_c',m).onclick=()=>{navigator.clipboard.writeText(txt).then(()=>note('کپی شد ✓'),()=>{$('#ip_t',m).select();document.execCommand('copy');note('کپی شد ✓')})};$('#ip_x',m).onclick=()=>{m.close();render()}}
function invHtml(i,cust){const c=invCalc(i),hasCp=(i.lines||[]).some(x=>+x.cp),cfg=invCfg();
 const save=hasCp?(i.lines||[]).reduce((s,x)=>s+((+x.cp)?(+x.q||0)*(+x.cp):0),0)-c.sum+c.ds:0;
 return `<div class="h"><img src="${KB_LOGO}"><div class="t"><h2>صورت‌حساب فروش کالا و خدمات</h2><h1>${esc(cfg.name)}</h1><div>${esc(cfg.addr)}</div><div>${cfg.tel?'تلفن: '+esc(faTxt(cfg.tel)):''}</div></div></div>
 <div class="meta"><span>شمارهٔ فاکتور: <b>${esc(faTxt(i.inv_no))}</b></span><span>تاریخ: <b>${faTxt(i.jday||'')}</b></span><span>ساعت: <b>${faTxt(i.jtime||'')}</b></span></div>
 <div class="cu"><span>مشتری: <b>${esc(cust||i.name||'')}</b></span><span>موبایل: <b>${esc(faTxt(i.mobile))}</b></span></div>
 <table><tr><th>ردیف</th><th>نام کالا</th><th>مقدار</th>${hasCp?'<th>قیمت مصرف‌کننده</th>':''}<th>قیمت واحد</th><th>مبلغ کل</th></tr>${(i.lines||[]).map((x,k)=>`<tr><td>${fa(k+1)}</td><td class="n">${esc(x.n)}</td><td>${faTxt(x.q==null?'':x.q)}</td>${hasCp?`<td>${x.cp?fa(x.cp):''}</td>`:''}<td>${x.p?fa(x.p):''}</td><td>${fa(x.t)}</td></tr>`).join('')}</table>
 <div class="tot"><div><span>جمع اقلام</span><b>${fa(c.items)}</b></div><div><span>مبلغ کل قبل از تخفیف (ریال)</span><b>${fa(c.sum)}</b></div>${c.ds?`<div><span>تخفیف</span><b>${fa(c.ds)}</b></div>`:''}<div class="p"><span>قابل پرداخت (ریال)</span><b>${fa(c.pay)}</b></div>${save>0?`<div><span>سود شما از این خرید</span><b>${fa(save)} ریال</b></div>`:''}</div><div class="sg"><div>مهر و امضای فروشنده</div><div>امضای خریدار</div></div><div class="f">${esc(cfg.foot)}</div>`}
const INV_CSS='@page{size:A4;margin:12mm}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}body{font:13px/1.7 Tahoma,sans-serif;padding:0}.h{border:1.5px solid #000;border-radius:6px;padding:8px 12px;display:flex;align-items:center;gap:12px}.h img{height:60px}.h .t{flex:1;text-align:center}.h h1{margin:0;font-size:20px}.h h2{margin:0;font-size:14px}.meta{display:flex;justify-content:space-between;border:1px solid #000;border-top:0;padding:6px 12px}.cu{border:1px solid #000;margin:8px 0;padding:6px 12px;display:flex;justify-content:space-between}table{width:100%;border-collapse:collapse}th{background:#000;color:#fff;padding:6px}td{border:1px solid #000;text-align:center;padding:5px}td.n{text-align:right}.tot{margin-top:10px;margin-right:auto;width:300px}.tot div{display:flex;justify-content:space-between;border:1px solid #000;padding:5px 8px;margin-top:-1px}.tot .p{background:#e3e3e3;font-weight:700;font-size:15px}.f{margin-top:14px;font-size:11px;text-align:center}.sg{display:flex;justify-content:space-between;margin-top:30px}.sg div{width:40%;border-top:1px solid #000;text-align:center;padding-top:4px}.pg{page-break-after:always}.pg:last-child{page-break-after:auto}';
function invList(mobile){const o=invByCust().find(x=>x.mobile===mobile)||{};const L=INV.rows.filter(i=>i.mobile===mobile).sort((a,b)=>(b.jday||'').localeCompare(a.jday||'')||String(b.inv_no).localeCompare(String(a.inv_no)));
 const m=modal(`<h2>فاکتورهای ${esc(o.name||'')} <span class="muted" style="direction:ltr;display:inline-block">${esc(faTxt(mobile))}</span></h2><div class="scroll"><table style="min-width:0"><tr><th>فاکتور</th><th>تاریخ</th><th>اقلام</th><th>قابل پرداخت</th><th></th></tr>${L.map(i=>`<tr><td>${esc(faTxt(i.inv_no))}</td><td>${faTxt(i.jday||'')}</td><td>${fa(invCalc(i).items)}</td><td>${fa(invCalc(i).pay)}</td><td style="white-space:nowrap"><button class="btn sm" data-ipr="${i.id}">🖨 چاپ</button> <button class="btn red sm" data-idl="${i.id}">حذف</button></td></tr>`).join('')}</table></div><div class="row" style="margin-top:8px"><button class="btn sec sm" id="il_all">🖨 چاپ همهٔ فاکتورها</button><button class="btn sec" id="il_x">بستن</button></div>`);
 $('#il_x',m).onclick=()=>m.close();$('#il_all',m).onclick=()=>kbWin('فاکتورها',INV_CSS,L.map(i=>`<div class="pg">${invHtml(i,o.name)}</div>`).join(''));
 $$('[data-ipr]',m).forEach(b=>b.onclick=()=>{const i=INV.rows.find(x=>x.id===b.dataset.ipr);kbWin('فاکتور '+i.inv_no,INV_CSS,invHtml(i,o.name))});
 $$('[data-idl]',m).forEach(b=>b.onclick=async()=>{if(!confirm('این فاکتور حذف شود؟'))return;try{await DB.save('cu_invoices',{id:b.dataset.idl,del:true});INV.rows=INV.rows.filter(x=>x.id!==b.dataset.idl);m.close();render()}catch(e){note('خطا: '+err(e))}})}
const INV_COLS=[['inv','شمارهٔ فاکتور',/فاکتور|سند|inv/i],['mob','موبایل',/موبایل|تلفن|تماس|mobile|phone/i],['name','نام مشتری',/مشتری|نام.*خریدار|خریدار|customer/i],['day','تاریخ',/تاریخ|date/i],['time','ساعت',/ساعت|time/i],['item','نام کالا',/کالا|شرح|محصول|item/i],['qty','مقدار',/مقدار|تعداد|qty/i],['cp','قیمت مصرف‌کننده',/مصرف/i],['p','قیمت واحد / قیمت افق کلاک',/افق|فی|واحد|قیمت/i],['t','مبلغ کل ردیف',/مبلغ|جمع|کل|total/i],['ds','تخفیف',/تخفیف|discount/i]];
function invImport(){const f=document.createElement('input');f.type='file';f.accept='.xlsx,.xlsm,.csv,.tsv,.txt';
 f.onchange=async()=>{try{const file=f.files[0];if(!file)return;const t=await readTable(file);const used=new Set();
  const guess=INV_COLS.map(([k,l,re])=>{const i=t.headers.findIndex((h,ix)=>!used.has(ix)&&re.test(h));if(i>=0&&k!=='p')used.add(i);return i});
  const m=modal(`<h2>ورود فاکتورها</h2><p class="muted">${fa(t.rows.length)} ردیف در «${esc(file.name)}» — هر ردیف یک قلم کالا. ستون‌ها را مشخص کنید (موبایل و نام کالا لازم است):</p><div class="row" style="flex-wrap:wrap">${INV_COLS.map(([k,l],ix)=>`<div class="fld" style="min-width:150px"><label>${l}</label><select data-ic="${k}"><option value="-1">— ندارد —</option>${t.headers.map((h,i)=>`<option value="${i}" ${guess[ix]===i?'selected':''}>${esc(h)}</option>`).join('')}</select></div>`).join('')}</div><div class="hint">فاکتورها با «موبایل + شمارهٔ فاکتور» یکتا می‌شوند؛ ورود دوباره، همان فاکتور را به‌روز می‌کند. اگر شمارهٔ فاکتور نباشد، هر موبایل در هر تاریخ یک فاکتور حساب می‌شود. مبلغ هر ردیف اگر نباشد = مقدار × قیمت واحد.</div><div class="row" style="margin-top:10px"><button class="btn" id="ii_s">ورود</button><button class="btn sec" id="ii_c">انصراف</button></div>`);
  $('#ii_c',m).onclick=()=>m.close();
  $('#ii_s',m).onclick=async()=>{const ci={};$$('[data-ic]',m).forEach(s=>ci[s.dataset.ic]=+s.value);if(ci.mob<0||ci.item<0)return note('ستون موبایل و نام کالا را مشخص کنید');
   const g=(r,k)=>ci[k]>=0?r[ci[k]]:'';const M=new Map();let bad=0;const now=fmtD(todayJ());
   t.rows.forEach(r=>{const mob=kcMob(g(r,'mob')),nm=String(g(r,'item')==null?'':g(r,'item')).trim();if(!kcOk(mob)||!nm){bad++;return}
    const day=String(g(r,'day')||'').trim()||now,no=String(g(r,'inv')||'').trim()||('D'+day.replace(/\D/g,'')),k=mob+'|'+no;
    let o=M.get(k);if(!o){o={inv_no:toEn(no),mobile:mob,name:String(g(r,'name')||'').trim()||null,jday:toEn(day),jtime:String(g(r,'time')||'').trim()||null,lines:[],discount:0};M.set(k,o)}
    const q=toNum(g(r,'qty'))||1,p=toNum(g(r,'p'))||0,tt=ci.t>=0&&g(r,'t')!==''&&g(r,'t')!=null?toNum(g(r,'t')):q*p;
    o.lines.push({n:nm,q,cp:toNum(g(r,'cp'))||0,p,t:Math.round(tt)});const ds=toNum(g(r,'ds'))||0;if(ds&&!o.discount)o.discount=ds});
   const arr=[...M.values()].map(o=>Object.assign(o,{updated_at:new Date().toISOString()}));if(!arr.length)return note('ردیف معتبری پیدا نشد');
   $('#ii_s',m).disabled=true;
   try{for(let i=0;i<arr.length;i+=100)await sb('/rest/v1/cu_invoices?on_conflict=mobile,inv_no',{method:'POST',auth:true,body:arr.slice(i,i+100),prefer:'resolution=merge-duplicates,return=minimal'});
    arr.forEach(o=>{if(o.name)kcSave(o.name,o.mobile)});INV.loaded=false;await invLoad();m.close();note(fa(arr.length)+' فاکتور وارد شد'+(bad?' ('+fa(bad)+' ردیف نامعتبر رد شد)':''),5000);render()}catch(e){$('#ii_s',m).disabled=false;note('خطا: '+err(e),6000)}}}catch(e){note('خطا: '+err(e))}};f.click()}
function bindInv(){
 const rt=$('#invRetry');if(rt)rt.onclick=()=>{INV.failed=null;render()};if(!INV.loaded||!$('#invImp'))return;
 $('#invImp').onclick=invImport;$('#invQ').onchange=e=>{INV.q=e.target.value;render()};
 $('#invCopy').onclick=()=>{navigator.clipboard.writeText(location.origin+location.pathname.replace(/[^/]*$/,'')+'my.html').then(()=>note('کپی شد ✓'))};
 $('#invSample').onclick=()=>xfDlBlob('نمونه-فاکتور-مشتریان.xlsx',buildXlsx([{name:'فاکتورها',rows:[['شمارهٔ فاکتور','تاریخ','ساعت','موبایل','نام مشتری','نام کالا','مقدار','قیمت مصرف‌کننده','قیمت واحد (افق کلاک)','مبلغ کل ردیف','تخفیف'],['1001','1405/10/05','09:57','09121112233','مریم احمدی','تخم مرغ دانه‌ای',5,550000,470000,2350000,0],['1001','1405/10/05','09:57','09121112233','مریم احمدی','روغن مایع',2,900000,850000,1700000,200000]]}]));
 $$('[data-iv]').forEach(b=>b.onclick=()=>invList(b.dataset.iv));
 $$('[data-ipw]').forEach(b=>b.onclick=()=>{const o=invByCust().find(x=>x.mobile===b.dataset.ipw)||{};invPwModal(b.dataset.ipw,o.name)});
 $('#invAllPw').onclick=async()=>{const L=invByCust().filter(o=>!INV.acc[o.mobile]);if(!L.length)return note('همه رمز دارند');if(!confirm('برای '+fa(L.length)+' مشتری بدون رمز، رمز ساخته شود؟'))return;const out=[['نام','موبایل','رمز','پیام']];
  try{for(const o of L){const pw=invNewPw();await invSetPw(o.mobile,pw);out.push([o.name,o.mobile,pw,invMsg(o.name,o.mobile,pw)])}}catch(e){note('خطا: '+err(e),6000)}
  if(out.length>1){xfDlBlob('رمز-مشتریان.xlsx',buildXlsx([{name:'رمزها',rows:out}]));note('رمزها ساخته شد؛ فایل اکسل دانلود شد (فقط همین‌جا دیده می‌شود)',7000)}render()};
 $('#invCfg').onclick=()=>{const c=invCfg();const m=modal(`<h2>⚙ سربرگ فاکتور</h2><div class="row">${input('ic_n','نام فروشگاه',c.name)}</div><div class="row">${input('ic_a','نشانی',c.addr)}</div><div class="row">${input('ic_t','تلفن',c.tel,'inputmode="tel" data-nodate="1"')}</div><div class="row">${input('ic_f','متن پایین فاکتور',c.foot)}</div><div class="row" style="margin-top:10px"><button class="btn" id="ic_s">ذخیره</button><button class="btn sec" id="ic_c">انصراف</button></div>`);
  $('#ic_c',m).onclick=()=>m.close();$('#ic_s',m).onclick=async()=>{const v={name:$('#ic_n',m).value.trim(),addr:$('#ic_a',m).value.trim(),tel:$('#ic_t',m).value.trim(),foot:$('#ic_f',m).value.trim()};try{await metaSave('inv_cfg',v);INV.cfg=v;m.close();note('ذخیره شد ✓')}catch(e){note('خطا: '+err(e))}}}}


/* ================= صفحهٔ یکپارچهٔ «فاکتورها»: ورود اکسل روزانه + مشتریان / فاکتورها / ریز فاکتور / گزارش کالا ================= */
const FAC={tab:'cust',cq:'',noMob:false,idle:false,iq:'',f:'',t:'',cust:'',doc:'',lq:{doc:'',bc:'',name:'',grp:'',amt:'',cust:'',f:'',t:''},lrows:null,lbusy:false,lcut:false,rep:null,rm:'sales',rf:'',rt:'',rdays:30,loaded:false,loading:false,failed:null};
const POSIMP={heads:[],ldocs:new Set()};
const facLink=()=>location.origin+location.pathname.replace(/[^/]*$/,'')+'my.html';
const facAnon=n=>/بدون\s*شماره|ناشناس/.test(n||'');
const facKey=r=>r.mobile||('n:'+norm(r.customer||''));
async function facLoad(){const [a,m]=await Promise.all([sb('/rest/v1/cu_accounts?select=mobile,last_login,updated_at',{auth:true}).catch(()=>[]),sb('/rest/v1/ord_meta?key=eq.inv_cfg&select=value',{auth:true}).catch(()=>[])]);
 INV.acc={};(a||[]).forEach(x=>INV.acc[x.mobile]=x);INV.cfg=(m&&m[0]&&m[0].value)||null;await posLoad();FAC.loaded=true}
function facEnsure(){if(FAC.loaded||FAC.loading||FAC.failed)return;FAC.loading=true;facLoad().then(()=>{FAC.loading=false;render()}).catch(e=>{FAC.loading=false;FAC.failed=err(e);render()})}
const facDays=d=>{const p=parseDate(d||''),t=todayJ();return p?j2d(t.y,t.m,t.d)-j2d(p.y,p.m,p.d):null};
function facCusts(){const M=new Map();
 POS.rows.forEach(r=>{const k=facKey(r),o=M.get(k)||{k,mobile:r.mobile||'',name:r.customer||'',n:0,pay:0,last:'',anon:!r.mobile&&facAnon(r.customer)};o.n++;o.pay+=+r.payable||0;if((r.jday||'')>o.last)o.last=r.jday||'';if(!o.name&&r.customer)o.name=r.customer;M.set(k,o)});
 (KC.rows||[]).forEach(c=>{if(!c.mobile)return;const o=M.get(c.mobile);if(o){if(c.name)o.name=c.name}else M.set(c.mobile,{k:c.mobile,mobile:c.mobile,name:c.name||'',n:0,pay:0,last:''})});
 return[...M.values()]}
const facCustOf=k=>facCusts().find(o=>o.k===k)||{k,mobile:kcOk(k)?k:'',name:''};
function facInvs(){const q=norm(FAC.iq||'');return POS.rows.filter(r=>(!FAC.cust||facKey(r)===FAC.cust)&&(!FAC.f||(r.jday||'')>=FAC.f)&&(!FAC.t||(r.jday||'')<=FAC.t)&&(!q||norm((r.customer||'')+' '+(r.mobile||'')+' '+r.doc_no+' '+(r.inv_no||'')).includes(q))).sort((a,b)=>(b.jday||'').localeCompare(a.jday||'')||(b.jtime||'').localeCompare(a.jtime||'')||b.doc_no-a.doc_no)}
/* ----- شباهت نام (برای پیشنهاد اتصال موبایل) ----- */
function facLev(a,b){const m=a.length,n=b.length;if(!m)return n;if(!n)return m;let p=[...Array(n+1).keys()];for(let i=1;i<=m;i++){const c=[i];for(let j=1;j<=n;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[n]}
function facSim(a,b){a=norm(a||'');b=norm(b||'');if(!a||!b)return 0;if(a===b)return 1;const ta=a.split(/\s+/),tb=b.split(/\s+/);const sa=new Set(ta),sb2=new Set(tb);const inter=[...sa].filter(x=>sb2.has(x)).length;const tok=inter/Math.max(sa.size,sb2.size);const lv=1-facLev(a,b)/Math.max(a.length,b.length);const sub=(a.includes(b)||b.includes(a))&&Math.min(a.length,b.length)>=5?0.85:0;return Math.max(tok,lv,sub)}
function facSuggest(){const names=new Map();POS.rows.forEach(r=>{if(r.mobile||!r.customer||facAnon(r.customer))return;names.set(r.customer,(names.get(r.customer)||0)+1)});
 const out=[];names.forEach((n,nm)=>{let best=null;(KC.rows||[]).forEach(c=>{if(!c.mobile||!c.name)return;const s=facSim(nm,c.name);if(s>=0.72&&(!best||s>best.s))best={s,c}});if(best)out.push({name:nm,n,c:best.c,s:best.s})});return out.sort((a,b)=>b.s-a.s)}
async function facLinkName(name,mobile,silent){const mob=kcMob(mobile);if(!kcOk(mob))return note('شمارهٔ موبایل معتبر نیست');
 const ids=POS.rows.filter(x=>x.customer===name&&!x.mobile).map(x=>({doc_no:x.doc_no,mobile:mob}));
 try{if(ids.length)await posPost('pos_invoices',ids,'doc_no');ids.forEach(o=>{const x=POS.rows.find(y=>y.doc_no===o.doc_no);if(x)x.mobile=mob});await kcLoad();if(!KC.map.get(mob))await kcSave(name,mob);if(!silent){note(fa(ids.length)+' فاکتور «'+name+'» به '+faTxt(mob)+' وصل شد ✓',5000);render()}return ids.length}catch(e){note('خطا: '+err(e),5000)}}
function facSugModal(){const L=facSuggest();const m=modal(`<h2>🔎 پیشنهاد اتصال نام‌های مشابه</h2><div class="hint">نام‌هایی که روی فاکتور هست ولی موبایل ندارد و با یک مشتری ثبت‌شده شباهت دارد. هر مورد را خودتان تأیید کنید.</div><div class="scroll" style="max-height:60vh"><table style="min-width:0"><tr><th>نام روی فاکتور</th><th>فاکتور</th><th>مشتری مشابه</th><th></th></tr>${L.map((x,i)=>`<tr><td style="text-align:right">${esc(x.name)}</td><td>${fa(x.n)}</td><td style="text-align:right"><b>${esc(x.c.name)}</b><div class="hint" style="margin:0;direction:ltr;text-align:right">${esc(faTxt(x.c.mobile))} · شباهت ${fa(Math.round(x.s*100))}٪</div></td><td><button class="btn sm" data-sg="${i}">✓ اتصال</button></td></tr>`).join('')||'<tr><td colspan="4" class="muted">نام مشابهی پیدا نشد</td></tr>'}</table></div><div class="row" style="margin-top:8px"><button class="btn sec" id="sg_x">بستن</button></div>`);
 $('#sg_x',m).onclick=()=>{m.close();render()};$$('[data-sg]',m).forEach(b=>b.onclick=async()=>{const x=L[+b.dataset.sg];b.disabled=true;const n=await facLinkName(x.name,x.c.mobile,true);if(n!=null){b.textContent='وصل شد ✓';note(fa(n)+' فاکتور وصل شد ✓')}else b.disabled=false})}
/* ----- خلاصهٔ ورود روزانه ----- */
async function facImpSummary(){const H=POSIMP.heads,nw=H.filter(x=>x.isNew),pay=nw.reduce((s,x)=>s+(+x.pay||0),0);let noLines=0;const ids=[...new Set(H.map(x=>x.doc))],have=new Set();
 try{for(let i=0;i<ids.length;i+=100){const r=await sb('/rest/v1/pos_lines?doc_no=in.('+ids.slice(i,i+100).join(',')+')&select=doc_no&limit=5000',{auth:true});(r||[]).forEach(x=>have.add(x.doc_no))}noLines=ids.filter(d=>!have.has(d)).length}catch(e){noLines=-1}
 const known=new Set(POS.rows.map(r=>r.doc_no)),orph=[...POSIMP.ldocs].filter(d=>!known.has(d)).length;
 const out=[];if(H.length)out.push(`<b>${fa(H.length)}</b> فاکتور خوانده شد: <b>${fa(nw.length)}</b> جدید و ${fa(H.length-nw.length)} تکراری (به‌روز شد، دوبار شمرده نمی‌شود). جمع قابل پرداخت جدیدها: <b>${fa(pay)}</b> ریال`);
 if(POSIMP.ldocs.size)out.push(`اقلام برای <b>${fa(POSIMP.ldocs.size)}</b> سند وارد شد`);
 if(noLines>0)out.push(`<span style="color:var(--bad)">${fa(noLines)} سند هنوز اقلام ندارد (فایل ریز فاکتور را هم وارد کنید)</span>`);
 if(orph>0)out.push(`<span style="color:var(--bad)">${fa(orph)} سند در فایل اقلام هست ولی فایل «اسناد»ش وارد نشده</span>`);
 if(H.length&&noLines===0&&!orph)out.push('✓ اسناد و اقلام با هم می‌خوانند');return out}
/* ----- نمای اصلی ----- */
function viewFac(){
 if(FAC.failed)return `<div class="card"><p>${esc(FAC.failed)}</p><p class="muted">فایل‌های <b>all-in-one-4.sql</b> و <b>pos-invoices-2.sql</b> را (دوباره) در Supabase اجرا کنید؛ سپس تلاش دوباره.</p><button class="btn block" id="facRetry">تلاش دوباره</button></div>`;
 if(!FAC.loaded){facEnsure();return '<p class="muted">در حال بارگذاری…</p>'}
 if(!KC.loaded)kcLoad().then(()=>render()).catch(()=>{});
 const tabs=[['cust','👥 مشتریان'],['inv','🧾 فاکتورها'],['lines','📦 ریز فاکتور'],['rep','📊 گزارش کالا']];
 return `<div class="card"><div class="row"><button class="btn" id="posImp">⬆ ورود اکسل روزانه (اسناد + اقلام)</button><button class="btn sec sm" id="posRelink">🔗 اتصال خودکار موبایل</button><button class="btn sec sm" id="facSug">🔎 پیشنهاد نام‌های مشابه</button><button class="btn sec sm" id="facCfg">⚙ سربرگ فاکتور</button></div>
 <div class="row"><div class="fld"><label>اندازهٔ چاپ فاکتور</label><select id="fpSz">${FAC_SIZES.map(([k,l])=>`<option value="${k}" ${facPrefs().size===k?'selected':''}>${l}</option>`).join('')}</select></div><div class="fld"><label>قالب چاپ</label><select id="fpMd">${FAC_MODES.map(([k,l])=>`<option value="${k}" ${facPrefs().mode===k?'selected':''}>${l}</option>`).join('')}</select></div></div>
 <div class="hint">هر دو فایل صندوق را یکجا انتخاب کنید (نوع فایل خودکار تشخیص داده می‌شود). ورود دوباره‌ی یک سند، آن را تکراری نمی‌کند. ${fa(POS.rows.length)} فاکتور در دیتابیس است.</div></div>
 <div class="tabs" style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0">${tabs.map(([k,l])=>`<button class="btn ${FAC.tab===k?'':'sec'} sm" data-ft="${k}">${l}</button>`).join('')}</div>
 ${FAC.tab==='cust'?facCustView():FAC.tab==='inv'?facInvView():FAC.tab==='lines'?facLinesView():facRepView()}`}
function facCustView(){const q=norm(FAC.cq||'');
 let L=facCusts().filter(o=>(!q||norm(o.name+' '+o.mobile).includes(q))&&(!FAC.noMob||!o.mobile)&&(!FAC.idle||(o.n>0&&o.mobile&&(facDays(o.last)||0)>30)));
 L.sort((a,b)=>(b.last||'').localeCompare(a.last||'')||b.pay-a.pay);
 return `<div class="card"><div class="row"><div class="fld" style="flex:2"><label>جستجوی نام یا موبایل</label><input id="fcQ" value="${esc(FAC.cq)}" placeholder="نام یا موبایل"></div></div>
 <div class="row"><label class="muted"><input type="checkbox" id="fcNM" ${FAC.noMob?'checked':''}> فقط بدون موبایل</label><label class="muted"><input type="checkbox" id="fcIdle" ${FAC.idle?'checked':''}> بدون خرید بیش از ۳۰ روز</label><button class="btn sec sm" id="fcAllPw">🔑 ساخت رمز برای همهٔ بدون رمز</button><button class="btn sec sm" id="fcX">⬇ خروجی اکسل</button></div>
 <div class="hint">لینک ورود مشتریان: <b style="direction:ltr;display:inline-block">${esc(facLink())}</b> <button class="btn sec sm" id="fcCopy">کپی لینک</button> · مشتری با موبایل و رمز، همهٔ فاکتورهایش را می‌بیند. ${fa(L.length)} مشتری.</div></div>
 <div class="card"><div class="scroll"><table style="min-width:0"><tr><th>نام کامل</th><th>موبایل</th><th>تعداد فاکتور</th><th>جمع خرید (ریال)</th><th>آخرین خرید</th><th>دسترسی</th><th>عملیات</th></tr>${L.slice(0,500).map(o=>{const a=INV.acc[o.mobile];return `<tr><td style="text-align:right"><a href="#" data-fc="${esc(o.k)}"><b>${esc(o.name||'—')}</b></a>${o.anon?' <span class="tag">ناشناس</span>':''}</td><td style="direction:ltr">${o.mobile?`<a href="#" data-fc="${esc(o.k)}">${esc(faTxt(o.mobile))}</a>`:'<span style="color:var(--bad)">بدون موبایل</span>'}</td><td>${fa(o.n)}</td><td>${fa(o.pay)}</td><td>${faTxt(o.last||'—')}</td><td>${o.mobile?(a?'<span class="tag">فعال</span>'+(a.last_login?'<div class="hint" style="margin:0">آخرین ورود: '+esc(faTxt(String(a.last_login).slice(0,10)))+'</div>':''):'<span class="muted">رمز ندارد</span>'):'—'}</td><td style="white-space:nowrap">${o.n?`<button class="btn sm" data-fi="${esc(o.k)}">فاکتورها</button> `:''}${o.mobile?`<button class="btn sec sm" data-fp="${esc(o.k)}">${a?'رمز جدید':'ساخت رمز'}</button>`:(o.anon?'':`<button class="btn sec sm" data-fl="${esc(o.k)}">📱 اتصال موبایل</button>`)}</td></tr>`}).join('')||'<tr><td colspan="7" class="muted">مشتری‌ای پیدا نشد</td></tr>'}</table></div>${L.length>500?'<div class="hint">۵۰۰ مشتری اول نمایش داده شد؛ جستجو کنید.</div>':''}</div>`}
function facInvView(){const L=facInvs(),S0=posSum(L),c=FAC.cust?facCustOf(FAC.cust):null;
 const kpi=(t,v)=>`<div class="card" style="flex:1;min-width:130px"><div class="hint" style="margin:0">${t}</div><div style="font-weight:700">${v}</div></div>`;
 return `<div class="card"><div class="row"><div class="fld"><label>یافتن با شمارهٔ سند</label><input id="fvDoc" value="${esc(FAC.doc)}" inputmode="numeric" placeholder="مثلاً ۱۲۳۴"></div><div class="fld" style="flex:0"><label>&nbsp;</label><button class="btn" id="fvGo">🔍 یافتن و چاپ</button></div></div>
 <div class="row"><div class="fld"><label>از تاریخ</label><input id="fvF" value="${esc(FAC.f)}" inputmode="numeric" placeholder="۱۴۰۵/۰۱/۰۱"></div><div class="fld"><label>تا تاریخ</label><input id="fvT" value="${esc(FAC.t)}" inputmode="numeric"></div><div class="fld" style="flex:2"><label>جستجو (نام، موبایل، سند، فاکتور)</label><input id="fvQ" value="${esc(FAC.iq)}"></div></div>
 ${c?`<div class="row"><span class="tag">مشتری: ${esc(c.name||c.mobile)}</span><button class="btn sec sm" id="fvClr">✕ همهٔ مشتریان</button><button class="btn sm" id="fvPrintAll">🖨 چاپ همهٔ فاکتورهای این مشتری (${fa(L.length)})</button></div>`:''}</div>
 <div class="row">${kpi('تعداد فاکتور',fa(S0.n))}${kpi('جمع قابل پرداخت',fa(S0.payable))}${kpi('نقدی',fa(S0.cash))}${kpi('کارت',fa(S0.card))}${kpi('اعتباری',fa(S0.credit))}${kpi('سود',fa(S0.profit))}</div>
 <div class="card"><div class="row"><button class="btn sec sm" id="fvX">⬇ خروجی اکسل</button></div><div class="scroll"><table style="min-width:0"><tr><th>سند</th><th>فاکتور</th><th>تاریخ / ساعت</th><th>مشتری</th><th>قابل پرداخت</th><th>سود</th><th>عملیات</th></tr>${L.slice(0,300).map(r=>`<tr><td>${fa(r.doc_no)}</td><td>${fa(r.inv_no||'')}</td><td style="white-space:nowrap">${faTxt(r.jday||'')}<div class="hint" style="margin:0">${faTxt(r.jtime||'')}</div></td><td style="text-align:right"><b>${esc(r.customer||'')}</b><div class="hint" style="margin:0;direction:ltr;text-align:right">${r.mobile?esc(faTxt(r.mobile)):'<span style="color:var(--bad)">بدون موبایل</span>'}</div></td><td><b>${fa(r.payable)}</b></td><td>${fa(r.profit)}</td><td style="white-space:nowrap"><button class="btn sm" data-ps="${r.doc_no}">🧾 فاکتور</button> <button class="btn sec sm" data-fpr="${r.doc_no}">🖨</button> <button class="btn sec sm" data-fm="${r.doc_no}">💬 پیام</button> <button class="btn sec sm" data-fl2="${r.doc_no}" ${r.mobile?'':'disabled title="ابتدا موبایل مشتری را وصل کنید"'}>🎟 قرعه</button> <button class="btn sec sm" data-pm="${r.doc_no}">📱</button></td></tr>`).join('')||'<tr><td colspan="7" class="muted">فاکتوری پیدا نشد</td></tr>'}</table></div>${L.length>300?'<div class="hint">۳۰۰ فاکتور اول نمایش داده شد؛ بازهٔ تاریخ یا جستجو را محدودتر کنید.</div>':''}</div>`}
const facIl=(col,v)=>{v=String(v||'').replace(/[,()*]/g,' ').trim();if(!v)return null;const a=v,b=v.replace(/ی/g,'ي').replace(/ک/g,'ك'),c=v.replace(/ي/g,'ی').replace(/ك/g,'ک');const s=[...new Set([a,b,c])];return s.length>1?'or('+s.map(x=>col+'.ilike.*'+x+'*').join(',')+')':col+'.ilike.*'+a+'*'};
async function facLinesQuery(){const q=FAC.lq,P=['select=*','order=id.desc','limit=1000'],A=[];const doc=Math.round(toNum(toEn(q.doc||''))||0);
 if(doc)P.push('doc_no=eq.'+doc);const bc=toEn(q.bc||'').trim();if(bc)P.push('barcode=ilike.*'+encodeURIComponent(bc.replace(/[,()*]/g,''))+'*');
 [['name',q.name],['grp',q.grp],['customer',q.cust]].forEach(([c,v])=>{const x=facIl(c,v);if(x)A.push(x)});
 if(A.length)P.push('and=('+A.map(encodeURIComponent).join(',')+')');
 const amt=toNum(toEn(q.amt||''));if(amt)P.push('total=eq.'+amt);if(q.f)P.push('jday=gte.'+encodeURIComponent(toEn(q.f)));if(q.t)P.push('jday=lte.'+encodeURIComponent(toEn(q.t)));
 FAC.lbusy=true;render();try{const r=await sb('/rest/v1/pos_lines?'+P.join('&'),{auth:true});FAC.lrows=r||[];FAC.lcut=FAC.lrows.length>=1000}catch(e){FAC.lrows=[];note('خطا: '+err(e),5000)}FAC.lbusy=false;render()}
function facLinesView(){const q=FAC.lq,R=FAC.lrows,fld=(id,l,v,x)=>`<div class="fld"><label>${l}</label><input id="${id}" value="${esc(v)}" ${x||''}></div>`;
 const tot=R?R.reduce((s,x)=>{s.q+=+x.qty||0;s.t+=+x.total||0;s.p+=+x.profit||0;return s},{q:0,t:0,p:0}):null;
 return `<div class="card"><div class="row">${fld('flDoc','شمارهٔ سند',q.doc,'inputmode="numeric"')}${fld('flBc','بارکد',q.bc,'inputmode="numeric"')}${fld('flName','نام کالا',q.name)}${fld('flGrp','گروه',q.grp)}</div>
 <div class="row">${fld('flAmt','مبلغ کل ردیف (دقیق)',q.amt,'inputmode="numeric"')}${fld('flCust','مشتری',q.cust)}${fld('flF','از تاریخ',q.f,'inputmode="numeric"')}${fld('flT','تا تاریخ',q.t,'inputmode="numeric"')}</div>
 <div class="row"><button class="btn" id="flGo">🔍 جستجو</button><button class="btn sec sm" id="flClr">پاک‌کردن</button>${R&&R.length?'<button class="btn sec sm" id="flX">⬇ خروجی اکسل</button>':''}</div><div class="hint">جستجو روی کل دیتابیس انجام می‌شود (نه فقط چیزی که روی صفحه است). حداقل یک فیلتر بزنید یا «جستجو» را خالی بزنید تا ۱۰۰۰ ردیف آخر بیاید.</div></div>
 ${FAC.lbusy?'<p class="muted">در حال جستجو…</p>':R?`<div class="row"><div class="card" style="flex:1"><div class="hint" style="margin:0">تعداد ردیف</div><b>${fa(R.length)}${FAC.lcut?'+':''}</b></div><div class="card" style="flex:1"><div class="hint" style="margin:0">جمع مقدار</div><b>${faTxt(Math.round(tot.q*1000)/1000)}</b></div><div class="card" style="flex:1"><div class="hint" style="margin:0">جمع مبلغ</div><b>${fa(tot.t)}</b></div><div class="card" style="flex:1"><div class="hint" style="margin:0">جمع سود</div><b>${fa(tot.p)}</b></div></div>
 <div class="card"><div class="scroll"><table style="min-width:0"><tr><th>سند</th><th>تاریخ</th><th>مشتری</th><th>بارکد</th><th>کالا</th><th>گروه</th><th>مقدار</th><th>قیمت واحد</th><th>مبلغ</th><th>سود</th></tr>${R.slice(0,500).map(x=>`<tr><td><a href="#" data-fd="${x.doc_no}">${fa(x.doc_no)}</a></td><td style="white-space:nowrap">${faTxt(x.jday||'')}</td><td style="text-align:right">${esc(x.customer||'')}</td><td style="direction:ltr">${esc(x.barcode||'')}</td><td style="text-align:right">${esc(x.name||'')}</td><td>${esc(x.grp||'')}</td><td>${faTxt(x.qty)}</td><td>${fa(x.unit_price)}</td><td>${fa(x.total)}</td><td>${fa(x.profit)}</td></tr>`).join('')||'<tr><td colspan="10" class="muted">نتیجه‌ای پیدا نشد</td></tr>'}</table></div>${R.length>500?'<div class="hint">۵۰۰ ردیف اول نمایش داده شد؛ همهٔ نتیجه در خروجی اکسل هست.</div>':''}</div>`:'<p class="muted">فیلتر را بنویسید و «جستجو» را بزنید.</p>'}`}
/* ----- گزارش کالا ----- */
const FAC_RM=[['sales','پرفروش‌ترین (مبلغ)'],['qty','پرفروش‌ترین (تعداد)'],['profit','بیشترین سود'],['idle','کالاهای راکد (مدت از آخرین فروش)']];
function facRepView(){const R=FAC.rep,m=FAC.rm;let L=[];
 if(R){L=R.slice();if(m==='idle')L=L.filter(x=>x.last_day&&(facDays(x.last_day)||0)>=(+FAC.rdays||30)).sort((a,b)=>(a.last_day||'').localeCompare(b.last_day||''));else{const k={sales:'sales',qty:'qty',profit:'profit'}[m];L=L.filter(x=>+x[k]>0).sort((a,b)=>b[k]-a[k])}}
 return `<div class="card"><div class="row"><div class="fld"><label>از تاریخ</label><input id="frF" value="${esc(FAC.rf)}" inputmode="numeric" placeholder="۱۴۰۵/۰۱/۰۱"></div><div class="fld"><label>تا تاریخ</label><input id="frT" value="${esc(FAC.rt)}" inputmode="numeric"></div><div class="fld"><label>نوع گزارش</label><select id="frM">${FAC_RM.map(([k,l])=>`<option value="${k}" ${m===k?'selected':''}>${l}</option>`).join('')}</select></div>${m==='idle'?`<div class="fld"><label>حداقل روز از آخرین فروش</label><input id="frD" value="${esc(FAC.rdays)}" inputmode="numeric"></div>`:''}</div>
 <div class="row"><button class="btn" id="frGo">📊 ساخت گزارش</button>${L.length?'<button class="btn sec sm" id="frX">⬇ خروجی اکسل</button>':''}</div><div class="hint">بر پایهٔ اقلام فاکتورهای وارد‌شده. برای «راکد» تاریخ از/تا مهم نیست؛ آخرین روز فروش هر کالا در کل دیتابیس حساب می‌شود.</div></div>
 ${R?`<div class="card"><div class="scroll"><table style="min-width:0"><tr><th>#</th><th>بارکد</th><th>کالا</th><th>گروه</th><th>تعداد</th><th>فروش (ریال)</th><th>سود</th><th>تعداد فاکتور</th><th>آخرین فروش</th></tr>${L.slice(0,300).map((x,i)=>`<tr><td>${fa(i+1)}</td><td style="direction:ltr">${esc(x.barcode)}</td><td style="text-align:right">${esc(x.name||'')}</td><td>${esc(x.grp||'')}</td><td>${faTxt(+x.qty)}</td><td>${fa(x.sales)}</td><td>${fa(x.profit)}</td><td>${fa(x.docs)}</td><td>${faTxt(x.last_day||'')}</td></tr>`).join('')||'<tr><td colspan="9" class="muted">موردی نیست</td></tr>'}</table></div>${L.length>300?'<div class="hint">۳۰۰ مورد اول نمایش داده شد؛ همه در خروجی اکسل است.</div>':''}</div>`:'<p class="muted">بازه را بنویسید و «ساخت گزارش» را بزنید.</p>'}`}
function facRepList(){const R=FAC.rep||[],m=FAC.rm;if(m==='idle')return R.filter(x=>x.last_day&&(facDays(x.last_day)||0)>=(+FAC.rdays||30)).sort((a,b)=>(a.last_day||'').localeCompare(b.last_day||''));const k=m;return R.filter(x=>+x[k]>0).sort((a,b)=>b[k]-a[k])}
/* ----- کارت مشتری ----- */
async function facCard(key){const c=facCustOf(key),L=POS.rows.filter(r=>facKey(r)===c.k).sort((a,b)=>(b.jday||'').localeCompare(a.jday||'')||(b.jtime||'').localeCompare(a.jtime||'')),S0=posSum(L);
 const mon=new Map();L.forEach(r=>{const k=(r.jday||'').slice(0,7);mon.set(k,(mon.get(k)||0)+(+r.payable||0))});
 const ds=facDays(L[0]&&L[0].jday),m=modal(`<h2>${esc(c.name||'')} <span class="muted" style="direction:ltr;display:inline-block">${esc(faTxt(c.mobile||''))}</span></h2>
 <div class="hint">${fa(S0.n)} فاکتور · جمع خرید <b>${fa(S0.payable)}</b> ریال · سود ${fa(S0.profit)}${L[0]?' · آخرین خرید '+faTxt(L[0].jday)+(ds!=null?' ('+fa(ds)+' روز پیش)':''):''}</div>
 <h3 style="margin:8px 0 4px">خرید ماهانه</h3><div class="scroll" style="max-height:18vh"><table style="min-width:0"><tr><th>ماه</th><th>جمع (ریال)</th></tr>${[...mon.entries()].sort((a,b)=>b[0].localeCompare(a[0])).map(([k,v])=>`<tr><td>${faTxt(k)}</td><td>${fa(v)}</td></tr>`).join('')||'<tr><td colspan="2" class="muted">—</td></tr>'}</table></div>
 <h3 style="margin:8px 0 4px">پرخریدترین کالاها</h3><div id="fcTop" class="muted">در حال محاسبه…</div>
 <h3 style="margin:8px 0 4px">فاکتورها</h3><div class="scroll" style="max-height:28vh"><table style="min-width:0"><tr><th>فاکتور</th><th>تاریخ / ساعت</th><th>قابل پرداخت</th><th></th></tr>${L.map(r=>`<tr><td>${fa(r.inv_no||r.doc_no)}</td><td>${faTxt(r.jday||'')} ${faTxt(r.jtime||'')}</td><td>${fa(r.payable)}</td><td><button class="btn sm" data-ps="${r.doc_no}">🧾 مشاهده</button></td></tr>`).join('')||'<tr><td colspan="4" class="muted">فاکتوری نیست</td></tr>'}</table></div>
 <div class="row" style="margin-top:8px">${L.length?'<button class="btn" id="fc_pa">🖨 چاپ همهٔ فاکتورها</button>':''}<button class="btn sec" id="fc_x">بستن</button></div>`);
 $('#fc_x',m).onclick=()=>m.close();$$('[data-ps]',m).forEach(b=>b.onclick=()=>posShow(+b.dataset.ps));const pa=$('#fc_pa',m);if(pa)pa.onclick=()=>facPrintAll(L);
 try{const ids=L.map(r=>r.doc_no),T=new Map();for(let i=0;i<ids.length;i+=100){const r=await sb('/rest/v1/pos_lines?doc_no=in.('+ids.slice(i,i+100).join(',')+')&select=name,qty,total&limit=5000',{auth:true});(r||[]).forEach(x=>{const o=T.get(x.name)||{q:0,t:0};o.q+=+x.qty||0;o.t+=+x.total||0;T.set(x.name,o)})}
  const top=[...T.entries()].sort((a,b)=>b[1].t-a[1].t).slice(0,8);const h=$('#fcTop',m);if(h)h.innerHTML=top.length?`<table style="min-width:0"><tr><th>کالا</th><th>تعداد</th><th>جمع (ریال)</th></tr>${top.map(([n,o])=>`<tr><td style="text-align:right">${esc(n)}</td><td>${faTxt(Math.round(o.q*1000)/1000)}</td><td>${fa(o.t)}</td></tr>`).join('')}</table>`:'—'}catch(e){const h=$('#fcTop',m);if(h)h.textContent='خطا: '+err(e)}}
function facCopyMsg(doc){const r=POS.rows.find(x=>x.doc_no===doc);if(!r)return;const t=`سلام ${r.customer||''} عزیز\nفاکتور شمارهٔ ${faTxt(String(r.inv_no||r.doc_no))} مورخ ${faTxt(r.jday||'')} ساعت ${faTxt(r.jtime||'')}\nمبلغ قابل پرداخت: ${fa(r.payable)} ریال\nمشاهدهٔ همهٔ فاکتورهای شما:\n${facLink()}\nشمارهٔ موبایل: ${r.mobile||''}`;
 const w=r.mobile?window.open('https://web.bale.ai/','_blank'):null;const ok=()=>note('کپی شد ✓'+(w?' — در بله Paste کنید':''),4500);
 navigator.clipboard.writeText(t).then(ok,()=>{const ta=document.createElement('textarea');ta.value=t;document.body.appendChild(ta);ta.select();document.execCommand('copy');ta.remove();ok()})}
async function facLottery(doc){const r=POS.rows.find(x=>x.doc_no===doc);if(!r)return;if(!r.mobile)return note('ابتدا موبایل مشتری را وصل کنید');
 try{if(!LT.loaded)await ltLoad();const C=ltCfg(),amt=+r.payable||0,n=Math.floor(amt/(+C.unit||10000000)),gk='pos'+doc,ex=LT.rows.filter(x=>!x.del&&x.grp===gk);
  if(ex.length){if(confirm('برای این فاکتور قبلاً '+fa(ex.length)+' برگه صادر شده. فقط چاپ دوباره؟'))ltPrint(ex);return}
  if(n<1)return note('مبلغ کمتر از '+fa(C.unit)+' ریال است؛ برگه‌ای صادر نمی‌شود',5000);
  if(!confirm('برای فاکتور '+fa(r.inv_no||doc)+' ('+fa(amt)+' ریال) '+fa(n)+' برگه قرعه صادر شود؟'))return;
  const sv=await ltCreate({name:r.customer,mobile:r.mobile,amount:amt,n:Math.min(n,200),grp:gk});note('✓ '+fa(sv.length)+' برگه قرعه ثبت شد (شمارهٔ '+fa(sv[0].serial)+(sv.length>1?' تا '+fa(sv[sv.length-1].serial):'')+')',5000);setTimeout(()=>ltPrint(sv),700)}catch(e){note('خطا: '+err(e),6000)}}
function facCfgModal(){const c=invCfg();const m=modal(`<h2>⚙ سربرگ فاکتور</h2><div class="row">${input('ic_n','نام فروشگاه',c.name)}</div><div class="row">${input('ic_a','نشانی',c.addr)}</div><div class="row">${input('ic_t','تلفن همراه',c.tel,'inputmode="tel" data-nodate="1"')}${input('ic_t2','تلفن ثابت',c.tel2||'','inputmode="tel" data-nodate="1"')}</div><div class="row">${input('ic_pl','عنوان ستون قیمت فروش',c.plabel||'قیمت فروش')}</div><div class="row">${input('ic_f','متن پایین فاکتور',c.foot)}</div><div class="row" style="margin-top:10px"><button class="btn" id="ic_s">ذخیره</button><button class="btn sec" id="ic_c">انصراف</button></div>`);
 $('#ic_c',m).onclick=()=>m.close();$('#ic_s',m).onclick=async()=>{const v={name:$('#ic_n',m).value.trim(),addr:$('#ic_a',m).value.trim(),tel:$('#ic_t',m).value.trim(),tel2:$('#ic_t2',m).value.trim(),plabel:$('#ic_pl',m).value.trim(),foot:$('#ic_f',m).value.trim()};try{await metaSave('inv_cfg',v);INV.cfg=v;m.close();note('ذخیره شد ✓')}catch(e){note('خطا: '+err(e))}}}
function bindFac(){
 const rt=$('#facRetry');if(rt)rt.onclick=()=>{FAC.failed=null;render()};if(!FAC.loaded||!$('#posImp'))return;
 $('#posImp').onclick=posImport;$('#posRelink').onclick=async()=>{await posRelink()};$('#facSug').onclick=facSugModal;$('#facCfg').onclick=facCfgModal;
 $$('[data-ft]').forEach(b=>b.onclick=()=>{FAC.tab=b.dataset.ft;render()});
 $$('[data-ps]').forEach(b=>b.onclick=()=>posShow(+b.dataset.ps));$$('[data-pm]').forEach(b=>b.onclick=()=>posSetMobile(+b.dataset.pm));
 {const z=$('#fpSz'),d=$('#fpMd');if(z)z.onchange=()=>facPrefSet({size:z.value});if(d)d.onchange=()=>facPrefSet({mode:d.value})}$$('[data-fpr]').forEach(b=>b.onclick=()=>facPrintDocs([+b.dataset.fpr]));
 $$('[data-fd]').forEach(a=>a.onclick=e=>{e.preventDefault();posShow(+a.dataset.fd)});
 if(FAC.tab==='cust'){const rr=()=>{FAC.cq=$('#fcQ').value;FAC.noMob=$('#fcNM').checked;FAC.idle=$('#fcIdle').checked;render()};['#fcQ','#fcNM','#fcIdle'].forEach(s=>$(s).onchange=rr);
  $('#fcCopy').onclick=()=>navigator.clipboard.writeText(facLink()).then(()=>note('کپی شد ✓'));
  $$('[data-fc]').forEach(a=>a.onclick=e=>{e.preventDefault();facCard(a.dataset.fc)});
  $$('[data-fi]').forEach(b=>b.onclick=()=>{FAC.cust=b.dataset.fi;FAC.tab='inv';render()});
  $$('[data-fp]').forEach(b=>b.onclick=()=>{const o=facCustOf(b.dataset.fp);invPwModal(o.mobile,o.name)});
  $$('[data-fl]').forEach(b=>b.onclick=async()=>{const o=facCustOf(b.dataset.fl),v=prompt('شمارهٔ موبایل «'+o.name+'»:','');if(v==null)return;await facLinkName(o.name,v)});
  $('#fcAllPw').onclick=async()=>{const L=facCusts().filter(o=>o.mobile&&!INV.acc[o.mobile]);if(!L.length)return note('همه رمز دارند');if(!confirm('برای '+fa(L.length)+' مشتری بدون رمز، رمز ساخته شود؟'))return;const out=[['نام','موبایل','رمز','پیام']];
   try{for(const o of L){const pw=invNewPw();await invSetPw(o.mobile,pw);out.push([o.name,o.mobile,pw,invMsg(o.name,o.mobile,pw)])}}catch(e){note('خطا: '+err(e),6000)}
   if(out.length>1){xfDlBlob('رمز-مشتریان.xlsx',buildXlsx([{name:'رمزها',rows:out}]));note('رمزها ساخته شد؛ فایل اکسل دانلود شد (فقط همین‌جا دیده می‌شود)',7000)}render()};
  $('#fcX').onclick=()=>xfDlBlob('مشتریان.xlsx',buildXlsx([{name:'مشتریان',rows:[['نام کامل','موبایل','تعداد فاکتور','جمع خرید','آخرین خرید']].concat(facCusts().sort((a,b)=>b.pay-a.pay).map(o=>[o.name,o.mobile,o.n,o.pay,o.last]))}]))}
 if(FAC.tab==='inv'){const rr=()=>{FAC.f=toEn($('#fvF').value.trim());FAC.t=toEn($('#fvT').value.trim());FAC.iq=$('#fvQ').value;render()};['#fvF','#fvT','#fvQ'].forEach(s=>$(s).onchange=rr);
  const go=()=>{FAC.doc=toEn($('#fvDoc').value.trim());const d=+FAC.doc;if(!d)return note('شمارهٔ سند را بنویسید');if(!POS.rows.some(r=>r.doc_no===d))return note('سندی با این شماره پیدا نشد',4000);posShow(d)};$('#fvGo').onclick=go;$('#fvDoc').onkeydown=e=>{if(e.key==='Enter')go()};
  const cl=$('#fvClr');if(cl)cl.onclick=()=>{FAC.cust='';render()};const pa=$('#fvPrintAll');if(pa)pa.onclick=()=>facPrintAll(facInvs());
  $$('[data-fm]').forEach(b=>b.onclick=()=>facCopyMsg(+b.dataset.fm));$$('[data-fl2]').forEach(b=>b.onclick=()=>facLottery(+b.dataset.fl2));
  $('#fvX').onclick=()=>xfDlBlob('فاکتورها.xlsx',buildXlsx([{name:'فاکتورها',rows:[['سند','فاکتور','تاریخ','ساعت','مشتری','موبایل','نقدی','کارت','اعتباری','بانک','تخفیف','ارزش افزوده','قابل پرداخت','صندوق','کاربر','سود']].concat(facInvs().map(r=>[r.doc_no,r.inv_no,r.jday,r.jtime,r.customer,r.mobile,r.cash,r.card,r.credit,r.bank,r.discount,r.vat,r.payable,r.register,r.cashier,r.profit]))}]))}
 if(FAC.tab==='lines'){const rd=()=>{FAC.lq={doc:$('#flDoc').value,bc:$('#flBc').value,name:$('#flName').value,grp:$('#flGrp').value,amt:$('#flAmt').value,cust:$('#flCust').value,f:$('#flF').value.trim(),t:$('#flT').value.trim()}};
  ['flDoc','flBc','flName','flGrp','flAmt','flCust','flF','flT'].forEach(id=>$('#'+id).onkeydown=e=>{if(e.key==='Enter'){rd();facLinesQuery()}});$('#flGo').onclick=()=>{rd();facLinesQuery()};
  $('#flClr').onclick=()=>{FAC.lq={doc:'',bc:'',name:'',grp:'',amt:'',cust:'',f:'',t:''};FAC.lrows=null;render()};
  const fx=$('#flX');if(fx)fx.onclick=()=>xfDlBlob('ریز-فاکتور.xlsx',buildXlsx([{name:'ریز فاکتور',rows:[['سند','فاکتور','تاریخ','ساعت','مشتری','بارکد','کالا','گروه','مقدار','قیمت واحد','تخفیف','مبلغ','میانگین خرید','سود']].concat(FAC.lrows.map(x=>[x.doc_no,x.inv_no,x.jday,x.jtime,x.customer,x.barcode,x.name,x.grp,x.qty,x.unit_price,x.discount,x.total,x.avg_buy,x.profit]))}]))}
 if(FAC.tab==='rep'){const rd=()=>{FAC.rf=toEn($('#frF').value.trim());FAC.rt=toEn($('#frT').value.trim());FAC.rm=$('#frM').value;const d=$('#frD');if(d)FAC.rdays=Math.max(1,Math.round(toNum(toEn(d.value))||30))};
  $('#frM').onchange=()=>{rd();render()};
  $('#frGo').onclick=async()=>{rd();note('در حال ساخت گزارش…',2500);try{FAC.rep=(await sb('/rest/v1/rpc/pos_item_report',{method:'POST',auth:true,body:{p_from:FAC.rf||'',p_to:FAC.rt||''}}))||[];render()}catch(e){note('خطا: '+err(e)+' — فایل pos-invoices-2.sql را اجرا کرده‌اید؟',7000)}};
  const fx=$('#frX');if(fx)fx.onclick=()=>xfDlBlob('گزارش-کالا.xlsx',buildXlsx([{name:'گزارش کالا',rows:[['بارکد','کالا','گروه','تعداد','فروش','سود','تعداد فاکتور','آخرین فروش']].concat(facRepList().map(x=>[x.barcode,x.name,x.grp,+x.qty,+x.sales,+x.profit,+x.docs,x.last_day]))}]))}
}

function posCust(mobile){return facCard(mobile)}
function posShow(doc){return facEdit(doc)}
/* ================= فاکتور قابل‌ویرایش + چاپ ۸ سانتی / A4 افقی / A5 افقی (قالب استاندارد و قالب جزئیات) ================= */
const C128=['212222','222122','222221','121223','121322','131222','122213','122312','132212','221213','221312','231212','112232','122132','122231','113222','123122','123221','223211','221132','221231','213212','223112','312131','311222','321122','321221','312212','322112','322211','212123','212321','232121','111323','131123','131321','112313','132113','132311','211313','231113','231311','112133','112331','132131','113123','113321','133121','313121','211331','231131','213113','213311','213131','311123','311321','331121','312113','312311','332111','314111','221411','431111','111224','111422','121124','121421','141122','141221','112214','112412','122114','122411','142112','142211','241211','221114','413111','241112','134111','111242','121142','121241','114212','124112','124211','411212','421112','421211','212141','214121','412121','111143','111341','131141','114113','114311','411113','411311','113141','114131','311141','411131','211412','211214','211232','2331112'];
function facBar(text){text=String(text||'').replace(/[^\x20-\x7e]/g,'');if(!text)return'';const v=[104];let sum=104;for(let i=0;i<text.length;i++){const x=text.charCodeAt(i)-32;v.push(x);sum+=x*(i+1)}v.push(sum%103,106);
 let x=0,r='';v.forEach(k=>{const p=C128[k];for(let j=0;j<p.length;j++){const w=+p[j];if(j%2===0)r+=`<rect x="${x}" y="0" width="${w}" height="40"/>`;x+=w}});
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${x} 40" preserveAspectRatio="none" style="width:100%;height:100%;display:block" fill="#000">${r}</svg>`}
const facPrefs=()=>{try{return Object.assign({mode:'std',size:'80'},JSON.parse(localStorage.getItem('facprint')||'{}'))}catch(e){return{mode:'std',size:'80'}}};
const facPrefSet=o=>{try{localStorage.setItem('facprint',JSON.stringify(Object.assign(facPrefs(),o)))}catch(e){}};
const FAC_SIZES=[['80','رسید ۸ سانتی'],['a5','A5 افقی'],['a4','A4 افقی']],FAC_MODES=[['std','استاندارد (مثل فاکتور صندوق)'],['det','جزئیات (بارکد، درصد تخفیف)']];
const facR=x=>Math.round((+x||0)*100)/100;
function facLine(x){const q=+x.qty||0,p=+x.unit_price||0,t=+x.total||0;return{id:x.id,bc:x.barcode||'',n:x.name||'',cons:+x.cons||0,q,sale:p,disc:Math.max(0,Math.round(q*p-t)),grp:x.grp,avg:x.avg_buy,orig:x}}
async function facLinesFor(docs){const out=new Map(),ids=[...docs];ids.forEach(d=>out.set(d,[]));
 for(let i=0;i<ids.length;i+=100){const r=await sb('/rest/v1/pos_lines?doc_no=in.('+ids.slice(i,i+100).join(',')+')&select=*&order=id.asc&limit=5000',{auth:true});(r||[]).forEach(x=>out.get(x.doc_no).push(facLine(x)))}
 const need=new Set();out.forEach(L=>L.forEach(l=>{if(!l.cons&&l.bc)need.add(l.bc)}));const bcs=[...need],pr=new Map();
 try{for(let i=0;i<bcs.length;i+=80){const r=await sb('/rest/v1/shop_products?barcode=in.('+bcs.slice(i,i+80).map(b=>encodeURIComponent(b)).join(',')+')&select=barcode,consumer_price&limit=2000',{auth:true});(r||[]).forEach(x=>pr.set(x.barcode,+x.consumer_price||0))}}catch(e){}
 out.forEach(L=>L.forEach(l=>{if(!l.cons)l.cons=pr.get(l.bc)||0}));return out}
function facModel(r,L){return{doc:r.doc_no,no:r.inv_no||r.doc_no,jday:r.jday||'',jtime:r.jtime||'',name:r.customer||'',mobile:r.mobile||'',cashier:r.cashier||'',extra:+r.discount||0,cash:+r.cash||0,card:+r.card||0,credit:+r.credit||0,bank:r.bank||'',lines:L}}
function facCalc(m){let q=0,sumC=0,sumF=0;m.lines.forEach(l=>{const f=(+l.q||0)*(+l.sale||0)-(+l.disc||0);l.fin=f;q+=+l.q||0;sumF+=f;sumC+=(+l.q||0)*((+l.cons)||(+l.sale)||0)});
 const pay=sumF-(+m.extra||0);return{q:facR(q),items:m.lines.length,sumC,sumF,pay,save:Math.max(0,sumC-pay)}}
const facPct=l=>l.cons>0?facR((l.cons-l.sale)/l.cons*100):0;
function facCss(size){const S={'80':{pg:'80mm auto',mg:'0',w:'76mm',fs:10.5,pad:'1mm'},a5:{pg:'A5 landscape',mg:'6mm',w:'100%',fs:11.5,pad:'0'},a4:{pg:'A4 landscape',mg:'8mm',w:'100%',fs:13.5,pad:'0'}}[size]||{};
 return `@page{size:${S.pg};margin:${S.mg}}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}body{font-family:Tahoma,Vazirmatn,sans-serif;font-size:${S.fs}px;line-height:1.55;color:#000;background:#fff}
.inv{width:${S.w};margin:${size==='80'?'0 2mm':'0 auto'};padding:${S.pad};page-break-after:always}.inv:last-child{page-break-after:auto}
.bx{border:1.6px solid #000;border-radius:5px;margin:0 0 4px;padding:3px 6px;overflow:hidden}.ttl{text-align:center;font-weight:700;font-size:1.15em}
.sel{display:flex;align-items:stretch;padding:0}.sel .vt{writing-mode:vertical-rl;transform:rotate(180deg);border-left:1.6px solid #000;padding:2px 3px;font-weight:700;text-align:center}.sel .sc{flex:1;padding:3px 6px}.sel h1{margin:2px 0;text-align:center;font-size:1.9em;font-weight:900}.sel .ad{font-size:.85em;text-align:center}.sel .tl{display:flex;justify-content:space-between;gap:6px;font-size:.85em;margin-top:3px}
.two{display:flex;padding:0;font-size:${size==='80'?'.9':'1'}em}.two>div{flex:1;padding:3px 6px}.two>div+div{border-right:1.6px solid #000}.cu{font-weight:700;font-size:1.05em}.cu .sub{font-weight:400;font-size:.9em}
.mid{text-align:center;font-weight:700;margin:6px 0 4px;font-size:1.05em}
table.it{width:100%;border-collapse:collapse;border:1.6px solid #000;margin-bottom:4px}table.it th{background:#2b2b3a;color:#fff;font-weight:700;padding:3px 2px;border:1px solid #000;font-size:.88em;text-align:center}table.it td{border:1.4px solid #000;padding:3px 3px;text-align:center;vertical-align:middle}table.it td.n{text-align:right}
table.it thead{display:table-header-group}table.it tr{page-break-inside:avoid}.bc{direction:ltr;display:inline-block;font-size:.82em;margin-left:6px;color:#222}.r2 td{font-size:.95em}.r1 td{background:#f1f1f1;font-weight:700}
.tt{display:flex;gap:4px;margin-bottom:4px}.tt>.bx{margin:0;flex:1;display:flex;justify-content:space-between;align-items:center}.big{font-size:1.45em;font-weight:900}.sv{font-size:.9em}.pay{font-size:.9em}
.ft{display:flex;gap:4px;align-items:stretch}.ft .brc{flex:${size==='80'?'1':'0 0 38%'};height:${size==='80'?'34px':'40px'};border:1.6px solid #000;border-radius:5px;padding:3px}.ft .us{flex:1;border:1.6px solid #000;border-radius:5px;padding:3px 6px;display:flex;align-items:center;font-weight:700}.ft2{text-align:center;font-size:.82em;margin-top:4px}`}
function facInvBlock(m,mode){const c=facCalc(m),cfg=invCfg(),det=mode==='det';
 const cust=m.name?esc(m.name):'مشتری بدون شماره',bal=m.credit?`اعتباری: ${fa(m.credit)} ریال`:'مانده حساب: ۰ تسویه';
 const rows=det?m.lines.map((l,i)=>`<tr class="r1"><td rowspan="2" style="width:6%">${fa(i+1)}</td><td colspan="5" class="n">${l.bc?`<span class="bc">${esc(l.bc)}</span>`:''}${esc(l.n)}</td></tr><tr class="r2"><td>${l.cons?fa(l.cons):'—'}</td><td>${faTxt(facR(l.q))}</td><td>${faTxt(facPct(l))}٪</td><td>${fa(l.sale)}</td><td><b>${fa(l.fin)}</b></td></tr>`).join('')
  :m.lines.map(l=>`<tr><td class="n">${esc(l.n)}</td><td style="width:9%">${faTxt(facR(l.q))}</td><td>${l.cons?fa(l.cons):'—'}</td><td>${fa(l.sale)}</td><td>${fa(l.fin)}</td></tr>`).join('');
 const head=det?`<tr><th rowspan="2" style="width:6%">ردیف</th><th colspan="5">بارکد / نام کالا</th></tr><tr><th>قیمت مصرف‌کننده</th><th>تعداد</th><th>درصد تخفیف</th><th>قیمت فروش</th><th>قیمت نهایی</th></tr>`
  :`<tr><th>نام کالا</th><th>مقدار</th><th>قیمت مصرف‌کننده</th><th>${esc(cfg.plabel||'قیمت فروش')}</th><th>مبلغ کل</th></tr>`;
 const pays=[];if(m.cash)pays.push(fa(m.cash)+' ریال نقدی');if(m.card)pays.push(fa(m.card)+' ریال '+(m.bank?'بانک '+esc(m.bank)+' ':'کارتخوان ')+'پرداخت');if(m.credit)pays.push(fa(m.credit)+' ریال اعتباری');
 return `<div class="inv"><div class="bx ttl">صورتحساب فروش کالا و خدمات</div>
 <div class="bx sel"><div class="vt">فروشنده</div><div class="sc"><h1>${esc(cfg.name)}</h1><div class="ad">${esc(cfg.addr)}</div><div class="tl">${cfg.tel?`<span>تلفن همراه: ${esc(faTxt(cfg.tel))}</span>`:''}${cfg.tel2?`<span>تلفن ثابت: ${esc(faTxt(cfg.tel2))}</span>`:''}</div></div></div>
 <div class="bx two"><div>تاریخ ثبت: <b>${faTxt(m.jday)}${m.jtime?' - '+faTxt(m.jtime):''}</b></div><div>شمارهٔ فاکتور: <b>${faTxt(String(m.no))}</b></div></div>
 <div class="bx cu">${cust}${m.mobile?` <span class="sub" style="direction:ltr;display:inline-block">${esc(faTxt(m.mobile))}</span>`:''}<div class="sub">${bal}</div></div>
 <div class="mid">مشخصات کالا یا خدمات مورد معامله</div>
 <table class="it"><thead>${head}</thead><tbody>${rows}</tbody></table>
 <div class="tt"><div class="bx"><span>مبلغ کل قبل از تخفیف</span><b>${fa(c.sumC)}</b></div>${c.save>0?`<div class="bx"><span>تخفیف</span><b>${fa(c.save)}</b></div>`:''}</div>
 <div class="tt"><div class="bx" style="flex:3"><span>قابل پرداخت:</span><span class="big">${fa(c.pay)}</span></div><div class="bx"><span>${det?'جمع تعداد':'جمع اقلام'}</span><b class="big" style="font-size:1.2em">${det?faTxt(c.q):fa(c.items)}</b></div></div>
 ${det?`<div class="tt"><div class="bx"><span>جمع اقلام</span><b>${fa(c.items)}</b></div><div class="bx"><span>جمع فروش</span><b>${fa(c.sumF)}</b></div></div>`:''}
 ${c.save>0?`<div class="bx sv">سود شما با خرید از این فروشگاه مبلغ: <b>${fa(c.save)}</b> ریال می‌باشد.</div>`:''}
 ${pays.length?`<div class="bx pay">${pays.join(' ، ')}</div>`:''}
 <div class="ft"><div class="brc">${facBar(String(m.no))}</div><div class="us">کاربر: ${esc(m.cashier||'')}</div></div>${cfg.foot?`<div class="ft2">${esc(cfg.foot)}</div>`:''}</div>`}
function facPrintModels(ms,o){o=Object.assign(facPrefs(),o||{});if(!ms.length)return;kbWin('فاکتور '+(ms[0].no||''),facCss(o.size),ms.map(m=>facInvBlock(m,o.mode)).join(''))}
async function facPrintDocs(docs){const o=facPrefs();try{const M=await facLinesFor(docs);facPrintModels(docs.map(d=>{const r=POS.rows.find(x=>x.doc_no===d);return facModel(r,M.get(d)||[])}),o)}catch(e){note('خطا: '+err(e),5000)}}
async function facPrintAll(L){if(!L.length)return;if(L.length>60&&!confirm(fa(L.length)+' فاکتور چاپ می‌شود. ادامه می‌دهید؟'))return;note('در حال آماده‌سازی…',2500);await facPrintDocs(L.slice().reverse().map(r=>r.doc_no))}
/* ----- ویرایشگر فاکتور ----- */
async function facEdit(doc){const r=POS.rows.find(x=>x.doc_no===doc);if(!r)return;let M;try{M=await facLinesFor([doc])}catch(e){return note('خطا: '+err(e),5000)}
 const m=facModel(r,M.get(doc)||[]),P=facPrefs(),keep=m.lines.map(l=>l.orig);
 const num=v=>{const x=toNum(toEn(String(v==null?'':v)));return x==null||!isFinite(x)?0:x};
 const lineHtml=(l,i)=>`<div class="card" style="margin:6px 0;padding:6px" data-li="${i}"><div class="row" style="gap:4px;flex-wrap:nowrap;align-items:flex-end"><div style="width:22px;text-align:center" class="muted">${fa(i+1)}</div><div class="fld" style="flex:0 0 36%;margin:0"><label>بارکد</label><input data-k="bc" data-nodate="1" value="${esc(l.bc)}" inputmode="numeric" style="direction:ltr"></div><div class="fld" style="flex:1;margin:0"><label>نام کالا</label><input data-k="n" data-nodate="1" value="${esc(l.n)}"></div><button class="btn sec sm" data-del="${i}" title="حذف ردیف">✕</button></div>
  <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:4px;margin-top:4px">${[['cons','قیمت مصرف‌کننده',l.cons],['q','تعداد',l.q],['pct','درصد تخفیف',facPct(l)],['sale','قیمت فروش',l.sale]].map(([k,lb,v])=>`<div class="fld" style="margin:0"><label style="font-size:.72em">${lb}</label><input data-k="${k}" data-nodate="1" inputmode="decimal" value="${esc(v)}"></div>`).join('')}<div class="fld" style="margin:0"><label style="font-size:.72em">قیمت نهایی</label><b data-fin style="display:block;padding:8px 2px">${fa((+l.q||0)*(+l.sale||0)-(+l.disc||0))}</b></div></div></div>`;
 const mm=modal(`<h2>🧾 فاکتور ${fa(m.no)} <span class="muted">· سند ${fa(doc)}</span></h2>
 <div class="hint">همهٔ بخش‌ها قابل ویرایش است. «چاپ» همین مقادیر را چاپ می‌کند؛ «ذخیره» در دیتابیس می‌نویسد (ورود دوبارهٔ اکسل همان سند را دوباره از اکسل می‌خواند).</div>
 <div class="row">${input('fe_name','نام مشتری',m.name,'data-nodate="1"')}${input('fe_mob','موبایل',m.mobile,'inputmode="tel" data-nodate="1"')}</div>
 <div class="row">${input('fe_day','تاریخ',m.jday,'inputmode="numeric"')}${input('fe_time','ساعت',m.jtime,'data-nodate="1"')}${input('fe_no','شمارهٔ فاکتور',m.no,'data-nodate="1" inputmode="numeric"')}${input('fe_cash','کاربر / صندوقدار',m.cashier,'data-nodate="1"')}</div>
 <h3 style="margin:8px 0 2px">اقلام</h3><div id="fe_lines">${m.lines.map(lineHtml).join('')}</div><button class="btn sec" id="fe_add">➕ افزودن کالا</button>
 <div class="card" style="margin:8px 0"><div class="row">${input('fe_extra','تخفیف روی کل فاکتور (ریال)',m.extra||'','data-nodate="1" inputmode="numeric"')}${input('fe_cashp','نقدی',m.cash||'','data-nodate="1" inputmode="numeric"')}${input('fe_cardp','کارت',m.card||'','data-nodate="1" inputmode="numeric"')}${input('fe_bank','نام بانک',m.bank,'data-nodate="1"')}${input('fe_cred','اعتباری',m.credit||'','data-nodate="1" inputmode="numeric"')}</div>
 <div id="fe_tot" class="hint" style="font-size:1em"></div></div>
 <div class="row"><div class="fld"><label>اندازه</label><select id="fe_sz">${FAC_SIZES.map(([k,l])=>`<option value="${k}" ${P.size===k?'selected':''}>${l}</option>`).join('')}</select></div><div class="fld"><label>قالب</label><select id="fe_md">${FAC_MODES.map(([k,l])=>`<option value="${k}" ${P.mode===k?'selected':''}>${l}</option>`).join('')}</select></div></div>
 <div class="row" style="margin-top:6px"><button class="btn" id="fe_print">🖨 چاپ</button><button class="btn" id="fe_save">💾 ذخیره</button><button class="btn sec" id="fe_cfg">⚙ سربرگ</button><button class="btn sec" id="fe_x">بستن</button></div>`);
 const g=id=>$('#'+id,mm);let busy=false;
 const sync=()=>{m.name=g('fe_name').value.trim();m.mobile=kcMob(g('fe_mob').value);m.jday=toEn(g('fe_day').value.trim());m.jtime=toEn(g('fe_time').value.trim());m.no=toEn(g('fe_no').value.trim())||m.no;m.cashier=g('fe_cash').value.trim();m.extra=num(g('fe_extra').value);m.cash=num(g('fe_cashp').value);m.card=num(g('fe_cardp').value);m.credit=num(g('fe_cred').value);m.bank=g('fe_bank').value.trim()};
 const tot=()=>{const c=facCalc(m);g('fe_tot').innerHTML=`جمع تعداد: <b>${faTxt(c.q)}</b> · جمع قبل از تخفیف: <b>${fa(c.sumC)}</b> · تخفیف: <b>${fa(c.save)}</b> · قابل پرداخت: <b>${fa(c.pay)}</b>`};
 const draw=()=>{g('fe_lines').innerHTML=m.lines.map(lineHtml).join('');bindLines();tot()};
 const upd=(card,l,k)=>{const f=(a,b)=>{const e=$('[data-k="'+a+'"]',card);if(e&&e!==document.activeElement)e.value=b};f('pct',facPct(l));f('sale',l.sale);$('[data-fin]',card).textContent=fa((+l.q||0)*(+l.sale||0)-(+l.disc||0))};
 const bindLines=()=>{$$('[data-li]',mm).forEach(card=>{const i=+card.dataset.li,l=m.lines[i];
  $$('input[data-k]',card).forEach(e=>e.oninput=()=>{const k=e.dataset.k;if(k==='bc'||k==='n')l[k]=e.value;else{const v=num(e.value);if(k==='cons'){l.cons=v}else if(k==='q'){l.q=v}else if(k==='sale'){l.sale=v}else if(k==='pct'){l.sale=Math.round(l.cons*(1-v/100))}upd(card,l,k)}tot()});
  const bc=$('[data-k="bc"]',card);bc.onchange=async()=>{const b=toEn(bc.value.trim());l.bc=b;if(!b)return;try{const x=await sb('/rest/v1/shop_products?barcode=eq.'+encodeURIComponent(b)+'&select=name,price,consumer_price&limit=1',{auth:true});if(x&&x[0]){if(!l.n){l.n=x[0].name||'';$('[data-k="n"]',card).value=l.n}if(!l.cons){l.cons=+x[0].consumer_price||0;$('[data-k="cons"]',card).value=l.cons}if(!l.sale){l.sale=+x[0].price||l.cons;$('[data-k="sale"]',card).value=l.sale}if(!l.q){l.q=1;$('[data-k="q"]',card).value=1}upd(card,l);tot()}else note('این بارکد در جدول کالا پیدا نشد؛ نام و قیمت را دستی بنویسید',3500)}catch(e){}};
  $('[data-del]',card).onclick=()=>{if(!confirm('این ردیف حذف شود؟'))return;m.lines.splice(i,1);draw()}})};
 bindLines();tot();['fe_extra','fe_cashp','fe_cardp','fe_cred'].forEach(id=>g(id).oninput=()=>{sync();tot()});
 kcBind(mm,'fe_mob','fe_name',null);
 g('fe_add').onclick=()=>{sync();m.lines.push({bc:'',n:'',cons:0,q:1,sale:0,disc:0});draw();const last=$$('[data-li]',mm).pop();if(last)last.scrollIntoView({block:'center'})};
 g('fe_sz').onchange=()=>facPrefSet({size:g('fe_sz').value});g('fe_md').onchange=()=>facPrefSet({mode:g('fe_md').value});
 g('fe_print').onclick=()=>{sync();facPrintModels([m],{size:g('fe_sz').value,mode:g('fe_md').value})};
 g('fe_cfg').onclick=facCfgModal;g('fe_x').onclick=()=>mm.close();
 g('fe_save').onclick=async()=>{if(busy)return;sync();if(m.mobile&&!kcOk(m.mobile))return note('شمارهٔ موبایل معتبر نیست');if(!m.lines.length&&!confirm('فاکتور بدون هیچ ردیفی ذخیره شود؟'))return;busy=true;const c=facCalc(m),now=new Date().toISOString();
  try{await posPost('pos_invoices',[{doc_no:doc,inv_no:Math.round(num(m.no))||null,jday:m.jday,jtime:m.jtime,customer:m.name,mobile:m.mobile||null,total:c.sumF,discount:m.extra,payable:c.pay,cash:m.cash,card:m.card,credit:m.credit,bank:m.bank||null,cashier:m.cashier||null,updated_at:now}],'doc_no');
   await sb('/rest/v1/pos_lines?doc_no=eq.'+doc,{method:'DELETE',auth:true,prefer:'return=minimal'});
   const rows=m.lines.map(l=>{const o=l.orig||{},av=l.avg!=null?+l.avg:null;return{doc_no:doc,inv_no:Math.round(num(m.no))||null,customer:m.name,barcode:l.bc,name:l.n,grp:l.grp||o.grp||null,qty:+l.q||0,unit_price:+l.sale||0,discount:+l.disc||0,vat:o.vat||0,total:l.fin,cons:+l.cons||null,avg_buy:av,profit:av!=null?Math.round(l.fin-(+l.q||0)*av):(o.profit==null?null:o.profit),final_profit:o.final_profit==null?null:o.final_profit,stock:o.stock==null?null:o.stock,jday:m.jday,jtime:m.jtime}});
   if(rows.length)await posPost('pos_lines',rows);
   Object.assign(r,{inv_no:Math.round(num(m.no))||null,jday:m.jday,jtime:m.jtime,customer:m.name,mobile:m.mobile||null,total:c.sumF,discount:m.extra,payable:c.pay,cash:m.cash,card:m.card,credit:m.credit,bank:m.bank||null,cashier:m.cashier||null});
   if(m.mobile&&m.name)kcSave(m.name,m.mobile);note('ذخیره شد ✓');mm.close();render()}catch(e){note('خطا: '+err(e)+(/cons/.test(String(e.message||e))?' — فایل pos-invoices-2.sql را اجرا کرده‌اید؟':''),7000)}busy=false}}

/* ================= تحلیل فروش: نمودار ساعتی، مقایسهٔ درصدی، سود روزانه (نقطه‌ای)، پرفروش‌ترین‌ها ================= */
const AN={day:'',metric:'pay',pr:7,bf:'',bt:'',bp:'7',best:null,loaded:false,loading:false,failed:null};
function anEnsure(){if(AN.loaded||AN.loading||AN.failed)return;AN.loading=true;posLoad().then(()=>{AN.loaded=true;AN.loading=false;render()}).catch(e=>{AN.loading=false;AN.failed=err(e);render()})}
const anAdd=(d,n)=>{const p=parseDate(d);return fmtD(d2j(j2d(p.y,p.m,p.d)+n))};
function anMonthBack(d){const p=parseDate(d);let y=p.y,m=p.m-1;if(m<1){m=12;y--}for(let k=Math.min(p.d,31);k>=1;k--){const q=d2j(j2d(y,m,k));if(q.m===m&&q.d===k)return fmtD(q)}return fmtD({y,m,d:1})}
function anIdx(){if(AN._i&&AN._n===POS.rows.length)return AN._i;const M=new Map();POS.rows.forEach(r=>{if(!r.jday)return;const o=M.get(r.jday)||{pay:0,n:0,profit:0,h:{}};o.pay+=+r.payable||0;o.n++;o.profit+=+r.profit||0;const h=parseInt(String(r.jtime||'').split(':')[0],10);if(h>=0&&h<24){const x=o.h[h]||(o.h[h]={pay:0,n:0});x.pay+=+r.payable||0;x.n++}M.set(r.jday,o)});AN._i=M;AN._n=POS.rows.length;return M}
const anDay=d=>anIdx().get(d)||{pay:0,n:0,profit:0,h:{}};
function anBars(day,metric){const cur=anDay(day).h,ghost=anDay(anAdd(day,-7)).h,k=metric==='n'?'n':'pay';const hs=[...Object.keys(cur),...Object.keys(ghost)].map(Number);let a=Math.min(8,...hs),b=Math.max(21,...hs);if(!isFinite(a))a=8;
 const W=700,H=260,L=64,R=8,T=16,B=34,n=b-a+1,bw=(W-L-R)/n,ph=H-T-B;let mx=1;for(let h=a;h<=b;h++)mx=Math.max(mx,(cur[h]||{})[k]||0,(ghost[h]||{})[k]||0);
 const fmt=v=>k==='n'?faTxt(v):abbrR(v);let s=`<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;direction:ltr" role="img" aria-label="نمودار ساعتی فروش">`;
 for(let i=0;i<=4;i++){const y=T+ph*(1-i/4);s+=`<line x1="${L}" x2="${W-R}" y1="${y}" y2="${y}" style="stroke:var(--line)"/><text x="${L-5}" y="${y+4}" text-anchor="end" font-size="10" style="fill:var(--muted)">${fmt(mx*i/4)}</text>`}
 for(let h=a;h<=b;h++){const x=L+(h-a)*bw,c=(cur[h]||{})[k]||0,g=(ghost[h]||{})[k]||0;
  if(g)s+=`<rect x="${x+bw*.08}" y="${T+ph-ph*g/mx}" width="${bw*.84}" height="${ph*g/mx}" fill="none" stroke="#999" stroke-dasharray="3 2"><title>${faTxt(h)}:۰۰ هفتهٔ قبل: ${fa(g)}</title></rect>`;
  if(c)s+=`<rect x="${x+bw*.2}" y="${T+ph-ph*c/mx}" width="${bw*.6}" height="${ph*c/mx}" style="fill:var(--primary,#2a6)"><title>ساعت ${faTxt(h)}: ${fa(c)}</title></rect><text x="${x+bw/2}" y="${T+ph-ph*c/mx-3}" text-anchor="middle" font-size="9" style="fill:var(--ink)">${fmt(c)}</text>`;
  s+=`<text x="${x+bw/2}" y="${H-B+14}" text-anchor="middle" font-size="10" style="fill:var(--ink)">${faTxt(h)}</text>`}
 return s+'</svg>'}
function anPctSvg(rows){const W=700,H=210,L=40,R=20,T=18,B=40,vals=rows.map(r=>r.p),mx=Math.max(10,...vals.map(v=>Math.abs(v||0))),ph=H-T-B,z=T+ph/2,bw=(W-L-R)/rows.length;
 let s=`<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;direction:ltr" role="img"><line x1="${L}" x2="${W-R}" y1="${z}" y2="${z}" style="stroke:var(--ink)"/>`;
 rows.forEach((r,i)=>{const x=L+i*bw,v=r.p;if(v==null){s+=`<text x="${x+bw/2}" y="${z-6}" text-anchor="middle" font-size="12" style="fill:var(--muted)">—</text>`}else{const h=Math.abs(v)/mx*(ph/2);s+=`<rect x="${x+bw*.25}" y="${v>=0?z-h:z}" width="${bw*.5}" height="${Math.max(h,1)}" style="fill:${v>=0?'var(--ok,#2a7)':'var(--bad,#d33)'}"/><text x="${x+bw/2}" y="${v>=0?z-h-4:z+h+13}" text-anchor="middle" font-size="12" font-weight="700" style="fill:var(--ink)">${faTxt(Math.abs(Math.round(v)))}٪${v<0?'−':'+'}</text>`}
  s+=`<text x="${x+bw/2}" y="${H-B+20}" text-anchor="middle" font-size="11" style="fill:var(--ink)">${esc(r.l)}</text>`});return s+'</svg>'}
function anDots(day,n){const pts=[];for(let i=n-1;i>=0;i--){const d=anAdd(day,-i),o=anDay(d);pts.push({d,v:o.profit,has:o.n>0})}
 const W=700,H=240,L=64,R=10,T=14,B=36,ph=H-T-B,vs=pts.map(p=>p.v),mx=Math.max(1,...vs),mn=Math.min(0,...vs),rg=(mx-mn)||1,Y=v=>T+ph*(1-(v-mn)/rg),bw=(W-L-R)/n;
 let s=`<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;direction:ltr" role="img">`;for(let i=0;i<=4;i++){const v=mn+rg*i/4,y=Y(v);s+=`<line x1="${L}" x2="${W-R}" y1="${y}" y2="${y}" style="stroke:var(--line)"/><text x="${L-5}" y="${y+4}" text-anchor="end" font-size="10" style="fill:var(--muted)">${v<0?'−':''}${abbrR(Math.abs(v))}</text>`}
 s+=`<line x1="${L}" x2="${W-R}" y1="${Y(0)}" y2="${Y(0)}" style="stroke:var(--ink)" stroke-dasharray="4 3"/>`;
 const pl=pts.filter(p=>p.has).map(p=>{const i=pts.indexOf(p);return `${L+i*bw+bw/2},${Y(p.v)}`}).join(' ');s+=`<polyline points="${pl}" fill="none" stroke="#999" stroke-dasharray="2 4"/>`;
 const step=Math.ceil(n/10);pts.forEach((p,i)=>{const x=L+i*bw+bw/2;if(p.has)s+=`<circle cx="${x}" cy="${Y(p.v)}" r="${n>10?3.5:5}" style="fill:${p.v>=0?'var(--ok,#2a7)':'var(--bad,#d33)'}"><title>${faTxt(p.d)}: ${fa(p.v)} ریال</title></circle>`;if(i%step===0||i===n-1)s+=`<text x="${x}" y="${H-B+14}" text-anchor="middle" font-size="9" style="fill:var(--ink)">${faTxt(p.d.slice(5))}</text>`});
 return {svg:s+'</svg>',sum:vs.reduce((a,b)=>a+b,0),neg:pts.filter(p=>p.has&&p.v<0).length}}
function viewAn(){
 if(AN.failed)return `<div class="card"><p>${esc(AN.failed)}</p><button class="btn block" id="anRetry">تلاش دوباره</button></div>`;
 if(!AN.loaded){anEnsure();return '<p class="muted">در حال بارگذاری…</p>'}
 const idx=anIdx(),days=[...idx.keys()].sort();if(!AN.day)AN.day=days.length?days[days.length-1]:fmtD(todayJ());
 const d=AN.day,cur=anDay(d),k=AN.metric==='n'?'n':'pay',base=[['روز قبل',anAdd(d,-1)],['همین روز هفتهٔ قبل',anAdd(d,-7)],['همین روز ماه قبل',anMonthBack(d)]].map(([l,dd])=>{const b=anDay(dd);const bv=b[k],p=bv>0?(cur[k]-bv)/bv*100:null;return{l,dd,b:bv,p}});
 const D=anDots(d,AN.pr),p0=parseDate(d);
 const B=AN.best,fm=v=>k==='n'?faTxt(v):fa(v);
 const bt=(title,L,key)=>`<div class="card"><h3>${title}</h3><div class="scroll"><table style="min-width:0"><tr><th>#</th><th>کالا</th><th>${key==='sales'?'مبلغ فروش (ریال)':'تعداد'}</th><th>${key==='sales'?'تعداد':'مبلغ فروش'}</th></tr>${L.map((x,i)=>`<tr><td>${fa(i+1)}</td><td style="text-align:right">${esc(x.name||x.barcode)}<div class="hint" style="margin:0;direction:ltr;text-align:right">${esc(x.barcode||'')}</div></td><td><b>${key==='sales'?fa(x.sales):faTxt(+x.qty)}</b></td><td>${key==='sales'?faTxt(+x.qty):fa(x.sales)}</td></tr>`).join('')||'<tr><td colspan="4" class="muted">—</td></tr>'}</table></div></div>`;
 return `<div class="card"><div class="row"><button class="btn sec sm" id="anP">◀ روز قبل</button><div class="fld"><label>روز</label><input id="anD" value="${esc(d)}" inputmode="numeric" data-date="1"></div><button class="btn sec sm" id="anN">روز بعد ▶</button><button class="btn sec sm" id="anT">امروز</button><div class="fld"><label>نمودار بر اساس</label><select id="anM"><option value="pay" ${k==='pay'?'selected':''}>مبلغ فروش</option><option value="n" ${k==='n'?'selected':''}>تعداد فاکتور</option></select></div></div>
 <div class="hint">${weekday(p0)} ${faTxt(d)} — ${fa(cur.n)} فاکتور · جمع فروش ${fa(cur.pay)} ریال · سود ${fa(cur.profit)} ریال. ستون‌های توپر: همین روز، خط‌چین: همین روز هفتهٔ قبل. ${days.length?'':'هنوز فاکتوری وارد نشده است.'}</div></div>
 <div class="card"><h3>📊 فروش ساعتی</h3>${anBars(d,k)}</div>
 <div class="card"><h3>📈 تغییر نسبت به گذشته (درصد)</h3>${anPctSvg(base)}<div class="scroll"><table style="min-width:0"><tr><th>مقایسه با</th><th>تاریخ</th><th>مقدار آن روز</th><th>امروز (روز انتخابی)</th><th>تغییر</th></tr>${base.map(r=>`<tr><td>${r.l}</td><td>${faTxt(r.dd)}</td><td>${fm(r.b)}</td><td>${fm(cur[k])}</td><td><b style="color:${r.p==null?'inherit':r.p>=0?'var(--ok,#2a7)':'var(--bad,#d33)'}">${r.p==null?'—':faTxt(Math.round(r.p*10)/10)+'٪'}</b></td></tr>`).join('')}</table></div></div>
 <div class="card"><div class="row" style="justify-content:space-between"><h3 style="margin:0">⚫ سود و زیان روزانه (نقطه‌ای)</h3><div class="row"><button class="btn ${AN.pr===7?'':'sec'} sm" data-ap="7">هفته</button><button class="btn ${AN.pr===30?'':'sec'} sm" data-ap="30">ماه</button></div></div>${D.svg}<div class="hint">${AN.pr===7?'۷':'۳۰'} روز منتهی به ${faTxt(d)} · جمع سود: <b style="color:${D.sum>=0?'var(--ok,#2a7)':'var(--bad,#d33)'}">${fa(D.sum)}</b> ریال · روزهای زیان‌ده: ${fa(D.neg)}. نقطهٔ قرمز یعنی آن روز زیان ثبت شده.</div></div>
 <div class="card"><h3>🏆 پرفروش‌ترین‌ها</h3><div class="row"><div class="fld"><label>از تاریخ</label><input id="abF" value="${esc(AN.bf)}" inputmode="numeric" placeholder="۱۴۰۵/۰۱/۰۱"></div><div class="fld"><label>تا تاریخ</label><input id="abT" value="${esc(AN.bt)}" inputmode="numeric"></div></div><div class="chips" style="margin:6px 0">${[['1','امروز'],['7','۷ روز'],['30','۳۰ روز'],['all','همه']].map(([v,l])=>`<button class="chip" data-ab="${v}">${l}</button>`).join('')}<button class="btn sm" id="abGo">ساخت گزارش</button></div></div>
 ${B?bt('بر اساس مبلغ فروش',B.byS,'sales')+bt('بر اساس تعداد فروش',B.byQ,'qty'):'<p class="muted">بازه را انتخاب کنید و «ساخت گزارش» را بزنید.</p>'}`}
async function anBest(){const f=toEn(($('#abF')||{}).value||'').trim(),t=toEn(($('#abT')||{}).value||'').trim();AN.bf=f;AN.bt=t;note('در حال ساخت گزارش…',2000);
 try{const R=(await sb('/rest/v1/rpc/pos_item_report',{method:'POST',auth:true,body:{p_from:f,p_to:t}}))||[];const L=R.filter(x=>+x.sales>0||+x.qty>0);AN.best={byS:L.slice().sort((a,b)=>b.sales-a.sales).slice(0,20),byQ:L.slice().sort((a,b)=>b.qty-a.qty).slice(0,20)};render()}catch(e){note('خطا: '+err(e)+' — فایل pos-invoices-2.sql را اجرا کرده‌اید؟',7000)}}
function bindAn(){const rt=$('#anRetry');if(rt)rt.onclick=()=>{AN.failed=null;render()};if(!AN.loaded||!$('#anD'))return;
 const set=v=>{const p=parseDate(toEn(v));if(p){AN.day=fmtD(p);render()}else note('تاریخ نامعتبر')};
 $('#anD').onchange=e=>set(e.target.value);$('#anP').onclick=()=>{AN.day=anAdd(AN.day,-1);render()};$('#anN').onclick=()=>{AN.day=anAdd(AN.day,1);render()};$('#anT').onclick=()=>{AN.day=fmtD(todayJ());render()};
 $('#anM').onchange=e=>{AN.metric=e.target.value;render()};$$('[data-ap]').forEach(b=>b.onclick=()=>{AN.pr=+b.dataset.ap;render()});
 $$('[data-ab]').forEach(b=>b.onclick=()=>{const v=b.dataset.ab,t=fmtD(todayJ());$('#abT').value=v==='all'?'':t;$('#abF').value=v==='all'?'':anAdd(t,-(+v-1))});$('#abGo').onclick=anBest}

/* ================= کارت هدیهٔ قرعه‌کشی (زمینهٔ مسکات + فونت لالهزار، متن‌ها قابل ویرایش) ================= */
const GIFT_DEF={t1:'کارت هدیه خرید ویژه',t2:'برندگان قرعه‌کشی',amt:5000000,brand:'افق پلاس',brand2:'کلاک',latin:'OFOGH + KALAK',size:'a6',n:1};
const giftGet=()=>{try{return Object.assign({},GIFT_DEF,JSON.parse(localStorage.getItem('giftcard')||'{}'))}catch(e){return Object.assign({},GIFT_DEF)}};
const giftSizes={a5:['A5 افقی (۲۱۰×۱۴۸)',190,'A5 landscape',8],a6:['A6 افقی (۱۴۸×۱۰۵)',136,'A6 landscape',6],'80':['رسید ۸ سانتی',74,'80mm auto',2]};
function giftHtml(g){const W=giftSizes[g.size][1],u=W/100,H=Math.round(W*1033/1612*10)/10,url=x=>new URL(x,location.href).href;
 const gift='<svg viewBox="0 0 64 64" style="width:11u;height:11u" fill="#000"><rect x="6" y="24" width="52" height="10"/><rect x="10" y="36" width="44" height="22"/><rect x="28" y="24" width="8" height="34" fill="#fff"/><path d="M32 24c-8-14-22-10-18-2 3 5 12 2 18 2zm0 0c8-14 22-10 18-2-3 5-12 2-18 2z" fill="none" stroke="#000" stroke-width="5"/></svg>'.replace(/11u/g,(11*u)+'mm');
 const card=`<div class="gc" style="--u:${u}mm;width:${W}mm;height:${H}mm"><img class="mk" src="${url('okmascot.jpg')}"><div class="tx"><div class="lt">${esc(g.latin)}</div><div class="br">${esc(g.brand)}<span class="b2">${esc(g.brand2)}</span></div><div class="l1">${esc(g.t1)}</div><div class="l2">${esc(g.t2)}</div></div><div class="am"><span class="gi">${gift}</span><span class="rl">ریال</span><span class="nm">${esc((+String(g.amt).replace(/[^\d]/g,'')||0).toLocaleString('en-US'))}</span></div></div>`;
 return Array.from({length:Math.max(1,Math.min(50,+g.n||1))},()=>card).join('')}
function giftCss(g){const S=giftSizes[g.size];return `@font-face{font-family:LZ;src:url('${new URL('Lalezar-Regular.otf',location.href).href}')}@page{size:${S[2]};margin:${S[3]}mm}*{-webkit-print-color-adjust:exact;print-color-adjust:exact;font-family:LZ,Tahoma,sans-serif!important}body{background:#fff}
.gc{position:relative;overflow:hidden;background:#fff;margin:0 auto 4mm;page-break-inside:avoid;direction:rtl;color:#000}.mk{position:absolute;left:1%;bottom:1%;height:84%;width:auto}.tx{position:absolute;right:3%;top:5%;width:58%;text-align:right;line-height:1}
.lt{direction:ltr;text-align:right;font-size:calc(var(--u)*4.4);letter-spacing:calc(var(--u)*.2);font-weight:700;margin-bottom:calc(var(--u)*1)}.br{font-size:calc(var(--u)*15);line-height:1;position:relative;padding-top:calc(var(--u)*3)}.b2{position:absolute;top:calc(var(--u)*-3);right:calc(var(--u)*17);font-size:calc(var(--u)*8);}
.l1{font-size:calc(var(--u)*7.6);margin-top:calc(var(--u)*5)}.l2{font-size:calc(var(--u)*7.6);margin-top:calc(var(--u)*2.6)}
.am{position:absolute;right:3%;bottom:3%;width:auto;display:flex;align-items:flex-end;gap:calc(var(--u)*1.5);direction:ltr}.nm{font-size:calc(var(--u)*10.5);line-height:1;direction:ltr;order:3}.rl{font-size:calc(var(--u)*4.6);order:2;margin:0 calc(var(--u)*1.5) calc(var(--u)*1.2) 0}.gi{order:1;line-height:0}`}
function giftPrint(g){const w=window.open('','_blank');if(!w)return note('پنجرهٔ چاپ مسدود شد؛ اجازهٔ پاپ‌آپ بدهید',4000);
 w.document.write(`<!doctype html><html dir="rtl" lang="fa"><meta charset="utf-8"><title>کارت هدیه</title><style>*{box-sizing:border-box}body{margin:0}${giftCss(g)}</style>${giftHtml(g)}`);w.document.close();
 const go=()=>{try{w.focus();w.print()}catch(e){}};const imgs=[...w.document.images].map(i=>i.complete?1:new Promise(r=>{i.onload=i.onerror=r}));
 Promise.all(imgs).then(()=>(w.document.fonts?Promise.all([w.document.fonts.load('20px LZ','کارت هدیه ۰۱۲۳۴۵۶۷۸۹'),w.document.fonts.ready]):1)).catch(()=>0).then(()=>setTimeout(go,300))}
function giftModal(){const g=giftGet();const m=modal(`<h2>🎁 کارت هدیهٔ قرعه‌کشی</h2><div class="hint">متن‌ها را عوض کنید و چاپ بگیرید. زمینه سفید با مسکات «OK» و فونت لالهزار است.</div>
 <div class="row">${input('gf_1','عنوان اول',g.t1,'data-nodate="1"')}</div><div class="row">${input('gf_2','عنوان دوم (برندگان…)',g.t2,'data-nodate="1"')}</div>
 <div class="chips" style="margin:4px 0">${['برندگان قرعه‌کشی','کارمندان فروشگاه','مشتریان ویژه','همکاران عزیز'].map(t=>`<button type="button" class="chip" data-gt="${t}">${t}</button>`).join('')}</div>
 <div class="row">${moneyIn('gf_a','مبلغ (ریال)',g.amt)}</div>
 <div class="row">${input('gf_b','نام فروشگاه',g.brand,'data-nodate="1"')}${input('gf_b2','کلمهٔ کوچک بالای نام',g.brand2,'data-nodate="1"')}${input('gf_l','متن لاتین',g.latin,'data-nodate="1"')}</div>
 <div class="row"><div class="fld"><label>اندازه</label><select id="gf_s">${Object.entries(giftSizes).map(([k,v])=>`<option value="${k}" ${g.size===k?'selected':''}>${v[0]}</option>`).join('')}</select></div>${input('gf_n','تعداد کارت',g.n,'inputmode="numeric" data-nodate="1"')}</div>
 <div class="card" style="padding:6px;overflow:auto"><div id="gf_pv" style="transform-origin:top right;direction:rtl"></div></div>
 <div class="row" style="margin-top:8px"><button class="btn" id="gf_p">🖨 چاپ</button><button class="btn sec" id="gf_x">بستن</button></div>`);
 const get=()=>({t1:$('#gf_1',m).value.trim(),t2:$('#gf_2',m).value.trim(),amt:toNum($('#gf_a',m).value)||0,brand:$('#gf_b',m).value.trim(),brand2:$('#gf_b2',m).value.trim(),latin:$('#gf_l',m).value.trim(),size:$('#gf_s',m).value,n:Math.max(1,Math.min(50,Math.round(toNum(toEn($('#gf_n',m).value))||1)))});
 /* پیش‌نمایش ساده: از همان HTML چاپی با مقیاس صفحه */
 const draw=()=>{const x=get();try{localStorage.setItem('giftcard',JSON.stringify(x))}catch(e){}const el=$('#gf_pv',m),pw=Math.max(240,Math.min(560,(m.querySelector('.box')||m).clientWidth-40)),mmW=giftSizes[x.size][1],k=pw/(mmW*3.78);el.innerHTML=`<style>${giftCss(x).replace(/@page\{[^}]*\}/,'').replace(/\*\{-webkit-print-color-adjust[^}]*\}/,'')}</style><div style="width:${Math.round(mmW*3.78*k)}px;height:${Math.round(mmW*1033/1612*3.78*k)}px;position:relative;overflow:hidden;border:1px dashed #bbb"><div style="transform:scale(${k});transform-origin:top right;position:absolute;right:0;top:0">${giftHtml(Object.assign({},x,{n:1}))}</div></div>`};
 ['gf_1','gf_2','gf_a','gf_b','gf_b2','gf_l','gf_s','gf_n'].forEach(id=>{$('#'+id,m).oninput=draw;$('#'+id,m).onchange=draw});$$('[data-gt]',m).forEach(b=>b.onclick=()=>{$('#gf_2',m).value=b.dataset.gt;draw()});
 $('#gf_p',m).onclick=()=>giftPrint(get());$('#gf_x',m).onclick=()=>m.close();draw()}

/* ================= گالری نمودارهای داشبورد ================= */
const GAL={days:30,grp:null,loaded:false,loading:false,failed:null};
function galEnsure(){if(GAL.loaded||GAL.loading||GAL.failed)return;GAL.loading=true;posLoad().then(()=>{GAL.loaded=true;GAL.loading=false;render()}).catch(e=>{GAL.loading=false;GAL.failed=err(e);render()})}
const galDon=(items,tot)=>items.length?`<div class="row" style="align-items:center">${chartDonut(items)}<div style="flex:1;min-width:180px">${items.map(x=>`<div class="row" style="justify-content:space-between;margin:3px 0"><span><span style="color:${x.color}">■</span> ${esc(x.name)}</span><span>${fa(x.v)} <small class="muted">(${faTxt((x.v/(tot||1)*100).toFixed(1))}٪)</small></span></div>`).join('')}</div></div>`:'<div class="muted">داده‌ای نیست</div>';
function galHeat(rows,days){const cnt=Array.from({length:7},()=>Array(24).fill(0));const t=todayJ(),tj=j2d(t.y,t.m,t.d);let mx=0;
 rows.forEach(r=>{const p=parseDate(r.jday||'');if(!p)return;const dj=j2d(p.y,p.m,p.d);if(tj-dj>days)return;const h=parseInt(String(r.jtime||'').split(':')[0],10);if(!(h>=0&&h<24))return;const g=d2g(dj),wd=(new Date(Date.UTC(g.gy,g.gm-1,g.gd)).getUTCDay()+1)%7;cnt[wd][h]++;mx=Math.max(mx,cnt[wd][h])});
 const WDN=['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه'];let a=8,b=22;const W=700,L=58,T=18,cw=(W-L-6)/(b-a+1),ch=24,H=T+7*ch+4;
 let s=`<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;direction:ltr" role="img" aria-label="نقشهٔ حرارتی ساعت و روز">`;
 for(let h=a;h<=b;h++)s+=`<text x="${L+(h-a)*cw+cw/2}" y="${T-5}" text-anchor="middle" font-size="9" style="fill:var(--ink)">${faTxt(h)}</text>`;
 WDN.forEach((n,d)=>{s+=`<text x="${L-4}" y="${T+d*ch+ch/2+4}" text-anchor="end" font-size="10" style="fill:var(--ink)">${n}</text>`;for(let h=a;h<=b;h++){const v=cnt[d][h],al=mx?v/mx:0;s+=`<rect x="${L+(h-a)*cw+1}" y="${T+d*ch+1}" width="${cw-2}" height="${ch-2}" rx="3" style="fill:var(--primary,#1F78B4);fill-opacity:${(0.06+al*0.94).toFixed(2)}"><title>${n} ساعت ${faTxt(h)}: ${fa(v)} فاکتور</title></rect>`;if(v&&al>.35)s+=`<text x="${L+(h-a)*cw+cw/2}" y="${T+d*ch+ch/2+3.5}" text-anchor="middle" font-size="9" style="fill:#fff">${faTxt(v)}</text>`}});
 return s+'</svg>'}
function viewGal(){
 if(GAL.failed)return `<div class="card"><p>${esc(GAL.failed)}</p><button class="btn block" id="galRetry">تلاش دوباره</button></div>`;
 if(!GAL.loaded){galEnsure();return '<p class="muted">در حال بارگذاری…</p>'}
 const N=GAL.days,t=todayJ(),today=fmtD(t),idx=anIdx(),labs=[],pay=[],avg=[],cnt=[];
 for(let i=N-1;i>=0;i--){const d=anAdd(today,-i),o=idx.get(d);labs.push(d.slice(5));pay.push(o?o.pay:0);cnt.push(o?o.n:0);avg.push(o&&o.n?Math.round(o.pay/o.n):0)}
 const from=anAdd(today,-(N-1)),R=POS.rows.filter(r=>(r.jday||'')>=from);
 const sm={cash:0,card:0,credit:0};R.forEach(r=>{sm.cash+=+r.cash||0;sm.card+=+r.card||0;sm.credit+=+r.credit||0});
 const pm=[{name:'نقدی',v:sm.cash,color:PAL[1]},{name:'کارت / پوز',v:sm.card,color:PAL[0]},{name:'اعتباری',v:sm.credit,color:PAL[2]}].filter(x=>x.v>0),ptot=pm.reduce((a,b)=>a+b.v,0);
 // روز هفته (میانگین فروش روزانه در بازه)
 const WDN=['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه'],ws=Array(7).fill(0),wn=Array(7).fill(0);
 for(let i=0;i<N;i++){const d=anAdd(today,-i),p=parseDate(d),g=d2g(j2d(p.y,p.m,p.d)),w=(new Date(Date.UTC(g.gy,g.gm-1,g.gd)).getUTCDay()+1)%7,o=idx.get(d);if(o){ws[w]+=o.pay;wn[w]++}}
 const wv=ws.map((v,i)=>wn[i]?Math.round(v/wn[i]):0);
 // ماهانه
 const MM=new Map();POS.rows.forEach(r=>{const k=String(r.jday||'').slice(0,7);if(k)MM.set(k,(MM.get(k)||0)+(+r.payable||0))});const mk=[...MM.keys()].sort().slice(-12);
 // سفارش‌های خرید به تفکیک شرکت
 const OF=anAdd(today,-(N-1)),ob=new Map();(S.orders||[]).forEach(o=>{const p=parseDate(o.buy_date||'');if(!p||fmtD(p)<OF)return;const k=o.company||'—';ob.set(k,(ob.get(k)||0)+(+o.amount||0))});
 const oi=[...ob.entries()].sort((a,b)=>b[1]-a[1]).slice(0,8).map(([n,v],i)=>({name:n,v,color:PAL[i]})).filter(x=>x.v>0),otot=oi.reduce((a,b)=>a+b.v,0);
 const gi=(GAL.grp||[]).map((x,i)=>({name:x.name,v:x.v,color:PAL[i%PAL.length]})),gt=gi.reduce((a,b)=>a+b.v,0);
 return `<div class="card"><div class="row"><b>بازهٔ نمودارها:</b>${[7,30,90].map(n=>`<button class="chip ${N===n?'on':''}" data-gd="${n}">${n===7?'هفتهٔ اخیر':n===30?'۳۰ روز اخیر':'۹۰ روز اخیر'}</button>`).join('')}</div><div class="hint">نمودارهای فروش از فاکتورهای صندوق می‌آیند؛ نمودار سفارش‌ها از ثبت سفارش‌ها. «تحلیل فروش» و «نمودارهای فروش» و «نمودار رشد» هم در همین بخش داشبورد هستند.</div></div>
 <div class="card"><h3>📈 فروش روزانه</h3>${chartStack(labs,[{name:'فروش',color:PAL[0],vals:pay}],null,240)}</div>
 <div class="card"><h3>🧺 میانگین سبد خرید روزانه (ریال)</h3>${chartStack(labs,[],[{name:'میانگین سبد',color:PAL[2],vals:avg}],220)}</div>
 <div class="card"><h3>🧾 تعداد فاکتور روزانه</h3>${chartStack(labs,[{name:'تعداد',color:PAL[5],vals:cnt}],null,200)}</div>
 <div class="grid2"><div class="card"><h3>💳 سهم روش پرداخت</h3>${galDon(pm,ptot)}</div><div class="card"><h3>🛒 خرید از شرکت‌ها (سفارش‌ها)</h3>${galDon(oi,otot)}</div></div>
 <div class="card"><h3>📅 میانگین فروش بر اساس روز هفته</h3>${chartStack(WDN,[{name:'میانگین',color:PAL[3],vals:wv}],null,220)}</div>
 <div class="card"><h3>🔥 شلوغ‌ترین ساعت‌ها (تعداد فاکتور)</h3>${galHeat(POS.rows,N)}<div class="hint">تیره‌تر یعنی فاکتور بیشتر.</div></div>
 <div class="card"><h3>🗓 فروش ماهانه (۱۲ ماه اخیر)</h3>${chartStack(mk.map(k=>k.slice(2)),[{name:'فروش',color:PAL[1],vals:mk.map(k=>MM.get(k))}],null,230)}</div>
 <div class="card"><h3>🏷 سهم گروه‌های کالایی از فروش</h3>${GAL.grp?galDon(gi,gt):'<button class="btn sec" id="galGrp">ساخت نمودار گروه‌ها</button><div class="hint">از اقلام فاکتورها در بازهٔ انتخابی ساخته می‌شود.</div>'}</div>`}
async function galGrp(){const t=fmtD(todayJ()),f=anAdd(t,-(GAL.days-1));try{const R=(await sb('/rest/v1/rpc/pos_item_report',{method:'POST',auth:true,body:{p_from:f,p_to:t}}))||[],M=new Map();R.forEach(x=>{if(+x.sales>0)M.set(x.grp||'بدون گروه',(M.get(x.grp||'بدون گروه')||0)+(+x.sales||0))});
 const L=[...M.entries()].sort((a,b)=>b[1]-a[1]),top=L.slice(0,9),rest=L.slice(9).reduce((a,b)=>a+b[1],0);GAL.grp=top.map(([name,v])=>({name,v})).concat(rest?[{name:'سایر',v:rest}]:[]);render()}catch(e){note('خطا: '+err(e)+' — فایل pos-invoices-2.sql را اجرا کرده‌اید؟',7000)}}
function bindGal(){const r=$('#galRetry');if(r)r.onclick=()=>{GAL.failed=null;render()};$$('[data-gd]').forEach(b=>b.onclick=()=>{GAL.days=+b.dataset.gd;GAL.grp=null;render()});const g=$('#galGrp');if(g)g.onclick=galGrp}

const KBS_V={'sales.gal':viewGal,'sales.an':viewAn,'sales.fac':viewFac,'sales.pos':viewPos,'sales.inv':viewInv,'sales.kb':viewKb,'sales.lot':viewLt,'sales.cust':viewCust,'hr.shift':viewShift},KBS_B={'sales.gal':bindGal,'sales.an':bindAn,'sales.fac':bindFac,'sales.pos':bindPos,'sales.inv':bindInv,'sales.kb':bindKb,'sales.lot':bindLt,'sales.cust':bindCust,'hr.shift':bindShift};
/* ================= چرخ‌دنده‌ی جدول‌ها: جابه‌جایی/پنهان‌کردن ستون و مرتب‌سازی (برای همهٔ لیست‌ها) ================= */
const ENH=(()=>{let busy=false,timer=null;
 const PK='tblpref';const ld=()=>{try{return JSON.parse(localStorage.getItem(PK)||'{}')}catch(e){return{}}},sv=o=>{try{localStorage.setItem(PK,JSON.stringify(o))}catch(e){}};
 const ctx=t=>t.closest('.omodal')?'m':(S.sec+'.'+(S.subs&&S.subs[S.sec]||''));
 const names=t=>{const seen={};return [...t.rows[0].cells].map((c,i)=>{let n=c.textContent.trim().replace(/\s+/g,' ')||('ستون '+(i+1));seen[n]=(seen[n]||0)+1;return seen[n]>1?n+' #'+seen[n]:n})};
 const eligible=t=>{if(t.dataset.noenh!==undefined||t.closest('[data-noenh]'))return false;const R=t.rows;if(R.length<2)return false;const h=R[0];if(h.cells.length<2||![...h.cells].every(c=>c.tagName==='TH'))return false;
  if([...h.cells].some(c=>/sticky/.test(c.getAttribute('style')||'')))return false;
  let ok=0;for(let i=1;i<R.length;i++){const r=R[i];if(r.cells.length===1&&(+r.cells[0].getAttribute('colspan')||1)>=h.cells.length)continue;if(r.cells.length!==h.cells.length||r.querySelector('[colspan],[rowspan]'))return false;ok++}return ok>0};
 const val=c=>{const x=toEn((c.dataset&&c.dataset.v)||c.textContent).replace(/[,٬،\s]/g,'');return x};
 const cmp=(a,b,dir)=>{const na=/^-?\d+(\.\d+)?$/.test(a),nb=/^-?\d+(\.\d+)?$/.test(b);let r;if(na&&nb)r=parseFloat(a)-parseFloat(b);else if(a===''||b==='')r=a===b?0:(a===''?1:-1)*(dir);else r=a.localeCompare(b,'fa');return r*dir};
 function apply(t,pref){const nm=t.dataset.nm?JSON.parse(t.dataset.nm):names(t);const ord=(pref.order||[]).filter(x=>nm.includes(x));nm.forEach(x=>{if(!ord.includes(x))ord.push(x)});
  const perm=ord.map(n=>nm.indexOf(n)),hid=new Set(pref.hidden||[]);
  [...t.rows].forEach(r=>{const cs=[...r.cells];if(cs.length!==perm.length)return;perm.forEach(i=>r.appendChild(cs[i]));[...r.cells].forEach((c,k)=>{c.style.display=hid.has(ord[k])?'none':''})});
  if(pref.sort&&ord.includes(pref.sort.c)){const k=ord.indexOf(pref.sort.c),dir=pref.sort.d==='desc'?-1:1;const rows=[...t.rows].slice(1).filter(r=>r.cells.length===perm.length);if(!rows.length)return;
   rows.map((r,i)=>({r,i,v:val(r.cells[k])})).sort((x,y)=>cmp(x.v,y.v,dir)||x.i-y.i).forEach(x=>x.r.parentNode.appendChild(x.r))}
  [...t.rows[0].cells].forEach((th,k)=>{if(th.hasAttribute('data-as')||th.hasAttribute('data-os')||th.hasAttribute('data-sort'))return;const n=ord[k];th.style.cursor='pointer';th.title='کلیک: مرتب‌سازی';th.querySelectorAll('.srt').forEach(e=>e.remove());if(pref.sort&&pref.sort.c===n){const s=document.createElement('span');s.className='srt';s.textContent=pref.sort.d==='desc'?' ▼':' ▲';th.appendChild(s)}
   th.onclick=e=>{if(e.target.closest('button,input,select,a'))return;const all=ld(),key=t.dataset.ek,p=all[key]||{};p.sort=(p.sort&&p.sort.c===n)?(p.sort.d==='asc'?{c:n,d:'desc'}:null):{c:n,d:'asc'};if(!p.sort)delete p.sort;all[key]=p;sv(all);rerender()}});
  t.dataset.ord=JSON.stringify(ord)}
 const rerender=()=>{try{render()}catch(e){}};
 function dlg(t){const all=ld(),key=t.dataset.ek,p=all[key]||{},nm=JSON.parse(t.dataset.nm),ord=JSON.parse(t.dataset.ord);const hid=new Set(p.hidden||[]);let cur=ord.slice();
  const draw=()=>`<h2>⚙ ستون‌ها و ترتیب</h2><div class="hint">با ▲▼ ستون‌ها را جابه‌جا کنید، با تیک نمایش/پنهان کنید. مرتب‌سازی: روی عنوان ستون در خود جدول هم کلیک کنید.</div>${cur.map((n,i)=>`<div class="row" style="align-items:center;border-bottom:1px solid var(--line);padding:4px 0"><label style="flex:1"><input type="checkbox" data-cv="${i}" ${hid.has(n)?'':'checked'}> ${esc(n.replace(/ #\d+$/,''))}</label><button class="btn sec sm" data-up="${i}" ${i?'':'disabled'}>▲</button><button class="btn sec sm" data-dn="${i}" ${i<cur.length-1?'':'disabled'}>▼</button></div>`).join('')}
   <div class="row" style="margin-top:10px"><div class="fld"><label>مرتب‌سازی بر اساس</label><select id="en_sc"><option value="">— بدون —</option>${cur.map(n=>`<option value="${esc(n)}" ${p.sort&&p.sort.c===n?'selected':''}>${esc(n.replace(/ #\d+$/,''))}</option>`).join('')}</select></div><div class="fld"><label>جهت</label><select id="en_sd"><option value="asc" ${p.sort&&p.sort.d==='asc'?'selected':''}>صعودی</option><option value="desc" ${p.sort&&p.sort.d==='desc'?'selected':''}>نزولی</option></select></div></div>
   <div class="row" style="margin-top:10px"><button class="btn" id="en_s">ذخیره</button><button class="btn sec" id="en_r">بازنشانی</button><button class="btn sec" id="en_c">بستن</button></div>`;
  const m=modal(draw());const bind=()=>{$('#en_c',m).onclick=()=>m.close();
   $$('[data-up]',m).forEach(b=>b.onclick=()=>{const i=+b.dataset.up;[cur[i-1],cur[i]]=[cur[i],cur[i-1]];m.querySelector('.box').innerHTML=draw();bind()});$$('[data-dn]',m).forEach(b=>b.onclick=()=>{const i=+b.dataset.dn;[cur[i+1],cur[i]]=[cur[i],cur[i+1]];m.querySelector('.box').innerHTML=draw();bind()});
   $$('[data-cv]',m).forEach(c=>c.onchange=()=>{const n=cur[+c.dataset.cv];c.checked?hid.delete(n):hid.add(n)});
   $('#en_r',m).onclick=()=>{delete all[key];sv(all);m.close();rerender()};
   $('#en_s',m).onclick=()=>{const sc=$('#en_sc',m).value;all[key]={order:cur,hidden:[...hid],sort:sc?{c:sc,d:$('#en_sd',m).value}:undefined};if(!sc)delete all[key].sort;sv(all);m.close();rerender()}};bind()}
 function run(){if(busy)return;busy=true;try{const all=ld();document.querySelectorAll('table').forEach(t=>{if(t.dataset.enh)return;if(!eligible(t)){t.dataset.enh='0';return}
   t.dataset.enh='1';const nm=names(t);t.dataset.nm=JSON.stringify(nm);t.dataset.ek=ctx(t)+'|'+nm.join('~');apply(t,all[t.dataset.ek]||{});
   const host=t.closest('.scroll')||t;if(host.previousElementSibling&&host.previousElementSibling.classList.contains('tgear'))return;
   const bar=document.createElement('div');bar.className='tgear';bar.style.cssText='display:flex;justify-content:flex-start;margin:2px 0';bar.innerHTML='<button type="button" class="chip" style="font-size:.8em;padding:2px 10px" title="ستون‌ها و مرتب‌سازی">⚙ ستون‌ها</button>';bar.firstChild.onclick=()=>dlg(t);host.parentNode.insertBefore(bar,host)})}catch(e){}busy=false}
 const sched=()=>{clearTimeout(timer);timer=setTimeout(run,80)};
 new MutationObserver(m=>{if(busy)return;if(m.some(x=>[...x.addedNodes].some(n=>n.nodeType===1&&(n.matches('table,.card,div,dialog,section')||n.querySelector&&n.querySelector('table')))))sched()}).observe(document.body,{childList:true,subtree:true});
 sched();return{run:sched}})();

return {role:()=>role,punch:punchDo,punchSet:punchSet,punchView,perms,ownerView,clerkView,clerkLogin,bind,reset,boot,retry,refresh,sec:secGo,sub:subGo,grp:grpGo,item:itemGo,newOrder:()=>openOrder(),afterLogin:async()=>{role=null;S.loaded=false;S.failed=null;await loadMe()}};
})();

/* ===================================================================
   صفحه عمومی مشتری افق پلاس  (آدرس:  ...?shop )
   - مشتری فقط همین صفحه را می‌بیند؛ بخش‌های مدیریت/ویزیتور/سفارش نمایش داده نمی‌شود.
   - محتوا و ظاهر از «مدیر ← صفحه مشتری» قابل تغییر است و در جدول settings
     (کلیدهای shop_draft و shop_live) ذخیره می‌شود؛ نیازی به SQL ندارد.
   =================================================================== */
const SHOP=(function(){
'use strict';
const KL='shop_live',KD='shop_draft',CK='shop_cache_v2';
const str=v=>String(v==null?'':v);
const rid=()=>'s'+Math.random().toString(36).slice(2,7);
const clone=o=>JSON.parse(JSON.stringify(o));
const ser=o=>JSON.stringify(o);
const hex=c=>/^#[0-9a-f]{6}$/i.test(str(c))?str(c):null;

const TYPES={hero:'سربرگ اصلی',social:'راه‌های ارتباطی',branches:'شعب و فروشگاه‌ها',offers:'تخفیف‌ها و پیشنهادهای ویژه',text:'متن / معرفی',form:'فرم پیام به مدیریت',order:'دکمه سفارش آنلاین',footer:'پایین صفحه'};
const TICON={hero:'🏷️',social:'📱',branches:'📍',offers:'🔥',text:'📝',form:'✉️',order:'🛒',footer:'🔻'};
const KINDS={instagram:['اینستاگرام','صفحه رسمی افق پلاس'],telegram:['تلگرام','کانال اطلاع‌رسانی'],bale:['بله','ارتباط و دریافت پیام'],eitaa:['ایتا','کانال افق پلاس'],whatsapp:['واتساپ','پیام مستقیم'],rubika:['روبیکا','کانال افق پلاس'],phone:['تماس تلفنی','تماس با ما'],website:['وب‌سایت','سایت رسمی فروشگاه'],email:['ایمیل','ارسال ایمیل'],other:['لینک دیگر','']};
const PH={instagram:'نام کاربری، مثلاً ofoghplus',telegram:'نام کاربری یا لینک کانال',bale:'آیدی یا لینک کانال',eitaa:'آیدی یا لینک کانال',rubika:'آیدی یا لینک کانال',whatsapp:'شماره، مثلاً 09121234567',phone:'شماره تلفن',website:'آدرس سایت',email:'آدرس ایمیل',other:'لینک کامل (https://…)'};
const BGS=[['none','بدون پس‌زمینه'],['white','کارت سفید'],['soft','رنگ ملایم'],['primary','رنگ اصلی'],['accent','رنگ تأکید']];
const SVG={
 instagram:'<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>',
 telegram:'<path d="m21 3-7.2 18-3.7-7.1L3 10.2 21 3Z"/><path d="m10.1 13.9 5-5"/>',
 bale:'<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v9a2.5 2.5 0 0 1-2.5 2.5H11l-5 4v-4.2A2.5 2.5 0 0 1 4 14.5Z"/>',
 eitaa:'<path d="M12 3a9 9 0 1 0 9 9"/><path d="M16 8v5a2 2 0 0 0 4 0V9a8 8 0 1 0 1 6"/>',
 whatsapp:'<path d="M20 11.5a8 8 0 0 1-11.8 7L4 20l1.5-4A8 8 0 1 1 20 11.5Z"/><path d="M9 9c1 3 2 4 5 5l1-1 2 1"/>',
 website:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
 rubika:'<rect x="4" y="4" width="16" height="16" rx="4"/><path d="m10 8.5 6 3.5-6 3.5Z"/>',
 phone:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v3a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2Z"/>',
 email:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m3 8 9 6 9-6"/>',
 other:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'
};
const PCOLS={phone:'#1030e8',email:'#1030e8',whatsapp:'#0a9a14',bale:'#0a9a14',eitaa:'#0a9a14',telegram:'#0a9a14',instagram:'#f50000',rubika:'#f50000',website:'#d400f0',other:'#d400f0'};
const PCOL=k=>PCOLS[k]||'#1030e8';
const ptxt=c=>{const h=hex(c)||'#000000',r=parseInt(h.slice(1,3),16),g=parseInt(h.slice(3,5),16),b=parseInt(h.slice(5,7),16);return (0.299*r+0.587*g+0.114*b)>170?'#111':'#fff'};
const ico=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${SVG[k]||SVG.other}</svg>`;

/* ---------- محتوای پیش‌فرض (مطابق طرح اولیه) ---------- */
const DEF=()=>({v:2,pageTitle:'ارتباط با افق پلاس',theme:{primary:'#b91c2c',accent:'#e11d48',bg:'#f5f6f8'},sections:[
 {id:'hero1',type:'hero',enabled:true,logo:'افق',logoImg:'',brand:'افق پلاس',slogan:'خرید هوشمند یعنی افق',intro:'به صفحه رسمی ارتباط با افق پلاس خوش آمدید. از اینجا می‌توانید شعب، راه‌های تماس، شبکه‌های اجتماعی و پیام خود را به‌سادگی پیدا کنید.',cta:'',ctaTo:'',bgImg:''},
 {id:'soc1',type:'social',enabled:true,title:'راه‌های ارتباطی',sub:'همیشه در دسترس شما',layout:'pills',bg:'none',items:['instagram','telegram','bale','eitaa','whatsapp','website'].map(k=>({kind:k,label:'',sub:KINDS[k][1],value:''}))},
 {id:'brn1',type:'branches',enabled:true,title:'شعب افق پلاس',sub:'اطلاعات و مسیر دسترسی',bg:'none',note:'',items:[{name:'افق پلاس کلاک',status:'شعبه فعال',address:'',hours:'',phone:'',map:'',img:''}]},
 {id:'ofr1',type:'offers',enabled:false,title:'تخفیف‌ها و پیشنهادهای ویژه',sub:'پیشنهادهای روز افق پلاس',bg:'none',items:[{badge:'ویژه',title:'',text:'',img:'',link:'',linkText:'مشاهده'}]},
 {id:'frm1',type:'form',enabled:true,title:'ارسال پیام به افق پلاس',sub:'پیشنهاد، انتقاد یا درخواست',bg:'none',topics:'پیشنهاد\nانتقاد یا شکایت\nپیگیری سفارش\nهمکاری\nاستخدام\nسایر موارد',btn:'ثبت پیام',note:'',mode:'channel',kind:'whatsapp',target:''},
 {id:'ord1',type:'order',enabled:true,title:'سفارش آنلاین',sub:'کالا را انتخاب کنید و پیش‌فاکتور بگیرید',bg:'none',btn:'شروع سفارش آنلاین'},
 {id:'ftr1',type:'footer',enabled:true,text:'افق پلاس · خرید هوشمند یعنی افق',visitText:''}
]});
const NEWITEM={social:()=>({kind:'instagram',label:'',sub:KINDS.instagram[1],value:''}),branches:()=>({name:'',status:'',address:'',hours:'',phone:'',map:'',img:''}),offers:()=>({badge:'',title:'',text:'',img:'',link:'',linkText:'مشاهده'})};
const NEWSEC={
 social:()=>({type:'social',title:'راه‌های ارتباطی',sub:'',layout:'pills',bg:'none',items:[NEWITEM.social()]}),
 branches:()=>({type:'branches',title:'شعب',sub:'',bg:'none',note:'',items:[NEWITEM.branches()]}),
 offers:()=>({type:'offers',title:'تخفیف‌ها و پیشنهادهای ویژه',sub:'',bg:'none',items:[NEWITEM.offers()]}),
 text:()=>({type:'text',title:'درباره ما',sub:'',bg:'none',body:''}),
 form:()=>({type:'form',title:'ارتباط با مدیریت',sub:'',bg:'none',topics:'پیشنهاد\nانتقاد یا شکایت\nسایر موارد',btn:'ارسال پیام',note:'',mode:'channel',kind:'whatsapp',target:''}),
 hero:()=>({type:'hero',logo:'افق',logoImg:'',brand:'',slogan:'',intro:'',cta:'',ctaTo:'',bgImg:''}),
 order:()=>({type:'order',title:'سفارش آنلاین',sub:'کالا را انتخاب کنید و پیش‌فاکتور بگیرید',bg:'none',btn:'شروع سفارش آنلاین'}),
 footer:()=>({type:'footer',text:'',visitText:''})
};

function norm(c){
 c=(c&&typeof c==='object')?c:{};const d=DEF();
 let secs=Array.isArray(c.sections)?c.sections:d.sections;
 secs=secs.filter(s=>s&&typeof s==='object'&&TYPES[s.type]).slice(0,40).map(s=>{
  const o=Object.assign({},s);
  o.id=str(o.id).replace(/\W/g,'')||rid();o.enabled=o.enabled!==false;
  if(['social','branches','offers'].includes(o.type))o.items=(Array.isArray(o.items)?o.items:[]).filter(x=>x&&typeof x==='object').slice(0,60);
  return o});
 const seen={};secs.forEach(s=>{while(seen[s.id])s.id=rid();seen[s.id]=1});
 return {v:2,pageTitle:str(c.pageTitle||d.pageTitle),theme:Object.assign({},d.theme,(c.theme&&typeof c.theme==='object')?c.theme:{}),sections:secs};
}
function parseVal(v){if(v&&typeof v==='object')return v;try{return JSON.parse(v)}catch(e){return null}}

/* ---------- لینک‌های امن ---------- */
const imgOk=u=>{u=str(u).trim();return /^(https?:\/\/|data:image\/(jpeg|png|webp);base64,)/i.test(u)||/^[\w\-./]+\.(png|jpe?g|webp|gif|svg)$/i.test(u)};
const linkOk=u=>/^(https?:\/\/|tel:|mailto:|sms:)/i.test(str(u).trim());
const geoOf=b=>{const num=v=>{const n=parseFloat(String(v).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));return isFinite(n)?n:null};
 let m=str(b.coords).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/٫/g,'.').match(/(-?\d{1,3}(?:\.\d+)?)\s*[,،\s]\s*(-?\d{1,3}(?:\.\d+)?)/);if(!m){const u=str(b.map);m=u.match(/@(-?\d{1,3}\.\d+),(-?\d{1,3}\.\d+)/)||u.match(/[?&](?:q|query|ll|destination|center)=(-?\d{1,3}\.\d+)(?:,|%2C)(-?\d{1,3}\.\d+)/i)||u.match(/!3d(-?\d{1,3}\.\d+)!4d(-?\d{1,3}\.\d+)/)||u.match(/[?&]lat=(-?\d{1,3}\.\d+)&(?:lng|lon)=(-?\d{1,3}\.\d+)/i)}
 if(!m)return null;const a=num(m[1]),c=num(m[2]);if(a==null||c==null||Math.abs(a)>90||Math.abs(c)>180)return null;return {lat:a,lng:c}};
const linkUrl=u=>{u=str(u).trim();return /^https?:\/\//i.test(u)?u:''};
const intl=p=>{const d=normPhone(p);return d.charAt(0)==='0'?'98'+d.slice(1):d};
function hrefOf(kind,v){
 v=str(v).trim();if(!v)return '';
 if(/^https?:\/\//i.test(v))return v;
 if((kind==='website'||kind==='other')&&/^[a-z][a-z0-9+.\-]*:/i.test(v)&&!/^(tel|mailto):/i.test(v))return '';
 const h=encodeURIComponent(v.replace(/^@/,'').replace(/\s/g,''));
 switch(kind){
  case 'instagram':return 'https://instagram.com/'+h;
  case 'telegram':return 'https://t.me/'+h;
  case 'bale':return 'https://ble.ir/'+h;
  case 'eitaa':return 'https://eitaa.com/'+h;
  case 'rubika':return 'https://rubika.ir/'+h;
  case 'whatsapp':return 'https://wa.me/'+intl(v);
  case 'phone':return /^tel:/i.test(v)?v:'tel:+'+intl(v);
  case 'email':return /^mailto:/i.test(v)?v:'mailto:'+v;
  case 'website':return 'https://'+v.replace(/^\/+/,'');
  default:return /^(tel:|mailto:)/i.test(v)?v:'https://'+v.replace(/^\/+/,'');
 }
}
const tgt=h=>/^https?:/i.test(h)?' target="_blank" rel="noopener noreferrer"':'';

/* ---------- نمایش صفحه ---------- */
const head=s=>s.title?`<div class="sec-head"><h2>${esc(s.title)}</h2>${s.sub?`<span class="hint">${esc(s.sub)}</span>`:''}</div>`:'';
const emptyHint=(s,t)=>`${head(s)}<p class="note">${esc(t)} — در نمای مشتری این بخش نمایش داده نمی‌شود.</p>`;
const R={
 hero(s,prev,cfg){
  const bg=imgOk(s.bgImg)?`<img class="hbg" src="${esc(s.bgImg)}" alt="">`:'';
  const lg=imgOk(s.logoImg)?`<img src="${esc(s.logoImg)}" alt="">`:esc(s.logo||'');
  let cta='';
  if(s.cta&&s.ctaTo){const t=cfg.sections.find(x=>x.id===s.ctaTo&&x.enabled!==false);if(t)cta=`<button class="cta" type="button" onclick="SHOP.go('${t.id}')">${esc(s.cta)}</button>`}
  return `<div class="hero">${bg}<div class="brand"><div class="logo">${lg}</div><div><h1>${esc(s.brand)}</h1>${s.slogan?`<p class="tagl">${esc(s.slogan)}</p>`:''}</div></div>${s.intro?`<p class="intro">${esc(s.intro)}</p>`:''}${cta}</div>`;
 },
 social(s,prev){
  const L=(s.items||[]).map(it=>{const k=KINDS[it.kind]?it.kind:'other';return {k,label:it.label||KINDS[k][0],sub:str(it.sub),href:hrefOf(k,it.value),color:hex(it.color)||PCOL(k),val:/^(phone|whatsapp|email)$/.test(k)?str(it.value):''}}).filter(x=>x.href&&linkOk(x.href));
  if(!L.length)return prev?emptyHint(s,'هنوز هیچ لینکی وارد نشده'):'';
  let body;
  if(s.layout==='icons')body=`<div class="lay-i">${L.map(x=>`<a class="icn" href="${esc(x.href)}"${tgt(x.href)}><span class="ico">${ico(x.k)}</span>${esc(x.label)}</a>`).join('')}</div>`;
  else if(s.layout==='pills')body=L.map(x=>`<a class="pill" style="--pc:${x.color};--pt:${ptxt(x.color)}" href="${esc(x.href)}"${tgt(x.href)}><span class="pi">${ico(x.k)}</span><span class="pl">${esc(x.label)}</span>${x.val?`<span class="pnum" dir="ltr">${esc(x.val)}</span>`:''}</a>`).join('');
  else if(s.layout==='buttons')body=L.map(x=>`<a class="btnl" href="${esc(x.href)}"${tgt(x.href)}><span class="ico">${ico(x.k)}</span>${esc(x.label)}</a>`).join('');
  else body=`<div class="grid">${L.map(x=>`<a class="tile" href="${esc(x.href)}"${tgt(x.href)}><span class="ico">${ico(x.k)}</span><span><b>${esc(x.label)}</b>${x.sub?`<small>${esc(x.sub)}</small>`:''}</span></a>`).join('')}</div>`;
  return head(s)+body;
 },
 branches(s,prev){
  const L=(s.items||[]).filter(b=>str(b.name).trim());
  if(!L.length)return prev?emptyHint(s,'هنوز شعبه‌ای وارد نشده'):'';
  return head(s)+L.map(b=>{
   const map=linkUrl(b.map),tel=str(b.phone).trim()?hrefOf('phone',b.phone):'';
   const pc=s.pills===false?'':' pillb',rc=hex(s.routeClr)||'#ffe600',cc=hex(s.callClr)||'#1030e8',acts=(map?`<a class="action primary${pc}" style="${pc?'--pc:'+rc+';--pt:'+ptxt(rc):''}" href="${esc(map)}" target="_blank" rel="noopener noreferrer">${esc(s.routeTxt||'📍 مسیریابی')}</a>`:'')+(tel&&linkOk(tel)?`<a class="action${pc}" style="${pc?'--pc:'+cc+';--pt:'+ptxt(cc):''}" href="${esc(tel)}">${esc(s.callTxt||'📞 تماس با شعبه')}</a>`:'');
   const gp=s.showMap===false?null:geoOf(b),mp=gp?(()=>{const d=0.0035,q=gp.lat+','+gp.lng,nz=/nshn|neshan/i.test(str(b.map))?linkUrl(b.map):'https://neshan.org/maps/@'+gp.lat+','+gp.lng+',16.00z';
    return `<div class="mapbox"><iframe loading="lazy" title="نقشه" referrerpolicy="no-referrer" src="https://www.openstreetmap.org/export/embed.html?bbox=${gp.lng-d*1.6},${gp.lat-d},${gp.lng+d*1.6},${gp.lat+d}&amp;layer=mapnik&amp;marker=${q}"></iframe><div class="mapact"><a href="${esc(nz)}" target="_blank" rel="noopener noreferrer">باز کردن در نشان</a><a href="https://www.google.com/maps/search/?api=1&amp;query=${q}" target="_blank" rel="noopener noreferrer">باز کردن در گوگل‌مپ</a></div></div>`})():((s.showMap!==false&&map)?`<div class="mapbox"><div class="mapph"><span>📍</span><small>${esc(b.name)}</small></div><div class="mapact"><a href="${esc(map)}" target="_blank" rel="noopener noreferrer">${/nshn|neshan/i.test(map)?'نمایش روی نشان':'نمایش روی نقشه'}</a></div></div>`:'');
   const ims=[b.img,b.img2,b.img3,b.img4].filter(imgOk),H=Math.min(500,Math.max(80,parseInt(s.imgH)||160)),fit=s.imgFit==='contain'?'contain':'cover';
   const sl=ims.length?`<div class="slides" data-rot="${Math.min(30,Math.max(2,parseInt(s.rot)||4))}" style="height:${H}px;--fit:${fit}">${ims.map((u,j)=>`<img class="si${j?'':' on'}" src="${esc(u)}" alt="" loading="lazy">`).join('')}</div>`:'';
   return `<article class="branch">${sl}<div class="bd"><div class="branch-top"><h3>${esc(b.name)}</h3>${b.status?`<span class="status">${esc(b.status)}</span>`:''}</div>${b.address?`<p>${esc(b.address)}</p>`:''}${b.hours?`<p>🕒 ${esc(b.hours)}</p>`:''}${acts?`<div class="actions">${acts}</div>`:''}${mp}</div></article>`;
  }).join('')+(s.note?`<p class="note">${esc(s.note)}</p>`:'');
 },
 offers(s,prev){
  const L=(s.items||[]).filter(o=>str(o.title).trim());
  if(!L.length)return prev?emptyHint(s,'هنوز پیشنهادی وارد نشده'):'';
  return head(s)+L.map(o=>{
   const lk=linkUrl(o.link);
   return `<article class="offer">${imgOk(o.img)?`<img class="ci" src="${esc(o.img)}" alt="" loading="lazy">`:''}<div class="bd">${o.badge?`<span class="badge">${esc(o.badge)}</span>`:''}<h3>${esc(o.title)}</h3>${o.text?`<p>${esc(o.text)}</p>`:''}${lk?`<div class="actions"><a class="action primary" href="${esc(lk)}" target="_blank" rel="noopener noreferrer">${esc(o.linkText||'مشاهده')}</a></div>`:''}</div></article>`;
  }).join('');
 },
 text(s,prev){
  if(!str(s.body).trim())return prev?emptyHint(s,'متنی وارد نشده'):'';
  return head(s)+`<div class="txt">${esc(s.body)}</div>`;
 },
 form(s,prev){
  if(!(s.mode==='inbox'||str(s.target).trim()))return prev?emptyHint(s,'گیرنده پیام تنظیم نشده'):'';
  const tp=str(s.topics).split('\n').map(x=>x.trim()).filter(Boolean),id=s.id,P=prev?1:0;
  return head(s)+`<form class="message" id="sf-${id}" novalidate onsubmit="SHOP.send('${id}',${P});return false">
   <div class="hp" aria-hidden="true"><input id="sf-${id}-h" tabindex="-1" autocomplete="off"></div>
   <label for="sf-${id}-n">نام و نام خانوادگی</label><input id="sf-${id}-n" autocomplete="name" maxlength="80" placeholder="نام شما">
   <label for="sf-${id}-p">شماره موبایل</label><input id="sf-${id}-p" inputmode="tel" autocomplete="tel" maxlength="20" placeholder="09xxxxxxxxx">
   ${tp.length?`<label for="sf-${id}-t">موضوع پیام</label><select id="sf-${id}-t">${tp.map(x=>`<option>${esc(x)}</option>`).join('')}</select>`:''}
   <label for="sf-${id}-m">متن پیام</label><textarea id="sf-${id}-m" maxlength="1500" placeholder="پیام خود را بنویسید..."></textarea>
   <button class="submit" type="submit">${esc(s.btn||'ارسال پیام')}</button>
   <div class="ferr" id="sf-${id}-e" role="alert"></div>${s.note?`<p class="note">${esc(s.note)}</p>`:''}</form>`;
 },
 order(s,prev){const oc=hex(s.btnClr);return head(s)+`<a class="btnl"${oc?` style="background:${oc};color:${ptxt(oc)}"`:''} href="${prev?'#':'store.html'}"${prev?' onclick="return false"':''}>🛒 ${esc(s.btn||'شروع سفارش آنلاین')}</a>`},
 footer(s,prev){if(!s.text)return '';return `<footer class="ft">${esc(s.text)}</footer>`}
};
function pageHtml(cfg,prev){
 const t=cfg.theme||{};
 const st=`--sp:${hex(t.primary)||'#b91c2c'};--sa:${hex(t.accent)||'#e11d48'};--sbg:${hex(t.bg)||'#f5f6f8'}`;
 const _ss=cfg.sections.filter(s=>s.enabled!==false);const _oi=[];_ss.forEach((x,i)=>{if(x.type==='order')_oi.push(i)});const _ord=_ss.filter(x=>x.type!=='order');const _hi=_ord.findIndex(x=>x.type==='hero');_ord.splice(_hi+1,0,..._ss.filter(x=>x.type==='order'));
 const body=_ord.map(s=>{
  const f=R[s.type];if(!f)return '';const h=f(s,prev,cfg);if(!h)return '';
  const bg=BGS.some(x=>x[0]===s.bg)&&s.bg!=='none'?' bgp-'+s.bg:'';
  return `<div class="sec t-${s.type}${bg}${s.hm?' hm':''}${s.hd?' hd':''}" id="shop-${s.id}">${h}</div>`;
 }).join('');
 return `<div class="shop" style="${st}"><div class="wrap">${body}</div></div>`;
}
function go(id){const e=document.getElementById('shop-'+id);if(e&&e.scrollIntoView)e.scrollIntoView({behavior:'smooth',block:'start'})}

/* ---------- بارگذاری نسخه منتشرشده برای مشتری ---------- */
let CUR=null,ST='idle';
async function loadPublic(){
 ST='loading';
 try{
  const r=await sb('/rest/v1/settings?select=key,value&key=eq.'+KL);
  const row=(r||[])[0],c=row?parseVal(row.value):null;
  CUR=norm(c||DEF());if(c)lsSet(CK,ser(CUR));ST='done';
 }catch(e){
  const c=parseVal(lsGet(CK));
  if(c){CUR=norm(c);ST='done'}else ST='fail';
 }
 if(CUR&&CUR.pageTitle)document.title=CUR.pageTitle;
 try{const m=document.querySelector('meta[name=theme-color]'),c=CUR&&hex(CUR.theme&&CUR.theme.primary);if(m&&c)m.setAttribute('content',c)}catch(e){}
 render();
}
function view(){
 if(ST==='idle')loadPublic();
 if(ST==='fail')return `<div class="shop"><div class="wrap"><div class="message" style="text-align:center"><p>بارگذاری صفحه ممکن نشد. اتصال اینترنت را بررسی کنید.</p><button class="submit" onclick="SHOP.retryPub()">تلاش دوباره</button></div></div></div>`;
 if(!CUR)return '<div class="shop"><div class="wrap"><p class="note" style="text-align:center">در حال بارگذاری…</p></div></div>';
 return pageHtml(CUR,false);
}
function retryPub(){ST='idle';render()}
if(!window.__slT){window.__slT=setInterval(()=>{try{document.querySelectorAll('.slides').forEach(el=>{const im=el.children;if(im.length<2)return;el._n=(el._n||0)+1;if(el._n<(+el.dataset.rot||4))return;el._n=0;let c=0;for(let i=0;i<im.length;i++)if(im[i].classList.contains('on'))c=i;im[c].classList.remove('on');im[(c+1)%im.length].classList.add('on')})}catch(e){}},1000)}
function pre(){if(ST==='idle')loadPublic()}
function contacts(){const r={phones:[],bale:'',bot:'',op:'',opn:''};if(!CUR)return r;CUR.sections.forEach(s=>{if(s.enabled===false)return;if(s.type==='social')(s.items||[]).forEach(it=>{const v=str(it.value).trim();if(!v)return;if(it.kind==='phone')r.phones.push({l:it.label||'تلفن فروشگاه',v});if(it.kind==='bale'&&!r.bale){const h=hrefOf('bale',v);if(linkOk(h))r.bale=h}});if(s.type==='order'){r.op=str(s.orderPhone).trim();r.opn=str(s.orderName).trim();const b=linkUrl(s.botUrl);if(b)r.bot=b}});return r}
function orderSend(text){const s=CUR&&CUR.sections.find(x=>x.type==='form'&&x.enabled!==false&&str(x.target).trim());if(!s){copyText(text);return 'copied'}return channelGo(s,text)}

/* ---------- ارسال پیام مشتری ---------- */
function channelGo(s,text){
 const kind=s.kind||'whatsapp',t=str(s.target).trim();if(!t)return false;
 const enc=encodeURIComponent(text);let href,copied=false;
 if(kind==='whatsapp')href='https://wa.me/'+intl(t)+'?text='+enc;
 else if(kind==='sms')href='sms:+'+intl(t)+'?body='+enc;
 else if(kind==='email')href='mailto:'+t+'?subject='+encodeURIComponent('پیام از صفحه مشتریان افق پلاس')+'&body='+enc;
 else{copyText(text);copied=true;href=hrefOf(kind,t)}
 if(!linkOk(href))return false;
 if(/^https?:/i.test(href)){const w=window.open(href,'_blank');if(w){try{w.opener=null}catch(e){}}else location.href=href}else location.href=href;
 return copied?'copied':true;
}
async function send(id,prev){
 if(prev){toast('در پیش‌نمایش پیام ارسال نمی‌شود');return}
 const s=CUR&&CUR.sections.find(x=>x.id===id);if(!s)return;
 const g=k=>{const e=document.getElementById('sf-'+id+'-'+k);return e?e.value:''};
 const er=document.getElementById('sf-'+id+'-e'),fail=t=>{er.className='ferr';er.textContent=t};
 if(g('h'))return;
 const name=g('n').trim(),phone=normPhone(g('p')),topic=g('t').trim(),msg=g('m').trim();
 if(name.length<2)return fail('نام و نام خانوادگی را وارد کنید.');
 if(!/^09\d{9}$/.test(phone))return fail('شماره موبایل معتبر نیست (مثال: ۰۹۱۲۳۴۵۶۷۸۹).');
 if(msg.length<5)return fail('متن پیام را کامل‌تر بنویسید.');
 const last=+(lsGet('shop_last')||0);
 if(Date.now()-last<20000)return fail('لطفاً چند ثانیه بعد دوباره تلاش کنید.');
 const full=(topic?'موضوع: '+topic+'\n':'')+msg;
 const thanks=()=>{lsSet('shop_last',String(Date.now()));const f=document.getElementById('sf-'+id);if(f)f.innerHTML='<div class="thanks"><div class="tick">✓</div><b>پیام شما ثبت شد.</b><p class="note">از ارتباط شما سپاسگزاریم.</p></div>'};
 const btn=document.querySelector('#sf-'+id+' .submit');if(btn)btn.disabled=true;
 try{
  if(s.mode==='inbox'){
   try{await sb('/rest/v1/shop_messages',{method:'POST',body:{name,phone,message:full},prefer:'return=minimal'});thanks();return}
   catch(e){if(!str(s.target).trim())throw e}
  }
  const text='نام: '+name+'\nموبایل: '+phone+'\n'+full;
  const r=channelGo(s,text);
  if(!r)return fail('ارسال پیام در دسترس نیست. لطفاً از راه‌های ارتباطی بالا استفاده کنید.');
  lsSet('shop_last',String(Date.now()));
  er.className='ferr ok';
  er.textContent=r==='copied'?'متن پیام کپی شد؛ در پیام‌رسان باز‌شده paste کرده و ارسال کنید.':'پیام آماده شد؛ در برنامه باز‌شده دکمه ارسال را بزنید.';
 }catch(e){fail((e&&e.net)?'ارتباط با سرور برقرار نشد. اتصال اینترنت را بررسی کنید.':'ارسال پیام ناموفق بود. بعداً دوباره تلاش کنید.')}
 finally{if(btn)btn.disabled=false}
}

/* =============================== پنل مدیر =============================== */
const A={loaded:false,loading:false,D:null,live:null,saved:'',liveSer:'null',open:{},busy:false,err:'',dev:'m',msgs:null,msgLoading:false,msgErr:'',msgMissing:false};
const SQL=`-- یک‌بار در Supabase ← SQL Editor اجرا شود (فقط برای «صندوق پیام داخلی»)
create table if not exists public.shop_messages(
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  phone text not null check (char_length(phone) between 10 and 15),
  message text not null check (char_length(message) between 3 and 1700),
  created_at timestamptz not null default now());
alter table public.shop_messages enable row level security;
create policy "shop msg insert" on public.shop_messages for insert to anon, authenticated with check (true);
create policy "shop msg read" on public.shop_messages for select to authenticated using (true);
create policy "shop msg delete" on public.shop_messages for delete to authenticated using (true);
grant insert on public.shop_messages to anon, authenticated;
grant select, delete on public.shop_messages to authenticated;`;
const errMsg=e=>(e&&e.net)?'ارتباط با سرور برقرار نشد.':(e&&e.status===401)?'نشست منقضی شده؛ دوباره وارد شوید.':(e&&e.status===403)?'اجازه ذخیره ندارید (قوانین دسترسی Supabase روی جدول settings).':'خطا: '+((e&&e.message)||'');
const up=(key,val)=>sb('/rest/v1/settings?on_conflict=key',{method:'POST',auth:true,body:{key,value:val},prefer:'resolution=merge-duplicates,return=minimal'});
const find=id=>A.D.sections.find(s=>s.id===id);
const base=()=>location.origin+location.pathname.replace(/index\.html$/,'');
const LINKS=()=>({shop:base()+'?shop',panel:base()+'?panel',visit:base()+'?visit'});
const statHtml=()=>{
 if(ser(A.D)!==A.saved)return '<span class="sstat warn">تغییرات ذخیره‌نشده</span>';
 if(A.liveSer==='null')return '<span class="sstat warn">هنوز منتشر نشده (مشتری نسخه پیش‌فرض را می‌بیند)</span>';
 if(A.saved!==A.liveSer)return '<span class="sstat warn">پیش‌نویس ذخیره شده ولی منتشر نشده</span>';
 return '<span class="sstat ok">منتشرشده و به‌روز ✓</span>';
};
function touch(){const e=document.getElementById('shopStat');if(e)e.innerHTML=statHtml()}

async function adminLoad(){
 A.loading=true;A.err='';
 try{
  const r=await sb('/rest/v1/settings?select=key,value&key=in.('+KD+','+KL+')',{auth:true});
  const m={};(r||[]).forEach(x=>m[x.key]=parseVal(x.value));
  A.live=m[KL]?norm(m[KL]):null;A.liveSer=ser(A.live);
  A.D=norm(m[KD]||m[KL]||DEF());A.saved=ser(A.D);A.loaded=true;
 }catch(e){A.err=errMsg(e)}
 A.loading=false;render();
}
async function save(){
 A.busy=true;A.err='';render();
 try{const v=ser(A.D);await up(KD,v);A.saved=v;toast('پیش‌نویس ذخیره شد')}catch(e){A.err=errMsg(e)}
 A.busy=false;render();
}
async function publish(){
 const v=ser(A.D);
 if(v.length>900000){A.err='حجم صفحه زیاد است؛ تصاویر را کم یا کوچک‌تر کنید (به‌جای بارگذاری، لینک تصویر بدهید).';render();return}
 A.busy=true;A.err='';render();
 try{await up(KD,v);await up(KL,v);A.saved=v;A.live=norm(clone(A.D));A.liveSer=ser(A.live);toast('منتشر شد ✓')}catch(e){A.err=errMsg(e)}
 A.busy=false;render();
}
function revert(){
 if(!confirm('همه تغییراتِ منتشرنشده کنار گذاشته شود و به آخرین نسخه منتشرشده برگردد؟'))return;
 A.D=A.live?norm(clone(A.live)):DEF();render();
}
function retry(){A.err='';A.loaded=false;render()}

/* ---------- ویرایش ---------- */
function at(id,arr,i,k,v,rr){
 const s=find(id);if(!s)return;
 const o=arr?(s[arr]||[])[i]:s;if(!o)return;
 o[k]=v;if(rr)render();else touch();
}
function theme(k,v){A.D.theme[k]=v;touch()}
function pageTitle(v){A.D.pageTitle=v;touch()}
function tog(id,v){const s=find(id);if(s){s.enabled=!!v;render()}}
function mv(id,d){const a=A.D.sections,i=a.findIndex(s=>s.id===id),j=i+d;if(i<0||j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];render()}
function del(id){const s=find(id);if(!s||!confirm('این بخش حذف شود؟ (برای مخفی‌کردن موقت، «نمایش» را خاموش کنید)'))return;A.D.sections=A.D.sections.filter(x=>x.id!==id);render()}
function openS(id){A.open[id]=!A.open[id];render()}
function add(){
 const sel=document.getElementById('shopNew');const t=sel&&sel.value;if(!NEWSEC[t])return;
 const s=Object.assign({id:rid(),enabled:true},NEWSEC[t]());
 if(t==='footer')A.D.sections.push(s);else{const fi=A.D.sections.findIndex(x=>x.type==='footer');if(fi>=0)A.D.sections.splice(fi,0,s);else A.D.sections.push(s)}
 A.open[s.id]=true;render();
}
function iadd(id,arr){const s=find(id);if(!s)return;const t=s.type;s[arr]=s[arr]||[];s[arr].push(NEWITEM[t]());render()}
function idel(id,arr,i){const s=find(id);if(!s||!confirm('این مورد حذف شود؟'))return;s[arr].splice(i,1);render()}
function imv(id,arr,i,d){const s=find(id);if(!s)return;const a=s[arr],j=i+d;if(j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];render()}
function pick(inp,id,arr,i,k){
 const f=inp.files&&inp.files[0];if(!f)return;
 const rd=new FileReader();
 rd.onload=()=>{const im=new Image();
  im.onerror=()=>toast('این فایل تصویر معتبر نیست');
  im.onload=()=>{
   let out=null;
   for(const W of [1200,900,700,500]){
    const sc=Math.min(1,W/im.width),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*sc));c.height=Math.max(1,Math.round(im.height*sc));
    const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);
    for(const q of [.82,.7,.55]){const d=c.toDataURL('image/jpeg',q);if(d.length<=150000){out=d;break}}
    if(out)break;
   }
   if(!out){toast('تصویر خیلی بزرگ است؛ تصویر کوچک‌تری انتخاب کنید یا لینک بدهید');return}
   at(id,arr,i,k,out,1);toast('تصویر اضافه شد');
  };im.src=rd.result};
 rd.readAsDataURL(f);
}
function dev(d){A.dev=d;render()}
function copyLink(k){copyText(LINKS()[k]||base())}

function shrinkImg(u){return new Promise(res=>{const im=new Image();im.onerror=()=>res(u);im.onload=()=>{let out=u;for(const W of [800,640,480]){const sc=Math.min(1,W/im.width),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*sc));c.height=Math.max(1,Math.round(im.height*sc));const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);const d=c.toDataURL('image/jpeg',.62);if(d.length<out.length)out=d;if(d.length<=60000)break}res(out)};im.src=u})}
async function slim(){
 if(A.busy)return;const before=ser(A.D).length;A.busy=true;render();
 try{
  const walk=async o=>{if(Array.isArray(o)){for(let i=0;i<o.length;i++){if(typeof o[i]==='string'&&o[i].startsWith('data:image')&&o[i].length>60000)o[i]=await shrinkImg(o[i]);else await walk(o[i])}}
   else if(o&&typeof o==='object'){for(const k of Object.keys(o)){if(typeof o[k]==='string'&&o[k].startsWith('data:image')&&o[k].length>60000)o[k]=await shrinkImg(o[k]);else await walk(o[k])}}};
  await walk(A.D);
  const after=ser(A.D).length;toast('حجم از '+Math.round(before/1024)+' به '+Math.round(after/1024)+' کیلوبایت رسید؛ حالا «انتشار» را بزنید')
 }catch(e){A.err=errMsg(e)}
 A.busy=false;render();
}
function copySql(){copyText(SQL)}

/* ---------- فیلدها ---------- */
const F=(id,k,label,val,o)=>{o=o||{};const h=`oninput="SHOP.at('${id}','',0,'${k}',this.value)"`;
 return `<label>${label}</label>`+(o.ta?`<textarea rows="${o.ta}" ${h}>${esc(val)}</textarea>`:`<input ${o.ltr?'dir="ltr" style="text-align:left" ':''}value="${esc(val)}" ${h}${o.ph?` placeholder="${esc(o.ph)}"`:''}>`)};
const FI=(id,arr,i,k,label,val,o)=>{o=o||{};const h=`oninput="SHOP.at('${id}','${arr}',${i},'${k}',this.value)"`;
 return `<label>${label}</label>`+(o.ta?`<textarea rows="${o.ta}" ${h}>${esc(val)}</textarea>`:`<input ${o.ltr?'dir="ltr" style="text-align:left" ':''}value="${esc(val)}" ${h}${o.ph?` placeholder="${esc(o.ph)}"`:''}>`)};
const SEL=(h,val,opts)=>`<select onchange="${h}">${opts.map(o=>`<option value="${esc(o[0])}"${o[0]===val?' selected':''}>${esc(o[1])}</option>`).join('')}</select>`;
const IMG=(id,arr,i,k,label,val)=>{
 val=str(val);const a=`'${id}','${arr}',${i},'${k}'`;
 return `<label>${label}</label>`+(/^data:/.test(val)
  ?`<div class="srow"><img class="thumb" src="${esc(val)}" alt=""><button class="btn ghost small" type="button" onclick="SHOP.at(${a},'',1)">حذف تصویر</button></div>`
  :`<input dir="ltr" style="text-align:left" value="${esc(val)}" placeholder="لینک تصویر (https://…) یا انتخاب فایل از پایین" oninput="SHOP.at(${a},this.value)">`)
  +`<input type="file" accept="image/*" style="margin-top:6px" onchange="SHOP.pick(this,'${id}','${arr}',${i},'${k}')">`;
};
const ihead=(id,arr,i,n)=>`<div class="srow"><b>#${i+1}</b><span class="grow"></span>
 <button class="btn ghost small" type="button" ${i?'':'disabled'} onclick="SHOP.imv('${id}','${arr}',${i},-1)">▲</button>
 <button class="btn ghost small" type="button" ${i<n-1?'':'disabled'} onclick="SHOP.imv('${id}','${arr}',${i},1)">▼</button>
 <button class="btn ghost small danger" type="button" onclick="SHOP.idel('${id}','${arr}',${i})">حذف</button></div>`;
const TH=s=>F(s.id,'title','عنوان بخش',s.title)+F(s.id,'sub','متن کوچک کنار عنوان (اختیاری)',s.sub);

const ED={
 hero:s=>F(s.id,'brand','نام برند',s.brand)+F(s.id,'slogan','شعار زیر نام',s.slogan)
  +F(s.id,'logo','متن لوگو (مثلاً: افق)',s.logo)+IMG(s.id,'',0,'logoImg','تصویر لوگو (اختیاری؛ جایگزین متن لوگو)',s.logoImg)
  +F(s.id,'intro','متن معرفی',s.intro,{ta:4})+IMG(s.id,'',0,'bgImg','تصویر پس‌زمینه سربرگ (اختیاری)',s.bgImg)
  +F(s.id,'cta','متن دکمه (اختیاری)',s.cta)+`<label>دکمه به کدام بخش برود؟</label>`
  +SEL(`SHOP.at('${s.id}','',0,'ctaTo',this.value)`,s.ctaTo||'',[['','— (بدون دکمه)']].concat(A.D.sections.filter(x=>x.type!=='hero'&&x.type!=='footer').map(x=>[x.id,x.title||TYPES[x.type]]))),
 social:s=>TH(s)+`<label>مدل نمایش</label>`+SEL(`SHOP.at('${s.id}','',0,'layout',this.value)`,s.layout||'tiles',[['pills','دکمه‌های رنگی بیضی (مثل نمونه)'],['tiles','کارت‌های دوستونه'],['icons','آیکون‌های گرد'],['buttons','دکمه‌های بزرگ']])
  +s.items.map((it,i)=>`<div class="trow">${ihead(s.id,'items',i,s.items.length)}
   <label>نوع</label>${SEL(`SHOP.at('${s.id}','items',${i},'kind',this.value,1)`,it.kind,Object.keys(KINDS).map(k=>[k,KINDS[k][0]]))}
   ${FI(s.id,'items',i,'value','شناسه، شماره یا لینک (خالی = نمایش داده نمی‌شود)',it.value,{ltr:1,ph:PH[it.kind]||''})}
   ${FI(s.id,'items',i,'label','عنوان نمایشی (اختیاری)',it.label)}${FI(s.id,'items',i,'sub','توضیح کوچک',it.sub)}
   <label>رنگ دکمه (در مدل دکمه‌های رنگی)</label><input type="color" class="clr" value="${hex(it.color)||PCOL(it.kind)}" oninput="SHOP.at('${s.id}','items',${i},'color',this.value)"></div>`).join('')
  +`<button class="btn ghost small" type="button" onclick="SHOP.iadd('${s.id}','items')">+ افزودن لینک</button>`,
 branches:s=>TH(s)+s.items.map((b,i)=>`<div class="trow">${ihead(s.id,'items',i,s.items.length)}
   ${FI(s.id,'items',i,'name','نام شعبه (خالی = نمایش داده نمی‌شود)',b.name)}${FI(s.id,'items',i,'status','برچسب (مثلاً: شعبه فعال)',b.status)}
   ${FI(s.id,'items',i,'address','آدرس',b.address,{ta:3})}${FI(s.id,'items',i,'hours','ساعت کاری',b.hours)}
   ${FI(s.id,'items',i,'phone','شماره تماس شعبه',b.phone,{ltr:1})}${FI(s.id,'items',i,'map','لینک نقشه / مسیریابی (نشان، بلد، گوگل‌مپ…)',b.map,{ltr:1,ph:'https://…'})}${FI(s.id,'items',i,'coords','مختصات برای نمایش نقشه (مثلاً 35.7219, 51.3347) — اگر لینک گوگل‌مپ دارای مختصات باشد خودکار خوانده می‌شود',b.coords,{ltr:1,ph:'35.7219, 51.3347'})}
   ${IMG(s.id,'items',i,'img','تصویر شعبه (اختیاری)',b.img)}${IMG(s.id,'items',i,'img2','تصویر دوم (اختیاری، چرخشی)',b.img2)}${IMG(s.id,'items',i,'img3','تصویر سوم (اختیاری)',b.img3)}${IMG(s.id,'items',i,'img4','تصویر چهارم (اختیاری)',b.img4)}</div>`).join('')
  +`<button class="btn ghost small" type="button" onclick="SHOP.iadd('${s.id}','items')">+ افزودن شعبه</button>`+F(s.id,'note','یادداشت زیر شعب (اختیاری)',s.note)
  +`<h3 style="margin-top:14px">دکمه‌های بزرگ شعب و نقشه</h3>`+F(s.id,'routeTxt','متن دکمهٔ مسیریابی',s.routeTxt||'📍 مسیریابی')+`<label>رنگ دکمهٔ مسیریابی (در حالت دکمه رنگی)</label><input type="color" class="clr" value="${hex(s.routeClr)||'#ffe600'}" oninput="SHOP.at('${s.id}','',0,'routeClr',this.value)">`+F(s.id,'callTxt','متن دکمهٔ تماس',s.callTxt||'📞 تماس با شعبه')+`<label>رنگ دکمهٔ تماس (در حالت دکمه رنگی)</label><input type="color" class="clr" value="${hex(s.callClr)||'#1030e8'}" oninput="SHOP.at('${s.id}','',0,'callClr',this.value)">`+`<label class="chk"><input type="checkbox" ${s.showMap===false?'':'checked'} onchange="SHOP.at('${s.id}','',0,'showMap',this.checked)"> نمایش نقشهٔ مستطیلی زیر مسیریابی (در صورت وجود مختصات)</label>`+`<h3 style="margin-top:14px">اندازه قاب تصویر</h3>`+F(s.id,'imgH','ارتفاع قاب تصویر (پیکسل، ۸۰ تا ۵۰۰؛ پیش‌فرض ۱۶۰)',s.imgH||160,{ltr:1})+`<label>نحوه جاگیری تصویر</label>`+SEL(`SHOP.at('${s.id}','',0,'imgFit',this.value)`,s.imgFit||'cover',[['cover','پر کردن قاب (برش لبه‌ها)'],['contain','نمایش کامل تصویر (بدون برش)']])+F(s.id,'rot','فاصله چرخش تصاویر (ثانیه، ۲ تا ۳۰)',s.rot||4,{ltr:1})+`<label class="chk"><input type="checkbox" ${s.pills===false?'':'checked'} onchange="SHOP.at('${s.id}','',0,'pills',this.checked)"> دکمه‌های رنگی مسیریابی و تماس</label>`,
 offers:s=>TH(s)+s.items.map((o,i)=>`<div class="trow">${ihead(s.id,'items',i,s.items.length)}
   ${FI(s.id,'items',i,'badge','برچسب (مثلاً: ویژه)',o.badge)}${FI(s.id,'items',i,'title','عنوان (خالی = نمایش داده نمی‌شود)',o.title)}
   ${FI(s.id,'items',i,'text','توضیح',o.text,{ta:3})}${IMG(s.id,'items',i,'img','تصویر (اختیاری)',o.img)}
   ${FI(s.id,'items',i,'link','لینک (اختیاری)',o.link,{ltr:1,ph:'https://…'})}${FI(s.id,'items',i,'linkText','متن دکمه لینک',o.linkText)}</div>`).join('')
  +`<button class="btn ghost small" type="button" onclick="SHOP.iadd('${s.id}','items')">+ افزودن پیشنهاد</button>`,
 text:s=>TH(s)+F(s.id,'body','متن',s.body,{ta:7}),
 order:s=>TH(s)+F(s.id,'btn','متن دکمه',s.btn)+`<label>رنگ دکمهٔ بزرگ سفارش (خالی = رنگ پیش‌فرض)</label><input type="color" class="clr" value="${hex(s.btnClr)||'#2a6cf0'}" oninput="SHOP.at('${s.id}','',0,'btnClr',this.value)">`+F(s.id,'orderName','نام مسئول سفارش‌گیری',s.orderName)+F(s.id,'orderPhone','شماره مسئول سفارش‌گیری',s.orderPhone,{ltr:1})+F(s.id,'botUrl','لینک بات فروشگاه (بله یا تلگرام)',s.botUrl,{ltr:1,ph:'https://ble.ir/…'})+`<p class="muted">کاتالوگ قابل سفارش را از پنل: «کالا ← انتشار برای مشتری» منتشر کنید.</p>`,
 form:s=>TH(s)+F(s.id,'topics','موضوع‌های قابل انتخاب (هر موضوع در یک خط؛ خالی = بدون انتخاب موضوع)',s.topics,{ta:6})
  +F(s.id,'btn','متن دکمه',s.btn)+F(s.id,'note','یادداشت زیر فرم (اختیاری)',s.note)
  +`<label>پیام مشتری چگونه به شما برسد؟</label>`+SEL(`SHOP.at('${s.id}','',0,'mode',this.value,1)`,s.mode||'channel',[['channel','باز شدن پیام‌رسان (بدون نیاز به دیتابیس)'],['inbox','صندوق پیام داخلی (نیازمند جدول، تب «پیام‌های مشتریان»)']])
  +`<label>${s.mode==='inbox'?'پیام‌رسان جایگزین (اگر صندوق در دسترس نبود)':'پیام‌رسان گیرنده'}</label>`+SEL(`SHOP.at('${s.id}','',0,'kind',this.value)`,s.kind||'whatsapp',[['whatsapp','واتساپ'],['sms','پیامک'],['email','ایمیل'],['bale','بله'],['eitaa','ایتا'],['telegram','تلگرام']])
  +F(s.id,'target','شماره یا آیدی یا ایمیل گیرنده',s.target,{ltr:1,ph:'مثلاً 09121234567'})
  +`<p class="muted">واتساپ، پیامک و ایمیل با متن آماده باز می‌شوند. در بله، ایتا و تلگرام متن کپی می‌شود و مشتری باید paste کند.</p>`,
 footer:s=>F(s.id,'text','متن پایین صفحه',s.text)
};
const common=s=>(s.type==='hero'||s.type==='footer')?'':`<label>پس‌زمینه بخش</label>${SEL(`SHOP.at('${s.id}','',0,'bg',this.value)`,s.bg||'none',BGS)}
 <label class="chk"><input type="checkbox" ${s.hm?'checked':''} onchange="SHOP.at('${s.id}','',0,'hm',this.checked)"> در موبایل نمایش داده نشود</label>
 <label class="chk"><input type="checkbox" ${s.hd?'checked':''} onchange="SHOP.at('${s.id}','',0,'hd',this.checked)"> در کامپیوتر نمایش داده نشود</label>`;

function secCard(s,i,n){
 const o=A.open[s.id];
 const nm=s.title||s.brand||s.text||TYPES[s.type];
 return `<div class="card sadm ${s.enabled?'':'off'}">
  <div class="srow"><span class="sico">${TICON[s.type]}</span><div class="grow"><b>${esc(nm)}</b><div class="muted" style="font-size:12px">${TYPES[s.type]}${s.enabled?'':' · مخفی'}</div></div>
   <label class="chk" style="margin:0"><input type="checkbox" ${s.enabled?'checked':''} onchange="SHOP.tog('${s.id}',this.checked)"> نمایش</label></div>
  <div class="srow" style="margin-top:8px">
   <button class="btn ghost small" type="button" ${i?'':'disabled'} onclick="SHOP.mv('${s.id}',-1)">▲ بالا</button>
   <button class="btn ghost small" type="button" ${i<n-1?'':'disabled'} onclick="SHOP.mv('${s.id}',1)">▼ پایین</button>
   <button class="btn ghost small" type="button" onclick="SHOP.openS('${s.id}')">${o?'بستن':'✎ ویرایش'}</button>
   <span class="grow"></span><button class="btn ghost small danger" type="button" onclick="SHOP.del('${s.id}')">حذف</button></div>
  ${o?`<div class="sbody">${ED[s.type](s)}${common(s)}</div>`:''}</div>`;
}
const acts=()=>`<div class="srow" style="margin:6px 0 14px"><button class="btn ghost" ${A.busy?'disabled':''} onclick="SHOP.save()">ذخیره پیش‌نویس</button><button class="btn" ${A.busy?'disabled':''} onclick="SHOP.publish()">${A.busy?'لطفاً صبر کنید…':'انتشار برای مشتری'}</button><button class="btn ghost danger small" ${A.busy?'disabled':''} onclick="SHOP.revert()">لغو تغییرات</button><button class="btn ghost small" ${A.busy?'disabled':''} onclick="SHOP.slim()">سبک‌سازی تصاویر</button><span class="muted">حجم صفحه: ${Math.round(ser(A.D).length/1024)} کیلوبایت</span></div>`;
const errBox=()=>A.err?`<div class="err" role="alert">${esc(A.err)}</div>`:'';

function topCard(){
 const L=LINKS();
 const row=(k,t,d)=>`<label>${t}</label><div class="srow"><input readonly dir="ltr" style="text-align:left" value="${esc(L[k])}" onfocus="this.select()" class="grow"><button class="btn small" type="button" onclick="SHOP.copyLink('${k}')">کپی</button><a class="btn ghost small" href="${esc(L[k])}" target="_blank" rel="noopener" style="text-decoration:none">باز کردن</a></div><p class="muted" style="margin:2px 0 0;font-size:13px">${d}</p>`;
 return `<div class="card sadm"><h3>لینک‌های سایت</h3>
  ${row('shop','صفحه مشتریان (آدرس اصلی سایت)','برای مشتری بفرستید؛ فقط همین صفحه را می‌بیند و به بخش‌های مدیریت دسترسی ندارد.')}
  <p style="margin:10px 0 0"><span id="shopStat">${statHtml()}</span></p>${errBox()}</div>`;
}
function editView(){
 const a=A.D.sections,CI=(k,l)=>`<div><label>${l}</label><input type="color" class="clr" value="${hex(A.D.theme[k])||'#000000'}" oninput="SHOP.theme('${k}',this.value)"></div>`;
 return topCard()+acts()
  +`<div class="card sadm"><h3>ظاهر کلی</h3><label>عنوان صفحه (نوار مرورگر)</label><input value="${esc(A.D.pageTitle)}" oninput="SHOP.pageTitle(this.value)">
   <div class="row" style="margin-top:4px">${CI('primary','رنگ اصلی')}${CI('accent','رنگ تأکید')}${CI('bg','رنگ پس‌زمینه')}</div></div>`
  +a.map((s,i)=>secCard(s,i,a.length)).join('')
  +`<div class="card sadm"><h3>افزودن بخش جدید</h3><div class="srow"><div class="grow">${`<select id="shopNew">${Object.keys(TYPES).map(k=>`<option value="${k}">${TYPES[k]}</option>`).join('')}</select>`}</div><button class="btn" type="button" onclick="SHOP.add()">افزودن</button></div></div>`
  +acts();
}
function previewView(){
 return topCard()+`<div class="srow" style="margin-bottom:10px"><button class="chip ${A.dev==='m'?'on':''}" onclick="SHOP.dev('m')">📱 موبایل</button><button class="chip ${A.dev==='d'?'on':''}" onclick="SHOP.dev('d')">🖥️ کامپیوتر</button><span class="muted">پیش‌نمایش آخرین تغییرات (حتی ذخیره‌نشده)</span></div>`
  +`<div class="pv ${A.dev==='m'?'pvM':'pvD'}">${pageHtml(A.D,true)}</div><div style="height:14px"></div>`+acts();
}
async function loadMsgs(){
 A.msgLoading=true;A.msgErr='';A.msgMissing=false;
 try{A.msgs=await sb('/rest/v1/shop_messages?select=*&order=created_at.desc&limit=200',{auth:true})||[]}
 catch(e){A.msgs=[];if(e&&(e.status===404||/shop_messages|schema cache/i.test(str(e.message))))A.msgMissing=true;else A.msgErr=errMsg(e)}
 A.msgLoading=false;render();
}
async function delMsg(id){
 if(!confirm('این پیام حذف شود؟'))return;
 try{await sb('/rest/v1/shop_messages?id=eq.'+encodeURIComponent(id),{method:'DELETE',auth:true,prefer:'return=minimal'});A.msgs=(A.msgs||[]).filter(m=>m.id!==id);render()}
 catch(e){toast(errMsg(e))}
}
function reloadMsgs(){A.msgs=null;render()}
function msgView(){
 if(A.msgs===null&&!A.msgLoading)loadMsgs();
 const sqlBox=`<details style="margin-top:10px"><summary>اسکریپت SQL صندوق پیام</summary><pre>${esc(SQL)}</pre><button class="btn ghost small" type="button" onclick="SHOP.copySql()">کپی اسکریپت</button></details>`;
 if(A.msgs===null)return '<p class="muted">در حال بارگذاری…</p>';
 if(A.msgMissing)return `<div class="card sadm"><h3>صندوق پیام فعال نیست</h3><p class="muted">این بخش فقط وقتی لازم است که در فرم، حالت «صندوق پیام داخلی» را انتخاب کرده باشید. در حالت پیش‌فرض (باز شدن پیام‌رسان) پیام‌ها مستقیم به واتساپ/پیامک/ایمیل خودتان می‌رسد و به این جدول نیازی نیست. برای فعال‌کردن صندوق، اسکریپت زیر را یک‌بار در Supabase اجرا کنید.</p>${sqlBox}</div>`;
 if(A.msgErr)return `<div class="card sadm"><p class="err">${esc(A.msgErr)}</p><button class="btn block" onclick="SHOP.reloadMsgs()">تلاش دوباره</button></div>`;
 return `<div class="card sadm"><div class="srow"><h3 class="grow" style="margin:0">پیام‌های مشتریان (${faD(A.msgs.length)})</h3><button class="btn ghost small" onclick="SHOP.reloadMsgs()">🔄</button></div>
  ${A.msgs.length?A.msgs.map(m=>`<div class="msg"><div class="srow"><b>${esc(m.name)}</b><a href="tel:${esc(str(m.phone).replace(/[^\d+]/g,''))}" dir="ltr">${esc(m.phone)}</a><span class="grow"></span><span class="muted">${esc(fmtDate(str(m.created_at).slice(0,10)))}</span></div><p>${esc(m.message)}</p><button class="btn ghost small danger" onclick="SHOP.delMsg('${esc(m.id)}')">حذف</button></div>`).join(''):'<p class="muted">هنوز پیامی نرسیده است.</p>'}${sqlBox}</div>`;
}
function admin(sub){
 if(!A.loaded){
  if(!A.loading&&!A.err)adminLoad();
  return A.err?`<div class="card"><p class="err">${esc(A.err)}</p><button class="btn block" onclick="SHOP.retry()">تلاش دوباره</button></div>`:'<p class="muted">در حال بارگذاری…</p>';
 }
 return sub==='preview'?previewView():sub==='messages'?msgView():editView();
}
return {view,pre,contacts,orderSend,admin,retryPub,retry,send,go,at,theme,pageTitle,tog,mv,del,openS,add,iadd,idel,imv,pick,dev,copyLink,copySql,slim,save,publish,revert,delMsg,reloadMsgs};
})();

const COINFO=(()=>{
 const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let names=[],loaded=false,done=false,busy=false,err='';
 async function load(){loaded=true;try{const r=await sb('/rest/v1/rpc/ord_company_names',{method:'POST',body:{}});if(Array.isArray(r))names=r}catch(e){}try{await loadProductGroups()}catch(e){}render()}
 const fld=(id,l,x)=>`<label for="${id}">${l}</label><input id="${id}" ${x||''}>`;
 function view(){if(!loaded)load();
  if(done)return `<div class="shop"><div class="wrap"><div class="message thanks"><div class="tick">✓</div><h2>مشخصات ثبت شد</h2><p>اطلاعات شما برای بررسی به افق پلاس ارسال شد و پس از تأیید اعمال می‌شود. برای اصلاح، دوباره همین فرم را با همان شماره موبایل ارسال کنید.</p><button class="submit" onclick="COINFO.again()">ثبت یا اصلاح شرکت دیگر</button></div></div></div>`;
  return `<div class="shop"><div class="wrap"><div class="hero" style="padding:18px 20px;margin-bottom:14px"><h1 style="font-size:20px">ثبت و اصلاح مشخصات شرکت</h1><p class="tagl">ویژه ویزیتورهای افق پلاس</p></div>
  <div class="message"><label>نام شما</label><input id="ci-name" autocomplete="name">${fld('ci-phone','شماره موبایل شما','inputmode="tel" autocomplete="tel" dir="ltr"')}
  <label>نام شرکت</label><input id="ci-co" list="ci-list" autocomplete="off" placeholder="از فهرست انتخاب کنید یا نام شرکت جدید را بنویسید"><datalist id="ci-list">${names.map(n=>`<option value="${E(n.name||n)}">`).join('')}</datalist>
  <label>گروه کالایی</label><select id="ci-grp">${typeof pgOptions==='function'?pgOptions(''):''}</select>
  <label>لیست برندها یا کالاها (با جزئیات)</label><textarea id="ci-br" rows="3"></textarea>
  ${fld('ci-sup','سرپرست')}${fld('ci-supph','شماره تماس سرپرست','inputmode="tel" dir="ltr"')}${fld('ci-sm','مدیر فروش')}${fld('ci-smph','شماره تماس مدیر فروش','inputmode="tel" dir="ltr"')}
  <div class="ferr">${E(err)}</div><button class="submit" ${busy?'disabled':''} onclick="COINFO.send()">${busy?'در حال ارسال…':'ارسال مشخصات'}</button>
  <p class="note">اطلاعات فعلی شرکت‌ها نمایش داده نمی‌شود؛ هر ارسال به‌صورت درخواست برای مدیریت ثبت می‌شود.</p></div></div></div>`}
 return {view,again(){done=false;err='';render()},
  async send(){const g=id=>((document.getElementById(id)||{}).value||'').trim();
   const nm=g('ci-name'),ph=enD(g('ci-phone')),co=g('ci-co');
   if(!nm||!co){err='نام شما و نام شرکت را وارد کنید.';render();return}
   if(normPhone(ph).length<10){err='شماره موبایل معتبر نیست.';render();return}
   const data={product_group:g('ci-grp'),brand:g('ci-br'),supervisor:g('ci-sup'),supervisor_phone:enD(g('ci-supph')),sales_manager:g('ci-sm'),sales_manager_phone:enD(g('ci-smph')),visitor:nm,phone:ph,plan:''};
   busy=true;err='';render();
   try{await sb('/rest/v1/rpc/ord_submit_company_info',{method:'POST',body:{p_company:co,p_data:data,p_name:nm,p_phone:normPhone(ph)}});done=true}catch(e){err='ارسال انجام نشد؛ اینترنت را بررسی کنید و دوباره تلاش کنید.'}
   busy=false;render()}}})();

render();
if(ui.mode === 'visitor' || ui.mode === 'punch' || ui.mode === 'owner' || ui.mode === 'clerk') loadCycle();
ORD.boot();
if('serviceWorker' in navigator && location.protocol.indexOf('http') === 0){ navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(function(r){try{r.update()}catch(e){}}).catch(function(){}); var _rl=0; navigator.serviceWorker.addEventListener('controllerchange',function(){ if(_rl)return; _rl=1; if(!document.querySelector('input:focus,textarea:focus'))location.reload(); }); }
