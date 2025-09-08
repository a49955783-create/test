// Intro show briefly
const intro = document.getElementById('intro');
if(intro){ intro.classList.remove('hidden'); setTimeout(()=> intro.classList.add('hidden'), 2200); }

// Toast
const toast = document.getElementById('toast');
function showToast(msg='تم النسخ'){
  if(!toast) return;
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(()=> toast.classList.remove('show'), 1300);
}

// Copy result
document.getElementById('copyBtn').addEventListener('click', async ()=>{
  const txt = document.getElementById('result').value.trim();
  if(!txt) return;
  try{ await navigator.clipboard.writeText(txt); }catch(e){ /* ignore */}
  showToast('تم النسخ');
});

// Validate recipient/deputy name+code
function updateValidation(){
  const depName = document.getElementById('depName').value.trim();
  const depCode = document.getElementById('depCode').value.trim();
  const recName = document.getElementById('recName').value.trim();
  const recCode = document.getElementById('recCode').value.trim();
  document.getElementById('depErr').classList.toggle('hidden', !(depName==''||depCode==''));
  document.getElementById('recErr').classList.toggle('hidden', !(recName==''||recCode==''));
}
['depName','depCode','recName','recCode'].forEach(id=>{
  document.getElementById(id).addEventListener('input', updateValidation);
});

// Rows
const rowsEl = document.getElementById('rows');
let rows = [];
function renderRows(){
  rowsEl.innerHTML = '';
  rows.forEach((r,i)=>{
    const row = document.createElement('div');
    row.className = 'row';
    row.style.marginBottom = '8px';
    row.innerHTML = `
      <button class="btn" data-edit="${i}">تعديل</button>
      <input class="input" data-name="${i}" placeholder="الاسم" value="${r.name||''}">
      <input class="input" data-code="${i}" placeholder="الكود" value="${r.code||''}">
      <select class="input" data-state="${i}">
        ${['في الميدان','مشغول','خارج الخدمة','مشغول - تدريب','مشغول - اختبار'].map(s=>`<option ${s==r.state?'selected':''}>${s}</option>`).join('')}
      </select>
      <select class="input" data-loc="${i}">
        ${['','الغرب','الشرق','الشمال','الجنوب','الوسط','ساندي','بوليتو'].map(l=>`<option value="${l}" ${l==r.loc?'selected':''}>${l||'-- لاشيء --'}</option>`).join('')}
      </select>
      <button class="btn" data-del="${i}" style="background:#7f1d1d;border-color:#7f1d1d">حذف</button>
    `;
    rowsEl.appendChild(row);
  });
}
function bindRowEvents(){
  rowsEl.addEventListener('click', (e)=>{
    const del = e.target.getAttribute('data-del');
    const ed = e.target.getAttribute('data-edit');
    if(del!=null){ rows.splice(+del,1); renderRows(); return; }
    if(ed!=null){ openDrawer(+ed); return; }
  });
  rowsEl.addEventListener('input', (e)=>{
    const name = e.target.getAttribute('data-name');
    const code = e.target.getAttribute('data-code');
    const state = e.target.getAttribute('data-state');
    const loc = e.target.getAttribute('data-loc');
    if(name!=null) rows[+name].name = e.target.value;
    if(code!=null) rows[+code].code = e.target.value;
    if(state!=null) rows[+state].state = e.target.value;
    if(loc!=null) rows[+loc].loc = e.target.value;
  });
}
bindRowEvents();
renderRows();

// Drawer (mobile-friendly)
const drawer = document.getElementById('drawer');
const addBtn = document.getElementById('addRowBtn');
const closeDrawer = document.getElementById('closeDrawer');
const dName = document.getElementById('dName');
const dCode = document.getElementById('dCode');
const dState = document.getElementById('dState');
const dLoc = document.getElementById('dLoc');
const drawerSave = document.getElementById('drawerSave');
let editIndex = null;

