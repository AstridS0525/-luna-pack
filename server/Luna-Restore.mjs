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

import fs from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {createInterface} from 'node:readline/promises';
import {fileURLToPath} from 'node:url';
const root=path.dirname(fileURLToPath(import.meta.url));
const rl=createInterface({input:process.stdin,output:process.stdout});
const lines=rl[Symbol.asyncIterator]();
async function ask(msg){process.stdout.write(msg);return (await lines.next()).value||''}
const stat=p=>fs.lstat(p).catch(e=>{if(e.code!=='ENOENT')throw e});
async function safe(base,rel){
 let p=base;
 for(const s of rel.split('/')){
  if(!s||s==='.'||/[\\:\x00-\x1f]|[. ]$|^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(s))throw Error('路径不适用 '+rel);
  p=path.join(p,s);
  if((await stat(p))?.isSymbolicLink())throw Error('发现链接 '+p)
 }
 return p
}
async function digest(p){const h=createHash('sha256');for await(const b of createReadStream(p))h.update(b);return h.digest('hex')}
function restoreScript(settings,part){
 const {legacy,value,parents=[]}=part;
 const v=legacy?value.value:value;
 if(!v||typeof v.name!=='string'||typeof v.content!=='string'||!Array.isArray(parents))throw Error('脚本片段无效');
 const ext=settings.extension_settings??={};
 const owner=ext[legacy?'TavernHelper':'tavern_helper']??={};
 const script=owner.script??={};
 let list=script[legacy?'scriptsRepository':'scripts']??=[];
 const inner=x=>legacy?x.value:x;
 function existing(nodes){
  return nodes.some(x=>{
   const item=inner(x);if(!item)return false;
   if(Array.isArray(item.scripts))return existing(item.scripts);
   return v.id?item.id===v.id:item.name===v.name&&item.content===v.content
  })
 }
 if(existing(list))return false;
 for(const parent of parents){
  let dir=list.map(inner).find(x=>x&&Array.isArray(x.scripts)&&(parent.id?x.id===parent.id:x.name===parent.name));
  if(!dir){
   dir={...parent,type:'folder',scripts:[]};
   list.push(legacy?{type:'folder',value:dir}:dir)
  }
  list=dir.scripts
 }
 v.enabled=false;
 list.push(value);return true
}
async function run(){
 if(!await stat(path.join(root,'server.js'))||!await stat(path.join(root,'data/default-user/settings.json')))throw Error('请放在新酒馆根目录，并先启动一次新酒馆再关闭。仅支持默认数据目录。');
 console.log('请关闭新酒馆。只使用本人可信的备份，插件可能执行代码。');
 const arg=process.argv[2]||await ask('将解压后的 luna.json 拖入窗口，按回车：');
 if(!arg.trim())return;
 let dir=path.resolve(arg.trim().replace(/^"|"$/g,''));
 if((await stat(dir))?.isFile())dir=path.dirname(dir);
 const m=JSON.parse(await fs.readFile(await safe(dir,'luna.json'),'utf8'));
 if(![1,2].includes(m.format)||!Array.isArray(m.files))throw Error('清单格式错误');
 const jobs=[],parts=[],seen=new Set();
 async function queue(rel,source,data,sha){
  const dest=await safe(root,rel),key=dest.toLowerCase();
  if(seen.has(key))throw Error('重复文件 '+rel);seen.add(key);
  const old=await stat(dest);
  if(old&&!old.isFile())throw Error('目标不是普通文件 '+rel);
  if(old&&sha&&await digest(dest)===sha)return;
  jobs.push({rel,dest,old,source,data,sha})
 }
 for(const f of m.files){
  const p=f.path;
  if(m.format===2&&f.directory===true){
   if(!p.startsWith('data/default-user/')||!p.endsWith('/'))throw Error('无效目录');
   const rel=p.slice(0,-1),dest=await safe(root,rel),st=await stat(dest);
   if(st&&!st.isDirectory())throw Error('目标存在同名文件 '+rel);
   if(!st)jobs.push({rel,dest,directory:true});
   continue
  }
  const src=await safe(dir,p);
  if(await digest(src)!==f.sha256)throw Error('文件校验失败 '+p);
  if(p==='config.yaml'){console.log('配置仅供手动对照，不自动覆盖。');continue}
  if(p.startsWith('parts/')){parts.push(JSON.parse(await fs.readFile(src,'utf8')));continue}
  if(!/^(user\/|data\/default-user\/|plugins\/|public\/scripts\/extensions\/third-party\/)/.test(p))throw Error('不支持 '+p);
  await queue(p.replace(/^user\//,'data/default-user/'),src,null,f.sha256)
 }
 const rel='data/default-user/settings.json';
 if(parts.length){
  const s=JSON.parse((await fs.readFile(await safe(root,rel),'utf8')).replace(/^\uFEFF/,''));
  const individual=parts.filter(x=>x.key==='helperScript');
  if(individual.length){
   if(parts.some(x=>x.key==='extension'&&(x.value?.TavernHelper||x.value?.tavern_helper)))throw Error('不能同时恢复单条脚本和整组助手配置');
   let added=0;
   for(const x of individual)if(restoreScript(s,x))added++;
   console.log('已准备新增 '+added+' 个全局脚本（默认关闭），跳过重复 '+(individual.length-added)+' 个。写入设置请选 2。')
  }
  for(const {key,i,value,description,regexKey} of parts){
   if(key==='helperScript')continue;
   if(key==='extension'){
    const allowed=new Set(stores.flatMap(row=>row[2]));
    for(const [k,v] of Object.entries(value)){
     if(!allowed.has(k))throw Error('未知插件字段 '+k);
     (s.extension_settings??={})[k]=v
    }
    continue
   }
   if(key==='regex'){
    const ext=s.extension_settings??={};
    const target=Array.isArray(ext.regex)?'regex':Array.isArray(ext.regex_scripts)?'regex_scripts':regexKey==='regex_scripts'?'regex_scripts':'regex';
    const a=ext[target]??=[];
    const j=a.findIndex(x=>value.id?x.id===value.id:x.scriptName===value.scriptName);
    if(j<0)a.push(value);else a[j]=value;
   }else if(key==='persona'&&typeof i==='string'&&!['__proto__','constructor','prototype'].includes(i)){
    const u=s.power_user??={};(u.personas??={})[i]=value;
    if(description!==undefined)(u.persona_descriptions??={})[i]=description;
   }else throw Error('未知设置片段')
  }
  await queue(rel,null,JSON.stringify(s,null,4))
 }
 console.log('校验通过，共 '+m.files.length+' 项。需写入 '+jobs.length+' 项（含空目录），其中同名不同内容 '+jobs.filter(j=>j.old).length+' 个。');
 if(!jobs.length)return;
 for(const j of jobs.filter(j=>j.old).slice(0,20))console.log('冲突 '+j.rel);
 if(parts.length)console.log('插件数据按整组替换（相同插件现有设置或脚本会被覆盖），人设按头像名、正则优先按 ID 合并到设置。同键替换。跳过冲突将不写入合并设置。');
 if(jobs.some(j=>/^(plugins|public)\/|\/extensions\//.test(j.rel)))console.log('包含可执行扩展，请核对来源。');
 const mode=(await ask('输入 1 仅补缺失，2 备份后覆盖冲突，其他取消：')).trim();
 if(!['1','2'].includes(mode))return;
 const todo=jobs.filter(j=>!j.old||mode==='2');
 if(!todo.length)return console.log('没有需要新增的文件。');
 const backup=path.join(root,'Luna-before-'+Date.now());
 await fs.mkdir(backup,{mode:0o700});
 console.log('原文件与新增清单保存在 '+backup);
 await fs.writeFile(path.join(backup,'added.json'),JSON.stringify(todo.filter(j=>!j.old).map(j=>j.rel),null,2));
 for(const j of todo)if(j.old){
  j.bak=path.join(backup,j.rel);await fs.mkdir(path.dirname(j.bak),{recursive:true});await fs.copyFile(j.dest,j.bak)
 }
 const done=[];
 try{
  for(const j of todo){
   await safe(root,j.rel);if(j.directory){await fs.mkdir(j.dest,{recursive:true});continue}
   await fs.mkdir(path.dirname(j.dest),{recursive:true});
   await safe(root,j.rel);
   if(j.old&&(await stat(j.dest))?.mtimeMs!==j.old.mtimeMs)throw Error('目标已变化 '+j.rel);
   if(!j.old){const handle=await fs.open(j.dest,'wx',0o600);await handle.close()}
   done.push(j);
   if(j.source){await fs.copyFile(j.source,j.dest);if(await digest(j.dest)!==j.sha)throw Error('写入校验失败 '+j.rel)}
   else await fs.writeFile(j.dest,j.data)
  }
 }catch(e){
  for(const j of done.reverse())try{if(j.old)await fs.copyFile(j.bak,j.dest);else await fs.unlink(j.dest)}catch{console.error('需手动恢复 '+j.rel)}
  throw e
 }
 console.log('已写入 '+todo.length+' 项。请启动新酒馆并检查。')
}
try{await run()}catch(e){console.error('未完成：'+e.message);process.exitCode=1}finally{rl.close()}