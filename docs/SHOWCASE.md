# โชว์เคส

ทุกภาพถ่ายจากเอนจิ้นจริง ไม่ได้ตัดต่อภาพ ฉากในหัวข้อแรกถึงท่าอาวุธอยู่ใน repo นี้ เปิดเล่นได้หลัง `npm run build && npm start`

## Editor

ปั้นฉาก วางของ ปรับเวลาและอากาศ แล้วกดเล่นได้ทันที (`/?scene=demo`)

![editor](showcase/editor.webp)

## เกมตัวอย่าง

| ผจญภัย `?scene=demo` | หอกลไก `?scene=lab` |
|---|---|
| ![island](showcase/island.webp) | ![lab](showcase/lab.webp) |
| วิ่ง กระโดด สู้ เก็บผลึก | ดึงคันโยกแล้วประตูเปิด ทำด้วยคำสั่งแบบบล็อก |

| คืนซอมบี้ `?scene=zombie` | ยิงปืน `?scene=fps` |
|---|---|
| ![zombie](showcase/zombie.webp) | ![fps](showcase/fps.webp) |
| ซูเปอร์ฮีโร่กับศัตรูเป็นระลอก | สองทีม ซื้อของ วางระเบิด เล่นกับบอท |

เทนนิส `?scene=tennis`

![tennis](showcase/tennis.webp)

สร้างเมือง `?scene=craft` เกาะสุ่มแบ่งเป็นช่องหกเหลี่ยม เก็บไม้และหิน ทำเครื่องมือ ตั้งเมือง ขยายเขต ขุดและถมพื้น

![craft](showcase/craft.webp)

ฝ่าฝูง `?scene=swarm` ร่างเงา ดาวตก ลำแสง และหนามผลึก เก็บวิญญาณแล้วเลือกพร รอดให้ครบเวลา

![swarm](showcase/swarm.webp)

หมู่บ้านใต้ไม้ใหญ่ `?scene=village` ต้นไม้สีน้ำ และชาวบ้าน 12 คนที่เลือกคำถามได้ คำตอบเปลี่ยนตามเหตุการณ์ในฉาก

![village](showcase/village.webp)

บทพูดเขียนในช่องข้อความของตัวละคร: ขึ้นต้นด้วย `?` เป็นตัวเลือก `!` เป็นคำตะโกนตอนสู้ `-> ชื่อ` ส่งสัญญาณให้บล็อกคำสั่ง และ `{ตัวแปร >= 3}` เป็นเงื่อนไข

สวนริมน้ำ `?scene=garden` บึงบัวกับพรรณไม้เมืองร้อน 15 พันธุ์ สร้างจาก TreeGen แล้วย่อเป็นสามระยะ (`tools/flora.mjs`) วางเพิ่มเองได้จากคลังหมวดธรรมชาติ

![garden](showcase/garden.webp)

