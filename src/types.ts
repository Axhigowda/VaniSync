export type Department =
  | 'Store Gate'
  | 'Field Logistics'
  | 'Planning & Kitchen'
  | 'Command Center';

export interface InventoryItem {
  sku: string;
  name: string;
  category: 'Grain' | 'Lentil' | 'Oil' | 'Spice' | 'Produce';
  unit: 'kg' | 'L';
  currentStock: number;
  reorderThreshold: number;
  lastUpdated: string;
}

export interface PurchaseOrderItem {
  sku: string;
  name: string;
  orderedQty: number;
  receivedQty: number;
  unit: 'kg' | 'L';
}

export interface PurchaseOrder {
  poNumber: string;
  vendor: string;
  status: 'OPEN' | 'PARTIAL' | 'RECEIVED';
  expectedDate: string;
  items: PurchaseOrderItem[];
}

export interface GRNRecord {
  grnNumber: string;
  poNumber: string;
  vendor: string;
  receivedAt: string;
  receivedBy: string;
  items: {
    sku: string;
    name: string;
    qty: number;
    unit: 'kg' | 'L';
  }[];
  status: 'POSTED_TO_D365';
}

export interface SchoolIndent {
  id: string;
  routeId: string;
  routeName: string;
  schoolCode: string;
  schoolName: string;
  expectedStudents: number;
  studentCount: number;
  riceVesselsReturned: number;
  sambarVesselsReturned: number;
  status: 'PENDING' | 'LOGGED';
  loggedAt?: string;
}

export interface RecipeIngredientRatio {
  sku: string;
  name: string;
  gramsOrMlPerMeal: number; // grams for kg items, ml for L items
  unit: 'kg' | 'L';
}

export interface RecipeConfig {
  mealPlanName: string;
  riceVesselCapacityMeals: number;
  sambarVesselCapacityMeals: number;
  ingredients: RecipeIngredientRatio[];
}

export interface MaterialRequirement {
  sku: string;
  name: string;
  requiredQty: number;
  availableQty: number;
  unit: 'kg' | 'L';
  sufficient: boolean;
  shortfallQty: number;
}

export interface ProductionOrder {
  prodOrderNumber: string;
  requisitionNumber: string;
  createdAt: string;
  totalMeals: number;
  riceVesselsRequired: number;
  sambarVesselsRequired: number;
  stockSufficient: boolean;
  requirements: MaterialRequirement[];
  status: 'RELEASED_TO_KITCHEN' | 'AWAITING_STOCK';
}

export interface ProactiveAlert {
  id: string;
  timestamp: string;
  department: Department;
  severity: 'info' | 'warning' | 'urgent';
  title: string;
  spokenMessage: string;
  sourceEvent: string;
  acknowledged: boolean;
}

export type DocumentType = 'GRN_SLIP' | 'STORE_PICKLIST' | 'VESSEL_MANIFEST';

export interface PrintableDocument {
  id: string;
  type: DocumentType;
  title: string;
  referenceNumber: string;
  createdAt: string;
  payload: Record<string, unknown>;
}

export interface AgentToolCallLog {
  toolName: string;
  args: Record<string, unknown>;
  resultSummary: string;
  timestamp: string;
}

export interface VaniSyncState {
  kitchenName: string;
  shiftDate: string;
  geminiConfigured: boolean;
  inventory: InventoryItem[];
  purchaseOrders: PurchaseOrder[];
  grns: GRNRecord[];
  indents: SchoolIndent[];
  recipe: RecipeConfig;
  productionOrders: ProductionOrder[];
  alerts: ProactiveAlert[];
  documents: PrintableDocument[];
  recentToolCalls: AgentToolCallLog[];
}

export interface VoiceCommandResponse {
  ok: boolean;
  transcript: string;
  mode: 'gemini' | 'deterministic_agent';
  spokenReply: string;
  toolCalls: AgentToolCallLog[];
  generatedDocuments: PrintableDocument[];
  triggeredAlerts: ProactiveAlert[];
  state: VaniSyncState;
}
