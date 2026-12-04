"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeftRight,
  HandCoins,
  LayoutDashboard,
  MoreHorizontal,
  PackagePlus,
  ShoppingCart,
  Store,
  Undo2,
  Wallet,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { BrandMark } from "@/components/brand/BrandMark";
import { ThemeToggle } from "@/components/shell/ThemeToggle";
import { useSession } from "@/components/shell/useSession";
import { Button, Toaster, cn, useToast } from "@/components/ui";
import type { Sale } from "@/features/sales/api";
import { ExpenseForm } from "@/features/expenses/ExpenseForm";
import type { Policy } from "@/lib/access";
import { formatMoney } from "@/lib/format";
import { useLazyPosBarcodeQuery, type PosProduct, type PosSerial } from "./api";
import { CartPanel } from "./CartPanel";
import { useCart, toSaleLines } from "./cart";
import { CashInDialog } from "./CashInDialog";
import { Catalog, stockOf } from "./Catalog";
import { PaymentDialog, SaleDoneDialog } from "./PaymentDialog";
import { SerialPicker } from "./SerialPicker";

type Action = { key: string; label: string; icon: LucideIcon; policy?: Policy; href?: string; onClick?: () => void };

/**
 * Full-page POS (spec §2 / §6.4): products → cart → customer → tender → sale.
 * Refunds, exchanges, service tickets and new products open their own pages;
 * the cart is kept as a draft in this browser, so coming back loses nothing.
 */
export function PosScreen() {
  return (
    <Toaster>
      <Pos />
    </Toaster>
  );
}

