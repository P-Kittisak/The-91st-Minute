# คลิปตัวอย่างเกม

ภาพเล่นจริงถ่ายจากตัวเกมทีละเฟรม เสียงใช้เพลง เอฟเฟกต์ และเสียงพากย์ของเกมเอง

```
npm run dev -- --port 5191 --strictPort --host 127.0.0.1   # เปิดทิ้งไว้
bash trailer/make.sh          # ทำใหม่ทั้งคลิป
bash trailer/make.sh join     # รวมภาพกับเสียงที่ทำไว้แล้ว
node trailer/render.mjs --at 13,54   # ดูภาพนิ่งบางวินาที
```

| ไฟล์ | หน้าที่ |
|---|---|
| `timeline.js` | ลำดับฉาก เวลา ข้อความ และเสียงที่ใช้ แก้คำโปรยที่นี่ |
| `index.html` | วาดภาพของแต่ละวินาที |
| `stage.html`, `capture.mjs` | ถ่ายการเล่นจริง |
| `sound.html`, `sound.mjs` | มิกซ์เสียง |
| `flicker.py` | หาเฟรมที่กะพริบ ต้องผ่านก่อนรวมไฟล์ |

ได้สองไฟล์: `trailer/one-more-minute-trailer.mp4` (1080p ไว้โพสต์ ไม่เข้า git) และ `public/trailer.mp4` (720p เกมเปิดจากเมนู "ตัวอย่างเกม")

ต้องมี FFmpeg และ Playwright (ใช้ชุดที่ npx เคยโหลดไว้)
