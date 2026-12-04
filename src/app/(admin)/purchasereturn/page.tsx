"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAppSelector } from "@/app/redux";
import {
  Redo2,
  Plus,
  Edit,
  Trash2,
  Eye,
  Search,
  Filter,
  Download,
  Calendar,
  User,
  Package,
  DollarSign,
  AlertTriangle,
  RefreshCw,
  Truck,
  X,
} from "lucide-react";
import {
  useGetPurchaseReturnsQuery,
  useCreatePurchaseReturnMutation,
  useUpdatePurchaseReturnMutation,
  useDeletePurchaseReturnMutation,
} from "@/state/api";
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

interface PurchaseReturnItem {
  id: number;
  product_id: number;
  product_name: string;
  quantity: number;
  price: number;
  return_reason: string;
}

interface PurchaseReturn {
  id: number;
  return_number: string;
  original_invoice: string;
  supplier_name: string;
  supplier_phone?: string;
  supplier_address?: string;
  date: string;
  total_amount: number;
  reason: string;
  status: "completed" | "pending" | "rejected";
  refund_method: string;
  items: PurchaseReturnItem[];
  created_at: string;
  updated_at: string;
}

const PurchaseReturnPage = () => {
  const router = useRouter();
  const isSidebarCollapsed = useAppSelector(
    (state) => state.global.isSidebarCollapsed
  );
  const isDarkMode = useAppSelector((state) => state.global.isDarkMode);

  // API calls
  const { 
    data: purchaseReturns = [], 
    isLoading, 
    error, 
    refetch 
  } = useGetPurchaseReturnsQuery();
  const [createPurchaseReturn] = useCreatePurchaseReturnMutation();
  const [updatePurchaseReturn] = useUpdatePurchaseReturnMutation();
  const [deletePurchaseReturn] = useDeletePurchaseReturnMutation();

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingReturn, setEditingReturn] = useState<PurchaseReturn | null>(null);
  const itemsPerPage = 10;

  const getContentMargin = () => {
    return "ml-0";
  };

  const filteredPurchaseReturns = purchaseReturns.filter(returnItem =>
    returnItem.return_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
    returnItem.supplier_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    returnItem.original_invoice.toLowerCase().includes(searchTerm.toLowerCase())
  ).filter(returnItem =>
    statusFilter === "all" || returnItem.status === statusFilter
  );

  const handleDeletePurchaseReturn = async (id: number) => {
    if (confirm("Are you sure you want to delete this purchase return?")) {
      try {
        await deletePurchaseReturn(id).unwrap();
      } catch (error) {
        console.error("Failed to delete purchase return:", error);
        alert("Failed to delete purchase return. Please try again.");
      }
    }
  };

  const handleNewReturn = () => {
    setEditingReturn(null);
    setIsModalOpen(true);
  };

  const handleEditReturn = (returnItem: PurchaseReturn) => {
    setEditingReturn(returnItem);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingReturn(null);
  };

  const handleSaveReturn = async (formData: any) => {
    try {
      if (editingReturn) {
        // Update existing return
        await updatePurchaseReturn({
          id: editingReturn.id,
          ...formData
        }).unwrap();
        alert('Purchase return updated successfully!');
      } else {
        // Create new return
        await createPurchaseReturn(formData).unwrap();
        alert('Purchase return created successfully!');
      }
      refetch();
      handleCloseModal();
    } catch (error) {
      console.error('Failed to save purchase return:', error);
      alert('Failed to save purchase return. Please try again.');
    }
  };

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentPurchaseReturns = filteredPurchaseReturns.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredPurchaseReturns.length / itemsPerPage);

  if (isLoading) {
    return (
      <ProviderWrapper>
        <LoadingBlock label="Loading purchase returns…" />
      </ProviderWrapper>
    );
  }

  if (error) {
    return (
      <ProviderWrapper>
        <ErrorBlock
          title="Error loading purchase returns"
          description="Failed to load purchase returns. Please try again."
          onRetry={() => refetch()}
        />
      </ProviderWrapper>
    );
  }

  return (
    <ProviderWrapper>
      <ModulePage>
        <PageHeader
          title="Purchase Returns"
          description="Manage your purchase return transactions"
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatTile
            label="Total Returns"
            value={purchaseReturns.length}
            icon={<Redo2 className="h-5 w-5" />}
          />
          <StatTile
            label="Completed"
            value={
              purchaseReturns.filter((r) => r.status === "completed").length
            }
            icon={<Calendar className="h-5 w-5" />}
          />
          <StatTile
            label="Pending"
            value={purchaseReturns.filter((r) => r.status === "pending").length}
            icon={<AlertTriangle className="h-5 w-5" />}
          />
          <StatTile
            label="Total Amount"
            value={`৳${purchaseReturns
              .reduce((sum, returnItem) => sum + returnItem.total_amount, 0)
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
          searchPlaceholder="Search return number, supplier, or invoice…"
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
              <option value="completed">Completed</option>
              <option value="pending">Pending</option>
              <option value="rejected">Rejected</option>
            </Select>
          }
        />

        <AppTable
          rows={currentPurchaseReturns}
          getKey={(r) => r.id}
          onRowClick={(r) => router.push(`/purchasereturn/${r.id}`)}
          empty={
            <EmptyState
              icon={<Redo2 className="h-10 w-10" />}
              title="No purchase returns found"
              description={
                searchTerm || statusFilter !== "all"
                  ? "Try adjusting search or filters"
                  : "No purchase returns recorded yet"
              }
            />
          }
          columns={[
            {
              key: "returnNo",
              header: "Return",
              render: (item) => (
                <span className="font-mono text-[var(--accent)]">
                  {item.return_number}
                </span>
              ),
            },
            {
              key: "supplier",
              header: "Supplier",
              render: (item) => item.supplier_name,
            },
            {
              key: "invoice",
              header: "Invoice",
              hideOnMobile: true,
              render: (item) => item.original_invoice,
            },
            {
              key: "date",
              header: "Date",
              render: (item) => new Date(item.date).toLocaleDateString(),
            },
            {
              key: "amount",
              header: "Amount",
              render: (item) => (
                <span className="tabular-nums text-[var(--danger)]">
                  ৳{item.total_amount}
                </span>
              ),
            },
            {
              key: "reason",
              header: "Reason",
              hideOnMobile: true,
              render: (item) => (
                <span className="max-w-xs truncate block" title={item.reason}>
                  {item.reason}
                </span>
              ),
            },
            {
              key: "status",
              header: "Status",
              render: (item) => (
                <Badge tone={statusTone(item.status)}>
                  {formatStatusLabel(item.status)}
                </Badge>
              ),
            },
            {
              key: "actions",
              header: "Actions",
              hideOnMobile: true,
              render: (item) => (
                <div
                  className="flex items-center gap-1"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => router.push(`/purchasereturn/${item.id}`)}
                    className="rounded p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--accent)] cursor-pointer"
                    title="View"
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEditReturn(item)}
                    className="rounded p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--accent)] cursor-pointer"
                    title="Edit"
                  >
                    <Edit className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeletePurchaseReturn(item.id)}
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

      {/* Purchase Return Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden text-[var(--text)]">
            <div className="flex items-center justify-between p-6 border-b border-[var(--border)]">
              <h2 className="text-xl font-semibold flex items-center gap-2">
                <Redo2 className="w-5 h-5" />
                {editingReturn ? 'Edit Purchase Return' : 'New Purchase Return'}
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
                  handleSaveReturn(data);
                }}
                className="space-y-6"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-[var(--text-muted)] mb-2">
                      Return Number
                    </label>
                    <input
                      type="text"
                      name="return_number"
                      defaultValue={editingReturn?.return_number || `PRET-${Date.now()}`}
                      className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] text-[var(--text)]"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[var(--text-muted)] mb-2">
                      Original Invoice
                    </label>
                    <input
                      type="text"
                      name="original_invoice"
                      defaultValue={editingReturn?.original_invoice}
                      className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] text-[var(--text)]"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[var(--text-muted)] mb-2">
                      Supplier Name
                    </label>
                    <input
                      type="text"
                      name="supplier_name"
                      defaultValue={editingReturn?.supplier_name}
                      className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] text-[var(--text)]"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[var(--text-muted)] mb-2">
                      Supplier Phone
                    </label>
                    <input
                      type="tel"
                      name="supplier_phone"
                      defaultValue={editingReturn?.supplier_phone}
                      className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] text-[var(--text)]"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[var(--text-muted)] mb-2">
                      Date
                    </label>
                    <input
                      type="date"
                      name="date"
                      defaultValue={editingReturn?.date || new Date().toISOString().split('T')[0]}
                      className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] text-[var(--text)]"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[var(--text-muted)] mb-2">
                      Status
                    </label>
                    <select
                      name="status"
                      defaultValue={editingReturn?.status || 'pending'}
                      className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] text-[var(--text)]"
                    >
                      <option value="pending">Pending</option>
                      <option value="completed">Completed</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[var(--text-muted)] mb-2">
                      Refund Method
                    </label>
                    <select
                      name="refund_method"
                      defaultValue={editingReturn?.refund_method || 'cash'}
                      className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] text-[var(--text)]"
                    >
                      <option value="cash">Cash</option>
                      <option value="bank_transfer">Bank Transfer</option>
                      <option value="credit_card">Credit Card</option>
                      <option value="supplier_credit">Supplier Credit</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[var(--text-muted)] mb-2">
                      Total Amount
                    </label>
                    <input
                      type="number"
                      name="total_amount"
                      step="0.01"
                      defaultValue={editingReturn?.total_amount}
                      className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] text-[var(--text)]"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[var(--text-muted)] mb-2">
                    Reason
                  </label>
                  <textarea
                    name="reason"
                    defaultValue={editingReturn?.reason}
                    rows={3}
                    className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] text-[var(--text)]"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[var(--text-muted)] mb-2">
                    Supplier Address
                  </label>
                  <textarea
                    name="supplier_address"
                    defaultValue={editingReturn?.supplier_address}
                    rows={2}
                    className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] text-[var(--text)]"
                  />
                </div>

                {/* Items Section */}
                <div>
                  <h3 className="text-lg font-medium mb-4">Return Items</h3>
                  <div className="space-y-4">
                    {editingReturn?.items.map((item, index) => (
                      <div key={item.id} className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 border rounded-lg">
                        <div>
                          <label className="block text-sm font-medium text-[var(--text-muted)] mb-2">
                            Product
                          </label>
                          <input
                            type="text"
                            name={`items[${index}].product_name`}
                            defaultValue={item.product_name}
                            className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] text-[var(--text)]"
                            placeholder="Product name"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-[var(--text-muted)] mb-2">
                            Quantity
                          </label>
                          <input
                            type="number"
                            name={`items[${index}].quantity`}
                            defaultValue={item.quantity}
                            className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] text-[var(--text)]"
                            placeholder="Quantity"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-[var(--text-muted)] mb-2">
                            Price
                          </label>
                          <input
                            type="number"
                            name={`items[${index}].price`}
                            step="0.01"
                            defaultValue={item.price}
                            className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] text-[var(--text)]"
                            placeholder="Price"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-[var(--text-muted)] mb-2">
                            Reason
                          </label>
                          <input
                            type="text"
                            name={`items[${index}].return_reason`}
                            defaultValue={item.return_reason}
                            className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] text-[var(--text)]"
                            placeholder="Return reason"
                          />
                        </div>
                      </div>
                    ))}
                    {!editingReturn && (
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 border rounded-lg">
                        <div>
                          <label className="block text-sm font-medium text-[var(--text-muted)] mb-2">
                            Product
                          </label>
                          <input
                            type="text"
                            name="items[0].product_name"
                            className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] text-[var(--text)]"
                            placeholder="Product name"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-[var(--text-muted)] mb-2">
                            Quantity
                          </label>
                          <input
                            type="number"
                            name="items[0].quantity"
                            className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] text-[var(--text)]"
                            placeholder="Quantity"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-[var(--text-muted)] mb-2">
                            Price
                          </label>
                          <input
                            type="number"
                            name="items[0].price"
                            step="0.01"
                            className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] text-[var(--text)]"
                            placeholder="Price"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-[var(--text-muted)] mb-2">
                            Reason
                          </label>
                          <input
                            type="text"
                            name="items[0].return_reason"
                            className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] text-[var(--text)]"
                            placeholder="Return reason"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-6 border-t border-[var(--border)]">
                  <button
                    type="button"
                    onClick={handleCloseModal}
                    className="px-4 py-2 border border-[var(--border)] rounded-lg hover:bg-[var(--bg-muted)] transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[var(--accent)] text-white rounded-lg hover:bg-[var(--accent)] transition-colors flex items-center gap-2"
                  >
                    {editingReturn ? 'Update Return' : 'Create Return'}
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

export default PurchaseReturnPage;