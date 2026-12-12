# LEMON — 3D Simulator Projects

คลังโปรเจกต์เกม **3D First-Person Cafe Simulator** (Sunrise Cafe Simulator 3D) ที่พัฒนาด้วยคอนเซปต์และเกมเพลย์เดียวกันบน 2 Web 3D Engine เพื่อเปรียบเทียบการใช้งานจริง (รองรับมือถือแนวนอน)

## โครงสร้างโฟลเดอร์ (Repository Layout)
- `TEST/Threejs/` — เวอร์ชัน **Three.js** (ไฟล์เบา ~651 KB, โหลดไว, Custom AABB collision & procedural geometry)
- `TEST/Babylonjs/` — เวอร์ชัน **Babylon.js 9** (เอนจินครบเครื่อง, มี `GlowLayer`, `HighlightLayer` ขอบเรืองแสง, `ParticleSystem` และระบบ `moveWithCollisions` ในตัว)
- `TEST/models/intro_and_demo/` — คู่มือและชุดพร้อมต์เตรียมภาพ Reference สำหรับสร้างโมเดล 3D ([`Prompt.md`](./TEST/models/intro_and_demo/Prompt.md), [`Manual.md`](./TEST/models/intro_and_demo/Manual.md))

## ลิงก์เปิดเล่นบนมือถือ (GitHub Pages)
- **หน้าเลือกเอนจิน (LEMON Hub):** https://chayyyy05-cmd.github.io/LEMON/
- **เวอร์ชัน Three.js:** https://chayyyy05-cmd.github.io/LEMON/TEST/Threejs/
- **เวอร์ชัน Babylon.js:** https://chayyyy05-cmd.github.io/LEMON/TEST/Babylonjs/

## การ Build ในเครื่อง (Local Build)
```bash
# Three.js
cd TEST/Threejs && npm install && npm run build

# Babylon.js
cd TEST/Babylonjs && npm install && npm run build
```
