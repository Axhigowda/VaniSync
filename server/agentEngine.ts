import { D365Store } from './d365Store.js';
import {
  AgentToolCallLog,
  DocumentType,
  PrintableDocument,
  ProactiveAlert,
  VoiceCommandResponse,
} from '../src/types.js';

const SYSTEM_INSTRUCTION = `You are VaniSync, a voice-driven agentic operations assistant for Akshaya Patra high-volume mid-day meal kitchens integrated with Microsoft Dynamics 365 (D365).
You coordinate four departments: Store Gate, Field Logistics, Planning & Kitchen, and Command Center.

MULTILINGUAL INPUT -> ENGLISH-ONLY OUTPUT RULE:
The operator may speak in Kannada (kn-IN), Hindi (hi-IN), Tamil (ta-IN), Telugu (te-IN), English (en-IN), or mixed code-switched speech.
Regardless of the input language, you MUST:
1. Extract the structured operational entities (PO number, English ingredient names, quantities, route/school names, student headcounts, returned rice/sambar vessel counts).
2. Call the appropriate tool(s) using canonical English values.
3. Always reply strictly in concise, natural English (1-3 sentences) suitable for English Text-to-Speech, citing exact reference numbers (GRN, PO, Requisition, vessel counts). All D365 updates, alerts, and printable slips are strictly in English.

Tool mapping:
- Incoming inventory / GRN / PO receiving -> create_grn_in_d365
- School or route meal indent / student headcount / returned vessels -> log_school_indent
- Recipe / ingredient / vessel calculation -> calculate_recipe_and_vessels
- Check D365 stock and create Production Order / Store Pick-List / Vessel Manifest -> check_d365_inventory_and_create_prod_order
- Proactive alert -> trigger_proactive_alert
- Printable slip/manifest -> generate_printable_document`;

const GEMINI_TOOLS = [
  {
    functionDeclarations: [
      {
        name: 'create_grn_in_d365',
        description:
          'Validate incoming inventory against a D365 Purchase Order, update live D365 stock, generate a GRN number, and create a printable English GRN slip.',
        parameters: {
          type: 'OBJECT',
          properties: {
            poNumber: { type: 'STRING', description: 'Purchase Order number, e.g. PO-1024' },
            items: {
              type: 'ARRAY',
              items: {
                type: 'OBJECT',
                properties: {
                  itemNameOrSku: { type: 'STRING', description: 'Canonical English ingredient name or SKU' },
                  qty: { type: 'NUMBER', description: 'Quantity received' },
                  unit: { type: 'STRING', description: 'Unit such as kg or L' },
                },
                required: ['itemNameOrSku', 'qty'],
              },
            },
          },
          required: ['poNumber', 'items'],
        },
      },
      {
        name: 'log_school_indent',
        description:
          'Log next-day student meal headcount and returned rice/sambar vessels for a school or route.',
        parameters: {
          type: 'OBJECT',
          properties: {
            schoolNameOrCode: { type: 'STRING', description: 'English school name or code, e.g. GHS Whitefield' },
            routeId: { type: 'STRING', description: 'Route identifier, e.g. Route 4' },
            studentCount: { type: 'NUMBER', description: 'Number of students for tomorrow' },
            riceVesselsReturned: { type: 'NUMBER', description: 'Empty rice vessels returned' },
            sambarVesselsReturned: { type: 'NUMBER', description: 'Empty sambar vessels returned' },
          },
          required: ['schoolNameOrCode', 'studentCount'],
        },
      },
      {
        name: 'calculate_recipe_and_vessels',
        description:
          'Compute required raw material quantities and rice/sambar vessel counts from logged indents or a specified meal count.',
        parameters: {
          type: 'OBJECT',
          properties: {
            totalMeals: { type: 'NUMBER', description: 'Optional override for total meals' },
          },
        },
      },
      {
        name: 'check_d365_inventory_and_create_prod_order',
        description:
          'Check live D365 inventory against recipe requirements, create a Production Order and Store Material Requisition, and generate Store Pick-List and Route Vessel Manifest.',
        parameters: {
          type: 'OBJECT',
          properties: {
            totalMeals: { type: 'NUMBER', description: 'Optional override for total meals' },
          },
        },
      },
      {
        name: 'trigger_proactive_alert',
        description: 'Push an unprompted English TTS alert to a department console.',
        parameters: {
          type: 'OBJECT',
          properties: {
            department: {
              type: 'STRING',
              enum: ['Store Gate', 'Field Logistics', 'Planning & Kitchen', 'Command Center'],
            },
            severity: { type: 'STRING', enum: ['info', 'warning', 'urgent'] },
            title: { type: 'STRING' },
            spokenMessage: { type: 'STRING' },
            sourceEvent: { type: 'STRING' },
          },
          required: ['department', 'severity', 'title', 'spokenMessage', 'sourceEvent'],
        },
      },
      {
        name: 'generate_printable_document',
        description: 'Generate a printable English GRN Slip, Store Pick-List, or Route Vessel Manifest.',
        parameters: {
          type: 'OBJECT',
          properties: {
            type: { type: 'STRING', enum: ['GRN_SLIP', 'STORE_PICKLIST', 'VESSEL_MANIFEST'] },
            referenceNumber: { type: 'STRING' },
          },
          required: ['type'],
        },
      },
    ],
  },
];

