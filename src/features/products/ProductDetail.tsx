"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Archive, CircleCheck, PackageX, Pencil } from "lucide-react";
import { DetailPage, MetaCard } from "@/components/patterns/DetailPage";
import { useSession } from "@/components/shell/useSession";
import {
  AppTable,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorBlock,
  Field,
  Money,
  PaginationBar,
  Select,
  SkeletonRows,
  useToast,
  type AppTableColumn,
} from "@/components/ui";
import { apiErrorMessage } from "@/lib/apiError";
import { formatDate, formatDateTime, formatNumber } from "@/lib/format";
import { statusTone } from "@/lib/statusTone";
import {
  LOW_STOCK,
  SERIAL_STATUSES,
  productTypeLabel,
  serialPriceRange,
  serialStatusLabel,
  useProductByIdQuery,
  useProductDeleteMutation,
  useProductSalesHistoryQuery,
  useProductSerialStatusMutation,
  useProductSerialsQuery,
  useProductStatusUpdateMutation,
  type Product,
  type ProductStatus,
  type SerialStatus,
  type SerialWithSale,
} from "./api";
import { PriceRange } from "./PriceRange";
import { ProductHistory } from "./ProductHistory";

export function ProductDetail({ id }: { id: number }) {
  const {
    data: product,
    isLoading,
    isError,
    error,
    refetch,
  } = useProductByIdQuery(id);
  const { data: sales } = useProductSalesHistoryQuery(id);
  const { allowed } = useSession();
  const toast = useToast();
  const [markUnavailable, deleting] = useProductDeleteMutation();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [setProductStatus, settingStatus] = useProductStatusUpdateMutation();
  const [confirmStatus, setConfirmStatus] = useState<
    null | "Active" | "Discontinued"
  >(null);
  const notFound = isError && (error as { status?: number })?.status === 404;

  const unitsSold = sales
    ? sales
        .filter((s) => s.status.toLowerCase() !== "cancelled")
        .reduce((n, s) => n + s.quantity, 0)
    : null;

  async function onMarkUnavailable() {
    try {
      await markUnavailable(id).unwrap();
      toast.success(`${product?.productCode} marked as unavailable`);
    } catch (err) {
      toast.error(
        apiErrorMessage(err, "Couldn't mark this product as unavailable."),
      );
    }
    setConfirmDelete(false);
  }

  async function onSetStatus(status: ProductStatus) {
    try {
      await setProductStatus({ id, status }).unwrap();
      toast.success(
        status === "Active"
          ? `${product?.productCode} is active again`
          : `${product?.productCode} marked as discontinued`,
      );
    } catch (err) {
      toast.error(
        apiErrorMessage(err, "Couldn't change the product's status."),
      );
    }
    setConfirmStatus(null);
  }

  const serialCount = product?.productSerials.length ?? 0;

  return (
    <>
      <DetailPage
        backHref="/product"
        backLabel="Products"
        loading={isLoading}
        error={isError && !notFound}
        notFound={notFound}
        onRetry={refetch}
        title={product?.productCode}
        status={product?.status}
        subtitle={
          product
            ? [product.name, product.specification].filter(Boolean).join(" · ")
            : undefined
        }
        actions={
          product ? (
            <>
              {allowed("productWrite") ? (
                <Link href={`/product/${product.id}/edit`}>
                  <Button>
                    <Pencil className="h-4 w-4" /> Edit
                  </Button>
                </Link>
              ) : null}
              {allowed("productWrite") && product.status !== "Active" ? (
                <Button
                  variant="secondary"
                  onClick={() => setConfirmStatus("Active")}
                >
                  <CircleCheck className="h-4 w-4" /> Make active
                </Button>
              ) : null}
              {allowed("productWrite") && product.status !== "Discontinued" ? (
                <Button
                  variant="ghost"
                  onClick={() => setConfirmStatus("Discontinued")}
                >
                  <Archive className="h-4 w-4" /> Mark discontinued
                </Button>
              ) : null}
              {allowed("productDelete") && product.status !== "Unavailable" ? (
                <Button
                  variant="ghost"
                  className="text-[var(--danger)]"
                  onClick={() => setConfirmDelete(true)}
                >
                  <PackageX className="h-4 w-4" /> Mark unavailable
                </Button>
              ) : null}
            </>
          ) : null
        }
        metrics={
          product
            ? [
                {
                  label: "In stock",
                  value:
                    product.quantity < LOW_STOCK ? (
                      <span className="text-[var(--warning)]">
                        {formatNumber(product.quantity)}{" "}
                        <span className="text-xs font-medium">low</span>
                      </span>
                    ) : (
                      formatNumber(product.quantity)
                    ),
                },
                {
                  label: product.useIndividualSerials
                    ? "Retail price range"
                    : "Retail price",
                  value: product.useIndividualSerials ? (
                    <PriceRange range={serialPriceRange(product)} />
                  ) : (
                    <Money value={product.retailPrice} />
                  ),
                },
                {
                  label: "Units sold",
                  value: unitsSold === null ? "—" : formatNumber(unitsSold),
                },
                {
                  label: "Serials",
                  value: product.useIndividualSerials ? (
                    formatNumber(serialCount)
                  ) : (
                    <span className="text-[var(--text-muted)]">Bulk</span>
                  ),
                },
              ]
            : undefined
        }
        aside={product ? <Aside product={product} /> : null}
      >
        {product ? (
          <>
            {product.useIndividualSerials ? (
              <SerialsCard
                product={product}
                canWrite={allowed("productWrite")}
              />
            ) : null}
            {product.description ? (
              <Card title="Description">
                <p className="whitespace-pre-line text-sm text-[var(--text)]">
                  {product.description}
                </p>
              </Card>
            ) : null}
            <ProductHistory
              productId={product.id}
              serialized={product.useIndividualSerials}
            />
          </>
        ) : null}
      </DetailPage>

      {product ? (
        <>
          <ConfirmDialog
            open={confirmStatus === "Active"}
            tone="primary"
            title={`Make ${product.name} active?`}
            description="It comes back to the POS and barcode lookup whenever it has stock. Stock and serials are not changed."
            confirmLabel="Make active"
            busy={settingStatus.isLoading}
            onConfirm={() => onSetStatus("Active")}
            onCancel={() => setConfirmStatus(null)}
          />
          <ConfirmDialog
            open={confirmStatus === "Discontinued"}
            title={`Mark ${product.name} discontinued?`}
            description="Use this for a product you no longer sell. It leaves the POS and barcode lookup, which only offer Active products; stock and serials stay as they are. You can make it active again later."
            confirmLabel="Mark discontinued"
            busy={settingStatus.isLoading}
            onConfirm={() => onSetStatus("Discontinued")}
            onCancel={() => setConfirmStatus(null)}
          />
          <ConfirmDialog
            open={confirmDelete}
            title={`Mark ${product.name} unavailable?`}
            description={
              <>
                The product stays on record with its stock and serials
                unchanged, but it leaves the POS and barcode lookup, which only
                offer Active products. You can make it active again later from
                this page.
              </>
            }
            confirmLabel="Mark unavailable"
            busy={deleting.isLoading}
            onConfirm={onMarkUnavailable}
            onCancel={() => setConfirmDelete(false)}
          />
        </>
      ) : null}
    </>
  );
}

