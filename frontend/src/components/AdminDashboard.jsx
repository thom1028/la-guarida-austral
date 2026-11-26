import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import {
  LayoutGrid,
  Box,
  ShoppingCart,
  Truck,
  Building2,
  Users,
  Settings,
  HelpCircle,
  ExternalLink,
  Search,
  Bell,
  Download,
  SlidersHorizontal,
  Eye,
  MoreHorizontal,
  ChevronLeft,
  ChevronRight,
  DollarSign,
  Clock,
  AlertTriangle,
  Plus,
  Minus,
  Trash2,
  UserPlus,
  X,
  RefreshCw,
  Pencil,
  Check,
  Phone,
  Mail,
  MapPin,
  BarChart3,
  Radio,
  CalendarClock
} from 'lucide-react';

const EMPTY_PROVIDER = {
  business_name: '',
  tax_id: '',
  email: '',
  phone: '',
  address: '',
  active: true
};

const extractList = (payload, keys = []) => {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== 'object') return [];
  for (const k of [...keys, 'data', 'rows', 'items', 'results']) {
    if (Array.isArray(payload[k])) return payload[k];
  }
  const firstArray = Object.values(payload).find((v) => Array.isArray(v));
  return firstArray || [];
};

const formatDuration = (totalSeconds) => {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  return `${String(hrs).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
};

export default function AdminDashboard({ onNavigate, role = 'admin' }) {
  const isAdmin = role === 'admin';

  const [activeNav, setActiveNav] = useState('resumen');
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [providers, setProviders] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [payments, setPayments] = useState([]);
  const [apiWarnings, setApiWarnings] = useState([]);

  // Sesión y notificaciones
  const [sessionStart] = useState(() => Date.now());
  const [onlineSeconds, setOnlineSeconds] = useState(0);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [readNotifIds, setReadNotifIds] = useState([]);

  const [globalSearch, setGlobalSearch] = useState('');
  const [orderSearch, setOrderSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('Todos');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [loading, setLoading] = useState(false);

  // Filtros e ingreso de ventas
  const [salesSearch, setSalesSearch] = useState('');
  const [salesMethodFilter, setSalesMethodFilter] = useState('Todos');
  const [salesStatusFilter, setSalesStatusFilter] = useState('Todos');
  const [newSale, setNewSale] = useState({
    order_id: '',
    client_name: '',
    payment_method: 'Transferencia Bancaria',
    payment_status: 'Completed',
    amount: '',
    shipping_address: 'Osorno, Región de Los Lagos'
  });

  // CRUD Provider
  const [providerSearch, setProviderSearch] = useState('');
  const [providerForm, setProviderForm] = useState(EMPTY_PROVIDER);
  const [editingProviderId, setEditingProviderId] = useState(null);
  const providerFormRef = useRef(null);

  // Nuevo producto
  const [newProduct, setNewProduct] = useState({
    product_name: '',
    product_type: 'Figuras',
    franchise_id: 1,
    base_price: '',
    stock_quantity: '',
    minimum_stock: 5
  });

  // Nuevo empleado con rol (worker | admin)
  const [newEmployee, setNewEmployee] = useState({
    username: '',
    email: '',
    password: '',
    first_name: '',
    last_name: '',
    role: 'worker'
  });

  const [storeConfig, setStoreConfig] = useState({
    zone: 'Osorno, Puerto Montt y Región de Los Lagos',
    lowStockThreshold: 5
  });

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

  useEffect(() => {
    const timer = setInterval(() => {
      setOnlineSeconds(Math.floor((Date.now() - sessionStart) / 1000));
    }, 1000);
    return () => clearInterval(timer);
  }, [sessionStart]);

  const getAuthHeaders = () => {
    const t = localStorage.getItem('token');
    return t ? { Authorization: `Bearer ${t}` } : {};
  };

  const requestWithFallback = async (attempts) => {
    let lastError = null;
    for (const attempt of attempts) {
      try {
        return await axios({
          method: attempt.method,
          url: `${API_URL}${attempt.path}`,
          data: attempt.data,
          headers: getAuthHeaders()
        });
      } catch (err) {
        lastError = err;
        const status = err.response?.status;
        if (status && status !== 404 && status !== 405) {
          throw err;
        }
      }
    }
    throw lastError;
  };

  const formatCLP = (amount) =>
    new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP',
      minimumFractionDigits: 0
    }).format(Number(amount || 0));

  const normalizeStatus = (st) => {
    if (!st) return 'Preparando';
    const lower = String(st).toLowerCase();
    if (lower === 'completed' || lower === 'entregado' || lower === 'delivered') return 'Entregado';
    if (lower === 'en camino' || lower === 'shipped' || lower === 'in_transit') return 'En Camino';
    return 'Preparando';
  };

  const normalizeProduct = (row) => ({
    ...row,
    id_product: row.id_collectible ?? row.id_product ?? row.id,
    name: row.product_name ?? row.name ?? 'Producto',
    category: row.product_type ?? row.category ?? 'General',
    price: Number(row.base_price ?? row.price ?? 0),
    stock: Number(row.stock_quantity ?? row.stock ?? 0),
    minimum_stock: Number(row.minimum_stock ?? 5)
  });

  const normalizeOrder = (row, idx = 0) => ({
    ...row,
    id_order: row.id_order ?? row.id_sale ?? row.order_id ?? row.id ?? idx + 1,
    client_name:
      row.client_name ||
      [row.first_name, row.last_name].filter(Boolean).join(' ') ||
      row.username ||
      `Cliente #${row.client_id ?? row.id_client ?? idx + 1}`,
    email: row.email || '',
    address: row.shipping_address ?? row.address ?? 'Sin dirección',
    city: row.city || 'Los Lagos',
    products_summary: row.products_summary || row.product_name || `Orden #${row.id_order ?? idx + 1}`,
    products_sub: row.products_sub || row.tracking_number || 'Orden registrada',
    total: Number(row.total ?? row.total_amount ?? row.amount ?? 0),
    status: normalizeStatus(row.delivery_status ?? row.order_status ?? row.status)
  });

  const normalizeProvider = (row) => ({
    ...row,
    id_provider: row.id_provider ?? row.id_supplier ?? row.id,
    business_name: row.business_name ?? row.name ?? '',
    tax_id: row.tax_id ?? row.rut ?? '',
    email: row.email ?? '',
    phone: row.phone ?? '',
    address: row.address ?? '',
    active: row.active !== false
  });

  const fetchAllData = async () => {
    setLoading(true);
    const warnings = [];
    const headers = getAuthHeaders();

    try {
      const [ordersRes, productsRes, providersRes] = await Promise.allSettled([
        requestWithFallback([
          { method: 'GET', path: '/orders' },
          { method: 'GET', path: '/sales' }
        ]),
        requestWithFallback([
          { method: 'GET', path: '/products' },
          { method: 'GET', path: '/catalog' }
        ]),
        axios.get(`${API_URL}/providers`, { headers })
      ]);

      if (ordersRes.status === 'fulfilled') {
        setOrders(extractList(ordersRes.value.data, ['orders', 'sales']).map(normalizeOrder));
      } else {
        warnings.push(`Órdenes (${ordersRes.reason?.response?.status || 'red'})`);
      }

      if (productsRes.status === 'fulfilled') {
        setProducts(extractList(productsRes.value.data, ['products', 'catalog', 'collectibles']).map(normalizeProduct));
      } else {
        warnings.push(`Productos (${productsRes.reason?.response?.status || 'red'})`);
      }

      if (providersRes.status === 'fulfilled') {
        setProviders(extractList(providersRes.value.data, ['providers', 'suppliers']).map(normalizeProvider));
      } else {
        warnings.push(`Proveedores (${providersRes.reason?.response?.status || 'red'})`);
      }

      if (isAdmin) {
        const [empRes, payRes] = await Promise.allSettled([
          axios.get(`${API_URL}/users`, { headers }),
          axios.get(`${API_URL}/payments`, { headers })
        ]);
        if (empRes.status === 'fulfilled') {
          setEmployees(extractList(empRes.value.data, ['users', 'employees']));
        }
        if (payRes.status === 'fulfilled') {
          setPayments(extractList(payRes.value.data, ['payments']));
        }
      }

      setApiWarnings(warnings);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, [role]);

  // PRODUCTOS
  const handleCreateProduct = async (e) => {
    e.preventDefault();
    if (!isAdmin) return;
    const payload = {
      product_name: newProduct.product_name,
      name: newProduct.product_name,
      product_type: newProduct.product_type,
      category: newProduct.product_type,
      franchise_id: Number(newProduct.franchise_id) || 1,
      base_price: Number(newProduct.base_price),
      price: Number(newProduct.base_price),
      stock_quantity: Number(newProduct.stock_quantity),
      stock: Number(newProduct.stock_quantity),
      minimum_stock: Number(newProduct.minimum_stock) || 5,
      active: true
    };

    try {
      await requestWithFallback([
        { method: 'POST', path: '/products', data: payload },
        { method: 'POST', path: '/catalog', data: payload }
      ]);
      setNewProduct({
        product_name: '',
        product_type: 'Figuras',
        franchise_id: 1,
        base_price: '',
        stock_quantity: '',
        minimum_stock: 5
      });
      await fetchAllData();
      toast.success('Producto guardado en PostgreSQL');
    } catch (err) {
      toast.error(err.response?.data?.error || err.response?.data?.message || 'Error al guardar producto');
    }
  };

  const handleAdjustStock = async (prod, delta) => {
    const nextStock = Math.max(0, Number(prod.stock) + delta);
    const payload = {
      ...prod,
      product_name: prod.name,
      product_type: prod.category,
      base_price: Number(prod.price),
      stock_quantity: nextStock,
      stock: nextStock
    };

    try {
      await requestWithFallback([
        { method: 'PUT', path: `/products/${prod.id_product}/stock`, data: { stock_quantity: nextStock, stock: nextStock } },
        { method: 'PATCH', path: `/products/${prod.id_product}/stock`, data: { stock_quantity: nextStock, stock: nextStock } },
        { method: 'PUT', path: `/products/${prod.id_product}`, data: payload },
        { method: 'PUT', path: `/catalog/${prod.id_product}/stock`, data: { stock_quantity: nextStock, stock: nextStock } },
        { method: 'PUT', path: `/catalog/${prod.id_product}`, data: payload }
      ]);
      setProducts((prev) =>
        prev.map((item) => (item.id_product === prod.id_product ? { ...item, stock: nextStock } : item))
      );
      toast.success(`Stock actualizado: ${prod.name} → ${nextStock}`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error al actualizar stock');
    }
  };

  const handleDeleteProduct = async (id_product) => {
    if (!isAdmin) return;
    try {
      await requestWithFallback([
        { method: 'DELETE', path: `/products/${id_product}` },
        { method: 'DELETE', path: `/catalog/${id_product}` }
      ]);
      setProducts((prev) => prev.filter((p) => p.id_product !== id_product));
      toast.success('Producto eliminado');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error al eliminar producto');
    }
  };

  // PROVEEDORES
  const handleSaveProvider = async (e) => {
    e.preventDefault();
    if (!isAdmin) return;

    const payload = {
      business_name: providerForm.business_name,
      tax_id: providerForm.tax_id || null,
      email: providerForm.email || null,
      phone: providerForm.phone || null,
      address: providerForm.address || null,
      active: Boolean(providerForm.active)
    };

    try {
      if (editingProviderId !== null) {
        await axios.put(`${API_URL}/providers/${editingProviderId}`, payload, {
          headers: getAuthHeaders()
        });
        setEditingProviderId(null);
        setProviderForm(EMPTY_PROVIDER);
        await fetchAllData();
        toast.success('Proveedor editado y guardado');
        return;
      }

      await axios.post(`${API_URL}/providers`, payload, { headers: getAuthHeaders() });
      setProviderForm(EMPTY_PROVIDER);
      await fetchAllData();
      toast.success('Proveedor guardado');
    } catch (err) {
      toast.error(err.response?.data?.error || err.response?.data?.message || 'Error al guardar proveedor');
    }
  };

  const handleEditProvider = (sup) => {
    setEditingProviderId(sup.id_provider);
    setProviderForm({
      business_name: sup.business_name || '',
      tax_id: sup.tax_id || '',
      email: sup.email || '',
      phone: sup.phone || '',
      address: sup.address || '',
      active: sup.active !== false
    });
    setTimeout(() => {
      providerFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const handleToggleProviderStatus = async (sup) => {
    if (!isAdmin) return;
    const nextActive = !sup.active;
    const payload = {
      business_name: sup.business_name,
      tax_id: sup.tax_id || null,
      email: sup.email || null,
      phone: sup.phone || null,
      address: sup.address || null,
      active: nextActive
    };
    try {
      await axios.put(`${API_URL}/providers/${sup.id_provider}`, payload, { headers: getAuthHeaders() });
      setProviders((prev) =>
        prev.map((s) => (s.id_provider === sup.id_provider ? { ...s, active: nextActive } : s))
      );
      toast.success(`Proveedor ${nextActive ? 'activado' : 'desactivado'}`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error al cambiar estado');
    }
  };

  const handleDeleteProvider = async (sup) => {
    if (!isAdmin) return;
    try {
      await axios.delete(`${API_URL}/providers/${sup.id_provider}`, { headers: getAuthHeaders() });
      setProviders((prev) => prev.filter((s) => s.id_provider !== sup.id_provider));
      if (editingProviderId === sup.id_provider) {
        setEditingProviderId(null);
        setProviderForm(EMPTY_PROVIDER);
      }
      toast.success('Proveedor eliminado');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error al eliminar proveedor');
    }
  };

  // PEDIDOS / DESPACHOS
  const updateOrderStatus = async (order, nextStatus) => {
    const payload = {
      status: nextStatus,
      order_status: nextStatus,
      delivery_status: nextStatus
    };
    try {
      await requestWithFallback([
        { method: 'PUT', path: `/orders/${order.id_order}/status`, data: payload },
        { method: 'PUT', path: `/sales/${order.id_order}/status`, data: payload },
        { method: 'PUT', path: `/orders/${order.id_order}`, data: payload },
        { method: 'PUT', path: `/sales/${order.id_order}`, data: payload }
      ]);
      setOrders((prev) =>
        prev.map((o) => (o.id_order === order.id_order ? { ...o, status: nextStatus } : o))
      );
      if (selectedOrder?.id_order === order.id_order) {
        setSelectedOrder((prev) => ({ ...prev, status: nextStatus }));
      }
      toast.success(`Orden #${order.id_order} → ${nextStatus}`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error al actualizar despacho');
    }
  };

  const cycleOrderStatus = (order) => {
    const flow = ['Preparando', 'En Camino', 'Entregado'];
    const idx = flow.indexOf(normalizeStatus(order.status));
    updateOrderStatus(order, flow[(idx + 1) % flow.length]);
  };

  const handleExportFullCSV = () => {
    const headers = [
      'ID_Orden',
      'Cliente',
      'Correo',
      'Direccion',
      'Ciudad',
      'Productos',
      'Estado',
      'Total_CLP'
    ];
    const escapeCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csvLines = [
      headers.map(escapeCell).join(';'),
      ...filteredOrders.map((o) =>
        [
          `#${o.id_order}`,
          o.client_name,
          o.email,
          o.address,
          o.city,
          o.products_summary,
          normalizeStatus(o.status),
          Number(o.total || 0)
        ]
          .map(escapeCell)
          .join(';')
      )
    ];

    const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `despachos_guarida_austral_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(`CSV exportado (${filteredOrders.length} registros)`);
  };

  // INGRESO DE VENTAS (/api/payments y/o /api/sales)
  const handleCreateSale = async (e) => {
    e.preventDefault();
    if (!isAdmin) return;
    const numericAmount = Number(newSale.amount);
    if (!numericAmount || numericAmount <= 0) {
      toast.error('Ingresa un monto válido mayor a 0');
      return;
    }

    const payload = {
      order_id: newSale.order_id ? Number(newSale.order_id) : undefined,
      client_name: newSale.client_name || newSale.payment_method,
      payment_method: newSale.payment_method,
      payment_status: newSale.payment_status,
      status: newSale.payment_status,
      amount: numericAmount,
      total: numericAmount,
      shipping_address: newSale.shipping_address || 'Osorno, Región de Los Lagos'
    };

    try {
      await requestWithFallback([
        { method: 'POST', path: '/payments', data: payload },
        { method: 'POST', path: '/sales', data: payload }
      ]);
      setNewSale({
        order_id: '',
        client_name: '',
        payment_method: 'Transferencia Bancaria',
        payment_status: 'Completed',
        amount: '',
        shipping_address: 'Osorno, Región de Los Lagos'
      });
      await fetchAllData();
      toast.success('Venta registrada en la base de datos');
    } catch (err) {
      toast.error(err.response?.data?.error || err.response?.data?.message || 'Error al registrar venta');
    }
  };

  // PERSONAL / USUARIOS CON ROL (worker | admin)
  const handleCreateEmployee = async (e) => {
    e.preventDefault();
    if (!isAdmin) return;
    const payload = {
      username: newEmployee.username,
      email: newEmployee.email,
      password: newEmployee.password,
      first_name: newEmployee.first_name,
      last_name: newEmployee.last_name,
      role: newEmployee.role,
      active: true
    };
    try {
      await requestWithFallback([
        { method: 'POST', path: '/users/register', data: payload },
        { method: 'POST', path: '/users', data: payload }
      ]);
      setNewEmployee({
        username: '',
        email: '',
        password: '',
        first_name: '',
        last_name: '',
        role: 'worker'
      });
      await fetchAllData();
      toast.success(`Usuario registrado con rol ${payload.role}`);
    } catch (err) {
      toast.error(err.response?.data?.error || err.response?.data?.message || 'Error al registrar usuario');
    }
  };

  const handleChangeEmployeeRole = async (emp, nextRole) => {
    if (!isAdmin) return;
    try {
      await axios.put(
        `${API_URL}/users/${emp.id_employee}`,
        { role: nextRole, active: emp.active },
        { headers: getAuthHeaders() }
      );
      setEmployees((prev) =>
        prev.map((item) => (item.id_employee === emp.id_employee ? { ...item, role: nextRole } : item))
      );
      toast.success(`Rol actualizado a ${nextRole}`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error al actualizar rol');
    }
  };

  const toggleEmployeeActive = async (emp) => {
    if (!isAdmin) return;
    const nextActive = !emp.active;
    try {
      await axios.put(
        `${API_URL}/users/${emp.id_employee}`,
        { active: nextActive, role: emp.role },
        { headers: getAuthHeaders() }
      );
      setEmployees((prev) =>
        prev.map((item) => (item.id_employee === emp.id_employee ? { ...item, active: nextActive } : item))
      );
      toast.success(`Usuario ${nextActive ? 'activado' : 'desactivado'}`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Error al actualizar usuario');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user_role');
    if (onNavigate) onNavigate('landing');
  };

  // Totales y métricas
  const paymentsSum = payments.reduce((acc, p) => acc + Number(p.amount ?? p.total ?? 0), 0);
  const ordersSum = orders.reduce((acc, o) => acc + Number(o.total ?? o.amount ?? 0), 0);
  const totalSalesSum = payments.length > 0 ? paymentsSum : ordersSum;

  const preparingCount = orders.filter((o) => normalizeStatus(o.status) === 'Preparando').length;
  const inTransitCount = orders.filter((o) => normalizeStatus(o.status) === 'En Camino').length;
  const deliveredCount = orders.filter((o) => normalizeStatus(o.status) === 'Entregado').length;
  const pendingCount = preparingCount + inTransitCount;
  const lowStockProducts = products.filter((p) => Number(p.stock) <= storeConfig.lowStockThreshold);

  // Notificaciones dinámicas del sistema
  const notificationsList = [
    ...lowStockProducts.map((p) => ({
      id: `stock-${p.id_product}`,
      title: `Bajo stock: ${p.name}`,
      detail: `Quedan ${p.stock} unidades en inventory`,
      type: 'warning'
    })),
    ...orders.slice(0, 4).map((o, idx) => ({
      id: `ord-${o.id_order}-${idx}`,
      title: `Orden #${o.id_order} · ${o.client_name}`,
      detail: `Estado: ${normalizeStatus(o.status)} · ${formatCLP(o.total)}`,
      type: 'info'
    })),
    {
      id: 'session-live',
      title: 'Sesión activa en La Guarida Austral',
      detail: `Tiempo en línea: ${formatDuration(onlineSeconds)}`,
      type: 'success'
    }
  ];

  const unreadCount = notificationsList.filter((n) => !readNotifIds.includes(n.id)).length;

  // Pedidos filtrados
  const combinedQuery = `${orderSearch} ${globalSearch}`.trim().toLowerCase();
  const filteredOrders = orders.filter((o) => {
    const st = normalizeStatus(o.status);
    const matchesStatus = statusFilter === 'Todos' || st === statusFilter;
    const matchesSearch =
      !combinedQuery ||
      String(o.id_order).toLowerCase().includes(combinedQuery) ||
      (o.client_name || '').toLowerCase().includes(combinedQuery) ||
      (o.city || '').toLowerCase().includes(combinedQuery) ||
      (o.address || '').toLowerCase().includes(combinedQuery);
    return matchesStatus && matchesSearch;
  });

  // Ventas filtradas
  const baseSalesRows = payments.length > 0 ? payments : orders;
  const filteredSales = baseSalesRows.filter((row) => {
    const label = String(row.client_name ?? row.payment_method ?? '').toLowerCase();
    const orderRef = String(row.order_id ?? row.id_order ?? '').toLowerCase();
    const method = String(row.payment_method ?? row.client_name ?? '').toLowerCase();
    const st = String(row.payment_status ?? row.status ?? '').toLowerCase();

    const q = salesSearch.trim().toLowerCase();
    const matchesQ = !q || label.includes(q) || orderRef.includes(q);
    const matchesMethod =
      salesMethodFilter === 'Todos' || method.includes(salesMethodFilter.toLowerCase());
    const matchesSt =
      salesStatusFilter === 'Todos' || st.includes(salesStatusFilter.toLowerCase());

    return matchesQ && matchesMethod && matchesSt;
  });

  const filteredSalesTotal = filteredSales.reduce(
    (acc, r) => acc + Number(r.amount ?? r.total ?? 0),
    0
  );
  const maxSaleAmount = Math.max(
    1,
    ...filteredSales.map((r) => Number(r.amount ?? r.total ?? 0))
  );

  const filteredProviders = providers.filter((s) => {
    const q = providerSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      (s.business_name || '').toLowerCase().includes(q) ||
      (s.tax_id || '').toLowerCase().includes(q) ||
      (s.email || '').toLowerCase().includes(q) ||
      (s.address || '').toLowerCase().includes(q)
    );
  });

  const pageSize = 5;
  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / pageSize));
  const paginatedOrders = filteredOrders.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const navItems = [
    { id: 'resumen', label: 'Resumen', icon: LayoutGrid, show: true },
    { id: 'productos', label: 'Productos', icon: Box, show: true },
    { id: 'ventas', label: 'Ventas', icon: ShoppingCart, show: isAdmin },
    { id: 'despachos', label: 'Despachos', icon: Truck, badge: pendingCount, show: true },
    { id: 'proveedores', label: 'Proveedores', icon: Building2, show: isAdmin },
    { id: 'personal', label: 'Personal', icon: Users, show: isAdmin }
  ].filter((item) => item.show);

  const getStatusPill = (status) => {
    const st = normalizeStatus(status);
    if (st === 'Entregado') return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
    if (st === 'En Camino') return 'bg-sky-500/15 text-[#38BDF8] border-[#38BDF8]/30';
    return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
  };

  return (
    <div className="min-h-screen w-full bg-[#070B12] text-slate-100 flex font-sans">
      {/* SIDEBAR */}
      <aside className="w-64 shrink-0 bg-[#0A0F1A] border-r border-slate-800/80 hidden md:flex flex-col justify-between">
        <div className="p-5 space-y-6">
          <button
            onClick={() => setActiveNav('resumen')}
            className="flex items-center gap-2.5 text-left cursor-pointer"
          >
            <div className="flex gap-1">
              <span className="w-1 h-6 bg-[#00F2FE] rounded-full transform -skew-x-12" />
              <span className="w-1 h-6 bg-[#00F2FE] rounded-full transform -skew-x-12" />
              <span className="w-1 h-6 bg-[#00F2FE] rounded-full transform -skew-x-12" />
            </div>
            <div className="leading-none">
              <span className="block text-[9px] tracking-[0.2em] text-slate-400 uppercase">
                La Guarida
              </span>
              <span className="block text-sm font-extrabold tracking-wider text-white">
                AUSTRAL
              </span>
            </div>
          </button>

          <div>
            <span className="px-3 text-[10px] font-bold tracking-[0.18em] uppercase text-slate-500">
              {isAdmin ? 'WORKSPACE / ADMIN' : 'WORKSPACE / OPERACIÓN'}
            </span>

            <nav className="mt-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveNav(item.id);
                      setCurrentPage(1);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? 'bg-[#0E2233] text-[#00F2FE] border border-[#00F2FE]/25'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/40'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 ${active ? 'text-[#00F2FE]' : 'text-slate-500'}`} />
                      {item.label}
                    </span>
                    {typeof item.badge === 'number' && (
                      <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-slate-800 text-slate-200">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        <div className="p-4 space-y-3 border-t border-slate-800/70">
          <div className="space-y-1">
            {isAdmin && (
              <button
                onClick={() => setActiveNav('configuracion')}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium cursor-pointer ${
                  activeNav === 'configuracion'
                    ? 'bg-[#0E2233] text-[#00F2FE]'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
                }`}
              >
                <Settings className="w-4 h-4 text-slate-500" />
                Configuración
              </button>
            )}
            <button
              onClick={() => setActiveNav('ayuda')}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium cursor-pointer ${
                activeNav === 'ayuda'
                  ? 'bg-[#0E2233] text-[#00F2FE]'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
              }`}
            >
              <HelpCircle className="w-4 h-4 text-slate-500" />
              Centro de ayuda
            </button>
          </div>

          <button
            onClick={() => onNavigate && onNavigate('landing')}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#111827] hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-200 cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <ExternalLink className="w-3.5 h-3.5 text-[#00F2FE]" />
              Ver tienda pública
            </span>
            <span>→</span>
          </button>

          <div className="pt-1 flex items-center justify-between px-1 text-[10px] text-slate-600">
            <span>La Guarida Austral © 2026</span>
            <button onClick={handleLogout} className="hover:text-rose-400 cursor-pointer">
              Salir
            </button>
          </div>
        </div>
      </aside>

      {/* CONTENIDO PRINCIPAL */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-6 border-b border-slate-800/80 bg-[#070B12]/90 backdrop-blur-md flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500">Administración</span>
            <span className="text-slate-600">/</span>
            <span className="font-semibold text-white capitalize">{activeNav}</span>
          </div>

          <div className="flex items-center gap-4 relative">
            <div className="relative hidden sm:block w-72">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Buscar en tu negocio..."
                className="w-full bg-[#111726] border border-slate-800 focus:border-[#00F2FE]/50 rounded-xl pl-9 pr-10 py-1.5 text-xs text-slate-200 placeholder-slate-500 outline-none"
              />
            </div>

            {/* BOTÓN Y PANEL DE NOTIFICACIONES */}
            <div className="relative">
              <button
                onClick={() => setNotificationsOpen((prev) => !prev)}
                title="Ver notificaciones"
                className="relative p-2 rounded-xl bg-[#111726] border border-slate-800 text-slate-300 hover:text-white cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="w-2 h-2 rounded-full bg-[#00F2FE] absolute top-1.5 right-1.5" />
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-[#111726] border border-slate-700/90 rounded-2xl shadow-2xl p-4 z-50 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-xs font-bold text-white">
                      Notificaciones ({unreadCount} nuevas)
                    </span>
                    <button
                      onClick={() =>
                        setReadNotifIds(notificationsList.map((n) => n.id))
                      }
                      className="text-[11px] text-[#00F2FE] hover:underline cursor-pointer"
                    >
                      Marcar leídas
                    </button>
                  </div>

                  <div className="max-h-64 overflow-y-auto space-y-2">
                    {notificationsList.map((n) => {
                      const isRead = readNotifIds.includes(n.id);
                      return (
                        <div
                          key={n.id}
                          onClick={() =>
                            setReadNotifIds((prev) =>
                              prev.includes(n.id) ? prev : [...prev, n.id]
                            )
                          }
                          className={`p-2.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                            isRead
                              ? 'bg-[#0B101B]/60 border-slate-800/60 text-slate-400'
                              : 'bg-[#0E182B] border-[#00F2FE]/30 text-white'
                          }`}
                        >
                          <div className="font-semibold flex items-center justify-between gap-2">
                            <span className="truncate">{n.title}</span>
                            {!isRead && (
                              <span className="w-1.5 h-1.5 rounded-full bg-[#00F2FE] shrink-0" />
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">{n.detail}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2.5 pl-2 border-l border-slate-800">
              <div className="text-right leading-tight">
                <span className="block text-xs font-bold text-white">
                  {isAdmin ? 'Thomás Burdiles' : 'Operador Austral'}
                </span>
                <span className="block text-[10px] text-slate-400">
                  {isAdmin ? 'Administrador' : 'Trabajador'}
                </span>
              </div>
              <div className="w-8 h-8 rounded-full bg-[#112233] border border-[#00F2FE]/40 text-[#00F2FE] font-bold text-xs flex items-center justify-center">
                {isAdmin ? 'TB' : 'OP'}
              </div>
            </div>
          </div>
        </header>

        <main className="p-6 lg:p-8 space-y-6 w-full flex-1">
          {apiWarnings.length > 0 && (
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl px-4 py-2.5 text-xs text-amber-300 flex items-center justify-between gap-2">
              <span>API ({API_URL}): {apiWarnings.join(' · ')}</span>
              <button
                onClick={fetchAllData}
                className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-200 font-semibold cursor-pointer"
              >
                Reintentar
              </button>
            </div>
          )}

          {/* ENCABEZADO + MINI PERFIL DE TIEMPO REGISTRADO Y TIEMPO EN LÍNEA */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                {isAdmin ? 'Buenas tardes Thomas.' : 'Buenas tardes Equipo Austral.'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                Esto es lo que pasa hoy en La Guarida Austral.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* MINI PERFIL */}
              <div className="bg-[#111726] border border-slate-800/90 rounded-2xl px-4 py-2.5 flex items-center gap-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-[#0E2233] border border-[#00F2FE]/40 text-[#00F2FE] font-extrabold text-xs flex items-center justify-center">
                    {isAdmin ? 'TB' : 'OP'}
                  </div>
                  <div className="leading-tight">
                    <div className="text-xs font-bold text-white flex items-center gap-1.5">
                      <span>{isAdmin ? 'Thomás Burdiles' : 'Operador Austral'}</span>
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-400">
                        <Radio className="w-2.5 h-2.5" />
                        En línea
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 flex items-center gap-3 mt-0.5">
                      <span className="inline-flex items-center gap-1">
                        <CalendarClock className="w-3 h-3 text-[#00F2FE]" />
                        Reg: 26 nov, 2026
                      </span>
                      <span className="font-semibold text-[#00F2FE]">
                        Online: {formatDuration(onlineSeconds)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <button
                onClick={fetchAllData}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#111726] border border-slate-800 text-xs font-semibold text-slate-200 hover:border-slate-700 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-[#00F2FE] ${loading ? 'animate-spin' : ''}`} />
                <span>Sincronizar BD</span>
              </button>
            </div>
          </div>

          {/* 4 KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-[#111726] border border-slate-800/90 rounded-2xl p-5 flex flex-col justify-between min-h-[132px]">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>{isAdmin ? 'Ventas Registradas' : 'Pedidos Entregados'}</span>
                <DollarSign className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-white my-2">
                {isAdmin ? formatCLP(totalSalesSum) : deliveredCount}
              </div>
              <div className="text-[11px] text-slate-400">PostgreSQL · guarida_austral</div>
            </div>

            <div className="bg-[#111726] border border-slate-800/90 rounded-2xl p-5 flex flex-col justify-between min-h-[132px]">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Pedidos Pendientes</span>
                <Clock className="w-4 h-4 text-[#00F2FE]" />
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-white my-2">
                {String(pendingCount).padStart(2, '0')}
              </div>
              <div className="text-[11px] flex items-center gap-2">
                <span className="text-[#00F2FE] font-semibold">{preparingCount} por preparar</span>
                <span className="text-slate-400">{inTransitCount} en camino</span>
              </div>
            </div>

            <div className="bg-[#111726] border border-slate-800/90 rounded-2xl p-5 flex flex-col justify-between min-h-[132px]">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Bajo Stock (inventory)</span>
                <AlertTriangle className="w-4 h-4 text-rose-400" />
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-white my-2">
                {String(lowStockProducts.length).padStart(2, '0')}
              </div>
              <div className="text-[11px] text-rose-400">
                ≤ {storeConfig.lowStockThreshold} unidades disponibles
              </div>
            </div>

            <div className="bg-[#111726] border border-slate-800/90 rounded-2xl p-5 flex flex-col justify-between min-h-[132px]">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Proveedores Activos</span>
                <Building2 className="w-4 h-4 text-sky-400" />
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-white my-2">
                {providers.filter((p) => p.active).length}
              </div>
              <div className="text-[11px] text-slate-400">Tabla provider</div>
            </div>
          </div>

          {/* RESUMEN / DESPACHOS */}
          {(activeNav === 'resumen' || activeNav === 'despachos') && (
            <section className="bg-[#111726] border border-slate-800/90 rounded-2xl overflow-hidden">
              <div className="p-5 sm:p-6 border-b border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-white">Control de Despachos</h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Sincronizado con customer_order y delivery.
                  </p>
                </div>

                <button
                  onClick={handleExportFullCSV}
                  className="self-start sm:self-auto inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#182136] hover:bg-slate-800 border border-slate-700/80 text-xs font-semibold text-slate-200 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#00F2FE]" />
                  Exportar CSV ({filteredOrders.length})
                </button>
              </div>

              <div className="px-5 sm:px-6 py-4 border-b border-slate-800/60 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    { key: 'Todos', count: orders.length },
                    { key: 'Preparando', count: preparingCount },
                    { key: 'En Camino', count: inTransitCount },
                    { key: 'Entregado', count: deliveredCount }
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      onClick={() => {
                        setStatusFilter(tab.key);
                        setCurrentPage(1);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                        statusFilter === tab.key
                          ? 'bg-[#00F2FE] text-[#070B12]'
                          : 'bg-[#0B101B] text-slate-400 hover:text-white border border-slate-800/80'
                      }`}
                    >
                      <span>{tab.key}</span>
                      <span className="text-[10px] opacity-75">{tab.count}</span>
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative flex-1 sm:w-64">
                    <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={orderSearch}
                      onChange={(e) => {
                        setOrderSearch(e.target.value);
                        setCurrentPage(1);
                      }}
                      placeholder="Buscar pedido..."
                      className="w-full bg-[#0B101B] border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-200 outline-none"
                    />
                  </div>
                  <button
                    onClick={() => {
                      setStatusFilter('Todos');
                      setOrderSearch('');
                      setGlobalSearch('');
                    }}
                    className="p-2 rounded-xl bg-[#0B101B] border border-slate-800 text-slate-400 hover:text-white cursor-pointer"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#0C121E] text-slate-500 uppercase tracking-wider border-b border-slate-800/80">
                    <tr>
                      <th className="py-3.5 px-5">ID Orden</th>
                      <th className="py-3.5 px-5">Cliente</th>
                      <th className="py-3.5 px-5">Dirección</th>
                      <th className="py-3.5 px-5">Productos</th>
                      <th className="py-3.5 px-5">Total</th>
                      <th className="py-3.5 px-5">Estado</th>
                      <th className="py-3.5 px-5 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {paginatedOrders.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-slate-500">
                          No hay pedidos disponibles.
                        </td>
                      </tr>
                    ) : (
                      paginatedOrders.map((order, idx) => {
                        const st = normalizeStatus(order.status);
                        return (
                          <tr key={`${order.id_order}-${idx}`} className="hover:bg-[#161F33]/60">
                            <td className="py-4 px-5 font-bold text-[#00F2FE]">#{order.id_order}</td>
                            <td className="py-4 px-5 font-semibold text-white">{order.client_name}</td>
                            <td className="py-4 px-5 text-slate-300">{order.address}</td>
                            <td className="py-4 px-5 text-slate-300">{order.products_summary}</td>
                            <td className="py-4 px-5 font-bold text-white">{formatCLP(order.total)}</td>
                            <td className="py-4 px-5">
                              <span
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${getStatusPill(
                                  st
                                )}`}
                              >
                                <span className="w-1.5 h-1.5 rounded-full bg-current" />
                                {st}
                              </span>
                            </td>
                            <td className="py-4 px-5 text-right whitespace-nowrap space-x-1.5">
                              <button
                                onClick={() => setSelectedOrder(order)}
                                className="p-2 rounded-lg bg-[#0B101B] hover:bg-slate-800 text-slate-300 border border-slate-800 cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => cycleOrderStatus(order)}
                                className="p-2 rounded-lg bg-[#00F2FE]/15 hover:bg-[#00F2FE] text-[#00F2FE] hover:text-[#070B12] border border-[#00F2FE]/30 cursor-pointer"
                              >
                                <Truck className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => setSelectedOrder(order)}
                                className="p-2 rounded-lg bg-[#0B101B] hover:bg-slate-800 text-slate-400 border border-slate-800 cursor-pointer"
                              >
                                <MoreHorizontal className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <div className="px-5 sm:px-6 py-4 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
                <span>
                  Mostrando {filteredOrders.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}–
                  {Math.min(currentPage * pageSize, filteredOrders.length)} de {filteredOrders.length} pedidos
                </span>
                <div className="flex items-center gap-1">
                  <button
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="p-1.5 rounded-lg bg-[#0B101B] border border-slate-800 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`w-7 h-7 rounded-lg font-bold cursor-pointer ${
                        currentPage === page
                          ? 'bg-[#00F2FE] text-[#070B12]'
                          : 'bg-[#0B101B] text-slate-400 border border-slate-800'
                      }`}
                    >
                      {page}
                    </button>
                  ))}
                  <button
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="p-1.5 rounded-lg bg-[#0B101B] border border-slate-800 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* PRODUCTOS */}
          {activeNav === 'productos' && (
            <section className="space-y-5">
              {isAdmin && (
                <form
                  onSubmit={handleCreateProduct}
                  className="bg-[#111726] border border-slate-800 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-6 gap-3 items-end"
                >
                  <div className="sm:col-span-2 space-y-1">
                    <label className="text-[11px] text-slate-400">Nombre (product_name)</label>
                    <input
                      type="text"
                      required
                      value={newProduct.product_name}
                      onChange={(e) => setNewProduct({ ...newProduct, product_name: e.target.value })}
                      placeholder="Ej. Figura Gojo Satoru"
                      className="w-full bg-[#0B101B] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-slate-400">Tipo (product_type)</label>
                    <input
                      type="text"
                      required
                      value={newProduct.product_type}
                      onChange={(e) => setNewProduct({ ...newProduct, product_type: e.target.value })}
                      className="w-full bg-[#0B101B] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-slate-400">Precio base (base_price)</label>
                    <input
                      type="number"
                      required
                      value={newProduct.base_price}
                      onChange={(e) => setNewProduct({ ...newProduct, base_price: e.target.value })}
                      placeholder="29990"
                      className="w-full bg-[#0B101B] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-slate-400">Stock (stock_quantity)</label>
                    <input
                      type="number"
                      required
                      value={newProduct.stock_quantity}
                      onChange={(e) => setNewProduct({ ...newProduct, stock_quantity: e.target.value })}
                      placeholder="10"
                      className="w-full bg-[#0B101B] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="py-2 px-4 rounded-xl bg-[#00F2FE] text-[#070B12] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Guardar
                  </button>
                </form>
              )}

              <div className="bg-[#111726] border border-slate-800 rounded-2xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#0C121E] text-slate-500 uppercase border-b border-slate-800">
                    <tr>
                      <th className="py-3.5 px-5">Producto</th>
                      <th className="py-3.5 px-5">Tipo</th>
                      {isAdmin && <th className="py-3.5 px-5">Precio Base</th>}
                      <th className="py-3.5 px-5">Stock (inventory)</th>
                      {isAdmin && <th className="py-3.5 px-5 text-right">Eliminar</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {products.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-slate-500">
                          No se recibieron productos desde el servidor.
                        </td>
                      </tr>
                    ) : (
                      products.map((prod) => (
                        <tr key={prod.id_product} className="hover:bg-[#161F33]/50">
                          <td className="py-3.5 px-5 font-semibold text-white">{prod.name}</td>
                          <td className="py-3.5 px-5 text-slate-400">{prod.category}</td>
                          {isAdmin && <td className="py-3.5 px-5 font-bold text-white">{formatCLP(prod.price)}</td>}
                          <td className="py-3.5 px-5">
                            <div className="inline-flex items-center gap-2">
                              <button
                                onClick={() => handleAdjustStock(prod, -1)}
                                className="w-6 h-6 rounded bg-[#0B101B] border border-slate-700 flex items-center justify-center cursor-pointer"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                  Number(prod.stock) <= storeConfig.lowStockThreshold
                                    ? 'bg-rose-500/15 text-rose-400'
                                    : 'bg-emerald-500/15 text-emerald-400'
                                }`}
                              >
                                {prod.stock} unid.
                              </span>
                              <button
                                onClick={() => handleAdjustStock(prod, 1)}
                                className="w-6 h-6 rounded bg-[#0B101B] border border-slate-700 flex items-center justify-center cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          </td>
                          {isAdmin && (
                            <td className="py-3.5 px-5 text-right">
                              <button
                                onClick={() => handleDeleteProduct(prod.id_product)}
                                className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          )}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* CRUD PROVEEDORES */}
          {activeNav === 'proveedores' && isAdmin && (
            <section ref={providerFormRef} className="space-y-6">
              <form
                onSubmit={handleSaveProvider}
                className={`bg-[#111726] border rounded-2xl p-5 sm:p-6 space-y-4 transition-colors ${
                  editingProviderId !== null ? 'border-[#00F2FE]' : 'border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div>
                    <h2 className="text-base font-bold text-white">
                      {editingProviderId !== null
                        ? `Editando Proveedor #${editingProviderId}`
                        : 'Nuevo Proveedor (provider)'}
                    </h2>
                    <p className="text-xs text-slate-400">
                      Crea o edita registros en la tabla provider de PostgreSQL.
                    </p>
                  </div>
                  {editingProviderId !== null && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingProviderId(null);
                        setProviderForm(EMPTY_PROVIDER);
                      }}
                      className="text-xs text-slate-400 hover:text-white underline cursor-pointer"
                    >
                      Cancelar edición
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] text-slate-400">Razón Social *</label>
                    <input
                      type="text"
                      required
                      value={providerForm.business_name}
                      onChange={(e) => setProviderForm({ ...providerForm, business_name: e.target.value })}
                      placeholder="Distribuidora Sur SpA"
                      className="w-full bg-[#0B101B] border border-slate-800 focus:border-[#00F2FE] rounded-xl px-3 py-2 text-xs text-white outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-slate-400">RUT (tax_id)</label>
                    <input
                      type="text"
                      value={providerForm.tax_id}
                      onChange={(e) => setProviderForm({ ...providerForm, tax_id: e.target.value })}
                      placeholder="77.123.456-7"
                      className="w-full bg-[#0B101B] border border-slate-800 focus:border-[#00F2FE] rounded-xl px-3 py-2 text-xs text-white outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-slate-400">Correo</label>
                    <input
                      type="email"
                      value={providerForm.email}
                      onChange={(e) => setProviderForm({ ...providerForm, email: e.target.value })}
                      placeholder="contacto@proveedor.cl"
                      className="w-full bg-[#0B101B] border border-slate-800 focus:border-[#00F2FE] rounded-xl px-3 py-2 text-xs text-white outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-slate-400">Teléfono</label>
                    <input
                      type="text"
                      value={providerForm.phone}
                      onChange={(e) => setProviderForm({ ...providerForm, phone: e.target.value })}
                      placeholder="+56 9 1234 5678"
                      className="w-full bg-[#0B101B] border border-slate-800 focus:border-[#00F2FE] rounded-xl px-3 py-2 text-xs text-white outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-slate-400">Dirección</label>
                    <input
                      type="text"
                      value={providerForm.address}
                      onChange={(e) => setProviderForm({ ...providerForm, address: e.target.value })}
                      placeholder="Osorno / Puerto Montt"
                      className="w-full bg-[#0B101B] border border-slate-800 focus:border-[#00F2FE] rounded-xl px-3 py-2 text-xs text-white outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(providerForm.active)}
                      onChange={(e) => setProviderForm({ ...providerForm, active: e.target.checked })}
                      className="accent-[#00F2FE]"
                    />
                    Activo
                  </label>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#00F2FE] text-[#070B12] font-bold text-xs cursor-pointer"
                  >
                    {editingProviderId !== null ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                    {editingProviderId !== null ? 'Guardar cambios' : 'Agregar proveedor'}
                  </button>
                </div>
              </form>

              <div className="bg-[#111726] border border-slate-800 rounded-2xl overflow-hidden">
                <div className="p-5 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h3 className="text-base font-bold text-white">Proveedores ({filteredProviders.length})</h3>
                  <div className="relative w-full sm:w-64">
                    <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={providerSearch}
                      onChange={(e) => setProviderSearch(e.target.value)}
                      placeholder="Buscar proveedor..."
                      className="w-full bg-[#0B101B] border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-200 outline-none"
                    />
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#0C121E] text-slate-500 uppercase border-b border-slate-800">
                      <tr>
                        <th className="py-3.5 px-5">Razón Social</th>
                        <th className="py-3.5 px-5">RUT</th>
                        <th className="py-3.5 px-5">Contacto</th>
                        <th className="py-3.5 px-5">Dirección</th>
                        <th className="py-3.5 px-5">Estado</th>
                        <th className="py-3.5 px-5 text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {filteredProviders.map((sup) => (
                        <tr key={sup.id_provider} className="hover:bg-[#161F33]/50">
                          <td className="py-4 px-5 font-bold text-white">{sup.business_name}</td>
                          <td className="py-4 px-5 text-slate-400">{sup.tax_id || '—'}</td>
                          <td className="py-4 px-5 space-y-0.5">
                            {sup.email && (
                              <div className="text-slate-300 flex items-center gap-1">
                                <Mail className="w-3 h-3 text-[#00F2FE]" />
                                {sup.email}
                              </div>
                            )}
                            {sup.phone && (
                              <div className="text-slate-400 flex items-center gap-1">
                                <Phone className="w-3 h-3" />
                                {sup.phone}
                              </div>
                            )}
                          </td>
                          <td className="py-4 px-5 text-slate-300">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-[#00F2FE]" />
                              {sup.address || '—'}
                            </span>
                          </td>
                          <td className="py-4 px-5">
                            <button
                              onClick={() => handleToggleProviderStatus(sup)}
                              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                                sup.active
                                  ? 'bg-emerald-500/15 text-emerald-400'
                                  : 'bg-rose-500/15 text-rose-400'
                              }`}
                            >
                              {sup.active ? 'Activo' : 'Inactivo'}
                            </button>
                          </td>
                          <td className="py-4 px-5 text-right whitespace-nowrap space-x-1.5">
                            <button
                              onClick={() => handleEditProvider(sup)}
                              title="Editar proveedor"
                              className="p-2 rounded-lg bg-[#0B101B] hover:bg-slate-800 text-[#00F2FE] border border-slate-800 cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteProvider(sup)}
                              title="Eliminar proveedor"
                              className="p-2 rounded-lg bg-[#0B101B] hover:bg-rose-500/20 text-rose-400 border border-slate-800 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {/* VENTAS: INGRESO + FILTROS + GRÁFICO + TABLA */}
          {activeNav === 'ventas' && isAdmin && (
            <section className="space-y-6">
              {/* Formulario Ingresar Venta */}
              <form
                onSubmit={handleCreateSale}
                className="bg-[#111726] border border-slate-800 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end"
              >
                <div className="space-y-1">
                  <label className="text-[11px] text-slate-400">N° Orden (opcional)</label>
                  <input
                    type="number"
                    value={newSale.order_id}
                    onChange={(e) => setNewSale({ ...newSale, order_id: e.target.value })}
                    placeholder="Ej. 18"
                    className="w-full bg-[#0B101B] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-slate-400">Cliente / Referencia</label>
                  <input
                    type="text"
                    required
                    value={newSale.client_name}
                    onChange={(e) => setNewSale({ ...newSale, client_name: e.target.value })}
                    placeholder="Ej. Venta Mostrador Osorno"
                    className="w-full bg-[#0B101B] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-slate-400">Medio de pago</label>
                  <select
                    value={newSale.payment_method}
                    onChange={(e) => setNewSale({ ...newSale, payment_method: e.target.value })}
                    className="w-full bg-[#0B101B] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none"
                  >
                    <option value="Transferencia Bancaria">Transferencia Bancaria</option>
                    <option value="Tarjeta de Crédito">Tarjeta de Crédito</option>
                    <option value="Efectivo / Retiro en Sucursal">Efectivo / Retiro en Sucursal</option>
                    <option value="Webpay Plus">Webpay Plus</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-slate-400">Estado</label>
                  <select
                    value={newSale.payment_status}
                    onChange={(e) => setNewSale({ ...newSale, payment_status: e.target.value })}
                    className="w-full bg-[#0B101B] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none"
                  >
                    <option value="Completed">Completed</option>
                    <option value="Pending">Pending</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-slate-400">Monto CLP *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={newSale.amount}
                    onChange={(e) => setNewSale({ ...newSale, amount: e.target.value })}
                    placeholder="29990"
                    className="w-full bg-[#0B101B] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="py-2 px-4 rounded-xl bg-[#00F2FE] text-[#070B12] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Ingresar venta
                </button>
              </form>

              {/* Filtros */}
              <div className="bg-[#111726] border border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative w-60">
                    <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={salesSearch}
                      onChange={(e) => setSalesSearch(e.target.value)}
                      placeholder="Filtrar por orden o cliente..."
                      className="w-full bg-[#0B101B] border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white outline-none"
                    />
                  </div>

                  <select
                    value={salesMethodFilter}
                    onChange={(e) => setSalesMethodFilter(e.target.value)}
                    className="bg-[#0B101B] border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-200 outline-none"
                  >
                    <option value="Todos">Todos los medios</option>
                    <option value="Transferencia">Transferencia</option>
                    <option value="Tarjeta">Tarjeta</option>
                    <option value="Efectivo">Efectivo</option>
                    <option value="Webpay">Webpay</option>
                  </select>

                  <select
                    value={salesStatusFilter}
                    onChange={(e) => setSalesStatusFilter(e.target.value)}
                    className="bg-[#0B101B] border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-200 outline-none"
                  >
                    <option value="Todos">Todos los estados</option>
                    <option value="Completed">Completed</option>
                    <option value="Pending">Pending</option>
                  </select>
                </div>

                <div className="text-xs font-bold text-emerald-400">
                  Total filtrado ({filteredSales.length}): {formatCLP(filteredSalesTotal)}
                </div>
              </div>

              {/* Gráfico de Barras de Ventas */}
              <div className="bg-[#111726] border border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-[#00F2FE]" />
                    <h3 className="text-sm font-bold text-white">Gráfico de Ventas Registradas</h3>
                  </div>
                  <span className="text-[11px] text-slate-400">Escala proporcional en CLP</span>
                </div>

                {filteredSales.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-500">
                    No hay ventas para graficar con este filtro.
                  </div>
                ) : (
                  <div className="h-48 flex items-end gap-3 overflow-x-auto pt-4 pb-2 px-1">
                    {filteredSales.map((row, idx) => {
                      const val = Number(row.amount ?? row.total ?? 0);
                      const heightPct = Math.max(10, Math.round((val / maxSaleAmount) * 100));
                      return (
                        <div
                          key={`bar-${idx}`}
                          className="min-w-[68px] flex-1 flex flex-col items-center gap-1.5 group"
                        >
                          <span className="text-[10px] font-bold text-slate-300">
                            {formatCLP(val)}
                          </span>
                          <div className="w-full h-32 bg-[#0B101B] rounded-xl flex items-end p-1 border border-slate-800/80">
                            <div
                              style={{ height: `${heightPct}%` }}
                              className="w-full rounded-lg bg-gradient-to-t from-[#00F2FE] to-[#38BDF8] group-hover:opacity-90 transition-all"
                            />
                          </div>
                          <span className="text-[10px] font-semibold text-[#00F2FE] truncate max-w-full">
                            #{row.order_id ?? row.id_order ?? idx + 1}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Tabla de Ventas */}
              <div className="bg-[#111726] border border-slate-800 rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#0C121E] text-slate-500 uppercase border-b border-slate-800">
                      <tr>
                        <th className="py-3.5 px-5">Orden</th>
                        <th className="py-3.5 px-5">Cliente / Método</th>
                        <th className="py-3.5 px-5">Monto</th>
                        <th className="py-3.5 px-5">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {filteredSales.map((row, idx) => (
                        <tr key={`sale-row-${idx}`} className="hover:bg-[#161F33]/50">
                          <td className="py-3.5 px-5 font-bold text-[#00F2FE]">
                            #{row.order_id ?? row.id_order ?? idx + 1}
                          </td>
                          <td className="py-3.5 px-5 font-semibold text-white">
                            {row.client_name ?? row.payment_method ?? 'Orden'}
                          </td>
                          <td className="py-3.5 px-5 font-bold text-white">
                            {formatCLP(row.amount ?? row.total)}
                          </td>
                          <td className="py-3.5 px-5 text-slate-300">
                            {row.payment_status ?? normalizeStatus(row.status)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {/* PERSONAL CON ASIGNACIÓN DE ROL (worker | admin) */}
          {activeNav === 'personal' && isAdmin && (
            <section className="space-y-5">
              <form
                onSubmit={handleCreateEmployee}
                className="bg-[#111726] border border-slate-800 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3 items-end"
              >
                <input
                  type="text"
                  required
                  value={newEmployee.username}
                  onChange={(e) => setNewEmployee({ ...newEmployee, username: e.target.value })}
                  placeholder="username"
                  className="bg-[#0B101B] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
                <input
                  type="text"
                  required
                  value={newEmployee.first_name}
                  onChange={(e) => setNewEmployee({ ...newEmployee, first_name: e.target.value })}
                  placeholder="Nombre"
                  className="bg-[#0B101B] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
                <input
                  type="text"
                  required
                  value={newEmployee.last_name}
                  onChange={(e) => setNewEmployee({ ...newEmployee, last_name: e.target.value })}
                  placeholder="Apellido"
                  className="bg-[#0B101B] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
                <input
                  type="email"
                  required
                  value={newEmployee.email}
                  onChange={(e) => setNewEmployee({ ...newEmployee, email: e.target.value })}
                  placeholder="correo@laguaridaaustral.cl"
                  className="bg-[#0B101B] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
                <input
                  type="password"
                  required
                  value={newEmployee.password}
                  onChange={(e) => setNewEmployee({ ...newEmployee, password: e.target.value })}
                  placeholder="Contraseña"
                  className="bg-[#0B101B] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
                <select
                  value={newEmployee.role}
                  onChange={(e) => setNewEmployee({ ...newEmployee, role: e.target.value })}
                  className="bg-[#0B101B] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none"
                >
                  <option value="worker">Trabajador (worker)</option>
                  <option value="admin">Admin (admin)</option>
                </select>
                <button
                  type="submit"
                  className="py-2 px-4 rounded-xl bg-[#00F2FE] text-[#070B12] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  Agregar
                </button>
              </form>

              <div className="bg-[#111726] border border-slate-800 rounded-2xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#0C121E] text-slate-500 uppercase border-b border-slate-800">
                    <tr>
                      <th className="py-3.5 px-5">ID</th>
                      <th className="py-3.5 px-5">Empleado</th>
                      <th className="py-3.5 px-5">Correo</th>
                      <th className="py-3.5 px-5">Rol</th>
                      <th className="py-3.5 px-5">Estado</th>
                      <th className="py-3.5 px-5 text-right">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {employees.map((emp) => (
                      <tr key={emp.id_employee}>
                        <td className="py-3.5 px-5 text-slate-400">#{emp.id_employee}</td>
                        <td className="py-3.5 px-5 font-semibold text-white">
                          {[emp.first_name, emp.last_name].filter(Boolean).join(' ') || emp.username}
                        </td>
                        <td className="py-3.5 px-5 text-slate-300">{emp.email}</td>
                        <td className="py-3.5 px-5">
                          <select
                            value={emp.role || 'worker'}
                            onChange={(e) => handleChangeEmployeeRole(emp, e.target.value)}
                            className="bg-[#0B101B] border border-slate-700 rounded-lg px-2.5 py-1 text-xs font-semibold text-[#00F2FE] outline-none"
                          >
                            <option value="worker">worker</option>
                            <option value="admin">admin</option>
                          </select>
                        </td>
                        <td className="py-3.5 px-5">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                              emp.active ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
                            }`}
                          >
                            {emp.active ? 'Activo' : 'Inactivo'}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          <button
                            onClick={() => toggleEmployeeActive(emp)}
                            className="px-3 py-1 rounded-lg bg-[#0B101B] border border-slate-700 text-slate-200 cursor-pointer"
                          >
                            {emp.active ? 'Desactivar' : 'Activar'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* CONFIGURACIÓN Y AYUDA */}
          {activeNav === 'configuracion' && isAdmin && (
            <section className="bg-[#111726] border border-slate-800 rounded-2xl p-6 max-w-2xl space-y-4">
              <h2 className="text-lg font-bold text-white">Configuración</h2>
              <div className="space-y-1">
                <label className="text-xs text-slate-400">Zona de cobertura</label>
                <input
                  type="text"
                  value={storeConfig.zone}
                  onChange={(e) => setStoreConfig({ ...storeConfig, zone: e.target.value })}
                  className="w-full bg-[#0B101B] border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-slate-400">Umbral de stock bajo (minimum_stock)</label>
                <input
                  type="number"
                  value={storeConfig.lowStockThreshold}
                  onChange={(e) => setStoreConfig({ ...storeConfig, lowStockThreshold: Number(e.target.value) })}
                  className="w-full bg-[#0B101B] border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white"
                />
              </div>
              <button
                onClick={() => toast.success('Configuración aplicada')}
                className="px-4 py-2 rounded-xl bg-[#00F2FE] text-[#070B12] font-bold text-xs cursor-pointer"
              >
                Guardar
              </button>
            </section>
          )}

          {activeNav === 'ayuda' && (
            <section className="bg-[#111726] border border-slate-800 rounded-2xl p-6">
              <h2 className="text-lg font-bold text-white">Centro de ayuda · La Guarida Austral</h2>
              <p className="text-xs text-slate-400 mt-1">
                Operaciones en Osorno y Puerto Montt · Base de datos PostgreSQL (`guarida_austral`).
              </p>
            </section>
          )}
        </main>
      </div>

      {/* MODAL DETALLE */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#111726] border border-slate-700 rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <span className="text-[11px] font-bold text-[#00F2FE]">#{selectedOrder.id_order}</span>
                <h3 className="text-base font-extrabold text-white">{selectedOrder.client_name}</h3>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs space-y-1 bg-[#0B101B] p-3.5 rounded-xl border border-slate-800">
              <div className="text-slate-300">
                <strong className="text-slate-500">Dirección:</strong> {selectedOrder.address}
              </div>
              <div className="text-slate-300">
                <strong className="text-slate-500">Productos:</strong> {selectedOrder.products_summary}
              </div>
              {isAdmin && (
                <div className="text-white font-bold pt-1">Total: {formatCLP(selectedOrder.total)}</div>
              )}
            </div>

            <div className="flex items-center gap-2">
              {['Preparando', 'En Camino', 'Entregado'].map((st) => (
                <button
                  key={st}
                  onClick={() => updateOrderStatus(selectedOrder, st)}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                    normalizeStatus(selectedOrder.status) === st
                      ? 'bg-[#00F2FE] text-[#070B12]'
                      : 'bg-[#0B101B] text-slate-400 border border-slate-800'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}