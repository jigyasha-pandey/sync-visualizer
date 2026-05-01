/* ============================================================
   Thread Synchronization Visualizer — script.js
   Premium interactive logic
   ============================================================ */

'use strict';

/* ── Constants ──────────────────────────────────────────── */
const THREAD_COUNT  = 4;
const SEM_MAX       = 2;
const BUF_MAX       = 3;

/* ── State ──────────────────────────────────────────────── */
let currentTab   = 'mutex';
let simTimer     = null;
let stepIndex    = 0;
let steps        = [];
let isPaused     = false;
let startTime    = null;

/* Speed map: slider value → ms between steps */
const SPEED_MAP  = { 1: 2000, 2: 1400, 3: 900, 4: 500, 5: 250 };

/* ── Explanation data ───────────────────────────────────── */
const EXPLANATIONS = {
  mutex: {
    icon: '🔒',
    title: 'Mutex (Mutual Exclusion)',
    body: 'A mutex allows only ONE thread to enter the critical section at a time. Other threads must wait until the lock is released. Think of it as a single key to a room.',
    tags: [
      { cls:'tag-cyan',   label:'1 Thread At a Time' },
      { cls:'tag-red',    label:'Others Blocked'     },
      { cls:'tag-green',  label:'Lock → Work → Unlock' },
    ],
  },
  semaphore: {
    icon: '🚦',
    title: 'Semaphore (Counting)',
    body: 'A semaphore with value 2 lets UP TO TWO threads access the resource simultaneously. sem_wait() decrements the count; sem_post() increments it. Great for limiting concurrent access.',
    tags: [
      { cls:'tag-purple', label:'Value = 2'          },
      { cls:'tag-cyan',   label:'2 Threads At Once'  },
      { cls:'tag-yellow', label:'3rd+ Thread Waits'  },
    ],
  },
  monitor: {
    icon: '🔄',
    title: 'Monitor — Producer & Consumer',
    body: 'Producers add items to a bounded buffer (max 3). Consumers remove items. Producer waits when buffer is FULL; Consumer waits when buffer is EMPTY. Condition variables handle signalling.',
    tags: [
      { cls:'tag-cyan',   label:'Buffer Size = 3'    },
      { cls:'tag-green',  label:'Producer Adds'      },
      { cls:'tag-yellow', label:'Consumer Takes'     },
      { cls:'tag-red',    label:'Wait on Full/Empty' },
    ],
  },
};

/* ── Step builders ──────────────────────────────────────── */
function buildMutexSteps() {
  const s = [];
  const order = [0,1,2,3];
  s.push({ type:'init', msg:'Mutex initialised — lock is FREE.', badge:'system' });
  order.forEach(i => s.push({ type:'thread-wait', tid: i, msg:`Thread ${i+1} is waiting to acquire lock.`, badge:'wait' }));
  order.forEach(i => {
    s.push({ type:'lock-acquire',   tid: i, msg:`Thread ${i+1} acquired the lock ✔`, badge:'acquire' });
    s.push({ type:'thread-working', tid: i, msg:`Thread ${i+1} inside critical section.`, badge:'mutex' });
    s.push({ type:'lock-release',   tid: i, msg:`Thread ${i+1} released the lock.`, badge:'release' });
    s.push({ type:'thread-done',    tid: i, msg:`Thread ${i+1} completed its task ✔`, badge:'done' });
  });
  s.push({ type:'finish', msg:'All threads finished. Simulation complete!', badge:'system' });
  return s;
}

