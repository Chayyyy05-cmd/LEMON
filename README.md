# LEMON — 3D Simulator Projects

คลังโปรเจกต์เกม **3D First-Person Cafe Simulator** (Sunrise Cafe Simulator 3D) ที่พัฒนาด้วยคอนเซปต์และเกมเพลย์เดียวกันบน 2 Web 3D Engine เพื่อเปรียบเทียบการใช้งานจริง (รองรับมือถือแนวนอน)

## โครงสร้างโฟลเดอร์ (Repository Layout)
- `TEST/Threejs/` — เวอร์ชัน **Three.js** (ไฟล์เบา ~651 KB, โหลดไว, Custom AABB collision & procedural geometry)
- `TEST/Babylonjs/` — เวอร์ชัน **Babylon.js 9** (โหลดโมเดลจริง `.glb` PBR ผ่าน `@babylonjs/loaders`, มี `GlowLayer`, `HighlightLayer` ขอบเรืองแสง, `ParticleSystem` และระบบ `moveWithCollisions` ในตัว — ดึงโมเดลตอน Build อัตโนมัติจาก [`Chayyyy05-cmd/models`](https://github.com/Chayyyy05-cmd/models) ผ่าน [`models.json`](./TEST/Babylonjs/models.json) + [`sync-models.mjs`](./TEST/Babylonjs/sync-models.mjs))
- `TEST/models/intro_and_demo/` — สำเนาสำรองของคู่มือและไฟล์ต้นแบบ (ต้นฉบับหลักและโมเดลทั้งหมดรวมอยู่ที่ [`Chayyyy05-cmd/models`](https://github.com/Chayyyy05-cmd/models))

## คลังโมเดลกลาง (Central 3D Model Repository)
- **GitHub Repository (`models`):** https://github.com/Chayyyy05-cmd/models
- **3D Model Gallery (พรีวิวบนมือถือ):** https://chayyyy05-cmd.github.io/models/
- **การซิงก์โมเดลเข้าเกม:** `TEST/Babylonjs/build.mjs` และ GitHub Actions จะอ่าน `TEST/Babylonjs/models.json` เพื่อดึง `.glb` จาก `Chayyyy05-cmd/models@main` ลงใน `dist/assets/models/` ตอน Build โดยอัตโนมัติ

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