function executeTool(
  store: D365Store,
  name: string,
  args: Record<string, unknown>,
  collectedDocs: PrintableDocument[],
  collectedAlerts: ProactiveAlert[],
  collectedLogs: AgentToolCallLog[]
): Record<string, unknown> {
  const ts = new Date().toISOString();
  if (name === 'create_grn_in_d365') {
    const res = store.createGrnInD365(args as Parameters<D365Store['createGrnInD365']>[0]);
    if (res.document) collectedDocs.push(res.document);
    if (res.alert) collectedAlerts.push(res.alert);
    collectedLogs.push({ toolName: name, args, resultSummary: res.summary, timestamp: ts });
    return {
      ok: true,
      grnNumber: res.grn.grnNumber,
      poNumber: res.grn.poNumber,
      items: res.grn.items,
      summary: res.summary,
    };
  }
  if (name === 'log_school_indent') {
    const res = store.logSchoolIndent(args as Parameters<D365Store['logSchoolIndent']>[0]);
    if (res.alert) collectedAlerts.push(res.alert);
    collectedLogs.push({ toolName: name, args, resultSummary: res.summary, timestamp: ts });
    return {
      ok: true,
      indent: res.indent,
      pendingCount: res.pendingCount,
      totalLoggedMeals: res.totalLoggedMeals,
      summary: res.summary,
    };
  }
  if (name === 'calculate_recipe_and_vessels') {
    const res = store.calculateRecipeAndVessels(
      args as Parameters<D365Store['calculateRecipeAndVessels']>[0]
    );
    collectedLogs.push({ toolName: name, args, resultSummary: res.summary, timestamp: ts });
    return { ok: true, ...res };
  }
  if (name === 'check_d365_inventory_and_create_prod_order') {
    const res = store.checkD365InventoryAndCreateProdOrder(
      args as Parameters<D365Store['checkD365InventoryAndCreateProdOrder']>[0]
    );
    collectedDocs.push(...res.documents);
    if (res.alert) collectedAlerts.push(res.alert);
    collectedLogs.push({ toolName: name, args, resultSummary: res.summary, timestamp: ts });
    return { ok: true, productionOrder: res.productionOrder, summary: res.summary };
  }
  if (name === 'trigger_proactive_alert') {
    const alert = store.triggerProactiveAlert(
      args as Parameters<D365Store['triggerProactiveAlert']>[0]
    );
    collectedAlerts.push(alert);
    collectedLogs.push({ toolName: name, args, resultSummary: alert.title, timestamp: ts });
    return { ok: true, alert };
  }
  if (name === 'generate_printable_document') {
    const res = store.generatePrintableDocument(
      args as Parameters<D365Store['generatePrintableDocument']>[0]
    );
    collectedDocs.push(res.document);
    collectedLogs.push({ toolName: name, args, resultSummary: res.document.title, timestamp: ts });
    return { ok: true, document: res.document };
  }
  return { ok: false, error: `Unknown tool: ${name}` };
}

async function runWithGemini(
  store: D365Store,
  transcript: string,
  apiKey: string,
  inputLanguage?: string
): Promise<VoiceCommandResponse | null> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
    apiKey
  )}`;

  const stateSnapshot = store.getState();
  const contextPrompt = `Current D365 Snapshot:
- Open POs: ${stateSnapshot.purchaseOrders.map((p) => `${p.poNumber} (${p.status})`).join(', ')}
- Schools: ${stateSnapshot.indents.map((s) => `${s.schoolName} [${s.routeId}, ${s.status}, ${s.studentCount} students]`).join('; ')}
- Logged total meals: ${stateSnapshot.indents.filter((i) => i.status === 'LOGGED').reduce((a, b) => a + b.studentCount, 0)}
- Voice Input Language: ${inputLanguage || 'en-IN'}

User voice transcript: "${transcript}"
Remember: Understand any Indian language above, execute tools with English names, and respond strictly in English.`;

  const contents: unknown[] = [{ role: 'user', parts: [{ text: contextPrompt }] }];
  const collectedDocs: PrintableDocument[] = [];
  const collectedAlerts: ProactiveAlert[] = [];
  const collectedLogs: AgentToolCallLog[] = [];

  for (let turn = 0; turn < 3; turn++) {
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
        contents,
        tools: GEMINI_TOOLS,
        generationConfig: { temperature: 0.2 },
      }),
    });

    if (!resp.ok) {
      return null;
    }

    const data = (await resp.json()) as {
      candidates?: {
        content?: {
          parts?: Array<{
            text?: string;
            functionCall?: { name: string; args: Record<string, unknown> };
          }>;
        };
      }[];
    };

    const parts = data.candidates?.[0]?.content?.parts ?? [];
    const fnCalls = parts.filter((p) => p.functionCall);

    if (fnCalls.length === 0) {
      const textReply = parts
        .map((p) => p.text)
        .filter(Boolean)
        .join(' ')
        .trim();
      return {
        ok: true,
        transcript,
        mode: 'gemini',
        spokenReply: textReply || 'Command processed in Dynamics 365.',
        toolCalls: collectedLogs,
        generatedDocuments: collectedDocs,
        triggeredAlerts: collectedAlerts,
        state: store.getState(),
      };
    }

    contents.push({ role: 'model', parts });

    const fnResponseParts = fnCalls.map((fc) => {
      const call = fc.functionCall!;
      const result = executeTool(
        store,
        call.name,
        call.args ?? {},
        collectedDocs,
        collectedAlerts,
        collectedLogs
      );
      return {
        functionResponse: {
          name: call.name,
          response: result,
        },
      };
    });

    contents.push({ role: 'user', parts: fnResponseParts });
  }

  return null;
}

/**
 * Normalizes multilingual keywords (Kannada, Hindi, Tamil, Telugu) into canonical English tokens
 * so the deterministic fallback parser works reliably even without a Gemini API key.
 */
function normalizeMultilingualTranscript(raw: string): string {
  const replacements: [RegExp, string][] = [
    // Conjunctions
    [/ಮತ್ತು|और|மற்றும்|మరియు/gi, 'and'],

    // Kannada
    [/(?:ಸೋನಾ\s*ಮಸೂರಿ\s*)?ಅಕ್ಕಿ|ಸೋನಾ\s*ಮಸೂರಿ/gi, 'Sona Masoori rice'],
    [/(?:ಸನ್‌?ಫ್ಲವರ್\s*)?ಎಣ್ಣೆ|ಸನ್‌?ಫ್ಲವರ್\s*ಆಯಿಲ್/gi, 'sunflower oil'],
    [/(?:ತೊಗರಿ\s*)?ಬೇಳೆ/gi, 'toor dal'],
    [/ಕೆಜಿ/gi, 'kg'],
    [/ಲೀಟರ್/gi, 'liters'],
    [/ಬಂದಿದೆ|ಸ್ವೀಕರಿಸಲಾಗಿದೆ/gi, 'received'],
    [/ವೈಟ್‌?ಫೀಲ್ಡ್/gi, 'GHS Whitefield'],
    [/ವರ್ತೂರು/gi, 'GHS Varthur'],
    [/ಜಕ್ಕೂರು/gi, 'GHPS Jakkur'],
    [/ರೂಟ್/gi, 'Route'],
    [/ವಿದ್ಯಾರ್ಥಿಗಳು|ಮಕ್ಕಳು/gi, 'students'],
    [/ಅನ್ನದ\s*ಪಾತ್ರೆ|ರೈಸ್\s*ವೆಸಲ್/gi, 'rice vessels'],
    [/ಸಾಂಬಾರ್\s*ಪಾತ್ರೆ|ಸಾಂಬಾರ್\s*ವೆಸಲ್/gi, 'sambar vessels'],
    [/ವಾಪಸ್/gi, 'returned'],
    [/ಉತ್ಪಾದನೆ|ಪ್ರೊಡಕ್ಷನ್\s*ಆರ್ಡರ್/gi, 'production order'],

    // Hindi
    [/(?:सोना\s*मसूरी\s*)?चावल|सोना\s*मसूरी/gi, 'Sona Masoori rice'],
    [/(?:सनफ्लावर\s*)?तेल|सनफ्लावर\s*ऑयल/gi, 'sunflower oil'],
    [/(?:तूर\s*)?दाल/gi, 'toor dal'],
    [/किलो/gi, 'kg'],
    [/लीटर/gi, 'liters'],
    [/मिला|प्राप्त\s*हुआ|आया\s*है/gi, 'received'],
    [/व्हाइटफील्ड/gi, 'GHS Whitefield'],
    [/वर्तुर/gi, 'GHS Varthur'],
    [/जक्कूर/gi, 'GHPS Jakkur'],
    [/रूट/gi, 'Route'],
    [/बच्चे|छात्र|स्टूडेंट्स/gi, 'students'],
    [/चावल\s*के\s*बर्तन/gi, 'rice vessels'],
    [/सांबर\s*के\s*बर्तन/gi, 'sambar vessels'],
    [/वापस/gi, 'returned'],
    [/प्रोडक्शन\s*ऑर्डर/gi, 'production order'],

    // Tamil
    [/அரிசி/gi, 'Sona Masoori rice'],
    [/எண்ணெய்/gi, 'sunflower oil'],
    [/பருப்பு/gi, 'toor dal'],
    [/கிலோ/gi, 'kg'],
    [/லிட்டர்/gi, 'liters'],
    [/வந்தது|பெறப்பட்டது/gi, 'received'],
    [/மாணவர்கள்/gi, 'students'],

    // Telugu
    [/బియ్యం/gi, 'Sona Masoori rice'],
    [/నూనె/gi, 'sunflower oil'],
    [/పప్పు/gi, 'toor dal'],
    [/కిలో/gi, 'kg'],
    [/లీటర్లు/gi, 'liters'],
    [/వచ్చింది/gi, 'received'],
    [/విద్యార్థులు/gi, 'students'],
  ];

  let out = raw;
  for (const [pattern, replacement] of replacements) {
    out = out.replace(pattern, ` ${replacement} `);
  }
  return out.replace(/\s+/g, ' ').trim();
}

function runDeterministicAgent(store: D365Store, rawTranscript: string): VoiceCommandResponse {
  const transcript = normalizeMultilingualTranscript(rawTranscript);
  const lower = transcript.toLowerCase();
  const collectedDocs: PrintableDocument[] = [];
  const collectedAlerts: ProactiveAlert[] = [];
  const collectedLogs: AgentToolCallLog[] = [];

  // 1. Check for GRN / receiving voice intent
  if (
    lower.includes('received') ||
    lower.includes('grn') ||
    lower.includes('po-') ||
    lower.includes('po ')
  ) {
    const poMatch = transcript.match(/PO[-\s]?(\d{3,5})/i);
    const poNumber = poMatch ? `PO-${poMatch[1]}` : 'PO-1024';

    const items: { itemNameOrSku: string; qty: number; unit?: string }[] = [];
    const qtyItemRegex =
      /(\d+(?:\.\d+)?)\s*(?:kg|kgs|kilograms?|l|liters?|litres?)\s+(?:of\s+)?([a-zA-Z\s]+?)(?=\s+and\s+|\s+against\s+|\s+on\s+|,|$)/gi;

    let match: RegExpExecArray | null;
    while ((match = qtyItemRegex.exec(transcript)) !== null) {
      const qty = parseFloat(match[1]);
      const name = match[2].trim();
      if (qty > 0 && name.length > 1) {
        items.push({ itemNameOrSku: name, qty });
      }
    }

    if (items.length === 0) {
      // Fallback: extract any numbers paired with rice/oil/dal in multilingual phrasing
      const riceNum = transcript.match(/(\d+)\s*(?:kg|liters?)?\s*(?:Sona Masoori rice|rice)/i);
      const oilNum = transcript.match(/(\d+)\s*(?:liters?|kg)?\s*(?:sunflower oil|oil)/i);
      const dalNum = transcript.match(/(\d+)\s*(?:kg)?\s*(?:toor dal|dal)/i);
      if (riceNum) items.push({ itemNameOrSku: 'Sona Masoori Rice', qty: Number(riceNum[1]), unit: 'kg' });
      if (oilNum) items.push({ itemNameOrSku: 'Sunflower Oil', qty: Number(oilNum[1]), unit: 'L' });
      if (dalNum) items.push({ itemNameOrSku: 'Toor Dal', qty: Number(dalNum[1]), unit: 'kg' });
    }

    if (items.length === 0) {
      items.push({ itemNameOrSku: 'Sona Masoori Rice', qty: 500, unit: 'kg' });
      items.push({ itemNameOrSku: 'Sunflower Oil', qty: 100, unit: 'L' });
    }

    const res = executeTool(
      store,
      'create_grn_in_d365',
      { poNumber, items },
      collectedDocs,
      collectedAlerts,
      collectedLogs
    );

    const grnNum = res.grnNumber as string;
    const itemDesc = items.map((i) => `${i.qty} ${i.itemNameOrSku}`).join(' and ');
    return {
      ok: true,
      transcript: rawTranscript,
      mode: 'deterministic_agent',
      spokenReply: `Confirmed. Posted ${grnNum} against ${poNumber} for ${itemDesc}. Live D365 stock is updated and your English GRN slip is ready to print.`,
      toolCalls: collectedLogs,
      generatedDocuments: collectedDocs,
      triggeredAlerts: collectedAlerts,
      state: store.getState(),
    };
  }

  // 2. Check for School / Route Indent intent
  if (
    lower.includes('student') ||
    lower.includes('route') ||
    lower.includes('school') ||
    lower.includes('ghs') ||
    lower.includes('ghps') ||
    lower.includes('indent') ||
    lower.includes('vessel')
  ) {
    const routeMatch = transcript.match(/route\s*(\d+)/i);
    const routeId = routeMatch ? `Route ${routeMatch[1]}` : undefined;

    const studentMatch = transcript.match(/(\d{2,4})\s*(?:students?|meals?|kids?|children)/i);
    const studentCount = studentMatch ? parseInt(studentMatch[1], 10) : 420;

    const riceVesselMatch = transcript.match(/(\d+)\s*rice\s*vessels?/i);
    const sambarVesselMatch = transcript.match(/(\d+)\s*sambar\s*vessels?/i);

    const schoolMatch = transcript.match(/(?:ghs|ghps)\s+[a-zA-Z]+/i);
    let schoolNameOrCode = schoolMatch ? schoolMatch[0].trim() : '';

    if (!schoolNameOrCode) {
      const state = store.getState();
      const matchedByName = state.indents.find((s) =>
        lower.includes(s.schoolName.toLowerCase().replace('ghs ', '').replace('ghps ', ''))
      );
      schoolNameOrCode = matchedByName ? matchedByName.schoolName : 'GHS Whitefield';
    }

    const res = executeTool(
      store,
      'log_school_indent',
      {
        schoolNameOrCode,
        routeId,
        studentCount,
        riceVesselsReturned: riceVesselMatch ? parseInt(riceVesselMatch[1], 10) : 5,
        sambarVesselsReturned: sambarVesselMatch ? parseInt(sambarVesselMatch[1], 10) : 4,
      },
      collectedDocs,
      collectedAlerts,
      collectedLogs
    );

    const indent = res.indent as { schoolName: string; routeId: string; studentCount: number };
    const totalMeals = res.totalLoggedMeals as number;
    return {
      ok: true,
      transcript: rawTranscript,
      mode: 'deterministic_agent',
      spokenReply: `Indent logged for ${indent.schoolName} on ${indent.routeId}: ${indent.studentCount} students. Total confirmed meals now ${totalMeals}.`,
      toolCalls: collectedLogs,
      generatedDocuments: collectedDocs,
      triggeredAlerts: collectedAlerts,
      state: store.getState(),
    };
  }

  // 3. Check for Production Order / Pick-List / Recipe & Vessels
  if (
    lower.includes('production') ||
    lower.includes('requisition') ||
    lower.includes('pick') ||
    lower.includes('manifest') ||
    lower.includes('release') ||
    lower.includes('plan') ||
    lower.includes('calculate') ||
    lower.includes('recipe')
  ) {
    const mealMatch = transcript.match(/(\d{3,5})\s*(?:meals?|students?)/i);
    const totalMeals = mealMatch ? parseInt(mealMatch[1], 10) : undefined;

    const res = executeTool(
      store,
      'check_d365_inventory_and_create_prod_order',
      totalMeals ? { totalMeals } : {},
      collectedDocs,
      collectedAlerts,
      collectedLogs
    );

    const po = res.productionOrder as {
      prodOrderNumber: string;
      requisitionNumber: string;
      totalMeals: number;
      riceVesselsRequired: number;
      sambarVesselsRequired: number;
      stockSufficient: boolean;
    };

    const statusMsg = po.stockSufficient
      ? `All ingredients are in stock. Released to kitchen with Store Pick-List ${po.requisitionNumber} and Route Vessel Manifest ready to print.`
      : `Warning: Stock shortfall detected on some ingredients. Check Store Gate receiving.`;

    return {
      ok: true,
      transcript: rawTranscript,
      mode: 'deterministic_agent',
      spokenReply: `Production Order ${po.prodOrderNumber} created for ${po.totalMeals} meals, requiring ${po.riceVesselsRequired} rice vessels and ${po.sambarVesselsRequired} sambar vessels. ${statusMsg}`,
      toolCalls: collectedLogs,
      generatedDocuments: collectedDocs,
      triggeredAlerts: collectedAlerts,
      state: store.getState(),
    };
  }

  // 4. Print / Document request
  if (lower.includes('print') || lower.includes('slip')) {
    const docType: DocumentType = lower.includes('grn')
      ? 'GRN_SLIP'
      : lower.includes('manifest') || lower.includes('vessel')
      ? 'VESSEL_MANIFEST'
      : 'STORE_PICKLIST';
    const res = executeTool(
      store,
      'generate_printable_document',
      { type: docType },
      collectedDocs,
      collectedAlerts,
      collectedLogs
    );
    const doc = res.document as PrintableDocument;
    return {
      ok: true,
      transcript: rawTranscript,
      mode: 'deterministic_agent',
      spokenReply: `Prepared ${doc.title} for printing in English.`,
      toolCalls: collectedLogs,
      generatedDocuments: collectedDocs,
      triggeredAlerts: collectedAlerts,
      state: store.getState(),
    };
  }

  // Fallback: run recipe calculation summary
  const calc = executeTool(
    store,
    'calculate_recipe_and_vessels',
    {},
    collectedDocs,
    collectedAlerts,
    collectedLogs
  );
  return {
    ok: true,
    transcript: rawTranscript,
    mode: 'deterministic_agent',
    spokenReply: `Current kitchen plan is ${calc.totalMeals} meals, needing ${calc.riceVesselsRequired} rice vessels and ${calc.sambarVesselsRequired} sambar vessels. Say "Generate production order" to release to D365.`,
    toolCalls: collectedLogs,
    generatedDocuments: collectedDocs,
    triggeredAlerts: collectedAlerts,
    state: store.getState(),
  };
}

export async function processVoiceCommand(
  store: D365Store,
  transcript: string,
  runtimeGeminiKey?: string,
  inputLanguage?: string
): Promise<VoiceCommandResponse> {
  const apiKey = (runtimeGeminiKey || process.env.GEMINI_API_KEY || '').trim();
  if (apiKey) {
    try {
      const geminiResult = await runWithGemini(store, transcript, apiKey, inputLanguage);
      if (geminiResult) {
        return geminiResult;
      }
    } catch {
      // Fallback cleanly to deterministic agentic executor
    }
  }
  return runDeterministicAgent(store, transcript);
}