function buildSemaphoreSteps() {
  const s = [];
  s.push({ type:'init', msg:'Semaphore initialised — value = 2.', badge:'system' });
  [0,1,2,3].forEach(i => s.push({ type:'thread-wait', tid:i, msg:`Thread ${i+1} requesting access.`, badge:'wait' }));
  s.push({ type:'sem-enter', tid:0, slot:0, msg:'Thread 1 entered — value=1 ✔', badge:'acquire' });
  s.push({ type:'sem-enter', tid:1, slot:1, msg:'Thread 2 entered — value=0 ✔', badge:'acquire' });
  s.push({ type:'sem-blocked', tid:2, msg:'Thread 3 BLOCKED — waiting…', badge:'wait' });
  s.push({ type:'sem-blocked', tid:3, msg:'Thread 4 BLOCKED — waiting…', badge:'wait' });
  s.push({ type:'sem-leave',  tid:0, slot:0, msg:'Thread 1 done — value=1', badge:'release' });
  s.push({ type:'thread-done', tid:0, msg:'Thread 1 completed ✔', badge:'done' });
  s.push({ type:'sem-enter',  tid:2, slot:0, msg:'Thread 3 unblocked — value=0 ✔', badge:'acquire' });
  s.push({ type:'sem-leave',  tid:1, slot:1, msg:'Thread 2 done — value=1', badge:'release' });
  s.push({ type:'thread-done', tid:1, msg:'Thread 2 completed ✔', badge:'done' });
  s.push({ type:'sem-enter',  tid:3, slot:1, msg:'Thread 4 unblocked — value=0 ✔', badge:'acquire' });
  s.push({ type:'sem-leave',  tid:2, slot:0, msg:'Thread 3 done — value=1', badge:'release' });
  s.push({ type:'thread-done', tid:2, msg:'Thread 3 completed ✔', badge:'done' });
  s.push({ type:'sem-leave',  tid:3, slot:1, msg:'Thread 4 done — value=2', badge:'release' });
  s.push({ type:'thread-done', tid:3, msg:'Thread 4 completed ✔', badge:'done' });
  s.push({ type:'finish', msg:'All threads done. Simulation complete!', badge:'system' });
  return s;
}

function buildMonitorSteps() {
  const s = [];
  s.push({ type:'init', msg:'Monitor ready — Buffer size = 3.', badge:'system' });
  [0,1].forEach(i => s.push({ type:'thread-wait', tid:i, msg:`Producer ${i+1} ready.`, badge:'wait' }));
  [2,3].forEach(i => s.push({ type:'thread-wait', tid:i, msg:`Consumer ${i-1} ready.`, badge:'wait' }));

  const seq = [
    { a:'produce', tid:0, item:'P1-A', cnt:1 },
    { a:'produce', tid:1, item:'P2-A', cnt:2 },
    { a:'consume', tid:2, item:'P1-A', cnt:1 },
    { a:'produce', tid:0, item:'P1-B', cnt:2 },
    { a:'produce', tid:1, item:'P2-B', cnt:3 },
    { a:'wait-full', tid:0 },
    { a:'consume', tid:3, item:'P2-A', cnt:2 },
    { a:'produce', tid:0, item:'P1-C', cnt:3 },
    { a:'consume', tid:2, item:'P1-B', cnt:2 },
    { a:'consume', tid:3, item:'P2-B', cnt:1 },
    { a:'consume', tid:2, item:'P1-C', cnt:0 },
    { a:'wait-empty', tid:3 },
    { a:'produce', tid:1, item:'P2-C', cnt:1 },
    { a:'consume', tid:3, item:'P2-C', cnt:0 },
  ];

  let buf = [];
  seq.forEach(ev => {
    if (ev.a === 'produce') {
      buf.push(ev.item);
      s.push({ type:'produce', tid:ev.tid, item:ev.item, buf:[...buf], msg:`Producer ${ev.tid+1} added "${ev.item}" (count=${buf.length})`, badge:'acquire' });
    } else if (ev.a === 'consume') {
      const removed = buf.shift();
      s.push({ type:'consume', tid:ev.tid, item:removed, buf:[...buf], msg:`Consumer ${ev.tid-1} consumed "${removed}" (count=${buf.length})`, badge:'release' });
    } else if (ev.a === 'wait-full') {
      s.push({ type:'mon-wait-full', tid:ev.tid, msg:`Producer ${ev.tid+1} WAITING — buffer FULL`, badge:'wait' });
    } else if (ev.a === 'wait-empty') {
      s.push({ type:'mon-wait-empty', tid:ev.tid, msg:`Consumer ${ev.tid-1} WAITING — buffer EMPTY`, badge:'wait' });
    }
  });

  s.push({ type:'finish', msg:'Monitor simulation complete!', badge:'system' });
  return s;
}

/* ── Thread tracking ────────────────────────────────────── */
let threadStates   = Array(THREAD_COUNT).fill('idle');
let semSlots       = [null, null];
let bufferContents = [];
let lockHolder     = null;

function resetState() {
  threadStates   = Array(THREAD_COUNT).fill('idle');
  semSlots       = [null, null];
  bufferContents = [];
  lockHolder     = null;
}

