// ...existing code...
document.addEventListener('DOMContentLoaded', () => {
  const boxes = document.querySelectorAll('.box');
  boxes.forEach(box => {
    box.addEventListener('click', (e) => {
      // if this element is an anchor, let default navigation happen
      if (box.tagName.toLowerCase() === 'a') return;
      // allow explicit URL via data-url
      const target = box.dataset.url || box.dataset.href;
      if (target) {
        window.location.href = target;
        return;
      }
      const title = box.dataset.title || box.textContent.trim() || 'Details';
      const text = box.dataset.text || '';
      const url = `subject.html?title=${encodeURIComponent(title)}&text=${encodeURIComponent(text)}`;
      window.location.href = url;
    });
  });
});

document.addEventListener('DOMContentLoaded',()=> {
   let smoke=document.getElementById('smoke');
   function getRandomColor (){
     const colors =["#FF5733", "#33ff67","#3357ff","#f333ff"];
     return colors[Math.floor(Math.random()*colors.length)];
   }
   function createSmoke(e){
    let elem =document.createElement('div');
    elem.classList.add('elem');
    elem.style.left=`${e.clientX}px`;
     elem.style.top=`${e.clientY}px`;
     elem.style.background=`radial-gradient(circle,${getRandomColor()}0%,rgba(0,0,0,0)80%)`;
     smoke.appendChild(elem);
     setTimeout(()=>{
      elem.remove();
     },1200);
   }
   document.addEventListener('mousemove',createSmoke);

})

// ...existing code...

// -- To‑Do list logic (replace existing To‑Do IIFE with this) --
document.addEventListener('DOMContentLoaded', () => {
  const STORAGE_KEY = 'hp2Todos';
  const todoForm = document.getElementById('todoForm');
  const todoInput = document.getElementById('todoInput');
  const todoList = document.getElementById('todoList');
  const todoCount = document.getElementById('todoCount');
  const clearCompleted = document.getElementById('clearCompleted');
  const clearAll = document.getElementById('clearAll');

  if (!todoForm || !todoList || !todoInput) return;

  function load() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
    catch { return []; }
  }
  function save(items) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }

  function render() {
    const items = load();
    todoList.innerHTML = '';
    items.forEach((it, idx) => {
      const li = document.createElement('li');

      const left = document.createElement('div');
      left.className = 'todo-item-left';

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.className = 'todo-checkbox';
      cb.checked = !!it.done;
      cb.addEventListener('change', () => {
        const current = load();
        current[idx].done = cb.checked;
        save(current);
        render();
      });

      const span = document.createElement('div');
      span.className = 'todo-text' + (it.done ? ' completed' : '');
      span.textContent = it.text;

      // allow editing on double-click
      span.addEventListener('dblclick', () => {
        const newText = prompt('Edit task', it.text);
        if (newText !== null) {
          const current = load();
          current[idx].text = newText.trim() || it.text;
          save(current);
          render();
        }
      });

      left.appendChild(cb);
      left.appendChild(span);

      const actions = document.createElement('div');
      actions.className = 'todo-actions';

      const del = document.createElement('button');
      del.className = 'todo-delete';
      del.textContent = 'Delete';
      del.addEventListener('click', () => {
        const current = load();
        current.splice(idx, 1);
        save(current);
        render();
      });

      actions.appendChild(del);
      li.appendChild(left);
      li.appendChild(actions);
      todoList.appendChild(li);
    });

    todoCount.textContent = `${items.length} item${items.length !== 1 ? 's' : ''}`;
  }

  todoForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = (todoInput.value || '').trim();
    if (!v) return;
    const items = load();
    items.unshift({ text: v, done: false });
    save(items);
    todoInput.value = '';
    render();
  });

  if (clearCompleted) {
    clearCompleted.addEventListener('click', () => {
      const items = load().filter(i => !i.done);
      save(items);
      render();
    });
  }
  if (clearAll) {
    clearAll.addEventListener('click', () => {
      if (!confirm('Clear all tasks?')) return;
      save([]);
      render();
    });
  }

  // initial render
  render();
});

// ...existing code...

