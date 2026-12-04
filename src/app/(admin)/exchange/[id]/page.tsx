"use client";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  ArrowLeft,
  Edit,
  Trash2,
  User,
  Calendar,
  FileText,
  DollarSign,
  Package,
  Printer,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  X,
} from "lucide-react";
import {
  useGetExchangeQuery,
  useDeleteExchangeMutation,
  useUpdateExchangeMutation,
} from "@/state/api";
import ProviderWrapper from "@/app/(components)/ProviderWrapper";
import { ModulePage, PageHeader, StatTile, LoadingBlock, ErrorBlock, Badge, Button } from "@/components/ui";
import { statusTone, formatStatusLabel } from "@/lib/statusTone";

interface ExchangeItem {
  id: number;
  old_product_id: number;
  old_product_name: string;
  new_product_id: number;
  new_product_name: string;
  quantity: number;
  unit_price: number;
  note: string;
}

interface Exchange {
  id: number;
  exchange_number: string;
  original_invoice: string;
  customer_name: string;
  customer_phone?: string;
  customer_address?: string;
  date: string;
  total_paid: number;
  total_payback: number;
  net_amount: number;
  reason: string;
  status: string;
  items: ExchangeItem[];
  created_at: string;
  updated_at: string;
}

const SingleExchangePage = () => {
  const params = useParams();
  const router = useRouter();
  const exchangeId = parseInt(params.id as string);

  // API calls
  const {
    data: exchange,
    isLoading,
    error,
    refetch,
  } = useGetExchangeQuery(exchangeId);
  const [deleteExchange] = useDeleteExchangeMutation();
  const [updateExchange] = useUpdateExchangeMutation();

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editFormData, setEditFormData] = useState<any>(null);

  const handleDelete = async () => {
    try {
      await deleteExchange(exchangeId).unwrap();
      router.push("/exchange");
    } catch (error) {
      console.error("Failed to delete exchange:", error);
      alert("Failed to delete exchange. Please try again.");
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleEdit = () => {
    if (exchange) {
      setEditFormData({
        customer_name: exchange.customer_name,
        customer_phone: exchange.customer_phone || "",
        customer_address: exchange.customer_address || "",
        reason: exchange.reason,
        status: exchange.status,
        date: exchange.date.split("T")[0],
      });
      setShowEditModal(true);
    }
  };

  const handleSaveEdit = async () => {
    if (!exchange || !editFormData) return;

    try {
      await updateExchange({
        id: exchangeId,
        ...editFormData,
      }).unwrap();
      setShowEditModal(false);
      refetch();
    } catch (error) {
      console.error("Failed to update exchange:", error);
      alert("Failed to update exchange. Please try again.");
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setEditFormData((prev: any) => ({
      ...prev,
      [field]: value,
    }));
  };

  if (isLoading) {
    return (
      <ProviderWrapper>
        <LoadingBlock label="Loading exchange details…" />
      </ProviderWrapper>
    );
  }

  if (error || !exchange) {
    return (
      <ProviderWrapper>
        <ErrorBlock
          title="Exchange not found"
          description="The exchange you're looking for doesn't exist or has been removed."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="outline" size="sm" onClick={() => router.push("/exchange")}>
                <ArrowLeft className="h-4 w-4" />
                Back to Exchanges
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
          title={`Exchange ${exchange.exchange_number}`}
          description={`Dated ${new Date(exchange.date).toLocaleDateString()}`}
          actions={
            <div className="flex flex-wrap items-center gap-2 print:hidden">
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push("/exchange")}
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
            label="Paid"
            value={`৳${Number(exchange.total_paid).toFixed(2)}`}
            icon={<TrendingUp className="h-5 w-5" />}
          />
          <StatTile
            label="Payback"
            value={`৳${Number(exchange.total_payback).toFixed(2)}`}
            icon={<TrendingDown className="h-5 w-5" />}
          />
          <StatTile
            label="Net"
            value={`৳${Math.abs(Number(exchange.net_amount)).toFixed(2)} ${
              exchange.net_amount >= 0 ? "(Due)" : "(Refund)"
            }`}
            icon={<DollarSign className="h-5 w-5" />}
          />
          <StatTile
            label="Status"
            value={
              <span className="inline-flex align-middle text-xs font-medium normal-case tracking-normal">
                <Badge tone={statusTone(exchange.status)}>
                  {formatStatusLabel(exchange.status)}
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
                  Exchange Items ({exchange.items?.length || 0})
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="border-b border-[var(--border)]">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider">
                          Returned
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider">
                          New
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider">
                          Qty
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider">
                          Unit Price
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider">
                          Notes
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)]">
                      {(exchange.items || []).map((item) => (
                        <tr key={item.id}>
                          <td className="px-4 py-3">
                            <div className="text-sm font-medium">{item.old_product_name}</div>
                            <div className="text-xs text-[var(--text-muted)]">
                              ID: {item.old_product_id}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="text-sm font-medium">{item.new_product_name}</div>
                            <div className="text-xs text-[var(--text-muted)]">
                              ID: {item.new_product_id}
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            <div className="text-sm">{item.quantity}</div>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            <div className="text-sm">৳{item.unit_price}</div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="text-sm text-[var(--text-muted)] max-w-xs">
                              {item.note || "No notes"}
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
                  Print Slip
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => router.push("/exchange/new")}
                >
                  <ArrowLeftRight className="h-4 w-4" />
                  New Exchange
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
                  <p className="font-semibold">{exchange.customer_name}</p>
                </div>
                {exchange.customer_phone ? (
                  <div>
                    <p className="text-xs text-[var(--text-muted)]">Phone</p>
                    <p>{exchange.customer_phone}</p>
                  </div>
                ) : null}
                {exchange.customer_address ? (
                  <div>
                    <p className="text-xs text-[var(--text-muted)]">Address</p>
                    <p>{exchange.customer_address}</p>
                  </div>
                ) : null}
              </div>
            </div>

            <div className="ui-surface border border-[var(--border)] bg-[var(--surface)] p-6">
              <h3 className="mb-4 flex items-center gap-2 text-lg font-bold">
                <FileText className="w-5 h-5" />
                Exchange Details
              </h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Exchange #</span>
                  <span className="font-mono font-semibold">{exchange.exchange_number}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Invoice</span>
                  <span className="font-semibold text-[var(--accent)]">
                    {exchange.original_invoice}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Items</span>
                  <span className="font-semibold">{exchange.items?.length || 0}</span>
                </div>
                <div className="border-t border-[var(--border)] pt-3">
                  <p className="mb-1 text-xs text-[var(--text-muted)]">Reason</p>
                  <p className="whitespace-pre-wrap text-sm">{exchange.reason}</p>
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
                  <span className="text-[var(--text-muted)]">Exchange Date</span>
                  <span className="font-semibold">
                    {new Date(exchange.date).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Created</span>
                  <span className="text-sm">
                    {new Date(exchange.created_at).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Updated</span>
                  <span className="text-sm">
                    {new Date(exchange.updated_at).toLocaleDateString()}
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
                  <h3 className="text-lg font-bold">Delete Exchange</h3>
                </div>

                <p className="text-[var(--text-muted)] mb-6">
                  Are you sure you want to delete exchange{" "}
                  <strong>{exchange.exchange_number}</strong>? This action cannot
                  be undone and will affect your inventory and financial records.
                </p>

                <div className="flex justify-end gap-3">
                  <button
                    onClick={() => setShowDeleteConfirm(false)}
                    className="px-4 py-2 border border-[var(--border)] rounded-lg hover:bg-[var(--bg-muted)]"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleDelete}
                    className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600"
                  >
                    Delete Exchange
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Edit Exchange Modal */}
        {showEditModal && editFormData && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-lg shadow-xl w-full max-w-2xl print:shadow-none max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between p-6 border-b">
                <h2 className="text-xl font-bold flex items-center gap-2">
                  <Edit className="w-5 h-5" />
                  Edit Exchange - {exchange.exchange_number}
                </h2>
                <button
                  onClick={() => setShowEditModal(false)}
                  className="text-[var(--text-subtle)] hover:text-[var(--text-muted)]"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="p-6">
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-[var(--text)] mb-1">
                        Customer Name *
                      </label>
                      <input
                        type="text"
                        value={editFormData.customer_name}
                        onChange={(e) =>
                          handleInputChange("customer_name", e.target.value)
                        }
                        className="w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-[var(--surface)] text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-[var(--text)] mb-1">
                        Phone Number
                      </label>
                      <input
                        type="text"
                        value={editFormData.customer_phone}
                        onChange={(e) =>
                          handleInputChange("customer_phone", e.target.value)
                        }
                        className="w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-[var(--surface)] text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[var(--text)] mb-1">
                      Address
                    </label>
                    <textarea
                      value={editFormData.customer_address}
                      onChange={(e) =>
                        handleInputChange("customer_address", e.target.value)
                      }
                      className="w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-[var(--surface)] text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                      rows={2}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-[var(--text)] mb-1">
                        Exchange Date *
                      </label>
                      <input
                        type="date"
                        value={editFormData.date}
                        onChange={(e) => handleInputChange("date", e.target.value)}
                        className="w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-[var(--surface)] text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-[var(--text)] mb-1">
                        Status *
                      </label>
                      <select
                        value={editFormData.status}
                        onChange={(e) =>
                          handleInputChange("status", e.target.value)
                        }
                        className="w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-[var(--surface)] text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                      >
                        <option value="pending">Pending</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[var(--text)] mb-1">
                      Exchange Reason
                    </label>
                    <textarea
                      value={editFormData.reason}
                      onChange={(e) => handleInputChange("reason", e.target.value)}
                      className="w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-[var(--surface)] text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                      rows={3}
                      placeholder="Enter the reason for this exchange..."
                    />
                  </div>

                  <div>
                    <h3 className="text-lg font-medium mb-3">Exchange Items</h3>
                    <div className="space-y-2">
                      {exchange.items.map((item) => (
                        <div
                          key={item.id}
                          className="flex justify-between items-center p-3 border rounded-lg"
                        >
                          <div className="flex-1">
                            <div className="flex items-center gap-4">
                              <div className="flex-1">
                                <p className="font-medium">{item.old_product_name}</p>
                                <p className="text-sm text-[var(--text-muted)]">
                                  Returned Product
                                </p>
                              </div>
                              <div className="text-[var(--text-muted)]">→</div>
                              <div className="flex-1">
                                <p className="font-medium">{item.new_product_name}</p>
                                <p className="text-sm text-[var(--text-muted)]">
                                  New Product
                                </p>
                              </div>
                            </div>
                            <div className="flex gap-4 mt-2 text-sm text-[var(--text-muted)]">
                              <span>Qty: {item.quantity}</span>
                              <span>Price: ৳{item.unit_price}</span>
                              {item.note && <span>Note: {item.note}</span>}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 p-6 border-t bg-gray-50">
                <button
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2 border border-[var(--border)] rounded-lg hover:bg-[var(--bg-muted)] transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveEdit}
                  className="px-4 py-2 bg-[var(--accent)] text-white rounded-lg hover:bg-[var(--accent)] transition-colors"
                >
                  Update Exchange
                </button>
              </div>
            </div>
          </div>
        )}
      </ModulePage>
    </ProviderWrapper>
  );
};

export default SingleExchangePage;
