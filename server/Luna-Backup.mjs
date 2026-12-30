import {scan,pack} from './plugins/luna-pack.mjs';
import {createWriteStream,existsSync} from 'node:fs';
import {rename} from 'node:fs/promises';
import {finished} from 'node:stream/promises';
if(!existsSync('server.js')||!existsSync('data/default-user/settings.json'))throw Error('请放在已有资料的默认酒馆根目录运行');
const {items,skipped}=await scan('data/default-user');
console.log('注意：设置可能包含 API 凭据。浏览器快照请在扩展里单独导出。');
const withHistory=process.argv.includes('--history');
const files=items.filter(a=>(!a.risk||withHistory&&['历史备份','缩略图'].includes(a.g))&&!a.g.startsWith('单选')).flatMap(a=>a.files);
console.log('月台 1.5  /  '+(withHistory?'保留历史和缩略图':'日常备份')+'  ·  路径 data/default-user');
for(const a of items.filter(a=>a.risk&&!files.includes(a.files[0])))console.log('未选  '+a.g+' · '+a.n+' ('+a.files.length+' 项)');
console.log('保留空目录 '+files.filter(f=>f.directory).length+' 个。自动跳过 .git、工具本身、链接和额外的密钥文件。');
for(const p of skipped)console.log('跳过  '+p);
const name='Luna-'+new Date().toISOString().replace(/[:.]/g,'-')+'.zip';
console.log('备份 '+files.length+' 项，略过 '+skipped.length+' 个路径。请勿编辑资料。');
const out=createWriteStream(name+'.partial',{flags:'wx',mode:0o600});
const done=finished(out);done.catch(()=>{});
try{await pack(files,out);await done;await rename(name+'.partial',name);console.log('已完成，私密文件请妥善保管：'+name)}
catch(e){out.destroy();console.error('备份失败，勿使用 partial 文件。',e);process.exitCode=1}