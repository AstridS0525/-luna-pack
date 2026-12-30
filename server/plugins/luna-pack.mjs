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

import fs from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
const userDir='data/default-user/';
import {createDeflateRaw} from 'node:zlib';
import {Readable} from 'node:stream';
export const info={id:'luna-pack',name:'Luna Pack',description:'本地单用户酒馆迁移'};
const labels={'characters':'角色卡与立绘','chats':'个人聊天','groups':'群组','group chats':'群聊记录','worlds':'世界书','User Avatars':'用户头像','backgrounds':'背景','themes':'主题美化','movingUI':'界面布局','QuickReplies':'快速回复','extensions':'个人扩展','user':'图片、附件与工作流','vectors':'向量库','assets':'素材','backups':'历史备份','thumbnails':'缩略图','settings.json':'整份设置（含插件配置）','secrets.json':'API 密钥'};
const base='public/scripts/extensions/third-party';
const hash=x=>createHash('sha256').update(x).digest('hex');
export async function scan(root){
 const items=new Map(), skipped=[];
 function add(g,n,f,risk=false,link=''){
  const id=hash(g+'\0'+n);
  if(!items.has(id))items.set(id,{id,g,n,risk,link,size:0,files:[]});
  const a=items.get(id);if(f.path.startsWith('user/'))f.path=userDir+f.path.slice(5);a.files.push(f);a.size+=f.size;
 }
 async function walk(dir,prefix=''){
  const st=await fs.lstat(dir).catch(e=>{if(e.code!=='ENOENT')throw e});
  if(!st)return;
  if(st.isSymbolicLink()){skipped.push(prefix);return}
  if(st.isDirectory()){
   const names=await fs.readdir(dir);
   if(!names.length&&prefix.startsWith('user/')){
    add('空文件夹',prefix.slice(5),{path:prefix+'/',size:0,data:Buffer.alloc(0),directory:true},/^user\/(backups|thumbnails)(\/|$)/.test(prefix));
   }
   for(const name of names){
    const rel=prefix?prefix+'/'+name:name;
    if(name.toLowerCase()==='.git'||name.includes('\\')||rel==='plugins/luna-pack.mjs'||[base+'/luna-pack',base+'/-luna-pack','user/extensions/luna-pack','user/extensions/-luna-pack'].includes(rel.toLowerCase())){skipped.push(rel);continue}
    await walk(path.join(dir,name),rel)
   }
   return
  }
  if(!st.isFile()){skipped.push(prefix);return}
  if(/(^|\/)(secrets\.json|\.env(?:\..*)?)$/i.test(prefix)&&prefix!=='user/secrets.json'){skipped.push(prefix);return}
  const f={path:prefix,src:dir,size:st.size,mtime:st.mtimeMs};
  if(prefix.startsWith(base+'/'))return add('全局扩展',prefix.slice(base.length+1).split('/')[0],f);
  if(prefix.startsWith('plugins/'))return add('服务端插件',prefix.split('/')[1],f,true);
  if(prefix==='config.yaml')return add('服务器配置','config.yaml',f,true);
  const [top,...rest]=prefix.slice(5).split('/'), sub=rest.join('/');
  const group=Object.hasOwn(labels,top)?labels[top]:/ Settings$|^(instruct|context|sysprompt|reasoning)$/.test(top)?'预设与提示词':'其他用户资料';
  const link=top==='characters'?(rest.length>1?rest[0]:path.parse(rest[0]||'').name):top==='chats'?rest[0]:'';
  add(group,['backups','thumbnails'].includes(top)?top:top==='extensions'?rest[0]:top==='characters'&&rest.length>1?rest[0]+'/':group==='其他用户资料'||group==='预设与提示词'?prefix.slice(5):sub||top,f,/^(secrets\.json|backups|thumbnails)$/i.test(top)||/^\.env/i.test(top),link);
  if(top!=='settings.json'||sub)return;
  const s=JSON.parse((await fs.readFile(dir,'utf8')).replace(/^\uFEFF/,''));
  fragments(s,(g,n,part,link='',plugin='')=>{
   const data=Buffer.from(JSON.stringify(part));
   add(g,n,{path:'parts/'+hash(g+n)+'.json',data,size:data.length},false,link);
   Object.assign(items.get(hash(g+'\0'+n)),{plugin,summary:partSummary(part),...partInfo(part)})
  })
 }
 for(const [d,p] of [[root,'user'],[base,base],['plugins','plugins'],['config.yaml','config.yaml']])await walk(path.resolve(d),p);
 for(const a of items.values()){
  if(['个人扩展','全局扩展','服务端插件'].includes(a.g)){
   const mf=a.files.find(f=>f.path.endsWith('/'+a.n+'/manifest.json')&&f.size<512000);
   let m;try{if(mf)m=JSON.parse((await fs.readFile(mf.src,'utf8')).replace(/^\uFEFF/,''))}catch{}
   pluginLabel(a,m)
  }
 }
 return {items:[...items.values()],skipped:skipped.map(p=>p.replace(/^user\//,userDir))}
}
// Stream ZIP64 with UTF-8 names and per-entry data descriptors.
const table=Array.from({length:256},(_,v)=>{for(let i=0;i<8;i++)v=(v>>>1)^((v&1)?0xedb88320:0);return v});
const u16=n=>{const b=Buffer.alloc(2);b.writeUInt16LE(n);return b};
const u32=n=>{const b=Buffer.alloc(4);b.writeUInt32LE(n>>>0);return b};
const u64=n=>{const b=Buffer.alloc(8);b.writeBigUInt64LE(BigInt(n));return b};
export async function pack(files,out){
 let pos=0;const central=[], manifest=[];
 async function write(b){if(out.destroyed)throw Error('连接断开');pos+=b.length;if(!out.write(b))await new Promise((resolve,reject)=>{
 const clean=()=>{out.off('close',stop);out.off('drain',ready);out.off('error',stop)};
 function stop(){clean();reject(Error('连接中断'))}
 function ready(){clean();resolve()}
 out.once('close',stop);out.once('error',stop);out.once('drain',ready)
})}
 const cat=(...x)=>Buffer.concat(x);
 async function entry(f){
  const start=pos,name=Buffer.from(f.path),d=new Date(f.mtime||Date.now());
  const common=cat(u16(45),u16(0x808),u16(f.directory?0:8),u16(d.getHours()*2048+d.getMinutes()*32+(d.getSeconds()>>1)),u16((Math.max(1980,d.getFullYear())-1980)*512+(d.getMonth()+1)*32+d.getDate()));
  await write(cat(u32(0x04034b50),common,u32(0),u32(-1),u32(-1),u16(name.length),u16(20),name,u16(1),u16(16),u64(f.size),u64(0)));
  let crc=-1,size=0;const h=createHash('sha256'),at=pos;
  async function* source(){
   for await(const chunk of f.data?[f.data]:createReadStream(f.src)){
    size+=chunk.length;h.update(chunk);
    for(const v of chunk)crc=table[(crc^v)&255]^(crc>>>8);
    yield chunk;
   }
  }
  if(!f.directory){const input=Readable.from(source()),z=createDeflateRaw({level:3});
  input.on('error',e=>z.destroy(e));input.pipe(z);
  try{for await(const b of z)await write(b)}finally{input.destroy()}}
  if(size!==f.size||(!f.data&&(await fs.lstat(f.src)).mtimeMs!==f.mtime))throw Error('文件发生变化，请重试');
  const compressed=pos-at;crc=~crc;
  await write(cat(u32(0x08074b50),u32(crc),u64(compressed),u64(size)));
  central.push(cat(u32(0x02014b50),u16(45),common,u32(crc),u32(-1),u32(-1),u16(name.length),u16(28),Buffer.alloc(6),u32(f.directory?16:0),u32(-1),name,u16(1),u16(24),u64(size),u64(compressed),u64(start)));
  manifest.push(f.directory?{path:f.path,directory:true}:{path:f.path,size,sha256:h.digest('hex')})
 }
 for(const f of files)await entry(f);
 const data=Buffer.from(JSON.stringify({format:2,created:new Date(),files:manifest},null,2));
 await entry({path:'luna.json',data,size:data.length});
 const offset=pos,n=central.length;
 for(const b of central)await write(b);
 const end=pos;
 await write(cat(u32(0x06064b50),u64(44),u16(45),u16(45),Buffer.alloc(8),u64(n),u64(n),u64(end-offset),u64(offset),u32(0x07064b50),u32(0),u64(end),u32(1),u32(0x06054b50),u32(0),u16(65535),u16(65535),u32(-1),u32(-1),u16(0)));
 out.end()
}
export async function init(router){
 const tickets=new Map(), previews=new Map();
 router.use((req,res,next)=>{
  res.set('Cache-Control','no-store');
  if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)||!['localhost','127.0.0.1','127.0.0.2','[::1]'].includes(req.hostname)||req.headers['x-forwarded-for']||req.user?.profile?.admin!==true||req.user.profile.handle!=='default-user'||!req.user.directories?.root)return res.status(403).send('仅限本机默认管理员，请用 localhost 访问');
  next()
 });
 router.post('/status',(req,res)=>res.json({id:'luna-pack',version:'1.5.0'}));
 router.post('/preview',async(req,res)=>{
  try{
   const f=previews.get(req.body.id);
   if(!f)return res.status(404).send('请重新扫描');
   const picture=imageRE.test(f.path);
   if(picture&&f.size>32*1024*1024)return res.status(413).send('图片大于 32 MB');
   let data=f.data;
   if(!data){
    const root=await fs.realpath(req.user.directories.root),file=await fs.realpath(f.src);
    if(!file.startsWith(root+path.sep))throw Error();
    const h=await fs.open(file,'r');
    try{const buf=Buffer.alloc(Math.min(f.size,picture?33554432:98304));const r=await h.read(buf,0,buf.length,0);data=buf.subarray(0,r.bytesRead)}finally{await h.close()}
   }
   res.set('X-Content-Type-Options','nosniff').type('application/octet-stream').send(picture?data:Buffer.from(scrub(data.toString('utf8').slice(0,70000))))
  }catch{res.status(400).send('无法读取此项')}
 });
 router.post('/list',async(req,res)=>{
  try{const {items,skipped}=await scan(req.user.directories.root);
   previews.clear();
   for(const a of items)if(allowedPreview(a)){
    const f=a.files.find(f=>imageRE.test(f.path))||a.files[0];
    if(f.path.match(/\.(png|jpe?g|webp|gif|avif|bmp|jsonl?|txt|md|css|ya?ml)$/i)){previews.set(a.id,f);a.preview=f.path}
   }
   res.json({items:items.map(({files,...a})=>({...a,count:files.length,location:files[0].path.startsWith('parts/')?'settings.json':files.length===1?files[0].path:files[0].path.split('/').slice(0,a.g==='全局扩展'?5:a.g==='服务端插件'?2:a.g==='个人扩展'?4:3).join('/')})),skipped})}
  catch(e){res.status(500).send('扫描失败：'+e.message)}
 });
 router.post('/prepare',async(req,res)=>{
  try{
   const {items}=await scan(req.user.directories.root), ids=new Set(req.body.ids);
   const chosen=items.filter(a=>ids.has(a.id));
   if(!chosen.length||chosen.length!==ids.size)throw Error('列表已变化，请重新扫描');
   if(chosen.some(a=>a.g===wholeGroup)&&chosen.some(a=>a.g.startsWith('单选')))throw Error('整份设置和单独片段不可重复选择');
   if(chosen.some(a=>a.g===scripts)&&chosen.some(a=>a.plugin==='JS-Slash-Runner'))throw Error('请在单个脚本和整组酒馆助手资料中二选一');
   if(chosen.some(a=>a.risk||a.g===scripts||a.g===subGroup||a.g===wholeGroup)&&!req.body.confirmed)throw Error('需要确认额外项目');
   if(tickets.size>=6)throw Error('请稍后再试');const token=randomUUID();tickets.set(token,chosen.flatMap(a=>a.files));
   setTimeout(()=>tickets.delete(token),60000).unref();res.json({token})
  }catch(e){res.status(400).send(e.message)}
 });
 router.get('/download/:token',async(req,res)=>{
  const files=tickets.get(req.params.token);tickets.delete(req.params.token);
  if(!files)return res.sendStatus(410);
  res.attachment('Luna-'+new Date().toISOString().replace(/[:.]/g,'-')+'.zip');
  try{await pack(files,res)}catch(e){console.error('Luna Pack',e);res.destroy()}
 })
}