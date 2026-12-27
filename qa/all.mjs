// รันเทสต์ที่ไม่ใช้เบราว์เซอร์ทั้งหมด   npm test
import fs from 'fs'; import { spawnSync } from 'child_process';
let bad = 0;
for (const f of fs.readdirSync('qa').filter((x) => x.endsWith('.test.mjs')).sort()) {
  const t = Date.now(), r = spawnSync('node', ['qa/' + f], { encoding: 'utf8', timeout: 600000 });
  console.log(r.status === 0 ? 'ok  ' : 'FAIL', f, ((Date.now() - t) / 1000).toFixed(1) + 's');
  if (r.status !== 0) { bad++; console.log((r.stdout + r.stderr).split('\n').slice(-12).join('\n')); }
}
process.exit(bad ? 1 : 0);