function openDrawer(index=null){
  editIndex = index;
  if(index!=null){
    const r = rows[index];
    dName.value = r.name||''; dCode.value = r.code||''; dState.value = r.state||'في الميدان'; dLoc.value=r.loc||'';
  }else{
    dName.value = ''; dCode.value = ''; dState.value = 'في الميدان'; dLoc.value='';
  }
  drawer.classList.add('show');
}
function closeDrawerFn(){ drawer.classList.remove('show'); }
addBtn.addEventListener('click', ()=> openDrawer(null));
closeDrawer.addEventListener('click', closeDrawerFn);
drawer.addEventListener('click', (e)=>{ if(e.target===drawer) closeDrawerFn(); });
drawerSave.addEventListener('click', ()=>{
  const obj = { name:dName.value.trim(), code:dCode.value.trim(), state:dState.value, loc:dLoc.value };
  if(editIndex!=null) rows[editIndex] = obj; else rows.push(obj);
  renderRows();
  closeDrawerFn();
});

// Simple paste/drag UI (no OCR here; user may fill manually)
const drop = document.getElementById('drop');
function prevent(e){ e.preventDefault(); e.stopPropagation(); }
['dragenter','dragover','dragleave','drop'].forEach(ev=> drop.addEventListener(ev, prevent));
drop.addEventListener('drop', e=>{
  const f = e.dataTransfer.files?.[0];
  if(f) drop.textContent = 'تم اختيار: ' + f.name;
});
window.addEventListener('paste', e=>{
  const items = e.clipboardData?.items || [];
  for(const it of items){ if(it.type?.startsWith('image/')){ drop.textContent='تم لصق صورة من الحافظة'; break; } }
});

// Generate text whenever data changes
function buildFinal(){
  const recName = document.getElementById('recName').value.trim();
  const recCode = document.getElementById('recCode').value.trim();
  const depName = document.getElementById('depName').value.trim();
  const depCode = document.getElementById('depCode').value.trim();

  const fieldOk = (recName&&recCode&&depName&&depCode);
  document.getElementById('recErr').classList.toggle('hidden', !!(recName&&recCode));
  document.getElementById('depErr').classList.toggle('hidden', !!(depName&&depCode));

  const inField = []; const off = [];
  rows.forEach(r=>{
    const base = `${r.name||''} ${r.code||''}`.trim();
    if(!base) return;
    let extra = '';
    if(r.state==='مشغول' || r.state==='مشغول - تدريب' || r.state==='مشغول - اختبار'){
      extra = ` ( ${r.state} )`;
    }
    let loc = r.loc ? ` - ( ${r.loc} )` : '';
    if(r.state==='خارج الخدمة'){
      off.push(`${base}`);
    }else{
      inField.push(`${base}${extra}${loc}`);
    }
  });

  const count = inField.length + (recName&&recCode ? 1 : 0);
  const lines = [];
  lines.push('📌 استلام العمليات 📌');
  if(fieldOk){
    lines.push(``);
  }
  lines.push(`المستلم : ${recName ? `${recName} | ${recCode}` : '—'}`);
  lines.push(`النائب : ${depName ? `${depName} | ${depCode}` : '—'}`);
  lines.push('');
  lines.push(`عدد و اسماء الوحدات الاسعافيه في الميدان :{${count}}`);
  // المستلم محسوب ولا يعرض ضمن القائمة
  inField.forEach(l=> lines.push(l));
  lines.push('');
  lines.push(`خارج الخدمة : (${off.length})`);
  off.forEach(l=> lines.push(l));
  lines.push('');
  lines.push('🎙️ تم استلام العمليات و جاهزون للتعامل مع البلاغات');
  lines.push('');
  lines.push('الملاحظات : تحديث');

  document.getElementById('result').value = lines.join('\n');
}
['recName','recCode','depName','depCode'].forEach(id=>{
  document.getElementById(id).addEventListener('input', buildFinal);
});
// Rebuild on any rows change
const observer = new MutationObserver(buildFinal);
observer.observe(document.getElementById('rows'), {childList:true, subtree:true});
buildFinal();
