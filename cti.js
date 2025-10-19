// CTI client — copy this file over your cti.js
document.addEventListener('DOMContentLoaded', () => {
  const chaptersContainer = document.querySelector('.chapters');
  const chapterCountInput = document.getElementById('chapterCount');
  const setCountBtn = document.getElementById('setCountBtn');
  const resetChaptersBtn = document.getElementById('resetChapters');
  const selChapter = document.getElementById('selChapter');
  const currentChapter = document.getElementById('currentChapter');
  const fileInput = document.getElementById('fileInput');
  const uploadForm = document.getElementById('uploadForm');
  const uploadBtn = document.getElementById('uploadBtn');
  const uploadedList = document.getElementById('uploadedList');

  const pyqYearSelect = document.getElementById('pyqYearSelect');
  const pyqNewYear = document.getElementById('pyqNewYear');
  const pyqAddYear = document.getElementById('pyqAddYear');
  const pyqFileInput = document.getElementById('pyqFileInput');
  const uploadPyqBtn = document.getElementById('uploadPyqBtn');
  const refreshPyqBtn = document.getElementById('refreshPyqBtn');
  const pyqList = document.getElementById('pyqList');
  const pyqCurrentYear = document.getElementById('pyqCurrentYear');

  const impText = document.getElementById('impText');
  const impSave = document.getElementById('impSave');
  const impClearAll = document.getElementById('impClearAll');
  const impList = document.getElementById('impList');

  function sanitize(s){ return String(s||'').replace(/[^a-z0-9]/gi,'_').toLowerCase(); }
  function defaultChapters(n=3){ return Array.from({length:n}, (_,i)=>`Chapter ${i+1}`); }
  function getChapters(){ try{ return JSON.parse(localStorage.getItem('ctiChapters')) || defaultChapters(3); }catch{return defaultChapters(3);} }
  function setChapters(a){ localStorage.setItem('ctiChapters', JSON.stringify(a)); }

  function renderChapterButtons(){
    const arr = getChapters();
    if(!chaptersContainer) return;
    chaptersContainer.innerHTML = '';
    arr.forEach((ch, idx)=>{
      const b = document.createElement('button'); b.className='chapter-btn' + (idx===0?' active':'');
      b.dataset.chapter = ch; b.textContent = ch;
      b.addEventListener('click', ()=> setActiveChapter(ch));
      chaptersContainer.appendChild(b);
    });
    const first = arr[0] || 'Chapter 1';
    if(selChapter) selChapter.value = first;
    if(currentChapter) currentChapter.textContent = first;
    fetchFilesForChapter(first);
    if(chapterCountInput) chapterCountInput.value = arr.length;
  }

  function setActiveChapter(name){
    document.querySelectorAll('.chapter-btn').forEach(b=> b.classList.toggle('active', b.dataset.chapter===name));
    if(selChapter) selChapter.value = name;
    if(currentChapter) currentChapter.textContent = name;
    fetchFilesForChapter(name);
  }

  if(setCountBtn) setCountBtn.addEventListener('click', ()=>{
    const n = parseInt(chapterCountInput.value,10);
    if(!n || n<1 || n>100) return alert('Enter 1-100');
    setChapters(defaultChapters(n)); renderChapterButtons();
  });
  if(resetChaptersBtn) resetChaptersBtn.addEventListener('click', ()=>{ setChapters(defaultChapters(3)); renderChapterButtons(); });

  async function fetchAllFiles(){
    try{ const r = await fetch('/files'); if(!r.ok) throw new Error('GET /files failed'); const j=await r.json(); return j.files||[]; }
    catch(e){ console.error('CTI fetchAllFiles', e); return []; }
  }

  // CTI: only show files with 'cti_' prefix
  async function fetchFilesForChapter(chapter){
    if(!uploadedList) return;
    uploadedList.innerHTML = '<li class="empty">Loading...</li>';
    const safe = sanitize(chapter);
    const files = await fetchAllFiles();
    const filtered = files.filter(f => {
      const n = (f.storedName || '').toLowerCase();
      return n.includes('cti_') && (n.includes(`cti_notes_${safe}_`) || n.includes(`_${safe}_`) || n.includes(`${safe}_`));
    });
    renderFiles(uploadedList, filtered, ()=> fetchFilesForChapter(chapter));
  }

  function renderFiles(container, files, refreshFn){
    container.innerHTML = '';
    if(!files.length){ container.innerHTML = '<li class="empty">No files yet.</li>'; return; }
    files.forEach(f=>{
      const li = document.createElement('li');
      const left = document.createElement('div'); left.className='left';
      left.textContent = `${f.storedName} · ${Math.round((f.size||0)/1024)} KB`;
      const actions = document.createElement('div'); actions.className='actions';
      const url = f.url || `/uploads/${f.storedName}`;
      const open = document.createElement('a'); open.href = url; open.target='_blank'; open.textContent='Open';
      const dl = document.createElement('a'); dl.href = url; dl.download = f.storedName; dl.textContent='Download';
      const del = document.createElement('button'); del.textContent='Delete';
      del.addEventListener('click', async ()=>{ if(!confirm('Delete?')) return; const r = await fetch(`/files/${encodeURIComponent(f.storedName)}`, { method:'DELETE' }); if(!r.ok) return alert('Delete failed'); if(typeof refreshFn === 'function') refreshFn(); });
      actions.appendChild(open); actions.appendChild(dl); actions.appendChild(del);
      li.appendChild(left); li.appendChild(actions);
      container.appendChild(li);
    });
  }

  // Upload notes with 'cti_' prefix
  if(uploadForm){
    uploadForm.addEventListener('submit', async (e)=>{
      e.preventDefault();
      const files = Array.from(fileInput.files || []);
      if(!files.length) return alert('Select files first');
      const safe = sanitize(selChapter?.value || 'chapter');
      const fd = new FormData();
      files.forEach(f => fd.append('files', new File([f], `cti_notes_${safe}_${f.name}`)));
      uploadBtn.disabled = true;
      try{
        const res = await fetch('/upload', { method:'POST', body: fd });
        const j = await res.json().catch(()=>null);
        if(!res.ok) throw new Error(j?.error || 'Upload failed');
        fileInput.value = '';
        fetchFilesForChapter(selChapter.value);
      }catch(err){ console.error('CTI upload notes', err); alert('Upload failed: ' + err.message); }
      finally{ uploadBtn.disabled = false; }
    });
  }

  // PYQ (CTI) — only show cti_ files
  function getPyqYears(){ try{ return JSON.parse(localStorage.getItem('pyqYears')) || ['2020','2021','2022']; }catch{return ['2020','2021','2022']; } }
  function setPyqYears(a){ localStorage.setItem('pyqYears', JSON.stringify(a)); }
  function renderPyqYears(){
    const arr = getPyqYears();
    if(!pyqYearSelect) return;
    pyqYearSelect.innerHTML = '';
    arr.forEach(y=>{ const o = document.createElement('option'); o.value=y; o.textContent=y; pyqYearSelect.appendChild(o); });
    if(arr.length){ pyqCurrentYear.textContent = arr[0]; fetchPyqForYear(arr[0]); }
  }
  if(pyqAddYear) pyqAddYear.addEventListener('click', ()=>{ const v=(pyqNewYear.value||'').trim(); if(!v) return; const a=getPyqYears(); if(!a.includes(v)) a.unshift(v); setPyqYears(a); pyqNewYear.value=''; renderPyqYears(); });
  if(pyqYearSelect) pyqYearSelect.addEventListener('change', ()=>{ pyqCurrentYear.textContent = pyqYearSelect.value; fetchPyqForYear(pyqYearSelect.value); });

  async function fetchPyqForYear(year){
    if(!pyqList) return;
    pyqList.innerHTML = '<li class="empty">Loading...</li>';
    const safe = sanitize(year);
    const files = await fetchAllFiles();
    const filtered = files.filter(f => {
      const n = (f.storedName || '').toLowerCase();
      return n.includes('cti_') && (n.includes(`cti_pyq_${safe}_`) || n.includes(`_${safe}_`) || n.includes(`${safe}_`));
    });
    renderFiles(pyqList, filtered, ()=> fetchPyqForYear(year));
  }

  if(uploadPyqBtn) uploadPyqBtn.addEventListener('click', async ()=>{
    try{
      const files = Array.from(pyqFileInput.files || []);
      if(!files.length) return alert('Select files to upload');
      const safe = sanitize(pyqYearSelect?.value || 'year');
      const fd = new FormData();
      files.forEach(f => fd.append('files', new File([f], `cti_pyq_${safe}_${f.name}`)));
      uploadPyqBtn.disabled = true;
      const res = await fetch('/upload', { method:'POST', body: fd });
      const j = await res.json().catch(()=>null);
      if(!res.ok) throw new Error(j?.error || 'Upload failed');
      pyqFileInput.value = '';
      fetchPyqForYear(pyqYearSelect.value);
    }catch(err){ console.error('CTI upload pyq', err); alert('Upload failed: ' + err.message); }
    finally{ uploadPyqBtn.disabled = false; }
  });

  // Important Points (localStorage)
  function getImp(){ try{ return JSON.parse(localStorage.getItem('ctiImpPoints')) || []; }catch{return [];} }
  function setImp(a){ localStorage.setItem('ctiImpPoints', JSON.stringify(a)); }
  function renderImp(){ if(!impList) return; const a=getImp(); impList.innerHTML=''; if(!a.length){ impList.innerHTML = '<li class="empty">No important points yet.</li>'; return; } a.forEach((txt,i)=>{ const li=document.createElement('li'); const span=document.createElement('div'); span.textContent=txt; const del=document.createElement('button'); del.textContent='Delete'; del.addEventListener('click', ()=>{ a.splice(i,1); setImp(a); renderImp(); }); li.appendChild(span); li.appendChild(del); impList.appendChild(li); }); }
  if(impSave) impSave.addEventListener('click', ()=>{ const t=(impText.value||'').trim(); if(!t) return alert('Type something'); const a=getImp(); a.unshift(t); setImp(a); impText.value=''; renderImp(); });
  if(impClearAll) impClearAll.addEventListener('click', ()=>{ if(!confirm('Clear all?')) return; setImp([]); renderImp(); });

  // init
  if(!localStorage.getItem('ctiChapters')) setChapters(defaultChapters(3));
  if(!localStorage.getItem('pyqYears')) setPyqYears(['2020','2021','2022']);
  renderChapterButtons();
  renderPyqYears();
  renderImp();
});