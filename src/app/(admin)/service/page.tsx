"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAppSelector } from "@/app/redux";
import {
  ListChecks,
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
  Clock,
  RefreshCw,
  CheckCircle,
  X,
} from "lucide-react";
import {
  useGetServicesQuery,
  useDeleteServiceMutation,
  useCreateServiceMutation,
  useUpdateServiceMutation,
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

interface Service {
  id: number;
  service_number: string;
  customer_name: string;
  customer_phone?: string;
  customer_address?: string;
  service_product_name: string;
  service_description: string;
  service_cost: number;
  service_status: string;
  assigned_technician: string;
  date: string;
  created_at: string;
  updated_at: string;
}

const ServicePage = () => {
  const router = useRouter();
  const isSidebarCollapsed = useAppSelector(
    (state) => state.global.isSidebarCollapsed
  );
  const isDarkMode = useAppSelector((state) => state.global.isDarkMode);

  // API calls
  const { 
    data: services = [], 
    isLoading, 
    error, 
    refetch 
  } = useGetServicesQuery();
  const [deleteService] = useDeleteServiceMutation();
  const [createService] = useCreateServiceMutation();
  const [updateService] = useUpdateServiceMutation();

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [showNewModal, setShowNewModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [newServiceData, setNewServiceData] = useState({
    customer_name: "",
    customer_phone: "",
    customer_address: "",
    service_product_name: "",
    service_description: "",
    service_cost: 0,
    service_status: "pending",
    assigned_technician: "",
    date: new Date().toISOString().split('T')[0],
  });
  const itemsPerPage = 10;

  const getContentMargin = () => {
    return "ml-0";
  };

  const filteredServices = services.filter(service =>
    service.service_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
    service.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    service.service_product_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    service.assigned_technician.toLowerCase().includes(searchTerm.toLowerCase())
  ).filter(service =>
    statusFilter === "all" || service.service_status === statusFilter
  );

  const handleDeleteService = async (id: number) => {
    if (confirm("Are you sure you want to delete this service?")) {
      try {
        await deleteService(id).unwrap();
      } catch (error) {
        console.error("Failed to delete service:", error);
        alert("Failed to delete service. Please try again.");
      }
    }
  };

  const handleViewService = (service: Service) => {
    router.push(`/service/${service.id}`);
  };

  const handleEditService = (service: Service) => {
    setSelectedService(service);
    setShowEditModal(true);
  };

  const handleNewService = () => {
    setNewServiceData({
      customer_name: "",
      customer_phone: "",
      customer_address: "",
      service_product_name: "",
      service_description: "",
      service_cost: 0,
      service_status: "pending",
      assigned_technician: "",
      date: new Date().toISOString().split('T')[0],
    });
    setShowNewModal(true);
  };

  const handleCloseModals = () => {
    setShowNewModal(false);
    setShowEditModal(false);
    setSelectedService(null);
  };

  const handleSaveNewService = async () => {
    try {
      await createService(newServiceData).unwrap();
      handleCloseModals();
      refetch();
    } catch (error) {
      console.error("Failed to create service:", error);
      alert("Failed to create service. Please try again.");
    }
  };

const handleSaveEditService = async () => {
  if (!selectedService) return;

  try {
    // Prepare the update data without the id field for the service object
    const { id, ...serviceData } = selectedService;
    await updateService({
      id: id,
      service: serviceData
    }).unwrap();
    handleCloseModals();
    refetch();
  } catch (error) {
    console.error("Failed to update service:", error);
    alert("Failed to update service. Please try again.");
  }
};

  const handleNewInputChange = (field: string, value: string | number) => {
    setNewServiceData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleEditInputChange = (field: string, value: string | number) => {
    if (selectedService) {
      setSelectedService(prev => prev ? {
        ...prev,
        [field]: value
      } : null);
    }
  };

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentServices = filteredServices.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredServices.length / itemsPerPage);

  if (isLoading) {
    return (
      <ProviderWrapper>
        <LoadingBlock label="Loading services…" />
      </ProviderWrapper>
    );
  }

  if (error) {
    return (
      <ProviderWrapper>
        <ErrorBlock
          title="Error loading services"
          description="Failed to load services. Please try again."
          onRetry={() => refetch()}
        />
      </ProviderWrapper>
    );
  }

  return (
    <ProviderWrapper>
      <ModulePage>
        <PageHeader
          title="Services"
          description="Manage your service requests and repairs"
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatTile
            label="Total Services"
            value={services.length}
            icon={<ListChecks className="h-5 w-5" />}
          />
          <StatTile
            label="Completed"
            value={
              services.filter(
                (s) => s.service_status.toLowerCase() === "completed",
              ).length
            }
            icon={<CheckCircle className="h-5 w-5" />}
          />
          <StatTile
            label="In Progress"
            value={
              services.filter((s) =>
                s.service_status.toLowerCase().includes("progress"),
              ).length
            }
            icon={<Clock className="h-5 w-5" />}
          />
          <StatTile
            label="Total Revenue"
            value={`৳${services
              .reduce((sum, service) => sum + service.service_cost, 0)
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
          searchPlaceholder="Search service number, customer, product, or technician…"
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
              <option value="pending">Pending</option>
              <option value="in progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </Select>
          }
        />

        <AppTable
          rows={currentServices}
          getKey={(s) => s.id}
          onRowClick={(s) => handleViewService(s)}
          empty={
            <EmptyState
              icon={<ListChecks className="h-10 w-10" />}
              title="No services found"
              description={
                searchTerm || statusFilter !== "all"
                  ? "Try adjusting search or filters"
                  : "No services recorded yet"
              }
            />
          }
          columns={[
            {
              key: "number",
              header: "Service",
              render: (service) => (
                <div>
                  <div className="font-mono text-[var(--accent)]">
                    {service.service_number}
                  </div>
                  <div className="text-xs text-[var(--text-muted)]">
                    {new Date(service.date).toLocaleDateString()}
                  </div>
                </div>
              ),
            },
            {
              key: "customer",
              header: "Customer",
              render: (service) => (
                <div>
                  <div className="font-medium text-[var(--text)]">
                    {service.customer_name}
                  </div>
                  {service.customer_phone ? (
                    <div className="text-xs text-[var(--text-muted)]">
                      {service.customer_phone}
                    </div>
                  ) : null}
                </div>
              ),
            },
            {
              key: "product",
              header: "Product",
              render: (service) => service.service_product_name,
            },
            {
              key: "desc",
              header: "Description",
              hideOnMobile: true,
              render: (service) => (
                <span
                  className="max-w-xs truncate block"
                  title={service.service_description}
                >
                  {service.service_description}
                </span>
              ),
            },
            {
              key: "cost",
              header: "Cost",
              render: (service) => (
                <span className="tabular-nums text-[var(--success)]">
                  ৳{service.service_cost}
                </span>
              ),
            },
            {
              key: "tech",
              header: "Technician",
              hideOnMobile: true,
              render: (service) => service.assigned_technician,
            },
            {
              key: "status",
              header: "Status",
              render: (service) => (
                <Badge tone={statusTone(service.service_status)}>
                  {formatStatusLabel(service.service_status)}
                </Badge>
              ),
            },
            {
              key: "actions",
              header: "Actions",
              hideOnMobile: true,
              render: (service) => (
                <div
                  className="flex items-center gap-1"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => handleViewService(service)}
                    className="rounded p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--accent)] cursor-pointer"
                    title="View"
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEditService(service)}
                    className="rounded p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--accent)] cursor-pointer"
                    title="Edit"
                  >
                    <Edit className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteService(service.id)}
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

      {/* New Service Modal */}
      {showNewModal && (
        <div className="fixed inset-0 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto text-[var(--text)]">
            <div className="flex items-center justify-between p-6 border-b border-[var(--border)]">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Plus className="w-5 h-5" />
                New Service Request
              </h2>
              <button
                onClick={handleCloseModals}
                className="text-[var(--text-subtle)] hover:text-[var(--text-muted)]"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="p-6">
              <div className="space-y-6">
                {/* Customer Information */}
                <div>
                  <h3 className="text-lg font-medium mb-4 flex items-center gap-2">
                    <User className="w-5 h-5" />
                    Customer Information
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-[var(--text-muted)] mb-1">
                        Customer Name *
                      </label>
                      <input
                        type="text"
                        value={newServiceData.customer_name}
                        onChange={(e) => handleNewInputChange('customer_name', e.target.value)}
                        className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] text-[var(--text)]"
                        placeholder="Enter customer name"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-[var(--text-muted)] mb-1">
                        Phone Number
                      </label>
                      <input
                        type="text"
                        value={newServiceData.customer_phone}
                        onChange={(e) => handleNewInputChange('customer_phone', e.target.value)}
                        className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] text-[var(--text)]"
                        placeholder="Enter phone number"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-[var(--text-muted)] mb-1">
                        Address
                      </label>
                      <textarea
                        value={newServiceData.customer_address}
                        onChange={(e) => handleNewInputChange('customer_address', e.target.value)}
                        className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] text-[var(--text)]"
                        rows={2}
                        placeholder="Enter customer address"
                      />
                    </div>
                  </div>
                </div>

                {/* Service Details */}
                <div>
                  <h3 className="text-lg font-medium mb-4 flex items-center gap-2">
                    <Package className="w-5 h-5" />
                    Service Details
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-[var(--text-muted)] mb-1">
                        Product Name *
                      </label>
                      <input
                        type="text"
                        value={newServiceData.service_product_name}
                        onChange={(e) => handleNewInputChange('service_product_name', e.target.value)}
                        className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] text-[var(--text)]"
                        placeholder="Enter product name"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-[var(--text-muted)] mb-1">
                        Service Cost (৳) *
                      </label>
                      <input
                        type="number"
                        value={newServiceData.service_cost}
                        onChange={(e) => handleNewInputChange('service_cost', parseFloat(e.target.value) || 0)}
                        className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] text-[var(--text)]"
                        placeholder="0.00"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-[var(--text-muted)] mb-1">
                        Service Description *
                      </label>
                      <textarea
                        value={newServiceData.service_description}
                        onChange={(e) => handleNewInputChange('service_description', e.target.value)}
                        className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] text-[var(--text)]"
                        rows={3}
                        placeholder="Describe the service required..."
                      />
                    </div>
                  </div>
                </div>

                {/* Assignment Information */}
                <div>
                  <h3 className="text-lg font-medium mb-4 flex items-center gap-2">
                    <ListChecks className="w-5 h-5" />
                    Assignment Information
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-[var(--text-muted)] mb-1">
                        Service Date *
                      </label>
                      <input
                        type="date"
                        value={newServiceData.date}
                        onChange={(e) => handleNewInputChange('date', e.target.value)}
                        className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] text-[var(--text)]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-[var(--text-muted)] mb-1">
                        Assigned Technician *
                      </label>
                      <input
                        type="text"
                        value={newServiceData.assigned_technician}
                        onChange={(e) => handleNewInputChange('assigned_technician', e.target.value)}
                        className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] text-[var(--text)]"
                        placeholder="Enter technician name"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-[var(--text-muted)] mb-1">
                        Status *
                      </label>
                      <select
                        value={newServiceData.service_status}
                        onChange={(e) => handleNewInputChange('service_status', e.target.value)}
                        className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] text-[var(--text)]"
                      >
                        <option value="pending">Pending</option>
                        <option value="in progress">In Progress</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </div>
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
                onClick={handleSaveNewService}
                className="px-4 py-2 bg-[var(--accent)] text-white rounded-lg hover:bg-[var(--accent)] transition-colors"
              >
                Create Service
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Service Modal */}
      {showEditModal && selectedService && (
        <div className="fixed inset-0 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto text-[var(--text)]">
            <div className="flex items-center justify-between p-6 border-b border-[var(--border)]">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Edit className="w-5 h-5" />
                Edit Service - {selectedService.service_number}
              </h2>
              <button
                onClick={handleCloseModals}
                className="text-[var(--text-subtle)] hover:text-[var(--text-muted)]"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="p-6">
              <div className="space-y-6">
                {/* Customer Information */}
                <div>
                  <h3 className="text-lg font-medium mb-4 flex items-center gap-2">
                    <User className="w-5 h-5" />
                    Customer Information
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-[var(--text-muted)] mb-1">
                        Customer Name *
                      </label>
                      <input
                        type="text"
                        value={selectedService.customer_name}
                        onChange={(e) => handleEditInputChange('customer_name', e.target.value)}
                        className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] text-[var(--text)]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-[var(--text-muted)] mb-1">
                        Phone Number
                      </label>
                      <input
                        type="text"
                        value={selectedService.customer_phone || ''}
                        onChange={(e) => handleEditInputChange('customer_phone', e.target.value)}
                        className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] text-[var(--text)]"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-[var(--text-muted)] mb-1">
                        Address
                      </label>
                      <textarea
                        value={selectedService.customer_address || ''}
                        onChange={(e) => handleEditInputChange('customer_address', e.target.value)}
                        className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] text-[var(--text)]"
                        rows={2}
                      />
                    </div>
                  </div>
                </div>

                {/* Service Details */}
                <div>
                  <h3 className="text-lg font-medium mb-4 flex items-center gap-2">
                    <Package className="w-5 h-5" />
                    Service Details
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-[var(--text-muted)] mb-1">
                        Product Name *
                      </label>
                      <input
                        type="text"
                        value={selectedService.service_product_name}
                        onChange={(e) => handleEditInputChange('service_product_name', e.target.value)}
                        className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] text-[var(--text)]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-[var(--text-muted)] mb-1">
                        Service Cost (৳) *
                      </label>
                      <input
                        type="number"
                        value={selectedService.service_cost}
                        onChange={(e) => handleEditInputChange('service_cost', parseFloat(e.target.value) || 0)}
                        className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] text-[var(--text)]"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-[var(--text-muted)] mb-1">
                        Service Description *
                      </label>
                      <textarea
                        value={selectedService.service_description}
                        onChange={(e) => handleEditInputChange('service_description', e.target.value)}
                        className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] text-[var(--text)]"
                        rows={3}
                      />
                    </div>
                  </div>
                </div>

                {/* Assignment Information */}
                <div>
                  <h3 className="text-lg font-medium mb-4 flex items-center gap-2">
                    <ListChecks className="w-5 h-5" />
                    Assignment Information
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-[var(--text-muted)] mb-1">
                        Service Date *
                      </label>
                      <input
                        type="date"
                        value={selectedService.date.split('T')[0]}
                        onChange={(e) => handleEditInputChange('date', e.target.value)}
                        className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] text-[var(--text)]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-[var(--text-muted)] mb-1">
                        Assigned Technician *
                      </label>
                      <input
                        type="text"
                        value={selectedService.assigned_technician}
                        onChange={(e) => handleEditInputChange('assigned_technician', e.target.value)}
                        className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] text-[var(--text)]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-[var(--text-muted)] mb-1">
                        Status *
                      </label>
                      <select
                        value={selectedService.service_status}
                        onChange={(e) => handleEditInputChange('service_status', e.target.value)}
                        className="w-full px-3 py-2 border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] text-[var(--text)]"
                      >
                        <option value="pending">Pending</option>
                        <option value="in progress">In Progress</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </div>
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
                onClick={handleSaveEditService}
                className="px-4 py-2 bg-[var(--accent)] text-white rounded-lg hover:bg-[var(--accent)] transition-colors"
              >
                Update Service
              </button>
            </div>
          </div>
        </div>
      )}
    </ModulePage>
    </ProviderWrapper>
  );
};

export default ServicePage;