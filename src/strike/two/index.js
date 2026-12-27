// ดัดแปลงจาก Nightglass Afterstrike © 2026 Kevin Ngo (MIT) https://github.com/kevintngo/nightglass-afterstrike · สัญญาเต็มใน web/licenses.txt
import { catalog } from './catalog.js'
import { kit } from './core.js'
import { silk } from './silk.js'
import { rail } from './rail.js'
import { paper } from './paper.js'
import { fault } from './fault.js'
import { thorns } from './thorn.js'
import { manta } from './manta.js'

export { catalog }

const attacks = {
  'silk-reaver': silk,
  'choir-rail': rail,
  'paper-tempest': paper,
  'fault-engine': fault,
  'thorn-rush': thorns,
  'star-manta': manta
}

export function createAttack(id, options = {}) {
  const spec = catalog.find((effect) => effect.id === id)
  if (!spec) throw new RangeError('Unknown attack ' + id)
  const fx = kit(id, options, spec)
  attacks[id](fx)
  return fx.seek(0)
}
