// เสียงอัดจริงแทนเสียงสังเคราะห์: ชื่อเสียงในเกม → [ไฟล์สลับกันเล่น, ความดัง]
const n = (k, c) => Array.from({ length: c }, (_, i) => k + (i + 1));
export const BANK = { step: [n('grass', 4), 0.3], stone: [n('stone', 4), 0.32], land: [['thump'], 0.55], roll: [['cloth'], 0.4], jump: [['cloth'], 0.16], swing: [n('swing', 3), 0.4], hit: [n('blow', 4), 0.6], hurt: [['bump'], 0.6], bone: [['bone'], 0.5], thud: [['wood'], 0.6], block: [n('clash', 2), 0.45], parry: [['clang'], 0.5], splash: [['water'], 0.5], door: [['door'], 0.6], lever: [['latch'], 0.5], bow: [['bow'], 0.45], coin: [['coin'], 0.35] };
/** เสียงอสูร: ชนิดเสียง → roar คำราม · bite โจมตี · die ล้ม · โหลดเฉพาะชนิดที่อยู่ในฉาก จึงไม่อยู่ใน FILES */
export const VOICES = ['drake', 'clock', 'sting', 'boulder', 'raptor', 'moth', 'crab', 'jelly'], CRY = { roar: 0.75, bite: 0.55, die: 0.7 };
export const WIND = 'wind', LOOP = [0.1, 7.1];
export const FILES = [...new Set(Object.values(BANK).flatMap((b) => b[0])), WIND];
