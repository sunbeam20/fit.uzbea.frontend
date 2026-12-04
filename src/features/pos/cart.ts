"use client";

import { useEffect, useMemo, useReducer } from "react";
import type { PosCustomer, PosProduct, PosSerial, SaleLineInput } from "./api";

/**
 * POS cart. Bulk products are one line with a quantity; serialized products
 * are one line per serial so each unit keeps its own price (spec §4.3).
 */
export type CartLine = {
  key: string;
  productId: number;
  name: string;
  code: string;
  serial: string | null;
  quantity: number;
  /** Stock for bulk lines (cap for the quantity); 1 for serial lines. */
  maxQuantity: number;
  unitPrice: number;
  /** Line discount in taka. */
  discount: number;
};

export type CartState = {
  lines: CartLine[];
  customer: PosCustomer | null;
  orderDiscount: number;
};

type Action =
  | { type: "addBulk"; product: PosProduct }
  | { type: "addSerials"; product: PosProduct; serials: PosSerial[] }
  | { type: "setQuantity"; key: string; quantity: number }
  | { type: "setPrice"; key: string; unitPrice: number }
  | { type: "setDiscount"; key: string; discount: number }
  | { type: "remove"; key: string }
  | { type: "setCustomer"; customer: PosCustomer | null }
  | { type: "setOrderDiscount"; amount: number }
  | { type: "clear" }
  | { type: "restore"; state: CartState };

const EMPTY: CartState = { lines: [], customer: null, orderDiscount: 0 };
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const whole = (n: number) => (Number.isFinite(n) ? Math.round(n) : 0);

export const lineGross = (l: CartLine) => l.quantity * l.unitPrice;
export const lineTotal = (l: CartLine) => Math.max(0, lineGross(l) - l.discount);

function reducer(state: CartState, action: Action): CartState {
  switch (action.type) {
    case "addBulk": {
      const p = action.product;
      const existing = state.lines.find((l) => l.productId === p.id && l.serial === null);
      if (existing) {
        return {
          ...state,
          lines: state.lines.map((l) => (l === existing ? { ...l, quantity: clamp(l.quantity + 1, 1, l.maxQuantity) } : l)),
        };
      }
      return {
        ...state,
        lines: [
          ...state.lines,
          {
            key: `p${p.id}`,
            productId: p.id,
            name: p.name,
            code: p.productCode,
            serial: null,
            quantity: 1,
            maxQuantity: Math.max(1, p.quantity),
            unitPrice: p.retailPrice ?? 0,
            discount: 0,
          },
        ],
      };
    }
    case "addSerials": {
      const taken = new Set(state.lines.map((l) => l.serial));
      const added = action.serials
        .filter((s) => !taken.has(s.serial))
        .map<CartLine>((s) => ({
          key: `s${s.id}`,
          productId: action.product.id,
          name: action.product.name,
          code: action.product.productCode,
          serial: s.serial,
          quantity: 1,
          maxQuantity: 1,
          unitPrice: s.retailPrice,
          discount: 0,
        }));
      return { ...state, lines: [...state.lines, ...added] };
    }
    case "setQuantity":
      return {
        ...state,
        lines: state.lines.map((l) => (l.key === action.key ? { ...l, quantity: clamp(whole(action.quantity), 1, l.maxQuantity) } : l)),
      };
    case "setPrice":
      return {
        ...state,
        lines: state.lines.map((l) => (l.key === action.key ? { ...l, unitPrice: Math.max(0, whole(action.unitPrice)) } : l)),
      };
    case "setDiscount":
      return {
        ...state,
        lines: state.lines.map((l) => (l.key === action.key ? { ...l, discount: clamp(whole(action.discount), 0, lineGross(l)) } : l)),
      };
    case "remove":
      return { ...state, lines: state.lines.filter((l) => l.key !== action.key) };
    case "setCustomer":
      return { ...state, customer: action.customer };
    case "setOrderDiscount":
      return { ...state, orderDiscount: Math.max(0, whole(action.amount)) };
    case "clear":
      return EMPTY;
    case "restore":
      return action.state;
  }
}

/** Unsent cart, kept in this browser so leaving the POS (e.g. to add a product) loses nothing. */
const DRAFT_KEY = "stockops-pos-draft";

function readDraft(): CartState | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CartState;
    return Array.isArray(parsed?.lines) ? { ...EMPTY, ...parsed } : null;
  } catch {
    return null;
  }
}

export function useCart() {
  const [state, dispatch] = useReducer(reducer, EMPTY);

  // Restore after mount (localStorage isn't available during server render).
  useEffect(() => {
    const draft = readDraft();
    if (draft) dispatch({ type: "restore", state: draft });
  }, []);

  useEffect(() => {
    try {
      if (state.lines.length || state.customer) localStorage.setItem(DRAFT_KEY, JSON.stringify(state));
      else localStorage.removeItem(DRAFT_KEY);
    } catch {
      // Storage blocked: the cart still works for this page view.
    }
  }, [state]);

  const totals = useMemo(() => {
    const gross = state.lines.reduce((sum, l) => sum + lineGross(l), 0);
    const lineDiscounts = state.lines.reduce((sum, l) => sum + (lineGross(l) - lineTotal(l)), 0);
    const subtotal = gross - lineDiscounts;
    const orderDiscount = Math.min(state.orderDiscount, subtotal);
    const units = state.lines.reduce((sum, l) => sum + l.quantity, 0);
    return { gross, lineDiscounts, subtotal, orderDiscount, total: subtotal - orderDiscount, units };
  }, [state]);

  return { state, dispatch, totals };
}

/** Cart → sale lines: serial lines of the same product and price are merged. */
export function toSaleLines(lines: CartLine[]): SaleLineInput[] {
  const merged = new Map<string, SaleLineInput>();
  for (const l of lines) {
    if (l.serial === null) {
      merged.set(l.key, { product_id: l.productId, quantity: l.quantity, unitPrice: l.unitPrice, discount: l.discount });
      continue;
    }
    const key = `${l.productId}@${l.unitPrice}`;
    const line = merged.get(key) ?? { product_id: l.productId, quantity: 0, unitPrice: l.unitPrice, discount: 0, serials: [] };
    line.quantity += 1;
    line.discount += l.discount;
    line.serials!.push(l.serial);
    merged.set(key, line);
  }
  return [...merged.values()];
}
