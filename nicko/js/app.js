/* NICKO: the screen, the lists, and NICKO's tools. Thinking is in brain.js;
 * the phone's own abilities are in host.js. */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const str = (v, n) => String(v ?? '').trim().slice(0, n);
const LS = {get(k, d){ try{ const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; }catch{ return d; } }, set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch{} }};
const K = {items:'nicko.items.v1', chat:'nicko.chat.v1', timers:'nicko.timers.v1', set:'nicko.set.v1'};
const ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
const STOP = '<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2.5" fill="currentColor"/></svg>';
const TICK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5L20 7"/></svg>';
const PHONE = Host.native;
const DESKTOP = Host.platform === 'desktop';
// The PC launchers open NICKO from files on disk, where the browser may not offer pop-ups.
const LOCALFILE = location.protocol === 'file:';
const app = $('.app'), face = $('#face'), log = $('#log'), q = $('#q');

let store = new Map(LS.get(K.items, []).filter(x => x && x.id && x.kind).map(x => [x.id, x]));
let chat = LS.get(K.chat, []).filter(x => x && x.role && (x.role === 'user' || x.content || (x.acts && x.acts.length) || x.err));
let timers = LS.get(K.timers, []).filter(t => t && t.id && t.end);
const prefs = Object.assign({voice:false, brain:'fast', askedNotify:false}, LS.get(K.set, {}));
let busy = null, listening = false, speaking = false, dBase = '', dFinal = '', viaMic = false;
const alerts = [];

/* ---------- dates ---------- */
const pad = n => String(n).padStart(2, '0');
const stamp = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
const parseWhen = s => { const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{1,2}):(\d{2}))?/.exec(String(s || '').trim()); if(!m) return null; const d = new Date(+m[1], m[2]-1, +m[3], m[4] != null ? +m[4] : 9, m[5] != null ? +m[5] : 0); return isNaN(d) ? null : d; };
const normWhen = s => { const d = parseWhen(s); return d ? stamp(d) : ''; };
const tFmt = d => d.toLocaleTimeString([], {hour:'numeric', minute:'2-digit'});
const dayName = d => { const a = new Date(); a.setHours(0,0,0,0); const b = new Date(d); b.setHours(0,0,0,0); const n = Math.round((b - a) / 864e5); return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n === -1 ? 'Yesterday' : d.toLocaleDateString([], {weekday:'short', day:'numeric', month:'short'}); };
const whenTxt = s => { const d = parseWhen(s); return d ? dayName(d) + ', ' + tFmt(d) : ''; };
const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? h + ':' + pad(m) : m) + ':' + pad(s % 60); };
const durTxt = ms => { const m = Math.round(ms / 60000); return m >= 60 ? +(m / 60).toFixed(1) + ' h' : m >= 1 ? m + ' min' : Math.round(ms / 1000) + ' sec'; };

/* ---------- lists, saved on this device ---------- */
const list = k => [...store.values()].filter(x => x.kind === k);
const newId = k => k + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const label = it => it.kind === 'note' ? (it.title || 'Note') : it.text;
const persist = () => LS.set(K.items, [...store.values()]);
function addItem(o){ const it = {...o, id:newId(o.kind), at:Date.now()}; store.set(it.id, it); persist(); renderSide(); return it; }
function upd(it, ch){ const n = {...it, ...ch}; store.set(n.id, n); persist(); renderSide(); return n; }
function del(id){ const it = store.get(id); if(!it) return null; store.delete(id); persist(); renderSide(); return it; }
function restore(arr){ for(const it of [].concat(arr)) store.set(it.id, it); persist(); renderSide(); }
function delUndo(id){ const it = del(id); if(it) toast('Deleted', () => restore(it)); }

/* ---------- timers, reminders, alarms ---------- */
function addTimer(min, lab){ const ms = Math.round(Math.min(1440, Math.max(0.05, +min || 0)) * 60000); const t = {id:newId('tm'), label:String(lab || 'Timer').slice(0, 60), end:Date.now() + ms, dur:ms}; timers.push(t); LS.set(K.timers, timers); renderSide(); askNotify(); return t; }
function dropTimer(id){ timers = timers.filter(t => t.id !== id); LS.set(K.timers, timers); renderSide(); }
let ac = null;
document.addEventListener('pointerdown', () => { try{ if(!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); else if(ac.state === 'suspended') ac.resume(); }catch{} }, {capture:true});
function ring(){
  try{ if(ac){ const t0 = ac.currentTime; for(let i = 0; i < 6; i++){ const o = ac.createOscillator(), g = ac.createGain(), s = t0 + i * .22; o.frequency.value = i % 2 ? 660 : 880; g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(.3, s + .02); g.gain.exponentialRampToValueAtTime(.0001, s + .2); o.connect(g).connect(ac.destination); o.start(s); o.stop(s + .21); } } }catch{}
  Host.vibrate([250, 120, 250]);
}
const away = () => document.hidden || !document.hasFocus();
function alarm(title, text, rem, quiet){
  alerts.push({title, text, rem}); if(alerts.length === 1) showAlert();
  if(quiet) return;
  ring(); if(prefs.voice) say(title + '. ' + text);
  if(away()) Host.alerts.show(title, text);
}
const TITLE = document.title;
function showAlert(){ const a = alerts[0], el = $('#alert'); el.hidden = !a; if(a){ el.querySelector('h3').textContent = a.title; el.querySelector('p').textContent = a.text; $('#snooze').hidden = !a.rem; } document.title = a ? '(!) ' + a.title + ' - ' + TITLE : TITLE; setFace(); }
$('#ok').onclick = () => { alerts.shift(); showAlert(); };
$('#snooze').onclick = () => { const a = alerts.shift(); if(a && a.rem){ const r = store.get(a.rem.id) || a.rem; upd(r, {fired:false, due:stamp(new Date(Date.now() + 600000))}); toast('Snoozed for 10 minutes'); } showAlert(); };
function tick(){
  const now = Date.now();
  for(const t of timers){ const el = document.getElementById('c-' + t.id); if(el) el.textContent = mmss(t.end - now); }
  for(const t of timers.filter(t => t.end <= now)){ dropTimer(t.id); alarm(now - t.end > 60000 ? 'Timer finished' : 'Timer done', t.label, null, now - t.end > 60000); }
  for(const r of list('rem')){ const d = parseWhen(r.due); if(!r.fired && d && d.getTime() <= now){ upd(r, {fired:true}); const late = now - d.getTime() > 180000; alarm(late ? 'Missed reminder' : 'Reminder', r.text, r, late); } }
}
setInterval(tick, 1000);
// A minimised window only runs the ticker about once a minute, so the next
// timer or reminder also gets a timeout of its own, which fires on time.
let nextT = 0;
function scheduleNext(){
  clearTimeout(nextT);
  const now = Date.now();
  const due = timers.map(t => t.end).concat(list('rem').filter(r => !r.fired).map(r => (parseWhen(r.due) || new Date(0)).getTime())).filter(t => t > now);
  if(!due.length) return;
  nextT = setTimeout(tick, Math.min(Math.min(...due) - now + 30, 3600000));
}
// Real phone notifications for when NICKO is closed (Android app).
let syncQueued = false;
function syncAlerts(){
  if(!Host.alerts.supported || syncQueued) return;
  syncQueued = true;
  setTimeout(() => {
    syncQueued = false;
    const now = Date.now();
    const out = timers.map(t => ({id:t.id, at:t.end, title:'Timer done', text:t.label}))
      .concat(list('rem').filter(r => !r.fired).map(r => ({id:r.id, at:(parseWhen(r.due) || new Date(0)).getTime(), title:'Reminder', text:r.text})))
      .filter(a => a.at > now);
    Host.alerts.sync(out);
  }, 0);
}
function askNotify(){
  if(!Host.alerts.supported || prefs.askedNotify || Host.alerts.permission() || Host.alerts.blocked()) return;
  prefs.askedNotify = true; LS.set(K.set, prefs);
  Host.alerts.request().then(paintNotify, paintNotify);
}

