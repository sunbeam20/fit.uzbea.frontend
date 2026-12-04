"use client";
import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAppSelector } from "@/app/redux";
import {
  TrendingUp,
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
  X,
  Package,
  CreditCard,
  Building,
  FileText,
  CheckCircle,
  Clock,
  AlertCircle,
  Tag,
  Percent,
  Hash,
  Phone,
  Mail,
  MapPin,
  ShoppingCart,
  Receipt,
  RefreshCw,
  AlertTriangle,
  Undo2,
} from "lucide-react";
import {
  useGetSalesQuery,
  useUpdateSaleMutation,
  useDeleteSaleMutation,
  useGetProductsQuery,
  useGetCustomersQuery,
} from "@/state/api";
import type { Sale, SaleItem, Product, Customer } from "@/state/api";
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

const SalesPage = () => {
  const router = useRouter();
  const isSidebarCollapsed = useAppSelector(
    (state) => state.global.isSidebarCollapsed
  );

  // API calls
  const { data: sales = [], isLoading, error, refetch } = useGetSalesQuery();
  const { data: products = [] } = useGetProductsQuery();
  const { data: customers = [] } = useGetCustomersQuery();

  const [updateSale] = useUpdateSaleMutation();
  const [deleteSale] = useDeleteSaleMutation();

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [showSaleModal, setShowSaleModal] = useState(false);
  const [editingSale, setEditingSale] = useState<Sale | null>(null);
  const [showFilterStatusDropdown, setShowFilterStatusDropdown] =
    useState(false);

  // Sale form state
  const [saleForm, setSaleForm] = useState({
    customer_id: 0,
    customerName: "",
    customerEmail: "",
    customerPhone: "",
    customerAddress: "",
    paymentMethod: "cash" as "cash" | "card" | "bank_transfer" | "mobile_payment",
    status: "pending" as "pending" | "completed" | "cancelled" | "partially_paid",
    notes: "",
    discount: 0,
    tax: 0,
    shipping: 0,
    totalPaid: 0,
    dueDate: new Date().toISOString().split("T")[0] || "",
    items: [] as Array<{
      productId: number;
      productCode: string;
      productName: string;
      quantity: number;
      price: number;
      total: number;
      discount: number;
    }>,
  });

  // Dropdown states
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);
  const [showPaymentDropdown, setShowPaymentDropdown] = useState(false);
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);

  // Refs for dropdown closing
  const statusDropdownRef = useRef<HTMLDivElement>(null);
  const paymentDropdownRef = useRef<HTMLDivElement>(null);
  const customerDropdownRef = useRef<HTMLDivElement>(null);
  const filterStatusDropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        statusDropdownRef.current &&
        !statusDropdownRef.current.contains(event.target as Node)
      ) {
        setShowStatusDropdown(false);
      }
      if (
        paymentDropdownRef.current &&
        !paymentDropdownRef.current.contains(event.target as Node)
      ) {
        setShowPaymentDropdown(false);
      }
      if (
        customerDropdownRef.current &&
        !customerDropdownRef.current.contains(event.target as Node)
      ) {
        setShowCustomerDropdown(false);
      }
      if (
        filterStatusDropdownRef.current &&
        !filterStatusDropdownRef.current.contains(event.target as Node)
      ) {
        setShowFilterStatusDropdown(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const itemsPerPage = 10;

  const getContentMargin = () => {
    return "ml-0";
  };

  const getFilterStatusDisplayText = () => {
    switch (statusFilter) {
      case "all":
        return "All Status";
      case "completed":
        return "Completed";
      case "pending":
        return "Pending";
      case "partially_paid":
        return "Partially Paid";
      case "cancelled":
        return "Cancelled";
      default:
        return "All Status";
    }
  };
  
  // Filter sales based on search and status
  const filteredSales = sales
    .filter(
      (sale) =>
        sale.Customers?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        sale.saleNo?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        sale.Customers?.phone?.includes(searchTerm) ||
        sale.id.toString().includes(searchTerm)
    )
    .filter((sale) => {
      if (statusFilter === "all") return true;
      if (statusFilter === "completed")
        return Number(sale.totalPaid) >= Number(sale.totalAmount);
      if (statusFilter === "pending")
        return Number(sale.totalPaid) === 0;
      if (statusFilter === "partially_paid")
        return Number(sale.totalPaid) > 0 && Number(sale.totalPaid) < Number(sale.totalAmount);
      if (statusFilter === "cancelled")
        return sale.status === "Cancelled";
      return true;
    });

  const handleDeleteSale = async (id: number) => {
    if (confirm("Are you sure you want to delete this sale?")) {
      try {
        await deleteSale(id).unwrap();
      } catch (error) {
        console.error("Failed to delete sale:", error);
        alert("Failed to delete sale. Please try again.");
      }
    }
  };

  const handleEditSale = (sale: Sale) => {
    const totalPaid = Number(sale.totalPaid);
    const totalAmount = Number(sale.totalAmount);
    
    let status: "pending" | "completed" | "cancelled" | "partially_paid" = "pending";
    if (totalPaid >= totalAmount) status = "completed";
    else if (totalPaid > 0) status = "partially_paid";
    else if (sale.status === "Cancelled") status = "cancelled";
    
    setSaleForm({
      customer_id: sale.customer_id || 0,
      customerName: sale.Customers?.name || "",
      customerEmail: sale.Customers?.email || "",
      customerPhone: sale.Customers?.phone || "",
      customerAddress: sale.Customers?.address || "",
      paymentMethod: "cash", // Default, you might want to get this from sale data
      status,
      notes: "",
      discount: sale.totaldiscount || 0,
      tax: 0, // You might want to add tax to your Sale model
      shipping: 0, // You might want to add shipping to your Sale model
      totalPaid,
      dueDate: sale.dueDate ? sale.dueDate.split("T")[0] : new Date().toISOString().split("T")[0],
      items: (sale.SalesItems || []).map((item) => ({
        productId: item.product_id,
        productCode: item.Products?.productCode || "",
        productName: item.Products?.name || "",
        quantity: item.quantity,
        price: Number(item.unitPrice),
        total: item.quantity * Number(item.unitPrice),
        discount: item.discount || 0,
      })),
    });
    setEditingSale(sale);
    setShowSaleModal(true);
  };

  const handleSaveSale = async () => {
    try {
      const subtotal = saleForm.items.reduce((sum, item) => sum + item.total, 0);
      const discountAmount = saleForm.discount;
      const taxAmount = saleForm.tax;
      const shippingAmount = saleForm.shipping;
      const totalAmount = subtotal - discountAmount + taxAmount + shippingAmount;
      
      let totalPaid = Math.max(0, Number(saleForm.totalPaid) || 0);
      if (saleForm.status === "completed") totalPaid = totalAmount;
      else if (saleForm.status === "cancelled") {
        // Keep recorded payments unless explicitly cleared
        totalPaid = Math.min(totalPaid, totalAmount);
      } else {
        totalPaid = Math.min(totalPaid, totalAmount);
      }

      const statusMap: Record<typeof saleForm.status, string> = {
        pending: "Pending",
        completed: "Completed",
        cancelled: "Cancelled",
        partially_paid: "Pending",
      };

      const saleData = {
        customer_id: saleForm.customer_id,
        totalPaid,
        totalAmount,
        totaldiscount: discountAmount,
        dueDate: saleForm.dueDate,
        status: statusMap[saleForm.status],
      };

      if (editingSale) {
        await updateSale({
          id: editingSale.id,
          sale: saleData,
        }).unwrap();
      }

      setShowSaleModal(false);
      setEditingSale(null);
    } catch (error) {
      console.error("Failed to save sale:", error);
      alert("Failed to update sale. Please try again.");
    }
  };

  const selectCustomer = (customer: Customer) => {
    setSaleForm({
      ...saleForm,
      customer_id: customer.id,
      customerName: customer.name,
      customerEmail: customer.email || "",
      customerPhone: customer.phone,
      customerAddress: customer.address || "",
    });
    setShowCustomerDropdown(false);
  };

  const getStatusDisplayText = () => {
    switch (saleForm.status) {
      case "completed":
        return "Completed";
      case "pending":
        return "Pending";
      case "cancelled":
        return "Cancelled";
      case "partially_paid":
        return "Partially Paid";
      default:
        return "Select Status";
    }
  };

  const getPaymentDisplayText = () => {
    switch (saleForm.paymentMethod) {
      case "cash":
        return "Cash";
      case "card":
        return "Credit Card";
      case "bank_transfer":
        return "Bank Transfer";
      case "mobile_payment":
        return "Mobile Payment";
      default:
        return "Select Payment Method";
    }
  };

  const getCustomerDisplayText = () => {
    return saleForm.customerName || "Select Customer";
  };

  const updateItemField = (productId: number, field: string, value: any) => {
    setSaleForm({
      ...saleForm,
      items: saleForm.items.map(item => 
        item.productId === productId 
          ? { 
              ...item, 
              [field]: value,
              total: field === 'quantity' || field === 'price' || field === 'discount'
                ? (field === 'quantity' ? value : item.quantity) * 
                  (field === 'price' ? value : item.price) -
                  (field === 'discount' ? value : item.discount)
                : item.total
            } 
          : item
      ),
    });
  };

  const removeItem = (productId: number) => {
    setSaleForm({
      ...saleForm,
      items: saleForm.items.filter(item => item.productId !== productId),
    });
  };

  const addNewItem = () => {
    setSaleForm({
      ...saleForm,
      items: [
        ...saleForm.items,
        {
          productId: 0,
          productCode: "",
          productName: "",
          quantity: 1,
          price: 0,
          total: 0,
          discount: 0,
        }
      ],
    });
  };

  const selectProductForItem = (itemIndex: number, productId: number) => {
    const product = products.find(p => p.id === productId);
    if (product) {
      const updatedItems = [...saleForm.items];
      updatedItems[itemIndex] = {
        ...updatedItems[itemIndex],
        productId: product.id,
        productCode: product.productCode,
        productName: product.name,
        price: product.retailPrice ?? 0,
        total: updatedItems[itemIndex].quantity * (product.retailPrice ?? 0),
      };
      setSaleForm({ ...saleForm, items: updatedItems });
    }
  };

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentSales = filteredSales.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredSales.length / itemsPerPage);

  const subtotal = saleForm.items.reduce((sum, item) => sum + item.total, 0);
  const discountAmount = saleForm.discount;
  const taxAmount = saleForm.tax;
  const shippingAmount = saleForm.shipping;
  const totalAmount = subtotal - discountAmount + taxAmount + shippingAmount;

  const saleStatus = (sale: Sale) => {
    const totalPaid = Number(sale.totalPaid);
    const totalAmount = Number(sale.totalAmount);
    if (totalPaid >= totalAmount) return "completed";
    if (totalPaid > 0) return "partially_paid";
    if (sale.status === "Cancelled") return "cancelled";
    return "pending";
  };

  if (isLoading) {
    return (
      <ProviderWrapper>
        <LoadingBlock label="Loading sales…" />
      </ProviderWrapper>
    );
  }

  if (error) {
    return (
      <ProviderWrapper>
        <ErrorBlock
          title="Error loading sales"
          description="Failed to load sales data"
          onRetry={() => refetch()}
        />
      </ProviderWrapper>
    );
  }

  return (
    <ProviderWrapper>
    <ModulePage>
      <PageHeader
        title="Sales"
        description="Completed and open transactions"
        actions={
          <Button size="sm" onClick={() => router.push("/pos")}>
            <ShoppingCart className="h-4 w-4" />
            New sale (POS)
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatTile
          label="Sales"
          value={sales.length}
          icon={<TrendingUp className="h-5 w-5" />}
        />
        <StatTile
          label="Unpaid / partial"
          value={
            sales.filter((s) => Number(s.totalPaid) < Number(s.totalAmount))
              .length
          }
          icon={<Clock className="h-5 w-5" />}
        />
        <StatTile
          label="Revenue"
          value={`৳ ${sales.reduce((sum, sale) => sum + Number(sale.totalAmount), 0).toFixed(2)}`}
          icon={<DollarSign className="h-5 w-5" />}
        />
      </div>

      <DataToolbar
        search={searchTerm}
        onSearchChange={(v) => {
          setSearchTerm(v);
          setCurrentPage(1);
        }}
        searchPlaceholder="Search customer, phone, or sale ID…"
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
            <option value="partially_paid">Partially paid</option>
            <option value="cancelled">Cancelled</option>
          </Select>
        }
      />

      <AppTable
        rows={currentSales}
        getKey={(sale) => sale.id}
        onRowClick={(sale) => router.push(`/sale/${sale.id}`)}
        empty={
          <EmptyState
            icon={<TrendingUp className="h-10 w-10" />}
            title="No sales found"
            description={
              searchTerm || statusFilter !== "all"
                ? "Try adjusting search or filters"
                : "No sales recorded yet"
            }
          />
        }
        columns={[
          {
            key: "id",
            header: "Sale",
            render: (sale) => (
              <span className="font-mono text-[var(--accent)]">
                #{sale.saleNo || `SALE-${sale.id.toString().padStart(5, "0")}`}
              </span>
            ),
          },
          {
            key: "customer",
            header: "Customer",
            render: (sale) => sale.Customers?.name || "—",
          },
          {
            key: "date",
            header: "Date",
            render: (sale) =>
              new Date(sale.createdAt).toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
                year: "numeric",
              }),
          },
          {
            key: "amount",
            header: "Amount",
            render: (sale) => `৳${Number(sale.totalAmount).toFixed(2)}`,
          },
          {
            key: "status",
            header: "Status",
            render: (sale) => {
              const status = saleStatus(sale);
              return (
                <Badge tone={statusTone(status)}>
                  {formatStatusLabel(status)}
                </Badge>
              );
            },
          },
          {
            key: "actions",
            header: "Actions",
            hideOnMobile: true,
            render: (sale) => (
              <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={() => router.push(`/sale/${sale.id}`)}
                  className="rounded p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--accent)] cursor-pointer"
                  title="View"
                >
                  <Eye className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleEditSale(sale)}
                  className="rounded p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--accent)] cursor-pointer"
                  title="Edit"
                >
                  <Edit className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteSale(sale.id)}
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
        totalPages={totalPages}
        onPageChange={setCurrentPage}
      />

      {/* Edit Sale Modal */}
      {showSaleModal && editingSale && (
        <div className="fixed inset-0 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="rounded-lg border max-w-5xl w-full max-h-[90vh] overflow-y-auto bg-[var(--surface)] border-[var(--border)]">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-semibold tracking-tight flex items-center gap-2 text-[var(--text)]">
                    <Edit className="w-6 h-6" />
                    Edit Sale #{editingSale.saleNo || `SALE-${editingSale.id.toString().padStart(5, '0')}`}
                  </h2>
                  <p className="text-sm text-[var(--text-muted)] mt-1">
                    Created: {new Date(editingSale.createdAt).toLocaleString()}
                  </p>
                </div>
                <button
                  onClick={() => setShowSaleModal(false)}
                  className="p-2 hover:bg-[var(--bg-muted)] rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column - Customer & Payment Info */}
                <div className="space-y-4">
                  <div className="bg-[var(--bg-muted)] rounded-lg p-4">
                    <h3 className="font-bold mb-3 flex items-center gap-2">
                      <User className="w-4 h-4" />
                      Customer Information
                    </h3>
                    <div className="relative" ref={customerDropdownRef}>
                      <label className="block text-sm font-medium mb-1">
                        Customer *
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setShowCustomerDropdown(!showCustomerDropdown)
                        }
                        className="flex items-center justify-between w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] border-[var(--border)]"
                      >
                        <span>{getCustomerDisplayText()}</span>
                        <ChevronDown className="w-4 h-4" />
                      </button>
                      {showCustomerDropdown && (
                        <ul
                          className="absolute z-10 w-full mt-1 border rounded-lg shadow-lg max-h-60 overflow-y-auto bg-[var(--surface)]"
                        >
                          {customers.map((customer) => (
                            <li key={customer.id}>
                              <button
                                type="button"
                                onClick={() => selectCustomer(customer)}
                                className="w-full text-left px-3 py-2 hover:bg-[var(--bg-muted)] hover:text-[var(--text)] flex justify-between items-center cursor-pointer"
                              >
                                <span>{customer.name}</span>
                                <span className="text-sm text-[var(--text-muted)]">
                                  {customer.phone}
                                </span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                    
                    <div className="grid grid-cols-2 gap-3 mt-3">
                      <div>
                        <label className="block text-sm font-medium mb-1">
                          <Phone className="w-3 h-3 inline mr-1" />
                          Phone
                        </label>
                        <input
                          type="text"
                          value={saleForm.customerPhone}
                          disabled
                          className="w-full px-3 py-2 border rounded-lg bg-[var(--bg-muted)] border-[var(--border)]"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">
                          <Mail className="w-3 h-3 inline mr-1" />
                          Email
                        </label>
                        <input
                          type="email"
                          value={saleForm.customerEmail}
                          disabled
                          className="w-full px-3 py-2 border rounded-lg bg-[var(--bg-muted)] border-[var(--border)]"
                        />
                      </div>
                    </div>
                    
                    <div className="mt-3">
                      <label className="block text-sm font-medium mb-1">
                        <MapPin className="w-3 h-3 inline mr-1" />
                        Address
                      </label>
                      <textarea
                        value={saleForm.customerAddress}
                        disabled
                        rows={2}
                        className="w-full px-3 py-2 border rounded-lg bg-[var(--bg-muted)] border-[var(--border)]"
                      />
                    </div>
                  </div>

                  <div className="bg-[var(--bg-muted)] rounded-lg p-4">
                    <h3 className="font-bold mb-3 flex items-center gap-2">
                      <CreditCard className="w-4 h-4" />
                      Payment & Status
                    </h3>
                    
                    <div className="grid grid-cols-2 gap-3">
                      <div className="relative" ref={paymentDropdownRef}>
                        <label className="block text-sm font-medium mb-1">
                          Payment Method
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setShowPaymentDropdown(!showPaymentDropdown)
                          }
                          className="flex items-center justify-between w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] border-[var(--border)]"
                        >
                          <span>{getPaymentDisplayText()}</span>
                          <ChevronDown className="w-4 h-4" />
                        </button>
                        {showPaymentDropdown && (
                          <ul className="absolute z-10 w-full mt-1 border border-[var(--border)] rounded-lg shadow-lg">
                            <li>
                              <button
                                type="button"
                                onClick={() => {
                                  setSaleForm({
                                    ...saleForm,
                                    paymentMethod: "cash",
                                  });
                                  setShowPaymentDropdown(false);
                                }}
                                className="w-full text-left px-3 py-2 hover:bg-[var(--bg-muted)] hover:text-[var(--text)] cursor-pointer"
                              >
                                Cash
                              </button>
                            </li>
                            <li>
                              <button
                                type="button"
                                onClick={() => {
                                  setSaleForm({
                                    ...saleForm,
                                    paymentMethod: "card",
                                  });
                                  setShowPaymentDropdown(false);
                                }}
                                className="w-full text-left px-3 py-2 hover:bg-[var(--bg-muted)] hover:text-[var(--text)] cursor-pointer"
                              >
                                Credit Card
                              </button>
                            </li>
                            <li>
                              <button
                                type="button"
                                onClick={() => {
                                  setSaleForm({
                                    ...saleForm,
                                    paymentMethod: "bank_transfer",
                                  });
                                  setShowPaymentDropdown(false);
                                }}
                                className="w-full text-left px-3 py-2 hover:bg-[var(--bg-muted)] hover:text-[var(--text)] cursor-pointer"
                              >
                                Bank Transfer
                              </button>
                            </li>
                            <li>
                              <button
                                type="button"
                                onClick={() => {
                                  setSaleForm({
                                    ...saleForm,
                                    paymentMethod: "mobile_payment",
                                  });
                                  setShowPaymentDropdown(false);
                                }}
                                className="w-full text-left px-3 py-2 hover:bg-[var(--bg-muted)] hover:text-[var(--text)] cursor-pointer"
                              >
                                Mobile Payment
                              </button>
                            </li>
                          </ul>
                        )}
                      </div>

                      <div className="relative" ref={statusDropdownRef}>
                        <label className="block text-sm font-medium mb-1">
                          Status
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setShowStatusDropdown(!showStatusDropdown)
                          }
                          className="flex items-center justify-between w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] border-[var(--border)]"
                        >
                          <span>{getStatusDisplayText()}</span>
                          <ChevronDown className="w-4 h-4" />
                        </button>
                        {showStatusDropdown && (
                          <ul className="absolute z-10 w-full mt-1 border border-[var(--border)] rounded-lg shadow-lg">
                            <li>
                              <button
                                type="button"
                                onClick={() => {
                                  setSaleForm({ ...saleForm, status: "pending" });
                                  setShowStatusDropdown(false);
                                }}
                                className="w-full text-left px-3 py-2 hover:bg-[var(--bg-muted)] hover:text-[var(--text)] cursor-pointer"
                              >
                                Pending
                              </button>
                            </li>
                            <li>
                              <button
                                type="button"
                                onClick={() => {
                                  setSaleForm({
                                    ...saleForm,
                                    status: "completed",
                                  });
                                  setShowStatusDropdown(false);
                                }}
                                className="w-full text-left px-3 py-2 hover:bg-[var(--bg-muted)] hover:text-[var(--text)] cursor-pointer"
                              >
                                Completed
                              </button>
                            </li>
                            <li>
                              <button
                                type="button"
                                onClick={() => {
                                  setSaleForm({
                                    ...saleForm,
                                    status: "partially_paid",
                                  });
                                  setShowStatusDropdown(false);
                                }}
                                className="w-full text-left px-3 py-2 hover:bg-[var(--bg-muted)] hover:text-[var(--text)] cursor-pointer"
                              >
                                Partially Paid
                              </button>
                            </li>
                            <li>
                              <button
                                type="button"
                                onClick={() => {
                                  setSaleForm({
                                    ...saleForm,
                                    status: "cancelled",
                                  });
                                  setShowStatusDropdown(false);
                                }}
                                className="w-full text-left px-3 py-2 hover:bg-[var(--bg-muted)] hover:text-[var(--text)] cursor-pointer"
                              >
                                Cancelled
                              </button>
                            </li>
                          </ul>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-sm font-medium mb-1">
                          Amount Paid
                        </label>
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          value={saleForm.totalPaid}
                          onChange={(e) =>
                            setSaleForm({
                              ...saleForm,
                              totalPaid: parseFloat(e.target.value) || 0,
                            })
                          }
                          className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] border-[var(--border)]"
                        />
                      </div>
                      <div>
                      <label className="block text-sm font-medium mb-1">
                        Due Date
                      </label>
                      <input
                        type="date"
                        value={saleForm.dueDate}
                        onChange={(e) =>
                          setSaleForm({ ...saleForm, dueDate: e.target.value })
                        }
                        className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] border-[var(--border)]"
                      />
                      </div>
                    </div>

                    <div className="mt-3">
                      <label className="block text-sm font-medium mb-1">
                        <FileText className="w-3 h-3 inline mr-1" />
                        Notes
                      </label>
                      <textarea
                        value={saleForm.notes}
                        onChange={(e) =>
                          setSaleForm({ ...saleForm, notes: e.target.value })
                        }
                        rows={3}
                        placeholder="Add any notes about this sale..."
                        className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] border-[var(--border)]"
                      />
                    </div>
                  </div>
                </div>

                {/* Middle Column - Products */}
                <div className="lg:col-span-2 space-y-4">
                  <div className="bg-[var(--bg-muted)] rounded-lg p-4">
                    <div className="flex justify-between items-center mb-3">
                      <h3 className="font-bold flex items-center gap-2">
                        <ShoppingCart className="w-4 h-4" />
                        Products
                      </h3>
                      <button
                        onClick={addNewItem}
                        className="text-sm bg-[var(--accent)] text-[var(--accent-fg)] px-3 py-1 rounded-lg hover:bg-[var(--accent)]"
                      >
                        Add Item
                      </button>
                    </div>
                    
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="border-b">
                          <tr>
                            <th className="px-3 py-2 text-left text-xs font-medium">Product</th>
                            <th className="px-3 py-2 text-center text-xs font-medium">Quantity</th>
                            <th className="px-3 py-2 text-center text-xs font-medium">Price</th>
                            <th className="px-3 py-2 text-center text-xs font-medium">Discount</th>
                            <th className="px-3 py-2 text-center text-xs font-medium">Total</th>
                            <th className="px-3 py-2 text-center text-xs font-medium">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {saleForm.items.map((item, index) => (
                            <tr key={index} className="border-b">
                              <td className="px-3 py-2">
                                <div>
                                  <div className="font-medium">{item.productName || "Select Product"}</div>
                                  <div className="text-xs text-[var(--text-muted)]">{item.productCode}</div>
                                </div>
                              </td>
                              <td className="px-3 py-2">
                                <input
                                  type="number"
                                  min="1"
                                  value={item.quantity}
                                  onChange={(e) => updateItemField(item.productId, 'quantity', parseInt(e.target.value) || 1)}
                                  className="w-16 px-2 py-1 border rounded text-center"
                                />
                              </td>
                              <td className="px-3 py-2">
                                <input
                                  type="number"
                                  step="0.01"
                                  min="0"
                                  value={item.price}
                                  onChange={(e) => updateItemField(item.productId, 'price', parseFloat(e.target.value) || 0)}
                                  className="w-24 px-2 py-1 border rounded text-center"
                                />
                              </td>
                              <td className="px-3 py-2">
                                <input
                                  type="number"
                                  step="0.01"
                                  min="0"
                                  value={item.discount}
                                  onChange={(e) => updateItemField(item.productId, 'discount', parseFloat(e.target.value) || 0)}
                                  className="w-20 px-2 py-1 border rounded text-center"
                                />
                              </td>
                              <td className="px-3 py-2 text-center font-medium">
                                ৳{item.total.toFixed(2)}
                              </td>
                              <td className="px-3 py-2 text-center">
                                <button
                                  onClick={() => removeItem(item.productId)}
                                  className="text-red-500 hover:text-red-700"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          ))}
                          {saleForm.items.length === 0 && (
                            <tr>
                              <td colSpan={6} className="px-3 py-4 text-center text-[var(--text-muted)]">
                                No products added
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Summary Section */}
                  <div className="bg-[var(--bg-muted)] rounded-lg p-4">
                    <h3 className="font-bold mb-3 flex items-center gap-2">
                      <Receipt className="w-4 h-4" />
                      Summary
                    </h3>
                    
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span>Subtotal:</span>
                        <span>৳{subtotal.toFixed(2)}</span>
                      </div>
                      
                      <div className="flex justify-between">
                        <div className="flex items-center gap-2">
                          <Tag className="w-3 h-3" />
                          <span>Discount:</span>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={saleForm.discount}
                            onChange={(e) => setSaleForm({...saleForm, discount: parseFloat(e.target.value) || 0})}
                            className="w-20 px-2 py-1 border rounded text-sm"
                          />
                        </div>
                        <span>-৳{discountAmount}</span>
                      </div>
                      
                      <div className="flex justify-between">
                        <div className="flex items-center gap-2">
                          <Percent className="w-3 h-3" />
                          <span>Tax:</span>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={saleForm.tax}
                            onChange={(e) => setSaleForm({...saleForm, tax: parseFloat(e.target.value) || 0})}
                            className="w-20 px-2 py-1 border rounded text-sm"
                          />
                        </div>
                        <span>+৳{taxAmount.toFixed(2)}</span>
                      </div>
                      
                      <div className="flex justify-between">
                        <div className="flex items-center gap-2">
                          <Building className="w-3 h-3" />
                          <span>Shipping:</span>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={saleForm.shipping}
                            onChange={(e) => setSaleForm({...saleForm, shipping: parseFloat(e.target.value) || 0})}
                            className="w-20 px-2 py-1 border rounded text-sm"
                          />
                        </div>
                        <span>+৳{shippingAmount.toFixed(2)}</span>
                      </div>
                      
                      <div className="border-t pt-2 font-bold text-lg">
                        <div className="flex justify-between">
                          <span>Total:</span>
                          <span>৳{totalAmount.toFixed(2)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-between items-center mt-6 pt-6 border-t">
                <div className="text-sm text-[var(--text-muted)]">
                  Last updated: {editingSale.updatedAt ? new Date(editingSale.updatedAt).toLocaleString() : 'Never'}
                </div>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setShowSaleModal(false)}
                    className="px-4 py-2 border border-[var(--border)] rounded-lg hover:bg-[var(--bg-muted)]"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSaveSale}
                    disabled={!saleForm.customer_id || saleForm.items.length === 0}
                    className="px-4 py-2 bg-[var(--accent)] text-[var(--accent-fg)] rounded-lg hover:bg-[var(--accent)] disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Update Sale
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </ModulePage>
    </ProviderWrapper>
  );
};

export default SalesPage;