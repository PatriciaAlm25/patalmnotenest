// FCP client — copy this file over your fcp.js
document.addEventListener('DOMContentLoaded', () => {
  // Notes UI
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

  // PYQ UI
  const pyqYearSelect = document.getElementById('pyqYearSelect');
  const pyqNewYear = document.getElementById('pyqNewYear');
  const pyqAddYear = document.getElementById('pyqAddYear');
  const pyqFileInput = document.getElementById('pyqFileInput');
  const uploadPyqBtn = document.getElementById('uploadPyqBtn');
  const refreshPyqBtn = document.getElementById('refreshPyqBtn');
  const pyqList = document.getElementById('pyqList');
  const pyqCurrentYear = document.getElementById('pyqCurrentYear');

  // Important points
  const impText = document.getElementById('impText');
  const impSave = document.getElementById('impSave');
  const impClearAll = document.getElementById('impClearAll');
  const impList = document.getElementById('impList');

  const SOURCE_PREFIX = 'fcp_'; // ensure files uploaded here don't show on other pages

  function sanitize(s){ return String(s||'').replace(/[^a-z0-9]/gi,'_').toLowerCase(); }

  // Chapters persistence
  function defaultChapters(n=3){ return Array.from({length:n}, (_,i)=>`Chapter ${i+1}`); }
  function getChapters(){ try{ return JSON.parse(localStorage.getItem('fcpChapters')) || defaultChapters(3); }catch{ return defaultChapters(3);} }
  function setChapters(a){ localStorage.setItem('fcpChapters', JSON.stringify(a)); }

  // PYQ years persistence
  function getPyqYears(){ try{ return JSON.parse(localStorage.getItem('fcpPyqYears')) || ['2020','2021','2022']; }catch{return ['2020','2021','2022'];} }
  function setPyqYears(a){ localStorage.setItem('fcpPyqYears', JSON.stringify(a)); }

  // Important points persistence
  function getImp(){ try{ return JSON.parse(localStorage.getItem('fcpImpPoints')) || []; }catch{return [];} }
  function setImp(a){ localStorage.setItem('fcpImpPoints', JSON.stringify(a)); }

  // render chapters buttons
  function renderChapterButtons(){
    const arr = getChapters();
    chaptersContainer.innerHTML = '';
    arr.forEach((ch, idx)=>{
      const btn = document.createElement('button');
      btn.className = 'chapter-btn' + (idx===0 ? ' active' : '');
      btn.dataset.chapter = ch;
      btn.textContent = ch;
      btn.addEventListener('click', ()=> setActiveChapter(ch));
      chaptersContainer.appendChild(btn);
    });
    const first = arr[0] || 'Chapter 1';
    if(selChapter) selChapter.value = first;
    if(currentChapter) currentChapter.textContent = first;
    fetchFilesForChapter(first);
    chapterCountInput.value = arr.length;
  }

  function setActiveChapter(name){
    document.querySelectorAll('.chapter-btn').forEach(b => b.classList.toggle('active', b.dataset.chapter === name));
    if(selChapter) selChapter.value = name;
    if(currentChapter) currentChapter.textContent = name;
    fetchFilesForChapter(name);
  }

  if(setCountBtn) setCountBtn.addEventListener('click', ()=>{
    const n = parseInt(chapterCountInput.value,10) || 0;
    if(n < 1 || n > 100) return alert('Chapters must be 1-100');
    setChapters(defaultChapters(n));
    renderChapterButtons();
  });
  if(resetChaptersBtn) resetChaptersBtn.addEventListener('click', ()=>{
    setChapters(defaultChapters(3));
    renderChapterButtons();
  });

  // helper: fetch all files from server
  async function fetchAllFiles(){
    try{
      const res = await fetch('/files');
      if(!res.ok) throw new Error('Failed to fetch files');
      const json = await res.json();
      return json.files || [];
    }catch(e){
      console.error('fetchAllFiles', e);
      return [];
    }
  }

  // render file list (shared)
  function renderFiles(container, files, refreshFn){
    container.innerHTML = '';
    if(!files.length){
      container.innerHTML = '<li class="empty">No files yet.</li>';
      return;
    }
    files.forEach(f=>{
      const li = document.createElement('li');
      const left = document.createElement('div'); left.className='left';
      left.textContent = `${f.storedName} · ${Math.round((f.size||0)/1024)} KB`;
      const actions = document.createElement('div'); actions.className='actions';

      const url = f.url || `/uploads/${f.storedName}`;
      const open = document.createElement('a'); open.href = url; open.target='_blank'; open.textContent='Open';
      const dl = document.createElement('a'); dl.href = url; dl.download = f.storedName; dl.textContent='Download';
      const del = document.createElement('button'); del.textContent='Delete';
      del.addEventListener('click', async ()=>{
        if(!confirm('Delete this file?')) return;
        const resp = await fetch(`/files/${encodeURIComponent(f.storedName)}`, { method: 'DELETE' });
        if(!resp.ok) return alert('Delete failed');
        if(typeof refreshFn === 'function') refreshFn();
      });

      actions.appendChild(open); actions.appendChild(dl); actions.appendChild(del);
      li.appendChild(left); li.appendChild(actions);
      container.appendChild(li);
    });
  }

  // Notes: fetch & filter only fcp_ files for the selected chapter
  async function fetchFilesForChapter(chapter){
    if(!uploadedList) return;
    uploadedList.innerHTML = '<li class="empty">Loading...</li>';
    const safe = sanitize(chapter);
    const files = await fetchAllFiles();
    const filtered = files.filter(f=>{
      const name = (f.storedName || '').toLowerCase();
      return name.includes(SOURCE_PREFIX) && (name.includes(`fcp_notes_${safe}_`) || name.includes(`_${safe}_`) || name.includes(`${safe}_`));
    });
    renderFiles(uploadedList, filtered, ()=> fetchFilesForChapter(chapter));
  }

  // Notes upload
  if(uploadForm){
    uploadForm.addEventListener('submit', async (e)=>{
      e.preventDefault();
      const files = Array.from(fileInput.files || []);
      if(!files.length) return alert('Select files first');
      const chapter = selChapter.value || 'Chapter 1';
      const safe = sanitize(chapter);
      const fd = new FormData();
      files.forEach(f => fd.append('files', new File([f], `fcp_notes_${safe}_${f.name}`)));
      uploadBtn.disabled = true;
      try{
        const res = await fetch('/upload', { method: 'POST', body: fd });
        const json = await res.json().catch(()=>null);
        if(!res.ok) throw new Error(json?.error || 'Upload failed');
        fileInput.value = '';
        fetchFilesForChapter(chapter);
      }catch(err){
        console.error('Upload notes', err);
        alert('Upload failed: ' + err.message);
      }finally{ uploadBtn.disabled = false; }
    });
  }

  // PYQ: render years UI and fetch
  function renderPyqYears(){
    const arr = getPyqYears();
    if(!pyqYearSelect) return;
    pyqYearSelect.innerHTML = '';
    arr.forEach(y => {
      const o = document.createElement('option'); o.value = y; o.textContent = y; pyqYearSelect.appendChild(o);
    });
    if(arr.length){ pyqCurrentYear.textContent = arr[0]; fetchPyqForYear(arr[0]); }
  }
  if(pyqAddYear) pyqAddYear.addEventListener('click', ()=>{
    const v = (pyqNewYear.value||'').trim(); if(!v) return;
    const arr = getPyqYears(); if(!arr.includes(v)) arr.unshift(v);
    setPyqYears(arr); pyqNewYear.value = ''; renderPyqYears();
  });
  if(pyqYearSelect) pyqYearSelect.addEventListener('change', ()=>{ pyqCurrentYear.textContent = pyqYearSelect.value; fetchPyqForYear(pyqYearSelect.value); });

  async function fetchPyqForYear(year){
    if(!pyqList) return;
    pyqList.innerHTML = '<li class="empty">Loading...</li>';
    const safe = sanitize(year);
    const files = await fetchAllFiles();
    const filtered = files.filter(f=>{
      const name = (f.storedName || '').toLowerCase();
      return name.includes(SOURCE_PREFIX) && (name.includes(`fcp_pyq_${safe}_`) || name.includes(`_${safe}_`) || name.includes(`${safe}_`));
    });
    renderFiles(pyqList, filtered, ()=> fetchPyqForYear(year));
  }

  if(uploadPyqBtn){
    uploadPyqBtn.addEventListener('click', async ()=>{
      const files = Array.from(pyqFileInput.files || []);
      if(!files.length) return alert('Select files to upload');
      const year = pyqYearSelect?.value || (pyqNewYear?.value.trim() || 'unknown');
      const safe = sanitize(year);
      const fd = new FormData();
      files.forEach(f => fd.append('files', new File([f], `fcp_pyq_${safe}_${f.name}`)));
      uploadPyqBtn.disabled = true;
      try{
        const res = await fetch('/upload', { method: 'POST', body: fd });
        const json = await res.json().catch(()=>null);
        if(!res.ok) throw new Error(json?.error || 'Upload failed');
        pyqFileInput.value = '';
        fetchPyqForYear(year);
      }catch(err){
        console.error('Upload PYQ', err);
        alert('Upload failed: ' + err.message);
      }finally{ uploadPyqBtn.disabled = false; }
    });
  }
  if(refreshPyqBtn) refreshPyqBtn.addEventListener('click', ()=> fetchPyqForYear(pyqYearSelect.value));

  // Important points handlers
  function renderImp(){
    if(!impList) return;
    const arr = getImp(); impList.innerHTML = '';
    if(!arr.length){ impList.innerHTML = '<li class="empty">No important points yet.</li>'; return; }
    arr.forEach((txt,i)=>{
      const li = document.createElement('li');
      const span = document.createElement('div'); span.textContent = txt;
      const del = document.createElement('button'); del.textContent = 'Delete';
      del.addEventListener('click', ()=> { arr.splice(i,1); setImp(arr); renderImp(); });
      li.appendChild(span); li.appendChild(del); impList.appendChild(li);
    });
  }
  if(impSave) impSave.addEventListener('click', ()=> {
    const txt = (impText.value||'').trim(); if(!txt) return alert('Type something first');
    const a = getImp(); a.unshift(txt); setImp(a); impText.value=''; renderImp();
  });
  if(impClearAll) impClearAll.addEventListener('click', ()=> {
    if(!confirm('Clear all saved points?')) return;
    setImp([]); renderImp();
  });

  // init
  if(!localStorage.getItem('fcpChapters')) setChapters(defaultChapters(3));
  if(!localStorage.getItem('fcpPyqYears')) setPyqYears(['2020','2021','2022']);
  renderChapterButtons();
  renderPyqYears();
  renderImp();

  // update when chapter selector (hidden) changes externally
  if(selChapter) selChapter.addEventListener('change', ()=> fetchFilesForChapter(selChapter.value));

});