/* ── DOM Helpers ────────────────────────────────────────── */
const $ = id => document.getElementById(id);
const el = tag => document.createElement(tag);

function setThreadState(tid, state, label) {
  threadStates[tid] = state;
  const card   = $(`thread-card-${tid}`);
  const badge  = $(`thread-badge-${tid}`);
  if (!card) return;
  card.className = `thread-card ${state}`;
  badge.textContent = label || state.toUpperCase();
}

function setResourceState(state, icon, label, sub) {
  const box = $('resource-box');
  box.className = `resource-box ${state}`;
  $('resource-icon').textContent = icon;
  $('resource-label').textContent = label;
  $('resource-sublabel').textContent = sub || '';
}

function updateSemSlotUI() {
  for (let i = 0; i < 2; i++) {
    const slot = $(`slot-${i}`);
    if (semSlots[i] !== null) {
      slot.className = 'sem-slot occupied';
      slot.innerHTML = `Slot ${i+1}: T${semSlots[i]+1}`;
    } else {
      slot.className = 'sem-slot';
      slot.innerHTML = `Slot ${i+1}: Empty`;
    }
  }
}

function updateBufferUI(buf) {
  bufferContents = buf;
  $('buf-count').textContent = buf.length;
  for (let i = 0; i < BUF_MAX; i++) {
    const cell = $(`cell-${i}`);
    if (buf[i] !== undefined) {
      cell.classList.add('filled');
      cell.textContent = buf[i];
    } else {
      cell.classList.remove('filled');
      cell.textContent = '';
    }
  }
  if (buf.length === 0) setResourceState('locked','📭','Buffer Empty','Consumers wait');
  else if (buf.length === BUF_MAX) setResourceState('locked','📦','Buffer Full','Producers wait');
  else setResourceState('partial','📬',`Buffer: ${buf.length}/3`,'Space available');
}

/* ── Status Panel ───────────────────────────────────────── */
function buildStatusPanel() {
  const list = $('status-list');
  list.innerHTML = '';
  const items = currentTab === 'mutex' ? [
    { id:'lock', label:'Lock State', val:'Free' },
    { id:'holder', label:'Holder', val:'—' },
    { id:'queue', label:'Threads Waiting', val:'0' }
  ] : currentTab === 'semaphore' ? [
    { id:'sem-val', label:'Sem Value', val:'2' },
    { id:'sem-occ', label:'Slots Occupied', val:'0 / 2' },
    { id:'sem-wait', label:'Waiting', val:'0' }
  ] : [
    { id:'buf-sz', label:'Buffer Items', val:'0 / 3' },
    { id:'mon-done', label:'Consumed', val:'0' }
  ];

  items.forEach(it => {
    const div = el('div');
    div.className = 'status-item';
    div.id = `status-${it.id}`;
    div.innerHTML = `<span class="status-text">${it.label}</span><span class="status-value" id="sv-${it.id}">${it.val}</span>`;
    list.appendChild(div);
  });
}

function updateStatusItem(id, val) {
  const sv = $(`sv-${id}`);
  if (sv) sv.textContent = val;
}

/* ── Simulation Steps ───────────────────────────────────── */
let waitCount = 0, semWaitCount = 0, itemsConsumed = 0;

