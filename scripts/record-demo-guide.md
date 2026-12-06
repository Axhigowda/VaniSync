# VaniSync — 90-Second Demo Recording Guide (Hack2skill)

**Team:** Akshayapatra | **Leader:** Abhishek Gowda S | **Problem Statement 02**

---

## 1. Pre-Recording Setup (2 Minutes)

1. **Start the VaniSync full-stack app:**
   ```bash
   npm run dev
   ```
   Confirm `http://localhost:5173` loads cleanly and `TTS Active` is enabled in the top-right header.
2. **Audio & Screen Check (macOS):**
   - Keep your Mac speakers audible (or route system audio via **BlackHole 2ch** / Loom / OBS) so the browser's English `speechSynthesis` TTS confirmations and unprompted alerts are captured clearly in the recording.
   - Use **Google Chrome** at `1440×900` (zoom `100%`) so all 4 department panels fit cleanly without horizontal scrolling.
   - Optional: Add your `GEMINI_API_KEY` via the **Demo Agent / Gemini Live** button if you want the `Gemini 2.5 Flash` badge in the spoken reply banner.

---

## 2. 90-Second Storyboard & Timing

| Time | Scene | Action in VaniSync | What to Say (Voiceover) |
| :--- | :--- | :--- | :--- |
| **0:00 – 0:12** | **Reset & Context** | Click **Reset** in top header. Point out **Sona Masoori Rice (180 kg)** and **Sunflower Oil (18 L)** flagged as `Low` in Panel 1. | *"Hi, I'm Abhishek from Team Akshayapatra. VaniSync is a voice-driven agentic workflow platform connecting Akshaya Patra kitchens to Microsoft Dynamics 365."* |
| **0:12 – 0:32** | **Multilingual Store Gate GRN** | Click **KN: Receive PO-1024 (ಕನ್ನಡ)** (or **Store Gate: Receive PO-1024**). Pause 4s for English TTS. | *"A Store Gate operator speaks in Kannada to receive 500 kg rice and 100 L oil against PO-1024. VaniSync extracts the entities, posts GRN-2026-4103 to D365, speaks confirmation in English, and generates the English GRN slip."* |
| **0:32 – 0:48** | **Field Logistics Indent** | Click **Logistics: GHS Whitefield (420)** (or **HI: GHS Whitefield**). | *"Next, delivery staff speak next-day student headcounts and returned vessels. GHS Whitefield is logged for 420 students, updating total confirmed meals to 1,715."* |
| **0:48 – 1:08** | **Recipe Formula & Prod Order** | Click **Kitchen: Generate Prod Order**. Highlight Panel 3's vessel counts (`15` rice, `12` sambar) and all-green D365 stock check. | *"VaniSync scales the master recipe, verifies live D365 stock—now sufficient thanks to the GRN—and releases Production Order PO-8802 with a Store Pick-List and Route Vessel Manifest."* |
| **1:08 – 1:22** | **Proactive Alerts ("Talking Without Asking")** | Click **Simulate Cutoff Alert** in Panel 4. Pause 5s so the unprompted TTS announcement plays aloud. | *"VaniSync also talks without asking—event-driven SSE alerts proactively announce indent cutoffs and low-stock warnings to the right department."* |
| **1:22 – 1:30** | **Auto-Print Slip** | Click **Download PDF / Print View** (or **Print**) on the slip preview to show the clean English print layout. | *"Finally, every GRN slip, pick-list, and vessel manifest is ready for one-click or automatic printing. Thank you!"* |

---

## 3. Recording & Exporting to `.mp4` for Hack2skill

### Option A: macOS Built-in Screen Recording + QuickTime / `ffmpeg`
1. Press `Cmd + Shift + 5` → select **Record Selected Portion** around the Chrome window.
2. Under **Options**, select your microphone (and system audio device if using BlackHole).
3. Click **Record**, walk through the 90-second storyboard (or run the Playwright script alongside), then click **Stop**.
4. macOS saves a `.mov` file to Desktop. Convert to `.mp4` (H.264 + AAC, web-optimized for Hack2skill):
   ```bash
   ffmpeg -i ~/Desktop/VaniSync-Demo.mov -c:v libx264 -preset fast -crf 22 -c:a aac -b:a 128k -movflags +faststart VaniSync-Demo.mp4
   ```

### Option B: OBS Studio / Loom
- **OBS Studio:** Set Canvas to `1920x1080`, add **Window Capture (Chrome)** + **Desktop Audio** + **Mic/Aux**, set Recording Format to `mp4`, and record directly.
- **Loom:** Record tab/window with system audio enabled, then click **Download** to get an `.mp4` directly.

---

## 4. Optional: Automated UI Walkthrough with Playwright

To rehearse or record a hands-free automated UI walkthrough (with `slowMo` and timed pauses for TTS):

```bash
# 1. Make sure VaniSync is running on http://localhost:5173
npm run dev

# 2. In another terminal, run the walkthrough with Playwright
npx playwright test scripts/demo-walkthrough.spec.ts --headed
```

*(If Playwright is not installed yet, install it once with `npm install -D @playwright/test && npx playwright install chromium`.)*
