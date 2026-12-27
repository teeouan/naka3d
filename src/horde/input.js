// ปุ่มของโหมดยิงฝูง: ใช้ตัวรับปุ่มของโหมดยิง แปลงชื่อปุ่มเป็นทักษะ
import { FpsInput } from '../fps/input.js';
export class HordeInput extends FpsInput {
  read(dt) { const o = super.read(dt), h = o.hit; if (h.last || h.slot === 4) h.nade = 1; if (h.use) h.dash = 1; if (h.drop) h.wave = 1; return o; }
  pad(gp, o, dt) { super.pad(gp, o, dt); if (o.hit.reload) delete o.hit.use; if (o.crouch && !this.was1) o.hit.use = 1; this.was1 = o.crouch; }
}
