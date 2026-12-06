import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  ChefHat,
  Cpu,
  FileText,
  KeyRound,
  Languages,
  Mic,
  MicOff,
  PackageCheck,
  Printer,
  RotateCcw,
  Send,
  Sparkles,
  Truck,
  Volume2,
  VolumeX,
  Warehouse,
} from 'lucide-react';
import {
  PrintableDocument,
  ProactiveAlert,
  VaniSyncState,
  VoiceCommandResponse,
} from './types';
import { useVoiceSpeech, VOICE_LANGUAGES, VoiceLanguageCode } from './hooks/useVoiceSpeech';
import { PrintableSlipView } from './components/PrintableSlipView';
import { HackathonDocsModal } from './components/HackathonDocsModal';

const PRESET_COMMANDS: {
  label: string;
  dept: string;
  lang?: VoiceLanguageCode;
  utterance: string;
}[] = [
  {
    label: 'Store Gate: Receive PO-1024',
    dept: 'Store Gate',
    utterance:
      'Received 500 kg Sona Masoori rice and 100 liters sunflower oil against PO-1024',
  },
  {
    label: 'Logistics: GHS Whitefield (420)',
    dept: 'Field Logistics',
    utterance:
      'Route 4, GHS Whitefield: 420 students tomorrow, 6 rice vessels and 4 sambar vessels returned',
  },
  {
    label: 'Logistics: GHS Varthur (380)',
    dept: 'Field Logistics',
    utterance:
      'Route 4, GHS Varthur: 380 students tomorrow, 5 rice vessels and 3 sambar vessels returned',
  },
  {
    label: 'Kitchen: Generate Prod Order',
    dept: 'Planning & Kitchen',
    utterance: 'Check D365 inventory and generate production order and store pick list',
  },
  {
    label: 'KN: Receive PO-1024 (ಕನ್ನಡ)',
    dept: 'Store Gate',
    lang: 'kn-IN' as VoiceLanguageCode,
    utterance: 'PO-1024 ಗೆ 500 ಕೆಜಿ ಸೋನಾ ಮಸೂರಿ ಅಕ್ಕಿ ಮತ್ತು 100 ಲೀಟರ್ ಸನ್‌ಫ್ಲವರ್ ಆಯಿಲ್ ಬಂದಿದೆ',
  },
  {
    label: 'HI: GHS Whitefield (हिन्दी)',
    dept: 'Field Logistics',
    lang: 'hi-IN' as VoiceLanguageCode,
    utterance: 'रूट 4, व्हाइटफील्ड स्कूल: कल 420 बच्चे, 6 चावल के बर्तन और 4 सांबर के बर्तन वापस',
  },
];

