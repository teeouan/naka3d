# NAKA 3D

A small 3D game engine written directly on WebGL2, with an editor that runs in the browser. No three.js or Babylon.
The interface and code comments are in Thai.

เอนจิ้นเกม 3D ขนาดเล็ก เขียนบน WebGL2 โดยตรง มี editor ในเบราว์เซอร์ วางของ ปั้นพื้น ใส่คำสั่ง แล้วกดเล่นได้ทันที

![editor](docs/showcase/editor.webp)

## โชว์เคส

| ผจญภัย | คืนซอมบี้ |
|---|---|
| ![island](docs/showcase/island.webp) | ![zombie](docs/showcase/zombie.webp) |

| ยิงปืน | เทนนิส |
|---|---|
| ![fps](docs/showcase/fps.webp) | ![tennis](docs/showcase/tennis.webp) |

| สร้างเมือง | ท่าอาวุธ |
|---|---|
| ![craft](docs/showcase/craft.webp) | ![spear](docs/showcase/spear.webp) |

| หมู่บ้านและบทสนทนา | ตัวละครอนิเมะ |
|---|---|
| ![village](docs/showcase/village.webp) | ![anime](docs/showcase/anime.webp) |

| ฝ่าฝูง | ภาพพิกเซล 2:1 |
|---|---|
| ![swarm](docs/showcase/swarm.webp) | ![pixel](docs/showcase/pixel.webp) |

ย้ายท่าข้ามโครงกระดูก

![dance](docs/showcase/dance.webp)

**[ดูโชว์เคสทั้งหมด](docs/SHOWCASE.md)**

> สถานะ: รุ่นทดลอง (0.1) รูปแบบไฟล์และ API ยังเปลี่ยนได้

## เริ่มใช้

ต้องมี Node.js 22 ขึ้นไป

```sh
npm install
npm run build
npm start        # http://127.0.0.1:8964
```

ฉากตัวอย่าง: เติมท้ายลิงก์ เช่น `/?scene=lab`

| scene | ฉาก |
|---|---|
| `demo` | เกาะผลึก ผจญภัย |
| `lab` | หอกลไก ตัวอย่างคำสั่งแบบบล็อก |
| `hero` | ลานฮีโร่ เลือกร่างแล้วสู้ |
| `zombie` | คืนซอมบี้ |
| `fps` | ท่าเรือ 42 โหมดยิงปืนกับบอท |
| `tennis` | เทนนิส |
| `show` | โชว์ท่าอาวุธ |
| `craft` | เมืองหกเหลี่ยม เก็บของ ก่อสร้าง ขยายเขต ปรับพื้น |
| `swarm` | ลานเวท ร่ายสี่คาถารับฝูงโครงกระดูกให้ครบเวลา |
| `village` | หมู่บ้านใต้ไม้ใหญ่ ต้นไม้สีน้ำ ชาวบ้าน 12 คนที่ถามตอบได้ |
| `pixel` | หมู่บ้านเดียวกันแบบภาพพิกเซล มุมกล้อง 2:1 หมุนได้สี่ทิศ |
| `blank` | ฉากว่าง |

## มีอะไรบ้าง

- **ภาพ:** PBR, เงา, GTAO, bloom, หมอก, น้ำ, พื้นปั้นได้, ต้นไม้ปั้นด้วยโค้ด (มีแบบสีน้ำ), ตัวละครแบบอนิเมะ, ภาพพิกเซล, ขยายภาพด้วย FSR 1
- **ตัวละคร:** ประกอบชิ้นส่วนและเปลี่ยนสี, ย้ายท่าข้ามโครงกระดูก, ห้องจัดท่า, IK
- **เกม:** ฟิสิกส์, คำสั่งแบบบล็อก, ศัตรูและเพื่อนร่วมทาง, บทสนทนาแบบมีตัวเลือกและเงื่อนไข, หาเส้นทาง, เสียง
- **ไฟล์:** นำเข้า `.glb` รวมไฟล์ที่บีบด้วย meshopt (ยังไม่รองรับ Draco) โมเดลเกิน 20,000 สามเหลี่ยมเลือกลดก่อนวางได้, บันทึกฉากเป็น `.naka.json`, ส่งออกแผนที่ฉากพิกเซล (สี ส่วนทึบ ความลึก ทางเดิน น้ำ) เป็น `.zip`

งานที่ทำใน editor เก็บอยู่ในเบราว์เซอร์ของผู้ใช้ ไม่ส่งขึ้นเซิร์ฟเวอร์

## โครงโค้ด

- `src/engine/` แกนเอนจิ้น · `src/editor/` หน้า editor
- `src/game/` โหมดผจญภัยและคลังของ · `src/fps/` ยิงปืน · `src/tennis/` เทนนิส · `src/show/` โชว์ท่า · `src/craft/` สร้างเมือง · `src/swarm/` ฝ่าฝูง
- `src/moves/` ท่าอาวุธ อบเป็น `web/assets/moves.bin` ตอน build
- `tools/` สคริปต์ build และแพ็กแอสเซ็ต (`pack` ต้องมีไฟล์ต้นฉบับใน `ASSETS` แต่ build ปกติไม่ต้องใช้)

## ทดสอบ

```sh
npm test                                                                 # ไม่ใช้เบราว์เซอร์
node qa/shot.mjs 1280 720 "fresh&strict&lock&tiny&q=low" qa/ui.js        # editor ผ่าน Chromium
```

ถ้า Chromium ไม่ได้อยู่ที่ `/usr/bin/chromium` ให้ตั้ง `CHROMIUM=<path>`

## สัญญาอนุญาต

โค้ดเป็น [MIT](LICENSE) ยกเว้น `src/craft/hex.js` `gen.js` `sim.js` ที่ดัดแปลงจากซอร์สโค้ด [BitCraft](https://github.com/clockworklabs/BitCraftPublic) ของ Clockwork Laboratories อยู่ใต้ Apache License 2.0 (ไม่ได้ใช้ภาพ โมเดล หรือข้อมูลเกมของเขา และไม่เกี่ยวข้องกับ Clockwork Labs)
ส่วนโมเดล เสียง ภาพ และฟอนต์มีสัญญาของแต่ละชิ้นใน [ASSETS.md](ASSETS.md)
บางชิ้นเป็น CC BY ต้องคงเครดิตไว้ โค้ดที่ดัดแปลงจากโครงการอื่นอยู่ใน [web/licenses.txt](web/licenses.txt)