function applyStep(step) {
  switch (step.type) {
    case 'init':
      setResourceState('free','🔓','Free','No thread holds the lock');
      break;
    case 'thread-wait':
      setThreadState(step.tid, 'waiting', 'Waiting');
      if (currentTab === 'mutex') { waitCount++; updateStatusItem('queue', waitCount); }
      if (currentTab === 'semaphore') { semWaitCount++; updateStatusItem('sem-wait', semWaitCount); }
      break;
    case 'lock-acquire':
      setThreadState(step.tid, 'active', 'In C.S.');
      setResourceState('locked','🔒','Locked',`Held by T${step.tid+1}`);
      waitCount = Math.max(0, waitCount-1);
      updateStatusItem('lock', 'LOCKED'); updateStatusItem('holder', `T${step.tid+1}`); updateStatusItem('queue', waitCount);
      break;
    case 'lock-release':
      setResourceState('free','🔓','Free','Lock released');
      setThreadState(step.tid, 'completed', 'Done');
      updateStatusItem('lock', 'FREE'); updateStatusItem('holder', '—');
      break;
    case 'thread-done':
      setThreadState(step.tid, 'completed', 'Done ✔');
      break;
    case 'sem-enter':
      semSlots[step.slot] = step.tid;
      setThreadState(step.tid, 'active', 'In Resource');
      updateSemSlotUI();
      const f = semSlots.filter(s=>s!==null).length;
      setResourceState(f===SEM_MAX?'locked':'partial','🚦', `Semaphore: ${SEM_MAX-f} / 2`, f===SEM_MAX?'Full':'Slots free');
      updateStatusItem('sem-occ', `${f} / 2`); updateStatusItem('sem-val', 2-f);
      semWaitCount = Math.max(0, semWaitCount-1); updateStatusItem('sem-wait', semWaitCount);
      break;
    case 'sem-blocked':
      setThreadState(step.tid, 'blocked', 'Blocked');
      break;
    case 'sem-leave':
      semSlots[step.slot] = null;
      setThreadState(step.tid, 'completed', 'Done ✔');
      updateSemSlotUI();
      const f2 = semSlots.filter(s=>s!==null).length;
      setResourceState(f2===0?'free':'partial','🚦', `Semaphore: ${SEM_MAX-f2} / 2`, f2===0?'Free':'Slots free');
      updateStatusItem('sem-occ', `${f2} / 2`); updateStatusItem('sem-val', 2-f2);
      break;
    case 'produce':
      setThreadState(step.tid, 'active', 'Producing');
      updateBufferUI(step.buf); updateStatusItem('buf-sz', `${step.buf.length} / 3`);
      break;
    case 'consume':
      setThreadState(step.tid, 'active', 'Consuming');
      updateBufferUI(step.buf); itemsConsumed++;
      updateStatusItem('buf-sz', `${step.buf.length} / 3`); updateStatusItem('mon-done', itemsConsumed);
      break;
    case 'mon-wait-full':
    case 'mon-wait-empty':
      setThreadState(step.tid, 'blocked', 'Blocked');
      break;
    case 'finish':
      threadStates.forEach((_, i) => setThreadState(i, 'completed', 'Done ✔'));
      stopSim();
      break;
  }
  addLog(step.badge, step.msg);
}

function addLog(badge, msg) {
  const body = $('log-body');
  const empty = body.querySelector('.log-empty');
  if (empty) empty.remove();
  const elapsed = startTime ? ((Date.now() - startTime)/1000).toFixed(1) + 's' : '0.0s';
  const entry = el('div');
  entry.className = 'log-entry';
  entry.innerHTML = `<span class="log-time">${elapsed}</span><span class="log-badge ${badge}">${badge.toUpperCase()}</span><span class="log-msg">${msg}</span>`;
  body.prepend(entry);
}

/* ── UI ─────────────────────────────────────────────────── */
function buildThreadCards() {
  const grid = $('threads-grid');
  grid.innerHTML = '';
  const labels = currentTab === 'monitor' ? ['Producer 1','Producer 2','Consumer 1','Consumer 2'] : ['Thread 1','Thread 2','Thread 3','Thread 4'];
  for (let i = 0; i < THREAD_COUNT; i++) {
    const card = el('div');
    card.className = 'thread-card idle';
    card.id = `thread-card-${i}`;
    card.innerHTML = `<div class="thread-avatar" id="thread-avatar-${i}">T${i+1}</div><div class="thread-name">${labels[i]}</div><div class="thread-state-badge" id="thread-badge-${i}">IDLE</div>`;
    grid.appendChild(card);
  }
}

function switchTab(tab) {
  currentTab = tab;
  stopSim();
  resetUI();
  document.querySelectorAll('.tab-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.tab === tab);
    b.setAttribute('aria-selected', b.dataset.tab === tab);
  });
  
  // Tab indicator
  const activeBtn = document.querySelector('.tab-btn.active');
  const indicator = $('tab-indicator');
  if(activeBtn && indicator) {
    indicator.style.width = activeBtn.offsetWidth + 'px';
    indicator.style.left = activeBtn.offsetLeft + 'px';
  }

  const expl = EXPLANATIONS[tab];
  $('explanation-panel').innerHTML = `<div class="expl-icon">${expl.icon}</div><div><div class="expl-title">${expl.title}</div><div class="expl-body">${expl.body}</div><div class="expl-tags">${expl.tags.map(t=>`<span class="tag ${t.cls}">${t.label}</span>`).join('')}</div></div>`;

  $('sem-slots').hidden = tab !== 'semaphore';
  $('buffer-viz').hidden = tab !== 'monitor';
  $('resource-title').textContent = tab === 'mutex' ? 'Critical Section' : tab === 'semaphore' ? 'Shared Resource' : 'Shared Buffer';
  $('status-panel-title').textContent = tab === 'mutex' ? 'Lock Status' : tab === 'semaphore' ? 'Sem Status' : 'Monitor Status';

  buildThreadCards();
  buildStatusPanel();
  setResourceState('free','🔓','Ready','Press Start to begin');
}

