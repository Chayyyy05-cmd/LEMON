# LEMON — 3D Simulator Projects

คลังโปรเจกต์เกม **3D First-Person Cafe Simulator** (Sunrise Cafe Simulator 3D) ที่พัฒนาด้วยคอนเซปต์และเกมเพลย์เดียวกันบน 2 Web 3D Engine เพื่อเปรียบเทียบการใช้งานจริง (รองรับมือถือแนวนอน)

## โครงสร้างโฟลเดอร์ (Repository Layout)
- `TEST/Threejs/` — เวอร์ชัน **Three.js** (ไฟล์เบา ~651 KB, โหลดไว, Custom AABB collision & procedural geometry)
- `TEST/Babylonjs/` — เวอร์ชัน **Babylon.js 9** (โหลดโมเดลจริง `.glb` PBR ผ่าน `@babylonjs/loaders` เช่น `assets/models/machines/espresso_machine_pro.glb`, มี `GlowLayer`, `HighlightLayer` ขอบเรืองแสง, `ParticleSystem` และระบบ `moveWithCollisions` ในตัว)
- `TEST/models/intro_and_demo/` — คู่มือ, ชุดพร้อมต์ Ref และตัวอย่างไฟล์สร้างโมเดล `.glb` ครบวงจร ([`Prompt.md`](./TEST/models/intro_and_demo/Prompt.md), [`Manual.md`](./TEST/models/intro_and_demo/Manual.md), [`demo_espresso_machine_brief.md`](./TEST/models/intro_and_demo/demo_espresso_machine_brief.md), [`demo_espresso_ref_3q.png`](./TEST/models/intro_and_demo/demo_espresso_ref_3q.png), [`demo_espresso_ref_turnaround.png`](./TEST/models/intro_and_demo/demo_espresso_ref_turnaround.png), [`generate_espresso_glb.mjs`](./TEST/models/intro_and_demo/generate_espresso_glb.mjs), [`espresso_machine_pro.glb`](./TEST/models/intro_and_demo/espresso_machine_pro.glb))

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
