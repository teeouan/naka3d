// อ่านท่าคนจากวิดีโอในเครื่องของผู้ใช้ ด้วย MediaPipe Pose (Apache-2.0) · โหลดตัวอ่านครั้งแรกที่ใช้ วิดีโอไม่ถูกส่งออกไปไหน
let ready = null;
const load = (v) => (ready ||= (async () => {
  const at = new URL('assets/pose/', document.baseURI).href, { PoseLandmarker } = await import(at + 'vision.js?v=' + v), files = { wasmLoaderPath: at + 'wasm.js?v=' + v, wasmBinaryPath: at + 'wasm.wasm?v=' + v };
  const make = (delegate) => PoseLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: at + 'pose.task?v=' + v, delegate }, runningMode: 'IMAGE', numPoses: 1 }); return make('CPU');
})().catch((e) => { ready = null; throw e; }));
const seek = (m, t) => new Promise((ok) => { const done = () => { clearTimeout(k); m.removeEventListener('seeked', done); ok(); }, k = setTimeout(done, 3000); m.addEventListener('seeked', done); m.currentTime = t; });
/** m = <video> หรือ <img> · คืน { frames, aspect } ให้ engine/mocap.js · stop() = true เมื่อผู้ใช้ยกเลิก */
export async function readPose(m, { from = 0, to = 0, fps = 30, version = '', step = () => { }, stop = () => false } = {}) {
  const P = await load(version), w = m.videoWidth || m.naturalWidth, h = m.videoHeight || m.naturalHeight, k = Math.min(1, 720 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); const x = c.getContext('2d', { willReadFrequently: true }), n = m.videoWidth ? Math.max(1, Math.round((to - from) * fps)) : 0, frames = [];
  for (let i = 0; i <= n; i++) { if (stop()) return null; const t = n ? from + (to - from) * i / n : 0; if (n) await seek(m, Math.min(t, to - 0.001)); x.drawImage(m, 0, 0, c.width, c.height); const r = P.detect(c); if (r.worldLandmarks[0]) frames.push({ t: t - from, world: r.worldLandmarks[0], image: r.landmarks[0] }); r.close?.(); step((i + 1) / (n + 1)); await new Promise((q) => setTimeout(q)); }
  return { frames, aspect: w / h, total: n + 1 };
}
