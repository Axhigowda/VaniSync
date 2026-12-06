import React, { useState } from 'react';
import { Check, Copy, FileText, X } from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
}

const SECTIONS = [
  {
    id: 'brief',
    title: '1. Prototype Brief',
    content: `VaniSync is a voice-driven, event-triggered agentic workflow platform built for high-volume mid-day meal kitchens like Akshaya Patra, connecting four operational departments to Microsoft Dynamics 365 (D365):
1) Store Gate: Operators speak incoming deliveries; Gemini function calling validates against open POs, updates D365 stock, issues a GRN (GRN-2026-XXXX), speaks confirmation via TTS, and auto-generates a printable GRN slip.
2) Field Logistics: Delivery staff speak next-day school student counts and returned vessel counts into a live indent ledger.
3) Planning & Kitchen: Background formulas scale master recipes, compute exact rice/sambar vessel counts, check live D365 inventory, and release a Production Order & Store Material Requisition.
4) Proactive Voice Alerts ("Talking Without Asking") & Auto-Print: Event-driven triggers push unprompted TTS announcements for indent cutoffs, low-stock thresholds, and new requisitions, alongside one-click printable slips.`,
  },
  {
    id: 'link',
    title: '2. Working Prototype Link',
    content: `Local Dev URL: http://localhost:5173 (API: http://localhost:3001)
Deployable to Render / Railway / Fly.io as a single Node+Vite service via: npm run build && npm start.
Replace this placeholder with your deployed public URL before submitting.`,
  },
  {
    id: 'github',
    title: '3. Public GitHub Repository Link',
    content: `git init && git add . && git commit -m "Initial VaniSync prototype"
git branch -M main && git remote add origin https://github.com/<your-org>/VaniSync.git && git push -u origin main`,
  },
  {
    id: 'video',
    title: '4. Demo Video Script (90 Seconds)',
    content: `[0:00–0:15] Intro: Show the 4-panel VaniSync Command Console for Akshaya Patra Bengaluru Kitchen. Point out low stock on Rice (180 kg) and Oil (18 L).
[0:15–0:35] Store Gate Voice GRN: Click "Sample: Receive PO-1024" (or speak into mic). Show Gemini tool call create_grn_in_d365, live stock jumping to 680 kg & 118 L, spoken TTS confirmation, and auto-generated GRN Slip.
[0:35–0:50] Field Logistics Voice Indent: Click "Sample: GHS Whitefield 420" to log 420 students & returned vessels. Total confirmed meals updates live.
[0:50–1:10] Kitchen Formula & D365 Production Order: Click "Sample: Generate Prod Order". Show transparent per-meal formula math, vessel counts, D365 stock check passing, and Production Order + Store Pick-List + Vessel Manifest generated.
[1:10–1:30] Talking Without Asking & Auto-Print: Click "Simulate Indent Cutoff" to hear an unprompted proactive TTS announcement, then click "Print Slip" to show clean @media print output.`,
  },
  {
    id: 'journey',
    title: '5. Build Journey & Engineering Trade-offs',
    content: `VaniSync evolved from a simple voice-to-ERP form into an event-driven multi-department command console. Key engineering decisions:
- Dual-Mode Agent Layer: Structured Gemini function calling (6 explicit tools) paired with a deterministic fallback parser so live demos never fail if API keys or network are unavailable.
- Reliable Hybrid Voice Input: Web Speech API (SpeechRecognition + speechSynthesis) for hands-free kitchen/gate use, backed by one-click preset voice utterances for noisy demo halls.
- Real-Time Unprompted Alerts: Server-Sent Events (SSE) push proactive cutoff/stock/requisition events directly to browser TTS without polling or user clicks.
- Print-First Operations: Dedicated @media print CSS turns any generated GRN Slip, Pick-List, or Vessel Manifest into an instant physical slip.`,
  },
  {
    id: 'deck',
    title: '6. Prototype Deck Checklist',
    content: `Export your final presentation deck (covering Problem Statement 02, Architecture Diagram, 4-Department Flow, Live Screenshots, and Impact Metrics for Akshaya Patra) as a PDF under 5 MB before submission.`,
  },
];

export const HackathonDocsModal: React.FC<Props> = ({ open, onClose }) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!open) return null;

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // ignore
    }
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col rounded-xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <FileText className="h-5 w-5 text-indigo-600" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Hackathon Submission & 90s Demo Script
              </h2>
              <p className="text-xs text-slate-500">
                Team: Akshayapatra • Leader: Abhishek Gowda S • Problem Statement 02
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 space-y-4">
          {SECTIONS.map((sec) => (
            <div key={sec.id} className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">{sec.title}</h3>
                <button
                  onClick={() => copyText(sec.id, sec.content)}
                  className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  {copiedId === sec.id ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-700">
                {sec.content}
              </pre>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
