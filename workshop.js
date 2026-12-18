(()=>{
  'use strict';
  const $=id=>document.getElementById(id),G=window.Astral,W=G.world,form=$('forge'),key='astral.design.v1';
  const field=k=>form.elements.namedItem(k);
  const categories=['支援','開場','主動','被動','反應','特殊','魔法'];
  const stats=[['HP','生命',26],['AT','攻擊',9],['DF','防禦',1],['AG','速度',5],['RNG','射程',2]];
  const boundary=W.archive.length;
  const code=n=>(n<boundary?'A':'B')+String(n<boundary?n+1:n+1-boundary).padStart(2,'0');
  const list=W.frames.map((frame,index)=>{
    const original=index<W.archive.length,id=original?W.archive[index][0]:W.remakes[index-W.archive.length],c=G.cards[id];
    return {id,index,original,code:code(index),name:original?W.archive[index][1]:c.name,frame,
      search:[c.name,c.race,G.groups[c.faction]?.[0],original?W.archive[index][1]:'',code(index)].join(' ').toLowerCase()};
  });
  let drafts=[],slot='',picture=null,tab='old',dirty=false;
  const status=t=>{$('status').textContent=t;};
  try{const saved=JSON.parse(localStorage.getItem(key));if(Array.isArray(saved))drafts=saved.filter(d=>d?.fields&&typeof d.id==='string');}catch{status('無法讀取這台裝置的草稿。');}
  for(const [k,g] of Object.entries(G.groups))$('group').add(new Option(g[0],k));
  for(const race of new Set(G.unitIds.map(k=>G.cards[k].race)))$('races').append(new Option(race,race));
  $('stats').innerHTML=stats.map(([k,title,value])=>'<label>'+k+' '+title+'<input name="'+k+'" min="'+(k==='DF'?0:1)+'" max="999" required type="number" value="'+value+'"></label>').join('');
  $('skills').innerHTML=categories.map(k=>'<label>'+k+'技能<textarea name="'+k+'" rows="2" maxlength="400" placeholder="可留空"></textarea></label>').join('');
  function update(){
    const group=$('group').value,r=$('role');
    r.options[0].disabled=group==='free';
    if(group==='free'&&r.value==='一般單位')r.value='英雄';
    const spell=r.value==='魔法';
    for(const el of document.querySelectorAll('.unitOnly')){
      el.hidden=spell;
      for(const input of el.querySelectorAll('input'))input.disabled=spell;
    }
    for(const k of categories){
      const omit=k==='魔法'?!spell:spell||k==='開場'&&r.value!=='英雄';
      field(k).disabled=omit;field(k).parentNode.hidden=omit;
    }
    $('banner').textContent=G.groups[group][0]+'　'+r.value;
    document.querySelector('.preview').className='preview '+group;
    $('previewName').textContent=field('name').value.trim()||'未命名卡牌';
    $('previewLine').textContent=(!spell&&field('race').value?field('race').value+' ・ ':'')+(field('need').value||'無影響力需求')+' ・ SP '+field('cost').value;
    const a=list[picture];
    $('picture').innerHTML=a?W.markup(a.index):'＋';
    $('artName').textContent=a?a.code+'　'+a.name:'尚未選圖';
  }
  function refresh(){
    $('drafts').replaceChildren(new Option('新增草稿',''));
    for(const d of drafts)$('drafts').add(new Option(d.fields.name,d.id));
    $('drafts').value=slot;
  }
  function switchDraft(id){
    if(dirty&&!confirm('還有未儲存的變更，要放棄變更嗎？')){$('drafts').value=slot;return;}
    const d=drafts.find(x=>x.id===id);
    form.reset();slot=d?.id||'';picture=list.find(a=>a.code===d?.art?.code)?.index??null;
    if(d)for(const el of form.elements)if(el.name&&Object.hasOwn(d.fields,el.name))el.value=d.fields[el.name];
    dirty=false;status('');refresh();update();window.scrollTo(0,0);
  }
  function contents(){
    const a=list[picture];
    const fields=Object.fromEntries(new FormData(form));
    fields.name=fields.name.trim();
    for(const k of ['cost',...stats.map(x=>x[0])])if(k in fields)fields[k]=Number(fields[k]);
    return {version:1,id:slot||crypto.randomUUID?.()||crypto.getRandomValues(new Uint32Array(4)).join('-'),fields,art:a?{code:a.code,name:a.name,source:a.id,sheet:a.frame.sheet,index:a.index}:null};
  }
  function valid(){
    field('name').setCustomValidity(field('name').value.trim()?'':'請填寫卡牌名稱');
    return form.reportValidity();
  }
  form.oninput=()=>{field('name').setCustomValidity('');dirty=true;status('');update();};
  form.onsubmit=e=>{
    e.preventDefault();if(!valid())return;
    const d=contents();
    let next;
    try{
      const current=JSON.parse(localStorage.getItem(key)||'[]');
      next=[d,...current.filter(x=>x?.fields&&typeof x.id==='string'&&x.id!==slot)];
      localStorage.setItem(key,JSON.stringify(next));
    }
    catch{status('無法儲存，請先匯出 JSON。');return;}
    drafts=next;slot=d.id;dirty=false;refresh();status('已在此裝置儲存「'+d.fields.name+'」');
  };
  $('export').onclick=()=>{
    if(!valid())return;
    const d=contents(),a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([JSON.stringify(d,null,2)],{type:'application/json'}));
    a.download='星界卡稿-'+d.fields.name.replace(/[^a-zA-Z0-9一-龥_-]/g,'_')+'.json';
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  };
  $('drafts').onchange=e=>switchDraft(e.target.value);
  $('fresh').onclick=()=>switchDraft('');
  function gallery(){
    for(const b of document.querySelectorAll('[data-set]'))b.setAttribute('aria-pressed',b.dataset.set===tab);
    const q=$('find').value.trim().toLowerCase();
    const choices=list.filter(a=>a.original===(tab==='old')&&a.search.includes(q));
    $('gallery').innerHTML=choices.map(a=>'<button data-art="'+a.index+'" aria-pressed="'+(a.index===picture)+'"><span class="picture">'+W.markup(a.index)+'</span><small>'+a.code+'</small>'+a.name+'</button>').join('')||'<p>找不到素材，請換個關鍵字。</p>';
    $('picker').scrollTop=0;
  }
  $('picture').onclick=$('choose').onclick=()=>{
    tab=picture===null||picture<boundary?'old':'new';$('find').value='';gallery();$('picker').showModal();
  };
  $('find').oninput=gallery;
  $('dismiss').onclick=()=>$('picker').close();
  $('picker').onclick=e=>{
    const b=e.target.closest('button');
    if(!b)return;
    if(b.dataset.set){tab=b.dataset.set;$('find').value='';gallery();return;}
    if(b.dataset.art===undefined&&b.id!=='blank')return;
    picture=b.id==='blank'?null:Number(b.dataset.art);
    $('picker').close();dirty=true;status('');update();
  };
  window.addEventListener('beforeunload',e=>{
    if(dirty){e.preventDefault();e.returnValue=true;}
  });
  refresh();update();
})();
