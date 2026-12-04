"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAppSelector } from "@/app/redux";
import {
  PackagePlus,
  Plus,
  Edit,
  Trash2,
  Eye,
  Search,
  Filter,
  Download,
  ChevronDown,
  Calendar,
  User,
  DollarSign,
  Package,
  X,
} from "lucide-react";
import {
  useGetPurchasesQuery,
  useCreatePurchaseMutation,
  useUpdatePurchaseMutation,
  useDeletePurchaseMutation,
  useGetMeQuery,
} from "@/state/api";
import { getAuthUserId, unwrapAuthUser } from "@/lib/authUser";
import { Provider } from "react-redux";
import ProviderWrapper from "@/app/(components)/ProviderWrapper";
import {
  ModulePage,
  PageHeader,
  StatTile,
  DataToolbar,
  AppTable,
  EmptyState,
  LoadingBlock,
  ErrorBlock,
  PaginationBar,
  Badge,
  Select,
  Button,
} from "@/components/ui";
import { statusTone, formatStatusLabel } from "@/lib/statusTone";

// Use the types from your API instead of redefining them locally
type Purchase = import("@/state/api").Purchase;
type PurchaseItem = import("@/state/api").PurchaseItem;

// Helper interface for display data
interface PurchaseDisplayData {
  id: number;
  invoice_number: string;
  supplier_name: string;
  supplier_phone?: string;
  supplier_address?: string;
  date: string;
  total_amount: number;
  status: "received" | "pending" | "cancelled";
  payment_status: "paid" | "pending" | "overdue";
  items: Array<{
    id: number;
    product_id: number;
    product_name: string;
    quantity: number;
    price: number;
    total: number;
  }>;
  notes?: string;
  created_at: string;
  updated_at: string;
}

