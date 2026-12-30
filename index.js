const offline=false;
const stores=[
 ['api-config-manager','API Config Manager',['api-config-manager']],
 ['st-api-vault','通用钥匙 API 管理器',['apiVault']],
 ['JS-Slash-Runner','酒馆助手 · 全局脚本和设置（新旧版）',['tavern_helper','TavernHelper']],
 ['PresetWorldBookTransfer','预设备忘录 · 扩展数据',['PresetWorldBookTransfer','preset-worldbook-transfer']],
 ['preset-transfer','预设转移 · 工具设置',['presetTransfer']],
 ['wkwk-yushe','预设更新编辑器 · 快照与设置',['preset_compare_snapshots','preset_compare_native_groups','preset_compare_api_manager']],
 ['sillytavern-one-click-snapshot','一键快照 · 存档与绑定',['one_click_snapshot']],
 ['','预设工坊配置',['presetAtelier']],
 ['','酒馆连接配置',['connectionManager']],
 ['','全局变量 · 含部分脚本的运行数据',['variables']]
];
const wholeGroup='整份设置（含插件配置）',subGroup='单选插件资料';
const alias={'api-config-manager':'API 配置管理','preset-transfer':'预设转移与缝合','JS-Slash-Runner':'酒馆助手','st-api-vault':'通用钥匙 API 管理器'};
const people='单选用户人设',scripts='单选助手脚本';
function readable(raw,who='',role=''){
 if(typeof raw!=='string')return '';
 let t=raw.trim();
 if(!t)return '';
 if(/^[\[{]/.test(t)&&/[\]}]$/.test(t)){
  try{
   const obj=JSON.parse(t);
   if(obj&&typeof obj==='object'){
    const fields=Array.isArray(obj)?obj:Object.entries(obj).filter(([k])=>!/script|style|code|url|api|token|secret|passwor|prompt|html|id$|img|base64|image/i.test(k)).map(([,v])=>v);
    t=fields.filter(v=>typeof v==='string').join('\n')
   }
  }catch{}
 }
 t=t.replace(/&lt;/gi,'<').replace(/&gt;/gi,'>').replace(/&quot;/gi,'"').replace(/&#39;|&apos;/gi,"'").replace(/&nbsp;/gi,' ').replace(/&amp;/gi,'&')
 .replace(/<!--[\s\S]*?(?:-->|$)/g,'').replace(/<(script|style|iframe|svg|head|noscript|code|object|canvas|template)\b[^>]*>[\s\S]*?(?:<\/\1\s*>|$)/gi,'')
 .replace(/~~~[^\n]*\n[\s\S]*?(?:~~~|$)|\x60\x60\x60(?:js|javascript|typescript|css|json|python)\b[\s\S]*?(?:\x60\x60\x60|$)/gi,'')
 .replace(/\x60\x60\x60(?:\w+)?/g,'').replace(/<%[\s\S]*?%>/g,'')
 .replace(/<\/?(?:br|p|div|li|tr|h[1-6]|section|summary|details|hr)\b[^>]*>/gi,'\n')
 .replace(/<[/!a-zA-Z\u4e00-\u9fff][^<>]*>/g,'')
 .replace(/!\[[^\]]*\]\([^)]*\)/g,'').replace(/\[([^\]]+)\]\(https?:\/\/[^)]*\)/g,'$1')
 .replace(/\{\{\s*user\s*\}\}/gi,()=>who||'你').replace(/\{\{\s*char\s*\}\}/gi,()=>role||'角色')
 .replace(/\{\{[^{}]*\}\}/g,'').replace(/\{\{[^{}]*\}\}/g,'').replace(/data:[^\s;,]+;base64,\S+/gi,'')
 .replace(/^\s*(?:const |function |let |var |import |export |document\.|window\.|@import |@media |[.#][\w-]+\s*\{).*$/gm,'')
 .replace(/^\s*[{}\[\],]+\s*$/gm,'').replace(/\r/g,'').replace(/[ \t]+\n/g,'\n').replace(/\n\s*\n+/g,'\n\n').trim();
 return scrub(t)
}
function partInfo(x){
 if(x.key==='persona'){
  const desc=typeof x.description==='string'?x.description:x.description?.description;
  return {personName:readable(x.value)||'未命名人设',bio:readable(desc,x.value)}
 }
 if(x.key==='helperScript'){
  const v=x.legacy?x.value?.value:x.value;
  return {scriptName:readable(v?.name)||'未命名脚本',status:v?.enabled===true?'已开启':v?.enabled===false?'已关闭':'未标记',folder:(x.parents||[]).map(f=>readable(f.name)).join(' / '),legacy:!!x.legacy,info:readable(v?.info).slice(0,1600)}
 }
 return {}
}
function splitScripts(ext,add){
 for(const [list,legacy] of [[ext.tavern_helper?.script?.scripts,false],[ext.TavernHelper?.script?.scriptsRepository,true]]){
  let num=0;
  function visit(nodes,parents=[]){
   if(!Array.isArray(nodes))return;
   for(const x of nodes){
    if(!x||typeof x!=='object')continue;
    const v=legacy?x.value:x;
    if(!v||typeof v!=='object')continue;
    if(x.type==='folder'||Array.isArray(v.scripts)){
     const {scripts:children,...meta}=v;
     visit(children,[...parents,meta]);continue
    }
    if(typeof v.name!=='string')continue;
    const n=(legacy?'旧版 ':'')+String(++num).padStart(3,'0')+' · '+v.name;
    add(scripts,n,{key:'helperScript',value:x,parents,legacy})
   }
  }
  visit(list)
 }
}

function fragments(s,add){
 const ext=s.extension_settings||{};splitScripts(ext,add);
 for(const [plugin,n,keys] of stores){
  const value=Object.fromEntries(keys.filter(k=>Object.hasOwn(ext,k)).map(k=>[k,ext[k]]));
  if(Object.keys(value).length)add(subGroup,n,{key:'extension',value},'',plugin)
 }
 const regexKey=Array.isArray(ext.regex)?'regex':'regex_scripts';
 if(Array.isArray(ext[regexKey]))ext[regexKey].forEach((value,i)=>add('单选全局正则',(value?.scriptName||'正则')+' · '+(i+1),{key:'regex',value,regexKey}));
 for(const [i,value] of Object.entries(s.power_user?.personas||{}))add('单选用户人设',value+' · '+i,{key:'persona',value,i,description:s.power_user.persona_descriptions?.[i]},i)
}
const imageRE=/\.(png|jpe?g|webp|gif|avif|bmp)$/i;
function allowedPreview(a){
 return ['角色卡与立绘','背景','用户头像','世界书','预设与提示词','主题美化','个人聊天','群聊记录','群组','快速回复','素材','图片、附件与工作流','单选全局正则'].includes(a.g)
}
function pluginLabel(a,m){
 const display=String(m?.display_name||alias[a.n]||a.n).slice(0,160);
 a.display=display+(alias[a.n]&&!display.includes(alias[a.n])?' · '+alias[a.n]:'');
 a.detail=[m?.version?'版本 '+m.version:'',m?.author?'作者 '+m.author:'',m?.description||''].join('  ').slice(0,600);
}
function scrub(t){
 return t.replace(/(["']?(?:[\w-]*(?:secret|password|token|api[_-]?key|authorization|credential|private_key)[\w-]*)["']?\s*[:=]\s*)("[^\n"]*"|'[^\n']*'|[^\n,}]+)/gi,'$1"[隐藏]"').replace(/\b(?:sk-|Bearer\s+)[\w.-]{6,}/gi,'[隐藏]')
}

function partSummary(part){
 if(part.key!=='extension')return '';
 const value=part.value;
 if(!value.tavern_helper&&!value.TavernHelper)return '含对应插件保存在设置中的数据。恢复将替换同组数据。为保护隐私，不展示字段内容。';
 const names=[];
 function visit(a){if(!Array.isArray(a))return;for(const x of a){if(x?.type==='folder'||Array.isArray(x?.scripts))visit(x.scripts);else if(typeof x?.name==='string')names.push(x.name.slice(0,120))}}
 visit(value.tavern_helper?.script?.scripts);visit(value.TavernHelper?.script?.scriptsRepository);
 return '识别到 '+names.length+' 个带名称的脚本（新旧记录可能重复）。仅列名称，不运行脚本。角色卡和预设中内嵌的脚本需另带对应文件。\n\n'+names.join('\n')
}

function saveBlob(b,name){
 const a=el('a');a.href=URL.createObjectURL(b);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
async function bytesFor(a){
 if(offline){if(a.pf.size>33554432)throw Error('文件超过 32 MB');return a.pf.load()}
 const r=await fetch(api+'preview',{method:'POST',headers:getRequestHeaders(),body:JSON.stringify({id:a.id})});
 if(!r.ok)throw Error('暂时无法读取，请重新扫描');
 return new Uint8Array(await r.arrayBuffer())
}
function objectImage(buf,path){return URL.createObjectURL(new Blob([buf],{type:'image/'+path.split('.').pop().toLowerCase().replace(/^jpg$/,'jpeg')}))}
function portraits(d){
 const cache=new Map(),jobs=[],targets=new WeakMap();let running=0,closed=false;
 const observer=new IntersectionObserver(entries=>{
  for(const e of entries)if(e.isIntersecting){observer.unobserve(e.target);jobs.push(e.target)}
  pump()
 },{root:d.querySelector('.list'),rootMargin:'100px'});
 function pump(){
  while(!closed&&running<4&&jobs.length){
   const node=jobs.shift();if(!node.isConnected)continue;
   const a=targets.get(node);running++;
   if(!cache.has(a.id))cache.set(a.id,bytesFor(a).then(bytes=>{
    if(closed)return '';return objectImage(bytes,a.preview)
   }).catch(()=>''));
   cache.get(a.id).then(url=>{
    if(!url||!node.isConnected)return;
    const img=el('img');img.alt='头像';img.onload=()=>node.replaceChildren(img);img.src=url
   }).finally(()=>{running--;pump()})
  }
 }
 d.addEventListener('close',()=>{closed=true;observer.disconnect();for(const job of cache.values())job.then(url=>{if(url)URL.revokeObjectURL(url)});cache.clear()},{once:true});
 return {reset(){observer.disconnect();jobs.length=0},watch(node,a){if(a?.preview&&imageRE.test(a.preview)){targets.set(node,a);observer.observe(node)}}}
}
function cardData(b){
 if(b[0]!==137){try{return JSON.parse(new TextDecoder().decode(b))}catch{return null}}
 const dv=new DataView(b.buffer,b.byteOffset,b.byteLength),decoder=new TextDecoder();
 let fallback=null;
 for(let i=8;i+12<=b.length;){
  const len=dv.getUint32(i),p=i+8;
  if(p+len+4>b.length)break;
  const kind=dv.getUint32(i+4);
  if((kind===0x74455874||kind===0x69545874)&&len<33554432){
   const tag=decoder.decode(b.subarray(p,p+6)).split('\0')[0];
   if(tag==='chara'||tag==='ccv3')try{
    let payload=decoder.decode(b.subarray(p+tag.length+1,p+len));
    if(kind===0x69545874)payload=payload.replace(/^\0{4}/,'');
    const raw=atob(payload),bytes=new Uint8Array(raw.length);
    for(let j=0;j<raw.length;j++)bytes[j]=raw.charCodeAt(j);
    const parsed=JSON.parse(decoder.decode(bytes));
    if(tag==='ccv3')return parsed;fallback=parsed
   }catch{}
  }
  i=p+len+4
 }
 return fallback
}
function sectionsFor(obj){
 const x=obj?.data||obj||{},name=readable(x.name)||'角色';
 const text=s=>readable(s,'你',name);
 const details=[['人物介绍',x.description],['性格',x.personality],['场景',x.scenario],['作者的话',x.creator_notes||obj?.creatorcomment]].map(([h,t])=>[h,text(t)]).filter(x=>x[1]);
 const results=[['人物资料',details.map(([h,t])=>h+'\n'+t).join('\n\n')||'没有可显示的人物介绍。']];
 function push(label,s){const raw=typeof s==='string'?s:s?.content||s?.text||s?.mes;
  results.push([label,text(raw)||(raw?'这条开场白主要是排版或脚本，已隐藏代码。':'此条开场白为空。')])}
 push('默认开场白',x.first_mes??obj?.first_mes);
 for(const [key,label] of [['alternate_greetings','备用开场白'],['group_only_greetings','群聊开场白']]){
  const arr=x[key]??obj?.[key];if(Array.isArray(arr))arr.forEach((s,i)=>push(label+' '+(i+1),s))
 }
 return {name,results}
}
async function detail(root,a){
 const dialog=el('dialog'),header=el('header'),body=el('div'),close=el('button','关闭'),heading=el('h2',a.personName||a.scriptName||a.n.replace(/\.(png|json)$/i,'')),text=el('pre','正在读取…');
 dialog.className='peek reader';body.className='readerBody';header.append(heading,close);dialog.append(header,body);root.append(dialog);
 let url;dialog.onclose=()=>{if(url)URL.revokeObjectURL(url);dialog.remove()};close.onclick=()=>dialog.close();dialog.showModal();
 const pane=el('div');pane.className='readpane';pane.append(text);body.append(pane);
 if(a.g===scripts){text.textContent=[a.legacy?'旧版脚本':'全局脚本',a.status,a.folder].filter(Boolean).join(' · ')+'\n\n'+(a.info||'这条脚本没有文字说明。预览不会运行脚本。');return}
 const person=a.g===people,src=person?a.avatar:a;
 if(person)text.textContent=a.bio||'未填写可展示的简介。';
 if(!src?.preview){body.prepend(el('small',person?'未找到对应头像，仍可备份人设。':'没有预览文件。'));return}
 try{
  const bytes=await bytesFor(src);if(!dialog.open)return;
  if(imageRE.test(src.preview)){
   const img=el('img');img.alt=person?'人设头像':'角色卡封面';img.src=url=objectImage(bytes,src.preview);body.prepend(img)
  }
  if(person)return;
  const obj=cardData(bytes);
  if(!obj){text.textContent='图片里没有识别到可读的角色资料。';return}
  const {name,results}=sectionsFor(obj);heading.textContent=name;
  const controls=el('div'),prev=el('button','‹'),next=el('button','›'),select=el('select'),info=el('button','人物资料'),count=el('small');
  prev.title='上一条开场白';next.title='下一条开场白';select.setAttribute('aria-label','切换开场白');controls.className='chapters';
  results.forEach(([label,t],i)=>{const opt=el('option',label+(i?' · '+t.length+' 字':''));opt.value=i;select.append(opt)});
  const show=i=>{select.value=String(i);text.textContent=results[i][1];text.scrollTop=0;prev.disabled=i<=1;next.disabled=i===results.length-1;info.classList.toggle('on',i===0);count.textContent=(i?i+' / '+(results.length-1)+' 条开场白':'共 '+(results.length-1)+' 条开场白')+'　·　仅预览，导出保留整张卡'};
  prev.onclick=()=>show(+select.value-1);next.onclick=()=>show(+select.value+1);select.onchange=()=>show(+select.value);info.onclick=()=>show(+select.value===0?1:0);
  controls.append(info,prev,select,next);pane.prepend(controls,count);show(1);
 }catch(e){if(!person)text.textContent=e.message;else body.prepend(el('small','头像暂时无法读取'))}
}

function textPreview(t,g){
 if(['个人聊天','群聊记录'].includes(g)){
  const messages=t.split(/\r?\n/).slice(0,18).map(line=>{try{const x=JSON.parse(line);return x.mes?String(x.name||'消息')+'　'+String(x.mes).slice(0,1200):''}catch{return ''}}).filter(Boolean);
  if(messages.length)return scrub(messages.join('\n\n')).slice(0,6000)
 }
 try{
  const obj=JSON.parse(t);
  if(g==='世界书'&&obj.entries)t=Object.values(obj.entries).slice(0,16).map(x=>[x.comment||x.key,x.content].join('\n')).join('\n\n');
  else if(g==='预设与提示词'&&Array.isArray(obj.prompts))t=obj.prompts.slice(0,30).map(x=>x.name+'\n'+String(x.content||'').slice(0,500)).join('\n\n');
  else t=JSON.stringify(obj,null,2)
 }catch{}
 return scrub(t).slice(0,6000)
}
async function preview(root,a){
 if(a.g===people||a.g===scripts||a.g==='角色卡与立绘'&&!a.n.endsWith('/')&&/\.(png|json)$/i.test(a.n))return detail(root,a);
 const box=el('dialog'),close=el('button','关闭'),bar=el('header'),body=el('div'),txt=el('pre','读取中…');
 box.className='peek';bar.append(el('h2',a.display||a.n),close);body.append(el('small',a.location+'  ·  '+size(a.size)),txt);box.append(bar,body);root.append(box);
 let url;box.onclose=()=>{if(url)URL.revokeObjectURL(url);box.remove()};close.onclick=()=>box.close();box.showModal();
 try{
  if(!a.preview){
   txt.textContent=a.display?[a.detail||'插件信息',a.count+' 个文件',stores.filter(s=>s[0]===a.n).map(s=>'关联设置　'+s[1]).join('\n')].join('\n\n'):a.summary||tips[a.g]?.[1]||'此项只显示文件信息。';
   return
  }
  if(!/\.(png|jpe?g|webp|gif|avif|bmp|jsonl?|txt|md|css|ya?ml)$/i.test(a.preview)){txt.textContent='暂不预览这种格式。';return}
  let b;
  if(offline){if(a.pf.size>32*1024*1024)throw Error('超过 32 MB，仅显示信息');b=await a.pf.load()}
  else{
   const res=await fetch(api+'preview',{method:'POST',headers:getRequestHeaders(),body:JSON.stringify({id:a.id})});
   if(!res.ok)throw Error('预览不可用，请重新扫描或检查文件大小');b=new Uint8Array(await res.arrayBuffer())
  }
  if(!box.open)return;
  if(imageRE.test(a.preview)){
   const img=el('img');img.alt='图片预览';img.src=url=URL.createObjectURL(new Blob([b],{type:'image/'+a.preview.split('.').pop().toLowerCase().replace(/^jpg$/,'jpeg')}));
   body.insertBefore(img,txt);txt.textContent='';
  }else txt.textContent=textPreview(new TextDecoder().decode(b.subarray(0,98000)),a.g)||'没有可显示的文字。'
 }catch(e){txt.textContent=e.message}
}

const databases={'PresetTransferSnapshots':{snapshots:'normalizedBase'},'preset-compare-projects':{projects:'id',projectCatalog:'id',prefs:'id'}};
const localKeys=['preset-transfer-settings','xiaotianPresetHelper.ui.v1'];
function dbOpen(name){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open(name);
  req.onupgradeneeded=()=>req.transaction.abort();
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(Error('未找到 '+name+'，请先打开对应插件的存档功能。'))
 })
}
async function dbBackup(){
 const result={type:'Luna-Presets-1',db:{},local:{}};
 for(const name of Object.keys(databases)){
  let db;try{db=await dbOpen(name)}catch{continue}
  try{
   const stores={};
   for(const key of Object.keys(databases[name])){
    if(!db.objectStoreNames.contains(key))continue;
    const rows=await new Promise((resolve,reject)=>{const q=db.transaction(key).objectStore(key).getAll();q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error)});
    if(rows.length)stores[key]=rows
   }
   if(Object.keys(stores).length)result.db[name]=stores
  }finally{db.close()}
 }
 for(const k of localKeys){const raw=localStorage.getItem(k);if(raw)result.local[k]=raw}
 return result
}
async function dbExport(){
 const data=await dbBackup();
 if(!Object.keys(data.db).length&&!Object.keys(data.local).length)throw Error('当前地址没有找到支持的快照。请在原设备、原浏览器和原端口打开。');
 const desc=Object.entries(data.db).map(([n,s])=>n+' · '+Object.values(s).flat().length+' 条').concat(Object.keys(data.local));
 if(confirm(desc.join('\n')+'\n仅导出列出的浏览器存档。文件未加密，请妥善保管。'))saveBlob(new Blob([JSON.stringify(data)],{type:'application/json'}),'Luna-Presets-'+Date.now()+'.json')
}
async function dbImport(file){
 const x=JSON.parse(await file.text());
 if(x.type!=='Luna-Presets-1'||!x.db||!x.local)throw Error('请选月台导出的预设存档 JSON');
 if(!confirm('仅导入自己可信的存档。只补缺失条目，同名项目保留本机版本。继续？'))return;
 let count=0,skip=0;
 for(const [name,stores] of Object.entries(x.db)){
  if(!Object.hasOwn(databases,name))throw Error('不支持的数据库');
  const db=await dbOpen(name);
  try{
   const keys=Object.keys(stores);
   for(const k of keys)if(!Object.hasOwn(databases[name],k)||!db.objectStoreNames.contains(k)||!Array.isArray(stores[k])||stores[k].some(r=>r[databases[name][k]]==null))throw Error('存档与当前插件版本不匹配');
   if(keys.length)await new Promise((resolve,reject)=>{
    const tx=db.transaction(keys,'readwrite');tx.oncomplete=resolve;tx.onabort=()=>reject(Error('该库恢复失败，已撤回本库写入'));
    for(const k of keys){
     const store=tx.objectStore(k);
     for(const row of stores[k]){
      const q=store.getKey(row[databases[name][k]]);
      q.onsuccess=()=>{if(q.result===undefined){store.add(row);count++}else skip++}
     }
    }
   })
  }finally{db.close()}
 }
 for(const k of localKeys)if(typeof x.local[k]==='string'){if(localStorage.getItem(k)===null){localStorage.setItem(k,x.local[k]);count++}else skip++}
 alert('新增 '+count+' 条，保留原有 '+skip+' 条。请刷新酒馆。')
}
function snapshots(root){
 const box=el('dialog'),bar=el('header'),close=el('button','关闭'),body=el('div'),out=el('button','导出原浏览器存档'),load=el('button','导入存档 JSON'),input=el('input'),msg=el('p');
 box.className='peek';input.type='file';input.accept='.json';input.hidden=true;
 bar.append(el('h2','浏览器里的预设存档'),close);
 body.append(el('p','仅处理 Preset Transfer Tool 的缝合快照、旧版工具设置和预设更新编辑器的项目库。和 ZIP 分开保存。请在原来使用的浏览器和地址导出。'),el('br'),out,load,input,el('br'),el('br'),el('p','新酒馆先打开对应插件的存档功能，再导入 JSON。已有同键记录会跳过。不同数据库分别写入。'),msg);
 box.append(bar,body);root.append(box);box.onclose=()=>box.remove();close.onclick=()=>box.close();box.showModal();
 out.onclick=()=>dbExport().catch(e=>msg.textContent=e.message);
 load.onclick=()=>input.click();input.onchange=()=>{if(input.files[0])dbImport(input.files[0]).catch(e=>msg.textContent=e.message)}
}

import { getRequestHeaders } from '../../../../script.js';
const api='/api/plugins/luna-pack/';
async function post(p,b={}){
 const r=await fetch(api+p,{method:'POST',headers:getRequestHeaders(),body:JSON.stringify(b)});
 if(!r.ok)throw Error(r.status===404?'请检查服务端插件是否安装并开启，重启酒馆后再试':(await r.text()).slice(0,180));
 return r.json()
}
const size=n=>n>=1073741824?(n/1073741824).toFixed(2)+' GB':n>=1048576?(n/1048576).toFixed(1)+' MB':n>=1024?Math.ceil(n/1024)+' KB':n+' B';
const tips={
 '单选助手脚本':['酒馆助手 · 全局脚本','按酒馆里的顺序显示。勾选可单独搬走，恢复会跳过同 ID，新增脚本默认关闭。卡内和预设内脚本请带原卡或预设。'],
 '单选插件资料':['插件数据与脚本','按插件拆出 settings.json 中对应的整组配置。选一个会取消整份设置。恢复选 2 会替换该插件的同组配置，其他插件不受影响。'],
 '已拆分设置':['已拆分的配置','来源包中已保存的设置片段。恢复时可能覆盖对应配置。'],
 '角色卡与立绘':['角色卡与立绘','选角色卡会带上同名聊天和立绘。外部世界书、附件和群聊需另选。'],
 '个人聊天':['一对一聊天','按角色文件夹找聊天。新酒馆没有相应角色时，请一起选角色卡。'],
 '群组':['群组成员与设置','群组成员名单和配置。搬群聊还要选群聊记录、成员角色卡。'],
 '群聊记录':['群聊记录','群聊里的消息。请与群组设置一起带走。'],
 '世界书':['世界书','独立保存的世界观和词条。角色卡里的内嵌内容随角色卡走。'],
 '单选用户人设':['我的人设与头像','勾选时一起带走名字、简介和匹配的头像。只挑其中几位请先清空自选。恢复时选 2，按头像文件名合并。'],
 '用户头像':['未绑定头像','只包含头像图片。想带名字和介绍，请选我的人设或整份设置。'],
 '主题美化':['主题美化','已保存的主题及其 CSS。未另存的当前样式需要整份设置，外链图片和字体不会下载。'],
 '背景':['聊天背景','酒馆本地背景图，不包括主题里的网络图片。'],
 '界面布局':['面板位置','浮动面板的大小和位置。换屏幕时可不带。'],
 '预设与提示词':['模型预设与提示词','包含不同模型的生成参数、上下文模板、系统提示词和推理格式。可搜索文件夹或预设名。'],
 '单选全局正则':['全局正则','处理消息文字的规则。卡内与预设内的正则随对应文件走。单选会取消整份设置，恢复时选 2 合并。'],
 '快速回复':['快速回复','快捷按钮和命令集。按钮启用状态可能保存在整份设置里。'],
 '个人扩展':['个人插件','账号内安装的插件。已识别的配置会按联选开关一起选，其他请选整份设置。'],
 '全局扩展':['全局插件','插件名称来自 manifest.json。勾选插件可联选已识别的配置。其余偏好请带整份设置，浏览器存档需另导出。'],
 '整份设置（含插件配置）':['整份酒馆设置','含人设、全局正则、当前美化和许多插件偏好。恢复选 2 会替换新酒馆的整份设置。'],
 '图片、附件与工作流':['图片和聊天附件','内层 user 文件夹。含生成的图片、文件和工作流，聊天里可能引用它们。'],
 '素材':['素材库','本地安装的附加素材。'],
 '向量库':['向量检索数据','用于检索聊天和文档的索引。重新建立可能消耗时间或接口额度。'],
 '其他用户资料':['其他文件','包含统计信息、图片信息、日志和未识别的用户资料，日常备份默认保留。'],
 '空文件夹':['空文件夹','里面目前没有文件。保留这些目录方便与原酒馆逐个对照。'],
 '历史备份':['历史备份','旧版聊天和设置等历史副本。想找回以前的版本时有用，可能比较大。'],
 '缩略图':['缩略图缓存','头像和背景的小预览图。通常可以重新生成，不影响原图。'],
 'API 密钥':['接口密钥','包含私人凭据。ZIP 没有密码，建议到新酒馆重新填写。'],
 '服务端插件':['服务端插件','能在电脑上运行代码。请确认来源可信，恢复后可能需要重新安装依赖。'],
 '服务器配置':['服务器配置','端口、网络和访问设置。只供对照，恢复工具不会自动覆盖。']
};
const names={'settings.json':'整份设置','secrets.json':'接口密钥','backups':'所有历史副本','thumbnails':'全部预览图','stats.json':'使用统计','content.log':'内容安装日志','image-metadata.json':'图片信息','config.yaml':'服务器配置'};
const css=`
:host{all:initial}*{box-sizing:border-box}dialog{border:0;padding:0;width:min(930px,96vw);max-width:none;max-height:none;color:#253c39;background:#faf8f3;border-radius:20px;box-shadow:0 25px 100px #102c2f40;font:14px/1.5 "Microsoft YaHei",system-ui,sans-serif}dialog::backdrop{background:#10272899}
article{height:min(830px,92dvh);display:flex;flex-direction:column}header,footer,.tools,.row,.info,.tabs,.brand{display:flex;gap:10px;align-items:center}header .brand{margin-right:auto}header,footer{padding:16px 24px;justify-content:space-between}header{background:#183e3a;color:#fffaf0}svg{width:38px;color:#efcda2}h1,h2,p{margin:0}h1{font-size:20px;letter-spacing:1px}h2{font-size:17px}header small{color:#ebd2af;font:12px Georgia;letter-spacing:2px}
button,input,select{font:inherit;color:inherit}button,select{border:1px solid #d8ded5;background:#fffefa;border-radius:9px;cursor:pointer;padding:7px 12px}button:hover{border-color:#628e81}button:disabled{opacity:.5;cursor:default}button:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid #cb904e}header button{background:transparent;border-color:#ffffff44}
.tools,.tabs{padding:12px 22px;flex-wrap:wrap;gap:6px}.tabs{padding-top:0;border-bottom:1px solid #dedfd6}.tabs input{min-width:100px;flex:1;padding:8px 12px;border:1px solid #d8ded5;border-radius:9px;background:white}button.on,.go{background:#22594f;color:white;border-color:#22594f}.go{font-weight:600;padding:11px 18px;flex:none}.tools label{margin-left:auto;font-size:13px}
main{display:grid;grid-template-columns:215px 1fr;min-height:0;flex:1}nav{overflow:auto;background:#f0f0e8;padding:10px}nav button{display:flex;width:100%;align-items:center;justify-content:space-between;text-align:left;border:0;background:transparent;padding:10px}nav button:hover{background:#dce8e1;color:#163d36}nav small{font-size:12px;color:inherit}section{min-width:0;display:flex;flex-direction:column}aside{padding:13px 20px;border-bottom:1px solid #e3e2da}p,small{color:#596c65;font-size:13px}aside p{margin:4px 0}.info{justify-content:space-between;flex-wrap:wrap}.info button{font-size:13px;padding:4px 10px}
.list{overflow:auto;flex:1;padding:0 20px 16px}.row{border-bottom:1px solid #e4e5df;padding:12px 5px;cursor:pointer}.row:hover{background:#edf3ec}.row:has(:checked) b{color:#186452}.row span{flex:1;min-width:0;overflow-wrap:anywhere}.row small{display:block;font-size:12px}.row b{font-weight:500}.row em{font:12px system-ui;color:#546963;white-space:nowrap}
input[type=checkbox]{width:18px;height:18px;vertical-align:middle;flex:none;accent-color:#216456;cursor:pointer}.note{padding:11px 2px;overflow-wrap:anywhere;border-bottom:1px solid #e4e5df}footer{border-top:1px solid #d8ded4;background:#f2f1e9}footer strong{font-size:16px}output{display:block;color:#834928;font-size:12px;overflow-wrap:anywhere}.mobile{display:none}.more{width:100%;margin-top:10px}
@media(max-width:690px){dialog{width:100vw;border-radius:0}article{height:100dvh}header,footer,.tools,.tabs,aside{padding:9px 12px}.tools,.tabs{font-size:12px}.tools button,.tabs button{padding:6px 8px}.tools label{margin-left:0}.tabs input{flex-basis:100%}nav{display:none}main{display:flex;flex-direction:column}section{min-height:0;flex:1}.mobile{display:block;width:100%;margin-bottom:7px}aside h2{display:none}.list{padding:0 12px 12px}header small{display:none}h1{font-size:17px}.row{padding:10px 0}footer strong{font-size:14px}svg{width:26px}}
dialog{overflow:hidden;max-height:96dvh}article{display:grid;grid-template-rows:auto auto auto minmax(0,1fr) auto;overflow:hidden}
main{grid-template-columns:208px minmax(0,1fr);grid-template-rows:minmax(0,1fr);overflow:hidden}
nav,section,.list{min-height:0;min-width:0}section{overflow:hidden}nav,.list{overscroll-behavior:contain;scrollbar-width:thin}
aside,footer{flex:none}aside{max-height:45%;overflow:auto}footer{position:static;min-width:0}footer>div{min-width:0}output{max-height:3em;overflow:auto}
.row{cursor:auto;gap:8px}.pick{display:flex;gap:10px;align-items:center;cursor:pointer;min-width:0;flex:1}.see{font-size:12px;border-color:#ccdbd2;color:#21554f;padding:6px 10px}
.peek{width:min(600px,94vw);height:auto;max-height:86dvh;overflow:auto}.peek header{position:sticky;top:0;z-index:1}.peek h2{overflow-wrap:anywhere}.peek>div{padding:20px;overflow-wrap:anywhere}.peek img{display:block;max-width:100%;max-height:46dvh;border-radius:10px;margin:15px auto}.peek pre{white-space:pre-wrap;font:14px/1.8 system-ui;overflow-wrap:anywhere}.peek button{margin:3px;flex:none}
@media(max-width:690px){dialog{max-height:100dvh}main{display:flex}article{height:100dvh}header{gap:5px}header button{font-size:12px;padding:6px}h1{font-size:15px;letter-spacing:0}.tools,.tabs{padding:6px 9px}.brand svg{display:none}.row{gap:4px}.pick{gap:4px}.row small{font-size:11px}.row em{font-size:11px}.go{font-size:13px;padding:10px}.list{padding-inline:8px}}
@media(max-height:600px){.tools{max-height:62px;overflow:auto}.tabs,.tools,header,footer,aside{padding-block:4px}aside p{display:none}.tabs input{flex-basis:135px}.mobile{margin-bottom:2px}.brand svg,header small{display:none}}

#jumpPeople,#jumpScripts{color:#1f584d;background:#e4eee7;border:1px solid #c4d9ce;font-weight:600}
.tools{gap:5px;padding:9px 17px}.tools button{padding:6px 9px;font-size:13px}
.row.person{padding:13px 6px}.face{width:58px;height:66px;flex:none;border-radius:15px;background:#e8e6dc;color:#6c6758;display:grid;place-items:center;font:24px Georgia,serif;overflow:hidden}
.pick .face{flex:0 0 58px}.face img{width:100%;height:100%;object-fit:cover;min-height:0}
.person b{font-size:16px}.row .bio{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;line-height:1.6;font-size:13px;color:#5b6d68;margin-top:4px}
.row .missing{color:#99512f}.row .flag{font-size:12px;color:#36725d}.row .inactive{color:#867765}
.reader{width:min(825px,96vw);max-height:89dvh;overflow:hidden}
.reader .readerBody{display:flex;align-items:flex-start;gap:20px;max-height:calc(89dvh - 85px);overflow:auto}
.reader .readerBody>img{width:29%;max-height:55dvh;margin:0;object-fit:contain;border-radius:13px}
.readpane{min-width:0;flex:1}.readpane pre{max-height:52dvh;overflow:auto;overscroll-behavior:contain;line-height:1.9;font-size:15px;margin-bottom:0;padding:0 7px 12px 0}
.chapters{display:flex;gap:3px;align-items:center;margin-bottom:6px;flex-wrap:wrap}.chapters select{min-width:98px;flex:1;padding:8px 5px}.chapters button{margin:0;padding:7px 10px}
.reader header h2{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
@media(max-width:690px){.tools{max-height:105px;overflow-y:auto;padding:6px 9px}.tools button{font-size:12px;padding:6px}.pick .face{flex-basis:43px;height:52px;border-radius:10px}.row.person{padding-inline:0}.row.person em{display:none}.row.person .pick{gap:7px}.person b{font-size:14px}.row .bio{font-size:12px}.reader .readerBody{display:block;padding:12px}.reader .readerBody>img{max-height:22dvh;margin:0 auto 12px;width:auto}.readpane pre{font-size:14px;max-height:43dvh}.chapters button{padding:6px}.chapters select{font-size:13px}}
@media(max-height:570px){.tools{max-height:58px}.reader .readerBody>img{max-height:14dvh}.readpane pre{max-height:36dvh}}
`;
function el(tag,t=''){const x=document.createElement(tag);x.textContent=t;return x}
function openPack(){
 const host=el('div');document.body.append(host);const root=host.attachShadow({mode:'open'});
 root.innerHTML=`<style>${css}
article.waiting>:not(header):not(#notice){display:none!important}
#notice{margin:auto;width:min(510px,100%);padding:24px;overflow:auto;line-height:1.7}
#notice div{font-size:18px;font-weight:650}#notice p{margin:12px 0}
#notice button{margin:8px 6px 0 0}#notice[hidden],#help[hidden]{display:none!important}
</style><dialog><article>
 <header><div class="brand"><svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="12" width="34" height="23" rx="5"/><path d="M14 12V8q0-3 3-3h6q3 0 3 3v4M10 12v23M30 12v23M16 23h8"/></svg><div><h1>月台 · ${offline?"筛选备份":"备份当前酒馆"}</h1><small>LUNA PACK　/　1.6</small></div></div><button id="extras">${offline?'换备份':'浏览器存档'}</button><button id="rescan">重新扫描</button><button id="close">关闭</button></header>
 <div id="notice" hidden><div role="status" id="reason"></div><p id="hint"></p><div id="help" hidden style="font-size:14px;font-weight:400">
<p><b>安卓或电脑 · SillyTavern</b><br>检查当前端口对应的酒馆目录里是否有 plugins/luna-pack.mjs，确认 config.yaml 已开启 enableServerPlugins，并重启这套酒馆。8000 和 8001 可能使用不同目录。</p>
<p><b>TauriTavern 或没有后台权限</b><br>先用酒馆自己的数据迁移功能导出 ZIP，再到「跨酒馆搬家」筛选。只整理一份备份时，可取消「保留目标酒馆已有资料」。</p>
<button id="retry" class="go">重新连接</button><button id="move">跨酒馆搬家</button></div></div>
<div class="tools"><button id="jumpPeople">我的人设</button><button id="jumpScripts">酒馆助手脚本</button><button data-p="daily">日常备份</button><button data-p="history">带历史搬家</button><button data-p="cards">角色与聊天</button><button data-p="person">仅个人资料</button><button data-p="theme">主题与背景</button><button data-p="plugins">插件与存档</button><button data-p="none">清空自选</button><label><input id="auto" type="checkbox" checked>联选聊天和配置</label></div>
 <div class="tabs"><input type="search" placeholder="搜角色、插件、预设或路径" aria-label="搜索全部资料"><button data-tab="all">全部资料</button><button data-tab="yes">已选</button><button data-tab="no">未选</button><button data-tab="why">跳过原因</button></div>
 <main><nav></nav><section><aside><select class="mobile" aria-label="选择分类"></select><div class="info"><h2></h2><div id="actions"><button id="add">全选本组</button> <button id="remove">取消本组</button></div></div><p></p></aside><div class="list"></div></section></main>
 <footer><div><strong></strong><output aria-live="polite"></output></div><button class="go">导出 ZIP</button></footer></article></dialog>`;
 const $=q=>root.querySelector(q),all=q=>[...root.querySelectorAll(q)],d=$('dialog'),q=$('[type=search]'),list=$('.list'),go=$('footer .go'),msg=$('output'),menu=$('select');
 let pending;
 d.onclose=()=>{pending?.abort();host.remove()};
 $('#retry').onclick=()=>refresh();
 $('#move').onclick=()=>{d.close();openTransfer()};$('#extras').onclick=()=>{if(offline)d.close();else snapshots(root)};$('#close').onclick=()=>d.close();d.showModal();
 const faces=portraits(d);
 let items=[],skipped=[],sel=new Set(),tab='all',group='',busy=false,mode='',limit=100,rows=[],index=new Map();
 const title=g=>tips[g]?.[0]||g,part=a=>a.g.startsWith('单选'),whole=a=>a.g==='整份设置（含插件配置）',has=a=>sel.has(a.id);
 const normal=a=>!a.risk&&(!part(a)||a.saved);
 const helper=a=>a.plugin==='JS-Slash-Runner';
 function payload(){
  const out=items.filter(has),full=out.some(whole);
  for(const a of items)if(a.avatar&&(full||has(a)))out.push(a.avatar);
  return out
 }
 function jump(g){
  if(!items.some(a=>a.g===g)){
   msg.textContent=busy?'还在扫描，请稍等。':g===people?'没有人设记录。请检查来源中的 settings.json，单独的头像请看未绑定头像。':'没有找到全局脚本。请打开含 settings.json 的备份，卡内脚本要随卡查看。';return
  }
  tab='all';group=g;q.value='';limit=100;draw();
  $('nav').querySelector('button.on')?.scrollIntoView({block:'nearest'});
  msg.textContent='这里只切换视图，不改变原勾选。只带几项请先清空自选。'
 }
 $('#jumpPeople').onclick=()=>jump(people);$('#jumpScripts').onclick=()=>jump(scripts);
 const totals=a=>size(a.reduce((n,x)=>n+x.size,0));
 function choose(a,v){
  if(!v){sel.delete(a.id);return}
  if(part(a)||whole(a))for(const b of items)if(part(a)?whole(b):part(b))sel.delete(b.id);
  if(a.g===scripts||helper(a))for(const b of items)if(a.g===scripts?helper(b):b.g===scripts)sel.delete(b.id);
  sel.add(a.id);
  if($('#auto').checked&&['全局扩展','个人扩展'].includes(a.g)&&!items.some(b=>whole(b)&&has(b))){
   for(const b of items)if(b.plugin&&b.plugin.toLowerCase()===a.n.toLowerCase()&&!(helper(b)&&items.some(x=>x.g===scripts&&has(x))))sel.add(b.id)
  }
  if($('#auto').checked&&a.link){
   for(const b of index.get(a.link)||[])if(a.g==='角色卡与立绘'&&['个人聊天','角色卡与立绘'].includes(b.g)||a.g==='单选用户人设'&&b.g==='用户头像')sel.add(b.id)
  }
 }
 function preset(m){
  mode=m;tab='all';q.value='';group='';limit=100;
  sel=new Set(items.filter(a=>m==='daily'?normal(a):m==='history'?normal(a)||['历史备份','缩略图'].includes(a.g):m==='plugins'?['全局扩展','个人扩展',subGroup,'预设与提示词','已拆分设置'].includes(a.g):m==='person'?[people,'用户头像'].includes(a.g):m==='cards'?['角色卡与立绘','个人聊天'].includes(a.g):m==='theme'?['主题美化','背景','界面布局'].includes(a.g):false).map(a=>a.id));
  if(m==='daily'||m==='history'||m==='cards'||m==='none')group='角色卡与立绘';if(m==='plugins')group=subGroup;if(m==='person')group=people;if(m==='theme')group='主题美化';
  msg.textContent=({person:'只选人设和头像。',plugins:'含前端插件、识别到的插件配置和模型预设。浏览器存档、卡内脚本、接口密钥文件需另带。',daily:'按来源勾选常用资料。设置可能含密钥，浏览器存档需另导出。',history:'日常资料加历史和缩略图。密钥及服务端项目仍需单选。',cards:'已选所有角色与一对一聊天。只想带一张卡，请先清空自选。',theme:'已选保存的主题、背景与面板位置。',none:'从左侧或下拉菜单选分类，再勾需要的项目。'})[m];draw()
 }
 function change(batch,on){
  const old=items.some(a=>whole(a)&&has(a)),before=sel.size;
  if(on&&batch.some(a=>part(a))&&old&&!confirm('单选会取消整份设置，未选的人设、正则和插件配置不会随整份设置带走。继续？')){draw(true);return}
  if(on&&batch.some(a=>a.g===scripts)&&items.some(a=>helper(a)&&has(a))&&!confirm('改为只带选中的脚本？整组酒馆助手设置将取消。')){draw(true);return}
  batch.forEach(a=>choose(a,on));mode='';
  msg.textContent=old&&!items.some(a=>whole(a)&&has(a))&&on?'已切换为单独导出，整份设置已取消。':on&&batch.some(whole)?'整份设置含插件资料、人设与正则，恢复时可能覆盖原设置。':on?'新增 '+(sel.size-before)+' 项，含联选项。可点「已选」复核。':'取消本项会保留此前联选的其他资料。';
  draw(true)
 }
 function draw(keep=false){
  const y=keep?list.scrollTop:0,ny=$('nav').scrollTop;
  const term=q.value.toLowerCase().trim(),chosen=items.filter(has),full=chosen.some(whole);
  const covered=a=>full&&part(a)||a.g===scripts&&chosen.some(helper);
  const visible=items.filter(a=>(tab==='all'||tab==='yes'&&(has(a)||covered(a))||tab==='no'&&!has(a)&&!covered(a))&&a.search.includes(term));
  const map=new Map();for(const a of visible){if(!map.has(a.g))map.set(a.g,[]);map.get(a.g).push(a)}
  if(!map.has(group))group=map.keys().next().value||'';
  $('nav').replaceChildren();menu.replaceChildren();list.replaceChildren();
  for(const [g,arr] of map){
   const num=covered(arr[0])?'已包含':arr.filter(has).length+'/'+arr.length;
   const btn=el('button',title(g));btn.append(el('small',num));btn.classList.toggle('on',g===group);
   btn.onclick=()=>{group=g;limit=100;draw()};$('nav').append(btn);
   const opt=el('option',title(g)+'  '+num);opt.value=g;menu.append(opt)
  }
  menu.value=group;menu.hidden=!group;menu.style.display=group?'':'none';$('nav').scrollTop=ny;
  rows=map.get(group)||[];
  all('[data-tab]').forEach(b=>b.classList.toggle('on',tab===b.dataset.tab));
  all('[data-p]').forEach(b=>b.classList.toggle('on',mode===b.dataset.p));
  $('strong').textContent='已选 '+chosen.length+' 项  ·  '+totals(payload());
  go.disabled=busy||!chosen.length;$('#rescan').disabled=busy;
  $('#actions').hidden=!rows.length;
  $('h2').textContent=group?title(group)+' · '+size(rows.reduce((n,a)=>n+a.size+(a.avatar?.size||0),0)):tab==='why'?'备份范围与跳过原因':busy?'正在扫描…':'没有符合条件的资料';
  $('aside p').textContent=group?(tips[group]?.[1]||'')+(term?'  批量操作仅影响本组搜索结果。':''):tab==='why'?'保留 data/default-user 原路径。选项数量与实际文件数可能不同。':'';
  if(tab==='why'){
   const note=t=>{const n=el('div',t);n.className='note';list.append(n)};
   note('空目录会写入 ZIP。当前选中 '+chosen.filter(a=>a.g==='空文件夹').length+' 个。');
   if(full)note('可单选的插件配置、人设与全局正则已包含在整份设置里，无需重复勾选。');
   for(const g of new Set(items.filter(a=>!has(a)&&!covered(a)).map(a=>a.g))){
    const omitted=items.filter(a=>a.g===g&&!has(a));note('未选 · '+title(g)+'　'+omitted.length+' 项 / '+totals(omitted)+'　'+(tips[g]?.[1]||''))
   }
   note('自动排除 '+skipped.length+' 条路径。浏览器存储和其他账号不在扫描范围内。');
   for(const p of skipped)if(p.toLowerCase().includes(term))note((p.endsWith('/.git')?'版本记录，更新插件时可能需重装':p.endsWith('/luna-pack')||p==='plugins/luna-pack.mjs'?'备份工具自身':/secrets\.json|\.env/i.test(p)?'额外的敏感文件':'链接、特殊文件或不兼容路径')+' · '+p)
  }
  faces.reset();
  for(const a of rows.slice(0,limit)){
   const wrap=el('div'),l=el('label'),c=el('input'),s=el('span');c.type='checkbox';c.checked=has(a);wrap.className='row';l.className='pick';
   const name=Object.hasOwn(names,a.n)&&!part(a)&&!['个人扩展','全局扩展'].includes(a.g)?names[a.n]:a.n;
   const match=a.display&&items.find(x=>x.g===subGroup&&x.plugin&&x.plugin.toLowerCase()===a.n.toLowerCase());
   let face;
   if(a.g===people){
    wrap.classList.add('person');face=el('span',a.personName?.slice(0,1)||'◌');face.className='face';
    const line=el('small',a.bio||'暂无简介');line.className='bio';
    s.append(el('b',a.personName),line);
    if(!a.avatar){const m=el('small','未找到头像 · 保留文字人设');m.className='missing';s.append(m)}
    if(covered(a))s.append(el('small','已随整份设置包含'))
   }else if(a.g===scripts){
    const tag=el('small',[a.legacy?'旧版存档':'全局脚本',a.folder,a.status,covered(a)?'已包含':''].filter(Boolean).join(' · '));
    tag.className=a.status==='已开启'?'flag':'inactive';s.append(el('b',a.scriptName),tag)
   }else s.append(el('b',a.display||name),el('small',(part(a)&&full?'整份设置已包含 · ':a.risk?'额外项目 · ':'')+a.location+(a.count>1?' · '+a.count+' 个文件':'')));
   if(match)s.append(el('small',full||has(match)?'✓ 已含关联配置':'另有配置可选 · '+match.n));
   if(a.g===subGroup)s.append(el('small',a.plugin?'关联插件　'+a.plugin:'整组恢复'));
   c.onchange=()=>change([a],c.checked);l.append(c);if(face)l.append(face);l.append(s,el('em',a.g==='空文件夹'?'空目录':size(a.size+(a.avatar?.size||0))));wrap.append(l);
   const see=el('button',a.g===people?'详情':a.g===scripts?'说明':a.g==='角色卡与立绘'&&!a.n.endsWith('/')&&/\.(png|json)$/i.test(a.n)?'开场白':a.preview||a.summary&&a.plugin==='JS-Slash-Runner'?'预览':'说明');see.onclick=()=>preview(root,a);see.className='see';wrap.append(see);list.append(wrap);if(face)faces.watch(face,a.avatar)
  }
  if(rows.length>limit){const more=el('button','继续显示 · 还有 '+(rows.length-limit)+' 项');more.className='more';more.onclick=()=>{limit+=100;draw(true)};list.append(more)}
  list.scrollTop=y
 }
 menu.onchange=()=>{group=menu.value;limit=100;draw()};
 $('#add').onclick=()=>change(rows,true);$('#remove').onclick=()=>change(rows,false);
 all('[data-p]').forEach(b=>b.onclick=()=>preset(b.dataset.p));
 all('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;limit=100;q.value='';draw()});
 q.oninput=()=>{limit=100;group='';if(tab==='why')tab='all';draw()};
 async function refresh(){
  busy=true;items=[];skipped=[];sel.clear();index.clear();msg.textContent='正在清点文件，请稍等…';draw();
  const controller=new AbortController();pending=controller;
  const timer=setTimeout(()=>controller.abort(),90000);
  const panel=$('#notice'),article=$('article');
  article.classList.add('waiting');panel.hidden=false;$('#help').hidden=true;
  $('#reason').textContent='正在读取当前酒馆…';
  const address=location.port?'端口 '+location.port:'当前连接';
  $('#hint').textContent=address+' · 大型酒馆可能需要一些时间。';
  try{const r=await currentFiles(controller.signal);if(!d.open)return;items=r.items;skipped=r.skipped;
   const avatars=new Map(items.filter(a=>a.g==='用户头像').map(a=>[a.n,a]));
   for(const a of items)if(a.g===people){
    a.avatar=avatars.get(a.link);if(a.avatar)a.avatar.paired=true
   }
   items=items.filter(a=>!a.paired);
   const order=Object.keys(tips);
   items.sort((a,b)=>order.indexOf(a.g)-order.indexOf(b.g)||a.n.localeCompare(b.n,'zh-CN',{numeric:true}));
   for(const a of items){a.search=[a.n,a.personName,a.bio,a.folder,a.scriptName,a.display,a.summary,a.location,a.g,title(a.g),a.plugin].join(' ').toLowerCase();const k=a.g==='用户头像'?a.n:a.link;if(k){if(!index.has(k))index.set(k,[]);index.get(k).push(a)}}
   preset('daily');
   if(offline&&!items.some(whole))msg.textContent='未发现整份设置。请选择所需资料，只有来源包中已有的内容可带走。';
   if(offline&&items.some(a=>a.g==='已拆分设置')&&!items.some(whole)){items.filter(a=>a.g==='已拆分设置').forEach(a=>sel.add(a.id));msg.textContent='已包含原包中的设置片段，请复核后导出。'}
   panel.hidden=true;article.classList.remove('waiting')
  }catch(e){
   $('#reason').textContent='暂时无法读取当前酒馆';
   $('#hint').textContent=address+' · '+(controller.signal.aborted?'读取超过 90 秒，请稍后重试。':e.message);
   $('#help').hidden=false
  }finally{clearTimeout(timer);pending=null;busy=false;if(d.open)draw()}
 }
 $('#rescan').onclick=()=>{if(!sel.size||confirm('重新扫描会恢复日常备份选项，继续吗？'))refresh()};
 go.onclick=async()=>{
  const chosen=payload(),extra=[...new Set(chosen.filter(a=>a.risk||whole(a)||a.g===scripts||a.g===subGroup).map(a=>title(a.g)))];
  if(chosen.some(whole)&&chosen.some(a=>a.g==='已拆分设置')){msg.textContent='请在整份设置和已拆分的配置间二选一。';return}
  if(extra.length&&!confirm('包含 '+extra.join('、')+'。设置或脚本可能包含明文密钥。ZIP 未加密，请仅自己保管。继续？'))return;
  busy=true;draw(true);msg.textContent='正在核对清单…';
  try{
   if(offline){
    await writeZip(chosen.flatMap(a=>a.files),t=>msg.textContent=t);msg.textContent='已生成 ZIP，请检查保存位置。原始文件未修改。';return
   }
   const {token}=await post('prepare',{ids:chosen.map(a=>a.id),confirmed:!!extra.length});
   const a=el('a');a.href=api+'download/'+token;a.download='';d.append(a);a.click();a.remove();msg.textContent='请在浏览器查看下载进度，完成前勿关闭酒馆。ZIP 未加密，请妥善保管。'
  }catch(e){msg.textContent=e.name==="AbortError"?"已取消保存":e.message}finally{busy=false;draw(true)}
 };
 refresh()
}
const transferURL=new URL('./docs/index.html',import.meta.url).href;
async function currentFiles(signal){
 let r;
 try{r=await fetch(api+'list',{method:'POST',headers:getRequestHeaders(),body:'{}',signal})}
 catch(e){if(signal.aborted)throw e;throw Error('无法连接当前酒馆，请确认酒馆仍在运行。')}
 if(r.status===404||r.status===405)throw Error('当前酒馆没有提供月台备份接口（'+r.status+'）。只用 Git 安装前端不会安装这项服务。');
 if(r.status===401||r.status===403)throw Error('酒馆拒绝访问（'+r.status+'）。请在运行酒馆的设备上用本机地址登录默认管理员，刷新后重试。');
 if(!r.ok)throw Error('读取清单失败（'+r.status+'），请检查当前酒馆的服务端日志。');
 const data=await r.json().catch(()=>null);
 if(!Array.isArray(data?.items)||!Array.isArray(data?.skipped))throw Error('未收到月台清单。请确认当前酒馆支持月台服务，且登录仍然有效。');
 return data
}
function openTransfer(){
 const host=el('div'),root=host.attachShadow({mode:'open'});
 document.body.append(host);
 root.innerHTML=`<style>
 dialog{margin:auto;width:min(1040px,97vw);height:94vh;height:94dvh;padding:0;border:0;border-radius:18px;background:#edf1eb;color:#193e35;overflow:hidden;font:14px/1.5 system-ui,sans-serif}
 dialog[open]{display:flex;flex-direction:column}dialog::backdrop{background:#10241fcc}
 nav{display:flex;align-items:center;gap:8px;padding:10px 12px;background:#fffdf7}
 b{flex:1}button,a{font:inherit;cursor:pointer;padding:7px 10px;border-radius:9px;color:inherit;border:1px solid #b6cfc2;background:white;text-decoration:none}
 iframe{width:100%;border:0;flex:1;min-height:0}
 </style><dialog aria-label="跨酒馆搬家"><nav><b>跨酒馆搬家</b><a target="_blank" rel="noopener noreferrer">独立打开</a><button>关闭</button></nav><iframe title="月台 · 离线迁移"></iframe></dialog>`;
 const d=root.querySelector('dialog');
 root.querySelector('a').href=transferURL;root.querySelector('iframe').src=transferURL;
 root.querySelector('button').onclick=()=>d.close();d.onclose=()=>host.remove();d.showModal()
}
jQuery(()=>{
 const parent=document.querySelector('#extensions_settings')||document.querySelector('#extensions_settings2');
 if(!parent||document.getElementById('luna-pack-launch'))return;
 const host=el('div');host.id='luna-pack-launch';
 const root=host.attachShadow({mode:'open'});
 root.innerHTML=`<style>
 :host{display:block;width:100%;margin:8px 0 12px}section{padding:12px;border:1px solid #c9d8cf;border-radius:16px;color:#20473e;background:#f8f7ef;font:14px/1.5 system-ui,sans-serif}
 header{display:flex;align-items:center;justify-content:space-between;margin:0 3px 9px;font-weight:650}small{letter-spacing:2px;font:12px Georgia,serif}
 div{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(128px,100%),1fr));gap:8px}
 button{padding:13px 8px;border:1px solid #c4d6c9;text-align:left;border-radius:12px;font:600 15px/1.5 system-ui,sans-serif;background:#e6efe7;color:#174939;cursor:pointer}
 button:first-child{color:#fffdf5;background:#1d5046;border-color:#1d5046}span{display:block;font-size:12px;font-weight:400;margin-top:4px;opacity:.9}
 button:focus-visible{outline:3px solid #d9a758}button:hover{filter:brightness(.94)}
 </style><section><header>月台<small>LUNA PACK　1.6</small></header><div>
 <button type="button" id="backup">备份当前酒馆<span>读取本机资料并打包</span></button>
 <button type="button" id="transfer">跨酒馆搬家<span>筛选或合并已有 ZIP</span></button>
 </div></section>`;
 root.querySelector('#backup').onclick=()=>openPack();
 root.querySelector('#transfer').onclick=openTransfer;
 parent.prepend(host)
});
