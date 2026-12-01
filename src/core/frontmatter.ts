export function parseFrontmatter(text:string):{name:string;description:string}{
  const result={name:'',description:''}; const match=text.replace(/^\uFEFF/,'').match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);if(!match)return result;
  const lines=match[1].split(/\r?\n/);
  for(let i=0;i<lines.length;i++){const m=lines[i].match(/^(name|description):\s*(.*)$/);if(!m)continue;let value=m[2].trim();
    if(/^[>|][-+]?\s*$/.test(value)){const block:string[]=[];const folded=value[0]==='>';while(i+1<lines.length&&(/^[ \t]/.test(lines[i+1])||!lines[i+1].trim()))block.push(lines[++i]);const indent=Math.min(...block.filter(s=>s.trim()).map(s=>s.match(/^\s*/)![0].length));value=block.map(s=>s.slice(Number.isFinite(indent)?indent:0)).join(folded?' ':'\n').trim();}
    else if(value.startsWith('"')&&value.endsWith('"')){try{value=JSON.parse(value)}catch{value=value.slice(1,-1)}}
    else if(value.startsWith("'")&&value.endsWith("'"))value=value.slice(1,-1).replace(/''/g,"'");
    else value=value.replace(/\s+#.*$/,'').trim();
    result[m[1] as keyof typeof result]=value;
  }return result;
}
