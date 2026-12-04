"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAppSelector } from "@/app/redux";
import {
  ArrowLeftRight,
  Plus,
  Edit,
  Trash2,
  Eye,
  Search,
  Filter,
  Download,
  Calendar,
  User,
  DollarSign,
  Package,
  RefreshCw,
  X,
} from "lucide-react";
import {
  useGetExchangesQuery,
  useDeleteExchangeMutation,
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

const ExchangesPage = () => {
  const router = useRouter();
  const isSidebarCollapsed = useAppSelector(
    (state) => state.global.isSidebarCollapsed
  );

  // API calls
  const { 
    data: exchanges = [], 
    isLoading, 
    error, 
    refetch 
  } = useGetExchangesQuery();
  const [deleteExchange] = useDeleteExchangeMutation();

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [showNewModal, setShowNewModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedExchange, setSelectedExchange] = useState<Exchange | null>(null);
  const itemsPerPage = 10;

  const getContentMargin = () => {
    return "ml-0";
  };

  const filteredExchanges = exchanges.filter(exchange =>
    exchange.exchange_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
    exchange.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    exchange.original_invoice.toLowerCase().includes(searchTerm.toLowerCase())
  ).filter(exchange =>
    statusFilter === "all" || exchange.status === statusFilter
  );

  const handleDeleteExchange = async (id: number) => {
    if (confirm("Are you sure you want to delete this exchange?")) {
      try {
        await deleteExchange(id).unwrap();
      } catch (error) {
        console.error("Failed to delete exchange:", error);
        alert("Failed to delete exchange. Please try again.");
      }
    }
  };

  const handleViewExchange = (exchange: Exchange) => {
    setSelectedExchange(exchange);
    // You can open a view modal here if needed, or keep the page navigation
    router.push(`/exchange/${exchange.id}`);
  };

  const handleEditExchange = (exchange: Exchange) => {
    setSelectedExchange(exchange);
    setShowEditModal(true);
  };

  const handleNewExchange = () => {
    setSelectedExchange(null);
    setShowNewModal(true);
  };

  const handleCloseModals = () => {
    setShowNewModal(false);
    setShowEditModal(false);
    setSelectedExchange(null);
  };

  const handleSaveExchange = async (exchangeData: any) => {
    try {
      // Add your save logic here using the API
      console.log("Saving exchange:", exchangeData);
      // await saveExchangeAPI(exchangeData);
      handleCloseModals();
      refetch(); // Refresh the list
    } catch (error) {
      console.error("Failed to save exchange:", error);
      alert("Failed to save exchange. Please try again.");
    }
  };

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentExchanges = filteredExchanges.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredExchanges.length / itemsPerPage);

  if (isLoading) {
    return (
      <ProviderWrapper>
        <LoadingBlock label="Loading exchanges…" />
      </ProviderWrapper>
    );
  }

  if (error) {
    return (
      <ProviderWrapper>
        <ErrorBlock
          title="Error loading exchanges"
          description="Failed to load exchanges. Please try again."
          onRetry={() => refetch()}
        />
      </ProviderWrapper>
    );
  }

  return (
    <ProviderWrapper>
      <ModulePage>
        <PageHeader
          title="Exchanges"
          description="Manage your product exchange transactions"
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <StatTile
            label="Exchanges"
            value={exchanges.length}
            icon={<ArrowLeftRight className="h-5 w-5" />}
          />
          <StatTile
            label="Open / other"
            value={exchanges.filter((e) => e.status !== "completed").length}
            icon={<Calendar className="h-5 w-5" />}
          />
          <StatTile
            label="Net amount"
            value={`৳${exchanges
              .reduce((sum, exchange) => sum + Number(exchange.net_amount || 0), 0)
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
          searchPlaceholder="Search exchange number, customer, or invoice…"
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
              <option value="cancelled">Cancelled</option>
            </Select>
          }
        />

        <AppTable
          rows={currentExchanges}
          getKey={(e) => e.id}
          onRowClick={(e) => handleViewExchange(e)}
          empty={
            <EmptyState
              icon={<ArrowLeftRight className="h-10 w-10" />}
              title="No exchanges found"
              description={
                searchTerm || statusFilter !== "all"
                  ? "Try adjusting search or filters"
                  : "No exchanges recorded yet"
              }
            />
          }
          columns={[
            {
              key: "number",
              header: "Exchange",
              render: (exchange) => (
                <span className="font-mono text-[var(--accent)]">
                  {exchange.exchange_number}
                </span>
              ),
            },
            {
              key: "customer",
              header: "Customer",
              render: (exchange) => exchange.customer_name,
            },
            {
              key: "invoice",
              header: "Invoice",
              hideOnMobile: true,
              render: (exchange) => exchange.original_invoice,
            },
            {
              key: "date",
              header: "Date",
              render: (exchange) =>
                new Date(exchange.date).toLocaleDateString(),
            },
            {
              key: "net",
              header: "Net Amount",
              render: (exchange) => (
                <span
                  className={
                    exchange.net_amount >= 0
                      ? "tabular-nums text-[var(--success)]"
                      : "tabular-nums text-[var(--danger)]"
                  }
                >
                  ৳{Math.abs(exchange.net_amount)}{" "}
                  {exchange.net_amount >= 0 ? "(Due)" : "(Refund)"}
                </span>
              ),
            },
            {
              key: "status",
              header: "Status",
              render: (exchange) => (
                <Badge tone={statusTone(exchange.status)}>
                  {formatStatusLabel(exchange.status)}
                </Badge>
              ),
            },
            {
              key: "actions",
              header: "Actions",
              hideOnMobile: true,
              render: (exchange) => (
                <div
                  className="flex items-center gap-1"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => handleViewExchange(exchange)}
                    className="rounded p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--accent)] cursor-pointer"
                    title="View"
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEditExchange(exchange)}
                    className="rounded p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--accent)] cursor-pointer"
                    title="Edit"
                  >
                    <Edit className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteExchange(exchange.id)}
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

      {/* New Exchange Modal */}
      {showNewModal && (
        <div className="fixed inset-0 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-lg border border-[var(--border)] bg-[var(--surface)] shadow-xl">
            <div className="flex items-center justify-between border-b border-[var(--border)] p-6">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Plus className="w-5 h-5" />
                New Exchange
              </h2>
              <button
                onClick={handleCloseModals}
                className="text-[var(--text-subtle)] hover:text-[var(--text-muted)]"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="p-6">
              {/* Add your exchange form components here */}
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-[var(--text-muted)] mb-1">
                      Exchange Number
                    </label>
                    <input
                      type="text"
                      className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] text-[var(--text)]"
                      placeholder="Enter exchange number"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[var(--text-muted)] mb-1">
                      Customer Name
                    </label>
                    <input
                      type="text"
                      className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] text-[var(--text)]"
                      placeholder="Enter customer name"
                    />
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-[var(--text-muted)] mb-1">
                    Notes
                  </label>
                  <textarea
                    className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] text-[var(--text)]"
                    rows={3}
                    placeholder="Enter any notes about this exchange..."
                  />
                </div>
                
                {/* Add more form fields as needed */}
              </div>
            </div>
            
            <div className="flex justify-end gap-3 p-6 border-t border-[var(--border)] bg-[var(--bg-muted)]">
              <button
                onClick={handleCloseModals}
                className="px-4 py-2 border border-[var(--border)] rounded-lg hover:bg-[var(--bg-muted)] transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handleSaveExchange({})}
                className="px-4 py-2 bg-[var(--accent)] text-[var(--accent-fg)] rounded-lg hover:bg-[var(--accent)] transition-colors"
              >
                Save Exchange
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Exchange Modal */}
      {showEditModal && selectedExchange && (
        <div className="fixed inset-0 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto text-[var(--text)]">
            <div className="flex items-center justify-between p-6 border-b border-[var(--border)]">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Edit className="w-5 h-5" />
                Edit Exchange - {selectedExchange.exchange_number}
              </h2>
              <button
                onClick={handleCloseModals}
                className="text-[var(--text-subtle)] hover:text-[var(--text-muted)]"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="p-6">
              {/* Add your exchange form components here, pre-filled with selectedExchange data */}
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-[var(--text-muted)] mb-1">
                      Exchange Number
                    </label>
                    <input
                      type="text"
                      defaultValue={selectedExchange.exchange_number}
                      className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] text-[var(--text)]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[var(--text-muted)] mb-1">
                      Customer Name
                    </label>
                    <input
                      type="text"
                      defaultValue={selectedExchange.customer_name}
                      className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] text-[var(--text)]"
                    />
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-[var(--text-muted)] mb-1">
                    Notes
                  </label>
                  <textarea
                    className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] text-[var(--text)]"
                    rows={3}
                    defaultValue={selectedExchange.reason}
                    placeholder="Enter any notes about this exchange..."
                  />
                </div>
                
                {/* Display exchange items */}
                <div>
                  <h3 className="text-lg font-medium mb-3">Exchange Items</h3>
                  <div className="space-y-2">
                    {selectedExchange.items.map((item, index) => (
                      <div key={item.id} className="flex justify-between items-center p-3 border border-[var(--border)] rounded-lg">
                        <div>
                          <p className="font-medium">{item.old_product_name} → {item.new_product_name}</p>
                          <p className="text-sm text-[var(--text-muted)]">Qty: {item.quantity} | Price: ৳{item.unit_price}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            
            <div className="flex justify-end gap-3 p-6 border-t border-[var(--border)] bg-[var(--bg-muted)]">
              <button
                onClick={handleCloseModals}
                className="px-4 py-2 border border-[var(--border)] rounded-lg hover:bg-[var(--bg-muted)] transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handleSaveExchange(selectedExchange)}
                className="px-4 py-2 bg-[var(--accent)] text-[var(--accent-fg)] rounded-lg hover:bg-[var(--accent)] transition-colors"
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

export default ExchangesPage;