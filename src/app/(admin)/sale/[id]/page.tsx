"use client";
import { useState, useRef, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Edit,
  Trash2,
  TrendingUp,
  User,
  Calendar,
  FileText,
  DollarSign,
  Package,
  Printer,
  Download,
  X,
  ChevronDown,
  RefreshCw,
  Tag,
  Percent,
  Layers,
  Hash,
  Clock,
  CreditCard,
  Building,
  ShoppingCart,
  Receipt,
  CheckCircle,
  AlertCircle,
  Phone,
  Mail,
  MapPin,
  Plus,
  Minus,
  FileEdit,
  Save,
  PercentIcon,
} from "lucide-react";
import {
  useGetSaleQuery,
  useUpdateSaleMutation,
  useDeleteSaleMutation,
  useGetProductsQuery,
  useGetCustomersQuery,
} from "@/state/api";
import type { Sale, SaleItem, Product, Customer } from "@/state/api";
import ProviderWrapper from "@/app/(components)/ProviderWrapper";
import { ModulePage, PageHeader, StatTile, LoadingBlock, ErrorBlock, Badge, Button } from "@/components/ui";
import { statusTone, formatStatusLabel } from "@/lib/statusTone";

const SingleSalePage = () => {
  const params = useParams();
  const router = useRouter();
  const saleId = parseInt(params.id as string);


  // API calls
  const { data: sale, isLoading, error, refetch } = useGetSaleQuery(saleId);
  const { data: products = [] } = useGetProductsQuery();
  const { data: customers = [] } = useGetCustomersQuery();
  const [updateSale] = useUpdateSaleMutation();
  const [deleteSale] = useDeleteSaleMutation();

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  // Edit form state
  const [editForm, setEditForm] = useState({
    customer_id: 0,
    customerName: "",
    customerEmail: "",
    customerPhone: "",
    customerAddress: "",
    paymentMethod: "cash" as "cash" | "card" | "bank_transfer" | "mobile_payment",
    status: "pending" as "pending" | "completed" | "cancelled" | "partially_paid",
    notes: "",
    totaldiscount: 0,
    tax: 0,
    shipping: 0,
    dueDate: "",
    totalPaid: 0,
    items: [] as Array<{
      id: number;
      productId: number;
      productCode: string;
      productName: string;
      quantity: number;
      price: number;
      discount: number;
      total: number;
      unitPrice: number;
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
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Initialize edit form when sale data is loaded
  useEffect(() => {
    if (sale) {
      const totalPaid = Number(sale.totalPaid);
      const totalAmount = Number(sale.totalAmount);
      
      let status: "pending" | "completed" | "cancelled" | "partially_paid" = "pending";
      if (totalPaid >= totalAmount) status = "completed";
      else if (totalPaid > 0) status = "partially_paid";
      else if (sale.status === "Cancelled") status = "cancelled";
      
      setEditForm({
        customer_id: sale.customer_id || 0,
        customerName: sale.Customers?.name || "",
        customerEmail: sale.Customers?.email || "",
        customerPhone: sale.Customers?.phone || "",
        customerAddress: sale.Customers?.address || "",
        paymentMethod: "cash",
        status,
        notes: "",
        totaldiscount: Number(sale.totaldiscount) || 0,
        tax: 0,
        shipping: 0,
        dueDate: sale.dueDate ? new Date(sale.dueDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        totalPaid: totalPaid,
        items: (sale.SalesItems || []).map((item) => ({
          id: item.id,
          productId: item.product_id,
          productCode: item.Products?.productCode || "",
          productName: item.Products?.name || "",
          quantity: item.quantity,
          price: Number(item.unitPrice),
          discount: Number(item.discount) || 0,
          total: item.quantity * Number(item.unitPrice) - (Number(item.discount) || 0),
          unitPrice: Number(item.unitPrice),
        })),
      });
    }
  }, [sale]);

  const getContentMargin = () => {
    return "ml-0";
  };

  const handleDelete = async () => {
    try {
      await deleteSale(saleId).unwrap();
      router.push("/sale");
    } catch (error) {
      console.error("Failed to delete sale:", error);
      alert("Failed to delete sale. Please try again.");
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleEdit = () => {
    setShowEditModal(true);
  };

  const handleSaveEdit = async () => {
    try {
      if (!sale) {
        console.error("Sale data not available");
        alert("Sale data not available. Please try again.");
        return;
      }

      const subtotal = editForm.items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
      const totalAmount = subtotal - editForm.totaldiscount + editForm.tax + editForm.shipping;
      
      let totalPaid = Math.max(0, Number(editForm.totalPaid) || 0);
      if (editForm.status === "completed") totalPaid = totalAmount;
      else totalPaid = Math.min(totalPaid, totalAmount);

      const statusMap: Record<typeof editForm.status, string> = {
        pending: "Pending",
        completed: "Completed",
        cancelled: "Cancelled",
        partially_paid: "Pending",
      };

      const updateData = {
        customer_id: editForm.customer_id,
        totalPaid,
        totalAmount,
        totaldiscount: editForm.totaldiscount,
        dueDate: editForm.dueDate,
        status: statusMap[editForm.status],
      };

      await updateSale({
        id: saleId,
        sale: updateData,
      }).unwrap();

      setShowEditModal(false);
      refetch();
    } catch (error) {
      console.error("Failed to update sale:", error);
      alert("Failed to update sale. Please try again.");
    }
  };

  const selectCustomer = (customer: Customer) => {
    setEditForm({
      ...editForm,
      customer_id: customer.id,
      customerName: customer.name,
      customerEmail: customer.email || "",
      customerPhone: customer.phone,
      customerAddress: customer.address || "",
    });
    setShowCustomerDropdown(false);
  };

  const getStatusDisplayText = () => {
    switch (editForm.status) {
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
    switch (editForm.paymentMethod) {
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
    return editForm.customerName || "Select Customer";
  };

  const updateItemField = (itemId: number, field: string, value: any) => {
    setEditForm({
      ...editForm,
      items: editForm.items.map(item => 
        item.id === itemId 
          ? { 
              ...item, 
              [field]: value,
              total: field === 'quantity' || field === 'price' || field === 'discount'
                ? (field === 'quantity' ? value : item.quantity) * 
                  (field === 'price' ? value : item.unitPrice) -
                  (field === 'discount' ? value : item.discount)
                : item.total
            } 
          : item
      ),
    });
  };

  // Calculate totals
  const subtotal = editForm.items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
  const discountAmount = editForm.totaldiscount;
  const taxAmount = editForm.tax;
  const shippingAmount = editForm.shipping;
  const totalAmount = subtotal - discountAmount + taxAmount + shippingAmount;
  const dueAmount = totalAmount - editForm.totalPaid;

  if (isLoading) {
    return (
      <ProviderWrapper>
        <LoadingBlock label="Loading sale details…" />
      </ProviderWrapper>
    );
  }

  if (error || !sale) {
    return (
      <ProviderWrapper>
        <ErrorBlock
          title="Sale not found"
          description="The sale you're looking for doesn't exist or has been removed."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="outline" size="sm" onClick={() => router.push("/sale")}>
                <ArrowLeft className="h-4 w-4" />
                Back to Sales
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

  const originalDueAmount = Number(sale.totalAmount) - Number(sale.totalPaid);
  const originalNetRevenue = Number(sale.totalAmount) - (Number(sale.totaldiscount) || 0);
  const displayStatus =
    Number(sale.totalPaid) >= Number(sale.totalAmount)
      ? "completed"
      : Number(sale.totalPaid) > 0
        ? "partially_paid"
        : sale.status === "Cancelled"
          ? "cancelled"
          : sale.status || "pending";

  return (
    <ProviderWrapper>
    <ModulePage>
      <PageHeader
        title={`Sale ${sale.saleNo || `#${sale.id}`}`}
        description={`Created ${new Date(sale.createdAt).toLocaleDateString()}`}
        actions={
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push("/sale")}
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
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile
          label="Total"
          value={`৳${Number(sale.totalAmount).toFixed(2)}`}
          icon={<DollarSign className="h-5 w-5" />}
        />
        <StatTile
          label="Paid"
          value={`৳${Number(sale.totalPaid).toFixed(2)}`}
          icon={<CheckCircle className="h-5 w-5" />}
        />
        <StatTile
          label="Due"
          value={`৳${originalDueAmount.toFixed(2)}`}
          icon={<AlertCircle className="h-5 w-5" />}
        />
        <StatTile
          label="Status"
          value={
            <span className="inline-flex align-middle text-xs font-medium normal-case tracking-normal">
              <Badge tone={statusTone(displayStatus)}>
                {formatStatusLabel(displayStatus)}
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
                Items Sold ({sale.SalesItems.length} items)
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className={`border-b border-[var(--border)]`}>
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider">
                        Product Details
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider">
                        Qty
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider">
                        Unit Price
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider">
                        Discount
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider">
                        Subtotal
                      </th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y divide-[var(--border)]`}>
                    {sale.SalesItems.map((item) => {
                      const lineSubtotal = item.quantity * Number(item.unitPrice);
                      const itemDiscount = Number(item.discount) || 0;
                      const netSubtotal = lineSubtotal - itemDiscount;

                      return (
                        <tr key={item.id}>
                          <td className="px-4 py-3">
                            <div className="text-sm font-medium">
                              {item.Products?.name || "N/A"}
                            </div>
                            <div className="mt-1 text-xs text-[var(--text-muted)]">
                              <div>Code: {item.Products?.productCode || "N/A"}</div>
                              {item.Products?.specification && (
                                <div>Spec: {item.Products.specification}</div>
                              )}
                              <div className="mt-1 flex flex-wrap items-center gap-2">
                                {item.Products?.productType ? (
                                  <Badge tone="info">{item.Products.productType}</Badge>
                                ) : null}
                                {item.Products?.status ? (
                                  <Badge tone={statusTone(item.Products.status)}>
                                    {formatStatusLabel(item.Products.status)}
                                  </Badge>
                                ) : null}
                              </div>
                              {item.salesItemSerials && item.salesItemSerials.length > 0 && (
                                <div className="mt-2">
                                  <div className="text-xs font-medium">Serials:</div>
                                  <div className="mt-1 flex flex-wrap gap-1">
                                    {item.salesItemSerials.map((serial) => (
                                      <span key={serial.id} className="inline-flex items-center gap-1 rounded bg-[var(--bg-muted)] px-2 py-1 text-xs">
                                        {serial.ProductSerials?.serial}
                                        {serial.ProductSerials?.warranty === "Yes" && (
                                          <span className="text-green-600">✓</span>
                                        )}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            <div className="text-sm font-medium">{item.quantity}</div>
                            {item.Products?.useIndividualSerials && (
                              <div className="text-xs text-[var(--text-muted)]">Serialized</div>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            <div className="text-sm">
                              ৳{Number(item.unitPrice).toFixed(2)}
                            </div>
                            <div className="text-xs text-[var(--text-muted)]">
                              Retail: ৳{Number(item.Products?.retailPrice || 0).toFixed(2)}
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            <div className="text-sm">
                              ৳{itemDiscount.toFixed(2)}
                            </div>
                            {itemDiscount > 0 && (
                              <div className="text-xs text-[var(--text-muted)]">
                                {((itemDiscount / lineSubtotal) * 100).toFixed(1)}%
                              </div>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            <div className="text-sm font-medium">
                              ৳{netSubtotal.toFixed(2)}
                            </div>
                            {itemDiscount > 0 && (
                              <div className="text-xs text-[var(--text-muted)] line-through">
                                ৳{lineSubtotal.toFixed(2)}
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="ui-surface border border-[var(--border)] bg-[var(--surface)] p-6 print:hidden">
            <h3 className="mb-4 text-lg font-bold">Quick Actions</h3>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push(`/sale/${saleId}/return`)}
              >
                <RefreshCw className="h-4 w-4" />
                Create Return
              </Button>
              <Button variant="outline" size="sm" onClick={handlePrint}>
                <Download className="h-4 w-4" />
                Download PDF
              </Button>
            </div>
          </div>
        </div>

        {/* Side meta: customer / salesperson / notes */}
        <div className="space-y-6">
          <div className="ui-surface border border-[var(--border)] bg-[var(--surface)] p-6">
            <h3 className="mb-4 flex items-center gap-2 text-lg font-bold">
              <User className="w-5 h-5" />
              Customer
            </h3>
            <div className="space-y-3">
              <div>
                <p className="text-xs text-[var(--text-muted)]">Name</p>
                <p className="font-semibold">{sale.Customers?.name || "N/A"}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--text-muted)]">Phone</p>
                <p>{sale.Customers?.phone || "N/A"}</p>
              </div>
              {sale.Customers?.email ? (
                <div>
                  <p className="text-xs text-[var(--text-muted)]">Email</p>
                  <p>{sale.Customers.email}</p>
                </div>
              ) : null}
              {sale.Customers?.address ? (
                <div>
                  <p className="text-xs text-[var(--text-muted)]">Address</p>
                  <p>{sale.Customers.address}</p>
                </div>
              ) : null}
            </div>
          </div>

          <div className="ui-surface border border-[var(--border)] bg-[var(--surface)] p-6">
            <h3 className="mb-4 flex items-center gap-2 text-lg font-bold">
              <User className="w-5 h-5" />
              Salesperson
            </h3>
            <div className="space-y-3">
              <div>
                <p className="text-xs text-[var(--text-muted)]">Name</p>
                <p className="font-semibold">{sale.Users?.name || "N/A"}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--text-muted)]">Email</p>
                <p>{sale.Users?.email || "N/A"}</p>
              </div>
            </div>
          </div>

          <div className="ui-surface border border-[var(--border)] bg-[var(--surface)] p-6">
            <h3 className="mb-4 flex items-center gap-2 text-lg font-bold">
              <FileText className="w-5 h-5" />
              Notes & Payment
            </h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-muted)]">Invoice</span>
                <span className="font-mono font-semibold">{sale.saleNo}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-muted)]">Due Date</span>
                <span className="font-semibold">
                  {sale.dueDate
                    ? new Date(sale.dueDate).toLocaleDateString()
                    : "Not Set"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-muted)]">Discount</span>
                <span className="font-semibold">
                  ৳{Number(sale.totaldiscount || 0).toFixed(2)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-muted)]">Net</span>
                <span className="font-semibold text-[var(--accent)]">
                  ৳{originalNetRevenue.toFixed(2)}
                </span>
              </div>
              {sale.paymentMethod ? (
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Method</span>
                  <span className="font-semibold capitalize">{sale.paymentMethod}</span>
                </div>
              ) : null}
              <div className="border-t border-[var(--border)] pt-3">
                <p className="mb-1 text-xs text-[var(--text-muted)]">Notes</p>
                <p className="whitespace-pre-wrap text-sm">
                  {sale.note || "No notes"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Enhanced Edit Sale Modal */}
      {showEditModal && sale && (
        <div className="fixed inset-0 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="rounded-lg border max-w-5xl w-full max-h-[90vh] overflow-y-auto bg-[var(--surface)] border-[var(--border)]">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-semibold tracking-tight flex items-center gap-2 text-[var(--text)]">
                    <FileEdit className="w-6 h-6" />
                    Edit Sale #{sale.saleNo}
                  </h2>
                  <p className="text-sm text-[var(--text-muted)] mt-1">
                    Created: {new Date(sale.createdAt).toLocaleString()}
                  </p>
                </div>
                <button
                  onClick={() => setShowEditModal(false)}
                  className="p-2 hover:bg-[var(--bg-muted)] rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column - Customer & Payment Info */}
                <div className="space-y-4">
                  <div className="bg-gray-50 rounded-lg p-4">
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
                        className={`flex items-center justify-between w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-[var(--accent)] border-[var(--border)]`}
                      >
                        <span>{getCustomerDisplayText()}</span>
                        <ChevronDown className="w-4 h-4" />
                      </button>
                      {showCustomerDropdown && (
                        <ul
                          className={`absolute z-10 w-full mt-1 border rounded-lg shadow-lg max-h-60 overflow-y-auto bg-[var(--surface)]`}
                        >
                          {customers.map((customer) => (
                            <li key={customer.id}>
                              <button
                                type="button"
                                onClick={() => selectCustomer(customer)}
                                className="w-full text-left px-3 py-2 hover:bg-gray-100 hover:text-black flex justify-between items-center cursor-pointer"
                              >
                                <span>{customer.name}</span>
                                <span className="text-sm text-gray-500">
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
                          value={editForm.customerPhone}
                          disabled
                          className={`w-full px-3 py-2 border rounded-lg bg-gray-50 border-[var(--border)]`}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">
                          <Mail className="w-3 h-3 inline mr-1" />
                          Email
                        </label>
                        <input
                          type="email"
                          value={editForm.customerEmail}
                          disabled
                          className={`w-full px-3 py-2 border rounded-lg bg-gray-50 border-[var(--border)]`}
                        />
                      </div>
                    </div>
                    
                    <div className="mt-3">
                      <label className="block text-sm font-medium mb-1">
                        <MapPin className="w-3 h-3 inline mr-1" />
                        Address
                      </label>
                      <textarea
                        value={editForm.customerAddress}
                        disabled
                        rows={2}
                        className={`w-full px-3 py-2 border rounded-lg bg-gray-50 border-[var(--border)]`}
                      />
                    </div>
                  </div>

                  <div className="bg-gray-50 rounded-lg p-4">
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
                          className={`flex items-center justify-between w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-[var(--accent)] border-[var(--border)]`}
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
                                  setEditForm({
                                    ...editForm,
                                    paymentMethod: "cash",
                                  });
                                  setShowPaymentDropdown(false);
                                }}
                                className="w-full text-left px-3 py-2 hover:bg-gray-100 hover:text-black cursor-pointer"
                              >
                                Cash
                              </button>
                            </li>
                            <li>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditForm({
                                    ...editForm,
                                    paymentMethod: "card",
                                  });
                                  setShowPaymentDropdown(false);
                                }}
                                className="w-full text-left px-3 py-2 hover:bg-gray-100 hover:text-black cursor-pointer"
                              >
                                Credit Card
                              </button>
                            </li>
                            <li>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditForm({
                                    ...editForm,
                                    paymentMethod: "bank_transfer",
                                  });
                                  setShowPaymentDropdown(false);
                                }}
                                className="w-full text-left px-3 py-2 hover:bg-gray-100 hover:text-black cursor-pointer"
                              >
                                Bank Transfer
                              </button>
                            </li>
                            <li>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditForm({
                                    ...editForm,
                                    paymentMethod: "mobile_payment",
                                  });
                                  setShowPaymentDropdown(false);
                                }}
                                className="w-full text-left px-3 py-2 hover:bg-gray-100 hover:text-black cursor-pointer"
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
                          className={`flex items-center justify-between w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-[var(--accent)] border-[var(--border)]`}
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
                                  setEditForm({ ...editForm, status: "pending" });
                                  setShowStatusDropdown(false);
                                }}
                                className="w-full text-left px-3 py-2 hover:bg-gray-100 hover:text-black cursor-pointer"
                              >
                                Pending
                              </button>
                            </li>
                            <li>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditForm({
                                    ...editForm,
                                    status: "completed",
                                  });
                                  setShowStatusDropdown(false);
                                }}
                                className="w-full text-left px-3 py-2 hover:bg-gray-100 hover:text-black cursor-pointer"
                              >
                                Completed
                              </button>
                            </li>
                            <li>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditForm({
                                    ...editForm,
                                    status: "partially_paid",
                                  });
                                  setShowStatusDropdown(false);
                                }}
                                className="w-full text-left px-3 py-2 hover:bg-gray-100 hover:text-black cursor-pointer"
                              >
                                Partially Paid
                              </button>
                            </li>
                            <li>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditForm({
                                    ...editForm,
                                    status: "cancelled",
                                  });
                                  setShowStatusDropdown(false);
                                }}
                                className="w-full text-left px-3 py-2 hover:bg-gray-100 hover:text-black cursor-pointer"
                              >
                                Cancelled
                              </button>
                            </li>
                          </ul>
                        )}
                      </div>
                    </div>

                    <div className="mt-3">
                      <label className="block text-sm font-medium mb-1">
                        Due Date
                      </label>
                      <input
                        type="date"
                        value={editForm.dueDate}
                        onChange={(e) =>
                          setEditForm({ ...editForm, dueDate: e.target.value })
                        }
                        className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-[var(--accent)] border-[var(--border)]`}
                      />
                    </div>

                    <div className="mt-3">
                      <label className="block text-sm font-medium mb-1">
                        <FileText className="w-3 h-3 inline mr-1" />
                        Notes
                      </label>
                      <textarea
                        value={editForm.notes}
                        onChange={(e) =>
                          setEditForm({ ...editForm, notes: e.target.value })
                        }
                        rows={3}
                        placeholder="Add any notes about this sale..."
                        className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-[var(--accent)] border-[var(--border)]`}
                      />
                    </div>
                  </div>
                </div>

                {/* Middle and Right Column - Products & Summary */}
                <div className="lg:col-span-2 space-y-4">
                  <div className="bg-gray-50 rounded-lg p-4">
                    <h3 className="font-bold mb-3 flex items-center gap-2">
                      <ShoppingCart className="w-4 h-4" />
                      Products ({editForm.items.length} items)
                    </h3>
                    
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="border-b">
                          <tr>
                            <th className="px-3 py-2 text-left text-xs font-medium">Product</th>
                            <th className="px-3 py-2 text-center text-xs font-medium">Quantity</th>
                            <th className="px-3 py-2 text-center text-xs font-medium">Price</th>
                            <th className="px-3 py-2 text-center text-xs font-medium">Discount</th>
                            <th className="px-3 py-2 text-center text-xs font-medium">Total</th>
                          </tr>
                        </thead>
                        <tbody>
                          {editForm.items.map((item) => (
                            <tr key={item.id} className="border-b">
                              <td className="px-3 py-2">
                                <div>
                                  <div className="font-medium">{item.productName}</div>
                                  <div className="text-xs text-[var(--text-muted)]">{item.productCode}</div>
                                </div>
                              </td>
                              <td className="px-3 py-2">
                                <div className="flex items-center justify-center">
                                  <button
                                    onClick={() => updateItemField(item.id, 'quantity', Math.max(1, item.quantity - 1))}
                                    className="w-6 h-6 rounded border flex items-center justify-center hover:bg-gray-100"
                                  >
                                    <Minus className="w-3 h-3" />
                                  </button>
                                  <input
                                    type="number"
                                    min="1"
                                    value={item.quantity}
                                    onChange={(e) => updateItemField(item.id, 'quantity', parseInt(e.target.value) || 1)}
                                    className="w-16 px-2 py-1 border rounded text-center mx-2"
                                  />
                                  <button
                                    onClick={() => updateItemField(item.id, 'quantity', item.quantity + 1)}
                                    className="w-6 h-6 rounded border flex items-center justify-center hover:bg-gray-100"
                                  >
                                    <Plus className="w-3 h-3" />
                                  </button>
                                </div>
                              </td>
                              <td className="px-3 py-2">
                                <input
                                  type="number"
                                  step="0.01"
                                  min="0"
                                  value={item.unitPrice}
                                  onChange={(e) => updateItemField(item.id, 'unitPrice', parseFloat(e.target.value) || 0)}
                                  className="w-24 px-2 py-1 border rounded text-center"
                                />
                              </td>
                              <td className="px-3 py-2">
                                <div className="flex items-center justify-center">
                                  <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={item.discount}
                                    onChange={(e) => updateItemField(item.id, 'discount', parseFloat(e.target.value) || 0)}
                                    className="w-20 px-2 py-1 border rounded text-center"
                                  />
                                  <span className="ml-2 text-xs text-[var(--text-muted)]">
                                    ৳
                                  </span>
                                </div>
                              </td>
                              <td className="px-3 py-2 text-center font-medium">
                                ৳{item.total.toFixed(2)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Summary Section */}
                  <div className="bg-gray-50 rounded-lg p-4">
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
                            value={editForm.totaldiscount}
                            onChange={(e) => setEditForm({...editForm, totaldiscount: parseFloat(e.target.value) || 0})}
                            className="w-20 px-2 py-1 border rounded text-sm"
                          />
                        </div>
                        <span>-৳{discountAmount.toFixed(2)}</span>
                      </div>
                      
                      <div className="flex justify-between">
                        <div className="flex items-center gap-2">
                          <PercentIcon className="w-3 h-3" />
                          <span>Tax:</span>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={editForm.tax}
                            onChange={(e) => setEditForm({...editForm, tax: parseFloat(e.target.value) || 0})}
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
                            value={editForm.shipping}
                            onChange={(e) => setEditForm({...editForm, shipping: parseFloat(e.target.value) || 0})}
                            className="w-20 px-2 py-1 border rounded text-sm"
                          />
                        </div>
                        <span>+৳{shippingAmount.toFixed(2)}</span>
                      </div>
                      
                      <div className="border-t pt-2">
                        <div className="flex justify-between items-center font-bold text-lg">
                          <span>Total Amount:</span>
                          <span>৳{totalAmount.toFixed(2)}</span>
                        </div>
                      </div>

                      <div className="border-t pt-2">
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-2">
                            <span>Amount Paid:</span>
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              max={totalAmount}
                              value={editForm.totalPaid}
                              onChange={(e) => setEditForm({...editForm, totalPaid: Math.min(parseFloat(e.target.value) || 0, totalAmount)})}
                              className="w-28 px-2 py-1 border rounded text-sm"
                            />
                          </div>
                          <span className="font-medium text-green-600">
                            ৳{editForm.totalPaid.toFixed(2)}
                          </span>
                        </div>
                      </div>
                      
                      <div className="border-t pt-2 font-bold text-lg">
                        <div className="flex justify-between">
                          <span>Remaining Due:</span>
                          <span className={`${dueAmount > 0 ? "text-red-600" : "text-green-600"}`}>
                            ৳{dueAmount.toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-between items-center mt-6 pt-6 border-t">
                <div className="text-sm text-gray-500">
                  Last updated: {sale.updatedAt ? new Date(sale.updatedAt).toLocaleString() : 'Never'}
                </div>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setShowEditModal(false)}
                    className="px-4 py-2 border border-[var(--border)] rounded-lg hover:bg-[var(--bg-muted)]"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSaveEdit}
                    disabled={!editForm.customer_id || editForm.items.length === 0}
                    className="px-4 py-2 bg-[var(--accent)] text-white rounded-lg hover:bg-[var(--accent)] disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  >
                    <Save className="w-4 h-4" />
                    Update Sale
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className={`rounded-lg border max-w-md w-full bg-[var(--surface)] border-[var(--border)]`}>
            <div className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-red-100 rounded-lg">
                  <Trash2 className="w-6 h-6 text-red-500" />
                </div>
                <h3 className="text-lg font-bold">Delete Sale</h3>
              </div>

              <p className="text-[var(--text-muted)] mb-6">
                Are you sure you want to delete sale <strong>{sale.saleNo}</strong>?
                This action cannot be undone and will remove all associated
                records including sales items and serial number history.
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
                  Delete Sale
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </ModulePage>
    </ProviderWrapper>
  );
};

export default SingleSalePage;