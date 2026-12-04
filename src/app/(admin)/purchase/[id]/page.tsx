"use client";
import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAppSelector } from "@/app/redux";
import {
  ArrowLeft,
  Edit,
  Trash2,
  PackagePlus,
  User,
  Calendar,
  FileText,
  DollarSign,
  Package,
  Printer,
  Download,
  Truck,
  X,
  RefreshCw,
} from "lucide-react";
import {
  useGetPurchaseQuery,
  useUpdatePurchaseMutation,
  useDeletePurchaseMutation,
} from "@/state/api";
import ProviderWrapper from "@/app/(components)/ProviderWrapper";
import { ModulePage, PageHeader, StatTile, LoadingBlock, ErrorBlock, Badge, Button } from "@/components/ui";
import { statusTone, formatStatusLabel } from "@/lib/statusTone";

// Use the types from your API
type Purchase = import('@/state/api').Purchase;
type PurchaseItem = import('@/state/api').PurchaseItem;

const SinglePurchasePage = () => {
  const params = useParams();
  const router = useRouter();
  const purchaseId = parseInt(params.id as string);

  const isSidebarCollapsed = useAppSelector(
    (state) => state.global.isSidebarCollapsed
  );

  // API calls
  const { 
    data: purchaseResponse, 
    isLoading, 
    error, 
    refetch,
    isError 
  } = useGetPurchaseQuery(purchaseId);
  
  const [updatePurchase] = useUpdatePurchaseMutation();
  const [deletePurchase] = useDeletePurchaseMutation();

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // Safely extract purchase data from response
  const purchase = (purchaseResponse as any)?.data || purchaseResponse;

  // Debug logging
  useEffect(() => {
    console.log('Purchase ID:', purchaseId);
    console.log('Purchase response:', purchaseResponse);
    console.log('Purchase data:', purchase);
    console.log('Error:', error);
    console.log('Loading:', isLoading);
  }, [purchaseId, purchaseResponse, purchase, error, isLoading]);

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
  const formatDateForDisplay = (dateString: string | null | undefined): string => {
    const date = safeDateParse(dateString);
    return date.toLocaleDateString();
  };

  // Helper function to format date for form input
  const formatDateForInput = (dateString: string | null | undefined): string => {
    const date = safeDateParse(dateString);
    return date.toISOString().split('T')[0];
  };

  // Helper function to get display data
  const getPurchaseDisplayData = (purchase: Purchase) => {
    const totalAmount = Number(purchase.totalAmount) || 0;
    const totalPaid = Number(purchase.totalPaid) || 0;
    const balanceDue = totalAmount - totalPaid;
    
    return {
      id: purchase.id,
      invoice_number: `PUR-${purchase.id.toString().padStart(3, '0')}`,
      supplier_name: purchase.Suppliers?.name || 'Unknown Supplier',
      supplier_phone: purchase.Suppliers?.phone || 'N/A',
      supplier_address: purchase.Suppliers?.address || 'N/A',
      date: formatDateForDisplay(purchase.created_at),
      total_amount: totalAmount,
      total_paid: totalPaid,
      balance_due: balanceDue,
      due_date: formatDateForDisplay(purchase.dueDate),
      status: "received" as const,
      payment_status: totalPaid >= totalAmount ? "paid" : balanceDue > 0 ? "pending" : "overdue",
      items: (purchase.PurchasesItems || []).map(item => ({
        id: item.id,
        product_id: item.product_id,
        product_name: item.Products?.name || 'Unknown Product',
        quantity: item.quantity,
        price: Number(item.unitPrice) || 0,
        total: item.quantity * (Number(item.unitPrice) || 0)
      })),
      notes: purchase.note || 'No notes',
      created_at: purchase.created_at,
      updated_at: purchase.updated_at
    };
  };

  const handleDelete = async () => {
    try {
      await deletePurchase(purchaseId).unwrap();
      router.push("/purchase");
    } catch (error) {
      console.error("Failed to delete purchase:", error);
      alert("Failed to delete purchase. Please try again.");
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
      const purchaseData = {
        totalAmount: parseFloat(formData.total_amount),
        totalPaid: parseFloat(formData.total_paid || 0),
        dueDate: formData.due_date || new Date().toISOString(),
        note: formData.notes || '',
        supplier_id: parseInt(formData.supplier_id),
      };

      await updatePurchase({
        id: purchaseId,
        data: purchaseData
      }).unwrap();

      refetch();
      handleCloseEditModal();
      alert('Purchase updated successfully!');
    } catch (error) {
      console.error('Failed to update purchase:', error);
      alert('Failed to update purchase. Please try again.');
    }
  };

  if (isLoading) {
    return (
      <ProviderWrapper>
        <LoadingBlock label="Loading purchase details…" />
      </ProviderWrapper>
    );
  }

  if (isError || !purchase) {
    return (
      <ProviderWrapper>
        <ErrorBlock
          title={isError ? "Error loading purchase" : "Purchase not found"}
          description={
            isError
              ? "Failed to load purchase details. Please try again."
              : "The purchase you're looking for doesn't exist or has been removed."
          }
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="outline" size="sm" onClick={() => router.push("/purchase")}>
                <ArrowLeft className="h-4 w-4" />
                Back to Purchases
              </Button>
              {isError ? (
                <Button size="sm" onClick={() => refetch()}>
                  <RefreshCw className="h-4 w-4" />
                  Retry
                </Button>
              ) : null}
            </div>
          }
        />
      </ProviderWrapper>
    );
  }

  const displayData = getPurchaseDisplayData(purchase);

  return (
    <ProviderWrapper>
      <ModulePage>
        <PageHeader
          title={`Purchase ${displayData.invoice_number}`}
          description={`Dated ${displayData.date}`}
          actions={
            <div className="flex flex-wrap items-center gap-2 print:hidden">
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push("/purchase")}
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
            label="Total"
            value={`৳${Number(displayData.total_amount).toFixed(2)}`}
            icon={<DollarSign className="h-5 w-5" />}
          />
          <StatTile
            label="Paid"
            value={`৳${Number(displayData.total_paid).toFixed(2)}`}
            icon={<PackagePlus className="h-5 w-5" />}
          />
          <StatTile
            label="Due"
            value={`৳${Number(displayData.balance_due).toFixed(2)}`}
            icon={<FileText className="h-5 w-5" />}
          />
          <StatTile
            label="Status"
            value={
              <span className="inline-flex flex-wrap items-center gap-2 align-middle text-xs font-medium normal-case tracking-normal">
                <Badge tone={statusTone(displayData.status)}>
                  {formatStatusLabel(displayData.status)}
                </Badge>
                <Badge tone={statusTone(displayData.payment_status)}>
                  {formatStatusLabel(displayData.payment_status)}
                </Badge>
              </span>
            }
          />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Main: items first */}
          <div className="space-y-6 lg:col-span-2">
            <div className="ui-surface overflow-hidden border border-[var(--border)] bg-[var(--surface)]">
              <div className="p-6">
                <h2 className="mb-4 flex items-center gap-2 text-xl font-bold">
                  <Package className="w-5 h-5" />
                  Purchased Items
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="border-b border-[var(--border)]">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider">
                          Product
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider">
                          Quantity
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider">
                          Unit Price
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider">
                          Total
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)]">
                      {displayData.items.map((item) => (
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
                            <div className="text-sm font-medium">৳{item.total}</div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="border-t border-[var(--border)]">
                      <tr>
                        <td colSpan={3} className="px-4 py-3 text-right font-semibold">
                          Total:
                        </td>
                        <td className="px-4 py-3 font-bold">
                          ৳{displayData.total_amount}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </div>
          </div>

          {/* Side meta: supplier */}
          <div className="space-y-6">
            <div className="ui-surface border border-[var(--border)] bg-[var(--surface)] p-6">
              <h3 className="mb-4 flex items-center gap-2 text-lg font-bold">
                <User className="w-5 h-5" />
                Supplier
              </h3>
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-[var(--text-muted)]">Name</p>
                  <p className="font-semibold">{displayData.supplier_name}</p>
                </div>
                <div>
                  <p className="text-xs text-[var(--text-muted)]">Phone</p>
                  <p>{displayData.supplier_phone}</p>
                </div>
                <div>
                  <p className="text-xs text-[var(--text-muted)]">Address</p>
                  <p>{displayData.supplier_address}</p>
                </div>
              </div>
            </div>

            <div className="ui-surface border border-[var(--border)] bg-[var(--surface)] p-6">
              <h3 className="mb-4 flex items-center gap-2 text-lg font-bold">
                <Calendar className="w-5 h-5" />
                Notes & Dates
              </h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Due Date</span>
                  <span className="font-semibold">{displayData.due_date}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Created</span>
                  <span className="text-sm">
                    {formatDateForDisplay(purchase.created_at)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Updated</span>
                  <span className="text-sm">
                    {formatDateForDisplay(purchase.updated_at)}
                  </span>
                </div>
                <div className="border-t border-[var(--border)] pt-3">
                  <p className="mb-1 text-xs text-[var(--text-muted)]">Notes</p>
                  <p className="text-sm whitespace-pre-wrap">{displayData.notes}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Delete Confirmation Modal */}
        {showDeleteConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-lg border border-[var(--border)] bg-[var(--surface)]">
              <div className="p-6">
                <div className="mb-4 flex items-center gap-3">
                  <div className="rounded-lg bg-red-100 p-2">
                    <Trash2 className="h-6 w-6 text-red-500" />
                  </div>
                  <h3 className="text-lg font-bold">Delete Purchase</h3>
                </div>

                <p className="mb-6 text-[var(--text-muted)]">
                  Are you sure you want to delete purchase{" "}
                  <strong>{displayData.invoice_number}</strong>? This action
                  cannot be undone and will affect your inventory.
                </p>

                <div className="flex justify-end gap-3">
                  <button
                    onClick={() => setShowDeleteConfirm(false)}
                    className="rounded-lg border border-[var(--border)] px-4 py-2 hover:bg-[var(--bg-muted)]"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleDelete}
                    className="rounded-lg bg-red-500 px-4 py-2 text-white hover:bg-red-600"
                  >
                    Delete Purchase
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

      {/* Edit Purchase Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] shadow-xl w-full max-w-2xl print:shadow-none max-h-[90vh] overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b">
              <h2 className="text-xl font-semibold flex items-center gap-2">
                <Edit className="w-5 h-5" />
                Edit Purchase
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
                    <label className="block text-sm font-medium text-[var(--text)] mb-2">
                      Invoice Number
                    </label>
                    <input
                      type="text"
                      value={displayData.invoice_number}
                      className="w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-[var(--surface)] text-[var(--text)] bg-[var(--bg-muted)]"
                      readOnly
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[var(--text)] mb-2">
                      Supplier ID
                    </label>
                    <input
                      type="number"
                      name="supplier_id"
                      defaultValue={purchase.supplier_id}
                      className="w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-[var(--surface)] text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[var(--text)] mb-2">
                      Due Date
                    </label>
                    <input
                      type="date"
                      name="due_date"
                      defaultValue={formatDateForInput(purchase.dueDate)}
                      className="w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-[var(--surface)] text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[var(--text)] mb-2">
                      Total Amount
                    </label>
                    <input
                      type="number"
                      name="total_amount"
                      step="0.01"
                      defaultValue={Number(purchase.totalAmount)}
                      className="w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-[var(--surface)] text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[var(--text)] mb-2">
                      Total Paid
                    </label>
                    <input
                      type="number"
                      name="total_paid"
                      step="0.01"
                      defaultValue={Number(purchase.totalPaid)}
                      className="w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-[var(--surface)] text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[var(--text)] mb-2">
                    Notes
                  </label>
                  <textarea
                    name="notes"
                    defaultValue={purchase.note || ''}
                    rows={3}
                    className="w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-[var(--surface)] text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>

                {/* Items Display (Read-only) */}
                <div>
                  <h3 className="text-lg font-medium mb-4">Purchase Items</h3>
                  <div className="space-y-4">
                    {displayData.items.map((item) => (
                      <div key={item.id} className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 border rounded-lg bg-[var(--bg-muted)]">
                        <div>
                          <label className="block text-sm font-medium text-[var(--text)] mb-2">
                            Product
                          </label>
                          <input
                            type="text"
                            value={item.product_name}
                            className="w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-[var(--surface)] text-[var(--text)]"
                            readOnly
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-[var(--text)] mb-2">
                            Quantity
                          </label>
                          <input
                            type="number"
                            value={item.quantity}
                            className="w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-[var(--surface)] text-[var(--text)]"
                            readOnly
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-[var(--text)] mb-2">
                            Price
                          </label>
                          <input
                            type="number"
                            value={item.price}
                            className="w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-[var(--surface)] text-[var(--text)]"
                            readOnly
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-[var(--text)] mb-2">
                            Total
                          </label>
                          <input
                            type="number"
                            value={item.total}
                            className="w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-[var(--surface)] text-[var(--text)]"
                            readOnly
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
                    className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-[var(--bg-muted)] transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[var(--accent)] text-white rounded-lg hover:bg-[var(--accent)] transition-colors flex items-center gap-2"
                  >
                    Update Purchase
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

export default SinglePurchasePage;