export function App() {
  const [state, setState] = useState<VaniSyncState | null>(null);
  const [commandInput, setCommandInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastMode, setLastMode] = useState<'gemini' | 'deterministic_agent' | null>(null);
  const [lastReply, setLastReply] = useState<string>('');
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [autoPrint, setAutoPrint] = useState(false);
  const [printStatus, setPrintStatus] = useState<string | null>(null);
  const [docsOpen, setDocsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [geminiKey, setGeminiKey] = useState('');

  const {
    recognitionLang,
    setRecognitionLang,
    micSupported,
    isListening,
    interimTranscript,
    micError,
    isSpeaking,
    ttsMuted,
    setTtsMuted,
    speak,
    stopSpeaking,
    startListening,
    stopListening,
  } = useVoiceSpeech();

  const handlePrintTriggered = useCallback((doc: PrintableDocument, method: 'print' | 'popup') => {
    const label = method === 'popup' ? 'Print/PDF view opened' : 'Print dialog triggered';
    setPrintStatus(`${label}: ${doc.referenceNumber}`);
    setTimeout(() => setPrintStatus(null), 3500);
  }, []);

  const triggerAutoPrint = useCallback(
    (doc: PrintableDocument) => {
      requestAnimationFrame(() => {
        setTimeout(() => {
          handlePrintTriggered(doc, 'print');
          window.print();
        }, 150);
      });
    },
    [handlePrintTriggered]
  );

  const fetchState = useCallback(async () => {
    const res = await fetch('/api/state');
    if (res.ok) {
      const data = (await res.json()) as VaniSyncState;
      setState(data);
    }
  }, []);

  useEffect(() => {
    fetchState();
  }, [fetchState]);

  // Real-time SSE stream for unprompted proactive alerts ("Talking Without Asking")
  useEffect(() => {
    const es = new EventSource('/api/alerts/stream');
    es.onmessage = (event) => {
      try {
        const alert = JSON.parse(event.data) as ProactiveAlert;
        setState((prev) => {
          if (!prev) return prev;
          const exists = prev.alerts.some((a) => a.id === alert.id);
          if (exists) return prev;
          return {
            ...prev,
            alerts: [alert, ...prev.alerts].slice(0, 25),
          };
        });
        // Speak unprompted alert automatically!
        speak(alert.spokenMessage);
      } catch {
        // ignore keepalive/parse errors
      }
    };
    return () => es.close();
  }, [speak]);

  const sendVoiceCommand = useCallback(
    async (transcript: string, langOverride?: VoiceLanguageCode) => {
      const cleaned = transcript.trim();
      if (!cleaned) return;
      setIsProcessing(true);
      setCommandInput(cleaned);
      try {
        const res = await fetch('/api/voice', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            transcript: cleaned,
            geminiApiKey: geminiKey.trim() || undefined,
            inputLanguage: langOverride || recognitionLang,
          }),
        });
        const data = (await res.json()) as VoiceCommandResponse;
        if (data.ok) {
          setState(data.state);
          setLastMode(data.mode);
          setLastReply(data.spokenReply);
          speak(data.spokenReply);
          if (data.generatedDocuments.length > 0) {
            setSelectedDocId(data.generatedDocuments[0].id);
            if (autoPrint) {
              triggerAutoPrint(data.generatedDocuments[0]);
            }
          }
        }
      } finally {
        setIsProcessing(false);
      }
    },
    [autoPrint, geminiKey, recognitionLang, speak, triggerAutoPrint]
  );

  const handleCreateProdOrder = async () => {
    setIsProcessing(true);
    try {
      const res = await fetch('/api/production-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (data.ok) {
        setState(data.state);
        setLastReply(data.summary);
        speak(data.summary);
        if (data.documents?.length > 0) {
          setSelectedDocId(data.documents[0].id);
          if (autoPrint) {
            triggerAutoPrint(data.documents[0]);
          }
        }
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSimulateAlert = async (
    scenario: 'indent_cutoff' | 'low_stock' | 'kitchen_requisition'
  ) => {
    const res = await fetch('/api/alerts/simulate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scenario }),
    });
    const data = await res.json();
    if (data.ok) {
      setState(data.state);
    }
  };

  const handleReset = async () => {
    stopSpeaking();
    const res = await fetch('/api/reset', { method: 'POST' });
    const data = await res.json();
    if (data.ok) {
      setState(data.state);
      setSelectedDocId(null);
      setLastReply('');
      setCommandInput('');
    }
  };

  const loggedMeals = useMemo(() => {
    if (!state) return 0;
    return state.indents
      .filter((i) => i.status === 'LOGGED')
      .reduce((sum, i) => sum + i.studentCount, 0);
  }, [state]);

  const loggedCount = useMemo(() => {
    if (!state) return 0;
    return state.indents.filter((i) => i.status === 'LOGGED').length;
  }, [state]);

  const liveRecipeCalc = useMemo(() => {
    if (!state) return null;
    const meals = loggedMeals || 1500;
    const riceVessels = Math.ceil(meals / state.recipe.riceVesselCapacityMeals);
    const sambarVessels = Math.ceil(meals / state.recipe.sambarVesselCapacityMeals);
    const rows = state.recipe.ingredients.map((ing) => {
      const required = Number(((meals * ing.gramsOrMlPerMeal) / 1000).toFixed(2));
      const inv = state.inventory.find((i) => i.sku === ing.sku);
      const available = inv ? inv.currentStock : 0;
      return {
        ...ing,
        required,
        available,
        sufficient: available >= required,
      };
    });
    return { meals, riceVessels, sambarVessels, rows };
  }, [state, loggedMeals]);

  const activeDocument: PrintableDocument | null = useMemo(() => {
    if (!state || state.documents.length === 0) return null;
    if (selectedDocId) {
      return state.documents.find((d) => d.id === selectedDocId) || state.documents[0];
    }
    return state.documents[0];
  }, [state, selectedDocId]);

  if (!state) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-600">
        Loading VaniSync D365 Command Console...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      {/* Top Header */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-2.5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-slate-900">VaniSync</h1>
                <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 border border-indigo-200">
                  Build with Google Gemini
                </span>
                <span className="hidden sm:inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 border border-emerald-200">
                  D365 Connected
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                {state.kitchenName} • Team Akshayapatra (Leader: Abhishek Gowda S) • PS-02
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* TTS Status Pill */}
            <button
              onClick={() => (isSpeaking ? stopSpeaking() : setTtsMuted(!ttsMuted))}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer transition ${
                isSpeaking
                  ? 'border-indigo-300 bg-indigo-50 text-indigo-700 animate-pulse'
                  : ttsMuted
                  ? 'border-slate-300 bg-slate-100 text-slate-500'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
              title="Toggle Voice TTS Output"
            >
              {ttsMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              {isSpeaking ? 'Speaking...' : ttsMuted ? 'TTS Muted' : 'TTS Active'}
            </button>

            {/* Auto-Print Toggle */}
            <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 cursor-pointer hover:bg-slate-50">
              <input
                type="checkbox"
                checked={autoPrint}
                onChange={(e) => setAutoPrint(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600"
              />
              <Printer className="h-3.5 w-3.5 text-slate-500" />
              Auto-Print
            </label>

            {/* Gemini Key Config */}
            <div className="relative">
              <button
                onClick={() => setSettingsOpen(!settingsOpen)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                  geminiKey || state.geminiConfigured
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <KeyRound className="h-3.5 w-3.5" />
                {geminiKey || state.geminiConfigured ? 'Gemini Live' : 'Demo Agent'}
              </button>
              {settingsOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xl z-40">
                  <div className="text-xs font-semibold text-slate-900 mb-1">
                    Gemini API Key (Optional)
                  </div>
                  <p className="text-[11px] text-slate-500 mb-2">
                    Leave blank to run deterministic agentic tool execution, or paste a Gemini API key for live Gemini 2.5 Flash function calling.
                  </p>
                  <input
                    type="password"
                    value={geminiKey}
                    onChange={(e) => setGeminiKey(e.target.value)}
                    placeholder="AIza..."
                    className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                  />
                  <div className="mt-2 flex justify-end">
                    <button
                      onClick={() => setSettingsOpen(false)}
                      className="rounded-md bg-slate-900 px-2.5 py-1 text-xs font-medium text-white cursor-pointer"
                    >
                      Done
                    </button>
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={() => setDocsOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
            >
              <FileText className="h-3.5 w-3.5" />
              Submission & Demo Script
            </button>

            <button
              onClick={handleReset}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
              title="Reset Demo Data"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="no-print mx-auto max-w-[1440px] p-4 space-y-4">
        {/* Global Voice Command Bar */}
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="flex items-center gap-2 shrink-0">
              <div className="flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-2.5 py-2">
                <Languages className="h-4 w-4 text-indigo-600 shrink-0" />
                <select
                  value={recognitionLang}
                  onChange={(e) => setRecognitionLang(e.target.value as VoiceLanguageCode)}
                  aria-label="Voice Input Language"
                  className="bg-transparent text-xs font-semibold text-slate-800 focus:outline-none cursor-pointer"
                >
                  {VOICE_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.label}
                    </option>
                  ))}
                </select>
              </div>

              <button
                onClick={() =>
                  isListening
                    ? stopListening()
                    : startListening((finalText) => sendVoiceCommand(finalText, recognitionLang))
                }
                className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold shadow-xs transition cursor-pointer ${
                  isListening
                    ? 'bg-rose-600 text-white animate-pulse'
                    : 'bg-indigo-600 text-white hover:bg-indigo-700'
                }`}
              >
                {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                {isListening ? 'Listening... (Stop)' : 'Speak Voice'}
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendVoiceCommand(commandInput);
              }}
              className="flex flex-1 items-center gap-2"
            >
              <input
                type="text"
                value={isListening && interimTranscript ? interimTranscript : commandInput}
                onChange={(e) => setCommandInput(e.target.value)}
                placeholder='Speak in English, Kannada, Hindi, Tamil, or Telugu — slips & TTS output strictly in English'
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={isProcessing}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
              >
                <Send className="h-4 w-4" />
                {isProcessing ? 'Running...' : 'Run Agent'}
              </button>
            </form>
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <span>
              Voice Input: <strong>{recognitionLang}</strong> → D365, TTS &amp; Printable Slips:{' '}
              <strong>English Only</strong>
              {recognitionLang !== 'en-IN' &&
                ' (If your browser lacks regional mic pack, use the preset buttons or type below)'}
            </span>
            {printStatus && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
                <Printer className="h-3 w-3" /> {printStatus}
              </span>
            )}
          </div>

          {micError && (
            <div className="mt-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5">
              {micError}
            </div>
          )}

          {/* One-Click Preset Voice Utterances */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              1-Click Demo Utterances:
            </span>
            {PRESET_COMMANDS.map((preset) => (
              <button
                key={preset.label}
                onClick={() => sendVoiceCommand(preset.utterance, preset.lang)}
                disabled={isProcessing}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 transition cursor-pointer disabled:opacity-50"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
                {preset.label}
              </button>
            ))}
            {!micSupported && (
              <span className="text-[11px] text-slate-400 ml-auto">
                Tip: Use Chrome/Edge for live mic input
              </span>
            )}
          </div>

          {/* Agent Spoken Reply & Tool Trace */}
          {(lastReply || state.recentToolCalls.length > 0) && (
            <div className="mt-3 grid grid-cols-1 gap-2 lg:grid-cols-2">
              {lastReply && (
                <div className="flex items-start gap-2.5 rounded-lg border border-indigo-200 bg-indigo-50/70 p-2.5">
                  <Volume2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                  <div className="text-xs text-slate-800">
                    <span className="font-semibold text-indigo-800">
                      VaniSync ({lastMode === 'gemini' ? 'Gemini 2.5 Flash' : 'Agentic Engine'}):
                    </span>{' '}
                    {lastReply}
                  </div>
                </div>
              )}
              {state.recentToolCalls.length > 0 && (
                <div className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                  <Cpu className="mt-0.5 h-4 w-4 shrink-0 text-slate-600" />
                  <div className="text-xs text-slate-700 min-w-0">
                    <span className="font-semibold text-slate-900">Latest Tool Call:</span>{' '}
                    <code className="rounded bg-slate-200 px-1 py-0.5 text-[11px] font-mono text-slate-800">
                      {state.recentToolCalls[0].toolName}
                    </code>{' '}
                    — {state.recentToolCalls[0].resultSummary}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* 4-Department Command Console Grid */}
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {/* PANEL 1: STORE GATE */}
          <section className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/80 px-4 py-3">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                  <Warehouse className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    1. Store Gate — Voice GRN & D365 Sync
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Open PO validation, live D365 inventory & instant GRN slips
                  </p>
                </div>
              </div>
              <span className="rounded-md bg-slate-200/70 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                {state.grns.length} GRNs Posted
              </span>
            </div>

            <div className="p-4 space-y-3 flex-1">
              {/* Open POs */}
              <div className="flex flex-wrap gap-2">
                {state.purchaseOrders.map((po) => (
                  <div
                    key={po.poNumber}
                    className="flex-1 min-w-[220px] rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-slate-900">{po.poNumber}</span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                          po.status === 'RECEIVED'
                            ? 'bg-emerald-100 text-emerald-700'
                            : po.status === 'PARTIAL'
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-blue-100 text-blue-700'
                        }`}
                      >
                        {po.status}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 mb-1">{po.vendor}</div>
                    <div className="space-y-0.5 text-[11px] text-slate-700">
                      {po.items.map((it) => (
                        <div key={it.sku} className="flex justify-between">
                          <span>{it.name}</span>
                          <span className="font-mono">
                            {it.receivedQty}/{it.orderedQty} {it.unit}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* Live D365 Inventory Table */}
              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-3 py-2">Ingredient (D365)</th>
                      <th className="px-3 py-2 text-right">Live Stock</th>
                      <th className="px-3 py-2 text-right">Threshold</th>
                      <th className="px-3 py-2 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {state.inventory.map((item) => {
                      const isLow = item.currentStock < item.reorderThreshold;
                      return (
                        <tr key={item.sku} className={isLow ? 'bg-amber-50/50' : ''}>
                          <td className="px-3 py-1.5 font-medium text-slate-800">{item.name}</td>
                          <td className="px-3 py-1.5 text-right font-mono font-bold text-slate-900">
                            {item.currentStock} {item.unit}
                          </td>
                          <td className="px-3 py-1.5 text-right font-mono text-slate-500">
                            {item.reorderThreshold} {item.unit}
                          </td>
                          <td className="px-3 py-1.5 text-right">
                            {isLow ? (
                              <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                                <AlertTriangle className="h-3 w-3" /> Low
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                                <CheckCircle2 className="h-3 w-3" /> OK
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Latest GRN */}
              {state.grns.length > 0 && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-2.5 text-xs flex items-center justify-between">
                  <div>
                    <span className="font-bold text-emerald-800">{state.grns[0].grnNumber}</span>{' '}
                    posted against <strong>{state.grns[0].poNumber}</strong> (
                    {state.grns[0].items.map((i) => `${i.qty} ${i.unit} ${i.name}`).join(', ')})
                  </div>
                  <PackageCheck className="h-4 w-4 text-emerald-700 shrink-0" />
                </div>
              )}
            </div>
          </section>

          {/* PANEL 2: FIELD LOGISTICS */}
          <section className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/80 px-4 py-3">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-100 text-sky-700">
                  <Truck className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    2. Field Logistics — School & Route Indent Ledger
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Voice-captured next-day student headcounts & returned vessels
                  </p>
                </div>
              </div>
              <div className="text-right">
                <span className="rounded-md bg-sky-100 px-2 py-0.5 text-[11px] font-bold text-sky-800">
                  {loggedMeals} Meals ({loggedCount}/{state.indents.length} Schools)
                </span>
              </div>
            </div>

            <div className="p-4 space-y-3 flex-1">
              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-3 py-2">Route / School</th>
                      <th className="px-3 py-2 text-right">Students</th>
                      <th className="px-3 py-2 text-right">Returned Vessels</th>
                      <th className="px-3 py-2 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {state.indents.map((ind) => (
                      <tr key={ind.id} className={ind.status === 'PENDING' ? 'bg-slate-50/60' : ''}>
                        <td className="px-3 py-2">
                          <div className="font-semibold text-slate-800">{ind.schoolName}</div>
                          <div className="text-[11px] text-slate-500">
                            {ind.routeId} • {ind.routeName}
                          </div>
                        </td>
                        <td className="px-3 py-2 text-right font-mono font-bold text-slate-900">
                          {ind.status === 'LOGGED' ? ind.studentCount : `~${ind.expectedStudents}`}
                        </td>
                        <td className="px-3 py-2 text-right font-mono text-slate-600">
                          {ind.status === 'LOGGED'
                            ? `${ind.riceVesselsReturned}R / ${ind.sambarVesselsReturned}S`
                            : '—'}
                        </td>
                        <td className="px-3 py-2 text-right">
                          {ind.status === 'LOGGED' ? (
                            <span className="inline-flex items-center gap-1 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                              LOGGED
                            </span>
                          ) : (
                            <button
                              onClick={() =>
                                sendVoiceCommand(
                                  `${ind.routeId}, ${ind.schoolName}: ${ind.expectedStudents} students tomorrow, 5 rice vessels and 4 sambar vessels returned`
                                )
                              }
                              className="rounded border border-sky-300 bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700 hover:bg-sky-100 cursor-pointer"
                            >
                              + Voice Log
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* PANEL 3: PLANNING & KITCHEN */}
          <section className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/80 px-4 py-3">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                  <ChefHat className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    3. Planning & Kitchen — Recipe Engine & Production Order
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Vessel capacity: {state.recipe.riceVesselCapacityMeals} meals/rice vessel •{' '}
                    {state.recipe.sambarVesselCapacityMeals} meals/sambar vessel
                  </p>
                </div>
              </div>
              <button
                onClick={handleCreateProdOrder}
                disabled={isProcessing}
                className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer disabled:opacity-50"
              >
                Generate Prod Order
              </button>
            </div>

            <div className="p-4 space-y-3 flex-1">
              {liveRecipeCalc && (
                <>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
                      <div className="text-[11px] text-slate-500">Planned Meals</div>
                      <div className="text-base font-bold font-mono text-slate-900">
                        {liveRecipeCalc.meals}
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
                      <div className="text-[11px] text-slate-500">Rice Vessels</div>
                      <div className="text-base font-bold font-mono text-indigo-700">
                        {liveRecipeCalc.riceVessels}
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
                      <div className="text-[11px] text-slate-500">Sambar Vessels</div>
                      <div className="text-base font-bold font-mono text-indigo-700">
                        {liveRecipeCalc.sambarVessels}
                      </div>
                    </div>
                  </div>

                  <div className="overflow-x-auto rounded-lg border border-slate-200">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-[11px] uppercase text-slate-500 border-b border-slate-200">
                        <tr>
                          <th className="px-3 py-2">Ingredient</th>
                          <th className="px-3 py-2 text-right">Per Meal</th>
                          <th className="px-3 py-2 text-right">Required</th>
                          <th className="px-3 py-2 text-right">D365 Stock</th>
                          <th className="px-3 py-2 text-right">Check</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {liveRecipeCalc.rows.map((row) => (
                          <tr key={row.sku} className={!row.sufficient ? 'bg-rose-50/60' : ''}>
                            <td className="px-3 py-1.5 font-medium text-slate-800">{row.name}</td>
                            <td className="px-3 py-1.5 text-right font-mono text-slate-500">
                              {row.gramsOrMlPerMeal} {row.unit === 'kg' ? 'g' : 'ml'}
                            </td>
                            <td className="px-3 py-1.5 text-right font-mono font-bold text-slate-900">
                              {row.required} {row.unit}
                            </td>
                            <td className="px-3 py-1.5 text-right font-mono text-slate-700">
                              {row.available} {row.unit}
                            </td>
                            <td className="px-3 py-1.5 text-right">
                              {row.sufficient ? (
                                <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                                  Ready
                                </span>
                              ) : (
                                <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700">
                                  Short
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}

              {state.productionOrders.length > 0 && (
                <div className="rounded-lg border border-indigo-200 bg-indigo-50/70 p-2.5 text-xs flex items-center justify-between">
                  <div>
                    Latest Order: <strong>{state.productionOrders[0].prodOrderNumber}</strong> •
                    Requisition: <strong>{state.productionOrders[0].requisitionNumber}</strong> •{' '}
                    <span className="font-semibold text-indigo-800">
                      {state.productionOrders[0].status}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* PANEL 4: PROACTIVE VOICE ALERTS & AUTO-PRINT */}
          <section className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/80 px-4 py-3">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-100 text-rose-700">
                  <Bell className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    4. Proactive Voice Alerts & Auto-Print Center
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Unprompted TTS ("Talking Without Asking") + instant printable slips
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() => handleSimulateAlert('indent_cutoff')}
                  className="rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                >
                  Simulate Cutoff Alert
                </button>
                <button
                  onClick={() => handleSimulateAlert('low_stock')}
                  className="rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-100 cursor-pointer"
                >
                  Simulate Low Stock
                </button>
                <button
                  onClick={() => handleSimulateAlert('kitchen_requisition')}
                  className="rounded-md border border-indigo-200 bg-indigo-50 px-2 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                >
                  Simulate Requisition
                </button>
              </div>
            </div>

            <div className="p-4 space-y-3 flex-1">
              {/* Alert Feed */}
              <div className="max-h-44 overflow-y-auto space-y-2 pr-1">
                {state.alerts.map((alert) => (
                  <div
                    key={alert.id}
                    className={`rounded-lg border p-2.5 text-xs ${
                      alert.severity === 'urgent'
                        ? 'border-rose-200 bg-rose-50/70'
                        : alert.severity === 'warning'
                        ? 'border-amber-200 bg-amber-50/70'
                        : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-700 border border-slate-200">
                          {alert.department}
                        </span>
                        <span className="font-semibold text-slate-900">{alert.title}</span>
                      </div>
                      <button
                        onClick={() => speak(alert.spokenMessage)}
                        className="inline-flex items-center gap-1 rounded bg-white px-1.5 py-0.5 text-[10px] font-medium text-indigo-700 border border-slate-200 hover:bg-indigo-50 cursor-pointer"
                      >
                        <Volume2 className="h-3 w-3" /> Replay
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-700 leading-relaxed">
                      "{alert.spokenMessage}"
                    </p>
                  </div>
                ))}
              </div>

              {/* Document Selector + Printable Slip Preview */}
              {state.documents.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {state.documents.map((doc) => (
                    <button
                      key={doc.id}
                      onClick={() => setSelectedDocId(doc.id)}
                      className={`rounded-md border px-2 py-1 text-[11px] font-medium cursor-pointer ${
                        activeDocument?.id === doc.id
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {doc.referenceNumber} ({doc.type.replace('_', ' ')})
                    </button>
                  ))}
                </div>
              )}

              <PrintableSlipView
                document={activeDocument}
                compact
                onPrintTriggered={handlePrintTriggered}
              />
            </div>
          </section>
        </div>
      </main>

      {/* Printable area stays mounted even during print */}
      <div className="hidden print:block">
        <PrintableSlipView document={activeDocument} isPrintTarget />
      </div>

      <HackathonDocsModal open={docsOpen} onClose={() => setDocsOpen(false)} />
    </div>
  );
}

export default App;