function Aside({ product }: { product: Product }) {
  const by = (u?: { name: string } | null) => (u?.name ? ` · ${u.name}` : "");
  return (
    <MetaCard
      title="Details"
      rows={[
        {
          label: "Code",
          value: (
            <span className="font-mono text-xs">{product.productCode}</span>
          ),
        },
        { label: "Name", value: product.name },
        { label: "Category", value: product.Categories?.name ?? "—" },
        { label: "Specification", value: product.specification || "—" },
        {
          label: "Type",
          value: (
            <Badge tone={product.useIndividualSerials ? "accent" : "neutral"}>
              {product.useIndividualSerials ? "Serialized" : "Bulk"}
            </Badge>
          ),
        },
        {
          label: "Status",
          value: (
            <Badge tone={statusTone(product.status)}>{product.status}</Badge>
          ),
        },
        {
          label: "Created",
          value: `${formatDateTime(product.createdAt)}${by(product.creator)}`,
        },
        {
          label: "Updated",
          value: `${formatDateTime(product.updatedAt)}${by(product.updater)}`,
        },
      ]}
    />
  );
}

const PAGE_SIZE = 20;

function SerialsCard({
  product,
  canWrite,
}: {
  product: Product;
  canWrite: boolean;
}) {
  const { data, isLoading, isError, refetch } = useProductSerialsQuery(
    product.id,
  );
  const [status, setStatus] = useState<"all" | SerialStatus>("all");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<SerialWithSale | null>(null);

  const counts = useMemo(() => {
    const c = new Map<string, number>();
    for (const s of data ?? []) c.set(s.status, (c.get(s.status) ?? 0) + 1);
    return c;
  }, [data]);
  const rows = useMemo(
    () => (data ?? []).filter((s) => status === "all" || s.status === status),
    [data, status],
  );
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);

  const columns: AppTableColumn<SerialWithSale>[] = [
    {
      key: "serial",
      header: "Serial",
      render: (s) => (
        <span className="font-mono text-xs text-[var(--text)]">{s.serial}</span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (s) => (
        <Badge tone={statusTone(s.status)}>{serialStatusLabel(s.status)}</Badge>
      ),
    },
    {
      key: "purchase",
      header: "Purchase",
      align: "right",
      hideOnMobile: true,
      render: (s) => <Money value={s.purchasePrice} tone="muted" />,
    },
    {
      key: "wholesale",
      header: "Wholesale",
      align: "right",
      hideOnMobile: true,
      render: (s) => <Money value={s.wholesalePrice} tone="muted" />,
    },
    {
      key: "retail",
      header: "Retail",
      align: "right",
      render: (s) => <Money value={s.retailPrice} />,
    },
    {
      key: "condition",
      header: "Condition",
      hideOnMobile: true,
      render: (s) => (
        <span className="text-xs text-[var(--text-muted)]">
          {productTypeLabel(s.productType)}
          {s.warranty === "Yes" ? " · warranty" : ""}
        </span>
      ),
    },
    {
      key: "supplier",
      header: "Supplier",
      hideOnMobile: true,
      render: (s) =>
        s.supplier?.name ?? (
          <span className="text-[var(--text-subtle)]">—</span>
        ),
    },
    {
      key: "sold",
      header: "Sold to",
      render: (s) =>
        s.saleInfo ? (
          <div className="text-xs">
            <p className="text-[var(--text)]">
              {s.saleInfo.customerName ?? "Walk-in"}
            </p>
            <p className="text-[var(--text-muted)]">
              {s.saleInfo.saleId ? (
                <Link
                  href={`/sale/${s.saleInfo.saleId}`}
                  className="font-mono text-[var(--accent)] hover:underline"
                >
                  {s.saleInfo.saleNo}
                </Link>
              ) : (
                <span className="font-mono">{s.saleInfo.saleNo}</span>
              )}{" "}
              · {formatDate(s.saleInfo.saleDate)}
              {s.saleInfo.soldPrice != null ? (
                <>
                  {" · "}
                  <Money value={s.saleInfo.soldPrice} tone="muted" />
                </>
              ) : null}
            </p>
          </div>
        ) : (
          <span className="text-[var(--text-subtle)]">—</span>
        ),
    },
    ...(canWrite
      ? [
          {
            key: "action",
            header: "",
            className: "print:hidden",
            render: (s: SerialWithSale) => (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setEditing(s)}
                aria-label={`Change status of ${s.serial}`}
              >
                Change status
              </Button>
            ),
          },
        ]
      : []),
  ];

  return (
    <Card
      title="Serials"
      description={`${counts.get("Available") ?? 0} available of ${data?.length ?? product.productSerials.length}`}
      actions={
        <Select
          aria-label="Serial status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as typeof status);
            setPage(1);
          }}
          className="h-8 w-40 print:hidden"
        >
          <option value="all">All statuses</option>
          {SERIAL_STATUSES.map((s) => (
            <option key={s} value={s}>
              {serialStatusLabel(s)} ({counts.get(s) ?? 0})
            </option>
          ))}
        </Select>
      }
      bodyClassName="flex flex-col gap-3 p-3 sm:p-4"
    >
      {isError ? (
        <ErrorBlock
          title="Couldn't load the serials"
          description="Check your connection and try again."
          onRetry={refetch}
        />
      ) : isLoading ? (
        <SkeletonRows rows={5} />
      ) : (
        <>
          <AppTable
            columns={columns}
            rows={rows.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)}
            empty={
              <EmptyState
                title={
                  status === "all"
                    ? "No serials"
                    : `No ${serialStatusLabel(status).toLowerCase()} serials`
                }
                description="Serials come in with purchases or when you edit the product."
              />
            }
          />
          <PaginationBar
            page={current}
            totalPages={totalPages}
            onPageChange={setPage}
            className="border-0 pt-0 print:hidden"
          />
        </>
      )}
      {editing ? (
        <SerialStatusDialog
          serial={editing}
          productId={product.id}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </Card>
  );
}

