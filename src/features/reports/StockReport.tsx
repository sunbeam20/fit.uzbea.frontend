"use client";

import Link from "next/link";
import { useState } from "react";
import { Badge, Select } from "@/components/ui";
import {
  KpiGrid,
  KpiTile,
  ReportLayout,
  ReportTable,
  Section,
} from "@/components/patterns/Report";
import { useSettingsCategoriesQuery } from "@/features/settings/api";
import { useStockReportQuery, type StockReport as Data } from "./api";
import { ShareList, money, num, twoCol } from "./parts";

const SHOW = [
  { value: "all", label: "All products" },
  { value: "low", label: "Low stock only" },
  { value: "out", label: "Out of stock only" },
] as const;

export function StockReport() {
  const [categoryId, setCategoryId] = useState("");
  const [show, setShow] = useState<(typeof SHOW)[number]["value"]>("all");
  const { data: categories } = useSettingsCategoriesQuery();
  const { data, isFetching, isError, refetch } = useStockReportQuery({
    categoryId: categoryId ? Number(categoryId) : undefined,
  });
  const t = data?.totals;
  const rows = (data?.rows ?? []).filter((r) =>
    show === "low" ? r.low : show === "out" ? r.quantity <= 0 : true,
  );

  return (
    <ReportLayout
      title="Stock report"
      description="What is on the shelf now and what it is worth."
      asOf={data?.asOf}
      loading={isFetching && !data}
      error={isError}
      onRetry={refetch}
      filters={
        <>
          <div className="w-52 print:hidden">
            <Select
              aria-label="Category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              <option value="">All categories</option>
              {(categories ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="w-44 print:hidden">
            <Select
              aria-label="Show"
              value={show}
              onChange={(e) => setShow(e.target.value as typeof show)}
            >
              {SHOW.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </Select>
          </div>
        </>
      }
      note={
        data
          ? `Cost value uses each serial's own purchase price and the average purchase price for bulk items. "Low" means ${data.lowStockThreshold} or fewer on hand.${t?.unknownCost ? ` ${num(t.unknownCost)} units have no purchase record, so their cost is not counted.` : ""}`
          : undefined
      }
    >
      {data && t ? (
        <>
          <KpiGrid>
            <KpiTile
              label="Units on hand"
              value={num(t.units)}
              hint={`${num(t.products)} products`}
            />
            <KpiTile label="Stock at cost" value={money(t.costValue)} />
            <KpiTile
              label="Stock at selling price"
              value={money(t.retailValue)}
              hint={
                t.retailValue > t.costValue
                  ? `${money(t.retailValue - t.costValue)} potential margin`
                  : undefined
              }
            />
            <KpiTile
              label="Low / out of stock"
              value={
                <span
                  className={
                    t.lowStock > 0 ? "text-[var(--warning)]" : undefined
                  }
                >
                  {num(t.lowStock)}
                </span>
              }
              hint={`${num(t.outOfStock)} out of stock`}
            />
          </KpiGrid>
          <div className={twoCol}>
            <Section title="By category" description="Value at cost">
              <ShareList
                rows={data.byCategory}
                label={(r) => r.category}
                value={(r) => r.costValue}
                detail={(r) => `${num(r.units)} units`}
                empty="No stock."
              />
            </Section>
            <Section title="Serial numbers by status">
              <ShareList
                rows={Object.entries(data.serialStatus).sort(
                  ([, a], [, b]) => b - a,
                )}
                label={([s]) => s.replace(/([a-z])([A-Z])/g, "$1 $2")}
                value={([, n]) => n}
                format={num}
                empty="No serialized items."
              />
            </Section>
          </div>
          <Section title="Products" description={`${num(rows.length)} shown`}>
            <ReportTable<Data["rows"][number]>
              rows={rows}
              rowKey={(r) => r.id}
              empty="No products match."
              columns={[
                {
                  key: "code",
                  header: "Code",
                  render: (r) => (
                    <span className="font-mono text-xs">{r.productCode}</span>
                  ),
                  hideOnMobile: true,
                },
                {
                  key: "name",
                  header: "Product",
                  render: (r) => (
                    <Link href={`/product/${r.id}`} className="hover:underline">
                      {r.name}
                    </Link>
                  ),
                },
                {
                  key: "category",
                  header: "Category",
                  render: (r) => r.category,
                  hideOnMobile: true,
                },
                {
                  key: "qty",
                  header: "On hand",
                  align: "right",
                  render: (r) =>
                    r.quantity <= 0 ? (
                      <Badge tone="danger">Out</Badge>
                    ) : r.low ? (
                      <Badge tone="warning">{num(r.quantity)}</Badge>
                    ) : (
                      num(r.quantity)
                    ),
                },
                {
                  key: "cost",
                  header: "At cost",
                  align: "right",
                  render: (r) => (r.costKnown ? money(r.costValue) : "—"),
                  hideOnMobile: true,
                },
                {
                  key: "retail",
                  header: "At price",
                  align: "right",
                  render: (r) => money(r.retailValue),
                },
              ]}
            />
          </Section>
        </>
      ) : null}
    </ReportLayout>
  );
}
