(function(){
'use strict';
/* ---------------- ছোট সহায়ক ---------------- */
const BN = '০১২৩৪৫৬৭৮৯';
const bn = v => String(v).replace(/\d/g, d => BN[d]);
const en = v => String(v ?? '').replace(/[০-৯]/g, d => BN.indexOf(d));
const MONTHS = ['জানুয়ারী','ফেব্রুয়ারী','মার্চ','এপ্রিল','মে','জুন','জুলাই','আগস্ট','সেপ্টেম্বর','অক্টোবর','নভেম্বর','ডিসেম্বর'];
const DAYS = ['রবিবার','সোমবার','মঙ্গলবার','বুধবার','বৃহস্পতিবার','শুক্রবার','শনিবার'];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $ = id => document.getElementById(id);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,7);
const num = v => { const n = parseFloat(en(v)); return isNaN(n) ? 0 : n; };
const clone = o => JSON.parse(JSON.stringify(o));
const pad = n => String(n).padStart(2,'0');

function fmtDate(iso){ if(!iso) return ''; const [y,m,d] = iso.split('-'); return bn(`${d}.${m}.${y}`); }
function dayName(iso){ if(!iso) return ''; const [y,m,d] = iso.split('-').map(Number); return DAYS[new Date(y,m-1,d).getDay()]; }
function tl(t){
  if(!t) return '....';
  const [h,m] = t.split(':').map(Number);
  const part = h < 12 ? 'সকাল' : h < 15 ? 'দুপুর' : h < 18 ? 'বিকাল' : 'সন্ধ্যা';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${part} ${bn(h12)}.${bn(pad(m))}`;
}

/* ---------------- ডিফল্ট ---------------- */
const DEFAULT_NT = {
  ntOpen:'অদ্য {dep} ঘটিকার সময় {hq} হতে {blocks} ব্লকের উদ্দেশ্যে রওয়ানা দিয়ে {arr} ঘটিকার সময় {firstblock} ব্লকে পৌঁছি।',
  ntSaao:'সেখানে সংশ্লিষ্ট ব্লকের এসএএও জনাব {saao} কে সাথে নিয়ে {work}',
  ntNoSaao:'সেখানে {work}',
  ntNext:'শেষে {movetime}{block} ব্লকে যাই এবং সেখানে উক্ত ব্লকের এসএএও জনাব {saao} কে উপস্থিত পাই। তাঁকে সাথে নিয়ে তাঁর ব্লকের {work}',
  ntNextNoSaao:'শেষে {movetime}{block} ব্লকে যাই। সেখানে {work}',
  ntClose:'শেষে {ret} ঘটিকায় নিজ কর্মস্থলে ফিরে আসি।',
  ntOther:'অদ্য {dep} ঘটিকার সময় {hq} হতে {dest} এর উদ্দেশ্যে রওয়ানা দিয়ে {arr} ঘটিকার সময় সেখানে পৌঁছি। সেখানে {purpose} শেষে {ret} ঘটিকায় নিজ কর্মস্থলে ফিরে আসি।'
};
const NT_KEYS = Object.keys(DEFAULT_NT);
const DEFAULT_SETTINGS = {
  name:'', designation:'', office:'', hq:'', supervisorName:'', supervisor:'', memoPrefix:'', vehicle:'অফিসিয়াল গাড়ি',
  dep:'10:10', arr:'10:40', move:'13:00', ret:'17:20', blocksPerTrip:'2', diaryLayout:'columns',
  defaultPurpose:'প্রদর্শনী পর্যবেক্ষণ, মাঠ পরিদর্শন ও কৃষকদের পরামর্শ প্রদান',
  abbrText:'উপজেলা কৃষি অফিস = উ.কৃ.অফি.\nইউনিয়ন = ইউনি.',
  purposeList:['প্রদর্শনী পর্যবেক্ষণ','মাঠ পরিদর্শন','কৃষকদের পরামর্শ প্রদান','উঠান বৈঠক পরিচালনা','সার ও কীটনাশকের দোকান পরিদর্শন','এসএএও-এর কার্যক্রম তদারকি','বালাই পরিস্থিতি পর্যবেক্ষণ'],
  blocks:[], recurring:[],
  activities:[
    'প্রদর্শনীর সার্বিক অবস্থা ও অন্যান্য কার্যক্রম পর্যবেক্ষণ',
    'বীজতলা স্থাপন ও অন্যান্য কার্যক্রম পর্যবেক্ষণ',
    'প্রদর্শনী, রবি ফসলের মাঠ এবং সার ও কীটনাশকের দোকান পরিদর্শন',
    'প্রদর্শনী, রোপা আমন শস্য কর্তন এবং সার ও কীটনাশকের দোকান পরিদর্শন',
    'ক্ষতিকর পোকামাকড় দমনের জন্য আলোর ফাঁদ স্থাপনের পরামর্শ প্রদান'
  ],
  projects:['পার্টনার','রাজস্ব']
};

/* ---------------- স্টোরেজ: Supabase বা ডেমো ---------------- */
const CFG = window.APP_CONFIG || {};
const CLOUD = !!(CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY && window.supabase);
const sb = CLOUD ? window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY) : null;
let USER = null;

/* ইন্টারনেট ছাড়া কাজ: সার্ভারের তথ্যের কপি ফোনে থাকে, আর না পাঠানো পরিবর্তন "আউটবক্সে" জমা থাকে */
const ckey = k => `c:${USER.id}:${k}`;
const cacheGet = k => lsGet(ckey(k));
const cacheSet = (k, v) => lsSet(ckey(k), v);
const obKey = () => `outbox:${USER.id}`;
const obGet = () => (USER && CLOUD) ? (lsGet(obKey()) || {}) : {};
function obPut(k, v){ const o = obGet(); o[k] = v; lsSet(obKey(), o); }
function obDel(k){ const o = obGet(); if(k in o){ delete o[k]; lsSet(obKey(), o); } }
const obCount = () => Object.keys(obGet()).length;
const isNet = e => !navigator.onLine || /fetch|network|load failed|timeout/i.test(String((e && (e.message || e.details)) || e));
const R = { // সরাসরি সার্ভারে
  async profile(d){ const {error} = await sb.from('profiles').upsert({user_id:USER.id, data:d, updated_at:new Date().toISOString()}); if(error) throw error; },
  async month(ym, d){ const {error} = await sb.from('tour_months').upsert({user_id:USER.id, ym, data:d, updated_at:new Date().toISOString()}); if(error) throw error; },
  async upazila(id, d){ const {error} = await sb.from('upazilas').update({data:d, updated_at:new Date().toISOString()}).eq('id', id); if(error) throw error; }
};
async function cloudSave(key, entry, fn){
  try{ await fn(); obDel(key); return 'ok'; }
  catch(e){ if(isNet(e)){ obPut(key, entry); return 'queued'; } throw e; }
}
let flushing = false;
async function flushOutbox(){
  if(!CLOUD || !USER || flushing || !navigator.onLine || !obCount()) return;
  flushing = true;
  try{
    try{ await sb.auth.getSession(); }catch(e){} // মেয়াদ শেষ হলে লগইন নবায়ন
    for(const [k, v] of Object.entries(obGet())){
      try{
        if(v.op === 'profile') await R.profile(v.data);
        else if(v.op === 'month') await R.month(v.ym, v.data);
        else if(v.op === 'upazila') await R.upazila(v.id, v.data);
        obDel(k);
      }catch(e){ if(isNet(e)) break; console.error(e); obDel(k); }
    }
  } finally { flushing = false; updateNetState(); }
}
function updateNetState(){
  if(Object.keys(pending).length) return;
  const n = obCount();
  if(n) setSaveState(navigator.onLine ? 'সংরক্ষণ বাকি, আবার চেষ্টা হচ্ছে…' : 'অফলাইন: ফোনে রাখা আছে, ইন্টারনেট এলে সংরক্ষণ হবে');
  else setSaveState(navigator.onLine ? 'সংরক্ষিত' : 'অফলাইন');
}
window.addEventListener('online', () => { updateNetState(); flushOutbox(); });
window.addEventListener('offline', updateNetState);
setInterval(() => { if(obCount()) flushOutbox(); }, 30000);

const Store = {
  async getProfile(){
    if(!CLOUD) return lsGet('profile');
    const q = obGet().profile; if(q) return q.data; // না পাঠানো পরিবর্তনই সবচেয়ে নতুন
    try{
      const {data, error} = await sb.from('profiles').select('data').eq('user_id', USER.id).maybeSingle();
      if(error) throw error; const v = data ? data.data : null; cacheSet('profile', v); return v;
    }catch(e){ if(isNet(e)) return cacheGet('profile'); throw e; }
  },
  async saveProfile(d){
    if(!CLOUD) return lsSet('profile', d);
    cacheSet('profile', d);
    return cloudSave('profile', {op:'profile', data:d}, () => R.profile(d));
  },
  async getMonth(ym){
    if(!CLOUD) return lsGet('m-'+ym);
    const q = obGet()['m-'+ym]; if(q) return q.data;
    try{
      const {data, error} = await sb.from('tour_months').select('data').eq('user_id', USER.id).eq('ym', ym).maybeSingle();
      if(error) throw error; const v = data ? data.data : null; if(v) cacheSet('m-'+ym, v); return v;
    }catch(e){ if(isNet(e)) return cacheGet('m-'+ym); throw e; }
  },
  async saveMonth(ym, d){
    if(!CLOUD){ lsSet('m-'+ym, d); const idx = lsGet('months') || {}; idx[ym] = new Date().toISOString(); return lsSet('months', idx); }
    cacheSet('m-'+ym, d);
    const idx = cacheGet('months') || {}; idx[ym] = new Date().toISOString(); cacheSet('months', idx);
    return cloudSave('m-'+ym, {op:'month', ym, data:d}, () => R.month(ym, d));
  },
  async myUpazila(){
    const q = obGet().upazila;
    try{
      const {data:m, error} = await sb.from('upazila_members').select('upazila_id,role').eq('user_id', USER.id).maybeSingle();
      if(error) throw error; if(!m){ cacheSet('upazila', null); return null; }
      const {data:u, error:e2} = await sb.from('upazilas').select('id,district,name,data').eq('id', m.upazila_id).maybeSingle();
      if(e2) throw e2;
      const v = u ? Object.assign(u, {role:m.role}) : null;
      if(v && q && q.id === v.id) v.data = q.data; // না পাঠানো পরিবর্তন
      cacheSet('upazila', v); return v;
    }catch(e){ if(isNet(e)){ const v = cacheGet('upazila'); if(v && q && q.id === v.id) v.data = q.data; return v; } throw e; }
  },
  async saveUpazila(id, d){
    const c = cacheGet('upazila'); if(c && c.id === id){ c.data = d; cacheSet('upazila', c); }
    return cloudSave('upazila', {op:'upazila', id, data:d}, () => R.upazila(id, d));
  },
  async rpc(fn, args){ const {data, error} = await sb.rpc(fn, args || {}); if(error) throw error; return data; },
  async monthsSince(fromYM){
    if(!CLOUD){
      const out = [];
      try{ for(let i=0; i<localStorage.length; i++){ const k = localStorage.key(i);
        if(k.startsWith('bhromon:m-') && k.slice(10) >= fromYM) out.push({ym:k.slice(10), data:JSON.parse(localStorage.getItem(k))}); } }catch(e){}
      return out;
    }
    try{
      const {data, error} = await sb.from('tour_months').select('ym,data').eq('user_id', USER.id).gte('ym', fromYM);
      if(error) throw error;
      const ob = obGet();
      return (data || []).map(x => ob['m-'+x.ym] ? {ym:x.ym, data:ob['m-'+x.ym].data} : x);
    }catch(e){
      if(!isNet(e)) throw e;
      const idx = cacheGet('months') || {};
      return Object.keys(idx).filter(ym => ym >= fromYM).map(ym => ({ym, data:cacheGet('m-'+ym)})).filter(x => x.data);
    }
  },
  async listMonths(){
    if(!CLOUD){ const idx = lsGet('months') || {}; return Object.keys(idx).sort().reverse().map(ym => ({ym, updated_at:idx[ym]})); }
    try{
      const {data, error} = await sb.from('tour_months').select('ym,updated_at').eq('user_id', USER.id).order('ym', {ascending:false});
      if(error) throw error;
      const idx = cacheGet('months') || {}; (data || []).forEach(x => { if(!idx[x.ym]) idx[x.ym] = x.updated_at; }); cacheSet('months', idx);
      return data || [];
    }catch(e){
      if(!isNet(e)) throw e;
      const idx = cacheGet('months') || {}; return Object.keys(idx).sort().reverse().map(ym => ({ym, updated_at:idx[ym]}));
    }
  }
};
function lsGet(k){ try{ const v = localStorage.getItem('bhromon:'+k); return v ? JSON.parse(v) : null; }catch(e){ return null; } }
function lsSet(k,v){ try{ localStorage.setItem('bhromon:'+k, JSON.stringify(v)); }catch(e){} }

/* ---------------- সংরক্ষণ (দেরিতে, একসাথে) ---------------- */
let S = clone(DEFAULT_SETTINGS);
let M = null, curYM = '', curDoc = 'advance';
const pending = {};
function setSaveState(t){ const el = $('saveState'); el.textContent = t; el.classList.toggle('bad', /হয়নি|যায়নি/.test(t)); el.classList.toggle('off', /অফলাইন|বাকি/.test(t)); }
function queue(key, fn){
  setSaveState('সংরক্ষণ হচ্ছে…');
  clearTimeout(pending[key]?.t);
  pending[key] = {fn, t:setTimeout(() => run(key), 900)};
}
async function run(key){
  const p = pending[key]; if(!p) return; delete pending[key];
  try{ await p.fn(); updateNetState(); }
  catch(e){ console.error(e); setSaveState('সংরক্ষণ হয়নি: ' + ((e && e.message) || 'অজানা সমস্যা')); }
}
async function flush(){ await Promise.all(Object.keys(pending).map(k => { clearTimeout(pending[k].t); return run(k); })); }
const SHARED_KEYS = ['hq','memoPrefix','blocks','projects','purposeList','activities','recurring'];
let U = null; // বর্তমান উপজেলা {id, district, name, role, data}
const canEditShared = () => !U || U.role === 'admin';
function sharedPart(){ const d = {}; SHARED_KEYS.forEach(k => d[k] = clone(S[k] ?? DEFAULT_SETTINGS[k])); return d; }
const isEmptyVal = v => v == null || v === '' || (Array.isArray(v) && !v.length);
// উপজেলার তালিকার খালি অংশ নিজের তালিকা মুছে দেবে না
function applyShared(d){ if(!d) return; SHARED_KEYS.forEach(k => { if(!isEmptyVal(d[k])) S[k] = clone(d[k]); }); }
function sharedHasGaps(d){ return SHARED_KEYS.some(k => isEmptyVal((d || {})[k]) && !isEmptyVal(S[k])); }
const saveSettings = () => {
  queue('profile', () => Store.saveProfile(clone(S)));
  if(M && !isPastMonth() && M.rows.length) saveMonth(); // চলতি মাসের কপি হালনাগাদ
  if(U && U.role === 'admin'){ const id = U.id, d = sharedPart(); queue('upazila', () => Store.saveUpazila(id, d)); }
};
const SNAP_KEYS = ['name','designation','office','hq','supervisorName','supervisor','memoPrefix','abbrText','diaryLayout','defaultPurpose','blocks',...NT_KEYS];
const thisYM = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth()+1)}`; };
const isPastMonth = () => curYM < thisYM();
function makeSnap(){ const o = {takenAt:new Date().toISOString()}; SNAP_KEYS.forEach(k => o[k] = clone(S[k] ?? DEFAULT_SETTINGS[k])); return o; }
// চলতি ও আগামী মাসে কপি সবসময় হালনাগাদ; শেষ হয়ে যাওয়া মাসের কপি স্থির থাকে
const saveMonth = () => {
  if(!isPastMonth() || !M.snap) M.snap = makeSnap();
  const ym = curYM, d = clone(M); queue('m-'+ym, () => Store.saveMonth(ym, d));
};
// শেষ হয়ে যাওয়া মাসের কাগজ সেই মাসের সেটআপ দিয়ে তৈরি হয়
function withSnap(fn){
  if(!M || !M.snap || !isPastMonth()) return fn();
  const live = S;
  const snapBlocks = M.snap.blocks || [];
  S = Object.assign(clone(live), M.snap, {blocks: [...snapBlocks, ...live.blocks.filter(b => !snapBlocks.some(x => x.name === b.name))]});
  try{ return fn(); } finally { S = live; }
}
window.addEventListener('beforeunload', e => { if(Object.keys(pending).length){ flush(); e.preventDefault(); e.returnValue=''; } });

/* ---------------- লগইন ---------------- */
let signupMode = false;
function authMsg(t, err){ $('aMsg').textContent = t; $('aMsg').className = 'msg' + (err ? ' err' : ''); }
function setMode(sign){
  signupMode = sign;
  $('nameWrap').hidden = !sign;
  $('tabLogin').className = 'btn' + (sign ? '' : ' leaf'); $('tabSignup').className = 'btn' + (sign ? ' leaf' : '');
  $('tabLogin').setAttribute('aria-pressed', !sign); $('tabSignup').setAttribute('aria-pressed', sign);
  $('aSubmit').textContent = sign ? 'অ্যাকাউন্ট খুলুন' : 'লগইন করুন';
  $('aPass').autocomplete = sign ? 'new-password' : 'current-password';
  authMsg('');
}
$('tabLogin').onclick = () => setMode(false);
$('tabSignup').onclick = () => setMode(true);
function authErr(e){
  const m = (e && e.message) || '';
  if(/Invalid login/i.test(m)) return 'ইমেইল বা পাসওয়ার্ড ভুল।';
  if(/not confirmed/i.test(m)) return 'ইমেইল এখনো নিশ্চিত করা হয়নি। ইনবক্সে পাঠানো লিংকে চাপুন।';
  if(/already registered/i.test(m)) return 'এই ইমেইলে আগেই অ্যাকাউন্ট আছে। লগইন করুন।';
  if(/least 6/i.test(m)) return 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।';
  return 'সমস্যা হয়েছে: ' + m;
}
$('aSubmit').onclick = async () => {
  const email = $('aEmail').value.trim(), password = $('aPass').value;
  if(!email || !password) return authMsg('ইমেইল ও পাসওয়ার্ড দিন।', true);
  $('aSubmit').disabled = true;
  try{
    if(signupMode){
      const name = $('aName').value.trim();
      const {data, error} = await sb.auth.signUp({email, password, options:{data:{name}, emailRedirectTo: location.origin + location.pathname}});
      if(error) throw error;
      if(!data.session) authMsg('অ্যাকাউন্ট খোলা হয়েছে। ইমেইলে পাঠানো লিংকে চাপ দিয়ে নিশ্চিত করুন, তারপর লগইন করুন।');
    } else {
      const {error} = await sb.auth.signInWithPassword({email, password});
      if(error) throw error;
    }
  }catch(e){ authMsg(authErr(e), true); }
  $('aSubmit').disabled = false;
};
$('aForgot').onclick = async () => {
  const email = $('aEmail').value.trim();
  if(!email) return authMsg('আগে ইমেইল লিখুন।', true);
  const {error} = await sb.auth.resetPasswordForEmail(email, {redirectTo: location.origin + location.pathname});
  authMsg(error ? authErr(error) : 'পাসওয়ার্ড বদলানোর লিংক ইমেইলে পাঠানো হয়েছে।', !!error);
};
$('logout').onclick = async () => {
  await flush();
  if(!CLOUD) return;
  if(obCount()){ await flushOutbox(); }
  if(obCount()){ alert('কিছু তথ্য এখনো সার্ভারে যায়নি। ইন্টারনেট চালু করে উপরে "সংরক্ষিত" দেখা পর্যন্ত অপেক্ষা করুন, তারপর লগআউট করুন।'); return; }
  try{ Object.keys(localStorage).filter(k => k.startsWith(`bhromon:c:${USER.id}:`)).forEach(k => localStorage.removeItem(k)); localStorage.removeItem('bhromon:lastUser'); }catch(e){}
  try{ await sb.auth.signOut(); }catch(e){}
  location.reload();
};

/* ---------------- ট্যাব ---------------- */
function openTab(name){
  document.querySelectorAll('nav.tabs button').forEach(x => x.setAttribute('aria-selected', x.dataset.tab === name));
  document.querySelectorAll('.panel').forEach(p => p.classList.toggle('on', p.id === 'p-' + name));
  if(name === 'docs') renderDoc();
  if(name === 'archive') renderArchive();
  if(name === 'cover') renderCoverage();
}
document.querySelectorAll('nav.tabs button').forEach(b => b.onclick = () => openTab(b.dataset.tab));

/* ---------------- সেটআপ ---------------- */
function renderSetup(){
  document.querySelectorAll('[data-s]').forEach(i => { i.value = S[i.dataset.s] ?? ''; });
  $('acts').value = S.activities.join('\n');
  $('projects').value = S.projects.join('\n');
  $('purposeList').value = (S.purposeList || []).join('\n');
  renderBlocks(); renderRecs(); fillLists(); applyLock(); renderUpazila();
}
function applyLock(){
  const lock = !canEditShared();
  const sel = ['[data-s="hq"]','[data-s="memoPrefix"]','#blocksBody input','#blocksBody button','#bulk','#bulkAdd','#addBlock','#recList input','#recList select','#recList button','#addRec','#acts','#projects','#purposeList'];
  document.querySelectorAll(sel.join(',')).forEach(el => { el.disabled = lock; });
  document.querySelectorAll('[data-locknote]').forEach(el => { el.hidden = !lock; });
}
function fillLists(){
  $('dlActs').innerHTML = S.activities.map(a => `<option value="${esc(a)}">`).join('');
  $('dlProjects').innerHTML = S.projects.map(a => `<option value="${esc(a)}">`).join('');
}
document.querySelectorAll('[data-s]').forEach(i => i.addEventListener('input', () => { S[i.dataset.s] = i.value; saveSettings(); }));
$('acts').oninput = e => { S.activities = e.target.value.split('\n').map(s=>s.trim()).filter(Boolean); fillLists(); saveSettings(); };
$('ntReset').onclick = () => { if(!confirm('বিবরণীর সব বাক্য ডিফল্টে ফিরবে। চালিয়ে যাবেন?')) return; NT_KEYS.forEach(k => { S[k] = ''; }); saveSettings(); renderSetup(); renderRows(); };
$('purposeList').oninput = e => { S.purposeList = e.target.value.split('\n').map(s=>s.trim()).filter(Boolean); saveSettings(); };
$('projects').oninput = e => { S.projects = e.target.value.split('\n').map(s=>s.trim()).filter(Boolean); fillLists(); saveSettings(); };

function renderBlocks(){
  $('blocksBody').innerHTML = S.blocks.length ? S.blocks.map(b => `
    <tr data-id="${b.id}">
      <td><input data-k="name" value="${esc(b.name)}" aria-label="ব্লক"></td>
      <td><input data-k="union" value="${esc(b.union)}" aria-label="ইউনিয়ন"></td>
      <td><input data-k="saao" value="${esc(b.saao)}" aria-label="এসএএও"></td>
      <td><input data-k="km" inputmode="decimal" value="${esc(b.km)}" aria-label="দূরত্ব"></td>
      <td><button class="btn ghost small danger" data-del="${b.id}" aria-label="মুছুন">✕</button></td>
    </tr>`).join('') : `<tr><td colspan="5"><div class="warn">${canEditShared()
      ? 'ব্লকের তালিকা এখনো দেওয়া হয়নি। নিচের বাক্সে একসাথে তালিকা দিন' + (U ? ', এটাই উপজেলার সবার তালিকা হবে।' : '।')
      : 'উপজেলার অ্যাডমিন এখনো ব্লকের তালিকা দেননি। তিনি তালিকা দিলে এখানে নিজে থেকে চলে আসবে।'}</div></td></tr>`;
  applyLock();
}
$('blocksBody').addEventListener('input', e => {
  const tr = e.target.closest('tr'); if(!tr || !tr.dataset.id) return;
  const b = S.blocks.find(x => x.id === tr.dataset.id); const k = e.target.dataset.k;
  const old = b.name; b[k] = e.target.value;
  if(k === 'name' && M) M.rows.forEach(r => (r.visits||[]).forEach(v => { if(v.block === old) v.block = b.name; }));
  saveSettings();
});
$('blocksBody').addEventListener('click', e => {
  const id = e.target.dataset.del; if(!id) return;
  S.blocks = S.blocks.filter(b => b.id !== id); renderBlocks(); saveSettings();
});
$('addBlock').onclick = () => { S.blocks.push({id:uid(), name:'', union:'', saao:'', km:''}); renderBlocks(); saveSettings(); };
$('bulkAdd').onclick = () => {
  const have = new Set(S.blocks.map(b => b.name));
  $('bulk').value.split('\n').map(l => l.trim()).filter(Boolean).forEach(l => {
    const [name, union='', saao='', km=''] = l.split(/[,،]/).map(x => x.trim());
    if(name && !have.has(name)){ S.blocks.push({id:uid(), name, union, saao, km:en(km)}); have.add(name); }
  });
  $('bulk').value = ''; renderBlocks(); saveSettings();
};

/* ---------------- উপজেলা ---------------- */
const DISTRICTS = ['ঢাকা','গাজীপুর','নারায়ণগঞ্জ','নরসিংদী','মানিকগঞ্জ','মুন্সীগঞ্জ','ফরিদপুর','গোপালগঞ্জ','মাদারীপুর','রাজবাড়ী','শরীয়তপুর','কিশোরগঞ্জ','টাঙ্গাইল',
  'চট্টগ্রাম','কক্সবাজার','রাঙ্গামাটি','বান্দরবান','খাগড়াছড়ি','কুমিল্লা','ব্রাহ্মণবাড়িয়া','চাঁদপুর','ফেনী','লক্ষ্মীপুর','নোয়াখালী',
  'রাজশাহী','নওগাঁ','নাটোর','চাঁপাইনবাবগঞ্জ','পাবনা','সিরাজগঞ্জ','বগুড়া','জয়পুরহাট',
  'খুলনা','বাগেরহাট','সাতক্ষীরা','যশোর','ঝিনাইদহ','মাগুরা','নড়াইল','কুষ্টিয়া','চুয়াডাঙ্গা','মেহেরপুর',
  'বরিশাল','ভোলা','পটুয়াখালী','পিরোজপুর','ঝালকাঠি','বরগুনা','সিলেট','মৌলভীবাজার','হবিগঞ্জ','সুনামগঞ্জ',
  'রংপুর','দিনাজপুর','ঠাকুরগাঁও','পঞ্চগড়','নীলফামারী','লালমনিরহাট','কুড়িগ্রাম','গাইবান্ধা','ময়মনসিংহ','জামালপুর','শেরপুর','নেত্রকোনা'].sort((a,b)=>a.localeCompare(b,'bn'));
let upList = null, upDistrict = '';
function upErr(e){
  const m = (e && e.message) || '';
  if(/upazila_exists/.test(m)) return 'এই নামে উপজেলা আগেই আছে। তালিকা থেকে যোগ দিন।';
  if(/last_admin/.test(m)) return 'আপনি একমাত্র অ্যাডমিন। আগে অন্য কাউকে অ্যাডমিন করুন।';
  if(/not_admin/.test(m)) return 'এটা শুধু অ্যাডমিন করতে পারেন।';
  return 'সমস্যা হয়েছে: ' + m;
}
const cleanName = t => t.trim().replace(/\s*(উপজেলা|জেলা)$/,'').trim();
// বানানের ছোটখাটো পার্থক্য উপেক্ষা করে তুলনা (ঊ/উ, ী/ি, ূ/ু, ৎ/ত, ঁ, স্পেস)
const normName = t => cleanName(t).replace(/\s+/g,'').replace(/ঊ/g,'উ').replace(/ী/g,'ি').replace(/ূ/g,'ু').replace(/ৎ/g,'ত').replace(/ঁ/g,'').replace(/য়/g,'য়');
function similarNames(name, list){ const n = normName(name); return list.filter(u => { const m = normName(u.name); return m === n || (n.length > 2 && (m.includes(n) || n.includes(m))); }); }
async function refreshShared(){
  U = await Store.myUpazila();
  if(U){
    const gaps = sharedHasGaps(U.data);
    applyShared(U.data);
    if(gaps && U.role === 'admin') saveSettings(); // অ্যাডমিনের তালিকা দিয়ে উপজেলার খালি অংশ পূরণ
  }
  renderSetup(); renderJoinBanner(); if(M) renderRows();
}
async function renderUpazila(){
  const box = $('upBox');
  if(!CLOUD){ box.hidden = true; return; }
  box.hidden = false;
  if(U){
    box.innerHTML = `<h2>আমার উপজেলা</h2>
      <p style="margin:0">${esc(U.name)}, ${esc(U.district)} <span class="badge ${U.role==='admin'?'ad':''}">${U.role === 'admin' ? 'অ্যাডমিন' : 'সদস্য'}</span></p>
      <p class="hint">${U.role === 'admin' ? 'রওয়ানার স্থান, ব্লক, প্রকল্প, উদ্দেশ্য ও নির্দিষ্ট ভ্রমণের তালিকা আপনি বদলালে উপজেলার সবার জন্য বদলাবে।' : 'রওয়ানার স্থান, ব্লক, প্রকল্প, উদ্দেশ্য ও নির্দিষ্ট ভ্রমণের তালিকা উপজেলার অ্যাডমিন ঠিক করেন। নিজের নাম, পদবি ও সময় আপনি বদলাতে পারবেন।'}</p>
      <details><summary>উপজেলার সদস্য</summary><div class="members" id="memList"><p class="hint">লোড হচ্ছে…</p></div></details>
      <div class="acts"><button class="btn small ghost danger" id="upLeave">উপজেলা ছাড়ুন</button></div>
      <div class="msg" id="upMsg"></div>`;
    $('upLeave').onclick = async () => {
      if(!confirm('উপজেলা ছাড়লে যৌথ তালিকা আর আপডেট হবে না, এখনকার কপিটা আপনার কাছে থাকবে। ছাড়বেন?')) return;
      try{ await Store.rpc('leave_upazila'); U = null; renderSetup(); renderJoinBanner(); }catch(e){ $('upMsg').textContent = upErr(e); $('upMsg').className = 'msg err'; }
    };
    box.querySelector('details').addEventListener('toggle', e => { if(e.target.open) loadMembers(); });
    return;
  }
  box.innerHTML = `<h2>আপনার উপজেলায় যোগ দিন</h2>
    <p class="hint">যোগ দিলে উপজেলার ব্লক, এসএএও, দূরত্ব, প্রকল্প ও উদ্দেশ্যের তালিকা একবারে পেয়ে যাবেন।</p>
    <label class="f"><span>ধাপ ১: জেলা বাছাই করুন</span><select id="upDist"><option value="">জেলা বাছুন</option>${DISTRICTS.map(d => `<option ${d===upDistrict?'selected':''}>${d}</option>`).join('')}</select></label>
    <div id="upChoices"></div><div class="msg" id="upMsg"></div>`;
  $('upDist').onchange = e => { upDistrict = e.target.value; renderChoices(); };
  if(upDistrict) renderChoices();
}
async function renderChoices(){
  const el = $('upChoices'); if(!upDistrict){ el.innerHTML = ''; return; }
  el.innerHTML = '<p class="hint">লোড হচ্ছে…</p>';
  try{ upList = await Store.rpc('list_upazilas'); }catch(e){ el.innerHTML = '<p class="hint">তালিকা আনা যায়নি। ইন্টারনেট দেখুন।</p>'; return; }
  const list = upList.filter(u => u.district === upDistrict);
  el.innerHTML = (list.length ? `<p style="margin:10px 0 2px;font-weight:600">ধাপ ২: নিচে আপনার উপজেলার নামে চাপ দিন</p>
      <p class="hint" style="margin:0 0 4px">শুধু জেলা বাছাই করলে যোগ দেওয়া হয় না।</p>
      <div class="uplist">${list.map(u => `<button class="btn" data-join="${u.id}"><span>${esc(u.name)}</span><small class="status">${bn(u.members)} জন</small></button>`).join('')}</div>`
      : `<p class="hint" style="margin-top:8px">এই জেলায় এখনো কোনো উপজেলা তৈরি হয়নি।</p>`) +
    `<details ${list.length ? '' : 'open'}><summary>তালিকায় আপনার উপজেলা নেই? নতুন তৈরি করুন</summary>
      <label class="f"><span>উপজেলার নাম</span><input id="upName" placeholder="যেমন: রাউজান"></label>
      <p class="hint">তৈরি করলে আপনি অ্যাডমিন হবেন। উপজেলার ব্লক, এসএএও ও দূরত্বের তালিকা আপনাকেই সেটআপে দিতে হবে, আগে থেকে দেওয়া থাকে না।</p>
      <button class="btn leaf small" id="upCreate">উপজেলা তৈরি করুন</button></details>`;
  el.querySelectorAll('[data-join]').forEach(b => b.onclick = async () => {
    if(!confirm('এই উপজেলায় যোগ দেবেন? উপজেলার ব্লক, এসএএও ও অন্যান্য তালিকা আপনার সেটআপে চলে আসবে।')) return;
    try{ await Store.rpc('join_upazila', {p_id: b.dataset.join}); await refreshShared(); }catch(e){ $('upMsg').textContent = upErr(e); $('upMsg').className = 'msg err'; }
  });
  $('upCreate').onclick = async () => {
    const name = cleanName($('upName').value);
    if(!name) return;
    if(list.some(u => u.name === name)) { $('upMsg').textContent = 'এই নামে উপজেলা আগেই আছে। উপরের তালিকা থেকে যোগ দিন।'; $('upMsg').className = 'msg err'; return; }
    const sim = similarNames(name, list);
    if(sim.length && !confirm(`এই জেলায় ইতিমধ্যে আছে: ${sim.map(u => u.name).join(', ')}। এটাই আপনার উপজেলা হলে "Cancel" চেপে উপরের তালিকা থেকে যোগ দিন। তবুও নতুন "${name}" তৈরি করবেন?`)) return;
    if(!confirm(`"${name}, ${upDistrict}" নামে নতুন উপজেলা তৈরি হবে এবং আপনি অ্যাডমিন হবেন। নিশ্চিত?`)) return;
    try{ await Store.rpc('create_upazila', {p_district: upDistrict, p_name: name, p_data: sharedPart()}); await refreshShared(); }
    catch(e){ $('upMsg').textContent = upErr(e); $('upMsg').className = 'msg err'; }
  };
}
async function loadMembers(){
  const el = $('memList');
  try{
    const ms = await Store.rpc('list_members');
    el.innerHTML = ms.map(m => `<div><span>${esc(m.name || 'নাম দেওয়া হয়নি')}<br><small>${esc(m.designation)}</small></span>
      <span>${m.role === 'admin' ? '<span class="badge ad">অ্যাডমিন</span>' : '<span class="badge">সদস্য</span>'}
      ${U.role === 'admin' && m.user_id !== USER.id ? `<button class="btn small" data-role="${m.role==='admin'?'member':'admin'}" data-uid="${m.user_id}">${m.role==='admin'?'সদস্য করুন':'অ্যাডমিন করুন'}</button>` : ''}</span></div>`).join('');
    el.querySelectorAll('[data-role]').forEach(b => b.onclick = async () => {
      try{ await Store.rpc('set_member_role', {p_user: b.dataset.uid, p_role: b.dataset.role}); loadMembers(); }
      catch(e){ $('upMsg').textContent = upErr(e); $('upMsg').className = 'msg err'; }
    });
  }catch(e){ el.innerHTML = '<p class="hint">সদস্য তালিকা আনা যায়নি।</p>'; }
}

function renderJoinBanner(){
  const b = $('joinBanner'); if(!b) return;
  b.hidden = !(CLOUD && !U);
  b.innerHTML = `আপনি এখনো কোনো উপজেলায় যোগ দেননি। <button class="btn small leaf" id="goJoin">উপজেলায় যোগ দিন</button>`;
  const g = $('goJoin'); if(g) g.onclick = () => { openTab('setup'); $('upBox').scrollIntoView({behavior:'smooth'}); };
}

/* নির্দিষ্ট মাসিক ভ্রমণ */
const NTH = [['1','প্রথম'],['2','দ্বিতীয়'],['3','তৃতীয়'],['4','চতুর্থ'],['last','শেষ']];
function renderRecs(){
  $('recList').innerHTML = S.recurring.map(r => `
  <div class="rec" data-id="${r.id}">
    <div class="g2">
      <label class="f"><span>গন্তব্য</span><input data-k="dest" value="${esc(r.dest)}" placeholder="যেমন: জেলা কৃষি অফিস, চট্টগ্রাম"></label>
      <label class="f"><span>উদ্দেশ্য</span><input data-k="purpose" value="${esc(r.purpose)}" placeholder="যেমন: মাসিক সমন্বয় সভায় যোগদান"></label>
    </div>
    <div class="g4">
      <label class="f"><span>কবে</span><select data-k="rule"><option value="nth" ${r.rule==='nth'?'selected':''}>মাসের নির্দিষ্ট বার</option><option value="date" ${r.rule==='date'?'selected':''}>মাসের নির্দিষ্ট তারিখ</option></select></label>
      ${r.rule === 'date'
        ? `<label class="f"><span>তারিখ</span><input data-k="day" inputmode="numeric" value="${esc(r.day)}"></label><span></span>`
        : `<label class="f"><span>কততম</span><select data-k="n">${NTH.map(([v,t]) => `<option value="${v}" ${r.n===v?'selected':''}>${t}</option>`).join('')}</select></label>
           <label class="f"><span>বার</span><select data-k="dow">${DAYS.map((d,i) => `<option value="${i}" ${String(r.dow)===String(i)?'selected':''}>${d}</option>`).join('')}</select></label>`}
      <label class="f"><span>আসা-যাওয়া (কিমি)</span><input data-k="km" inputmode="decimal" value="${esc(r.km)}"></label>
    </div>
    <div class="g4">
      <label class="f"><span>রওয়ানা</span><input type="time" data-k="dep" value="${r.dep}"></label>
      <label class="f"><span>পৌঁছানো</span><input type="time" data-k="arr" value="${r.arr}"></label>
      <label class="f"><span>ফেরা</span><input type="time" data-k="ret" value="${r.ret}"></label>
      <label class="f"><span>যানবাহন</span><input data-k="vehicle" value="${esc(r.vehicle)}"></label>
    </div>
    <button class="btn ghost small danger" data-del="${r.id}">এই নির্দিষ্ট ভ্রমণ মুছুন</button>
  </div>`).join('');
  applyLock();
}
$('recList').addEventListener('input', e => {
  const box = e.target.closest('.rec'); const k = e.target.dataset.k; if(!box || !k) return;
  const r = S.recurring.find(x => x.id === box.dataset.id); r[k] = e.target.value;
  if(k === 'rule') renderRecs();
  saveSettings();
});
$('recList').addEventListener('click', e => {
  const id = e.target.dataset.del; if(!id) return;
  S.recurring = S.recurring.filter(r => r.id !== id); renderRecs(); saveSettings();
});
$('addRec').onclick = () => {
  S.recurring.push({id:uid(), dest:'', purpose:'মাসিক সমন্বয় সভায় যোগদান', rule:'nth', n:'2', dow:'4', day:'', km:'', dep:'08:30', arr:'10:30', ret:'16:30', vehicle:'মোটর সাইকেল'});
  renderRecs(); saveSettings();
};
function recDate(r, y, m){
  const last = new Date(y, m, 0).getDate();
  if(r.rule === 'date'){ const d = parseInt(en(r.day)); return d >= 1 && d <= last ? `${y}-${pad(m)}-${pad(d)}` : null; }
  const hits = [];
  for(let d=1; d<=last; d++) if(new Date(y, m-1, d).getDay() === Number(r.dow)) hits.push(d);
  const d = r.n === 'last' ? hits[hits.length-1] : hits[Number(r.n)-1];
  return d ? `${y}-${pad(m)}-${pad(d)}` : null;
}

/* ---------------- মাসের ডাটা ---------------- */
function emptyMonth(){ return {holidays:'', tours:10, rows:[], locked:false, advance:null, lockedAt:null}; }
async function loadMonth(ym){
  await flush();
  curYM = ym; $('month').value = ym;
  try{ M = (await Store.getMonth(ym)) || emptyMonth(); }
  catch(e){ M = emptyMonth(); setSaveState('এই মাসের তথ্য আনা যায়নি, ইন্টারনেট দেখুন'); }
  if(!M.snap && M.rows.length) saveMonth(); // পুরোনো মাসের জন্য প্রথমবার কপি রাখা
  renderPlan();
}
$('month').onchange = e => { if(e.target.value) loadMonth(e.target.value); };
$('holidays').oninput = e => { M.holidays = e.target.value; saveMonth(); };
$('tours').oninput = e => { M.tours = e.target.value; saveMonth(); };

const blockOf = name => S.blocks.find(b => b.name === name);
function newVisit(block, work){ return {block: block || '', saao:'', project:'', farmers:'', work: work || ''}; }
function newField(date){
  return {id:uid(), kind:'field', date, visits:[newVisit()], purposes:[], purpose:'', dest:'', dep:S.dep, arr:S.arr, move:S.move, ret:S.ret, vehicle:S.vehicle, km:'', cancelled:false, reason:'', custom:''};
}
function newOther(date, r){
  return {id:uid(), kind:'other', date, visits:[], dest: r ? r.dest : '', purpose: r ? r.purpose : '',
    dep: r ? r.dep : S.dep, arr: r ? r.arr : S.arr, move:'', ret: r ? r.ret : S.ret, vehicle: r ? r.vehicle : S.vehicle,
    km: r ? r.km : '', cancelled:false, reason:'', custom:''};
}
function workingDays(ym, holidayStr){
  const [y,m] = ym.split('-').map(Number);
  const hol = new Set(en(holidayStr).split(/[,\s]+/).map(Number).filter(Boolean));
  const out = []; const last = new Date(y, m, 0).getDate();
  for(let d=1; d<=last; d++){
    const dow = new Date(y, m-1, d).getDay();
    if(dow === 5 || dow === 6 || hol.has(d)) continue;
    out.push(`${y}-${pad(m)}-${pad(d)}`);
  }
  return out;
}
/* ---------------- ব্লক কভারেজ ---------------- */
const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`; };
function ymAdd(ym, k){ let [y,m] = ym.split('-').map(Number); m += k; while(m < 1){ m += 12; y--; } while(m > 12){ m -= 12; y++; } return `${y}-${pad(m)}`; }
const daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000);
// ব্লক অনুযায়ী শেষ ভ্রমণ, গত ১২ মাসে কতবার, আর পরের পরিকল্পিত তারিখ
// before দিলে শুধু সেই তারিখের আগের ভ্রমণ ধরা হয় (স্বয়ংক্রিয় সূচির জন্য)
async function coverageMap(before){
  const today = todayISO(), cutoff = before || today, from = ymAdd(today.slice(0,7), -12);
  let months = [];
  try{ months = await Store.monthsSince(from); }catch(e){ console.error(e); }
  months = months.filter(x => x.ym !== curYM);
  if(M) months.push({ym:curYM, data:M});
  const map = {};
  months.forEach(({data}) => (data.rows || []).forEach(r => {
    if(r.cancelled || r.kind !== 'field') return;
    (r.visits || []).forEach(v => {
      if(!v.block) return;
      const e = map[v.block] || (map[v.block] = {last:'', count:0, next:''});
      if(r.date <= today && r.date < (before ? cutoff : '9999')){ if(r.date > e.last) e.last = r.date; if(r.date >= from + '-01') e.count++; }
      else if(!before && r.date > today && (!e.next || r.date < e.next)) e.next = r.date;
    });
  }));
  return map;
}
async function renderCoverage(){
  const el = $('coverBody'); el.innerHTML = '<p class="hint">হিসাব হচ্ছে…</p>';
  const blocks = S.blocks.filter(b => b.name.trim());
  if(!blocks.length){ el.innerHTML = '<p class="hint">সেটআপে কোনো ব্লক নেই।</p>'; return; }
  const cov = await coverageMap(), today = todayISO();
  const rows = blocks.map((b, i) => { const c = cov[b.name] || {last:'', count:0, next:''}; return {b, i, ...c, ago: c.last ? daysBetween(c.last, today) : null}; })
    .sort((x, y) => (x.last || '').localeCompare(y.last || '') || x.i - y.i);
  const late = rows.filter(r => r.ago == null || r.ago > 90);
  $('coverSummary').innerHTML = late.length
    ? `<div class="warn">${bn(blocks.length)}টি ব্লকের মধ্যে ${bn(late.length)}টিতে ৩ মাসের বেশি যাওয়া হয়নি${late.some(r => r.next) ? ' (কয়েকটিতে ভ্রমণ পরিকল্পিত আছে)' : ''}। স্বয়ংক্রিয় সূচি এগুলো আগে বসাবে।</div>`
    : `<div class="locknote">সব ${bn(blocks.length)}টি ব্লকে গত ৩ মাসের মধ্যে যাওয়া হয়েছে।</div>`;
  el.innerHTML = `<div class="scroll"><table class="grid cover"><thead><tr><th>ব্লক</th><th>ইউনিয়ন</th><th>শেষ ভ্রমণ</th><th>১২ মাসে</th><th>পরিকল্পিত</th></tr></thead><tbody>
    ${rows.map(r => `<tr class="${r.ago == null || r.ago > 90 ? 'late' : ''}">
      <td>${esc(r.b.name)}</td><td>${esc(r.b.union)}</td>
      <td>${r.last ? `${fmtDate(r.last)}<br><small>${r.ago === 0 ? 'আজ' : bn(r.ago) + ' দিন আগে'}</small>` : '<small>গত ১২ মাসে যাওয়া হয়নি</small>'}
        ${r.ago == null || r.ago > 90 ? '<br><span class="badge cn">৩ মাসের বেশি</span>' : ''}</td>
      <td>${bn(r.count)} বার</td><td>${r.next ? fmtDate(r.next) : ''}</td></tr>`).join('')}
    </tbody></table></div>`;
}

async function generate(){
  const [y, mo] = curYM.split('-').map(Number);
  const blocks = S.blocks.filter(b => b.name.trim());
  if(!blocks.length){ $('genHint').textContent = canEditShared() ? 'আগে সেটআপে ব্লকের তালিকা দিন।' : 'উপজেলার অ্যাডমিন এখনো ব্লকের তালিকা দেননি। তাঁকে জানান।'; return; }
  const rows = [];
  const fixed = new Set();
  S.recurring.forEach(r => { const d = recDate(r, y, mo); if(d && r.dest){ rows.push(newOther(d, r)); fixed.add(d); } });
  const days = workingDays(curYM, M.holidays).filter(d => !fixed.has(d));
  const n = Math.min(Math.max(1, parseInt(en(M.tours)) || 1), days.length);
  const per = Math.min(blocks.length, Math.max(1, parseInt(S.blocksPerTrip) || 1));
  const acts = S.activities.length ? S.activities : ['প্রদর্শনী পর্যবেক্ষণ'];
  // সবচেয়ে বেশিদিন না যাওয়া ব্লক আগে; বাছাইয়ের পর সেটআপের ক্রমে সাজানো যাতে পাশাপাশি ব্লক একদিনে পড়ে
  $('genHint').textContent = 'কোন ব্লকে কবে গেছেন দেখে সূচি তৈরি হচ্ছে…';
  const cov = await coverageMap(`${curYM}-01`);
  const order = blocks.map((b, i) => ({b, i, last:(cov[b.name] || {}).last || ''}))
    .sort((a, b) => a.last.localeCompare(b.last) || a.i - b.i);
  const need = n * per, picked = [];
  while(picked.length < need){
    const batch = order.slice(0, Math.min(order.length, need - picked.length)).sort((a, b) => a.i - b.i);
    picked.push(...batch.map(x => x.b));
  }
  let k = 0;
  for(let i=0; i<n; i++){
    const r = newField(days[Math.floor(i * days.length / n)]);
    r.purposes = (S.purposeList || []).slice(0, 3);
    r.visits = [];
    for(let j=0; j<per; j++){
      const b = picked[k++];
      if(!r.visits.some(v => v.block === b.name)) r.visits.push(newVisit(b.name, acts[(i + j*2) % acts.length]));
    }
    rows.push(r);
  }
  const neglected = order.slice(0, need).filter(x => !x.last || daysBetween(x.last, `${curYM}-01`) > 90).length;
  M.rows = rows.sort((a,b) => a.date.localeCompare(b.date));
  $('genHint').textContent = `${bn(n)}টি মাঠ ভ্রমণ${fixed.size ? ` ও ${bn(fixed.size)}টি নির্দিষ্ট ভ্রমণ` : ''} বসানো হয়েছে। যেসব ব্লকে বেশিদিন যাওয়া হয়নি সেগুলো আগে রাখা হয়েছে${neglected ? ` (এর মধ্যে ${bn(neglected)}টিতে ৩ মাসের বেশি যাওয়া হয়নি)` : ''}। প্রতিটি খুলে প্রদর্শনীর কৃষক ও কাজ ঠিক করে নিন।`;
  renderRows(); saveMonth();
}
$('gen').onclick = () => {
  if(M.locked) return alert('অগ্রিম সূচি চূড়ান্ত করা আছে। নতুন সূচি তৈরি করতে আগে "চূড়ান্ত বাতিল" করুন।');
  if(M.rows.length && !confirm('এই মাসের বর্তমান সূচি মুছে নতুন তৈরি হবে। চালিয়ে যাবেন?')) return;
  generate();
};
function firstDay(){ return `${curYM}-01`; }
$('addField').onclick = () => { const r = newField(firstDay()); M.rows.push(r); openId = r.id; renderRows(); saveMonth(); };
$('addOther').onclick = () => { const r = newOther(firstDay()); M.rows.push(r); openId = r.id; renderRows(); saveMonth(); };

/* অগ্রিম সূচি চূড়ান্ত করা */
function unionLabel(u){ u = (u || '').trim(); if(!u) return ''; return /(ইউনিয়ন|পৌরসভা)$/.test(u) ? u : u + ' ইউনিয়ন'; }
function joinBn(a){ return a.length <= 1 ? a.join('') : a.slice(0,-1).join(', ') + ' ও ' + a[a.length-1]; }
function placesOf(r){
  if(r.kind !== 'field') return r.dest;
  const groups = [];
  r.visits.filter(v => v.block).forEach(v => {
    const u = unionLabel((blockOf(v.block) || {}).union);
    let g = groups.find(x => x.u === u); if(!g){ g = {u, b:[]}; groups.push(g); }
    g.b.push(v.block);
  });
  return groups.map(g => g.u ? `${g.u} (${joinBn(g.b)} ব্লক)` : `${joinBn(g.b)} ব্লক`).join(', ');
}
function advPurpose(r){
  const list = [...(r.purposes || []), ...(r.purpose ? [r.purpose] : [])];
  if(r.kind === 'field' && !list.length) list.push(S.defaultPurpose);
  return list.join('\n');
}
function fmtPurpose(t){ return esc(joinBn(String(t || '').split('\n').filter(Boolean))); }
function placeKey(r){ return r.kind === 'field' ? 'B:' + r.visits.map(v => v.block).filter(Boolean).join('|') : 'D:' + r.dest; }
function sameAsAdvance(s, r){ return s.date === r.date && (s.key != null ? s.key === placeKey(r) : s.place === placesOf(r)); }
function snapshot(){ return M.rows.filter(r => !r.cancelled).map(r => ({id:r.id, date:r.date, place:placesOf(r), key:placeKey(r), purpose:advPurpose(r)})); }
function renderLock(){
  const b = $('lockBox');
  if(M.locked){
    const pend = M.rows.filter(syncNeeded).length;
    b.innerHTML = `<div><strong>অগ্রিম সূচি চূড়ান্ত</strong><div class="hint" style="margin:2px 0 0">এখন যেকোনো ভ্রমণ বদলালে সংশোধিত সূচিতে নিজে থেকে দেখাবে। ভ্রমণ না হলে "বাতিল" দিন, মুছবেন না।</div>
      ${pend ? `<div class="locknote">${bn(pend)}টি ভ্রমণের উদ্দেশ্য অগ্রিম সূচির সাথে মিলছে না। অগ্রিম সূচি এখনো জমা না দিলে উদ্দেশ্যগুলো সেখানেও বসাতে পারেন (তারিখ ও স্থান বদলাবে না)।
        <div class="acts" style="margin-top:6px"><button class="btn small leaf" id="syncAll">সব উদ্দেশ্য অগ্রিম সূচিতে বসান</button></div></div>` : ''}</div>
      <button class="btn small" id="unlock">চূড়ান্ত বাতিল</button>`;
    if(pend) $('syncAll').onclick = () => {
      if(!confirm('অগ্রিম সূচিতে শুধু উদ্দেশ্যগুলো বদলাবে, তারিখ ও স্থান আগের মতোই থাকবে। চালিয়ে যাবেন?')) return;
      M.rows.filter(syncNeeded).forEach(r => { advSnap(r).purpose = advPurpose(r); });
      renderRows(); saveMonth();
    };
    $('unlock').onclick = () => { if(confirm('চূড়ান্ত বাতিল করলে সংরক্ষিত অগ্রিম সূচি মুছে যাবে। এর পর আবার চূড়ান্ত করতে হবে। চালিয়ে যাবেন?')){ M.locked = false; M.advance = null; renderPlan(); saveMonth(); } };
  } else {
    b.innerHTML = `<div><strong>অগ্রিম সূচি এখনো চূড়ান্ত নয়</strong><div class="hint" style="margin:2px 0 0">জমা দেওয়ার দিন চূড়ান্ত করুন। এরপর সব পরিবর্তন সংশোধিত সূচিতে আলাদা করে দেখাবে।</div></div>
      <button class="btn leaf small" id="lock" ${M.rows.length ? '' : 'disabled'}>অগ্রিম সূচি চূড়ান্ত করুন</button>`;
    $('lock').onclick = () => { M.locked = true; M.advance = snapshot(); M.lockedAt = new Date().toISOString(); renderPlan(); saveMonth(); };
  }
}
function statusOf(r){
  if(!M.locked) return r.cancelled ? 'cancel' : '';
  const s = (M.advance || []).find(a => a.id === r.id);
  if(!s) return r.cancelled ? 'cancel' : 'added';
  if(r.cancelled) return 'cancel';
  return sameAsAdvance(s, r) ? '' : 'changed';
}
function advSnap(r){ return M.locked ? (M.advance || []).find(a => a.id === r.id) : null; }
function syncNeeded(r){ const s = advSnap(r); return !!(s && !r.cancelled && s.purpose !== advPurpose(r)); }
const BADGE = {changed:'<span class="badge ch">পরিবর্তিত</span>', cancel:'<span class="badge cn">বাতিল</span>', added:'<span class="badge ad">অতিরিক্ত</span>'};

/* ---------------- বিবরণ তৈরি ---------------- */
// ভ্রমণ বিবরণীর যাত্রা, গন্তব্য ও প্রত্যাবর্তন কলামে এবং সংশোধিত সূচির স্থান কলামে সংক্ষিপ্ত রূপ; পুরো শব্দ মিললে তবেই (যেমন "অফিসার" বদলাবে না)
function abbr(t){
  const pairs = String(S.abbrText || '').split('\n').map(l => l.split('=')).filter(x => x.length === 2)
    .map(([a,b]) => [a.trim(), b.trim()]).filter(([a]) => a).sort((x,y) => y[0].length - x[0].length);
  let out = String(t ?? '');
  pairs.forEach(([a,b]) => {
    const re = new RegExp('(?<![\u0980-\u09FF])' + a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\u0980-\u09FF])', 'g');
    out = out.replace(re, b);
  });
  return out;
}
function autoKm(r){
  if(r.kind === 'other') return num(r.km);
  const ks = r.visits.map(v => num((blockOf(v.block) || {}).km));
  return ks.length ? Math.max(...ks) * 2 : 0;
}
const kmOf = r => (r.kind === 'field' && r.km !== '' && r.km != null) ? num(r.km) : autoKm(r);
function saaoOf(v){ return v.saao || (blockOf(v.block) || {}).saao || ''; }
function workOf(v){
  let pre = '';
  if(v.project) pre = `${v.project} প্রকল্পের আওতায় স্থাপিত প্রদর্শনীর ${v.farmers ? `কৃষক ${v.farmers} এর ` : ''}`;
  else if(v.farmers) pre = `কৃষক ${v.farmers} এর `;
  let w = (v.work || 'মাঠ পরিদর্শন').trim();
  if(/প্রদর্শনীর\s*$/.test(pre)) w = w.replace(/^প্রদর্শনীর\s+/, '');
  return pre + w;
}
function ntFill(key, vars){
  const t = ((S[key] || '').trim()) || DEFAULT_NT[key];
  return t.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m)).replace(/\s+/g, ' ').trim();
}
function narrative(r){
  if(r.custom && r.custom.trim()) return r.custom.trim();
  const veh = (r.vehicle || '').trim(), km = kmOf(r);
  const tail = `${veh ? ` ${veh}যোগে ভ্রমণ সম্পন্ন করা হয়েছে।` : ''} আসা-যাওয়ায় ${km ? bn(km) : '....'} কিঃ মিঃ`;
  const base = {dep:tl(r.dep), arr:tl(r.arr), ret:tl(r.ret), move:tl(r.move), hq:S.hq || '....'};
  if(r.kind === 'other'){
    return ntFill('ntOther', {...base, dest:r.dest || '....', purpose:r.purpose || '....'}) + tail;
  }
  const v = r.visits.filter(x => x.block);
  if(!v.length) return 'ব্লক বাছাই করুন।';
  const s0 = saaoOf(v[0]);
  const parts = [
    ntFill('ntOpen', {...base, blocks:v.map(x=>x.block).join(', '), block:v[0].block, firstblock:`${v.length > 1 ? 'প্রথমে ' : ''}${v[0].block}`}),
    ntFill(s0 ? 'ntSaao' : 'ntNoSaao', {...base, block:v[0].block, saao:s0 || '', work:workOf(v[0])})
  ];
  for(let i=1; i<v.length; i++){
    const s = saaoOf(v[i]);
    parts.push(ntFill(s ? 'ntNext' : 'ntNextNoSaao', {...base, block:v[i].block, saao:s || '', movetime:i === 1 ? `${tl(r.move)} ঘটিকার সময় ` : '', work:v[i].work ? workOf(v[i]) : 'মাঠ পরিদর্শন'}));
  }
  parts.push(ntFill('ntClose', base));
  return parts.join(' ') + tail;
}

/* ---------------- ভ্রমণ কার্ড ---------------- */
let openId = null;
function renderPlan(){
  $('holidays').value = M.holidays || '';
  $('tours').value = M.tours || '';
  $('genHint').textContent = M.rows.length ? '' : 'এই মাসের কোনো সূচি নেই। "স্বয়ংক্রিয় সূচি তৈরি করুন" চাপুন।';
  renderRows();
}
function blockOptions(sel){
  const names = S.blocks.map(b => b.name).filter(Boolean);
  if(sel && !names.includes(sel)) names.unshift(sel);
  return `<option value="">ব্লক বাছুন</option>` + names.map(n => `<option ${n===sel?'selected':''}>${esc(n)}</option>`).join('');
}
function summaryText(r){ return (r.kind === 'field' ? placesOf(r) : r.dest) || 'স্থান দেওয়া হয়নি'; }
function cardHtml(r, i){
  const st = statusOf(r), isF = r.kind === 'field';
  const inSnap = M.locked && (M.advance || []).some(a => a.id === r.id);
  return `<details class="trip ${isF ? '' : 'other'} ${r.cancelled ? 'cancel' : ''}" data-id="${r.id}" ${openId === r.id ? 'open' : ''}>
  <summary><div><div class="d">${bn(i+1)}. ${fmtDate(r.date)}, ${dayName(r.date)}</div><div class="p" data-sum>${esc(summaryText(r))}</div></div><div data-badge>${BADGE[st] || ''}</div></summary>
  <div class="body">
    <div class="kind"><button data-kind="field" aria-pressed="${isF}">মাঠ ভ্রমণ</button><button data-kind="other" aria-pressed="${!isF}">সভা / অন্য ভ্রমণ</button></div>
    <div class="g2">
      <label class="f"><span>তারিখ</span><input type="date" data-k="date" value="${r.date}"></label>
      ${isF ? '' : `<label class="f"><span>গন্তব্য</span><input data-k="dest" value="${esc(r.dest)}" placeholder="যেমন: জেলা কৃষি অফিস, চট্টগ্রাম"></label>`}
    </div>
    ${isF ? `<div class="f"><span class="hint" style="display:block;margin:6px 0 2px">অগ্রিম সূচির উদ্দেশ্য (একাধিক বাছাই করা যায়)</span>
      <div class="chips">${[...new Set([...(S.purposeList || []), ...(r.purposes || [])])].map(p => `<button type="button" data-pp="${esc(p)}" aria-pressed="${(r.purposes || []).includes(p)}">${esc(p)}</button>`).join('')}</div>
      <input data-k="purpose" value="${esc(r.purpose)}" placeholder="তালিকায় না থাকলে এখানে লিখুন (ঐচ্ছিক)"></div>` : ''}
    ${isF ? r.visits.map((v, j) => `
      <div class="visit">
        <div class="vh"><span>${bn(j+1)}ম ব্লক</span>${r.visits.length > 1 ? `<button class="btn ghost small danger" data-rmv="${j}">সরান</button>` : ''}</div>
        <div class="g2">
          <label class="f"><span>ব্লক</span><select data-k="visits.${j}.block">${blockOptions(v.block)}</select></label>
          <label class="f"><span>এসএএও</span><input data-k="visits.${j}.saao" value="${esc(v.saao)}" placeholder="${esc((blockOf(v.block)||{}).saao || 'নাম')}"></label>
          <label class="f"><span>প্রকল্প</span><input data-k="visits.${j}.project" list="dlProjects" value="${esc(v.project)}" placeholder="না থাকলে খালি"></label>
          <label class="f"><span>প্রদর্শনীর কৃষক</span><input data-k="visits.${j}.farmers" value="${esc(v.farmers)}" placeholder="যেমন: নেপাল বড়ুয়া, মাস্টার দুলাল"></label>
        </div>
        <label class="f"><span>কাজ</span><input data-k="visits.${j}.work" list="dlActs" value="${esc(v.work)}"></label>
      </div>`).join('') + `<button class="btn small" data-addv>আরেকটি ব্লক যোগ</button>`
    : `<label class="f"><span>উদ্দেশ্য</span><input data-k="purpose" value="${esc(r.purpose)}" placeholder="যেমন: মাসিক সমন্বয় সভায় যোগদান"></label>`}
    ${advSnap(r) ? `<div class="locknote" data-syncnote ${syncNeeded(r) ? '' : 'hidden'}>অগ্রিম সূচি চূড়ান্ত করা আছে, তাই এই উদ্দেশ্য এখন শুধু সংশোধিত সূচিতে যাচ্ছে।
      <div class="acts" style="margin-top:6px"><button class="btn small leaf" data-advsync>অগ্রিম সূচিতেও বসান</button></div></div>` : ''}
    <div class="g4">
      <label class="f"><span>রওয়ানা</span><input type="time" data-k="dep" value="${r.dep}"></label>
      <label class="f"><span>পৌঁছানো</span><input type="time" data-k="arr" value="${r.arr}"></label>
      ${isF && r.visits.length > 1 ? `<label class="f"><span>পরের ব্লকে</span><input type="time" data-k="move" value="${r.move}"></label>` : ''}
      <label class="f"><span>ফেরা</span><input type="time" data-k="ret" value="${r.ret}"></label>
    </div>
    <div class="g2">
      <label class="f"><span>যানবাহন</span><input data-k="vehicle" value="${esc(r.vehicle)}"></label>
      <label class="f"><span>আসা-যাওয়া (কিমি)</span><input data-k="km" inputmode="decimal" value="${esc(r.km)}" placeholder="${isF ? 'স্বয়ংক্রিয়: ' + bn(autoKm(r)) : ''}"></label>
    </div>
    <label class="f"><span>ভ্রমণ বিবরণীতে যা যাবে</span><div class="preview" data-prev>${esc(narrative(r))}</div></label>
    <label class="f"><span>নিজে লিখতে চাইলে (খালি রাখলে উপরের লেখাই যাবে)</span><textarea data-k="custom" style="min-height:70px">${esc(r.custom)}</textarea></label>
    <div class="acts">
      <label style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-k="cancelled" ${r.cancelled ? 'checked' : ''}> ভ্রমণ হয়নি (বাতিল)</label>
      ${inSnap ? '' : `<button class="btn ghost small danger" data-delrow>মুছে ফেলুন</button>`}
    </div>
    ${(st && st !== '') ? `<label class="f"><span>পরিবর্তনের কারণ</span><input data-k="reason" list="dlReasons" value="${esc(r.reason)}" placeholder="তালিকা থেকে বাছুন বা লিখুন"></label>` : ''}
  </div></details>`;
}
function renderRows(){
  M.rows.sort((a,b) => a.date.localeCompare(b.date));
  $('rows').innerHTML = withSnap(() => M.rows.map(cardHtml).join(''));
  renderLock(); renderDupWarn();
}
// একই তারিখে একাধিক ভ্রমণ (বাতিল বাদে)
function dupDates(){
  const c = {}; M.rows.filter(r => !r.cancelled).forEach(r => c[r.date] = (c[r.date] || 0) + 1);
  return Object.entries(c).filter(([,n]) => n > 1).sort();
}
function dupText(){ const d = dupDates(); return d.length ? d.map(([dt,n]) => `${fmtDate(dt)} তারিখে ${bn(n)}টি ভ্রমণ`).join(', ') + ' আছে। একটি বাতিল বা অন্য তারিখে সরানোর দরকার হলে দেখে নিন।' : ''; }
function renderDupWarn(){ const t = dupText(); $('dupWarn').innerHTML = t ? `<div class="warn">${t}</div>` : ''; }
function rowOf(el){ const c = el.closest('.trip'); return c ? [c, M.rows.find(r => r.id === c.dataset.id)] : [null, null]; }
function setPath(obj, path, val){ const p = path.split('.'); let o = obj; while(p.length > 1) o = o[p.shift()]; o[p[0]] = val; }
function refreshCard(card, r){
  card.querySelector('[data-prev]').textContent = withSnap(() => narrative(r));
  card.querySelector('[data-sum]').textContent = summaryText(r);
  const st = statusOf(r);
  card.querySelector('[data-badge]').innerHTML = BADGE[st] || '';
  const note = card.querySelector('[data-syncnote]'); if(note) note.hidden = !syncNeeded(r);
  if(M.locked) renderLock();
  const hasReason = !!card.querySelector('[data-k="reason"]');
  if(!!st !== hasReason) rerender(r.id);
}
function rerender(id){ openId = id; const y = window.scrollY; renderRows(); window.scrollTo(0, y); }
$('rows').addEventListener('input', e => {
  const [card, r] = rowOf(e.target); const k = e.target.dataset.k; if(!r || !k) return;
  setPath(r, k, e.target.type === 'checkbox' ? e.target.checked : e.target.value);
  if(k === 'date' || k === 'cancelled' || /\.block$/.test(k)) rerender(r.id); else refreshCard(card, r);
  saveMonth();
});
$('rows').addEventListener('click', e => {
  const t = e.target; const [, r] = rowOf(t); if(!r) return;
  if(t.dataset.pp != null){
    r.purposes = r.purposes || [];
    const p = t.dataset.pp, i = r.purposes.indexOf(p);
    if(i >= 0) r.purposes.splice(i, 1); else r.purposes.push(p);
    t.setAttribute('aria-pressed', i < 0);
    const note = t.closest('.trip').querySelector('[data-syncnote]'); if(note) note.hidden = !syncNeeded(r);
    if(M.locked) renderLock();
    saveMonth(); return;
  }
  if(t.hasAttribute('data-advsync')){
    const snap = advSnap(r); if(!snap) return;
    snap.purpose = advPurpose(r);
    t.closest('[data-syncnote]').hidden = true; renderLock(); saveMonth(); return;
  }
  if(t.dataset.kind){ if(r.kind !== t.dataset.kind){ r.kind = t.dataset.kind; if(r.kind === 'field' && !r.visits.length) r.visits = [newVisit()]; rerender(r.id); saveMonth(); } }
  else if(t.hasAttribute('data-addv')){ r.visits.push(newVisit()); rerender(r.id); saveMonth(); }
  else if(t.dataset.rmv){ r.visits.splice(Number(t.dataset.rmv), 1); rerender(r.id); saveMonth(); }
  else if(t.hasAttribute('data-delrow')){ if(confirm('এই ভ্রমণটি মুছে ফেলবেন?')){ M.rows = M.rows.filter(x => x.id !== r.id); renderRows(); saveMonth(); } }
});
$('rows').addEventListener('toggle', e => { if(e.target.open) openId = e.target.dataset.id; }, true);

/* ---------------- কাগজ ---------------- */
function ymParts(){ const [y,m] = curYM.split('-').map(Number); return {y, m}; }
function govHeader(title){
  const {y,m} = ymParts();
  return `<div class="gov"><div>গণপ্রজাতন্ত্রী বাংলাদেশ সরকার</div><div class="t2">কৃষি সম্প্রসারণ অধিদপ্তর</div><div>${esc(S.office)}</div></div>
  <h3>${title}</h3>
  <div class="meta"><span>মাস: ${MONTHS[m-1]}, ${bn(y)}</span><span>নাম: ${esc(S.name) || '..........'}</span><span>পদবি: ${esc(roleTitle(S.designation)) || '..........'}</span></div>`;
}
// "উপজেলা কৃষি অফিসার, রাউজান, চট্টগ্রাম" → পদবি এক লাইনে, কর্মস্থল পরের লাইনে
// শুধু পদবি (প্রথম কমার আগের অংশ), কর্মস্থল বাদে
function roleTitle(t){ const s = String(t || '').trim(); const m = s.match(/[,،，﹐、]/); return m ? s.slice(0, m.index).trim() : s; }
function roleLines(t){
  const s = String(t || '').trim();
  const m = s.match(/[,،，﹐、]/); // ইংরেজি, আরবি ও অন্যান্য কমা — বাংলা কিবোর্ডে যেকোনোটা আসতে পারে
  if(!m) return esc(s);
  const i = m.index;
  return esc(s.slice(0, i).trim()) + '<br>' + esc(s.slice(i + 1).trim());
}
function signBlock(){
  const left = ['দাখিলকারীর স্বাক্ষর ও তারিখ', esc(S.name), roleLines(S.designation)].filter(Boolean).join('<br>');
  const right = ['অনুমোদনকারীর স্বাক্ষর ও তারিখ', esc(S.supervisorName), roleLines(S.supervisor)].filter(Boolean).join('<br>');
  return `<div class="sign"><div>${left}</div><div>${right}</div></div>`;
}
function docAdvance(){
  const list = M.locked ? M.advance : snapshot();
  return govHeader('অগ্রিম ভ্রমণসূচি') + `<table><thead><tr><th style="width:6%">ক্রমিক</th><th style="width:11%">তারিখ</th><th style="width:10%">বার</th><th style="width:22%">ভ্রমণের স্থান</th><th style="width:43%">ভ্রমণের উদ্দেশ্য</th><th style="width:8%">মন্তব্য</th></tr></thead><tbody>
  ${[...list].sort((a,b)=>a.date.localeCompare(b.date)).map((a,i) => `<tr><td class="c">${bn(i+1)}</td><td class="c">${fmtDate(a.date)}</td><td class="c">${dayName(a.date)}</td><td>${esc(a.place)}</td><td>${fmtPurpose(a.purpose)}</td><td></td></tr>`).join('')}
  </tbody></table>` + signBlock();
}
function docRevised(){
  const snap = M.advance || [];
  const items = [];
  snap.forEach(s => {
    const r = M.rows.find(x => x.id === s.id);
    if(!r || r.cancelled) items.push({sort:s.date, old:s, now:null, reason: r ? r.reason : ''});
    else items.push({sort:s.date, old:s, now:r, reason:r.reason, same: sameAsAdvance(s, r)});
  });
  M.rows.filter(r => !r.cancelled && !snap.some(s => s.id === r.id)).forEach(r => items.push({sort:r.date, old:null, now:r, reason:r.reason}));
  items.sort((a,b) => a.sort.localeCompare(b.sort));
  return govHeader('সংশোধিত ভ্রমণসূচি') + `<table><thead>
  <tr><th rowspan="2">ক্রমিক</th><th colspan="2">অগ্রিম ভ্রমণসূচি অনুযায়ী</th><th colspan="3">সংশোধিত ভ্রমণসূচি</th><th rowspan="2">পরিবর্তনের কারণ</th></tr>
  <tr><th>তারিখ</th><th>স্থান</th><th>তারিখ</th><th>স্থান</th><th>উদ্দেশ্য</th></tr></thead><tbody>
  ${items.map((it,i) => `<tr><td class="c">${bn(i+1)}</td>
    ${it.old ? `<td class="c">${fmtDate(it.old.date)}</td><td>${esc(abbr(it.old.place))}</td>` : `<td class="c" colspan="2">অগ্রিম সূচিতে ছিল না</td>`}
    ${it.now ? `<td class="c">${fmtDate(it.now.date)}</td><td>${esc(abbr(placesOf(it.now)))}</td><td>${fmtPurpose(advPurpose(it.now))}</td>` : `<td class="c" colspan="3">ভ্রমণ বাতিল</td>`}
    <td>${it.same ? 'অপরিবর্তিত' : esc(it.reason)}</td></tr>`).join('')}
  </tbody></table>` + signBlock();
}
function memoLine(){
  const no = (S.memoPrefix || '') + (M.memoNo || '');
  const dots = '....................';
  return `<table style="border:none;width:100%;margin-top:10pt"><tr>
    <td style="border:none;padding:0;text-align:left">স্মারক নং: ${no.trim() ? esc(bn(no)) : dots}</td>
    <td style="border:none;padding:0;text-align:right">তাং: ${M.memoDate ? fmtDate(M.memoDate) : dots}</td></tr></table>`;
}
function docDiary(){
  const {y,m} = ymParts();
  const list = M.rows.filter(r => !r.cancelled).sort((a,b) => a.date.localeCompare(b.date));
  let total = 0; list.forEach(r => total += kmOf(r));
  if(S.diaryLayout === 'narrative'){
    return `<h3>${esc(S.name)}, ${esc(S.designation)} এর ${MONTHS[m-1]}/${bn(String(y).slice(2))} ইং মাসের ভ্রমণ বিবরণীঃ</h3>
    <table><thead><tr><th style="width:95px">তারিখ</th><th>ভ্রমণের বিবরণ</th></tr></thead><tbody>
    ${list.map(r => `<tr><td class="c">${fmtDate(r.date)}</td><td class="j">${esc(narrative(r))}</td></tr>`).join('')}
    <tr><td class="r"><b>মোট</b></td><td><b>আসা-যাওয়ায় ${bn(total)} কিঃ মিঃ</b></td></tr></tbody></table>
    <p class="cert">প্রত্যয়ন করা যাচ্ছে যে, উপরোক্ত ভ্রমণসমূহ সরকারি কাজে সম্পাদিত হয়েছে।</p>` + memoLine() + signBlock();
  }
  return govHeader('ভ্রমণ বিবরণী') + `<table><thead><tr><th>ক্রমিক</th><th>তারিখ ও বার</th><th>যাত্রা (স্থান ও সময়)</th><th>গন্তব্য</th><th>প্রত্যাবর্তন (স্থান ও সময়)</th><th>দূরত্ব, আসা-যাওয়া (কিমি)</th><th style="width:42%">সম্পাদিত কাজের বিবরণ</th></tr></thead><tbody>
  ${list.map((r,i) => `<tr><td class="c">${bn(i+1)}</td><td class="c">${fmtDate(r.date)}<br>${dayName(r.date)}</td>
    <td>${esc(abbr(S.hq))}<br>${tl(r.dep)}</td><td>${esc(abbr(r.kind === 'field' ? placesOf(r) : r.dest))}</td><td>${esc(abbr(S.hq))}<br>${tl(r.ret)}</td>
    <td class="r">${kmOf(r) ? bn(kmOf(r)) : ''}</td><td class="j">${esc(narrative(r))}</td></tr>`).join('')}
  <tr><td colspan="5" class="r"><b>মোট</b></td><td class="r"><b>${bn(total)}</b></td><td></td></tr></tbody></table>
  <p class="cert">প্রত্যয়ন করা যাচ্ছে যে, উপরোক্ত ভ্রমণসমূহ সরকারি কাজে সম্পাদিত হয়েছে।</p>` + memoLine() + signBlock();
}
function docHtml(){ return withSnap(() => curDoc === 'advance' ? docAdvance() : curDoc === 'revised' ? docRevised() : docDiary()); }
function renderDoc(){
  $('memoBox').hidden = curDoc !== 'diary';
  $('memoNo').value = M.memoNo || ''; $('memoDate').value = M.memoDate || '';
  const w = [];
  if(!M.rows.length) w.push('এই মাসের কোনো ভ্রমণ নেই। "মাসের ভ্রমণ" থেকে সূচি তৈরি করুন।');
  if(!S.name || !S.hq) w.push('সেটআপে নাম, পদবি ও রওয়ানার স্থান দিন।');
  if(curDoc === 'revised' && !M.locked) w.push('সংশোধিত সূচির জন্য আগে অগ্রিম সূচি চূড়ান্ত করতে হবে।');
  if(curDoc === 'advance' && !M.locked && M.rows.length) w.push('অগ্রিম সূচি এখনো চূড়ান্ত নয়। জমা দেওয়ার পর "মাসের ভ্রমণ" থেকে চূড়ান্ত করুন।');
  const dt = dupText(); if(dt) w.push(dt);
  if(curDoc === 'diary'){
    const noKm = withSnap(() => M.rows.filter(r => !r.cancelled && !kmOf(r)).length);
    if(noKm) w.push(`${bn(noKm)}টি ভ্রমণের দূরত্ব নেই। সেটআপে ব্লকের দূরত্ব দিন বা ভ্রমণে কিমি লিখুন।`);
  }
  $('docWarn').innerHTML = w.map(x => `<div class="warn">${x}</div>`).join('') +
    (isPastMonth() && M.snap ? `<div class="locknote">এই মাসের কাগজ মাসটির নিজস্ব সেটআপ (নাম, পদবি, দপ্তর, ব্লকের দূরত্ব, স্মারক) দিয়ে তৈরি হচ্ছে, তাই পরে সেটআপ বদলালেও এটা বদলাবে না।
      <div class="acts" style="margin-top:6px"><button class="btn small" id="resnap">বর্তমান সেটআপ এই মাসে বসান</button></div></div>` : '');
  const rs = $('resnap'); if(rs) rs.onclick = () => {
    if(!confirm('এই মাসের কাগজে বর্তমান নাম, পদবি, দপ্তর, ব্লকের দূরত্ব ও স্মারকের অংশ বসবে। শুধু ভুল ঠিক করার জন্য করুন, বদলির পর করবেন না। চালিয়ে যাবেন?')) return;
    M.snap = makeSnap(); const ym = curYM, d = clone(M); queue('m-'+ym, () => Store.saveMonth(ym, d)); renderDoc();
  };
  $('sheet').innerHTML = (curDoc === 'revised' && !M.locked) ? '' : docHtml();
}
$('memoNo').oninput = e => { M.memoNo = e.target.value; saveMonth(); $('sheet').innerHTML = docHtml(); };
$('memoDate').oninput = e => { M.memoDate = e.target.value; saveMonth(); $('sheet').innerHTML = docHtml(); };
$('docSeg').onclick = e => {
  const d = e.target.dataset.doc; if(!d) return; curDoc = d;
  document.querySelectorAll('#docSeg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.doc === d));
  renderDoc();
};
const DOC_CSS = `body{margin:0;font-family:"Nikosh","SolaimanLipi","Tiro Bangla",serif;font-size:13pt;line-height:1.5;color:#000}
.gov{text-align:center}.gov .t2{font-size:15pt;font-weight:bold}
h3{text-align:center;font-size:15pt;margin:10pt 0 6pt;text-decoration:underline}
.meta{display:flex;justify-content:space-between;margin:6pt 0}.meta span{margin-right:30pt}
table{width:100%;border-collapse:collapse;margin-top:6pt}th,td{border:1px solid #000;padding:3pt 5pt;vertical-align:top;text-align:left}
th{text-align:center}td.c{text-align:center}td.r{text-align:right}td.j{text-align:justify}.cert{margin-top:12pt}
.sign{display:flex;justify-content:space-between;margin-top:40pt}.sign div{text-align:center;min-width:200pt;border-top:1px dotted #000;padding-top:3pt}`;
const TITLES = {advance:'অগ্রিম ভ্রমণসূচি', revised:'সংশোধিত ভ্রমণসূচি', diary:'ভ্রমণ বিবরণী'};
function canExport(){ if(curDoc === 'revised' && !M.locked){ alert('আগে অগ্রিম সূচি চূড়ান্ত করুন।'); return false; } return true; }
$('dlWord').onclick = () => {
  if(!canExport()) return;
  // Word এই HTML ফাইলটি সরাসরি খোলে ও এডিট করা যায়; আড়াআড়ি A4 পাতা
  const signTable = docHtml().replace(/<div class="sign"><div>(.*?)<\/div><div>(.*?)<\/div><\/div>/,
    '<table style="margin-top:40pt;border:none;width:100%"><tr>' +
    '<td width="38%" valign="top" style="border:none;border-top:1px dotted #000;text-align:center;vertical-align:top;padding-top:3pt">$1</td>' +
    '<td width="24%" style="border:none"></td>' +
    '<td width="38%" valign="top" style="border:none;border-top:1px dotted #000;text-align:center;vertical-align:top;padding-top:3pt">$2</td></tr></table>');
  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="utf-8"><title>${TITLES[curDoc]}</title><style>${DOC_CSS}
@page Section1{size:841.9pt 595.3pt;mso-page-orientation:landscape;margin:36pt 36pt 36pt 36pt}div.Section1{page:Section1}</style></head>
<body><div class="Section1">${signTable}</div></body></html>`;
  const blob = new Blob(['\ufeff', html], {type:'application/msword'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = `${TITLES[curDoc]}-${curYM}.doc`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};
$('print').onclick = () => {
  if(!canExport()) return;
  const w = window.open('', '_blank');
  if(!w) return alert('পপ-আপ বন্ধ আছে। ব্রাউজারে এই সাইটের জন্য পপ-আপ চালু করুন।');
  w.document.write(`<!DOCTYPE html><html lang="bn"><head><meta charset="utf-8"><title>${TITLES[curDoc]} ${curYM}</title>
<link href="https://fonts.googleapis.com/css2?family=Tiro+Bangla&display=swap" rel="stylesheet"><style>${DOC_CSS}@page{size:A4 landscape;margin:12mm}</style></head>
<body>${docHtml()}<script>document.fonts.ready.then(()=>setTimeout(()=>print(),300))<\/script></body></html>`);
  w.document.close();
};

/* ---------------- পুরোনো মাস ---------------- */
async function renderArchive(){
  $('monthList').innerHTML = '<p class="hint">লোড হচ্ছে…</p>';
  try{
    const list = await Store.listMonths();
    $('monthList').innerHTML = list.length ? list.map(x => { const [y,m] = x.ym.split('-').map(Number);
      return `<a data-ym="${x.ym}"><span>${MONTHS[m-1]} ${bn(y)}</span><span class="status">${x.updated_at ? 'সর্বশেষ বদল: ' + fmtDate(x.updated_at.slice(0,10)) : ''}</span></a>`; }).join('')
      : '<p class="hint">এখনো কোনো মাস সংরক্ষিত হয়নি।</p>';
  }catch(e){ $('monthList').innerHTML = '<p class="hint">তালিকা আনা যায়নি। ইন্টারনেট সংযোগ দেখুন।</p>'; }
}
$('monthList').onclick = async e => { const a = e.target.closest('a[data-ym]'); if(!a) return; await loadMonth(a.dataset.ym); openTab('plan'); };

/* ---------------- শুরু ---------------- */
let started = false;
async function startApp(user){
  if(started) return; started = true;
  USER = user;
  if(CLOUD && user) lsSet('lastUser', {id:user.id, email:user.email, user_metadata:user.user_metadata || {}});
  $('authView').hidden = true; $('appView').hidden = false;
  $('demoBanner').hidden = CLOUD; $('logout').hidden = !CLOUD;
  try{
    const p = await Store.getProfile();
    S = Object.assign(clone(DEFAULT_SETTINGS), p || {});
    if(!p && user && user.user_metadata && user.user_metadata.name){ S.name = user.user_metadata.name; saveSettings(); }
  }catch(e){ setSaveState('সেটআপ আনা যায়নি, ইন্টারনেট দেখুন'); }
  if(CLOUD){ try{ U = await Store.myUpazila(); if(U){ const gaps = sharedHasGaps(U.data); applyShared(U.data); if(gaps && U.role === 'admin') saveSettings(); } }catch(e){ console.error(e); } }
  $('whoName').textContent = S.name || (user && user.email) || '';
  renderSetup();
  const now = new Date();
  await loadMonth(`${now.getFullYear()}-${pad(now.getMonth()+1)}`);
  renderJoinBanner();
  if(!S.blocks.length || (CLOUD && !U)) openTab('setup');
  updateNetState(); flushOutbox();
}
async function boot(){
  if(!CLOUD){ startApp(null); return; }
  sb.auth.onAuthStateChange(async (ev, session) => {
    if(ev === 'PASSWORD_RECOVERY'){
      const p = prompt('নতুন পাসওয়ার্ড দিন (কমপক্ষে ৬ অক্ষর)');
      if(p){ const {error} = await sb.auth.updateUser({password:p}); alert(error ? authErr(error) : 'পাসওয়ার্ড বদলানো হয়েছে।'); }
    }
    if(session && session.user) startApp(session.user);
  });
  let session = null;
  try{ const {data} = await sb.auth.getSession(); session = data.session; }catch(e){}
  const last = lsGet('lastUser');
  if(session) startApp(session.user);
  else if(last && !navigator.onLine) startApp(last); // ইন্টারনেট নেই: আগের লগইনে ফোনের কপি দিয়ে চালু
  else { $('authView').hidden = false; setMode(false); }
}
boot();

/* ---------------- মোবাইলে অ্যাপ হিসেবে ইনস্টল ---------------- */
if('serviceWorker' in navigator && /^https?:$/.test(location.protocol)){
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(e => console.error(e)));
}
let installEvt = null;
const standalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; $('installBtn').hidden = false; });
window.addEventListener('appinstalled', () => { $('installBtn').hidden = true; installEvt = null; });
if(isIOS && !standalone()) $('installBtn').hidden = false;
$('installBtn').onclick = async () => {
  if(installEvt){ installEvt.prompt(); await installEvt.userChoice; installEvt = null; $('installBtn').hidden = true; return; }
  alert('আইফোনে: Safari-তে নিচের "Share" বোতাম চাপুন, তারপর "Add to Home Screen" বাছুন।');
};
})();
