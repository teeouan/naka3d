// ย่อแผ่นไอคอนไอเทม (PNG 32x32 ต่อช่อง 9 ช่องต่อแถว) เป็นไฟล์เดียวที่ใช้ทั้งวาดไอคอนและสร้างโมเดล 3 มิติ
//   node tools/items.mjs <แผ่นไอคอน.png>
// แผ่นไอคอนวาดด้วย PixelForce (MIT, github.com/dimasabreu/pixelforce) ลำดับช่องตรงกับ ITEMS ใน src/game/items.js:
//   pixelforce item "<รายการใน ORDER>" --tamanho 32 --colunas 9 -o bag
import fs from 'fs'; import sharp from 'sharp'; import { ITEMS, packIcons } from '../src/game/items.js';
export const ORDER = 'pocao_vida,pocao_mana,veneno,fruta,pao,carne,queijo,peixe,cogumelo,erva,chave:dourado,chave:prata,moeda,moedas,gema:azul,gema:vermelho,gema:verde,perola,bau,saco_moedas,espada,machado_grande,machado,martelo,lanca,adaga,besta,cajado,varinha,escudo,elmo,botas,anel,amuleto,livro,pergaminho,mapa,runa,carta,bomba,tocha,lanterna,caneca,picareta,madeira,pedra,minerio,lingote:ouro,cristal,osso,pena,flor,coracao,estrela';
const { data, info } = await sharp(process.argv[2]).ensureAlpha().raw().toBuffer({ resolveWithObject: true }), n = Object.keys(ITEMS).length;
if (ORDER.split(',').length !== n || info.width !== 288 || info.height < Math.ceil(n / 9) * 32) throw new Error('แผ่นไอคอนไม่ตรงกับรายการ');
const b = packIcons(data, info.width, n); fs.writeFileSync('web/assets/items.bin', b); console.log(n, 'ไอเทม', b.length, 'ไบต์');
