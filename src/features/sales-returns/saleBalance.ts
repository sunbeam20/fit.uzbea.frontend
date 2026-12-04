import type { Sale } from "@/features/sales/api";
import type { Exchange } from "@/features/exchanges/api";
import type { SalesReturn } from "./api";

/**
 * What a sale can still give back, per product: sold minus what earlier
 * returns and exchanges took. Mirrors the backend's saleBalance.ts so the
 * form can guide the user; the server still checks and its message wins.
 */
export type SaleProductBalance = {
  productId: number;
  name: string;
  serialized: boolean;
  sold: number;
  back: number;
  left: number;
  /** What the customer paid for one unit (line total after discount ÷ qty, first line of the product). */
  unitPaid: number;
  /** Serials sold on this sale that are still with the customer. */
  serials: string[];
};

export function saleBalance(sale: Sale, returns: SalesReturn[] | undefined, exchanges: Exchange[] | undefined): SaleProductBalance[] {
  const back = new Map<number, number>();
  const taken = new Set<string>();
  for (const r of returns ?? []) {
    if (r.sales_id !== sale.id) continue;
    for (const item of r.items) {
      back.set(item.product_id, (back.get(item.product_id) ?? 0) + item.quantity);
      item.serials.forEach((s) => taken.add(s));
    }
  }
  for (const e of exchanges ?? []) {
    if (e.sales_id !== sale.id) continue;
    for (const item of e.items) {
      back.set(item.old_product_id, (back.get(item.old_product_id) ?? 0) + item.quantity);
      item.old_serials.forEach((s) => taken.add(s));
    }
  }

  const products = new Map<number, SaleProductBalance>();
  for (const line of sale.SalesItems) {
    const entry = products.get(line.product_id) ?? {
      productId: line.product_id,
      name: line.Products?.name ?? `Product ${line.product_id}`,
      serialized: Boolean(line.Products?.useIndividualSerials),
      sold: 0,
      back: back.get(line.product_id) ?? 0,
      left: 0,
      unitPaid: line.quantity > 0 ? Math.round((line.quantity * line.unitPrice - (line.discount ?? 0)) / line.quantity) : line.unitPrice,
      serials: [],
    };
    entry.sold += line.quantity;
    for (const s of line.salesItemSerials) {
      // Sold = still with the customer (returned ones are Available, exchanged ones Exchanged).
      if (s.ProductSerials.status === "Sold" && !taken.has(s.ProductSerials.serial)) entry.serials.push(s.ProductSerials.serial);
    }
    products.set(line.product_id, entry);
  }
  for (const entry of products.values()) entry.left = Math.max(0, entry.sold - entry.back);
  return [...products.values()];
}

/** Whole, non-negative number from an input, or null when it isn't one. */
export function wholeNumber(text: string): number | null {
  if (text.trim() === "") return null;
  const n = Number(text);
  return Number.isFinite(n) && n >= 0 && Number.isInteger(n) ? n : null;
}