window.launchSim = function(tab) {
  document.getElementById('simulator').scrollIntoView({behavior:'smooth'});
  switchTab(tab);
}

/* ── Sim Controls ───────────────────────────────────────── */
function startSim() {
  steps = currentTab === 'mutex' ? buildMutexSteps() : currentTab === 'semaphore' ? buildSemaphoreSteps() : buildMonitorSteps();
  stepIndex = 0; startTime = Date.now();
  waitCount = semWaitCount = itemsConsumed = 0;
  $('btn-start').disabled = true; $('btn-pause').disabled = false; $('btn-next').disabled = false;
  runNext();
}

function runNext() {
  if (stepIndex >= steps.length) { stopSim(); return; }
  applyStep(steps[stepIndex++]);
  if (!isPaused) {
    simTimer = setTimeout(runNext, SPEED_MAP[+$('speed-slider').value] || 900);
  }
}

function pauseSim() {
  isPaused = !isPaused;
  const pBtn = $('btn-pause');
  pBtn.innerHTML = isPaused ? '<svg width="16" height="16" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg> Resume' : '<svg width="16" height="16" fill="currentColor" viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg> Pause';
  if (!isPaused) runNext();
}

function nextStep() {
  if (stepIndex >= steps.length) return;
  clearTimeout(simTimer);
  isPaused = true;
  $('btn-pause').innerHTML = '<svg width="16" height="16" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg> Resume';
  applyStep(steps[stepIndex++]);
}

function stopSim() {
  clearTimeout(simTimer);
  isPaused = false;
  $('btn-start').disabled = false;
  $('btn-pause').disabled = true;
  $('btn-pause').innerHTML = '<svg width="16" height="16" fill="currentColor" viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg> Pause';
  $('btn-next').disabled = true;
}

function resetUI() {
  stopSim(); resetState(); steps = []; stepIndex = 0;
  buildThreadCards(); buildStatusPanel();
  setResourceState('free','🔓','Ready','Press Start to begin');
  for (let i=0; i<BUF_MAX; i++) { const c=$(`cell-${i}`); if(c){ c.classList.remove('filled'); c.textContent=''; } }
  if($('buf-count')) $('buf-count').textContent='0';
  for (let i=0; i<SEM_MAX; i++) { const s=$(`slot-${i}`); if(s){ s.className='sem-slot'; s.innerHTML=`Slot ${i+1}: Empty`; } }
  $('log-body').innerHTML = '<div class="log-empty">Press <strong>Start</strong> to begin…</div>';
}

/* ── Init ───────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  window.addEventListener('resize', () => {
    const activeBtn = document.querySelector('.tab-btn.active');
    const indicator = $('tab-indicator');
    if(activeBtn && indicator) {
      indicator.style.width = activeBtn.offsetWidth + 'px';
      indicator.style.left = activeBtn.offsetLeft + 'px';
    }
  });

  $('btn-start').addEventListener('click', () => { resetUI(); startSim(); });
  $('btn-pause').addEventListener('click', pauseSim);
  $('btn-next').addEventListener('click', nextStep);
  $('btn-reset').addEventListener('click', () => switchTab(currentTab));
  $('btn-clear-log').addEventListener('click', () => { $('log-body').innerHTML = '<div class="log-empty">Log cleared.</div>'; });

  $('speed-slider').addEventListener('input', e => $('speed-display').textContent = e.target.value + '×');
  switchTab('mutex');
  
  // Navbar scroll
  window.addEventListener('scroll', () => {
    if(window.scrollY > 50) $('navbar').style.background = 'rgba(10, 10, 12, 0.9)';
    else $('navbar').style.background = 'rgba(10, 10, 12, 0.7)';
  });
});
