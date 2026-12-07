"use client";

import type { CSSProperties } from "react";
import type { DocumentLineItem } from "@/lib/api";
import { formatMoney, lineItemTotal } from "./document-constants";

const inputStyle: CSSProperties = {
  font: "inherit",
  fontSize: 12,
  height: 28,
  border: "1px solid #dde3ec",
  borderRadius: 8,
  padding: "0 6px",
  width: "100%",
  minWidth: 0,
  boxSizing: "border-box",
};

// Compact cell padding so all ten columns fit inside the modal card; the
// legacy .roomy class uses 26px side padding, which is too wide here.
const cell: CSSProperties = { padding: "6px 4px", verticalAlign: "middle" };
const numCell: CSSProperties = { ...cell, textAlign: "right" };

/** The editable item table inside DocumentComposerModal's form step. */
export default function DocumentLineItemsEditor({
  lineItems,
  currency,
  updateItem,
  addItem,
  removeItem,
}: {
  lineItems: DocumentLineItem[];
  currency: string;
  updateItem: (i: number, patch: Partial<DocumentLineItem>) => void;
  addItem: () => void;
  removeItem: (i: number) => void;
}) {
  return (
    <div style={{ width: "100%" }}>
      <div style={{ display: "flex", alignItems: "center", marginBottom: 8 }}>
        <b style={{ fontSize: 13 }}>Items</b>
        <span className="act" style={{ marginLeft: "auto" }} onClick={addItem}>+ Add line</span>
      </div>
      <table className="roomy" style={{ width: "100%", tableLayout: "fixed", borderCollapse: "collapse" }}>
        <colgroup>
          <col style={{ width: "15%" }} />
          <col style={{ width: "8%" }} />
          <col style={{ width: "10%" }} />
          <col style={{ width: "10%" }} />
          <col style={{ width: "7%" }} />
          <col style={{ width: "7%" }} />
          <col style={{ width: "11%" }} />
          <col style={{ width: "7%" }} />
          <col style={{ width: "12%" }} />
          <col style={{ width: "5%" }} />
        </colgroup>
        <thead>
          <tr>
            <th style={cell}>Item name</th>
            <th style={cell}>HSN/SAC</th>
            <th style={cell}>Pack</th>
            <th style={cell}>Lead time</th>
            <th style={numCell}>Qty</th>
            <th style={cell}>Unit</th>
            <th style={numCell}>Price/unit</th>
            <th style={numCell}>GST %</th>
            <th style={numCell}>Amount</th>
            <th style={cell}></th>
          </tr>
        </thead>
        <tbody>
          {lineItems.map((li, i) => (
            <tr key={i}>
              <td style={cell}><input value={li.name} onChange={(e) => updateItem(i, { name: e.target.value })} placeholder="Revolade 50 mg" style={inputStyle} /></td>
              <td style={cell}><input value={li.hsnSac ?? ""} onChange={(e) => updateItem(i, { hsnSac: e.target.value })} placeholder="3004" style={inputStyle} /></td>
              <td style={cell}><input value={li.pack ?? ""} onChange={(e) => updateItem(i, { pack: e.target.value })} placeholder="25 kg drum" style={inputStyle} /></td>
              <td style={cell}><input value={li.leadTime ?? ""} onChange={(e) => updateItem(i, { leadTime: e.target.value })} placeholder="2-3 weeks" style={inputStyle} /></td>
              <td style={numCell}><input value={li.quantity} onChange={(e) => updateItem(i, { quantity: parseFloat(e.target.value) || 0 })} style={{ ...inputStyle, textAlign: "right" }} /></td>
              <td style={cell}><input value={li.unit ?? ""} onChange={(e) => updateItem(i, { unit: e.target.value })} placeholder="Box" style={inputStyle} /></td>
              <td style={numCell}><input value={li.pricePerUnit} onChange={(e) => updateItem(i, { pricePerUnit: parseFloat(e.target.value) || 0 })} style={{ ...inputStyle, textAlign: "right" }} /></td>
              <td style={numCell}><input value={li.gstRate ?? 0} onChange={(e) => updateItem(i, { gstRate: parseFloat(e.target.value) || 0 })} style={{ ...inputStyle, textAlign: "right" }} /></td>
              <td style={{ ...numCell, fontFamily: "monospace", fontSize: 12, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {formatMoney(currency, lineItemTotal(li.quantity, li.pricePerUnit))}
              </td>
              <td style={cell}>{lineItems.length > 1 && <span className="act" onClick={() => removeItem(i)}>Remove</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}