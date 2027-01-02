// ชุดท่าต่อกันสำเร็จรูป เลือกแล้วแก้ต่อได้ในหน้าต่าง "ต่อท่า"
const A = (...l) => l.map((x) => 'lib:s:aj_' + x);
export const SEQS = {
  crate: ['ยกลังไปวางโต๊ะสูง', A('carry_farplace')],
  door: ['เดินผ่านประตู', A('door_farlever')],
  drawer: ['รีบหยิบส้มจากลิ้นชัก', A('drawer_hurry')],
  hide: ['หลบหลังกำแพงแล้วชะโงกดู', A('cover_eyeline')],
  barista: ['ดริปกาแฟแล้วเสิร์ฟ', A('shop_pourover', 'shop_dinnerreveal', 'town_thankfulbow')],
  shopkeep: ['เปิดร้าน ขายของ ขอบคุณ', A('shop_openingsign', 'shop_scansale', 'town_thankfulbow')],
  garden: ['เก็บผลไม้ ตัดกิ่ง ถอนหัวไชเท้า', A('garden_applereach', 'garden_hedgeshears', 'garden_pullradish')],
  smith: ['สูบลม จุ่มเหล็ก ขัดเหล็ก', A('machine_bellows', 'machine_quench', 'machine_twistiron')],
  morning: ['บิดขี้เกียจ แปรงฟัน สวมหมวก', A('home_wakestretch', 'daily_brushteeth', 'daily_sunhat')],
  show: ['เล่นแอคคอร์เดียน ควงร่ม โค้งลา', A('festival_accordion', 'festival_parasol', 'festival_curtsey')],
};