function Pos() {
  const cart = useCart();
  const { state, dispatch, totals } = cart;
  const { user, allowed } = useSession();
  const toast = useToast();
  const searchRef = useRef<HTMLInputElement>(null);
  const [scan] = useLazyPosBarcodeQuery();

  const [picking, setPicking] = useState<PosProduct | null>(null);
  const [paying, setPaying] = useState(false);
  const [done, setDone] = useState<{ sale: Sale; change: number } | null>(null);
  const [dialog, setDialog] = useState<null | "cashIn" | "cashOut">(null);
  const [mobileTab, setMobileTab] = useState<"products" | "cart">("products");
  const [moreOpen, setMoreOpen] = useState(false);

  const takenSerials = useMemo(() => new Set(state.lines.map((l) => l.serial).filter((s): s is string => Boolean(s))), [state.lines]);
  const inCart = useCallback(
    (productId: number) => state.lines.filter((l) => l.productId === productId).reduce((n, l) => n + l.quantity, 0),
    [state.lines],
  );

  const addSerials = useCallback(
    (product: PosProduct, serials: PosSerial[]) => {
      dispatch({ type: "addSerials", product, serials });
      toast.success(serials.length === 1 ? `${product.name} (${serials[0].serial}) added` : `${serials.length} × ${product.name} added`);
    },
    [dispatch, toast],
  );

  const pick = useCallback(
    (product: PosProduct) => {
      if (product.useIndividualSerials) {
        setPicking(product);
        return;
      }
      if (inCart(product.id) >= stockOf(product)) {
        toast.info(`No more ${product.name} in stock`);
        return;
      }
      dispatch({ type: "addBulk", product });
    },
    [dispatch, inCart, toast],
  );

  /** Barcode / exact code: a serial adds that unit; a product code adds or opens the picker. */
  const onScan = useCallback(
    async (code: string) => {
      try {
        const product = await scan(code).unwrap();
        const serial = product.productSerials.find((s) => s.serial.toLowerCase() === code.toLowerCase());
        if (serial) {
          if (takenSerials.has(serial.serial)) toast.info(`${serial.serial} is already in the cart`);
          else addSerials(product, [serial]);
        } else {
          pick(product);
        }
        return true;
      } catch {
        // Not an exact code: leave the text as a search.
        return false;
      }
    },
    [scan, takenSerials, addSerials, pick, toast],
  );

  // Keyboard: "/" focuses search, F9 pays.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
      if (e.key === "/" && !typing) {
        e.preventDefault();
        setMobileTab("products");
        searchRef.current?.focus();
      }
      if (e.key === "F9" && state.lines.length && !paying && !done) {
        e.preventDefault();
        setPaying(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [state.lines.length, paying, done]);

  const actions: Action[] = [
    { key: "cashIn", label: "Cash in", icon: HandCoins, policy: "salesWrite", onClick: () => setDialog("cashIn") },
    { key: "cashOut", label: "Cash out", icon: Wallet, policy: "expenseWrite", onClick: () => setDialog("cashOut") },
    { key: "return", label: "Return", icon: Undo2, policy: "salesWrite", href: "/salesreturn/new" },
    { key: "exchange", label: "Exchange", icon: ArrowLeftRight, policy: "salesWrite", href: "/exchange/new" },
    { key: "service", label: "Service", icon: Wrench, policy: "serviceWrite", href: "/service" },
    { key: "product", label: "Add product", icon: PackagePlus, policy: "productWrite", href: "/product/new" },
  ].filter((a) => allowed(a.policy as Policy | undefined)) as Action[];

  const actionButton = (a: Action, compact = false) => {
    const content = (
      <>
        <a.icon className="h-4 w-4" aria-hidden /> {a.label}
      </>
    );
    const className = compact ? "w-full justify-start" : undefined;
    return a.href ? (
      <Link key={a.key} href={a.href} onClick={() => setMoreOpen(false)}>
        <Button variant={compact ? "ghost" : "secondary"} size="sm" className={className}>{content}</Button>
      </Link>
    ) : (
      <Button key={a.key} variant={compact ? "ghost" : "secondary"} size="sm" className={className} onClick={() => { setMoreOpen(false); a.onClick?.(); }}>
        {content}
      </Button>
    );
  };

  return (
    <div className="flex h-dvh flex-col bg-[var(--bg)] text-[var(--text)]">
      <header className="flex h-14 shrink-0 items-center gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-3 sm:px-4">
        <BrandMark size="sm" showWordmark className="hidden sm:inline-flex" />
        <span className="flex items-center gap-1.5 rounded-full bg-[var(--accent-muted)] px-2.5 py-1 text-xs font-semibold text-[var(--accent)]">
          <Store className="h-3.5 w-3.5" aria-hidden /> POS
        </span>
        <nav aria-label="POS actions" className="ml-2 hidden items-center gap-1.5 xl:flex">
          {actions.map((a) => actionButton(a))}
        </nav>
        <div className="relative ml-auto flex items-center gap-1 xl:ml-auto">
          {actions.length ? (
            <div className="relative xl:hidden">
              <Button variant="secondary" size="sm" aria-haspopup="menu" aria-expanded={moreOpen} onClick={() => setMoreOpen((v) => !v)}>
                <MoreHorizontal className="h-4 w-4" /> Actions
              </Button>
              {moreOpen ? (
                <div role="menu" className="animate-fade absolute right-0 z-30 mt-1 flex w-48 flex-col rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface-elevated)] p-1 shadow-[var(--shadow-lg)]">
                  {actions.map((a) => actionButton(a, true))}
                </div>
              ) : null}
            </div>
          ) : null}
          <ThemeToggle />
          <span className="hidden text-right text-xs leading-tight text-[var(--text-muted)] md:block">
            <span className="block font-medium text-[var(--text)]">{user?.name}</span>
            Cashier
          </span>
          <Link href="/dashboard">
            <Button variant="ghost" size="sm" aria-label="Exit POS to dashboard">
              <LayoutDashboard className="h-4 w-4" /> <span className="hidden sm:inline">Exit</span>
            </Button>
          </Link>
        </div>
      </header>

      <main className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className={cn("min-h-0 flex-col p-3 sm:p-4 lg:flex", mobileTab === "products" ? "flex" : "hidden")}>
          <Catalog ref={searchRef} onPick={pick} onScan={onScan} inCart={inCart} />
        </div>
        <aside className={cn("min-h-0 flex-col border-l border-[var(--border)] bg-[var(--surface)] lg:flex", mobileTab === "cart" ? "flex" : "hidden")}>
          <CartPanel cart={cart} onPay={() => setPaying(true)} />
        </aside>
      </main>

      {/* Phone: Products / Cart tabs (spec §6.4). */}
      <nav aria-label="POS sections" className="grid shrink-0 grid-cols-2 border-t border-[var(--border)] bg-[var(--surface)] lg:hidden">
        {(["products", "cart"] as const).map((t) => (
          <button
            key={t}
            type="button"
            aria-current={mobileTab === t ? "page" : undefined}
            onClick={() => setMobileTab(t)}
            className={cn("flex h-14 items-center justify-center gap-2 text-sm font-medium", mobileTab === t ? "text-[var(--accent)]" : "text-[var(--text-muted)]")}
          >
            {t === "products" ? <Store className="h-4 w-4" aria-hidden /> : <ShoppingCart className="h-4 w-4" aria-hidden />}
            {t === "products" ? "Products" : `Cart · ${formatMoney(totals.total)}`}
            {t === "cart" && totals.units ? <span className="rounded-full bg-[var(--accent)] px-1.5 text-[11px] text-[var(--accent-fg)]">{totals.units}</span> : null}
          </button>
        ))}
      </nav>

      {picking ? (
        <SerialPicker
          product={picking}
          taken={takenSerials}
          onClose={() => setPicking(null)}
          onAdd={(serials) => {
            addSerials(picking, serials);
            setPicking(null);
          }}
        />
      ) : null}
      {paying ? (
        <PaymentDialog
          total={totals.total}
          orderDiscount={totals.orderDiscount}
          lines={toSaleLines(state.lines)}
          customer={state.customer}
          onClose={() => setPaying(false)}
          onDone={(sale, change) => {
            setPaying(false);
            setDone({ sale, change });
            dispatch({ type: "clear" });
          }}
        />
      ) : null}
      {done ? (
        <SaleDoneDialog
          sale={done.sale}
          change={done.change}
          onNext={() => {
            setDone(null);
            setMobileTab("products");
            window.setTimeout(() => searchRef.current?.focus(), 50);
          }}
        />
      ) : null}
      {dialog === "cashIn" ? <CashInDialog onClose={() => setDialog(null)} canPaySuppliers={allowed("purchaseWrite")} /> : null}
      {dialog === "cashOut" ? <ExpenseForm onClose={() => setDialog(null)} /> : null}
    </div>
  );
}
