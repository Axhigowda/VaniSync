# VaniSync

**Build with Google Gemini** | **Team:** Akshayapatra | **Team Leader:** Abhishek Gowda S | **Problem Statement 02**

VaniSync is a voice-driven, event-triggered agentic workflow prototype connecting high-volume mid-day meal kitchen operations to Microsoft Dynamics 365 (D365). It supports multilingual voice input (`en-IN`, `kn-IN`, `hi-IN`, `ta-IN`, `te-IN`) with English D365 updates, spoken TTS confirmations, proactive unprompted alerts, and printable operational slips.

---

## 4-Department Console Overview

1. **Store Gate:** Voice-captured Goods Receipt Notes (`GRN-2026-XXXX`) validated against open D365 Purchase Orders with live stock updates and printable GRN slips.
2. **Field Logistics:** School-wise and route-wise next-day student headcount and returned vessel capture.
3. **Planning & Kitchen:** Automated recipe scaling, rice/sambar vessel calculation, live D365 inventory checks, and Production Order / Store Material Requisition generation.
4. **Proactive Voice Alerts & Auto-Print:** Event-driven SSE announcements ("talking without asking") for cutoffs, low stock, and requisitions, plus `@media print` slip previews (`GRN Slip`, `Store Pick-List`, `Route Vessel Manifest`).

---

## Tech Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, Lucide Icons, Web Speech API (`SpeechRecognition` & `speechSynthesis`)
- **Backend:** Node.js, Express, Server-Sent Events (SSE), Gemini 2.5 Flash function calling (with deterministic fallback execution)

---

## Quick Start

```bash
npm install
npm run dev
```

- Frontend Console: `http://localhost:5173`
- Backend API & SSE: `http://localhost:3001`

### Optional: Live Gemini API Key
Copy `.env.example` to `.env` and set `GEMINI_API_KEY`, or enter your key in the UI's **Demo Agent / Gemini Live** popover. Without a key, VaniSync runs in deterministic agentic mode.

### Verification & Production Build

```bash
npm run typecheck
npm run build
npm start
```

---

## Demo Walkthrough Helper

See `scripts/` (`record-demo-guide.md`, `demo-walkthrough.spec.ts`, and `build-demo-video.mjs`) for the automated Playwright walkthrough and narrated demo video generator (`npm run record-demo`).
