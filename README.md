# VaniSync — Voice-Driven Agentic Kitchen & Supply Chain Console

**Hackathon:** Build with Google Gemini  
**Team:** Akshayapatra | **Team Leader:** Abhishek Gowda S  
**Problem Statement 02:** Voice-Driven Agentic Workflow Automation

---

## Overview

VaniSync is an end-to-end, event-driven, voice-powered agentic workflow solution tailored for high-volume mid-day meal kitchens (such as Akshaya Patra), connecting four dovetailed departments to Microsoft Dynamics 365 (D365):

1. **Store Gate — Voice GRN & D365 Sync:** Operators speak incoming deliveries (e.g., *"Received 500 kg Sona Masoori rice and 100 liters sunflower oil against PO-1024"*). The agent validates against open POs, updates live D365 inventory, issues a GRN (`GRN-2026-XXXX`), speaks confirmation aloud via TTS, and generates a printable GRN slip.
2. **Field Logistics — Voice School & Route Indent Capture:** Delivery staff speak next-day meal indents and returned vessel counts (e.g., *"Route 4, GHS Whitefield: 420 students tomorrow, 6 rice vessels and 4 sambar vessels returned"*).
3. **Planning & Kitchen — Recipe Formula Engine & D365 Production Order:** Background formulas compute raw material weights and exact rice/sambar vessel counts, verify live D365 inventory, and release a Production Order (`PO-XXXX`) and Store Material Requisition (`REQ-XXXX`).
4. **Proactive Voice Alerts ("Talking Without Asking") & Auto-Print Center:** Event-driven SSE triggers push unprompted TTS announcements for indent cutoffs, low-stock thresholds, and new kitchen requisitions, alongside clean `@media print` slips (`GRN Slip`, `Store Pick-List`, `Route Vessel Manifest`).

---

## Quick Start (Local)

```bash
npm install
npm run dev
```

- Frontend Console: `http://localhost:5173`
- Backend API & SSE: `http://localhost:3001`

### Optional: Live Gemini 2.5 Flash Function Calling
Copy `.env.example` to `.env` and set `GEMINI_API_KEY=your_key_here` (or paste it inside the UI's **Demo Agent / Gemini Live** button). Without a key, VaniSync runs in deterministic agentic demo mode with identical tool execution.

---

## Production Build & Public Deployment

To build and serve as a single Node.js service (ready for Render, Railway, or Fly.io):

```bash
npm run build
npm start
```

---

## Automated Narrated Demo Video (`npm run record-demo`)

On macOS, you can automatically record and narrate a ~85-second `.mp4` demo video in `demo-videos/vanisync-demo.mp4`:

```bash
# One-time Playwright setup (if not already installed)
npm install -D @playwright/test && npx playwright install chromium

# Generates macOS `say` narration + Playwright 1440x900 recording + merges into MP4
npm run record-demo
```

Once generated:
- **Upload `demo-videos/vanisync-demo.mp4`** to **YouTube (Unlisted)** or **Google Drive (Anyone with link can view)** and paste the URL into the **Demo video link** field on Hack2skill.
- **`demo-videos/` is in `.gitignore`** so large binary video files are not committed when pushing to GitHub.

---

## Push to Public GitHub Repository

```bash
git init
git add .
git commit -m "Build VaniSync prototype for Build with Google Gemini"
git branch -M main
git remote add origin https://github.com/Axhigowda/VaniSync.git
git push -u origin main
```

---

## Hackathon Submission Draft Copy (6 Fields)

### 1. Prototype Brief
VaniSync is a voice-driven, event-triggered agentic workflow platform for high-volume mid-day meal kitchens like Akshaya Patra, connecting Store Gate, Field Logistics, Planning & Kitchen, and Command Center to Microsoft Dynamics 365 (D365). Using Gemini function calling and Web Speech APIs, operators speak GRNs and school indents hands-free while background formulas compute ingredient weights, vessel counts, and Production Orders—and proactive SSE voice alerts announce cutoffs and shortages without waiting to be asked.

### 2. Working Prototype Link
- Local: `http://localhost:5173`
- Deployed: `<ADD_YOUR_PUBLIC_RENDER_OR_RAILWAY_URL>`

### 3. Public GitHub Repository Link
- `https://github.com/Axhigowda/VaniSync`

### 4. Demo Video Script (90 Seconds)
1. **0:00–0:15 (Context):** Show the 4-panel VaniSync Command Console with pre-seeded Akshaya Patra data (low stock on Rice at 180 kg and Oil at 18 L).
2. **0:15–0:35 (Store Gate Voice GRN):** Click **Store Gate: Receive PO-1024** (or speak into the mic). Show `create_grn_in_d365`, live stock updating to 680 kg & 118 L, spoken TTS confirmation, and the auto-generated GRN slip.
3. **0:35–0:50 (Field Logistics Voice Indent):** Click **Logistics: GHS Whitefield (420)** to log student headcount and returned vessels into the live ledger.
4. **0:50–1:10 (Recipe Formula & D365 Prod Order):** Click **Kitchen: Generate Prod Order** to show per-meal scaling, rice/sambar vessel counts, live D365 stock check passing, and generated Store Pick-List + Vessel Manifest.
5. **1:10–1:30 (Talking Without Asking & Auto-Print):** Click **Simulate Cutoff Alert** to hear an unprompted proactive TTS announcement, then click **Print Slip** to demonstrate clean `@media print` output.

### 5. Build Journey & Key Trade-offs
- **Dual-Mode Agentic Layer:** Explicit Gemini tool declarations (`create_grn_in_d365`, `log_school_indent`, `calculate_recipe_and_vessels`, `check_d365_inventory_and_create_prod_order`, `trigger_proactive_alert`, `generate_printable_document`) paired with a deterministic fallback executor so demos never fail offline or without API keys.
- **Hybrid Voice Reliability:** Live Web Speech API (`SpeechRecognition` & `speechSynthesis`) plus one-click preset voice utterances for noisy demo environments.
- **Proactive SSE Architecture:** Server-Sent Events stream unprompted alerts directly to browser TTS.

### 6. Prototype Deck
- Export your final presentation deck as a **PDF under 5 MB** before submitting.
