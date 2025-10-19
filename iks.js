// IKS client — copy this file over your iks.js
document.addEventListener('DOMContentLoaded', () => {
  const chapterSelect = document.getElementById('chapterSelect');
  const newChapter = document.getElementById('newChapter');
  const addChapter = document.getElementById('addChapter');
  const notesFileInput = document.getElementById('notesFileInput');
  const uploadNotesBtn = document.getElementById('uploadNotesBtn');
  const notesFileList = document.getElementById('notesFileList');

  const yearSelect = document.getElementById('yearSelect');
  const newYear = document.getElementById('newYear');
  const addYear = document.getElementById('addYear');
  const pyqFileInput = document.getElementById('pyqFileInput');
  const uploadPyqBtn = document.getElementById('uploadPyqBtn');
  const pyqFileList = document.getElementById('pyqFileList');

  const impInput = document.getElementById('impInput');
  const saveImpBtn = document.getElementById('saveImpBtn');
  const clearImpBtn = document.getElementById('clearImpBtn');
  const impList = document.getElementById('impList');

  function warnMissing(id){
    if(!document.getElementById(id)) console.warn(`IKS: missing element '#${id}'`);
  }
  ['chapterSelect','notesFileInput','uploadNotesBtn','notesFileList'].forEach(warnMissing);

  function sanitize(s){ return String(s||'').replace(/[^a-z0-9]/gi,'_').toLowerCase(); }

  // chapters/years in localStorage
  function defaultChapters(n=3){ return Array.from({length:n}, (_,i)=>`Chapter ${i+1}`); }
  function getChapters(){ try{ return JSON.parse(localStorage.getItem('iksChapters')) || defaultChapters(3); }catch{ return defaultChapters(3); } }
  function setChapters(a){ localStorage.setItem('iksChapters', JSON.stringify(a)); }
  function getYears(){ try{ return JSON.parse(localStorage.getItem('iksYears')) || ['2020','2021','2022']; }catch{return ['2020','2021','2022'];} }
  function setYears(a){ localStorage.setItem('iksYears', JSON.stringify(a)); }

  function renderSelect(sel, arr){
    if(!sel) return;
    sel.innerHTML = '';
    arr.forEach(v=>{
      const o = document.createElement('option'); o.value = v; o.textContent = v; sel.appendChild(o);
    });
  }

  // create or get delete-chapter button
  let deleteChapterBtn = document.getElementById('deleteChapter');
  if(!deleteChapterBtn && chapterSelect && chapterSelect.parentNode){
    deleteChapterBtn = document.createElement('button');
    deleteChapterBtn.id = 'deleteChapter';
    deleteChapterBtn.type = 'button';
    deleteChapterBtn.textContent = 'Delete Chapter';
    deleteChapterBtn.title = 'Delete selected chapter';
    // basic styling to match others if needed
    deleteChapterBtn.style.marginLeft = '8px';
    chapterSelect.parentNode.insertBefore(deleteChapterBtn, chapterSelect.nextSibling);
  }

  // fetch all files from server
  async function fetchAllFiles(){
    try{
      const r = await fetch('/files');
      if(!r.ok) throw new Error('GET /files failed: ' + r.status);
      const json = await r.json();
      return json.files || [];
    }catch(err){
      console.error('IKS fetchAllFiles', err);
      return [];
    }
  }

  // Only show files that include the 'iks_' prefix
  async function fetchNotesFiles(){
    if(!notesFileList) return;
    notesFileList.innerHTML = '<li class="empty">Loading...</li>';
    const chapter = chapterSelect?.value || '';
    const safe = sanitize(chapter);
    const files = await fetchAllFiles();
    const filtered = files.filter(f => {
      const n = (f.storedName || '').toLowerCase();
      return n.includes('iks_') && (n.includes(`iks_notes_${safe}_`) || n.includes(`_${safe}_`) || n.includes(`${safe}_`));
    });
    renderList(notesFileList, filtered, fetchNotesFiles);
  }

  async function fetchPyqFiles(){
    if(!pyqFileList) return;
    pyqFileList.innerHTML = '<li class="empty">Loading...</li>';
    const year = yearSelect?.value || '';
    const safe = sanitize(year);
    const files = await fetchAllFiles();
    const filtered = files.filter(f => {
      const n = (f.storedName || '').toLowerCase();
      return n.includes('iks_') && (n.includes(`iks_pyq_${safe}_`) || n.includes(`_${safe}_`) || n.includes(`${safe}_`));
    });
    renderList(pyqFileList, filtered, fetchPyqFiles);
  }

  function renderList(container, files, refreshFn){
    container.innerHTML = '';
    if(!files.length){
      container.innerHTML = '<li class="empty">No files.</li>';
      return;
    }
    files.forEach(f => {
      const li = document.createElement('li');
      li.style.display = 'flex'; li.style.justifyContent = 'space-between'; li.style.alignItems = 'center';
      const left = document.createElement('div');
      left.textContent = `${f.storedName} · ${Math.round((f.size||0)/1024)} KB`;
      const actions = document.createElement('div');
      actions.style.display = 'flex'; actions.style.gap = '8px';

      const url = f.url || `/uploads/${f.storedName}`;
      const open = document.createElement('a'); open.href = url; open.target = '_blank'; open.textContent = 'View';
      const dl = document.createElement('a'); dl.href = url; dl.download = f.storedName; dl.textContent = 'Download';
      const del = document.createElement('button'); del.textContent = 'Delete';
      del.addEventListener('click', async () => {
        if(!confirm('Delete this file?')) return;
        const r = await fetch(`/files/${encodeURIComponent(f.storedName)}`, { method: 'DELETE' });
        if(!r.ok){ alert('Delete failed'); return; }
        if(typeof refreshFn === 'function') refreshFn();
      });

      actions.appendChild(open); actions.appendChild(dl); actions.appendChild(del);
      li.appendChild(left); li.appendChild(actions);
      container.appendChild(li);
    });
  }

  // Upload handlers (prefix with 'iks_')
  async function uploadPrefixedFiles(files, prefix){
    const fd = new FormData();
    files.forEach(f => fd.append('files', new File([f], `${prefix}_${f.name}`)));
    const res = await fetch('/upload', { method: 'POST', body: fd });
    const json = await res.json().catch(()=>null);
    if(!res.ok) throw new Error(json?.error || 'Upload failed');
    return json;
  }

  if(uploadNotesBtn){
    uploadNotesBtn.addEventListener('click', async ()=>{
      try{
        const files = Array.from(notesFileInput.files || []);
        if(!files.length) return alert('Select files first');
        const safe = sanitize(chapterSelect?.value || 'chapter');
        uploadNotesBtn.disabled = true;
        await uploadPrefixedFiles(files, `iks_notes_${safe}`);
        notesFileInput.value = '';
        fetchNotesFiles();
      }catch(err){ console.error('IKS upload notes', err); alert('Upload failed: ' + err.message); }
      finally{ uploadNotesBtn.disabled = false; }
    });
  }

  if(uploadPyqBtn){
    uploadPyqBtn.addEventListener('click', async ()=>{
      try{
        const files = Array.from(pyqFileInput.files || []);
        if(!files.length) return alert('Select files first');
        const safe = sanitize(yearSelect?.value || 'year');
        uploadPyqBtn.disabled = true;
        await uploadPrefixedFiles(files, `iks_pyq_${safe}`);
        pyqFileInput.value = '';
        fetchPyqFiles();
      }catch(err){ console.error('IKS upload pyq', err); alert('Upload failed: ' + err.message); }
      finally{ uploadPyqBtn.disabled = false; }
    });
  }

  // chapters/years add UI
  if(addChapter){
    addChapter.addEventListener('click', ()=>{
      const v = (newChapter.value||'').trim(); if(!v) return;
      const arr = getChapters(); if(!arr.includes(v)) arr.push(v); setChapters(arr);
      renderSelect(chapterSelect, getChapters()); chapterSelect.value = v; newChapter.value=''; fetchNotesFiles();
    });
  }
  if(addYear){
    addYear.addEventListener('click', ()=>{
      const v = (newYear.value||'').trim(); if(!v) return;
      const arr = getYears(); if(!arr.includes(v)) arr.push(v); setYears(arr);
      renderSelect(yearSelect, getYears()); yearSelect.value = v; newYear.value=''; fetchPyqFiles();
    });
  }

  // Delete selected chapter (removes the chapter from localStorage and UI only)
  if(deleteChapterBtn){
    deleteChapterBtn.addEventListener('click', ()=>{
      if(!chapterSelect) return alert('No chapter selected');
      const name = chapterSelect.value;
      if(!name) return alert('No chapter selected');
      if(!confirm(`Delete chapter "${name}"? This will remove the chapter from the list. Uploaded files will remain.`)) return;
      const arr = getChapters().filter(c => c !== name);
      if(arr.length === 0){
        alert('At least one chapter must remain. Add a chapter first.');
        return;
      }
      setChapters(arr);
      renderSelect(chapterSelect, arr);
      chapterSelect.value = arr[0];
      fetchNotesFiles();
    });
  }

  if(chapterSelect) chapterSelect.addEventListener('change', fetchNotesFiles);
  if(yearSelect) yearSelect.addEventListener('change', fetchPyqFiles);

  // Important points (localStorage)
  function getImp(){ try{ return JSON.parse(localStorage.getItem('iksImpPoints')) || []; }catch{return [];} }
  function setImp(a){ localStorage.setItem('iksImpPoints', JSON.stringify(a)); }
  function renderImp(){
    if(!impList) return;
    const arr = getImp(); impList.innerHTML = '';
    if(!arr.length){ impList.innerHTML = '<li class="empty">No important points.</li>'; return; }
    arr.forEach((txt,i)=>{
      const li = document.createElement('li'); li.textContent = txt;
      const del = document.createElement('button'); del.textContent = 'Delete';
      del.addEventListener('click', ()=>{ arr.splice(i,1); setImp(arr); renderImp(); });
      li.appendChild(del); impList.appendChild(li);
    });
  }
  if(saveImpBtn) saveImpBtn.addEventListener('click', ()=>{
    if(!impInput) return;
    const v = (impInput.value||'').trim(); if(!v) return;
    const a = getImp(); a.unshift(v); setImp(a); impInput.value=''; renderImp();
  });
  if(clearImpBtn) clearImpBtn.addEventListener('click', ()=>{ if(!confirm('Clear all?')) return; setImp([]); renderImp(); });

  // init
  if(!localStorage.getItem('iksChapters')) setChapters(defaultChapters(3));
  if(!localStorage.getItem('iksYears')) setYears(['2020','2021','2022']);
  renderSelect(chapterSelect, getChapters());
  renderSelect(yearSelect, getYears());
  if(chapterSelect) chapterSelect.value = getChapters()[0];
  if(yearSelect) yearSelect.value = getYears()[0];
  fetchNotesFiles();
  fetchPyqFiles();
  renderImp();
});
