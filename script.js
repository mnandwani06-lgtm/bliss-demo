
// Simple interactive prototype logic
const todayISO = () => new Date().toISOString().slice(0,10);
let state = { slots: [], blackouts: [] };

// Utilities
const uid = () => 'id_' + Math.random().toString(36).slice(2,9);
const tMin = (t) => { if(!t) return 0; const [h,m]=t.split(':').map(Number); return h*60+m };
const overlaps = (a,b) => { if(a.date!==b.date) return false; const aS = tMin(a.start)-(a.before||0); const aE = tMin(a.end)+(a.after||0); const bS = tMin(b.start)-(b.before||0); const bE = tMin(b.end)+(b.after||0); return Math.max(aS,bS)<Math.min(aE,bE) };

// Render week grid (Mon-Sun)
function renderWeek(){
  const week = document.getElementById('week'); week.innerHTML='';
  const base = new Date(); const day = base.getDay(); const diff = (day+6)%7; base.setDate(base.getDate()-diff);
  const dates = [];
  for(let i=0;i<7;i++){ const d = new Date(base); d.setDate(base.getDate()+i); dates.push(d.toISOString().slice(0,10)); }
  window._demoWeek = dates;
  dates.forEach((date,i)=>{
    const col = document.createElement('div'); col.className='day'; col.dataset.date=date;
    const hdr = document.createElement('div'); hdr.className='dhead'; hdr.innerHTML = `<div>${new Date(date).toLocaleDateString()}</div><div class="small">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][i]}</div>`;
    col.appendChild(hdr);
    // blackouts
    if(state.blackouts.find(b=>b.date===date)){
      const b = document.createElement('div'); b.className='err'; b.innerText='Blackout — no bookings'; col.appendChild(b);
    }
    const daySlots = state.slots.filter(s=>s.date===date).sort((a,b)=>tMin(a.start)-tMin(b.start));
    daySlots.forEach(s=>{
      const el = document.createElement('div'); el.className='slot'; el.innerHTML = `<div>${s.start} - ${s.end} <div class="small">Buf ${s.before}/${s.after}</div></div><div><button class="btn" data-id="${s.id}">Edit</button></div>`;
      col.appendChild(el);
    });
    col.ondblclick = ()=>openModal({date});
    week.appendChild(col);
  });
  document.querySelectorAll('.slot .btn').forEach(b=>b.onclick=(e)=>{ const id=b.dataset.id; openModal(state.slots.find(s=>s.id===id)); });
  updateKPIs();
}

function updateKPIs(){
  // simple conflict count
  let conflicts = 0;
  state.slots.forEach((a,i)=> state.slots.slice(i+1).forEach(b=> { if(overlaps(a,b)) conflicts++; }));
  // reflect in header
  const btn = document.getElementById('exportBtn'); btn.innerText = `Export (${state.slots.length})`;
  // small conflict indicator
  document.querySelectorAll('.card-head strong').forEach(h=>{});
}

// Modal logic
function openModal(data={}){
  document.getElementById('modal').style.display='flex';
  document.getElementById('modalErr').innerText='';
  document.getElementById('mDate').value = data.date || todayISO();
  document.getElementById('mStart').value = data.start || '09:00';
  document.getElementById('mEnd').value = data.end || '10:00';
  document.getElementById('mBefore').value = data.before || 10;
  document.getElementById('mAfter').value = data.after || 10;
  document.getElementById('mRec').value = data.rec || 'no';
  document.getElementById('saveSlot').onclick = ()=>{
    const slot = { id: data.id || uid(), date: document.getElementById('mDate').value, start: document.getElementById('mStart').value, end: document.getElementById('mEnd').value, before: Number(document.getElementById('mBefore').value), after: Number(document.getElementById('mAfter').value), rec: document.getElementById('mRec').value };
    // validation
    if(!slot.date){ showErr('Date required'); return; }
    if(!slot.start || !slot.end){ showErr('Start and end required'); return; }
    if(tMin(slot.end) <= tMin(slot.start)){ showErr('End must be after start'); return; }
    if(tMin(slot.end)-tMin(slot.start) < 15){ showErr('Min length 15 min'); return; }
    if((slot.before+slot.after) >= (tMin(slot.end)-tMin(slot.start))){ showErr('Buffers too large'); return; }
    if(data.id){ state.slots = state.slots.map(s=>s.id===slot.id?slot:s); } else { state.slots.push(slot); }
    renderWeek(); closeModal();
  };
  document.getElementById('cancelSlot').onclick = closeModal;
}

function showErr(txt){ document.getElementById('modalErr').innerText = txt; }

function closeModal(){ document.getElementById('modal').style.display='none'; }

// Quick add and blackout
document.getElementById('qaAdd').onclick = ()=>{ const s = { date: document.getElementById('qaDate').value, start: document.getElementById('qaStart').value, end: document.getElementById('qaEnd').value, before: Number(document.getElementById('qaBefore').value), after: Number(document.getElementById('qaAfter').value) }; openModal(s); };
document.getElementById('blkAdd').onclick = ()=>{ const d=document.getElementById('qaDate').value; if(d){ state.blackouts.push({id:uid(),date:d}); renderWeek(); } };

// AI Suggestions (mock smart slots)
document.getElementById('aiPanel').addEventListener('click', (e)=>{
  if(e.target.dataset && e.target.dataset.day){
    const day = e.target.dataset.day;
    // map day to next date in week
    const idx = {mon:0,tue:1,wed:2,thu:3,fri:4}[day];
    const date = window._demoWeek[idx];
    const suggestions = [
      {start:'10:00', end:'11:30'}, {start:'13:00', end:'14:00'}, {start:'17:00', end:'18:00'}
    ];
    suggestions.forEach(s=> state.slots.push({ id: uid(), date, start: s.start, end: s.end, before:10, after:10, rec:'weekly' }));
    renderWeek();
    alert('Added suggested slots for ' + date + ' (mock AI)');
  }
});

// Export (download JSON)
document.getElementById('exportBtn').onclick = ()=>{
  const blob = new Blob([JSON.stringify(state,null,2)],{type:'application/json'});
  const url = URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download='bliss_slots.json'; a.click(); URL.revokeObjectURL(url);
};

// init
document.getElementById('qaDate').value = todayISO();
renderWeek();