const PurchasesPage = () => {
  const router = useRouter();
  const isSidebarCollapsed = useAppSelector(
    (state) => state.global.isSidebarCollapsed
  );
  const { isAuthenticated, user: authUser } = useAppSelector(
    (state) => state.auth,
  );

  // API calls
  const {
    data: apiResponse,
    isLoading,
    error,
    refetch,
  } = useGetPurchasesQuery();
  const { data: meData } = useGetMeQuery(undefined, {
    skip: !isAuthenticated && !authUser,
  });
  const currentUserId = getAuthUserId(meData, authUser, unwrapAuthUser(meData));

  const [createPurchase] = useCreatePurchaseMutation();
  const [updatePurchase] = useUpdatePurchaseMutation();
  const [deletePurchase] = useDeletePurchaseMutation();

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPurchase, setEditingPurchase] = useState<Purchase | null>(null);
  const [showStatusFilter, setShowStatusFilter] = useState(false);

  const itemsPerPage = 10;

  // Safely get purchases array from API response
  const purchases =
    (apiResponse as any)?.data ||
    (Array.isArray(apiResponse) ? apiResponse : []);

  const getContentMargin = () => {
    return "ml-0";
  };

  // Helper function to safely parse dates
  const safeDateParse = (dateString: string | null | undefined): Date => {
    if (!dateString) return new Date();

    const date = new Date(dateString);
    return isNaN(date.getTime()) ? new Date() : date;
  };

  // Helper function to format date for display
  const formatDateForDisplay = (
    dateString: string | null | undefined
  ): string => {
    const date = safeDateParse(dateString);
    return date.toISOString().split("T")[0];
  };

  // Helper function to format date for form input
  const formatDateForInput = (
    dateString: string | null | undefined
  ): string => {
    const date = safeDateParse(dateString);
    return date.toLocaleDateString("en-CA"); // YYYY-MM-DD format
  };

  const getFilterDisplayText = () => {
    switch (statusFilter) {
      case "all":
        return "All Status";
      case "received":
        return "Received";
      case "pending":
        return "Pending";
      case "cancelled":
        return "Cancelled";
      default:
        return "All Status";
    }
  };

  // Helper function to get display values
  const getPurchaseDisplayData = (purchase: Purchase): PurchaseDisplayData => {
    return {
      id: purchase.id,
      invoice_number: `PUR-${purchase.id.toString().padStart(3, "0")}`,
      supplier_name: purchase.Suppliers?.name || "Unknown Supplier",
      supplier_phone: purchase.Suppliers?.phone || undefined,
      supplier_address: purchase.Suppliers?.address || undefined,
      date: formatDateForDisplay(purchase.created_at),
      total_amount: Number(purchase.totalAmount),
      status: "received", // Default status since it's not in your schema
      payment_status:
        Number(purchase.totalPaid) >= Number(purchase.totalAmount)
          ? "paid"
          : "pending",
      items: (purchase.PurchasesItems || []).map((item) => ({
        id: item.id,
        product_id: item.product_id,
        product_name: item.Products?.name || "Unknown Product",
        quantity: item.quantity,
        price: Number(item.unitPrice),
        total: item.quantity * Number(item.unitPrice),
      })),
      notes: purchase.note || undefined,
      created_at: purchase.created_at || purchase.createdAt || "",
      updated_at: purchase.updated_at || purchase.updatedAt || "",
    };
  };

  // Safely filter purchases
  const filteredPurchases = Array.isArray(purchases)
    ? purchases
        .filter((purchase) => {
          const displayData = getPurchaseDisplayData(purchase);
          return (
            displayData.invoice_number
              .toLowerCase()
              .includes(searchTerm.toLowerCase()) ||
            displayData.supplier_name
              .toLowerCase()
              .includes(searchTerm.toLowerCase())
          );
        })
        .filter((purchase) => {
          const displayData = getPurchaseDisplayData(purchase);
          return statusFilter === "all" || displayData.status === statusFilter;
        })
    : [];

  const handleDeletePurchase = async (id: number) => {
    if (confirm("Are you sure you want to delete this purchase?")) {
      try {
        await deletePurchase(id).unwrap();
        alert("Purchase deleted successfully!");
      } catch (error) {
        console.error("Failed to delete purchase:", error);
        alert("Failed to delete purchase. Please try again.");
      }
    }
  };

  const handleNewPurchase = () => {
    setEditingPurchase(null);
    setIsModalOpen(true);
  };

  const handleEditPurchase = (purchase: Purchase) => {
    setEditingPurchase(purchase);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingPurchase(null);
  };

  const handleSavePurchase = async (formData: any) => {
    try {
      if (!currentUserId) {
        alert("Please log in before creating a purchase.");
        return;
      }

      const serials = String(formData.serials || "")
        .split(/[\n,]+/)
        .map((s: string) => s.trim())
        .filter(Boolean);

      const purchaseData = {
        totalAmount: parseFloat(formData.total_amount),
        totalPaid: parseFloat(formData.total_paid || 0),
        dueDate: formData.due_date || new Date().toISOString(),
        note: formData.notes || "",
        supplier_id: parseInt(formData.supplier_id),
        user_id: currentUserId,
        items: [
          {
            product_id: parseInt(formData.product_id),
            quantity: parseInt(formData.quantity),
            unitPrice: parseFloat(formData.price),
            ...(serials.length > 0 ? { serials } : {}),
          },
        ],
      };

      if (editingPurchase) {
        await updatePurchase({
          id: editingPurchase.id,
          data: purchaseData,
        }).unwrap();
        alert("Purchase updated successfully!");
      } else {
        await createPurchase(purchaseData).unwrap();
        alert("Purchase created successfully!");
      }
      refetch();
      handleCloseModal();
    } catch (error) {
      console.error("Failed to save purchase:", error);
      alert("Failed to save purchase. Please try again.");
    }
  };

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentPurchases = filteredPurchases.slice(
    indexOfFirstItem,
    indexOfLastItem
  );
  const totalPages = Math.ceil(filteredPurchases.length / itemsPerPage);

  if (isLoading) {
    return (
      <ProviderWrapper>
        <LoadingBlock label="Loading purchases…" />
      </ProviderWrapper>
    );
  }

  if (error) {
    return (
      <ProviderWrapper>
        <ErrorBlock
          title="Error loading purchases"
          description="Failed to load purchases. Please try again."
          onRetry={() => refetch()}
        />
      </ProviderWrapper>
    );
  }

  return (
    <ProviderWrapper>
      <ModulePage>
        <PageHeader
          title="Purchases"
          description="Supplier receipts and stock intake"
          actions={
            <Button size="sm" onClick={handleNewPurchase}>
              <Plus className="h-4 w-4" />
              New purchase
            </Button>
          }
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <StatTile
            label="Purchases"
            value={purchases.length}
            icon={<PackagePlus className="h-5 w-5" />}
          />
          <StatTile
            label="Pending"
            value={
              purchases.filter(
                (p: Purchase) =>
                  getPurchaseDisplayData(p).status === "pending",
              ).length
            }
            icon={<Calendar className="h-5 w-5" />}
          />
          <StatTile
            label="Total cost"
            value={`৳${purchases
              .reduce(
                (sum: number, purchase: { totalAmount: number }) =>
                  sum + Number(purchase.totalAmount),
                0,
              )
              .toLocaleString()}`}
            icon={<DollarSign className="h-5 w-5" />}
          />
        </div>

        <DataToolbar
          search={searchTerm}
          onSearchChange={(v) => {
            setSearchTerm(v);
            setCurrentPage(1);
          }}
          searchPlaceholder="Search by invoice or supplier…"
          filters={
            <Select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-40"
            >
              <option value="all">All status</option>
              <option value="received">Received</option>
              <option value="pending">Pending</option>
              <option value="cancelled">Cancelled</option>
            </Select>
          }
        />

        <AppTable
          rows={currentPurchases}
          getKey={(p) => p.id}
          onRowClick={(p) => router.push(`/purchase/${p.id}`)}
          empty={
            <EmptyState
              icon={<PackagePlus className="h-10 w-10" />}
              title="No purchases found"
              description={
                searchTerm || statusFilter !== "all"
                  ? "Try adjusting search or filters"
                  : "No purchases recorded yet"
              }
            />
          }
          columns={[
            {
              key: "invoice",
              header: "Invoice",
              render: (purchase) => {
                const displayData = getPurchaseDisplayData(purchase);
                return (
                  <span className="font-mono text-[var(--accent)]">
                    {displayData.invoice_number}
                  </span>
                );
              },
            },
            {
              key: "supplier",
              header: "Supplier",
              render: (purchase) =>
                getPurchaseDisplayData(purchase).supplier_name,
            },
            {
              key: "date",
              header: "Date",
              render: (purchase) =>
                new Date(
                  getPurchaseDisplayData(purchase).date,
                ).toLocaleDateString(),
            },
            {
              key: "amount",
              header: "Amount",
              render: (purchase) =>
                `৳${getPurchaseDisplayData(purchase).total_amount}`,
            },
            {
              key: "status",
              header: "Status",
              render: (purchase) => {
                const status = getPurchaseDisplayData(purchase).status;
                return (
                  <Badge tone={statusTone(status)}>
                    {formatStatusLabel(status)}
                  </Badge>
                );
              },
            },
            {
              key: "payment",
              header: "Payment",
              hideOnMobile: true,
              render: (purchase) => {
                const payment =
                  getPurchaseDisplayData(purchase).payment_status;
                return (
                  <Badge tone={statusTone(payment)}>
                    {formatStatusLabel(payment)}
                  </Badge>
                );
              },
            },
            {
              key: "actions",
              header: "Actions",
              hideOnMobile: true,
              render: (purchase) => (
                <div
                  className="flex items-center gap-1"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => router.push(`/purchase/${purchase.id}`)}
                    className="rounded p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--accent)] cursor-pointer"
                    title="View"
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEditPurchase(purchase)}
                    className="rounded p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--accent)] cursor-pointer"
                    title="Edit"
                  >
                    <Edit className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeletePurchase(purchase.id)}
                    className="rounded p-1.5 text-[var(--text-muted)] hover:bg-[var(--danger-muted)] hover:text-[var(--danger)] cursor-pointer"
                    title="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ),
            },
          ]}
        />

        <PaginationBar
          page={currentPage}
          totalPages={totalPages || 1}
          onPageChange={setCurrentPage}
        />

      {/* Purchase Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="w-full max-w-4xl max-h-[90vh] overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)] shadow-xl">
            <div className="flex items-center justify-between border-b border-[var(--border)] p-6">
              <h2 className="text-xl font-semibold flex items-center gap-2">
                <PackagePlus className="w-5 h-5" />
                {editingPurchase ? "Edit Purchase" : "New Purchase"}
              </h2>
              <button
                onClick={handleCloseModal}
                className="p-2 hover:bg-[var(--bg-muted)] rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto max-h-[70vh]">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const formData = new FormData(e.currentTarget);
                  const data = Object.fromEntries(formData.entries());
                  handleSavePurchase(data);
                }}
                className="space-y-6"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-[var(--text-muted)] mb-2">
                      Invoice Number
                    </label>
                    <input
                      type="text"
                      name="invoice_number"
                      defaultValue={
                        editingPurchase
                          ? `PUR-${editingPurchase.id
                              .toString()
                              .padStart(3, "0")}`
                          : `PUR-${Date.now()}`
                      }
                      className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]"
                      readOnly
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[var(--text-muted)] mb-2">
                      Supplier ID
                    </label>
                    <input
                      type="number"
                      name="supplier_id"
                      defaultValue={editingPurchase?.supplier_id}
                      className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[var(--text-muted)] mb-2">
                      Due Date
                    </label>
                    <input
                      type="date"
                      name="due_date"
                      defaultValue={
                        editingPurchase?.dueDate
                          ? formatDateForInput(editingPurchase.dueDate)
                          : formatDateForInput(new Date().toISOString())
                      }
                      className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[var(--text-muted)] mb-2">
                      Total Amount
                    </label>
                    <input
                      type="number"
                      name="total_amount"
                      step="0.01"
                      defaultValue={
                        editingPurchase
                          ? Number(editingPurchase.totalAmount)
                          : ""
                      }
                      className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[var(--text-muted)] mb-2">
                      Total Paid
                    </label>
                    <input
                      type="number"
                      name="total_paid"
                      step="0.01"
                      defaultValue={
                        editingPurchase ? Number(editingPurchase.totalPaid) : 0
                      }
                      className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[var(--text-muted)] mb-2">
                    Notes
                  </label>
                  <textarea
                    name="notes"
                    defaultValue={editingPurchase?.note || ""}
                    rows={3}
                    className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]"
                  />
                </div>

                {/* Items Section */}
                <div>
                  <h3 className="text-lg font-medium mb-4">Purchase Items</h3>
                  <div className="space-y-4">
                    {editingPurchase?.PurchasesItems?.map((item, index) => (
                      <div
                        key={item.id}
                        className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 border rounded-lg"
                      >
                        <div>
                          <label className="block text-sm font-medium text-[var(--text-muted)] mb-2">
                            Product ID
                          </label>
                          <input
                            type="number"
                            name="product_id"
                            defaultValue={item.product_id}
                            className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-[var(--text-muted)] mb-2">
                            Quantity
                          </label>
                          <input
                            type="number"
                            name="quantity"
                            defaultValue={item.quantity}
                            className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-[var(--text-muted)] mb-2">
                            Price
                          </label>
                          <input
                            type="number"
                            name="price"
                            step="0.01"
                            defaultValue={Number(item.unitPrice)}
                            className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]"
                            required
                          />
                        </div>
                      </div>
                    ))}
                    {!editingPurchase && (
                      <div className="space-y-4 p-4 border rounded-lg">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-[var(--text-muted)] mb-2">
                              Product ID
                            </label>
                            <input
                              type="number"
                              name="product_id"
                              className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]"
                              placeholder="Product ID"
                              required
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-[var(--text-muted)] mb-2">
                              Quantity
                            </label>
                            <input
                              type="number"
                              name="quantity"
                              className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]"
                              placeholder="Quantity"
                              required
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-[var(--text-muted)] mb-2">
                              Price
                            </label>
                            <input
                              type="number"
                              name="price"
                              step="0.01"
                              className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]"
                              placeholder="Price"
                              required
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-[var(--text-muted)] mb-2">
                            Serials (serialized products)
                          </label>
                          <textarea
                            name="serials"
                            rows={3}
                            placeholder="One serial per line (or comma-separated). Leave blank to auto-generate."
                            className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]"
                          />
                          <p className="text-xs text-[var(--text-muted)] mt-1">
                            Required count must match quantity when provided. Blank = auto serials for serialized stock.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-6 border-t">
                  <button
                    type="button"
                    onClick={handleCloseModal}
                    className="px-4 py-2 border border-[var(--border)] rounded-lg hover:bg-[var(--bg-muted)] transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[var(--accent)] text-[var(--accent-fg)] rounded-lg hover:bg-[var(--accent)] transition-colors flex items-center gap-2"
                  >
                    {editingPurchase ? "Update Purchase" : "Create Purchase"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
      </ModulePage>
    </ProviderWrapper>
  );
};

export default PurchasesPage;
