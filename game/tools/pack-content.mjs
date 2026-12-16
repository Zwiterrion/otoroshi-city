#!/usr/bin/env node
// Assemble content/ en content.gen.js (objet unique importable par le navigateur). Échoue si le contenu est invalide.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { validateDir } from './validate.mjs'
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const eco = process.env.ECO || '/home/claude/eco'
const r = validateDir(path.join(ROOT, 'content'), { eco: fs.existsSync(path.join(eco, 'otoroshi')) ? eco : null })
const errs = r.errors.filter(e => !(!fs.existsSync(path.join(eco, 'otoroshi')) && /non vérifiable/.test(e)))
if (errs.length) { console.error(errs.join('\n')); process.exit(1) }
fs.writeFileSync(path.join(ROOT, 'content.gen.js'), '// généré par tools/pack-content.mjs, ne pas modifier\nexport default ' + JSON.stringify(r.content) + '\n')
console.log('content.gen.js écrit')
