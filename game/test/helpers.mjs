import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { validateDir } from '../tools/validate.mjs'
export const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
export const CONTENT = path.join(ROOT, 'content')
export const ECO = process.env.ECO || '/home/claude/eco'
export function loadContent() { const r = validateDir(CONTENT, { eco: ECO }); if (r.errors.length) throw new Error(r.errors.join('\n')); return r.content }
// Bot de référence : suit le guide du tutoriel comme un joueur attentif.
export function bot(sim, opts = {}) {
  const log = []
  sim.on('*', e => { if (['exit', 'ghost', 'breach', 'unlock', 'install', 'mode', 'end', 'overflow', 'wave'].includes(e.type)) log.push(e) })
  const act = () => {
    const S = sim.state
    if (S.t >= (opts.quotaAt ?? 30)) sim.setMode('cles.quota', 'block')
    if (S.unlocked.includes('waf') && !S.installed.waf) sim.install('waf')
    if (S.installed.waf && S.modes['waf.owasp'] === 'observe' && S.counts.ghosts + S.totals.ghosts > 0) sim.setMode('waf.owasp', 'block')
    if (opts.nodes && S.nodes < S.nodes_start + opts.nodes && S.budget >= 8 + (S.installed.waf ? 0 : 0)) sim.addNode()
  }
  const run = (seconds, dt = 0.5) => { for (let t = 0; t < seconds && ['running', 'free'].includes(sim.state.status); t += dt) { act(); sim.tick(dt) } }
  return { log, run }
}