/** Manual correction of one serial's status; the product's stock re-syncs to its Available count. */
function SerialStatusDialog({
  serial,
  productId,
  onClose,
}: {
  serial: SerialWithSale;
  productId: number;
  onClose: () => void;
}) {
  const toast = useToast();
  const [setSerialStatus, { isLoading }] = useProductSerialStatusMutation();
  const [next, setNext] = useState<SerialStatus>(serial.status);

  async function onConfirm() {
    if (next === serial.status) return onClose();
    try {
      await setSerialStatus({
        serialId: serial.id,
        productId,
        status: next,
      }).unwrap();
      toast.success(`${serial.serial} is now ${serialStatusLabel(next)}`);
      onClose();
    } catch (err) {
      toast.error(apiErrorMessage(err, "Couldn't change the serial's status."));
    }
  }

  return (
    <ConfirmDialog
      open
      tone="primary"
      title={`Change status of ${serial.serial}`}
      description={
        <div className="flex flex-col gap-3">
          <p>
            This is a manual correction for when the record is wrong. It
            doesn&apos;t create or change any sale, purchase, return or service.
            Stock is recounted from the Available serials afterwards, so moving
            a serial to or from Available changes stock by one.
          </p>
          <Field label="New status">
            {(p) => (
              <Select
                {...p}
                value={next}
                onChange={(e) => setNext(e.target.value as SerialStatus)}
              >
                {SERIAL_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {serialStatusLabel(s)}
                    {s === serial.status ? " (current)" : ""}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>
      }
      confirmLabel="Change status"
      busy={isLoading}
      onConfirm={onConfirm}
      onCancel={onClose}
    />
  );
}
