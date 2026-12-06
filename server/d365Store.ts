import {
  AgentToolCallLog,
  Department,
  DocumentType,
  GRNRecord,
  InventoryItem,
  MaterialRequirement,
  PrintableDocument,
  ProactiveAlert,
  ProductionOrder,
  PurchaseOrder,
  RecipeConfig,
  SchoolIndent,
  VaniSyncState,
} from '../src/types.js';

function nowIso(): string {
  return new Date().toISOString();
}

function createInitialState(geminiConfigured: boolean): VaniSyncState {
  const now = nowIso();

  const inventory: InventoryItem[] = [
    {
      sku: 'SKU-RICE-01',
      name: 'Sona Masoori Rice',
      category: 'Grain',
      unit: 'kg',
      currentStock: 180,
      reorderThreshold: 250,
      lastUpdated: now,
    },
    {
      sku: 'SKU-DAL-01',
      name: 'Toor Dal',
      category: 'Lentil',
      unit: 'kg',
      currentStock: 190,
      reorderThreshold: 100,
      lastUpdated: now,
    },
    {
      sku: 'SKU-OIL-01',
      name: 'Sunflower Oil',
      category: 'Oil',
      unit: 'L',
      currentStock: 18,
      reorderThreshold: 30,
      lastUpdated: now,
    },
    {
      sku: 'SKU-VEG-01',
      name: 'Mixed Vegetables',
      category: 'Produce',
      unit: 'kg',
      currentStock: 310,
      reorderThreshold: 120,
      lastUpdated: now,
    },
    {
      sku: 'SKU-TAM-01',
      name: 'Tamarind Paste',
      category: 'Spice',
      unit: 'kg',
      currentStock: 42,
      reorderThreshold: 15,
      lastUpdated: now,
    },
    {
      sku: 'SKU-SAM-01',
      name: 'Sambar Masala Powder',
      category: 'Spice',
      unit: 'kg',
      currentStock: 38,
      reorderThreshold: 15,
      lastUpdated: now,
    },
  ];

  const purchaseOrders: PurchaseOrder[] = [
    {
      poNumber: 'PO-1024',
      vendor: 'Kaveri Agro Mills Pvt Ltd',
      status: 'OPEN',
      expectedDate: 'Today',
      items: [
        { sku: 'SKU-RICE-01', name: 'Sona Masoori Rice', orderedQty: 500, receivedQty: 0, unit: 'kg' },
        { sku: 'SKU-OIL-01', name: 'Sunflower Oil', orderedQty: 100, receivedQty: 0, unit: 'L' },
      ],
    },
    {
      poNumber: 'PO-1025',
      vendor: 'Deccan Pulses & Spices',
      status: 'OPEN',
      expectedDate: 'Tomorrow',
      items: [
        { sku: 'SKU-DAL-01', name: 'Toor Dal', orderedQty: 250, receivedQty: 0, unit: 'kg' },
        { sku: 'SKU-SAM-01', name: 'Sambar Masala Powder', orderedQty: 50, receivedQty: 0, unit: 'kg' },
      ],
    },
  ];

  const indents: SchoolIndent[] = [
    {
      id: 'IND-1',
      routeId: 'Route 4',
      routeName: 'Whitefield Corridor',
      schoolCode: 'SCH-401',
      schoolName: 'GHS Whitefield',
      expectedStudents: 420,
      studentCount: 0,
      riceVesselsReturned: 0,
      sambarVesselsReturned: 0,
      status: 'PENDING',
    },
    {
      id: 'IND-2',
      routeId: 'Route 4',
      routeName: 'Whitefield Corridor',
      schoolCode: 'SCH-402',
      schoolName: 'GHPS Hoodi',
      expectedStudents: 310,
      studentCount: 315,
      riceVesselsReturned: 4,
      sambarVesselsReturned: 3,
      status: 'LOGGED',
      loggedAt: now,
    },
    {
      id: 'IND-3',
      routeId: 'Route 4',
      routeName: 'Whitefield Corridor',
      schoolCode: 'SCH-403',
      schoolName: 'GHS Varthur',
      expectedStudents: 380,
      studentCount: 0,
      riceVesselsReturned: 0,
      sambarVesselsReturned: 0,
      status: 'PENDING',
    },
    {
      id: 'IND-4',
      routeId: 'Route 7',
      routeName: 'Yelahanka Cluster',
      schoolCode: 'SCH-701',
      schoolName: 'GHS Yelahanka',
      expectedStudents: 510,
      studentCount: 520,
      riceVesselsReturned: 5,
      sambarVesselsReturned: 4,
      status: 'LOGGED',
      loggedAt: now,
    },
    {
      id: 'IND-5',
      routeId: 'Route 7',
      routeName: 'Yelahanka Cluster',
      schoolCode: 'SCH-702',
      schoolName: 'GHPS Jakkur',
      expectedStudents: 290,
      studentCount: 0,
      riceVesselsReturned: 0,
      sambarVesselsReturned: 0,
      status: 'PENDING',
    },
    {
      id: 'IND-6',
      routeId: 'Route 12',
      routeName: 'Electronic City',
      schoolCode: 'SCH-1201',
      schoolName: 'GHS Bommanahalli',
      expectedStudents: 460,
      studentCount: 460,
      riceVesselsReturned: 4,
      sambarVesselsReturned: 3,
      status: 'LOGGED',
      loggedAt: now,
    },
  ];

  const recipe: RecipeConfig = {
    mealPlanName: 'Akshaya Patra Rice & Sambar Mid-Day Meal',
    riceVesselCapacityMeals: 120,
    sambarVesselCapacityMeals: 150,
    ingredients: [
      { sku: 'SKU-RICE-01', name: 'Sona Masoori Rice', gramsOrMlPerMeal: 110, unit: 'kg' },
      { sku: 'SKU-DAL-01', name: 'Toor Dal', gramsOrMlPerMeal: 30, unit: 'kg' },
      { sku: 'SKU-OIL-01', name: 'Sunflower Oil', gramsOrMlPerMeal: 8, unit: 'L' },
      { sku: 'SKU-VEG-01', name: 'Mixed Vegetables', gramsOrMlPerMeal: 65, unit: 'kg' },
      { sku: 'SKU-TAM-01', name: 'Tamarind Paste', gramsOrMlPerMeal: 6, unit: 'kg' },
      { sku: 'SKU-SAM-01', name: 'Sambar Masala Powder', gramsOrMlPerMeal: 7, unit: 'kg' },
    ],
  };

  const alerts: ProactiveAlert[] = [
    {
      id: 'ALT-INIT-1',
      timestamp: now,
      department: 'Store Gate',
      severity: 'warning',
      title: 'Low Stock Threshold: Rice & Sunflower Oil',
      spokenMessage:
        'Store Gate alert: Sona Masoori Rice is at 180 kilograms and Sunflower Oil is at 18 liters, below reorder threshold. PO-1024 is open for receiving.',
      sourceEvent: 'D365_STOCK_WATCHER',
      acknowledged: false,
    },
  ];

  return {
    kitchenName: 'Akshaya Patra — Bengaluru Central Kitchen (Unit 02)',
    shiftDate: new Date().toLocaleDateString('en-IN', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
    geminiConfigured,
    inventory,
    purchaseOrders,
    grns: [],
    indents,
    recipe,
    productionOrders: [],
    alerts,
    documents: [],
    recentToolCalls: [],
  };
}

export class D365Store {
  private state: VaniSyncState;
  private grnCounter = 4102;
  private prodCounter = 8801;
  private reqCounter = 3301;
  private alertCounter = 100;
  private docCounter = 500;
  private listeners: Set<(alert: ProactiveAlert) => void> = new Set();

  constructor(geminiConfigured: boolean) {
    this.state = createInitialState(geminiConfigured);
  }

  setGeminiConfigured(configured: boolean) {
    this.state.geminiConfigured = configured;
  }

  getState(): VaniSyncState {
    return structuredClone(this.state);
  }

  reset(geminiConfigured: boolean): VaniSyncState {
    this.grnCounter = 4102;
    this.prodCounter = 8801;
    this.reqCounter = 3301;
    this.alertCounter = 100;
    this.docCounter = 500;
    this.state = createInitialState(geminiConfigured);
    return this.getState();
  }

  subscribeAlerts(cb: (alert: ProactiveAlert) => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  private emitAlert(alert: ProactiveAlert) {
    for (const cb of this.listeners) {
      cb(alert);
    }
  }

  private recordToolCall(toolName: string, args: Record<string, unknown>, resultSummary: string): AgentToolCallLog {
    const entry: AgentToolCallLog = {
      toolName,
      args,
      resultSummary,
      timestamp: nowIso(),
    };
    this.state.recentToolCalls = [entry, ...this.state.recentToolCalls].slice(0, 20);
    return entry;
  }

  // Tool 1: create_grn_in_d365
  createGrnInD365(params: {
    poNumber: string;
    items: { itemNameOrSku: string; qty: number; unit?: string }[];
    receivedBy?: string;
  }) {
    const poCode = params.poNumber.toUpperCase().trim();
    const po =
      this.state.purchaseOrders.find((p) => p.poNumber.toUpperCase() === poCode) ??
      this.state.purchaseOrders[0];

    const resolvedItems: { sku: string; name: string; qty: number; unit: 'kg' | 'L' }[] = [];

    for (const reqItem of params.items) {
      const q = reqItem.itemNameOrSku.toLowerCase();
      const inv = this.state.inventory.find(
        (i) =>
          i.sku.toLowerCase() === q ||
          i.name.toLowerCase().includes(q) ||
          (q.includes('rice') && i.sku === 'SKU-RICE-01') ||
          (q.includes('oil') && i.sku === 'SKU-OIL-01') ||
          (q.includes('dal') && i.sku === 'SKU-DAL-01') ||
          (q.includes('masala') && i.sku === 'SKU-SAM-01') ||
          (q.includes('veg') && i.sku === 'SKU-VEG-01') ||
          (q.includes('tamarind') && i.sku === 'SKU-TAM-01')
      );

      if (inv) {
        const qtyNum = Number(reqItem.qty) || 0;
        inv.currentStock = Number((inv.currentStock + qtyNum).toFixed(2));
        inv.lastUpdated = nowIso();
        resolvedItems.push({ sku: inv.sku, name: inv.name, qty: qtyNum, unit: inv.unit });

        if (po) {
          const poLine = po.items.find((line) => line.sku === inv.sku);
          if (poLine) {
            poLine.receivedQty = Number((poLine.receivedQty + qtyNum).toFixed(2));
          }
        }
      }
    }

    if (po) {
      const allReceived = po.items.every((i) => i.receivedQty >= i.orderedQty);
      const anyReceived = po.items.some((i) => i.receivedQty > 0);
      po.status = allReceived ? 'RECEIVED' : anyReceived ? 'PARTIAL' : 'OPEN';
    }

    this.grnCounter += 1;
    const grnNumber = `GRN-2026-${this.grnCounter}`;
    const grn: GRNRecord = {
      grnNumber,
      poNumber: po ? po.poNumber : poCode,
      vendor: po ? po.vendor : 'Approved Supplier',
      receivedAt: nowIso(),
      receivedBy: params.receivedBy || 'Store Gate Voice Operator',
      items: resolvedItems,
      status: 'POSTED_TO_D365',
    };

    this.state.grns = [grn, ...this.state.grns];

    const doc = this.generatePrintableDocument({
      type: 'GRN_SLIP',
      referenceNumber: grnNumber,
    });

    const itemsSummary = resolvedItems.map((i) => `${i.qty} ${i.unit} ${i.name}`).join(' and ');
    const summary = `Posted ${grnNumber} against ${grn.poNumber} (${itemsSummary}). D365 inventory updated.`;
    this.recordToolCall('create_grn_in_d365', params, summary);

    const alert = this.triggerProactiveAlert({
      department: 'Planning & Kitchen',
      severity: 'info',
      title: `D365 Stock Updated via ${grnNumber}`,
      spokenMessage: `Store Gate posted ${grnNumber} against ${grn.poNumber} for ${itemsSummary}. Live D365 stock is now updated for kitchen planning.`,
      sourceEvent: 'GRN_POSTED',
    });

    return { grn, document: doc.document, alert, summary };
  }

  // Tool 2: log_school_indent
  logSchoolIndent(params: {
    schoolNameOrCode: string;
    routeId?: string;
    studentCount: number;
    riceVesselsReturned?: number;
    sambarVesselsReturned?: number;
  }) {
    const query = params.schoolNameOrCode.toLowerCase().trim();
    let target = this.state.indents.find(
      (s) =>
        s.schoolCode.toLowerCase() === query ||
        s.schoolName.toLowerCase().includes(query) ||
        query.includes(s.schoolName.toLowerCase().replace('ghs ', '').replace('ghps ', ''))
    );

    if (!target && params.routeId) {
      const routeNorm = params.routeId.toLowerCase().trim();
      target = this.state.indents.find(
        (s) => s.routeId.toLowerCase() === routeNorm && s.status === 'PENDING'
      );
    }

    if (!target) {
      target = {
        id: `IND-${this.state.indents.length + 1}`,
        routeId: params.routeId || 'Route 4',
        routeName: 'Custom Route',
        schoolCode: `SCH-${900 + this.state.indents.length}`,
        schoolName: params.schoolNameOrCode,
        expectedStudents: params.studentCount,
        studentCount: params.studentCount,
        riceVesselsReturned: params.riceVesselsReturned ?? 0,
        sambarVesselsReturned: params.sambarVesselsReturned ?? 0,
        status: 'LOGGED',
        loggedAt: nowIso(),
      };
      this.state.indents.push(target);
    } else {
      target.studentCount = Number(params.studentCount) || target.expectedStudents;
      target.riceVesselsReturned = Number(params.riceVesselsReturned ?? target.riceVesselsReturned);
      target.sambarVesselsReturned = Number(params.sambarVesselsReturned ?? target.sambarVesselsReturned);
      target.status = 'LOGGED';
      target.loggedAt = nowIso();
    }

    const pendingCount = this.state.indents.filter((i) => i.status === 'PENDING').length;
    const totalLoggedMeals = this.state.indents
      .filter((i) => i.status === 'LOGGED')
      .reduce((sum, i) => sum + i.studentCount, 0);

    const summary = `Logged ${target.schoolName} (${target.routeId}): ${target.studentCount} students, ${target.riceVesselsReturned} rice & ${target.sambarVesselsReturned} sambar vessels returned. Total logged meals: ${totalLoggedMeals}.`;
    this.recordToolCall('log_school_indent', params, summary);

    let alert: ProactiveAlert | undefined;
    if (pendingCount === 0) {
      alert = this.triggerProactiveAlert({
        department: 'Planning & Kitchen',
        severity: 'info',
        title: 'All School Indents Complete',
        spokenMessage: `All school indents are now logged for ${totalLoggedMeals} total meals. Kitchen planning can generate the Production Order.`,
        sourceEvent: 'INDENT_COMPLETE',
      });
    }

    return { indent: target, pendingCount, totalLoggedMeals, alert, summary };
  }

  // Tool 3: calculate_recipe_and_vessels
  calculateRecipeAndVessels(params?: { totalMeals?: number }) {
    const loggedMeals = this.state.indents
      .filter((i) => i.status === 'LOGGED')
      .reduce((sum, i) => sum + i.studentCount, 0);
    const totalMeals = params?.totalMeals && params.totalMeals > 0 ? params.totalMeals : loggedMeals || 1500;

    const riceVesselsRequired = Math.ceil(totalMeals / this.state.recipe.riceVesselCapacityMeals);
    const sambarVesselsRequired = Math.ceil(totalMeals / this.state.recipe.sambarVesselCapacityMeals);

    const requirements: MaterialRequirement[] = this.state.recipe.ingredients.map((ing) => {
      const requiredQty = Number(((totalMeals * ing.gramsOrMlPerMeal) / 1000).toFixed(2));
      const inv = this.state.inventory.find((i) => i.sku === ing.sku);
      const availableQty = inv ? inv.currentStock : 0;
      const sufficient = availableQty >= requiredQty;
      const shortfallQty = sufficient ? 0 : Number((requiredQty - availableQty).toFixed(2));
      return {
        sku: ing.sku,
        name: ing.name,
        requiredQty,
        availableQty,
        unit: ing.unit,
        sufficient,
        shortfallQty,
      };
    });

    const stockSufficient = requirements.every((r) => r.sufficient);
    const summary = `Calculated for ${totalMeals} meals: ${riceVesselsRequired} rice vessels, ${sambarVesselsRequired} sambar vessels. Stock sufficient: ${stockSufficient ? 'YES' : 'SHORTAGE DETECTED'}.`;
    this.recordToolCall('calculate_recipe_and_vessels', params ?? {}, summary);

    return {
      totalMeals,
      riceVesselsRequired,
      sambarVesselsRequired,
      stockSufficient,
      requirements,
      summary,
    };
  }

  // Tool 4: check_d365_inventory_and_create_prod_order
  checkD365InventoryAndCreateProdOrder(params?: { totalMeals?: number }) {
    const calc = this.calculateRecipeAndVessels(params);
    this.prodCounter += 1;
    this.reqCounter += 1;

    const prodOrderNumber = `PO-${this.prodCounter}`;
    const requisitionNumber = `REQ-${this.reqCounter}`;

    const prodOrder: ProductionOrder = {
      prodOrderNumber,
      requisitionNumber,
      createdAt: nowIso(),
      totalMeals: calc.totalMeals,
      riceVesselsRequired: calc.riceVesselsRequired,
      sambarVesselsRequired: calc.sambarVesselsRequired,
      stockSufficient: calc.stockSufficient,
      requirements: calc.requirements,
      status: calc.stockSufficient ? 'RELEASED_TO_KITCHEN' : 'AWAITING_STOCK',
    };

    this.state.productionOrders = [prodOrder, ...this.state.productionOrders];

    const pickListDoc = this.generatePrintableDocument({
      type: 'STORE_PICKLIST',
      referenceNumber: requisitionNumber,
    });
    const manifestDoc = this.generatePrintableDocument({
      type: 'VESSEL_MANIFEST',
      referenceNumber: prodOrderNumber,
    });

    const summary = `Created D365 Production Order ${prodOrderNumber} & Store Requisition ${requisitionNumber} for ${calc.totalMeals} meals (${calc.riceVesselsRequired} rice + ${calc.sambarVesselsRequired} sambar vessels). Status: ${prodOrder.status}.`;
    this.recordToolCall('check_d365_inventory_and_create_prod_order', params ?? {}, summary);

    const shortages = calc.requirements.filter((r) => !r.sufficient);
    const alert = this.triggerProactiveAlert({
      department: calc.stockSufficient ? 'Store Gate' : 'Command Center',
      severity: calc.stockSufficient ? 'info' : 'urgent',
      title: calc.stockSufficient
        ? `New Store Pick-List ${requisitionNumber} Ready`
        : `Stock Shortfall on ${prodOrderNumber}`,
      spokenMessage: calc.stockSufficient
        ? `Attention Store Gate: Material Requisition ${requisitionNumber} for Production Order ${prodOrderNumber} is ready for picking — ${calc.totalMeals} meals, ${calc.riceVesselsRequired} rice vessels and ${calc.sambarVesselsRequired} sambar vessels.`
        : `Urgent shortage alert for ${prodOrderNumber}: Missing ${shortages.map((s) => `${s.shortfallQty} ${s.unit} of ${s.name}`).join(', ')}. Please receive pending POs at Store Gate.`,
      sourceEvent: 'PROD_ORDER_CREATED',
    });

    return {
      productionOrder: prodOrder,
      documents: [pickListDoc.document, manifestDoc.document],
      alert,
      summary,
    };
  }

  // Tool 5: trigger_proactive_alert
  triggerProactiveAlert(params: {
    department: Department;
    severity: 'info' | 'warning' | 'urgent';
    title: string;
    spokenMessage: string;
    sourceEvent: string;
  }) {
    this.alertCounter += 1;
    const alert: ProactiveAlert = {
      id: `ALT-${this.alertCounter}`,
      timestamp: nowIso(),
      department: params.department,
      severity: params.severity,
      title: params.title,
      spokenMessage: params.spokenMessage,
      sourceEvent: params.sourceEvent,
      acknowledged: false,
    };
    this.state.alerts = [alert, ...this.state.alerts].slice(0, 25);
    this.emitAlert(alert);
    this.recordToolCall('trigger_proactive_alert', params, `Dispatched ${params.severity.toUpperCase()} alert to ${params.department}: ${params.title}`);
    return alert;
  }

  // Tool 6: generate_printable_document
  generatePrintableDocument(params: { type: DocumentType; referenceNumber?: string }) {
    this.docCounter += 1;
    const id = `DOC-${this.docCounter}`;
    let title = 'Document';
    let ref = params.referenceNumber || `REF-${this.docCounter}`;
    let payload: Record<string, unknown> = {};

    if (params.type === 'GRN_SLIP') {
      const grn =
        this.state.grns.find((g) => g.grnNumber === ref) || this.state.grns[0];
      title = `Goods Receipt Note (GRN) — ${grn?.grnNumber ?? ref}`;
      ref = grn?.grnNumber ?? ref;
      payload = {
        kitchenName: this.state.kitchenName,
        grn,
      };
    } else if (params.type === 'STORE_PICKLIST') {
      const prod =
        this.state.productionOrders.find((p) => p.requisitionNumber === ref) ||
        this.state.productionOrders[0];
      title = `Store Material Pick-List — ${prod?.requisitionNumber ?? ref}`;
      ref = prod?.requisitionNumber ?? ref;
      payload = {
        kitchenName: this.state.kitchenName,
        productionOrder: prod,
      };
    } else if (params.type === 'VESSEL_MANIFEST') {
      const prod =
        this.state.productionOrders.find((p) => p.prodOrderNumber === ref) ||
        this.state.productionOrders[0];
      title = `Route Vessel Dispatch Manifest — ${prod?.prodOrderNumber ?? ref}`;
      ref = prod?.prodOrderNumber ?? ref;
      payload = {
        kitchenName: this.state.kitchenName,
        productionOrder: prod,
        schools: this.state.indents.filter((i) => i.status === 'LOGGED'),
        riceCapacity: this.state.recipe.riceVesselCapacityMeals,
        sambarCapacity: this.state.recipe.sambarVesselCapacityMeals,
      };
    }

    const doc: PrintableDocument = {
      id,
      type: params.type,
      title,
      referenceNumber: ref,
      createdAt: nowIso(),
      payload,
    };

    this.state.documents = [doc, ...this.state.documents].slice(0, 15);
    this.recordToolCall('generate_printable_document', params, `Generated ${doc.title}`);
    return { document: doc };
  }

  acknowledgeAlert(alertId: string) {
    const found = this.state.alerts.find((a) => a.id === alertId);
    if (found) found.acknowledged = true;
    return this.getState();
  }

  simulateCutoffOrRequisitionEvent(scenario: 'indent_cutoff' | 'low_stock' | 'kitchen_requisition') {
    if (scenario === 'indent_cutoff') {
      const pendingSchools = this.state.indents.filter((i) => i.status === 'PENDING');
      const names = pendingSchools.map((s) => `${s.schoolName} (${s.routeId})`).join(', ');
      const msg =
        pendingSchools.length > 0
          ? `Proactive cutoff reminder for Field Logistics: ${pendingSchools.length} schools still have pending indents before the 4 PM cutoff — ${names}. Please speak your headcounts now.`
          : `Field Logistics update: All 6 schools have submitted their indents before cutoff. Planning & Kitchen can finalize today's Production Order.`;
      return this.triggerProactiveAlert({
        department: 'Field Logistics',
        severity: pendingSchools.length > 0 ? 'urgent' : 'info',
        title:
          pendingSchools.length > 0
            ? `4 PM Indent Cutoff: ${pendingSchools.length} Schools Pending`
            : 'All Route Indents Verified',
        spokenMessage: msg,
        sourceEvent: 'CUTOFF_TIMER',
      });
    }

    if (scenario === 'low_stock') {
      const lowItems = this.state.inventory.filter((i) => i.currentStock < i.reorderThreshold);
      const msg =
        lowItems.length > 0
          ? `Store Gate proactive alert: ${lowItems.map((i) => `${i.name} at ${i.currentStock} ${i.unit}`).join(' and ')} ${lowItems.length === 1 ? 'is' : 'are'} below safety threshold. Expedite open PO receiving.`
          : `Store Gate stock check: All 6 core ingredients are above safety reorder thresholds.`;
      return this.triggerProactiveAlert({
        department: 'Store Gate',
        severity: lowItems.length > 0 ? 'warning' : 'info',
        title: lowItems.length > 0 ? 'Low-Stock Safety Threshold Alert' : 'Inventory Healthy',
        spokenMessage: msg,
        sourceEvent: 'INVENTORY_THRESHOLD_MONITOR',
      });
    }

    const latestProd = this.state.productionOrders[0];
    const msg = latestProd
      ? `Store Gate requisition reminder: Production Order ${latestProd.prodOrderNumber} requires immediate staging of ${latestProd.riceVesselsRequired} rice vessels and ${latestProd.sambarVesselsRequired} sambar vessels. Pick-list ${latestProd.requisitionNumber} is ready to print.`
      : `Planning & Kitchen alert: ${this.state.indents.filter((i) => i.status === 'LOGGED').reduce((s, i) => s + i.studentCount, 0)} student meals are logged. Say "Generate production order" to release the store pick-list.`;
    return this.triggerProactiveAlert({
      department: 'Planning & Kitchen',
      severity: 'info',
      title: latestProd ? `Stage ${latestProd.requisitionNumber} for Kitchen` : 'Ready for Production Order',
      spokenMessage: msg,
      sourceEvent: 'KITCHEN_REQUISITION_DISPATCH',
    });
  }
}