/* ---------- face, voice, toast ---------- */
function setFace(){ const s = alerts.length ? 'alert' : listening ? 'listen' : speaking ? 'speak' : busy ? 'think' : 'idle'; face.dataset.s = s; $('#status').textContent = {alert:'Something needs you.', listen:'Listening…', speak:'Talking…', think:'Thinking…', idle:Brain.hasKey() ? 'Ready when you are.' : 'Add your Claude key to start.'}[s]; }
const clean = s => String(s || '').replace(/https?:\/\/\S+/g, '').replace(/[*_#`>]/g, '').replace(/\n+/g, '. ').replace(/\s+/g, ' ').trim();
function say(text){ if(!Host.tts.available) return; const t = clean(text).slice(0, 3000); if(t) try{ Host.tts.speak(t); }catch{} }
let toastT;
function toast(msg, undo){ const t = $('#toast'); t.innerHTML = `<span>${esc(msg)}</span>` + (undo ? '<button type="button">Undo</button>' : ''); t.hidden = false; if(undo) t.querySelector('button').onclick = () => { undo(); t.hidden = true; }; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 6000); }
function setVoice(on){ prefs.voice = on; LS.set(K.set, prefs); $('#voice').setAttribute('aria-pressed', on); $('#voice2').setAttribute('aria-checked', on); if(!on) try{ Host.tts.stop(); }catch{} }

/* ---------- chat rendering ---------- */
const hostOf = u => { try{ return new URL(u).hostname.replace(/^www\./, ''); }catch{ return ''; } };
function fmt(s){
  let out = '', inList = false;
  for(const raw of esc(s).split('\n')){
    const l = raw.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g, '$1 ($2)').replace(/(https:\/\/[^\s<()]+[^\s<.,;:!?()])/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
    const li = /^\s*[-*•]\s+(.*)/.exec(l);
    if(li){ if(!inList){ out += '<ul>'; inList = true; } out += '<li>' + li[1] + '</li>'; }
    else { if(inList){ out += '</ul>'; inList = false; } if(l.trim()) out += '<p>' + l.replace(/^\s*#+\s*/, '') + '</p>'; }
  }
  return out + (inList ? '</ul>' : '');
}
function actHTML(a, i){
  if(a.type === 'draft'){
    const mail = a.kind === 'email';
    const href = mail ? 'mailto:' + encodeURIComponent(a.to || '') + '?subject=' + encodeURIComponent(a.subject || '') + '&body=' + encodeURIComponent(a.body || '') : 'sms:' + encodeURIComponent(a.to || '') + '?body=' + encodeURIComponent(a.body || '');
    const head = a.opened ? `${mail ? 'Email' : 'Text'}${a.who ? ' to ' + esc(a.who) : ''}, ready in ${mail ? 'your email app' : 'Messages'}. Tap send there.` : `${mail ? 'Email' : 'Text'}${a.to ? ' to ' + esc(a.to) : ''}, not sent yet`;
    const open = a.redo ? `<button type="button" data-redo="${i}">Open again</button>` : `<a href="${esc(href)}">Open in ${mail ? 'Mail' : 'Messages'}</a>`;
    return `<div class="card"><div class="ch">${head}</div>${a.subject ? `<div class="sub">${esc(a.subject)}</div>` : ''}<div class="db">${esc(a.body)}</div><div class="cb"><button type="button" data-copy="${i}">Copy</button>${open}</div></div>`;
  }
  if(a.type === 'link') return `<a class="card link" href="${esc(a.url)}" target="_blank" rel="noopener">${esc(a.label)}<span>${esc(hostOf(a.url))}</span></a>`;
  const btn = a.undo ? `<button type="button" data-undo="${i}">Undo</button>` : a.redo ? `<button type="button" data-redo="${i}">${esc(a.redoLabel || 'Again')}</button>` : '';
  return `<div class="act">${TICK}<span><b>${esc(a.k)}</b>${a.t ? ' ' + esc(a.t) : ''}</span>${btn}</div>`;
}
function msgHTML(m){
  if(m.role === 'user') return `<div class="msg me" data-id="${esc(m.id)}"><div class="bub">${esc(m.content)}</div></div>`;
  const body = m.pending && !m.content ? '<span class="dots"><i></i><i></i><i></i></span>' : fmt(m.content);
  const acts = (m.acts || []).map(actHTML).join('');
  const fix = m.fix === 'key' ? ' <button type="button" class="fixkey">Add key</button>' : m.ask ? ' <button type="button" class="retry">Try again</button>' : '';
  return `<div class="msg ai" data-id="${esc(m.id)}">${body ? `<div class="bub">${body}</div>` : ''}${acts ? `<div class="acts">${acts}</div>` : ''}${m.err ? `<p class="err">${esc(m.err)}${fix}</p>` : ''}${m.note ? `<p class="note">${esc(m.note)}</p>` : ''}</div>`;
}
const WELCOME = PHONE
  ? `<div class="msg ai"><div class="bub"><p>Hi, I'm NICKO, your pocket assistant. Tell me what you need and I'll handle it: calls and texts, alarms, calendar, directions, music, the torch, to-dos, reminders, timers, notes, and anything you want to know.</p><p>Tap the mic or my face to talk, or type below.</p></div></div>`
  : `<div class="msg ai"><div class="bub"><p>Hi, I'm NICKO, your ${DESKTOP ? '' : 'pocket '}assistant. Tell me what you need and I'll handle it: questions, the weather and news, to-dos, reminders, timers, notes, directions, and messages to write.</p><p>${DESKTOP ? 'Type below and press Enter, or click the mic to talk.' : 'Talk to me with the mic, or type below.'}</p></div></div>`;
function renderLog(){ log.innerHTML = (chat.length ? '' : WELCOME) + chat.map(msgHTML).join(''); $('#chips').hidden = chat.length > 2; log.scrollTop = log.scrollHeight; }
let paintQ = new Set(), paintRaf = 0;
function paint(m){ paintQ.add(m); if(!paintRaf) paintRaf = requestAnimationFrame(flushPaint); }
function flushPaint(){
  paintRaf = 0;
  const near = log.scrollHeight - log.scrollTop - log.clientHeight < 120;
  for(const m of paintQ){ const el = log.querySelector(`[data-id="${CSS.escape(m.id)}"]`); if(el) el.outerHTML = msgHTML(m); else { renderLog(); break; } }
  paintQ.clear();
  if(near) log.scrollTop = log.scrollHeight;
}
const saveChat = () => LS.set(K.chat, chat.slice(-60).map(x => ({...x, pending:false, acts:(x.acts || []).map(a => { const c = {...a}; delete c.undo; return c; })})));
function redo(a){ try{ Host.phone[a.redo.op](...a.redo.args); }catch(e){ toast(e.message || "That didn't work."); } }
log.addEventListener('click', e => {
  const b = e.target.closest('button'); if(!b) return;
  if(b.classList.contains('fixkey')){ openSetup(); return; }
  const m = chat.find(x => x.id === b.closest('.msg')?.dataset.id); if(!m) return;
  if(b.dataset.copy != null){ const a = m.acts[+b.dataset.copy]; copy((a.subject ? a.subject + '\n\n' : '') + a.body); }
  if(b.dataset.undo != null){ const a = m.acts[+b.dataset.undo]; if(a.undo){ restore(a.undo); a.undo = null; a.k = 'Put back'; paint(m); saveChat(); } }
  if(b.dataset.redo != null){ const a = m.acts[+b.dataset.redo]; if(a.redo) redo(a); }
  if(b.classList.contains('retry')){ const ask = m.ask; chat = chat.filter(x => x !== m && x.id !== m.uid); saveChat(); renderLog(); send(ask); }
});
function copy(txt){
  const ok = () => toast('Copied'), bad = () => toast("Couldn't copy. Press and hold the text to copy it.");
  try{ navigator.clipboard.writeText(txt).then(ok, bad); }catch{ bad(); }
}

/* ---------- what NICKO is told ---------- */
// Fixed for the life of a conversation (preserved thinking): no times or lists in here.
const SYSTEM = `You are NICKO, the user's personal AI assistant. You live in an app on their phone. Personality: warm, upbeat, quick and a little playful; never waffly.

How to answer:
- Replies are read on a phone screen or heard aloud: usually 1 to 3 short sentences, or a short list. Plain text; "- " bullets are fine; no tables, headings or markdown links.
- When the user asks for something one of your tools does, use the tool, then confirm briefly. Do several actions in one go when asked (one add_todo per item).
- When the user shares a lasting fact about themselves (their name, people in their life, likes, routines, goals), save it with remember without being asked, and mention it in a few words.
- Use what you know about them from the context notes. Never invent facts about them.
- For anything current or that you are unsure of (news, weather, sport, prices, opening hours, travel), use web_search, then answer briefly in your own words.
- Write times as local YYYY-MM-DDTHH:MM. If a reminder has no time, ask for one.
- Each user message is followed by a system context note from the NICKO app with the current time and the user's lists. It is up to date; items carry ids in [brackets] for complete_todo, cancel_timer and delete_item. Never show ids to the user.
- Only claim to have done what a tool actually did. If something fails, say so plainly and offer the closest alternative.
${PHONE ? `
On this phone you can:
- Call or text: find_contact first when you have a name, then call_number or send_text. If several numbers match, ask which one; if none, ask for the number. These open the dialer or Messages ready to go, and the user taps call or send themselves, so say so ("just tap send"). Same for send_email.
- set_phone_alarm sets a real alarm in the phone's clock app, best for waking up. set_timer and add_reminder ring inside NICKO and as a phone notification when NICKO is closed.
- add_calendar_event opens the calendar with the event filled in; the user taps save.
- navigate opens maps; open_app opens any installed app by name; play_music plays a song, artist or playlist; share_text opens the share sheet; flashlight, set_volume (media volume), open_settings (wifi, bluetooth and so on) and phone_status (battery).
- You cannot read the user's messages, emails, photos or notifications, see the screen or camera, or change wifi or bluetooth yourself (open_settings shows the switch).` : `
${DESKTOP ? 'NICKO is running on the user\'s computer, in its own browser window' : 'NICKO is running in a web browser here'}, so you cannot make calls, send texts or emails, set alarms in other apps, open other programs or change device settings. Offer the closest thing: draft_message for a text or email (${DESKTOP ? 'an email opens in their email program; a text can be copied' : 'the user taps to send'}), navigate or make_link for maps and websites, add_calendar_event for a calendar link, and set_timer or add_reminder (these ring while NICKO is open${DESKTOP ? ', even minimised, and pop up a notification if allowed' : ' on screen'}). Mention the limit once when it matters.`}`;

function contextNote(){
  const now = new Date();
  let tz = ''; try{ tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; }catch{}
  const days = [...Array(8)].map((_, i) => { const d = new Date(now); d.setDate(d.getDate() + i); return d.toLocaleDateString('en-GB', {weekday:'long'}) + ' ' + stamp(d).slice(0, 10); }).join(', ');
  return `Context note from the NICKO app (not typed by the user).
Now: ${now.toLocaleString('en-GB', {weekday:'long', day:'numeric', month:'long', year:'numeric', hour:'2-digit', minute:'2-digit'})}${tz ? ' (' + tz + ')' : ''}. Next days: ${days}.`;
}
// Sent only when it differs from what this conversation last saw.
function listsNote(){
  const L = (arr, f) => arr.length ? arr.map(f).join('\n') : '(none)';
  const todo = list('task').filter(t => !t.done).sort((a, b) => a.at - b.at), rem = list('rem').filter(r => !r.fired).sort((a, b) => a.due < b.due ? -1 : 1);
  const notes = list('note').sort((a, b) => b.at - a.at).slice(0, 15);
  return `What you remember about the user [ids]:
${L(list('mem').sort((a, b) => a.at - b.at), x => `- ${x.text} [${x.id}]`)}

Open to-dos:
${L(todo, x => `- ${x.text}${x.due ? ' (due ' + x.due + ')' : ''} [${x.id}]`)}

Upcoming reminders:
${L(rem, x => `- ${x.due}: ${x.text} [${x.id}]`)}

Running timers:
${L(timers, x => `- ${x.label}: rings at ${stamp(new Date(x.end)).slice(11)} [${x.id}]`)}

Notes (newest first):
${L(notes, x => `- ${x.title}: ${String(x.body).slice(0, 160).replace(/\n/g, ' ')} [${x.id}]`)}`;
}
// For a fresh conversation once the old one gets long: the recent chat as plain text.
function recap(){
  return chat.filter(x => !x.pending && x.content).slice(-16).map(x => (x.role === 'user' ? 'User: ' : 'NICKO: ') + x.content.replace(/\s+/g, ' ').slice(0, 300)).join('\n');
}

/* ---------- NICKO's tools ---------- */
const S = (props, req) => ({type:'object', properties:props, required:req});
const ID = S({id:{type:'string'}}, ['id']);
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
function gcalStamp(d, allDay){ return allDay ? stamp(d).slice(0, 10).replace(/-/g, '') : stamp(d).replace(/[-:]/g, '') + '00'; }
function mapsUrl(dest, directions, mode){
  const travel = {driving:'driving', walking:'walking', cycling:'bicycling', transit:'transit'}[mode] || '';
  return directions ? 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(dest) + (travel ? '&travelmode=' + travel : '')
    : 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(dest);
}
function makeTools(m){
  const did = a => { m.acts.push(a); paint(m); };
  const T = [
    {name:'add_todo', description:"Add one item to the user's to-do list. Returns its id.", input_schema:S({text:{type:'string'}, due:{type:'string', description:'Optional due time, local YYYY-MM-DDTHH:MM'}}, ['text']),
     execute(i){ const text = str(i.text, 200); if(!text) throw new Error('Empty to-do'); const it = addItem({kind:'task', text, due:normWhen(i.due), done:false}); did({k:'Added to-do', t:text + (it.due ? ', ' + whenTxt(it.due) : '')}); return {id:it.id}; }},
    {name:'complete_todo', description:'Tick off a to-do by its id.', input_schema:ID,
     execute(i){ const it = store.get(str(i.id, 80)); if(!it || it.kind !== 'task') throw new Error('No to-do with that id'); upd(it, {done:true}); did({k:'Ticked off', t:it.text}); return 'done'; }},
    {name:'add_reminder', description:'Set a reminder that rings in NICKO at a local time' + (PHONE ? ', and as a phone notification if NICKO is closed' : '') + '. Returns its id.', input_schema:S({text:{type:'string', description:'What to remind them about'}, when:{type:'string', description:'Local YYYY-MM-DDTHH:MM'}}, ['text', 'when']),
     execute(i){ const d = parseWhen(i.when); if(!d) throw new Error('when must be YYYY-MM-DDTHH:MM'); if(d.getTime() < Date.now() - 60000) throw new Error('That time has already passed'); const it = addItem({kind:'rem', text:str(i.text, 200) || 'Reminder', due:stamp(d), fired:false}); askNotify(); did({k:'Reminder', t:it.text + ', ' + whenTxt(it.due)}); return {id:it.id, rings:whenTxt(it.due)}; }},
    {name:'set_timer', description:'Start a countdown timer in NICKO. Returns its id and end time.', input_schema:S({minutes:{type:'number', description:'Length in minutes; decimals allowed'}, label:{type:'string'}}, ['minutes']),
     execute(i){ const mins = Number(i.minutes); if(!(mins > 0)) throw new Error('minutes must be above 0'); const t = addTimer(mins, str(i.label, 60) || 'Timer'); did({k:'Timer', t:t.label + ', ' + durTxt(t.dur)}); return {id:t.id, endsAt:tFmt(new Date(t.end))}; }},
    {name:'cancel_timer', description:'Stop a running timer by its id.', input_schema:ID,
     execute(i){ const t = timers.find(x => x.id === str(i.id, 80)); if(!t) throw new Error('No timer with that id'); dropTimer(t.id); did({k:'Timer stopped', t:t.label}); return 'stopped'; }},
    {name:'save_note', description:'Save a note: lists, ideas, codes, details to keep. Returns its id.', input_schema:S({title:{type:'string'}, body:{type:'string'}}, ['title', 'body']),
     execute(i){ const it = addItem({kind:'note', title:str(i.title, 120) || 'Note', body:str(i.body, 8000)}); did({k:'Saved note', t:it.title}); return {id:it.id}; }},
    {name:'read_note', description:'Read the full text of one note by its id.', input_schema:ID,
     execute(i){ const it = store.get(str(i.id, 80)); if(!it || it.kind !== 'note') throw new Error('No note with that id'); return {title:it.title, body:it.body}; }},
    {name:'remember', description:'Save a lasting fact about the user to long-term memory, in third person, e.g. "Their sister is called Amy".', input_schema:S({fact:{type:'string'}}, ['fact']),
     execute(i){ const text = str(i.fact, 300); if(!text) throw new Error('Empty fact'); const same = list('mem').find(x => x.text.toLowerCase() === text.toLowerCase()); if(same) return {id:same.id, note:'already remembered'}; const it = addItem({kind:'mem', text}); did({k:'Remembered', t:text}); return {id:it.id}; }},
    {name:'delete_item', description:'Delete a to-do, reminder, note or memory by its id, e.g. when asked to forget or remove something. The user can undo it.', input_schema:ID,
     execute(i){ const it = del(str(i.id, 80)); if(!it) throw new Error('Nothing with that id'); did({k:'Removed', t:label(it), undo:it}); return 'deleted'; }},
    {name:'draft_message', description:'Show a text message or email as a card with Copy and Open buttons, without opening anything. Use when the user wants wording to send themselves.', input_schema:S({kind:{type:'string', enum:['text', 'email']}, to:{type:'string', description:'Name, number or email, if known'}, subject:{type:'string'}, body:{type:'string'}}, ['kind', 'body']),
     execute(i){ did({type:'draft', kind:i.kind === 'email' ? 'email' : 'text', to:str(i.to, 120), subject:str(i.subject, 200), body:str(i.body, 4000)}); return 'Draft shown with Copy and Open buttons. It is not sent until the user sends it.'; }},
    {name:'make_link', description:'Show a tappable https link card: a web search (https://www.google.com/search?q=...), YouTube, a shop or any website.', input_schema:S({label:{type:'string'}, url:{type:'string'}}, ['label', 'url']),
     execute(i){ let u; try{ u = new URL(str(i.url, 2000)); }catch{ throw new Error('Not a valid URL'); } if(u.protocol !== 'https:') throw new Error('Only https links'); did({type:'link', label:str(i.label, 80) || u.hostname, url:u.href}); return 'Link shown.'; }},
    {name:'navigate', description:PHONE ? 'Open maps: directions to a place, or a search such as "petrol station near me".' : 'Show a Google Maps link: directions to a place, or a search such as "petrol station near me".', input_schema:S({destination:{type:'string', description:'Address, place name or search'}, directions:{type:'boolean', description:'true for turn-by-turn directions, false to just show it on the map'}, mode:{type:'string', enum:['driving', 'walking', 'cycling', 'transit']}}, ['destination']),
     execute(i){
       const dest = str(i.destination, 300), dir = i.directions !== false, mode = i.mode || 'driving';
       if(PHONE){ Host.phone.maps(dest, dir, mode); did({k:dir ? 'Directions to' : 'Map of', t:dest, redo:{op:'maps', args:[dest, dir, mode]}, redoLabel:'Open again'}); return 'Maps is open.'; }
       did({type:'link', label:(dir ? 'Directions to ' : 'Map: ') + dest, url:mapsUrl(dest, dir, mode)}); return 'Map link shown; the user taps it.';
     }},
    {name:'add_calendar_event', description:PHONE ? "Open the phone's calendar with a new event filled in; the user taps save." : 'Show a link that adds an event to Google Calendar.', input_schema:S({title:{type:'string'}, start:{type:'string', description:'Local YYYY-MM-DDTHH:MM, or YYYY-MM-DD for all day'}, end:{type:'string', description:'Optional, same format'}, all_day:{type:'boolean'}, location:{type:'string'}, notes:{type:'string'}}, ['title', 'start']),
     execute(i){
       const title = str(i.title, 200), allDay = !!i.all_day || /^\d{4}-\d{2}-\d{2}$/.test(String(i.start).trim());
       const s = parseWhen(i.start); if(!s) throw new Error('start must be YYYY-MM-DDTHH:MM');
       if(allDay) s.setHours(0, 0, 0, 0);
       let e = parseWhen(i.end); if(!e || e <= s) e = new Date(s.getTime() + (allDay ? 864e5 : 3600000));
       const where = str(i.location, 200), notes = str(i.notes, 2000);
       if(PHONE){ Host.phone.calendar(title, s.getTime(), e.getTime(), allDay, where, notes); did({k:'Calendar event ready', t:title + ', ' + (allDay ? dayName(s) : dayName(s) + ' ' + tFmt(s)), redo:{op:'calendar', args:[title, s.getTime(), e.getTime(), allDay, where, notes]}, redoLabel:'Open again'}); return 'The calendar app is open with the event filled in; the user taps save.'; }
       const url = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(title) + '&dates=' + gcalStamp(s, allDay) + '/' + gcalStamp(e, allDay) + (where ? '&location=' + encodeURIComponent(where) : '') + (notes ? '&details=' + encodeURIComponent(notes) : '');
       did({type:'link', label:'Add to calendar: ' + title, url}); return 'Calendar link shown; the user taps it to save the event.';
     }},
  ];
  if(PHONE) T.push(
    {name:'find_contact', description:"Look up a person in the phone's contacts by name (or relationship as saved, e.g. Mum). Returns names with phone numbers and emails.", input_schema:S({name:{type:'string'}}, ['name']),
     async execute(i){ const name = str(i.name, 80); const r = await Host.phone.contacts(name); did({k:'Checked contacts for', t:name}); return r && r.length ? r : 'No contact matches that name.'; }},
    {name:'call_number', description:'Open the phone dialer with a number ready; the user taps call.', input_schema:S({number:{type:'string'}, name:{type:'string', description:'Who it is, if known'}}, ['number']),
     execute(i){ const n = str(i.number, 40); Host.phone.dial(n); did({k:'Ready to call', t:str(i.name, 80) || n, redo:{op:'dial', args:[n]}, redoLabel:'Call'}); return 'The dialer is open with the number; the user taps call.'; }},
    {name:'send_text', description:'Open Messages with a text ready to send to a phone number; the user taps send.', input_schema:S({number:{type:'string'}, body:{type:'string'}, name:{type:'string', description:'Who it is, if known'}}, ['number', 'body']),
     execute(i){ const n = str(i.number, 40), body = str(i.body, 2000); Host.phone.sms(n, body); did({type:'draft', kind:'text', to:n, who:str(i.name, 80) || n, body, opened:true, redo:{op:'sms', args:[n, body]}}); return 'Messages is open with the text ready; the user taps send.'; }},
    {name:'send_email', description:"Open the phone's email app with an email ready; the user taps send.", input_schema:S({to:{type:'string', description:'Email address'}, subject:{type:'string'}, body:{type:'string'}}, ['to', 'body']),
     execute(i){ const to = str(i.to, 200), sub = str(i.subject, 200), body = str(i.body, 6000); Host.phone.email(to, sub, body); did({type:'draft', kind:'email', to, who:to, subject:sub, body, opened:true, redo:{op:'email', args:[to, sub, body]}}); return 'The email app is open with the email ready; the user taps send.'; }},
    {name:'set_phone_alarm', description:"Set an alarm in the phone's clock app.", input_schema:S({time:{type:'string', description:'24-hour HH:MM'}, label:{type:'string'}, days:{type:'array', items:{type:'string', enum:DAYS}, description:'Repeat on these days; leave out for a one-off alarm'}}, ['time']),
     execute(i){
       const t = /^(\d{1,2}):(\d{2})$/.exec(str(i.time, 5)); if(!t || +t[1] > 23 || +t[2] > 59) throw new Error('time must be HH:MM, 24-hour');
       const days = (i.days || []).map(d => DAYS.indexOf(String(d).toLowerCase()) + 1).filter(d => d > 0);
       const lab = str(i.label, 60);
       Host.phone.alarm(+t[1], +t[2], lab, days);
       const d = new Date(); d.setHours(+t[1], +t[2], 0, 0);
       did({k:'Phone alarm', t:tFmt(d) + (lab ? ', ' + lab : '') + (days.length ? ', ' + days.map(x => DAYS[x - 1].slice(0, 3)).join(' ') : '')});
       return 'Alarm set in the clock app.';
     }},
    {name:'open_app', description:'Open an installed app by its name, e.g. Camera, WhatsApp, Spotify.', input_schema:S({name:{type:'string'}}, ['name']),
     execute(i){ const r = Host.phone.openApp(str(i.name, 60)); did({k:'Opened', t:r.label}); return 'Opened ' + r.label + '.'; }},
    {name:'play_music', description:'Play a song, artist, album or playlist in the phone\'s music app.', input_schema:S({query:{type:'string'}}, ['query']),
     execute(i){ const qy = str(i.query, 200); Host.phone.music(qy); did({k:'Playing', t:qy, redo:{op:'music', args:[qy]}, redoLabel:'Again'}); return 'Asked the music app to play it.'; }},
    {name:'share_text', description:'Open the share sheet with some text, so the user can send it with any app.', input_schema:S({text:{type:'string'}}, ['text']),
     execute(i){ const tx = str(i.text, 6000); Host.phone.share(tx); did({k:'Sharing', t:tx.slice(0, 60), redo:{op:'share', args:[tx]}, redoLabel:'Again'}); return 'Share sheet open.'; }},
    {name:'flashlight', description:'Turn the torch (flashlight) on or off.', input_schema:S({on:{type:'boolean'}}, ['on']),
     execute(i){ Host.phone.torch(!!i.on); did({k:i.on ? 'Torch on' : 'Torch off', t:'', redo:{op:'torch', args:[!i.on]}, redoLabel:i.on ? 'Turn off' : 'Turn on'}); return i.on ? 'Torch is on.' : 'Torch is off.'; }},
    {name:'set_volume', description:'Set the media volume, 0 to 100.', input_schema:S({percent:{type:'integer'}}, ['percent']),
     execute(i){ const p = Math.max(0, Math.min(100, i.percent | 0)); Host.phone.volume(p); did({k:'Volume', t:p + '%'}); return 'Media volume set to ' + p + '%.'; }},
    {name:'open_settings', description:'Open a settings screen so the user can flip a switch you cannot.', input_schema:S({page:{type:'string', enum:['wifi', 'bluetooth', 'mobile_data', 'display', 'sound', 'battery', 'location', 'notifications', 'do_not_disturb', 'airplane_mode', 'nicko']}}, ['page']),
     execute(i){ Host.phone.settings(i.page); did({k:'Opened settings', t:String(i.page).replace(/_/g, ' ')}); return 'Settings screen open.'; }},
    {name:'phone_status', description:'Battery level, whether it is charging, and the media volume.', input_schema:S({}, []),
     execute(){ return Host.phone.status(); }},
  );
  return T;
}

/* ---------- asking Claude ---------- */
const ERR = {
  nokey:'Add your Claude API key first.', auth:"Your Claude API key didn't work. It may have been deleted. Add a new one.",
  permission:"This API key isn't allowed to use Claude. Check it in the Claude Console.", model:"This API key can't use NICKO's Claude model yet.",
  credit:'Your Claude Console account is out of credit. Add some at platform.claude.com, then try again.',
  rate:"I've hit your API rate limit. Give me a minute, then try again.", busy:'Claude is very busy right now. Try again in a moment.',
  offline:"I can't reach the internet. Check your connection and try again.", server:'Something went wrong on the Claude side. Try again.',
  toolong:'That was too much for me at once. Ask for less, or clear the chat.', cut:'My answer got cut short. Try asking for a bit less.',
  bad:"Something went wrong with that request. I've started a fresh conversation; try again.", unknown:'I lost my train of thought. Try again.', cancelled:'Stopped.'
};
function setSend(){ const b = $('#send'); b.classList.toggle('stop', !!busy); b.setAttribute('aria-label', busy ? 'Stop' : 'Send'); b.innerHTML = busy ? STOP : ARROW; }
function grow(){ q.style.height = 'auto'; q.style.height = Math.min(q.scrollHeight + 3, 140) + 'px'; }
async function send(text, viaVoice){
  text = String(text || '').trim(); if(!text || busy) return;
  if(!Brain.hasKey()){ openSetup(); return; }
  q.value = ''; grow(); setTab('chat');
  try{ Host.tts.stop(); }catch{}
  const u = {id:newId('m'), role:'user', content:text, at:Date.now()};
  const m = {id:newId('m'), role:'assistant', content:'', acts:[], at:Date.now(), pending:true, uid:u.id};
  chat.push(u, m); renderLog();
  const ctl = new AbortController(); busy = ctl; setFace(); setSend();
  let stepBase = '';
  try{
    const r = await Brain.turn({
      text, system:SYSTEM, tools:makeTools(m), context:contextNote(), lists:listsNote(), recap,
      effort:prefs.brain === 'smart' ? 'medium' : 'low', signal:ctl.signal,
      onStep(step){ if(step && m.content && !/\n\s*$/.test(m.content)) m.content += '\n\n'; stepBase = m.content; },
      onRetry(){ m.content = stepBase; paint(m); },
      onText(d){ m.content += d; paint(m); }
    });
    m.pending = false; m.content = m.content.trim();
    if(r.stop === 'refusal'){ m.content = ''; m.err = "I can't help with that one."; }
    else if(r.stop === 'steps'){ m.err = 'That needed too many steps. Try asking for one thing at a time.'; m.ask = text; }
    else if(r.stop === 'max_tokens') m.note = 'Cut short. Ask for a bit less at a time.';
    if(!m.content && !m.acts.length && !m.err) m.content = 'Done.';
    if((viaVoice || prefs.voice) && m.content) say(m.content);
  }catch(e){
    const k = (e && e.kind) || 'unknown'; m.pending = false; m.content = m.content.trim();
    m.err = ERR[k] || ERR.unknown;
    if(k === 'auth' || k === 'nokey') m.fix = 'key';
    else if(k !== 'cancelled') m.ask = text;
    if(k === 'bad') Brain.restartWith(recap());
    if(k !== 'cancelled') console.warn('NICKO turn failed:', k, e && e.error);
  }finally{ busy = null; paint(m); setFace(); setSend(); saveChat(); }
}
$('#comp').addEventListener('submit', e => { e.preventDefault(); if(busy){ busy.abort(); return; } send(q.value); });
q.addEventListener('keydown', e => { if(e.key === 'Enter' && !e.shiftKey && !e.isComposing && !PHONE){ e.preventDefault(); $('#comp').requestSubmit(); } });
q.addEventListener('input', grow);
document.addEventListener('keydown', e => {
  if(e.key !== 'Escape') return;
  if(!$('#alert').hidden){ $('#ok').click(); return; }
  if(listening){ Host.speech.stop(); return; }
  if(speaking) try{ Host.tts.stop(); }catch{}
});
// Coming back to NICKO catches up on anything that came due while it was hidden.
document.addEventListener('visibilitychange', () => { if(!document.hidden) tick(); });
$('#chips').addEventListener('click', e => { const b = e.target.closest('[data-q]'); if(b) send(b.dataset.q); });
for(const b of document.querySelectorAll('[data-only]')) b.hidden = b.dataset.only !== (PHONE ? 'android' : 'web');

/* ---------- talking ---------- */
function micClick(){
  if(!Host.speech.available){ q.focus(); return; }
  if(listening){ Host.speech.stop(); return; }
  try{ Host.tts.stop(); }catch{}
  dBase = q.value.trim(); dBase = dBase ? dBase + ' ' : ''; dFinal = ''; viaMic = true;
  Host.speech.start();
}
$('#mic').onclick = micClick;
face.addEventListener('click', () => { if(speaking){ try{ Host.tts.stop(); }catch{} return; } micClick(); });
face.addEventListener('keydown', e => { if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); micClick(); } });
$('#mic').hidden = !Host.speech.available;
Host.on('partial', ({text}) => { q.value = (dBase + dFinal + text).trimStart(); grow(); });
Host.on('final', ({text}) => { dFinal += text + ' '; q.value = (dBase + dFinal).trimStart(); grow(); });
Host.on('listen', ({state}) => {
  const was = listening; listening = state === 'listening';
  $('#mic').classList.toggle('on', listening); $('#mic').setAttribute('aria-label', listening ? 'Stop listening' : 'Talk to NICKO'); setFace();
  if(was && !listening && viaMic){ viaMic = false; const said = dFinal.trim(); dFinal = ''; if(said && q.value.trim()) send(q.value, true); }
});
Host.on('listenError', ({code}) => {
  if(code === 'denied') toast(PHONE ? 'NICKO needs the microphone to listen. Allow it in Settings, Apps, NICKO.' : 'The microphone is blocked for NICKO. You can still type.');
  else if(code === 'nomatch') toast("I didn't catch that. Try again?");
  else if(code === 'network') toast('Voice typing needs the internet.');
  else if(code === 'busy') toast('The microphone is busy. Try again in a moment.');
});
Host.on('speak', ({state}) => { speaking = state === 'speaking'; setFace(); });
function showVoice(){ const on = Host.tts.available; $('#voice').hidden = !on; $('#voicerow').hidden = !on; }
Host.on('tts', showVoice);
$('#voice').onclick = () => setVoice(!prefs.voice);
$('#voice2').onclick = () => setVoice(!prefs.voice);

/* ---------- Today, Notes, Me ---------- */
function setTab(t){ app.dataset.tab = t; for(const b of document.querySelectorAll('.tabs button')) b.setAttribute('aria-selected', b.dataset.t === t); }
$('.tabs').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if(b) setTab(b.dataset.t); });
function myName(){ for(const x of list('mem')){ const m = /\bname is ([A-Za-z][\w'-]{0,20})/i.exec(x.text); if(m) return m[1][0].toUpperCase() + m[1].slice(1); } return ''; }
function paintClock(){ const d = new Date(), h = d.getHours(), n = myName(); $('#hello').textContent = (h < 5 ? 'Hello' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening') + (n ? ', ' + n : ''); $('#clock').textContent = d.toLocaleDateString([], {weekday:'long', day:'numeric', month:'long'}) + ', ' + tFmt(d); }
setInterval(paintClock, 20000);
function renderSide(){
  const now = Date.now();
  $('#tms').innerHTML = timers.length ? timers.map(t => `<div class="timer"><div><span class="cd" id="c-${esc(t.id)}">${mmss(t.end - now)}</span><small>${esc(t.label)}, ${durTxt(t.dur)}</small></div><button type="button" class="x" data-tm="${esc(t.id)}" aria-label="Stop timer">×</button></div>`).join('') : '<p class="empty">No timers running. Tap a time, or ask NICKO.</p>';
  const up = list('rem').filter(r => !r.fired).sort((a, b) => a.due < b.due ? -1 : 1);
  const past = list('rem').filter(r => r.fired && now - (parseWhen(r.due) || 0) < 2 * 864e5).sort((a, b) => a.due < b.due ? 1 : -1).slice(0, 3);
  const remRow = r => { const d = parseWhen(r.due) || new Date(); return `<div class="rem${r.fired ? ' past' : ''}"><time>${esc(tFmt(d))}</time><div><b>${esc(r.text)}</b><small>${esc(dayName(d))}${r.fired ? ', done' : ''}</small></div><button type="button" class="x" data-del="${esc(r.id)}" aria-label="Delete reminder">×</button></div>`; };
  $('#rems').innerHTML = (up.length ? up.map(remRow).join('') : '<p class="empty">No reminders coming up.</p>') + past.map(remRow).join('');
  const open = list('task').filter(t => !t.done).sort((a, b) => (a.due || '~') < (b.due || '~') ? -1 : (a.due || '~') > (b.due || '~') ? 1 : a.at - b.at);
  const done = list('task').filter(t => t.done).sort((a, b) => b.at - a.at);
  const row = t => { const d = parseWhen(t.due); return `<div class="todo${t.done ? ' done' : ''}"><label><input type="checkbox" data-id="${esc(t.id)}"${t.done ? ' checked' : ''}><span>${esc(t.text)}</span></label>${d ? `<span class="due${!t.done && d.getTime() < now ? ' late' : ''}">${esc(whenTxt(t.due))}</span>` : ''}<button type="button" class="x" data-del="${esc(t.id)}" aria-label="Delete to-do">×</button></div>`; };
  $('#todos').innerHTML = (open.length ? open.map(row).join('') : '<p class="empty">Nothing on your list. Add something, or say “add milk to my list”.</p>')
    + (done.length ? `<details class="donel"><summary>Done (${done.length})</summary>${done.map(row).join('')}<div class="cb" style="margin-top:10px"><button type="button" class="ghost" data-cleardone>Clear done</button></div></details>` : '');
  const n = open.length + up.length + timers.length; $('#tb').textContent = n; $('#tb').hidden = !n;
  renderNotes();
  const mem = list('mem').sort((a, b) => a.at - b.at);
  $('#mems').innerHTML = mem.length ? mem.map(x => `<div class="memi"><span>${esc(x.text)}</span><button type="button" class="x" data-del="${esc(x.id)}" aria-label="Forget this">×</button></div>`).join('') : "<p class=\"empty\">I don't know anything about you yet. Tell me your name, the people in your life, what you like, and I'll remember.</p>";
  paintClock();
  syncAlerts();
  scheduleNext();
}
function renderNotes(){
  const s = $('#nsearch').value.trim().toLowerCase();
  const openIds = new Set([...document.querySelectorAll('#notes details[open]')].map(d => d.dataset.id));
  const ns = list('note').sort((a, b) => b.at - a.at).filter(n => !s || (n.title + ' ' + n.body).toLowerCase().includes(s));
  $('#notes').innerHTML = ns.length ? ns.map(n => `<details class="nt" data-id="${esc(n.id)}"${openIds.has(n.id) ? ' open' : ''}><summary><span>${esc(n.title || 'Note')}</span><small>${esc(new Date(n.at).toLocaleDateString([], {day:'numeric', month:'short'}))}</small></summary><div class="nb">${esc(n.body)}</div><div class="cb"><button type="button" data-copy="${esc(n.id)}">Copy</button><button type="button" class="ghost" data-del="${esc(n.id)}">Delete</button></div></details>`).join('')
    : `<p class="empty">${s ? 'No notes match.' : 'No notes yet. Say “note that the wifi password is…” or tap New note.'}</p>`;
}
for(const sel of ['#rems', '#todos', '#notes', '#mems']) $(sel).addEventListener('click', e => {
  const b = e.target.closest('button'); if(!b) return;
  if(b.dataset.del) delUndo(b.dataset.del);
  if(b.dataset.copy){ const n = store.get(b.dataset.copy); if(n) copy(n.title + '\n\n' + n.body); }
  if(b.hasAttribute('data-cleardone')){ const gone = list('task').filter(t => t.done).map(t => del(t.id)).filter(Boolean); if(gone.length) toast('Cleared ' + gone.length + ' done', () => restore(gone)); }
});
$('#todos').addEventListener('change', e => { const c = e.target.closest('input[data-id]'); const it = c && store.get(c.dataset.id); if(it) upd(it, {done:c.checked}); });
$('#tms').addEventListener('click', e => { const b = e.target.closest('[data-tm]'); if(b) dropTimer(b.dataset.tm); });
$('#quick').addEventListener('click', e => { const b = e.target.closest('[data-min]'); if(b){ addTimer(+b.dataset.min, b.dataset.min + ' minute timer'); toast(b.dataset.min + ' minute timer started'); } });
$('#todof').addEventListener('submit', e => { e.preventDefault(); const t = str($('#todot').value, 200); if(t){ addItem({kind:'task', text:t, due:'', done:false}); $('#todot').value = ''; } });
$('#remf').addEventListener('submit', e => { e.preventDefault(); const t = str($('#remt').value, 200), w = normWhen($('#remw').value); if(!t){ $('#remt').focus(); return; } if(!w){ toast('Pick a day and time'); return; } if(parseWhen(w).getTime() < Date.now()){ toast('That time has passed'); return; } addItem({kind:'rem', text:t, due:w, fired:false}); askNotify(); $('#remt').value = ''; toast('Reminder set for ' + whenTxt(w)); });
$('#memf').addEventListener('submit', e => { e.preventDefault(); const t = str($('#memt').value, 300); if(t){ addItem({kind:'mem', text:t}); $('#memt').value = ''; } });
$('#newnote').onclick = () => { $('#notef').hidden = false; $('#nt').focus(); };
$('#ncancel').onclick = () => { $('#notef').hidden = true; };
$('#notef').addEventListener('submit', e => { e.preventDefault(); const t = str($('#nt').value, 120), b = str($('#nb').value, 8000); if(!t && !b){ $('#nb').focus(); return; } addItem({kind:'note', title:t || b.split('\n')[0].slice(0, 60), body:b}); $('#nt').value = ''; $('#nb').value = ''; $('#notef').hidden = true; });
$('#nsearch').addEventListener('input', renderNotes);

/* ---------- settings ---------- */
function paintBrain(){
  for(const b of document.querySelectorAll('#tier button')) b.setAttribute('aria-pressed', b.dataset.v === prefs.brain);
  const p = $('#brainpill'), off = !navigator.onLine;
  p.textContent = off ? 'Offline' : prefs.brain === 'smart' ? 'Smart' : 'Fast';
  p.classList.toggle('off', off);
  p.setAttribute('aria-label', off ? 'No internet connection' : 'Brain: ' + p.textContent + '. Tap to switch.');
}
function setBrain(v){ prefs.brain = v === 'smart' ? 'smart' : 'fast'; LS.set(K.set, prefs); paintBrain(); }
$('#tier').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if(b) setBrain(b.dataset.v); });
$('#brainpill').onclick = () => { if(!navigator.onLine){ toast("You're offline. I need the internet to think."); return; } setBrain(prefs.brain === 'smart' ? 'fast' : 'smart'); toast(prefs.brain === 'smart' ? 'Smart: I think harder, a bit slower.' : 'Fast: quick answers.'); };
addEventListener('online', paintBrain); addEventListener('offline', paintBrain);
function paintNotify(){
  if(!Host.alerts.supported) return;
  const on = Host.alerts.permission();
  $('#notifyrow').hidden = false;
  if(Host.alerts.whenClosed){
    $('#notifytxt').textContent = on ? 'On: timers and reminders still ring when NICKO is closed.' : 'Off: timers and reminders only ring while NICKO is open.';
    $('#ringnote').textContent = on ? 'Timers and reminders ring here, and as phone notifications when NICKO is closed.' : 'Timers and reminders ring while NICKO is open. Turn on notifications in Me to get them when it is closed.';
  } else {
    $('#notifylabel').textContent = DESKTOP ? 'Desktop notifications' : 'Notifications';
    $('#notifytxt').textContent = on ? 'On: a pop-up when a timer or reminder goes off while NICKO is in the background.' : !Host.alerts.blocked() ? 'Off: get a pop-up when NICKO is in the background.'
      : LOCALFILE ? 'Not available in this window. Timers and reminders still ring in NICKO.' : 'Blocked: allow them in the browser\'s site settings (the icon left of the address).';
    $('#ringnote').textContent = 'Timers and reminders ring while NICKO is open' + (DESKTOP ? ', even minimised. Keep its window open to hear them.' : ' on your screen.');
  }
  $('#notifybtn').hidden = on || Host.alerts.blocked();
}
$('#notifybtn').onclick = () => Host.alerts.request().then(ok => { paintNotify(); if(!ok) toast(PHONE ? 'Notifications are off for NICKO. You can allow them in Settings, Apps, NICKO.' : LOCALFILE ? 'Pop-ups are not available in this window. Timers still ring in NICKO.' : 'Notifications are off. You can allow them in the browser\'s site settings.'); }, paintNotify);

/* ---------- installing from a browser (Chrome, Edge) ---------- */
let installEvt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; $('#installrow').hidden = false; });
addEventListener('appinstalled', () => { installEvt = null; $('#installrow').hidden = true; toast('NICKO is installed. Find it with your other apps.'); });
$('#installbtn').onclick = () => { if(!installEvt) return; installEvt.prompt(); installEvt.userChoice.finally(() => { installEvt = null; $('#installrow').hidden = true; }); };
let clearArm = 0;
$('#clear').onclick = () => { if(Date.now() - clearArm < 4000){ chat = []; saveChat(); Brain.reset(); renderLog(); $('#clear').textContent = 'Clear chat'; clearArm = 0; toast('Chat cleared'); return; } clearArm = Date.now(); $('#clear').textContent = 'Tap again to clear'; setTimeout(() => { $('#clear').textContent = 'Clear chat'; }, 4000); };

/* ---------- API key ---------- */
function paintKey(){ const k = LS.get('nicko.key.v1', ''); $('#keytxt').textContent = k ? 'Saved on this device, ending ' + k.slice(-4) : 'Not added yet'; $('#keyremove').hidden = !k; setFace(); }
function openSetup(){ $('#setup').hidden = false; $('#keycancel').hidden = !Brain.hasKey(); $('#keyerr').hidden = true; $('#keyin').value = ''; setTimeout(() => $('#keyin').focus(), 50); }
function closeSetup(){ $('#setup').hidden = true; }
const KEYERR = {
  format:"That doesn't look like a Claude API key. It starts with sk-ant-. Copy the whole key and try again.",
  auth:"Anthropic didn't accept that key. Check you copied all of it, or create a new one.",
  permission:"That key isn't allowed to use Claude. Check the key's workspace in the Console.",
  model:"That key works, but can't use NICKO's Claude model yet.",
  offline:"I can't reach Anthropic. Check your internet connection and try again.",
  rate:'Anthropic is rate-limiting this key right now. Wait a minute and try again.'
};
$('#keyf').addEventListener('submit', async e => {
  e.preventDefault();
  const go = $('#keygo'), err = $('#keyerr');
  err.hidden = true; go.disabled = true; go.textContent = 'Checking…';
  const r = await Brain.checkKey($('#keyin').value);
  go.disabled = false; go.textContent = 'Connect';
  if(!r.ok){ err.textContent = KEYERR[r.why] || "Something went wrong checking the key. Try again in a moment."; err.hidden = false; return; }
  Brain.setKey(r.key); $('#keyin').value = ''; paintKey(); closeSetup();
  toast("You're connected. Say hi!");
});
$('#keycancel').onclick = closeSetup;
$('#keychange').onclick = openSetup;
let removeArm = 0;
$('#keyremove').onclick = () => {
  if(Date.now() - removeArm < 4000){ Brain.setKey(''); removeArm = 0; $('#keyremove').textContent = 'Remove'; paintKey(); toast('Key removed from this device'); openSetup(); return; }
  removeArm = Date.now(); $('#keyremove').textContent = 'Tap to confirm'; setTimeout(() => { $('#keyremove').textContent = 'Remove'; }, 4000);
};

/* ---------- back button (Android) ---------- */
Host.onBack(() => {
  if(!$('#alert').hidden){ $('#ok').click(); return true; }
  if(!$('#setup').hidden && Brain.hasKey()){ closeSetup(); return true; }
  if(listening){ Host.speech.stop(); return true; }
  if(app.dataset.tab !== 'chat'){ setTab('chat'); return true; }
  return false;
});
Host.on('resume', () => { tick(); paintClock(); paintNotify(); });

/* ---------- start ---------- */
if(!window.Anthropic){
  document.body.innerHTML = '<p style="padding:24px;font:18px/1.5 system-ui">NICKO needs a newer web engine. On Android, update “Android System WebView” and “Chrome” from the Play Store, then open NICKO again.</p>';
  return;
}
{ const d = new Date(Date.now() + 3600000); d.setMinutes(0); $('#remw').value = stamp(d); }
setVoice(prefs.voice); paintBrain(); paintKey(); showVoice(); paintNotify(); setSend(); setFace(); renderSide(); renderLog();
if(!Brain.hasKey()) openSetup();
if('serviceWorker' in navigator && !PHONE && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
