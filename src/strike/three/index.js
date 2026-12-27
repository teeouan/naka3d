// ดัดแปลงจาก Nightglass Afterstrike © 2026 Kevin Ngo (MIT) https://github.com/kevintngo/nightglass-afterstrike · สัญญาเต็มใน web/licenses.txt
import { kit } from './core.js'
import { describe } from './catalog.js'
import { razor } from './razor.js'
import { slip } from './slip.js'
import { split } from './split.js'
import { afterbell } from './afterbell.js'
import { crown } from './crown.js'
export { catalog } from './catalog.js'
const builders = [crown, razor, slip, split, afterbell]
export function createAttack(id, options = {}) {
  const spec = describe(id)
  const fx = kit(spec, options)
  builders[spec.index](fx)
  fx.markers.sort((a, b) => a.time - b.time)
  return fx.seek(0)
}
