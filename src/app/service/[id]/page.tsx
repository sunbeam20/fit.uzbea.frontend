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
  ListChecks,
  Clock,
  CheckCircle,
  XCircle,
  RefreshCw,
  Phone,
  MapPin,
  Package,
  Printer,
  X,
} from "lucide-react";
import {
  useGetServiceQuery,
  useDeleteServiceMutation,
  useUpdateServiceMutation,
} from "@/state/api";
import ProviderWrapper from "@/app/(components)/ProviderWrapper";
import { ModulePage, PageHeader, StatTile, LoadingBlock, ErrorBlock, Badge, Button } from "@/components/ui";
import { statusTone, formatStatusLabel } from "@/lib/statusTone";

const SingleServicePage = () => {
  const params = useParams();
  const router = useRouter();
  const serviceId = parseInt(params.id as string);

  // API calls
  const {
    data: service,
    isLoading,
    error,
    refetch,
  } = useGetServiceQuery(serviceId);
  const [deleteService] = useDeleteServiceMutation();
  const [updateService] = useUpdateServiceMutation();

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editFormData, setEditFormData] = useState<any>(null);

  const handleDelete = async () => {
    try {
      await deleteService(serviceId).unwrap();
      router.push("/service");
    } catch (error) {
      console.error("Failed to delete service:", error);
      alert("Failed to delete service. Please try again.");
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleEdit = () => {
    if (service) {
      setEditFormData({
        service_product_name: service.service_product_name,
        service_description: service.service_description,
        service_cost: service.service_cost,
        service_status: service.service_status,
        customer_name: service.customer_name || "",
        customer_phone: service.customer_phone || "",
        customer_address: service.customer_address || "",
        assigned_technician: service.assigned_technician || "",
        date: service.date || new Date().toISOString().split("T")[0],
      });
      setShowEditModal(true);
    }
  };

  const handleSaveEdit = async () => {
    if (!service || !editFormData) return;

    try {
      const { id, ...serviceData } = {
        ...service,
        service_product_name: editFormData.service_product_name,
        service_description: editFormData.service_description,
        service_cost: editFormData.service_cost,
        service_status: editFormData.service_status,
        customer_name: editFormData.customer_name,
        customer_phone: editFormData.customer_phone,
        customer_address: editFormData.customer_address,
        assigned_technician: editFormData.assigned_technician,
        date: editFormData.date,
      };

      await updateService({
        id: serviceId,
        service: serviceData,
      }).unwrap();
      setShowEditModal(false);
      refetch();
    } catch (error) {
      console.error("Failed to update service:", error);
      alert("Failed to update service. Please try again.");
    }
  };

  const handleInputChange = (field: string, value: string | number) => {
    setEditFormData((prev: any) => ({
      ...prev,
      [field]: value,
    }));
  };

  const getStatusIcon = (status: string) => {
    switch (status?.toLowerCase()) {
      case "completed":
        return <CheckCircle className="w-4 h-4" />;
      case "in progress":
      case "in_progress":
        return <Clock className="w-4 h-4" />;
      case "cancelled":
        return <XCircle className="w-4 h-4" />;
      default:
        return <Clock className="w-4 h-4" />;
    }
  };

  if (isLoading) {
    return (
      <ProviderWrapper>
        <LoadingBlock label="Loading service details…" />
      </ProviderWrapper>
    );
  }

  if (error || !service) {
    return (
      <ProviderWrapper>
        <ErrorBlock
          title="Service not found"
          description="The service you're looking for doesn't exist or has been removed."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="outline" size="sm" onClick={() => router.push("/service")}>
                <ArrowLeft className="h-4 w-4" />
                Back to Services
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
          title={service.service_product_name || `Service #${service.id}`}
          description={`Service #${service.id}`}
          actions={
            <div className="flex flex-wrap items-center gap-2 print:hidden">
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push("/service")}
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
            label="Cost"
            value={`৳${Number(service.service_cost || 0).toFixed(2)}`}
            icon={<DollarSign className="h-5 w-5" />}
          />
          <StatTile
            label="Technician"
            value={service.assigned_technician || "Unassigned"}
            icon={<User className="h-5 w-5" />}
          />
          <StatTile
            label="Created"
            value={
              service.created_at
                ? new Date(service.created_at).toLocaleDateString()
                : "—"
            }
            icon={<Calendar className="h-5 w-5" />}
          />
          <StatTile
            label="Status"
            value={
              <span className="inline-flex align-middle text-xs font-medium normal-case tracking-normal">
                <Badge tone={statusTone(service.service_status)} className="gap-1">
                  {getStatusIcon(service.service_status)}
                  {formatStatusLabel(service.service_status)}
                </Badge>
              </span>
            }
          />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Main: service content first */}
          <div className="space-y-6 lg:col-span-2">
            <div className="ui-surface overflow-hidden border border-[var(--border)] bg-[var(--surface)]">
              <div className="p-6">
                <h2 className="mb-4 flex items-center gap-2 text-xl font-bold">
                  <Package className="w-5 h-5" />
                  Service Product
                </h2>
                <div className="space-y-4">
                  <div>
                    <p className="text-xs text-[var(--text-muted)]">Product Name</p>
                    <p className="text-lg font-semibold">{service.service_product_name}</p>
                  </div>
                  <div>
                    <p className="mb-1 text-xs text-[var(--text-muted)]">Description</p>
                    <p className="whitespace-pre-wrap text-sm">
                      {service.service_description || "No description"}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {service.assigned_technician ? (
              <div className="ui-surface border border-[var(--border)] bg-[var(--surface)] p-6">
                <h2 className="mb-4 flex items-center gap-2 text-xl font-bold">
                  <ListChecks className="w-5 h-5" />
                  Assignment
                </h2>
                <div className="space-y-3">
                  <div>
                    <p className="text-xs text-[var(--text-muted)]">Technician</p>
                    <p className="font-semibold">{service.assigned_technician}</p>
                  </div>
                </div>
              </div>
            ) : null}

            <div className="ui-surface border border-[var(--border)] bg-[var(--surface)] p-6 print:hidden">
              <h3 className="mb-4 text-lg font-bold">Quick Actions</h3>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={handlePrint}>
                  <FileText className="h-4 w-4" />
                  Print Report
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => router.push("/service/new")}
                >
                  <ListChecks className="h-4 w-4" />
                  New Service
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
              {service.customer_name ? (
                <div className="space-y-3">
                  <div>
                    <p className="text-xs text-[var(--text-muted)]">Name</p>
                    <p className="font-semibold">{service.customer_name}</p>
                  </div>
                  {service.customer_phone ? (
                    <div>
                      <p className="text-xs text-[var(--text-muted)] flex items-center gap-1">
                        <Phone className="h-3 w-3" /> Phone
                      </p>
                      <p>{service.customer_phone}</p>
                    </div>
                  ) : null}
                  {service.customer_address ? (
                    <div>
                      <p className="text-xs text-[var(--text-muted)] flex items-center gap-1">
                        <MapPin className="h-3 w-3" /> Address
                      </p>
                      <p>{service.customer_address}</p>
                    </div>
                  ) : null}
                </div>
              ) : (
                <p className="text-sm text-[var(--text-muted)]">No customer linked</p>
              )}
            </div>

            <div className="ui-surface border border-[var(--border)] bg-[var(--surface)] p-6">
              <h3 className="mb-4 flex items-center gap-2 text-lg font-bold">
                <FileText className="w-5 h-5" />
                Service Info
              </h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Service ID</span>
                  <span className="font-mono font-semibold">#{service.id}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Cost</span>
                  <span className="font-semibold text-[var(--accent)]">
                    ৳{Number(service.service_cost || 0).toFixed(2)}
                  </span>
                </div>
                {service.created_at ? (
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--text-muted)]">Created</span>
                    <span className="text-sm">
                      {new Date(service.created_at).toLocaleDateString()}
                    </span>
                  </div>
                ) : null}
                {service.updated_at ? (
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--text-muted)]">Updated</span>
                    <span className="text-sm">
                      {new Date(service.updated_at).toLocaleDateString()}
                    </span>
                  </div>
                ) : null}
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
                  <h3 className="text-lg font-bold">Delete Service</h3>
                </div>

                <p className="text-gray-600 mb-6">
                  Are you sure you want to delete service for{" "}
                  <strong>{service.service_product_name}</strong>? This action
                  cannot be undone and all service records will be permanently
                  removed.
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
                    Delete Service
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Edit Service Modal */}
        {showEditModal && editFormData && (
          <div className="fixed inset-0 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="border rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between p-6 border-b">
                <h2 className="text-xl font-bold flex items-center gap-2">
                  <Edit className="w-5 h-5" />
                  Edit Service - #{service.id}
                </h2>
                <button
                  onClick={() => setShowEditModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="p-6">
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-medium mb-4 flex items-center gap-2">
                      <Package className="w-5 h-5" />
                      Service Product Information
                    </h3>
                    <div className="grid grid-cols-1 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Product Name *
                        </label>
                        <input
                          type="text"
                          value={editFormData.service_product_name}
                          onChange={(e) =>
                            handleInputChange("service_product_name", e.target.value)
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-[var(--accent)]"
                          placeholder="Enter product name"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Service Description *
                        </label>
                        <textarea
                          value={editFormData.service_description}
                          onChange={(e) =>
                            handleInputChange("service_description", e.target.value)
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-[var(--accent)]"
                          rows={4}
                          placeholder="Describe the service required..."
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-lg font-medium mb-4 flex items-center gap-2">
                      <User className="w-5 h-5" />
                      Customer Information
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Customer Name
                        </label>
                        <input
                          type="text"
                          value={editFormData.customer_name}
                          onChange={(e) =>
                            handleInputChange("customer_name", e.target.value)
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-[var(--accent)]"
                          placeholder="Enter customer name"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Phone Number
                        </label>
                        <input
                          type="text"
                          value={editFormData.customer_phone}
                          onChange={(e) =>
                            handleInputChange("customer_phone", e.target.value)
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-[var(--accent)]"
                          placeholder="Enter phone number"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Address
                        </label>
                        <textarea
                          value={editFormData.customer_address}
                          onChange={(e) =>
                            handleInputChange("customer_address", e.target.value)
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-[var(--accent)]"
                          rows={2}
                          placeholder="Enter customer address"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-lg font-medium mb-4 flex items-center gap-2">
                      <ListChecks className="w-5 h-5" />
                      Assignment Information
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Assigned Technician
                        </label>
                        <input
                          type="text"
                          value={editFormData.assigned_technician}
                          onChange={(e) =>
                            handleInputChange("assigned_technician", e.target.value)
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-[var(--accent)]"
                          placeholder="Enter technician name"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Service Cost (৳) *
                        </label>
                        <input
                          type="number"
                          value={editFormData.service_cost}
                          onChange={(e) =>
                            handleInputChange(
                              "service_cost",
                              parseFloat(e.target.value) || 0
                            )
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-[var(--accent)]"
                          placeholder="0.00"
                          step="0.01"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Status *
                        </label>
                        <select
                          value={editFormData.service_status}
                          onChange={(e) =>
                            handleInputChange("service_status", e.target.value)
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-[var(--accent)]"
                        >
                          <option value="pending">Pending</option>
                          <option value="in_progress">In Progress</option>
                          <option value="completed">Completed</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 p-6 border-t bg-gray-50">
                <button
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveEdit}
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

export default SingleServicePage;
