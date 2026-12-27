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

| ท่าอาวุธ | ย้ายท่าข้ามโครงกระดูก |
|---|---|
| ![spear](docs/showcase/spear.webp) | ![dance](docs/showcase/dance.webp) |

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
| `horde` | ด่านหน้าผา ยิงฝูงแมงเป็นระลอก มุมมองบุคคลที่สาม |
| `tennis` | เทนนิส |
| `show` | โชว์ท่าอาวุธ |
| `clay` | กองดินปั้น เทของเล่นลงถาด แตะดึงออกแล้วกองถล่ม |
| `glide` | ร่อนเหนือหมู่เกาะ ลอดห่วง 9 วง |
| `blank` | ฉากว่าง |

## มีอะไรบ้าง

- **ภาพ:** PBR, เงา, GTAO, bloom, หมอก, น้ำ, พื้นปั้นได้, ต้นไม้ปั้นด้วยโค้ด, ขยายภาพด้วย FSR 1
- **ตัวละคร:** ประกอบชิ้นส่วนและเปลี่ยนสี, ย้ายท่าข้ามโครงกระดูก, ห้องจัดท่า, IK
- **ดินปั้น:** ปั้นโมเดลจากทรงง่าย ๆ ด้วยโค้ด (`clay.js`), กองของที่ล้มทับกันได้ (`pile.js`), แตะเลือกของชิ้นเล็กบนจอสัมผัส (`pick.js`)
- **บิน:** ฟิสิกส์ร่อนแลกความสูงกับความเร็ว (`glide.js`), เมฆและควันนุ่ม (`Puffs` ใน `fx.js`), กล้องเอียงและมองไกล, กำหนดท้องฟ้าของฉากเองได้
- **เกม:** ฟิสิกส์, คำสั่งแบบบล็อก, ศัตรูและเพื่อนร่วมทาง, หาเส้นทาง, ตารางไหลสำหรับฝูง, เสียง
- **ไฟล์:** นำเข้า `.glb` รวมไฟล์ที่บีบด้วย meshopt (ยังไม่รองรับ Draco), บันทึกฉากเป็น `.naka.json`

งานที่ทำใน editor เก็บอยู่ในเบราว์เซอร์ของผู้ใช้ ไม่ส่งขึ้นเซิร์ฟเวอร์

## โครงโค้ด

- `src/engine/` แกนเอนจิ้น · `src/editor/` หน้า editor
- `src/game/` โหมดผจญภัยและคลังของ · `src/fps/` ยิงปืน · `src/horde/` ยิงฝูง · `src/tennis/` เทนนิส · `src/show/` โชว์ท่า · `src/clay/` กองดินปั้น · `src/glide/` ร่อน
- `src/moves/` ท่าอาวุธ อบเป็น `web/assets/moves.bin` ตอน build
- `tools/` สคริปต์ build และแพ็กแอสเซ็ต (`pack` ต้องมีไฟล์ต้นฉบับใน `ASSETS` แต่ build ปกติไม่ต้องใช้)

## ทดสอบ

```sh
npm test                                                                 # ไม่ใช้เบราว์เซอร์
node qa/shot.mjs 1280 720 "fresh&strict&lock&tiny&q=low" qa/ui.js        # editor ผ่าน Chromium
```

ถ้า Chromium ไม่ได้อยู่ที่ `/usr/bin/chromium` ให้ตั้ง `CHROMIUM=<path>`

## สัญญาอนุญาต

โค้ดเป็น [MIT](LICENSE) ส่วนโมเดล เสียง ภาพ และฟอนต์มีสัญญาของแต่ละชิ้นใน [ASSETS.md](ASSETS.md)
บางชิ้นเป็น CC BY ต้องคงเครดิตไว้ โค้ดที่ดัดแปลงจากโครงการอื่นอยู่ใน [web/licenses.txt](web/licenses.txt)