// Weekly timetable module
document.addEventListener('DOMContentLoaded', () => {
  const DAYS = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
  const DEFAULT_RANGE = [7,24]; // inclusive
  const STORAGE_KEY = 'weeklyTimetableV1';
  const CATEGORY_OPTIONS = ['','Homework','Sleep','College','Studies','Leisure','Other'];

  const wrap = document.getElementById('timetable-wrap');
  const saveBtn = document.getElementById('tt-save');
  const clearBtn = document.getElementById('tt-clear');
  const calcBtn = document.getElementById('tt-calc');
  const hourRangeSel = document.getElementById('tt-hour-range');
  const summaryEl = document.getElementById('tt-summary');
  const summaryList = document.getElementById('tt-summary-list');
  const summaryTotal = document.getElementById('tt-summary-total');

  function parseRange(val){
    const [a,b] = val.split('-').map(Number);
    return [a,b];
  }

  function hoursForRange(range){
    const arr = [];
    for(let h=range[0]; h<=range[1]; h++) arr.push(h);
    return arr;
  }

  function idFor(day,h){ return `tt_${day}_${h}`; }

  function loadData(){ try{ return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; }catch{ return {}; } }
  function saveData(data){ localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }

  function buildTable(range = DEFAULT_RANGE){
    const hours = hoursForRange(range);
    const table = document.createElement('table'); table.className='timetable';
    const thead = document.createElement('thead');
    const headRow = document.createElement('tr');
    headRow.appendChild(document.createElement('th')); // corner
    DAYS.forEach(d=>{ const th = document.createElement('th'); th.textContent = d; headRow.appendChild(th); });
    thead.appendChild(headRow); table.appendChild(thead);

    const tbody = document.createElement('tbody');
    for(const h of hours){
      const tr = document.createElement('tr');
      const th = document.createElement('th'); th.className='hour-col'; th.textContent = formatHour(h); tr.appendChild(th);
      for(const day of DAYS){
        const td = document.createElement('td');
        td.dataset.day = day; td.dataset.hour = h;
        const cell = renderCell(day,h);
        td.appendChild(cell);
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }
    table.appendChild(tbody);
    return table;
  }

  function formatHour(h){
    const hh = h % 24;
    const am = hh < 12 ? 'AM' : 'PM';
    let hour = hh % 12;
    if (hour === 0) hour = 12;
    return `${hour}:00 ${am}`;
  }

  function renderCell(day,h){
    const container = document.createElement('div');
    container.className = 'tt-cell';
    const input = document.createElement('input');
    input.type = 'text'; input.className = 'tt-task'; input.placeholder = 'Task...';
    input.id = idFor(day,h) + '_task';
    const select = document.createElement('select');
    select.className = 'tt-cat'; select.id = idFor(day,h) + '_cat';
    CATEGORY_OPTIONS.forEach(opt => {
      const o = document.createElement('option'); o.value = opt; o.textContent = opt || '--category--'; select.appendChild(o);
    });

    // load saved value if exists
    const store = loadData();
    const key = `${day}_${h}`;
    if(store[key]){
      input.value = store[key].text || '';
      select.value = store[key].category || '';
    }

    // save on change
    input.addEventListener('change', () => saveCell(day,h,input.value, select.value));
    select.addEventListener('change', () => saveCell(day,h,input.value, select.value));

    container.appendChild(input);
    container.appendChild(select);
    return container;
  }

  function saveCell(day,h,text,category){
    const data = loadData();
    const key = `${day}_${h}`;
    if(text.trim() === '' && (!category || category === '')){
      delete data[key];
    } else {
      data[key] = { text: text.trim(), category: category || '' };
    }
    saveData(data);
  }

  function renderTimetable(){
    wrap.innerHTML = '';
    const range = parseRange(hourRangeSel.value || '7-24');
    wrap.appendChild(buildTable(range));
  }

  function clearAll(){
    if(!confirm('Clear all timetable entries?')) return;
    localStorage.removeItem(STORAGE_KEY);
    renderTimetable();
    summaryEl.style.display = 'none';
  }

  function computeSummary(){
    const data = loadData();
    const counts = {};
    let totalSlots = 0;
    Object.values(data).forEach(entry => {
      const cat = entry.category || 'Other';
      if(!cat) return;
      counts[cat] = (counts[cat] || 0) + 1;
      totalSlots++;
    });
    summaryList.innerHTML = '';
    const keys = Object.keys(counts).sort((a,b)=>counts[b]-counts[a]);
    if(keys.length === 0){
      summaryList.innerHTML = '<div class="tt-summary-item">No entries to summarize.</div>';
      summaryTotal.textContent = '';
      summaryEl.style.display = 'block';
      return;
    }
    keys.forEach(k=>{
      const hrs = counts[k]; // each slot = 1 hour
      const div = document.createElement('div'); div.className = 'tt-summary-item';
      div.innerHTML = `<strong>${k}</strong><div>${hrs} hour${hrs!==1?'s':''} this week</div><div>${Math.round((hrs/Math.max(1,totalSlots))*100)}% of recorded slots</div>`;
      summaryList.appendChild(div);
    });
    summaryTotal.textContent = `Recorded slots: ${totalSlots} · Estimated total hours (counted slots): ${totalSlots}h`;
    summaryEl.style.display = 'block';
  }

  // wire buttons
  if(saveBtn) saveBtn.addEventListener('click', () => {
    // inputs auto-save on change; but re-scan table to ensure values saved
    const inputs = wrap.querySelectorAll('.tt-cell');
    inputs.forEach(cell => {
      const day = cell.parentElement.dataset.day;
      const hour = cell.parentElement.dataset.hour;
      const inp = cell.querySelector('.tt-task');
      const sel = cell.querySelector('.tt-cat');
      saveCell(day, hour, inp.value, sel.value);
    });
    alert('Timetable saved');
  });
  if(clearBtn) clearBtn.addEventListener('click', clearAll);
  if(calcBtn) calcBtn.addEventListener('click', computeSummary);
  if(hourRangeSel) hourRangeSel.addEventListener('change', () => { renderTimetable(); });

  // initial render
  renderTimetable();
  summaryEl.style.display = 'none';
});