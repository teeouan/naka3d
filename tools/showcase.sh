#!/bin/sh
# รวมเฟรมจาก qa/showcase.js เป็น WebP เคลื่อนไหวใน docs/showcase (ต้องมี ffmpeg ที่มี libwebp)
#   sh tools/showcase.sh [ชื่อคลิป ...]
set -e
mkdir -p docs/showcase
for c in ${*:-editor island lab dance zombie fps tennis craft village garden anime nara swarm pixel fist strike duel legion gait ro folk}; do
  m=; [ "$c" = tennis ] && m="-frames:v 28" # หลังจากนี้เป็นช่วงรอระหว่างแต้ม
  n=0; [ "$c" = island ] && n=7 # ช่วงต้นกล้องยังตามไม่ทัน
  crop=; [ "$c" = ro ] && crop="crop=900:400:30:88,"
  [ "$c" = folk ] && crop="crop=960:370:0:76,"
  w=640; [ "$c" = twin ] && w=520 # คลิปยาว ย่อให้ไฟล์ไม่เกินราว 1 MB
  ffmpeg -v error -y -framerate 12 -start_number $n -i "qa/shots/sc-$c-%03d.png" $m -vf "${crop}scale=$w:-2:flags=lanczos" -c:v libwebp_anim -quality "${Q:-62}" -compression_level 6 -loop 0 -an "docs/showcase/$c.webp"
  ls -l "docs/showcase/$c.webp" | awk '{print $NF, int($5/1024) " KB"}'
done