ภาพพิกเซล `?scene=pixel` หมู่บ้านเดียวกัน มุมกล้อง 2:1 เปิดกับฉากไหนก็ได้ในช่องฉาก และส่งออกแผนที่ฉากตามรูปแบบของ [nb3-pixel-craft](https://github.com/cayden970207/nb3-pixel-craft) (MIT)

![pixel](showcase/pixel.webp)

ลานลองสกิล `?scene=strike` 17 ท่า แตะพื้นเพื่อปล่อย ตั้งเป็นไม้ตายของตัวละครได้ในแผงหน้าตา หรือใช้บล็อก "ปล่อยสกิล" ในฉาก ดัดแปลงจาก [Nightglass Afterstrike](https://github.com/kevintngo/nightglass-afterstrike) และ [VFX Forge](https://github.com/kevintngo/vfx-forge) ของ Kevin Ngo (MIT)

![strike](showcase/strike.webp)

## ตัวละครและท่าทาง

ท่าเดิน 8 แบบจากตัวสร้างท่าเดิน ผู้หญิง ผู้ชาย ร่าเริง ย่อง สวนสนาม ตัวใหญ่ เหนื่อย วิ่งเหยาะ สร้างทีละชั้นจากขาขึ้นไปถึงหัว เท้าไม่ไถล ใช้กับโครงกระดูกไหนก็ได้

![gait](showcase/gait.webp)

ห้องจัดท่า ลากข้อต่อ วางคีย์ เลือกท่ามือ สร้างท่าเดินแล้วปรับทีละค่า หรือให้ AI วางคีย์ตามวิดีโอโดยวิดีโอไม่ออกจากเครื่อง

![studio](showcase/studio.webp)

ตัวละครสำเร็จรูปในคลัง เปลี่ยนชิ้นส่วน สี และอาวุธได้

![cast](showcase/cast.webp)

ตัวละครอนิเมะ ดัดแปลงจาก [anime-pilot](https://github.com/andrewtdiz/anime-pilot) ของ Andrew DiZenzo (MIT)

![anime](showcase/anime.webp)

นารา องครักษ์สายน้ำ ปั้นด้วยโค้ดทั้งตัว ทั้งหน้า ผม ชุด หอก และกระดูก (`tools/sculpt/nara.mjs`) ท่าหอกยืมจากคลังท่าอาวุธ

![nara](showcase/nara.webp)

คิริ นินจาสายหมอก ปั้นด้วยวิธีเดียวกัน (`tools/sculpt/kiri.mjs`) ถือดาบมือเดียว ผ้าพันคอแกว่งตามการเคลื่อนไหว

![kiri](showcase/kiri.webp)

ห้าอาชีพแนวเกมออนไลน์ยุคต้น 2000 ออกแบบใหม่และปั้นด้วยโค้ด (`tools/sculpt/ro/`): ธาร นักธนู, เวลา นักเวท, ริน นักดาบ, มุก นักบวช, เงา โจร กระโปรง ผ้าคลุม และผมคำนวณการแกว่งกับการชนขาทุกเฟรม (`src/engine/alive.js`)

![ro](showcase/ro.webp)

![ro-cast](showcase/ro-cast.webp)

นักสู้ชายและชาวเมืองสิบคน (`tools/sculpt/ro/folk.mjs`): อัคคี นักปราชญ์เพลิง, ภูผา นักสู้หมัดเหล็ก, กล้า อัศวินดาบใหญ่, สิงห์ ช่างตีเหล็ก, ยอด ทหารยาม, ใยบัว สาวขายดอกไม้, ป้านวล เจ้าของครัว, มั่งมี พ่อค้าเร่, ปู่เทียน ผู้เฒ่า และต้นหอม เด็กชายดาบไม้ ใช้โครงเดียวกันแต่ปรับไหล่ พุง แขนขา คอ และใบหน้าต่อคนด้วยตัวเลขชุดเดียว ชุดและผมจึงขยายตามเอง

![folk](showcase/folk.webp)

![folk-men](showcase/folk-men.webp)

![folk-town](showcase/folk-town.webp)

เปลี่ยนสีชุดได้ทุกตัวที่ปั้นด้วยโค้ด แปดชุดสี ผิว ผม และโลหะคงเดิม (`src/engine/dye.js`)

![dye](showcase/dye.webp)

ฉาก `?scene=square` จัตุรัสเมืองที่ทั้งสิบคนยืนประจำที่ เดินเล่น และตอบคำถามได้

ท่ามือเปล่า: หมัดตรง เตะสูง ตีลังกาเตะ ทิ้งส้น และเบรกตอนหยุดวิ่ง

![fist](showcase/fist.webp)

ท่าเต้นเดียวกันบนตัวละครหกแบบที่โครงกระดูกไม่เหมือนกัน เอนจิ้นย้ายท่าให้เอง

![dance](showcase/dance.webp)

## ท่าอาวุธ `?scene=show`

| หอก | ดาบ |
|---|---|
| ![spear](showcase/spear.webp) | ![sword](showcase/sword.webp) |

| ธนู | ขวาน | ค้อน |
|---|---|---|
| ![bow](showcase/bow.webp) | ![axe](showcase/axe.webp) | ![hammer](showcase/hammer.webp) |

## เกมที่สร้างด้วยเอนจิ้นนี้

ARPG ออนไลน์ มีปาร์ตี้ กิลด์ ตลาด และหอคอยแบบ roguelike เป็นเกมแยก **โค้ดเกมนี้ไม่อยู่ใน repo**

![arpg](showcase/arpg.webp)

---

สร้างภาพใหม่: ถ่ายเฟรมด้วย `qa/showcase.js` แล้วรวมด้วย `sh tools/showcase.sh` (คลิปท่าอาวุธและ ARPG ตัดจากวิดีโอที่อัดแยก)
