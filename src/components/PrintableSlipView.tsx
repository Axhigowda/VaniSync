import React, { useRef } from 'react';
import { ExternalLink, Printer, X } from 'lucide-react';
import { GRNRecord, PrintableDocument, ProductionOrder, SchoolIndent } from '../types';

interface Props {
  document: PrintableDocument | null;
  onClose?: () => void;
  onPrintTriggered?: (doc: PrintableDocument, method: 'print' | 'popup') => void;
  compact?: boolean;
  isPrintTarget?: boolean;
}

export const PrintableSlipView: React.FC<Props> = ({
  document,
  onClose,
  onPrintTriggered,
  compact = false,
  isPrintTarget = false,
}) => {
  const slipRef = useRef<HTMLDivElement | null>(null);

  if (!document) {
    if (isPrintTarget) return null;
    return (
      <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50/70 p-6 text-center text-xs text-slate-500">
        No slip generated yet. Post a Voice GRN or create a Production Order to auto-generate printable slips.
      </div>
    );
  }

  const handlePrint = () => {
    requestAnimationFrame(() => {
      setTimeout(() => {
        onPrintTriggered?.(document, 'print');
        window.print();
      }, 150);
    });
  };

  const handleOpenPrintWindow = () => {
    const htmlContent = slipRef.current?.innerHTML;
    if (!htmlContent) return;

    const popup = window.open('', '_blank', 'width=840,height=920');
    if (!popup) {
      handlePrint();
      return;
    }

    popup.document.open();
    popup.document.write(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>${document.title}</title>
    <style>
      body {
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        color: #0f172a;
        background: #ffffff;
        margin: 0;
        padding: 28px;
      }
      .sheet {
        max-width: 720px;
        margin: 0 auto;
        border: 1px solid #cbd5e1;
        padding: 24px;
        border-radius: 8px;
      }
      .toolbar {
        max-width: 720px;
        margin: 0 auto 14px;
        display: flex;
        justify-content: flex-end;
        gap: 8px;
        font-family: system-ui, sans-serif;
      }
      .btn {
        background: #0f172a;
        color: #fff;
        border: none;
        padding: 8px 14px;
        border-radius: 6px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
      }
      table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 12px; }
      th, td { padding: 6px 4px; border-bottom: 1px solid #e2e8f0; text-align: left; }
      th.text-right, td.text-right { text-align: right; }
      .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; background: #f8fafc; padding: 10px; border: 1px solid #e2e8f0; border-radius: 6px; margin-bottom: 10px; font-size: 12px; }
      @media print {
        .toolbar { display: none !important; }
        body { padding: 0; }
        .sheet { border: none; padding: 0; max-width: none; }
      }
    </style>
  </head>
  <body>
    <div class="toolbar">
      <button class="btn" onclick="window.print()">Print / Save as PDF</button>
    </div>
    <div class="sheet">${htmlContent}</div>
    <script>
      window.addEventListener('load', function() {
        setTimeout(function() { window.print(); }, 200);
      });
    </script>
  </body>
</html>`);
    popup.document.close();
    onPrintTriggered?.(document, 'popup');
  };

  const payload = document.payload as {
    kitchenName?: string;
    grn?: GRNRecord;
    productionOrder?: ProductionOrder;
    schools?: SchoolIndent[];
    riceCapacity?: number;
    sambarCapacity?: number;
  };

  return (
    <div className="rounded-lg border border-slate-300 bg-white shadow-sm">
      {!isPrintTarget && (
        <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2 rounded-t-lg">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center rounded bg-indigo-100 px-2 py-0.5 text-[11px] font-semibold text-indigo-800">
              {document.type.replace('_', ' ')}
            </span>
            <span className="truncate text-xs font-medium text-slate-700">
              {document.referenceNumber}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              Print
            </button>
            <button
              type="button"
              onClick={handleOpenPrintWindow}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
              title="Open standalone print/PDF view"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Download PDF / Print View
            </button>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700 cursor-pointer"
                aria-label="Close slip"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      )}

      <div
        ref={slipRef}
        className={`${isPrintTarget ? 'printable-slip-container' : ''} p-4 text-slate-900 ${
          compact ? 'text-xs' : 'text-sm'
        } font-mono`}
      >
        <div className="border-b-2 border-slate-900 pb-2 mb-3 flex items-start justify-between">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-500 font-sans font-semibold">
              VaniSync • D365 Auto-Print Slip (English)
            </div>
            <h4 className="font-sans text-sm font-bold text-slate-900">{document.title}</h4>
            <div className="text-[11px] text-slate-600 font-sans">
              {payload.kitchenName || 'Akshaya Patra — Bengaluru Central Kitchen'}
            </div>
          </div>
          <div className="text-right text-[11px]">
            <div className="font-bold">{document.referenceNumber}</div>
            <div className="text-slate-500">
              {new Date(document.createdAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </div>
          </div>
        </div>

        {document.type === 'GRN_SLIP' && payload.grn && (
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2 text-[11px] bg-slate-50 p-2 rounded border border-slate-200">
              <div>
                <span className="text-slate-500">PO Ref:</span> <strong>{payload.grn.poNumber}</strong>
              </div>
              <div>
                <span className="text-slate-500">Vendor:</span> <strong>{payload.grn.vendor}</strong>
              </div>
              <div>
                <span className="text-slate-500">Status:</span> <strong>{payload.grn.status}</strong>
              </div>
              <div>
                <span className="text-slate-500">Operator:</span> <strong>{payload.grn.receivedBy}</strong>
              </div>
            </div>
            <table className="w-full text-[11px] border-collapse">
              <thead>
                <tr className="border-b border-slate-300 text-left text-slate-500">
                  <th className="py-1">SKU</th>
                  <th className="py-1">Ingredient</th>
                  <th className="py-1 text-right">Qty Received</th>
                </tr>
              </thead>
              <tbody>
                {payload.grn.items.map((item) => (
                  <tr key={item.sku} className="border-b border-slate-100">
                    <td className="py-1">{item.sku}</td>
                    <td className="py-1">{item.name}</td>
                    <td className="py-1 text-right font-bold">
                      {item.qty} {item.unit}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {document.type === 'STORE_PICKLIST' && payload.productionOrder && (
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2 text-[11px] bg-slate-50 p-2 rounded border border-slate-200">
              <div>
                <span className="text-slate-500">Prod Order:</span>{' '}
                <strong>{payload.productionOrder.prodOrderNumber}</strong>
              </div>
              <div>
                <span className="text-slate-500">Total Meals:</span>{' '}
                <strong>{payload.productionOrder.totalMeals}</strong>
              </div>
            </div>
            <table className="w-full text-[11px] border-collapse">
              <thead>
                <tr className="border-b border-slate-300 text-left text-slate-500">
                  <th className="py-1">Ingredient</th>
                  <th className="py-1 text-right">Pick Qty</th>
                  <th className="py-1 text-right">D365 Stock</th>
                </tr>
              </thead>
              <tbody>
                {payload.productionOrder.requirements.map((req) => (
                  <tr key={req.sku} className="border-b border-slate-100">
                    <td className="py-1">{req.name}</td>
                    <td className="py-1 text-right font-bold">
                      {req.requiredQty} {req.unit}
                    </td>
                    <td className="py-1 text-right">
                      {req.availableQty} {req.unit}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {document.type === 'VESSEL_MANIFEST' && payload.productionOrder && (
          <div className="space-y-2">
            <div className="grid grid-cols-3 gap-2 text-[11px] bg-slate-50 p-2 rounded border border-slate-200">
              <div>
                <span className="text-slate-500">Total Meals:</span>{' '}
                <strong>{payload.productionOrder.totalMeals}</strong>
              </div>
              <div>
                <span className="text-slate-500">Rice Vessels:</span>{' '}
                <strong>{payload.productionOrder.riceVesselsRequired}</strong>
              </div>
              <div>
                <span className="text-slate-500">Sambar Vessels:</span>{' '}
                <strong>{payload.productionOrder.sambarVesselsRequired}</strong>
              </div>
            </div>
            <table className="w-full text-[11px] border-collapse">
              <thead>
                <tr className="border-b border-slate-300 text-left text-slate-500">
                  <th className="py-1">Route / School</th>
                  <th className="py-1 text-right">Students</th>
                  <th className="py-1 text-right">Rice V.</th>
                  <th className="py-1 text-right">Sambar V.</th>
                </tr>
              </thead>
              <tbody>
                {(payload.schools || []).map((s) => (
                  <tr key={s.id} className="border-b border-slate-100">
                    <td className="py-1">
                      {s.routeId} — {s.schoolName}
                    </td>
                    <td className="py-1 text-right">{s.studentCount}</td>
                    <td className="py-1 text-right font-bold">
                      {Math.ceil(s.studentCount / (payload.riceCapacity || 120))}
                    </td>
                    <td className="py-1 text-right font-bold">
                      {Math.ceil(s.studentCount / (payload.sambarCapacity || 150))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-3 pt-2 border-t border-dashed border-slate-300 flex justify-between text-[10px] text-slate-500">
          <span>Verified by VaniSync Agent</span>
          <span>Signature: ___________________</span>
        </div>
      </div>
    </div>
  );
};
