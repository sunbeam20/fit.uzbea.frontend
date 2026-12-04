"use client";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Edit,
  Trash2,
  User,
  Calendar,
  FileText,
  DollarSign,
  Package,
  Printer,
  Download,
  CreditCard,
  Coins,
  RefreshCw,
  X,
} from "lucide-react";
import {
  useGetSalesReturnQuery,
  useDeleteSalesReturnMutation,
  useUpdateSalesReturnMutation,
} from "@/state/api";
import ProviderWrapper from "@/app/(components)/ProviderWrapper";
import { ModulePage, PageHeader, StatTile, LoadingBlock, ErrorBlock, Badge, Button } from "@/components/ui";
import { statusTone, formatStatusLabel } from "@/lib/statusTone";

interface SalesReturnItem {
  id: number;
  product_id: number;
  product_name: string;
  quantity: number;
  price: number;
  return_reason: string;
}

interface SalesReturn {
  id: number;
  return_number: string;
  original_invoice: string;
  customer_name: string;
  customer_phone?: string;
  customer_address?: string;
  date: string;
  total_amount: number;
  reason: string;
  status: "completed" | "pending" | "rejected";
  refund_method: string;
  items: SalesReturnItem[];
  created_at: string;
  updated_at: string;
}

const SingleSalesReturnPage = () => {
  const params = useParams();
  const router = useRouter();
  const salesReturnId = parseInt(params.id as string);

  // API calls
  const {
    data: salesReturn,
    isLoading,
    error,
    refetch,
  } = useGetSalesReturnQuery(salesReturnId);
  const [deleteSalesReturn] = useDeleteSalesReturnMutation();
  const [updateSalesReturn] = useUpdateSalesReturnMutation();

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const handleDelete = async () => {
    try {
      await deleteSalesReturn(salesReturnId).unwrap();
      router.push("/salesreturn");
    } catch (error) {
      console.error("Failed to delete sales return:", error);
      alert("Failed to delete sales return. Please try again.");
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleEdit = () => {
    setIsEditModalOpen(true);
  };

  const handleCloseEditModal = () => {
    setIsEditModalOpen(false);
  };

  const handleSaveEdit = async (formData: any) => {
    try {
      await updateSalesReturn({
        id: salesReturnId,
        ...formData,
      }).unwrap();

      refetch();
      handleCloseEditModal();
      alert("Sales return updated successfully!");
    } catch (error) {
      console.error("Failed to update sales return:", error);
      alert("Failed to update sales return. Please try again.");
    }
  };

  const getRefundMethodIcon = (method: string) => {
    switch (method) {
      case "Cash":
        return <Coins className="w-5 h-5" />;
      case "Credit Card":
        return <CreditCard className="w-5 h-5" />;
      case "Bank Transfer":
        return <DollarSign className="w-5 h-5" />;
      default:
        return <DollarSign className="w-5 h-5" />;
    }
  };

  if (isLoading) {
    return (
      <ProviderWrapper>
        <LoadingBlock label="Loading sales return details…" />
      </ProviderWrapper>
    );
  }

  if (error || !salesReturn) {
    return (
      <ProviderWrapper>
        <ErrorBlock
          title="Sales return not found"
          description="The sales return you're looking for doesn't exist or has been removed."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="outline" size="sm" onClick={() => router.push("/salesreturn")}>
                <ArrowLeft className="h-4 w-4" />
                Back to Sales Returns
              </Button>
              <Button size="sm" onClick={() => refetch()}>
                <RefreshCw className="h-4 w-4" />
                Retry
              </Button>
            </div>
          }
        />
      </ProviderWrapper>
    );
  }

  return (
    <ProviderWrapper>
      <ModulePage>
        <PageHeader
          title={`Return ${salesReturn.return_number}`}
          description={`Dated ${new Date(salesReturn.date).toLocaleDateString()}`}
          actions={
            <div className="flex flex-wrap items-center gap-2 print:hidden">
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push("/salesreturn")}
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </Button>
              <Button size="sm" variant="outline" onClick={handlePrint}>
                <Printer className="h-4 w-4" />
                Print
              </Button>
              <Button size="sm" onClick={handleEdit}>
                <Edit className="h-4 w-4" />
                Edit
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowDeleteConfirm(true)}
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </Button>
            </div>
          }
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatTile
            label="Refund"
            value={`৳${Number(salesReturn.total_amount).toFixed(2)}`}
            icon={<DollarSign className="h-5 w-5" />}
          />
          <StatTile
            label="Items"
            value={String(salesReturn.items?.length || 0)}
            icon={<Package className="h-5 w-5" />}
          />
          <StatTile
            label="Method"
            value={salesReturn.refund_method || "—"}
            icon={getRefundMethodIcon(salesReturn.refund_method)}
          />
          <StatTile
            label="Status"
            value={
              <span className="inline-flex align-middle text-xs font-medium normal-case tracking-normal">
                <Badge tone={statusTone(salesReturn.status)}>
                  {formatStatusLabel(salesReturn.status)}
                </Badge>
              </span>
            }
          />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Main: line items first */}
          <div className="space-y-6 lg:col-span-2">
            <div className="ui-surface overflow-hidden border border-[var(--border)] bg-[var(--surface)]">
              <div className="p-6">
                <h2 className="mb-4 flex items-center gap-2 text-xl font-bold">
                  <Package className="w-5 h-5" />
                  Returned Items ({salesReturn.items?.length || 0})
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="border-b border-[var(--border)]">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider">
                          Product
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider">
                          Qty
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider">
                          Price
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider">
                          Total
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider">
                          Reason
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)]">
                      {(salesReturn.items || []).map((item) => (
                        <tr key={item.id}>
                          <td className="whitespace-nowrap px-4 py-3">
                            <div className="text-sm font-medium">{item.product_name}</div>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            <div className="text-sm">{item.quantity}</div>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            <div className="text-sm">৳{item.price}</div>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            <div className="text-sm font-medium">
                              ৳{item.quantity * item.price}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="text-sm text-[var(--text-muted)] max-w-xs">
                              {item.return_reason}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="ui-surface border border-[var(--border)] bg-[var(--surface)] p-6 print:hidden">
              <h3 className="mb-4 text-lg font-bold">Quick Actions</h3>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={handlePrint}>
                  <Printer className="h-4 w-4" />
                  Print Return Slip
                </Button>
                <Button variant="outline" size="sm" onClick={handlePrint}>
                  <Download className="h-4 w-4" />
                  Download PDF
                </Button>
              </div>
            </div>
          </div>

          {/* Side meta: customer / notes */}
          <div className="space-y-6">
            <div className="ui-surface border border-[var(--border)] bg-[var(--surface)] p-6">
              <h3 className="mb-4 flex items-center gap-2 text-lg font-bold">
                <User className="w-5 h-5" />
                Customer
              </h3>
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-[var(--text-muted)]">Name</p>
                  <p className="font-semibold">{salesReturn.customer_name}</p>
                </div>
                {salesReturn.customer_phone ? (
                  <div>
                    <p className="text-xs text-[var(--text-muted)]">Phone</p>
                    <p>{salesReturn.customer_phone}</p>
                  </div>
                ) : null}
                {salesReturn.customer_address ? (
                  <div>
                    <p className="text-xs text-[var(--text-muted)]">Address</p>
                    <p>{salesReturn.customer_address}</p>
                  </div>
                ) : null}
              </div>
            </div>

            <div className="ui-surface border border-[var(--border)] bg-[var(--surface)] p-6">
              <h3 className="mb-4 flex items-center gap-2 text-lg font-bold">
                <FileText className="w-5 h-5" />
                Return Details
              </h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Return #</span>
                  <span className="font-mono font-semibold">{salesReturn.return_number}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Invoice</span>
                  <span className="font-semibold text-[var(--accent)]">
                    {salesReturn.original_invoice}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Method</span>
                  <span className="font-semibold flex items-center gap-2">
                    {getRefundMethodIcon(salesReturn.refund_method)}
                    {salesReturn.refund_method}
                  </span>
                </div>
                <div className="border-t border-[var(--border)] pt-3">
                  <p className="mb-1 text-xs text-[var(--text-muted)]">Reason</p>
                  <p className="whitespace-pre-wrap text-sm">{salesReturn.reason}</p>
                </div>
              </div>
            </div>

            <div className="ui-surface border border-[var(--border)] bg-[var(--surface)] p-6">
              <h3 className="mb-4 flex items-center gap-2 text-lg font-bold">
                <Calendar className="w-5 h-5" />
                Dates
              </h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Return Date</span>
                  <span className="font-semibold">
                    {new Date(salesReturn.date).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Created</span>
                  <span className="text-sm">
                    {new Date(salesReturn.created_at).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Updated</span>
                  <span className="text-sm">
                    {new Date(salesReturn.updated_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Delete Confirmation Modal */}
        {showDeleteConfirm && (
          <div className="fixed inset-0 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="rounded-lg border max-w-md w-full bg-white">
              <div className="p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 bg-red-100 rounded-lg">
                    <Trash2 className="w-6 h-6 text-red-500" />
                  </div>
                  <h3 className="text-lg font-bold">Delete Sales Return</h3>
                </div>

                <p className="text-gray-600 mb-6">
                  Are you sure you want to delete sales return{" "}
                  <strong>{salesReturn.return_number}</strong>? This action
                  cannot be undone and will affect your inventory and financial
                  records.
                </p>

                <div className="flex justify-end gap-3">
                  <button
                    onClick={() => setShowDeleteConfirm(false)}
                    className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleDelete}
                    className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600"
                  >
                    Delete Return
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Edit Sales Return Modal */}
        {isEditModalOpen && (
          <div className="fixed inset-0 backdrop-blur-sm bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] shadow-xl print:shadow-none w-full max-w-4xl max-h-[90vh] overflow-hidden">
              <div className="flex items-center justify-between p-6 border-b">
                <h2 className="text-xl font-semibold flex items-center gap-2">
                  <Edit className="w-5 h-5" />
                  Edit Sales Return
                </h2>
                <button
                  onClick={handleCloseEditModal}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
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
                    handleSaveEdit(data);
                  }}
                  className="space-y-6"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Return Number
                      </label>
                      <input
                        type="text"
                        name="return_number"
                        defaultValue={salesReturn.return_number}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-[var(--accent)]"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Original Invoice
                      </label>
                      <input
                        type="text"
                        name="original_invoice"
                        defaultValue={salesReturn.original_invoice}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-[var(--accent)]"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Customer Name
                      </label>
                      <input
                        type="text"
                        name="customer_name"
                        defaultValue={salesReturn.customer_name}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-[var(--accent)]"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Customer Phone
                      </label>
                      <input
                        type="tel"
                        name="customer_phone"
                        defaultValue={salesReturn.customer_phone}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-[var(--accent)]"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Date
                      </label>
                      <input
                        type="date"
                        name="date"
                        defaultValue={salesReturn.date}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-[var(--accent)]"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Status
                      </label>
                      <select
                        name="status"
                        defaultValue={salesReturn.status}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-[var(--accent)]"
                      >
                        <option value="pending">Pending</option>
                        <option value="completed">Completed</option>
                        <option value="rejected">Rejected</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Refund Method
                      </label>
                      <select
                        name="refund_method"
                        defaultValue={salesReturn.refund_method}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-[var(--accent)]"
                      >
                        <option value="Cash">Cash</option>
                        <option value="Credit Card">Credit Card</option>
                        <option value="Bank Transfer">Bank Transfer</option>
                        <option value="Store Credit">Store Credit</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Total Amount
                      </label>
                      <input
                        type="number"
                        name="total_amount"
                        step="0.01"
                        defaultValue={salesReturn.total_amount}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-[var(--accent)]"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Reason
                    </label>
                    <textarea
                      name="reason"
                      defaultValue={salesReturn.reason}
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-[var(--accent)]"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Customer Address
                    </label>
                    <textarea
                      name="customer_address"
                      defaultValue={salesReturn.customer_address}
                      rows={2}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-[var(--accent)]"
                    />
                  </div>

                  <div>
                    <h3 className="text-lg font-medium mb-4">Return Items</h3>
                    <div className="space-y-4">
                      {salesReturn.items.map((item, index) => (
                        <div
                          key={item.id}
                          className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 border rounded-lg"
                        >
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Product
                            </label>
                            <input
                              type="text"
                              name={`items[${index}].product_name`}
                              defaultValue={item.product_name}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-[var(--accent)]"
                              placeholder="Product name"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Quantity
                            </label>
                            <input
                              type="number"
                              name={`items[${index}].quantity`}
                              defaultValue={item.quantity}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-[var(--accent)]"
                              placeholder="Quantity"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Price
                            </label>
                            <input
                              type="number"
                              name={`items[${index}].price`}
                              step="0.01"
                              defaultValue={item.price}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-[var(--accent)]"
                              placeholder="Price"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Reason
                            </label>
                            <input
                              type="text"
                              name={`items[${index}].return_reason`}
                              defaultValue={item.return_reason}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-[var(--accent)]"
                              placeholder="Return reason"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 pt-6 border-t">
                    <button
                      type="button"
                      onClick={handleCloseEditModal}
                      className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 bg-[var(--accent)] text-white rounded-lg hover:bg-[var(--accent)] transition-colors flex items-center gap-2"
                    >
                      Update Return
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

export default SingleSalesReturnPage;
