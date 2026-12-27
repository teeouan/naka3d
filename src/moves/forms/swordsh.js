// ดาบคู่โล่: เฉพาะท่าที่ชุดดาบปกติใช้สองมือหรือเหวี่ยงมือซ้ายไปหลัง เปลี่ยนมือซ้ายมาตั้งโล่แทนการจับด้าม
import { FORMS as SW, OPT } from './sword.js';
import { guard } from './base.js';
const free = (d, lh) => ({ ...d, keys: d.keys.map((k, i) => { const { lw, ...q } = k; return { ...q, lw: 0, ...(lh[i] ? { lh: lh[i] } : lw > 0 ? { lh: [0.32, 0.28, 0.34] } : {}) }; }) });
export { OPT };
export const FORMS = guard({
  cut4: free(SW.hit3, { 1: [0.14, 0.4, 0.44], 2: [0.42, 0.24, 0.1] }),
  cut1: free(SW.hit0, {}), cut3: free(SW.hit2, {}),
  perfect: free(SW.perfect, { 1: [0.08, 0.34, 0.46], 3: [0.34, 0.5, 0.36], 4: [0.46, 0.2, 0.0] }),
  leap: free(SW.leap, { 1: [0.12, 0.42, 0.46], 2: [0.12, 0.3, 0.5], 4: [0.46, 0.24, 0.06] }),
  slam: free(SW.slam, { 1: [0.34, 0.36, 0.34], 3: [0.36, 0.3, 0.32] }),
  bell: free(SW.bell, { 1: [0.18, 0.34, 0.44], 3: [0.42, 0.44, 0.24] }),
  smite: free(SW.smite, {}), stab: free(SW.stab, {}), needle: free(SW.needle, {}), iai: free(SW.iai, {}),
});
