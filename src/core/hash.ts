import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import {assertNoLinks} from './paths';
export function readSkillFiles(dir:string):Map<string,Buffer> {
  assertNoLinks(dir); const result=new Map<string,Buffer>();
  function walk(current:string){for(const e of fs.readdirSync(current,{withFileTypes:true})){if(['.DS_Store','Thumbs.db'].includes(e.name))continue;const p=path.join(current,e.name);if(e.isDirectory())walk(p);else if(e.isFile())result.set(path.relative(dir,p).split(path.sep).join('/'),fs.readFileSync(p));}}
  walk(dir);return new Map([...result].sort(([a],[b])=>a<b?-1:a>b?1:0));
}
export function computeSkillHash(dirPath:string){const hash=createHash('sha256');for(const [rel,bytes] of readSkillFiles(dirPath))hash.update(rel+'\0').update(bytes);return hash.digest('hex');}
