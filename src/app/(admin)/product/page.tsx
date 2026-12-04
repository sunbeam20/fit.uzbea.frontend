"use client";
import { useState, useRef, useEffect } from "react";
import { useAppSelector } from "@/app/redux";
import {
  Search,
  Plus,
  Edit,
  Trash2,
  Filter,
  Download,
  Eye,
  Package,
  Warehouse,
  Tag,
  DollarSign,
  Hash,
  CheckCircle,
  XCircle,
  ChevronDown,
  AlertCircle,
  User,
  Building,
  Mail,
  Phone,
  MapPin,
  Clock,
  User as UserIcon,
  Calendar,
  X,
  PlusIcon,
} from "lucide-react";
import {
  useGetProductsQuery,
  useDeleteProductMutation,
  useCreateProductMutation,
  useUpdateProductMutation,
  useGetCategoriesQuery,
  useCreateCategoryMutation,
  useGetSuppliersQuery,
  useCreateSupplierMutation,
  Product,
  Category,
  Supplier,
} from "@/state/api";
import { useRouter } from "next/navigation";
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

const ProductsPage = () => {
  const router = useRouter();

  const isSidebarCollapsed = useAppSelector(
    (state) => state.global.isSidebarCollapsed
  );
  const isPOSPanelOpen = useAppSelector((state) => state.global.isPOSPanelOpen);

  // RTK Query hooks - MOVE THESE FIRST
  const {
    data: products = [],
    isLoading,
    error,
    refetch,
  } = useGetProductsQuery();
  const { data: categories = [] } = useGetCategoriesQuery();
  const { data: suppliers = [] } = useGetSuppliersQuery();
  const [deleteProduct] = useDeleteProductMutation();
  const [createProduct] = useCreateProductMutation();
  const [updateProduct] = useUpdateProductMutation();
  const [createCategory] = useCreateCategoryMutation();
  const [createSupplier] = useCreateSupplierMutation();

  // Local state
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [productTypeFilter, setProductTypeFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Delete confirmation state
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [productToDelete, setProductToDelete] = useState<number | null>(null);
  const [productToDeleteName, setProductToDeleteName] = useState("");

  const [useIndividualSerials, setUseIndividualSerials] = useState(false);
  const [individualSerials, setIndividualSerials] = useState<
    Array<{
      id?: number;
      serial: string;
      warranty?: "Yes" | "No";
      purchasePrice: number;
      wholesalePrice: number;
      retailPrice: number;
      productType: "New" | "PreOwned";
      supplier_id?: number;
    }>
  >([]);
  const [showBulkWarrantyDropdown, setShowBulkWarrantyDropdown] =
    useState(false);
  const [bulkWarranty, setBulkWarranty] = useState<"Yes" | "No" | "">("");
  const [bulkProductType, setBulkProductType] = useState<
    "New" | "PreOwned" | ""
  >("");
  const [bulkSupplierSearch, setBulkSupplierSearch] = useState("");
  const [filteredSuppliers, setFilteredSuppliers] = useState(suppliers);
  const [selectedBulkSupplierId, setSelectedBulkSupplierId] = useState<
    number | null
  >(null);
  const [bulkPurchasePrice, setBulkPurchasePrice] = useState("");
  const [bulkWholesalePrice, setBulkWholesalePrice] = useState("");
  const [bulkRetailPrice, setBulkRetailPrice] = useState("");

  useEffect(() => {
    if (bulkSupplierSearch.trim() === "") {
      // Check if filteredSuppliers is already the same as suppliers to avoid unnecessary updates
      if (filteredSuppliers.length !== suppliers?.length) {
        setFilteredSuppliers(suppliers || []);
      }
    } else {
      const filtered = (suppliers || []).filter((supplier) =>
        supplier.name.toLowerCase().includes(bulkSupplierSearch.toLowerCase())
      );
      
      // Only update if the filtered results are different
      const currentFilteredIds = filteredSuppliers.map(s => s.id).sort().join(',');
      const newFilteredIds = filtered.map(s => s.id).sort().join(',');
      
      if (currentFilteredIds !== newFilteredIds) {
        setFilteredSuppliers(filtered);
      }
    }
  }, [bulkSupplierSearch, suppliers, filteredSuppliers]);

  // Modal category state
  const [selectedCategoryName, setSelectedCategoryName] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(
    null
  );

  // NEW: Category creation state
  const [showNewCategoryInput, setShowNewCategoryInput] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");

  // Supplier state
  const [selectedSupplierId, setSelectedSupplierId] = useState<number | null>(
    null
  );
  const [showAddSupplier, setShowAddSupplier] = useState(false);
  const [newSupplier, setNewSupplier] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
  });

  // User ID for created_by/updated_by
  const [userId, setUserId] = useState<number | undefined>(undefined);

  // Alert Modal State
  const [showAlertModal, setShowAlertModal] = useState(false);
  const [alertMessage, setAlertMessage] = useState("");
  const [alertType, setAlertType] = useState<"success" | "error" | "info">(
    "info"
  );

  // Dropdown states
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [showProductTypeDropdown, setShowProductTypeDropdown] = useState(false);
  const [showModalCategoryDropdown, setShowModalCategoryDropdown] =
    useState(false);
  const [showSupplierDropdown, setShowSupplierDropdown] = useState(false);

  // Product search for modal
  const [productSearchTerm, setProductSearchTerm] = useState("");
  const [filteredProductsForModal, setFilteredProductsForModal] = useState<
    Product[]
  >([]); // RENAMED
  const [showBulkActions, setShowBulkActions] = useState(false);

  // Refs
  const productTypeDropdownRef = useRef<HTMLDivElement>(null);
  const supplierDropdownRef = useRef<HTMLDivElement>(null);
  const categoryDropdownRef = useRef<HTMLDivElement>(null);
  const productTypeFilterDropdownRef = useRef<HTMLDivElement>(null);
  const modalCategoryDropdownRef = useRef<HTMLDivElement>(null);
  const bulkActionsRef = useRef<HTMLDivElement>(null); // FIXED: use useRef, not useState

  // Get user ID from localStorage or context
  useEffect(() => {
    const userData = localStorage.getItem("user");
    if (userData) {
      try {
        const user = JSON.parse(userData);
        setUserId(user.id);
      } catch (error) {
        console.error("Error parsing user data:", error);
      }
    }
  }, []);

  // Effect for product search filtering in modal - FIXED ORDER
  useEffect(() => {
    if (productSearchTerm.trim() === "") {
      setFilteredProductsForModal([]);
    } else {
      const filtered = products.filter(
        (product) =>
          product.name
            .toLowerCase()
            .includes(productSearchTerm.toLowerCase()) &&
          product.id !== editingProduct?.id // Exclude current product
      );
      setFilteredProductsForModal(filtered);
    }
  }, [productSearchTerm, products, editingProduct]);

  // Close dropdowns when clicking outside - UPDATED
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        categoryDropdownRef.current &&
        !categoryDropdownRef.current.contains(event.target as Node)
      ) {
        setShowCategoryDropdown(false);
      }
      if (
        productTypeFilterDropdownRef.current &&
        !productTypeFilterDropdownRef.current.contains(event.target as Node)
      ) {
        setShowProductTypeDropdown(false);
      }
      if (
        modalCategoryDropdownRef.current &&
        !modalCategoryDropdownRef.current.contains(event.target as Node)
      ) {
        setShowModalCategoryDropdown(false);
        setShowNewCategoryInput(false);
      }
      if (
        supplierDropdownRef.current &&
        !supplierDropdownRef.current.contains(event.target as Node)
      ) {
        setShowSupplierDropdown(false);
      }
      if (
        bulkActionsRef.current &&
        !bulkActionsRef.current.contains(event.target as Node)
      ) {
        setShowBulkActions(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleApplyBulkActions = () => {
    const newSerials = [...individualSerials];

    // Apply warranty if selected
    if (bulkWarranty) {
      newSerials.forEach((serial) => {
        serial.warranty = bulkWarranty;
      });
    }

    // Apply product type if selected
    if (bulkProductType) {
      newSerials.forEach((serial) => {
        serial.productType = bulkProductType;
      });
    }

    // Apply supplier if selected
    if (selectedBulkSupplierId) {
      newSerials.forEach((serial) => {
        serial.supplier_id = selectedBulkSupplierId;
      });
    }

    // Apply purchase price if entered
    if (bulkPurchasePrice !== "") {
      const price = parseFloat(bulkPurchasePrice);
      if (!isNaN(price)) {
        newSerials.forEach((serial) => {
          serial.purchasePrice = price;
        });
      }
    }

    // Apply wholesale price if entered
    if (bulkWholesalePrice !== "") {
      const price = parseFloat(bulkWholesalePrice);
      if (!isNaN(price)) {
        newSerials.forEach((serial) => {
          serial.wholesalePrice = price;
        });
      }
    }

    // Apply retail price if entered
    if (bulkRetailPrice !== "") {
      const price = parseFloat(bulkRetailPrice);
      if (!isNaN(price)) {
        newSerials.forEach((serial) => {
          serial.retailPrice = price;
        });
      }
    }

    setIndividualSerials(newSerials);

    // Reset bulk action fields
    setBulkWarranty("");
    setBulkProductType("");
    setBulkSupplierSearch("");
    setSelectedBulkSupplierId(null);
    setBulkPurchasePrice("");
    setBulkWholesalePrice("");
    setBulkRetailPrice("");
    setShowBulkActions(false);

    showAlert("Bulk actions applied successfully!", "success");
  };
  // Helper function to show alerts
  const showAlert = (
    message: string,
    type: "success" | "error" | "info" = "info"
  ) => {
    setAlertMessage(message);
    setAlertType(type);
    setShowAlertModal(true);
  };

  // Calculate content margin based on sidebar and POS panel states
  const getContentMargin = () => {
    const margin = "ml-0 ";

    if (!isSidebarCollapsed) {
      // margin += "md:ml-64 ";
    } else {
      // margin += "md:ml-16 ";
    }

    if (isPOSPanelOpen) {
      // margin += "md:mr-80";
    }

    return margin.trim();
  };

  // Get product type from serials (for filtering)
  const getProductType = (product: Product): string | null => {
    if (product.useIndividualSerials && product.productSerials?.length) {
      return product.productSerials[0].productType;
    }
    return null;
  };

  // Calculate price range for products with serials
  const getPriceRange = (product: Product) => {
    if (product.useIndividualSerials && product.productSerials?.length) {
      const retailPrices = product.productSerials.map((s) =>
        Number(s.retailPrice)
      );
      const min = Math.min(...retailPrices);
      const max = Math.max(...retailPrices);
      if (min === max) return `৳${min}`;
      return `৳${min} - ৳${max}`;
    }
    return "N/A";
  };

  // Filter products based on search and filters - RENAMED to avoid conflict
  const filteredProductsForTable = products.filter((product) => {
    const matchesSearch =
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.productCode?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.specification?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.productSerials?.some((ps) =>
        ps.serial.toLowerCase().includes(searchTerm.toLowerCase())
      ) ||
      false;

    const matchesCategory =
      selectedCategory === "all" ||
      product.Categories?.name === selectedCategory;

    const productType = getProductType(product);
    const matchesProductType =
      productTypeFilter === "all" || productType === productTypeFilter;

    return matchesSearch && matchesCategory && matchesProductType;
  });

  // Pagination
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentProducts = filteredProductsForTable.slice(
    indexOfFirstItem,
    indexOfLastItem
  );
  const totalPages = Math.ceil(filteredProductsForTable.length / itemsPerPage);

  const handleAddProduct = () => {
    setShowAddModal(true);
    setEditingProduct(null);
    setProductSearchTerm("");

    // Reset modal selections
    setSelectedCategoryName("");
    setSelectedCategoryId(null);
    setSelectedSupplierId(null);
    setShowAddSupplier(false);
    setNewCategoryName("");
    setShowNewCategoryInput(false);
    setUseIndividualSerials(false);
    setIndividualSerials([]);
    setFilteredProductsForModal([]);
  };

  const handleEditProduct = (product: Product) => {
    setEditingProduct(product);
    setProductSearchTerm(product.name);

    // Set category data
    if (product.category_id) {
      const category = categories.find((cat) => cat.id === product.category_id);
      if (category) {
        setSelectedCategoryName(category.name);
        setSelectedCategoryId(category.id);
      } else {
        setSelectedCategoryName("");
        setSelectedCategoryId(null);
      }
    } else {
      setSelectedCategoryName("");
      setSelectedCategoryId(null);
    }

    // Set supplier from product data
    if (product.supplier_id) {
      setSelectedSupplierId(product.supplier_id);
    } else if (product.supplier?.id) {
      setSelectedSupplierId(product.supplier.id);
    } else {
      setSelectedSupplierId(null);
    }

    // Set individual serial tracking
    setUseIndividualSerials(product.useIndividualSerials || false);

    // If product has individual serials, populate them
    if (product.useIndividualSerials && product.productSerials) {
      const serials = product.productSerials.map((ps) => ({
        id: ps.id,
        serial: ps.serial || "",
        warranty: ps.warranty || "No",
        purchasePrice: Number(ps.purchasePrice),
        wholesalePrice: Number(ps.wholesalePrice),
        retailPrice: Number(ps.retailPrice),
        productType: ps.productType || "New",
        supplier_id: ps.supplier_id,
      }));
      setIndividualSerials(serials);
    } else {
      setIndividualSerials([]);
    }

    setShowAddModal(true);
  };

  const handleDeleteProduct = (id: number, name: string) => {
    setProductToDelete(id);
    setProductToDeleteName(name);
    setShowDeleteConfirm(true);
  };

  const confirmDeleteProduct = async () => {
    if (!productToDelete) return;

    try {
      await deleteProduct(productToDelete).unwrap();
      showAlert("Product marked as unavailable successfully!", "success");
      refetch(); // Refresh the product list
    } catch (error: any) {
      console.error("Failed to delete product:", error);
      showAlert(error?.data?.message || "Failed to delete product", "error");
    } finally {
      setShowDeleteConfirm(false);
      setProductToDelete(null);
      setProductToDeleteName("");
    }
  };

  const handleSaveProduct = async (formData: FormData) => {
    try {
      // Validate required fields
      if (!selectedCategoryId) {
        showAlert("Please select a category", "error");
        return;
      }

      const name = formData.get("name") as string;
      const specification = (formData.get("specification") as string) || null;
      const description = (formData.get("description") as string) || null;
      const quantity = parseInt(formData.get("quantity") as string) || 1;

      if (!name.trim()) {
        showAlert("Product name is required", "error");
        return;
      }

      // Prepare product data
      const productData: any = {
        name: name.trim(),
        specification,
        description,
        quantity,
        useIndividualSerials,
        category_id: selectedCategoryId,
        userId,
      };

      // Add supplier_id if selected
      if (selectedSupplierId) {
        productData.supplier_id = selectedSupplierId;
      }

      // Handle serial numbers based on tracking type
      if (useIndividualSerials) {
        // Validate serials if using individual serials
        if (individualSerials.length === 0) {
          showAlert(
            "At least one serial is required for serialized products",
            "error"
          );
          return;
        }

        // Validate each serial has required pricing fields
        for (const serial of individualSerials) {
          if (
            typeof serial.purchasePrice === "undefined" ||
            typeof serial.wholesalePrice === "undefined" ||
            typeof serial.retailPrice === "undefined"
          ) {
            showAlert(
              "Each serial must have purchasePrice, wholesalePrice, and retailPrice",
              "error"
            );
            return;
          }

          if (!serial.productType) {
            showAlert(
              "Each serial must have a productType (New or PreOwned)",
              "error"
            );
            return;
          }
        }

        // Send serials as array of objects
        productData.serials = individualSerials.map((s) => ({
          serial: s.serial || "",
          warranty: s.warranty || "No",
          purchasePrice: s.purchasePrice,
          wholesalePrice: s.wholesalePrice,
          retailPrice: s.retailPrice,
          productType: s.productType,
          supplier_id: s.supplier_id,
        }));
      } else {
        const retailPrice = parseFloat(
          String(formData.get("retailPrice") || ""),
        );
        if (!Number.isFinite(retailPrice) || retailPrice <= 0) {
          showAlert(
            "Retail price is required for bulk (non-serialized) products",
            "error",
          );
          return;
        }
        productData.retailPrice = retailPrice;
      }

      if (editingProduct) {
        await updateProduct({
          id: editingProduct.id,
          product: productData,
        }).unwrap();
      } else {
        await createProduct(productData).unwrap();
      }

      setShowAddModal(false);
      setEditingProduct(null);
      setSelectedCategoryName("");
      setSelectedCategoryId(null);
      setSelectedSupplierId(null);
      setShowAddSupplier(false);
      setNewCategoryName("");
      setShowNewCategoryInput(false);
      setUseIndividualSerials(false);
      setIndividualSerials([]);
      setProductSearchTerm("");
      setFilteredProductsForModal([]);

      refetch(); // Refresh the product list

      showAlert(
        `Product ${editingProduct ? "updated" : "added"} successfully!`,
        "success"
      );
    } catch (error: any) {
      console.error("Failed to save product:", error);
      const errorMessage =
        error?.data?.message ||
        error?.message ||
        `Failed to ${
          editingProduct ? "update" : "add"
        } product. Please try again.`;
      showAlert(errorMessage, "error");
    }
  };

  // NEW: Handle adding new category
  const handleAddNewCategory = async () => {
    if (!newCategoryName.trim()) {
      showAlert("Please enter a category name", "error");
      return;
    }

    try {
      const newCategory = await createCategory({
        name: newCategoryName.trim(),
      }).unwrap();
      showAlert(
        `Category "${newCategory.name}" added successfully!`,
        "success"
      );

      // Select the new category
      setSelectedCategoryName(newCategory.name);
      setSelectedCategoryId(newCategory.id);
      setNewCategoryName("");
      setShowNewCategoryInput(false);
      setShowModalCategoryDropdown(false);
    } catch (error: any) {
      console.error("Failed to create category:", error);
      showAlert(error?.data?.message || "Failed to create category", "error");
    }
  };

  // NEW: Handle adding new supplier
  const handleAddNewSupplier = async () => {
    if (!newSupplier.name.trim()) {
      showAlert("Supplier name is required", "error");
      return;
    }

    if (!newSupplier.phone.trim()) {
      showAlert("Supplier phone is required", "error");
      return;
    }

    try {
      const newSupplierData = await createSupplier({
        name: newSupplier.name.trim(),
        email: newSupplier.email.trim() || undefined,
        phone: newSupplier.phone.trim(),
        address: newSupplier.address.trim() || undefined,
      }).unwrap();

      // Reset new supplier form
      setNewSupplier({
        name: "",
        email: "",
        phone: "",
        address: "",
      });

      setShowAddSupplier(false);
      showAlert(
        `Supplier "${newSupplierData.name}" added successfully!`,
        "success"
      );

      // Refresh suppliers list
      // The suppliers list will be automatically updated by RTK Query
    } catch (error: any) {
      console.error("Failed to create supplier:", error);
      showAlert(error?.data?.message || "Failed to create supplier", "error");
    }
  };

  // Helper functions to get display text
  const getCategoryDisplayText = () => {
    if (selectedCategory === "all") return "All Categories";
    return (
      categories.find((cat) => cat.name === selectedCategory)?.name ||
      "All Categories"
    );
  };

  const getProductTypeDisplayText = () => {
    if (productTypeFilter === "all") return "All Types";
    if (productTypeFilter === "New") return "New Products";
    return "Pre-Owned Products";
  };

  // Helper to get selected supplier name
  const getSelectedSupplierName = () => {
    if (!selectedSupplierId) return "Select Supplier";
    const supplier = suppliers.find((s) => s.id === selectedSupplierId);
    return supplier ? supplier.name : "Select Supplier";
  };

  if (isLoading) {
    return (
      <ProviderWrapper>
        <LoadingBlock label="Loading products…" />
      </ProviderWrapper>
    );
  }

  if (error) {
    return (
      <ProviderWrapper>
        <ErrorBlock
          title="Error loading products"
          description={
            "status" in error
              ? `Error: ${error.status}`
              : "Failed to load products"
          }
          onRetry={() => refetch()}
        />
      </ProviderWrapper>
    );
  }

  return (
    <ProviderWrapper>
      <ModulePage>
        <PageHeader
          title="Products"
          description="Inventory catalog and stock levels"
          actions={
            <Button size="sm" onClick={handleAddProduct}>
              <Plus className="h-4 w-4" />
              Add product
            </Button>
          }
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <StatTile
            label="SKUs"
            value={products.length}
            icon={<Package className="h-5 w-5" />}
          />
          <StatTile
            label="Low stock"
            value={products.filter((p) => p.quantity < 10).length}
            hint="Qty under 10"
            icon={<Warehouse className="h-5 w-5" />}
          />
        </div>

        <DataToolbar
          search={searchTerm}
          onSearchChange={(v) => {
            setSearchTerm(v);
            setCurrentPage(1);
          }}
          searchPlaceholder="Search name, code, specification, or serial…"
          filters={
            <>
              <Select
                value={selectedCategory}
                onChange={(e) => {
                  setSelectedCategory(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-44"
              >
                <option value="all">All categories</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.name}>
                    {category.name}
                  </option>
                ))}
              </Select>
              <Select
                value={productTypeFilter}
                onChange={(e) => {
                  setProductTypeFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-40"
              >
                <option value="all">All types</option>
                <option value="New">New</option>
                <option value="PreOwned">Pre-Owned</option>
              </Select>
            </>
          }
        />

        <AppTable<Product>
          rows={currentProducts}
          getKey={(p) => p.id}
          onRowClick={(p) => router.push(`/product/${p.id}`)}
          empty={
            <EmptyState
              icon={<Package className="h-10 w-10" />}
              title="No products found"
              description={
                searchTerm ||
                selectedCategory !== "all" ||
                productTypeFilter !== "all"
                  ? "Try adjusting search or filters"
                  : "No products recorded yet"
              }
            />
          }
          columns={[
            {
              key: "code",
              header: "Product",
              render: (product) => (
                <div>
                  <div className="font-medium text-[var(--text)]">
                    {product.name}
                  </div>
                  <div className="font-mono text-xs text-[var(--accent)]">
                    #{product.productCode || product.id}
                  </div>
                  {product.specification ? (
                    <div className="text-xs text-[var(--text-muted)]">
                      {product.specification}
                    </div>
                  ) : null}
                </div>
              ),
            },
            {
              key: "category",
              header: "Category",
              render: (product) => (
                <Badge tone="accent">
                  {product.Categories?.name || "Uncategorized"}
                </Badge>
              ),
            },
            {
              key: "serial",
              header: "Tracking",
              hideOnMobile: true,
              render: (product) => (
                <Badge tone={product.useIndividualSerials ? "info" : "neutral"}>
                  {product.useIndividualSerials ? "Serialized" : "Bulk"}
                </Badge>
              ),
            },
            {
              key: "qty",
              header: "Qty",
              render: (product) => (
                <span
                  className={
                    product.quantity < 10
                      ? "tabular-nums text-[var(--danger)]"
                      : "tabular-nums"
                  }
                >
                  {product.quantity}
                </span>
              ),
            },
            {
              key: "price",
              header: "Price",
              hideOnMobile: true,
              render: (product) => (
                <div>
                  <div className="tabular-nums">{getPriceRange(product)}</div>
                  {product.useIndividualSerials && product.productSerials ? (
                    <div className="text-xs text-[var(--text-muted)]">
                      {product.productSerials.length} serials
                    </div>
                  ) : null}
                </div>
              ),
            },
            {
              key: "status",
              header: "Status",
              render: (product) => {
                if (product.status === "Active") {
                  return <Badge tone="success">Active</Badge>;
                }
                if (product.status === "Unavailable") {
                  return <Badge tone="danger">Unavailable</Badge>;
                }
                return <Badge tone="neutral">Discontinued</Badge>;
              },
            },
            {
              key: "actions",
              header: "Actions",
              hideOnMobile: true,
              render: (product) => (
                <div
                  className="flex items-center gap-1"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => router.push(`/product/${product.id}`)}
                    className="rounded p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--accent)] cursor-pointer"
                    title="View"
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEditProduct(product)}
                    className="rounded p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--accent)] cursor-pointer"
                    title="Edit"
                  >
                    <Edit className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleDeleteProduct(product.id, product.name)
                    }
                    disabled={product.status === "Unavailable"}
                    className="rounded p-1.5 text-[var(--text-muted)] hover:bg-[var(--danger-muted)] hover:text-[var(--danger)] cursor-pointer disabled:opacity-40"
                    title="Mark as Unavailable"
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

        {/* Add/Edit Product Modal */}
        {showAddModal && (
          <div className="fixed inset-0 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div
              className="rounded-lg border max-w-4xl w-full max-h-[90vh] overflow-y-auto bg-[var(--surface)] border-[var(--border)]"
            >
              <div className="p-6">
                <h2
                  className="text-xl font-bold mb-4 text-[var(--text)]"
                >
                  {editingProduct ? "Edit Product" : "Add New Product"}
                </h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSaveProduct(new FormData(e.currentTarget));
                  }}
                >
                  <div className="space-y-4">
                    {/* Product Name with Search/Select */}
                    <div>
                      <label
                        className="block text-sm font-medium mb-1 text-[var(--text-muted)]"
                      >
                        Product Name *
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          name="name"
                          required
                          value={productSearchTerm}
                          onChange={(e) => setProductSearchTerm(e.target.value)}
                          className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] border-[var(--border)] text-[var(--text)]"
                          placeholder="Search or type product name..."
                        />
                        {productSearchTerm && (
                          <button
                            type="button"
                            onClick={() => setProductSearchTerm("")}
                            className="absolute right-2 top-1/2 transform -translate-y-1/2 text-[var(--text-subtle)] hover:text-[var(--text-muted)]"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                      {!editingProduct &&
                        filteredProductsForModal.length > 0 &&
                        productSearchTerm && (
                          <div
                            className="absolute z-10 w-full mt-1 border rounded-lg shadow-lg max-h-60 overflow-y-auto bg-[var(--surface)] border-[var(--border)]"
                          >
                            {filteredProductsForModal.map((prod) => (
                              <button
                                key={prod.id}
                                type="button"
                                onClick={() => {
                                  setProductSearchTerm(prod.name);
                                  setFilteredProductsForModal([]);
                                }}
                                className="w-full text-left px-3 py-2 hover:bg-[var(--bg-muted)] text-[var(--text)]"
                              >
                                {prod.name}
                              </button>
                            ))}
                          </div>
                        )}
                    </div>

                    {/* Category and Quantity in same row */}
                    <div className="grid grid-cols-2 gap-4">
                      {/* Category with Add New option */}
                      <div className="relative" ref={modalCategoryDropdownRef}>
                        <label
                          className="block text-sm font-medium mb-1 text-[var(--text-muted)]"
                        >
                          Category *
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setShowModalCategoryDropdown(
                              !showModalCategoryDropdown
                            )
                          }
                          className="flex items-center justify-between w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] border-[var(--border)] text-[var(--text)]"
                        >
                          <span>
                            {selectedCategoryName || "Select Category *"}
                          </span>
                          <ChevronDown className="w-4 h-4" />
                        </button>

                        {showModalCategoryDropdown && (
                          <div
                            className="absolute z-10 w-full mt-1 border rounded-lg shadow-lg max-h-60 overflow-y-auto bg-[var(--surface)] border-[var(--border)]"
                          >
                            {!showNewCategoryInput ? (
                              <>
                                {categories.map((category) => (
                                  <div key={category.id}>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedCategoryName(category.name);
                                        setSelectedCategoryId(category.id);
                                        setShowModalCategoryDropdown(false);
                                      }}
                                      className="w-full text-left px-3 py-2 hover:bg-[var(--bg-muted)] text-[var(--text)]"
                                    >
                                      {category.name}
                                    </button>
                                  </div>
                                ))}
                                <div className="border-t border-[var(--border)] border-[var(--border)]">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setShowNewCategoryInput(true)
                                    }
                                    className="w-full text-left px-3 py-2 text-[var(--accent)] hover:bg-[var(--accent-muted)] flex items-center gap-2"
                                  >
                                    <PlusIcon className="w-4 h-4" />
                                    Add New Category
                                  </button>
                                </div>
                              </>
                            ) : (
                              <div className="p-3">
                                <div className="flex gap-2 mb-2">
                                  <input
                                    type="text"
                                    value={newCategoryName}
                                    onChange={(e) =>
                                      setNewCategoryName(e.target.value)
                                    }
                                    placeholder="Enter new category name *"
                                    className="flex-1 px-3 py-1 border rounded text-sm bg-[var(--surface)] border-[var(--border)] text-[var(--text)]"
                                    autoFocus
                                  />
                                  <button
                                    type="button"
                                    onClick={handleAddNewCategory}
                                    className="px-3 py-1 bg-[var(--accent)] text-[var(--accent-fg)] rounded text-sm hover:bg-[var(--accent)]"
                                  >
                                    Add
                                  </button>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setShowNewCategoryInput(false);
                                    setNewCategoryName("");
                                  }}
                                  className="text-sm text-[var(--text-muted)] hover:text-[var(--text)] text-[var(--text-subtle)]"
                                >
                                  Cancel
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Quantity */}
                      <div>
                        <label
                          className="block text-sm font-medium mb-1 text-[var(--text-muted)]"
                        >
                          Quantity *
                        </label>
                        <input
                          type="number"
                          name="quantity"
                          required
                          min="1"
                          className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] border-[var(--border)] text-[var(--text)]"
                          defaultValue={editingProduct?.quantity || 1}
                          onChange={(e) => {
                            const qty = parseInt(e.target.value) || 1;
                            if (qty > 0 && useIndividualSerials) {
                              const newSerials = Array.from(
                                { length: qty },
                                (_, i) => ({
                                  id: individualSerials[i]?.id,
                                  serial: individualSerials[i]?.serial || "",
                                  warranty:
                                    individualSerials[i]?.warranty || "No",
                                  purchasePrice:
                                    individualSerials[i]?.purchasePrice || 0,
                                  wholesalePrice:
                                    individualSerials[i]?.wholesalePrice || 0,
                                  retailPrice:
                                    individualSerials[i]?.retailPrice || 0,
                                  productType:
                                    individualSerials[i]?.productType || "New",
                                  supplier_id:
                                    individualSerials[i]?.supplier_id,
                                })
                              );
                              setIndividualSerials(newSerials);
                            }
                          }}
                        />
                      </div>

                      {!useIndividualSerials && (
                        <div>
                          <label
                            className="block text-sm font-medium mb-1 text-[var(--text-muted)]"
                          >
                            Retail Price (৳) *
                          </label>
                          <input
                            type="number"
                            name="retailPrice"
                            required
                            min="1"
                            step="1"
                            className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] border-[var(--border)] text-[var(--text)]"
                            defaultValue={editingProduct?.retailPrice || ""}
                            placeholder="Default POS sell price"
                          />
                        </div>
                      )}
                    </div>

                    {/* Individual Serial Toggle */}
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        name="useIndividualSerials"
                        checked={useIndividualSerials}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setUseIndividualSerials(checked);

                          // Initialize serials array if checked
                          if (checked) {
                            const quantity =
                              parseInt(
                                (
                                  document.querySelector(
                                    'input[name="quantity"]'
                                  ) as HTMLInputElement
                                )?.value
                              ) ||
                              editingProduct?.quantity ||
                              1;
                            const newSerials = Array.from(
                              { length: quantity },
                              (_, i) => ({
                                id: individualSerials[i]?.id,
                                serial: individualSerials[i]?.serial || "",
                                warranty:
                                  individualSerials[i]?.warranty || "No",
                                purchasePrice:
                                  individualSerials[i]?.purchasePrice || 0,
                                wholesalePrice:
                                  individualSerials[i]?.wholesalePrice || 0,
                                retailPrice:
                                  individualSerials[i]?.retailPrice || 0,
                                productType:
                                  individualSerials[i]?.productType || "New",
                                supplier_id: individualSerials[i]?.supplier_id,
                              })
                            );
                            setIndividualSerials(newSerials);
                          } else {
                            setIndividualSerials([]);
                          }
                        }}
                        className="w-4 h-4"
                      />
                      <label
                        className="text-sm text-[var(--text-muted)]"
                      >
                        Track individual serial numbers
                      </label>
                    </div>

                    {/* Individual Serial Numbers Section */}
                    {useIndividualSerials && (
                      <div
                        className="mt-2 p-4 border rounded-lg border-[var(--border)]"
                      >
                        <div className="flex justify-between items-center mb-4">
                          <h3
                            className="font-medium text-[var(--text)]"
                          >
                            Individual Serial Numbers (
                            {individualSerials.length} items)
                          </h3>
                          <div className="flex gap-2">
                            {/* Bulk Actions - Same as SingleProductPage */}
                            <div className="relative" ref={bulkActionsRef}>
                              <button
                                type="button"
                                onClick={() =>
                                  setShowBulkActions(!showBulkActions)
                                }
                                className="flex items-center gap-2 px-3 py-2 border rounded-lg text-sm border-[var(--border)] bg-[var(--surface)] text-[var(--text)]"
                              >
                                Bulk Actions
                                <ChevronDown className="w-3 h-3" />
                              </button>
                              {showBulkActions && (
                                <div
                                  className="absolute right-0 mt-1 border rounded-lg shadow-lg z-10 w-80 bg-[var(--surface)] border-[var(--border)]"
                                >
                                  <div className="p-4">
                                    <h4 className="font-medium mb-3">
                                      Apply to all:
                                    </h4>

                                    {/* Warranty */}
                                    <div className="mb-3">
                                      <label className="block text-xs font-medium mb-1">
                                        Warranty
                                      </label>
                                      <div className="flex gap-2">
                                        <button
                                          type="button"
                                          onClick={() => setBulkWarranty("Yes")}
                                          className={`flex-1 px-2 py-1 rounded text-sm ${
                                            bulkWarranty === "Yes"
                                              ? "bg-[var(--success)] text-[var(--accent-fg)]"
                                              : "bg-[var(--bg-muted)] hover:bg-[var(--border)]"
                                          }`}
                                        >
                                          Yes
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setBulkWarranty("No")}
                                          className={`flex-1 px-2 py-1 rounded text-sm ${
                                            bulkWarranty === "No"
                                              ? "bg-[var(--danger)] text-[var(--accent-fg)]"
                                              : "bg-[var(--bg-muted)] hover:bg-[var(--border)]"
                                          }`}
                                        >
                                          No
                                        </button>
                                      </div>
                                    </div>

                                    {/* Product Type */}
                                    <div className="mb-3">
                                      <label className="block text-xs font-medium mb-1">
                                        Product Type
                                      </label>
                                      <div className="flex gap-2">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setBulkProductType("New")
                                          }
                                          className={`flex-1 px-2 py-1 rounded text-sm ${
                                            bulkProductType === "New"
                                              ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                                              : "bg-[var(--bg-muted)] hover:bg-[var(--border)]"
                                          }`}
                                        >
                                          New
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setBulkProductType("PreOwned")
                                          }
                                          className={`flex-1 px-2 py-1 rounded text-sm ${
                                            bulkProductType === "PreOwned"
                                              ? "bg-[var(--warning)] text-[var(--accent-fg)]"
                                              : "bg-[var(--bg-muted)] hover:bg-[var(--border)]"
                                          }`}
                                        >
                                          Pre-Owned
                                        </button>
                                      </div>
                                    </div>

                                    {/* Supplier Search */}
                                    <div className="mb-3">
                                      <label className="block text-xs font-medium mb-1">
                                        Supplier
                                      </label>
                                      <div className="relative">
                                        <input
                                          type="text"
                                          placeholder="Search supplier..."
                                          value={bulkSupplierSearch}
                                          onChange={(e) =>
                                            setBulkSupplierSearch(
                                              e.target.value
                                            )
                                          }
                                          className="w-full px-2 py-1 border rounded text-sm mb-2 bg-[var(--surface)] border-[var(--border)] text-[var(--text)]"
                                        />
                                        <div className="space-y-1 max-h-32 overflow-y-auto">
                                          {filteredSuppliers.map((supplier) => (
                                            <button
                                              key={supplier.id}
                                              type="button"
                                              onClick={() =>
                                                setSelectedBulkSupplierId(
                                                  supplier.id
                                                )
                                              }
                                              className={`w-full text-left px-2 py-1 text-sm rounded hover:bg-[var(--bg-muted)] ${
                                                selectedBulkSupplierId ===
                                                supplier.id
                                                  ? "bg-[var(--accent-muted)] text-[var(--accent)]"
                                                  : "text-[var(--text)]"
                                              }`}
                                            >
                                              {supplier.name}
                                            </button>
                                          ))}
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setShowAddSupplier(true);
                                              setShowBulkActions(false); // Close bulk actions dropdown
                                            }}
                                            className="w-full text-left px-2 py-1 text-sm text-[var(--accent)] hover:bg-[var(--accent-muted)] rounded flex items-center gap-1"
                                          >
                                            <PlusIcon className="w-3 h-3" />
                                            Add New Supplier
                                          </button>
                                        </div>
                                      </div>
                                    </div>

                                    {/* Purchase Price */}
                                    <div className="mb-3">
                                      <label className="block text-xs font-medium mb-1">
                                        Purchase Price
                                      </label>
                                      <input
                                        type="number"
                                        step="0.01"
                                        placeholder="Enter price"
                                        value={bulkPurchasePrice}
                                        onChange={(e) =>
                                          setBulkPurchasePrice(e.target.value)
                                        }
                                        className="w-full px-2 py-1 border rounded text-sm bg-[var(--surface)] border-[var(--border)] text-[var(--text)]"
                                      />
                                    </div>

                                    {/* Wholesale Price */}
                                    <div className="mb-3">
                                      <label className="block text-xs font-medium mb-1">
                                        Wholesale Price
                                      </label>
                                      <input
                                        type="number"
                                        step="0.01"
                                        placeholder="Enter price"
                                        value={bulkWholesalePrice}
                                        onChange={(e) =>
                                          setBulkWholesalePrice(e.target.value)
                                        }
                                        className="w-full px-2 py-1 border rounded text-sm bg-[var(--surface)] border-[var(--border)] text-[var(--text)]"
                                      />
                                    </div>

                                    {/* Retail Price */}
                                    <div className="mb-3">
                                      <label className="block text-xs font-medium mb-1">
                                        Retail Price
                                      </label>
                                      <input
                                        type="number"
                                        step="0.01"
                                        placeholder="Enter price"
                                        value={bulkRetailPrice}
                                        onChange={(e) =>
                                          setBulkRetailPrice(e.target.value)
                                        }
                                        className="w-full px-2 py-1 border rounded text-sm bg-[var(--surface)] border-[var(--border)] text-[var(--text)]"
                                      />
                                    </div>

                                    <button
                                      type="button"
                                      onClick={handleApplyBulkActions}
                                      className="w-full mt-3 px-3 py-2 bg-[var(--accent)] text-[var(--accent-fg)] rounded-lg hover:bg-[var(--accent)] text-sm"
                                    >
                                      Apply Bulk Actions
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-100 overflow-y-auto p-2">
                          {individualSerials.map((serial, index) => (
                            <div
                              key={serial.id || index}
                              className="border rounded-lg p-3 border-[var(--border)] bg-[var(--bg-muted)]"
                            >
                              <div
                                className="text-sm font-medium mb-2 text-[var(--text)]"
                              >
                                Item #{index + 1}
                              </div>
                              <div className="space-y-2">
                                {/* Serial Number */}
                                <div>
                                  <label
                                    className="text-xs mb-1 block text-[var(--text-muted)]"
                                  >
                                    Serial Number *
                                  </label>
                                  <input
                                    type="text"
                                    value={serial.serial}
                                    onChange={(e) => {
                                      const newSerials = [...individualSerials];
                                      newSerials[index].serial = e.target.value;
                                      setIndividualSerials(newSerials);
                                    }}
                                    className="w-full px-2 py-1 border rounded text-sm bg-[var(--surface)] border-[var(--border)] text-[var(--text)]"
                                    required={useIndividualSerials}
                                  />
                                </div>

                                {/* Warranty and Product Type */}
                                <div className="grid grid-cols-2 gap-2">
                                  <div>
                                    <label
                                      className="text-xs mb-1 block text-[var(--text-muted)]"
                                    >
                                      Warranty
                                    </label>
                                    <select
                                      value={serial.warranty}
                                      onChange={(e) => {
                                        const newSerials = [
                                          ...individualSerials,
                                        ];
                                        newSerials[index].warranty = e.target
                                          .value as "Yes" | "No";
                                        setIndividualSerials(newSerials);
                                      }}
                                      className="w-full px-2 py-1 border rounded text-sm bg-[var(--surface)] border-[var(--border)] text-[var(--text)]"
                                    >
                                      <option value="Yes">Yes</option>
                                      <option value="No">No</option>
                                    </select>
                                  </div>
                                  <div>
                                    <label
                                      className="text-xs mb-1 block text-[var(--text-muted)]"
                                    >
                                      Product Type *
                                    </label>
                                    <select
                                      value={serial.productType}
                                      onChange={(e) => {
                                        const newSerials = [
                                          ...individualSerials,
                                        ];
                                        newSerials[index].productType = e.target
                                          .value as "New" | "PreOwned";
                                        setIndividualSerials(newSerials);
                                      }}
                                      className="w-full px-2 py-1 border rounded text-sm bg-[var(--surface)] border-[var(--border)] text-[var(--text)]"
                                      required={useIndividualSerials}
                                    >
                                      <option value="New">New</option>
                                      <option value="PreOwned">
                                        Pre-Owned
                                      </option>
                                    </select>
                                  </div>
                                </div>

                                {/* Supplier for this serial - FIXED: Use setShowAddSupplier */}
                                <div>
                                  <label
                                    className="text-xs mb-1 block text-[var(--text-muted)]"
                                  >
                                    Supplier (Optional)
                                  </label>
                                  <select
                                    value={serial.supplier_id || ""}
                                    onChange={(e) => {
                                      if (e.target.value === "add-new") {
                                        setShowAddSupplier(true);
                                      } else {
                                        const newSerials = [
                                          ...individualSerials,
                                        ];
                                        newSerials[index].supplier_id = e.target
                                          .value
                                          ? parseInt(e.target.value)
                                          : undefined;
                                        setIndividualSerials(newSerials);
                                      }
                                    }}
                                    className="w-full px-2 py-1 border rounded text-sm bg-[var(--surface)] border-[var(--border)] text-[var(--text)]"
                                  >
                                    <option value="">Select Supplier</option>
                                    {suppliers.map((supplier) => (
                                      <option
                                        key={supplier.id}
                                        value={supplier.id}
                                      >
                                        {supplier.name}
                                      </option>
                                    ))}
                                    <option
                                      value="add-new"
                                      className="text-[var(--accent)] font-medium"
                                    >
                                      + Add New Supplier
                                    </option>
                                  </select>
                                </div>

                                {/* Pricing - Purchase, Wholesale, Retail */}
                                <div className="grid grid-cols-1 gap-2">
                                  <div>
                                    <label
                                      className="text-xs mb-1 block text-[var(--text-muted)]"
                                    >
                                      Purchase Price *
                                    </label>
                                    <input
                                      type="number"
                                      step="0.01"
                                      value={serial.purchasePrice}
                                      onChange={(e) => {
                                        const newSerials = [
                                          ...individualSerials,
                                        ];
                                        newSerials[index].purchasePrice =
                                          parseFloat(e.target.value);
                                        setIndividualSerials(newSerials);
                                      }}
                                      className="w-full px-2 py-1 border rounded text-sm bg-[var(--surface)] border-[var(--border)] text-[var(--text)]"
                                      required={useIndividualSerials}
                                    />
                                  </div>
                                  <div>
                                    <label
                                      className="text-xs mb-1 block text-[var(--text-muted)]"
                                    >
                                      Wholesale Price *
                                    </label>
                                    <input
                                      type="number"
                                      step="0.01"
                                      value={serial.wholesalePrice}
                                      onChange={(e) => {
                                        const newSerials = [
                                          ...individualSerials,
                                        ];
                                        newSerials[index].wholesalePrice =
                                          parseFloat(e.target.value);
                                        setIndividualSerials(newSerials);
                                      }}
                                      className="w-full px-2 py-1 border rounded text-sm bg-[var(--surface)] border-[var(--border)] text-[var(--text)]"
                                      required={useIndividualSerials}
                                    />
                                  </div>
                                  <div>
                                    <label
                                      className="text-xs mb-1 block text-[var(--text-muted)]"
                                    >
                                      Retail Price *
                                    </label>
                                    <input
                                      type="number"
                                      step="0.01"
                                      value={serial.retailPrice}
                                      onChange={(e) => {
                                        const newSerials = [
                                          ...individualSerials,
                                        ];
                                        newSerials[index].retailPrice =
                                          parseFloat(e.target.value);
                                        setIndividualSerials(newSerials);
                                      }}
                                      className="w-full px-2 py-1 border rounded text-sm bg-[var(--surface)] border-[var(--border)] text-[var(--text)]"
                                      required={useIndividualSerials}
                                    />
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                        <div
                          className="mt-3 text-sm text-[var(--text-muted)]"
                        >
                          <p>
                            ✓ Serial numbers are required for serialized
                            products
                          </p>
                          <p>
                            ✓ Each serial must have purchase, wholesale, and
                            retail prices
                          </p>
                          <p>
                            ✓ Product type must be specified for each serial
                          </p>
                          <p>
                            ✓ Supplier can be assigned to individual serials
                            (optional)
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Specification */}
                    <div>
                      <label
                        className="block text-sm font-medium mb-1 text-[var(--text-muted)]"
                      >
                        Specification
                      </label>
                      <input
                        type="text"
                        name="specification"
                        className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] border-[var(--border)] text-[var(--text)]"
                        defaultValue={editingProduct?.specification || ""}
                      />
                    </div>

                    {/* Description */}
                    <div>
                      <label
                        className="block text-sm font-medium mb-1 text-[var(--text-muted)]"
                      >
                        Description
                      </label>
                      <textarea
                        name="description"
                        rows={3}
                        className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] bg-[var(--surface)] border-[var(--border)] text-[var(--text)]"
                        defaultValue={editingProduct?.description || ""}
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 mt-6">
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddModal(false);
                        setEditingProduct(null);
                        setSelectedCategoryName("");
                        setSelectedCategoryId(null);
                        setSelectedSupplierId(null);
                        setShowAddSupplier(false); // FIXED
                        setNewCategoryName("");
                        setShowNewCategoryInput(false);
                        setUseIndividualSerials(false);
                        setIndividualSerials([]);
                        setProductSearchTerm("");
                        setFilteredProductsForModal([]);
                      }}
                      className="px-4 py-2 border rounded-lg hover:bg-[var(--bg-muted)] cursor-pointer border-[var(--border)] text-[var(--text)] hover:bg-[var(--bg-muted)]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 bg-[var(--accent)] text-[var(--accent-fg)] rounded-lg hover:bg-[var(--accent)] cursor-pointer"
                    >
                      {editingProduct ? "Update" : "Add"} Product
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {showDeleteConfirm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div
              className="rounded-lg border max-w-md w-full bg-[var(--surface)] border-[var(--border)]"
            >
              <div className="p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 bg-[var(--warning-muted)] rounded-lg">
                    <Trash2 className="w-6 h-6 text-orange-500" />
                  </div>
                  <h3 className="text-lg font-bold text-[var(--text)]">
                    Mark Product as Unavailable
                  </h3>
                </div>

                <p className="text-[var(--text-muted)] mb-6 text-[var(--text-subtle)]">
                  Are you sure you want to mark{" "}
                  <strong>{productToDeleteName}</strong> as unavailable? This
                  product will be hidden from active listings but the data will
                  be preserved.
                </p>

                <div className="flex justify-end gap-3">
                  <button
                    onClick={() => {
                      setShowDeleteConfirm(false);
                      setProductToDelete(null);
                      setProductToDeleteName("");
                    }}
                    className="px-4 py-2 border border-[var(--border)] rounded-lg hover:bg-[var(--bg-muted)] border-[var(--border)] text-[var(--text)] hover:bg-[var(--bg-muted)]"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={confirmDeleteProduct}
                    className="px-4 py-2 bg-[var(--warning)] text-[var(--accent-fg)] rounded-lg hover:opacity-90"
                  >
                    Mark as Unavailable
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Alert Modal */}
        {showAlertModal && (
          <div className="fixed inset-0 flex backdrop-blur-sm items-center justify-center z-[10000] p-4">
            <div
              className="p-6 rounded-xl border w-full max-w-md transform transition-all duration-300 scale-100 bg-[var(--surface)] border-[var(--border)]"
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className={`flex items-center mb-4 ${
                  alertType === "error"
                    ? "text-red-500"
                    : alertType === "success"
                    ? "text-green-500"
                    : "text-[var(--accent)]"
                }`}
              >
                <AlertCircle size={24} className="mr-3" />
                <h3 className="text-lg font-bold capitalize">{alertType}</h3>
              </div>
              <p
                className="mb-6 text-[var(--text-muted)]"
              >
                {alertMessage}
              </p>
              <button
                onClick={() => setShowAlertModal(false)}
                className={`w-full py-2 rounded-lg font-medium transition-colors cursor-pointer ${
                  alertType === "error"
                    ? "bg-[var(--danger)] hover:opacity-90"
                    : alertType === "success"
                    ? "bg-[var(--success)] hover:opacity-90"
                    : "bg-[var(--accent)] hover:bg-[var(--accent-hover)]"
                } text-[var(--accent-fg)]`}
              >
                OK
              </button>
            </div>
          </div>
        )}
      </ModulePage>
    </ProviderWrapper>
  );
};

export default ProductsPage;