import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
export function paths(root = process.env.ALL_SKILL_HOME || path.join(os.homedir(), '.all-skill')) {
  root=path.resolve(root);
  return {root,skills:path.join(root,'skills'),data:path.join(root,'data'),db:path.join(root,'data','all-skill.db'),backups:path.join(root,'data','backups'),bin:path.join(root,'bin'),cache:path.join(root,'cache')};
}
export function validId(id:string) {if(!id || id.startsWith('.') || /[<>:"/\\|?*\x00-\x1f]/.test(id) || /[. ]$/.test(id) || /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(id)) throw new Error('无效名称：'+id); return id;}
export function childPath(parent:string,id:string) {return path.join(parent,validId(id));}
export function assertNoLinks(dir:string) {if(fs.lstatSync(dir).isSymbolicLink()) throw new Error('技能目录不支持符号链接：'+dir); for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,entry.name);if(entry.isSymbolicLink())throw new Error('技能不支持符号链接：'+p);if(entry.isDirectory())assertNoLinks(p);}}
export function skillDirs(dir:string) {if(!fs.existsSync(dir))return [];return fs.readdirSync(dir,{withFileTypes:true}).filter(e=>e.isDirectory()&&!e.name.startsWith('.')&&fs.existsSync(path.join(dir,e.name,'SKILL.md'))).map(e=>e.name);}
export function overlaps(a:string,b:string) {const x=path.resolve(a),y=path.resolve(b);const within=(p:string,q:string)=>{const rel=path.relative(p,q);return rel===''||(!rel.startsWith('..'+path.sep)&&rel!=='..'&&!path.isAbsolute(rel));};return within(x,y)||within(y,x);}
