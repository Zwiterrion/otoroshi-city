/* Validation hors navigateur : node tools/validate-exits.mjs
   Vérifie chaque recette de xdata/*.json (verbes fermés, 2,0 s, 10 steps, burst 40, calm), xdata/threats.json (références croisées, source, tirets longs). */
import {readFileSync,readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
import {validateExit,validateThreats} from '../exits-schema.js';
const root=join(dirname(fileURLToPath(import.meta.url)),'..','xdata');
const files=readdirSync(root).filter(f=>f.endsWith('.json')&&f!=='threats.json').sort();
const exits=files.map(f=>JSON.parse(readFileSync(join(root,f),'utf8')));
let errs=[];
exits.forEach((r,i)=>{const e=validateExit(r);if(r.id+'.json'!==files[i])e.push(files[i]+' : le nom de fichier doit être id.json');errs.push(...e)});
const threats=JSON.parse(readFileSync(join(root,'threats.json'),'utf8'));
errs.push(...validateThreats(threats,exits.map(r=>r.id)));
const used=new Set(threats.map(t=>t.exit));exits.forEach(r=>{if(!used.has(r.id))errs.push(r.id+' : aucune menace ne l’utilise')});
console.log(exits.length+' recettes, '+threats.length+' menaces, '+errs.length+' erreur(s)');
errs.forEach(e=>console.log(' - '+e));process.exit(errs.length?1:0);
