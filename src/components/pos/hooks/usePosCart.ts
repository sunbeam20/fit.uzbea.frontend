"use client";

import { useMemo, useState } from "react";

export type PosCartLine = {
  id: string | number;
  name: string;
  qty: number;
  unitPrice: number;
  discount?: number;
};

export function usePosCart(initial: PosCartLine[] = []) {
  const [cart, setCart] = useState<PosCartLine[]>(initial);

  const summary = useMemo(() => {
    const subtotal = cart.reduce(
      (sum, line) => sum + line.qty * line.unitPrice - (line.discount ?? 0),
      0,
    );
    const count = cart.reduce((sum, line) => sum + line.qty, 0);
    return { subtotal, count };
  }, [cart]);

  return { cart, setCart, summary };
}
