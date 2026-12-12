# LEMON — 3D Simulator Projects

คลังโปรเจกต์เกม **3D First-Person Cafe Simulator** (Sunrise Cafe Simulator 3D) ที่พัฒนาด้วยคอนเซปต์และเกมเพลย์เดียวกันบน 2 Web 3D Engine เพื่อเปรียบเทียบการใช้งานจริง (รองรับมือถือแนวนอน)

## โครงสร้างโฟลเดอร์ (Repository Layout)
- `TEST/Threejs/` — เวอร์ชัน **Three.js** (ไฟล์เบา ~651 KB, โหลดไว, Custom AABB collision & procedural geometry)
- `TEST/Babylonjs/` — เวอร์ชัน **Babylon.js 9** (โหลดโมเดลจริง `.glb` PBR ผ่าน `@babylonjs/loaders`, มี `GlowLayer`, `HighlightLayer` ขอบเรืองแสง, `ParticleSystem` และระบบ `moveWithCollisions` ในตัว — ดึงและคัดลอก `.glb` จาก [`Chayyyy05-cmd/models`](https://github.com/Chayyyy05-cmd/models) เข้ามาเก็บไว้ใน `assets/models/` ของ repo นี้โดยตรงผ่าน [`models.json`](./TEST/Babylonjs/models.json) + [`sync-models.mjs`](./TEST/Babylonjs/sync-models.mjs))
- `TEST/models/intro_and_demo/` — สำเนาสำรองของคู่มือและไฟล์ต้นแบบ (ต้นฉบับหลักและโมเดลทั้งหมดรวมอยู่ที่ [`Chayyyy05-cmd/models`](https://github.com/Chayyyy05-cmd/models))

## คลังโมเดลกลาง (Central 3D Model Repository)
- **GitHub Repository (`models`):** https://github.com/Chayyyy05-cmd/models
- **3D Model Gallery (พรีวิวบนมือถือ):** https://chayyyy05-cmd.github.io/models/
- **การซิงก์และเก็บไฟล์โมเดลเข้า Repo:** คำสั่ง `npm run sync-models`, `npm run build` และ GitHub Actions ([`Sync 3D Models into LEMON`](./.github/workflows/sync-models.yml)) จะอ่าน `TEST/Babylonjs/models.json` เพื่อคัดลอกไฟล์ `.glb` จาก `Chayyyy05-cmd/models@main` มาเก็บไว้ในโฟลเดอร์ `TEST/Babylonjs/assets/models/` ของ Repo นี้โดยตรง (พร้อมใช้งานทั้งออนไลน์และออฟไลน์)

## ลิงก์เปิดเล่นบนมือถือ (GitHub Pages)
- **หน้าเลือกเอนจิน (LEMON Hub):** https://chayyyy05-cmd.github.io/LEMON/
- **เวอร์ชัน Three.js:** https://chayyyy05-cmd.github.io/LEMON/TEST/Threejs/
- **เวอร์ชัน Babylon.js:** https://chayyyy05-cmd.github.io/LEMON/TEST/Babylonjs/

## การ Build และซิงก์โมเดลในเครื่อง (Local Sync & Build)
```bash
# Three.js
cd TEST/Threejs && npm install && npm run build

# Babylon.js (ซิงก์คัดลอก .glb จาก repo models เข้า assets/models/ และ build)
cd TEST/Babylonjs && npm install && npm run sync-models && npm run build
```
