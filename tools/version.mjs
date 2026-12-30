// Sets package.json to the published version (origin/main) plus one patch, so a failed or repeated publish never skips a number.
// V=1.2.3 bash tools/publish.sh "message" picks a number by hand.
import{execFileSync}from'node:child_process';import{readFileSync,writeFileSync}from'node:fs';
const live=JSON.parse(execFileSync('git',['show','origin/main:package.json'],{encoding:'utf8'})).version;const[a,b,c]=live.split('.').map(Number);const v=process.argv[2]||`${a}.${b}.${c+1}`;
if(!/^\d+\.\d+\.\d+$/.test(v))throw Error('version: '+v);for(const f of['package.json','package-lock.json']){let s=readFileSync(f,'utf8'),n=f==='package.json'?1:2;s=s.replace(/"version": "[^"]*"/g,m=>n-->0?`"version": "${v}"`:m);writeFileSync(f,s)}console.log(live,'->',v);
