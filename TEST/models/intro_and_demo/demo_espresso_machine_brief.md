# Model Brief — Pro Dual-Group Espresso Machine (`espresso_machine_pro.glb`)

เอกสารนี้เป็นตัวอย่างการกรอก **แบบฟอร์มบรีฟโมเดล** จาก [`Manual.md`](./Manual.md) และการใช้งานจริงร่วมกับภาพ Reference จาก [`Prompt.md`](./Prompt.md) เพื่อสร้างไฟล์ `.glb` นำเข้าไปใช้แทนเครื่องชงกาแฟในเกม [`LEMON/TEST/Babylonjs`](../../Babylonjs)

## แบบฟอร์มบรีฟโมเดล (Filled Brief)
- **ชื่อโมเดล / ชื่อไฟล์:** `espresso_machine_pro.glb`
- **หมวดหมู่ & บทบาทในเกม:** [x] โต้ตอบ/ชงได้ (วางบนเคาน์เตอร์หลังบาร์จุด `espresso_machine`)
- **สไตล์ & วัสดุหลัก:** Stylized Low-Poly Cozy Mobile Game Art — ตัวถังสีเทาถ่านด้าน (Matte Charcoal), แผงหน้าปัดสเตนเลสขัด (Brushed Chrome), ราวอุ่นแก้วและหัวก๊อกทองเหลือง (Brushed Brass), แผงข้างและด้ามพอร์ตาฟิลเตอร์ไม้วอลนัท (Walnut Wood), โถเมล็ดกาแฟกระจกรมควันเห็นเมล็ดกาแฟคั่วเข้มด้านใน และถ้วยกาแฟเซรามิกสีขาววางเรียงด้านบน
- **ขนาดจริง (กว้าง x ลึก x สูง):** `0.76m × 0.50m × 0.68m` (`Scale = 1, 1, 1`)
- **ตำแหน่ง Origin / Pivot:** กึ่งกลางฐานล่างสุด `(0, 0, 0)` (วางแนบเคาน์เตอร์ `Y = 0.96m`), ด้านหน้าหัน `+Z`
- **ชิ้นส่วนขยับได้ / Sub-mesh สำคัญที่โค้ดเรียกใช้:**
  - `led_status` — หลอดไฟสถานะเรืองแสงด้านหน้า เปลี่ยนสีได้ใน Babylon.js (เขียว = ว่าง, ส้ม = กำลังชง, ฟ้า = พร้อมหยิบ)
  - `portafilter_left`, `portafilter_right` — ก้านชงคู่พร้อมด้ามไม้วอลนัท
  - `bean_hopper_glass` — โถใสแยก material เพื่อไม่รบกวนขอบ HighlightLayer
- **ไฟล์ภาพ Ref แนบ:**
  - Mode A (ภาพเดี่ยวเฉียง 3/4): [`demo_espresso_ref_3q.png`](./demo_espresso_ref_3q.png)
  - Mode B (แผ่น Turnaround 4 มุม): [`demo_espresso_ref_turnaround.png`](./demo_espresso_ref_turnaround.png)
- **สคริปต์สร้าง `.glb`:** [`generate_espresso_glb.mjs`](./generate_espresso_glb.mjs) → ส่งออก [`espresso_machine_pro.glb`](./espresso_machine_pro.glb)
