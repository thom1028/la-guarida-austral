import React, { useState, useEffect } from 'react';
import axios from 'axios';
import toast, { Toaster } from 'react-hot-toast';
import {
  Search,
  ShoppingCart,
  Sparkles,
  Plus,
  Heart,
  Truck,
  ShieldCheck,
  HelpCircle,
  ArrowRight,
  SlidersHorizontal,
  Sun,
  Moon,
  LogOut,
  User,
  LayoutDashboard
} from 'lucide-react';

import Login from './components/Login';
import ClientDashboard from './components/ClientDashboard';
import AdminDashboard from './components/AdminDashboard';

const INITIAL_PRODUCTS = [
  {
    id_product: 1,
    name: 'Figura Roronoa Zoro',
    category: 'Figuras',
    franchise: 'ONE PIECE · FIGURAS',
    price: 29990,
    stock: 6,
    image_url: 'https://images.unsplash.com/photo-1608889175123-8ee362201f81?auto=format&fit=crop&w=600&q=80',
    ai_reason: '98% Match con tu colección'
  },
  {
    id_product: 2,
    name: 'The Legend of Zelda: Tears of the Kingdom',
    category: 'Videojuegos',
    franchise: 'NINTENDO SWITCH · VIDEOJUEGOS',
    price: 59990,
    stock: 12,
    image_url: 'https://images.unsplash.com/photo-1612036782180-6f0b6cd846fe?auto=format&fit=crop&w=600&q=80',
    ai_reason: 'Popular en Los Lagos'
  },
  {
    id_product: 3,
    name: 'Funko Pop! Darth Vader',
    category: 'Figuras',
    franchise: 'STAR WARS · COLECCIONABLES',
    price: 19990,
    stock: 8,
    image_url: 'https://images.unsplash.com/photo-1608889476561-6242cfdbf622?auto=format&fit=crop&w=600&q=80',
    ai_reason: 'Ideal para tu vitrina'
  },
  {
    id_product: 4,
    name: 'DualSense · Midnight Black',
    category: 'Accesorios',
    franchise: 'PLAYSTATION 5 · ACCESORIOS',
    price: 69990,
    stock: 5,
    image_url: 'https://images.unsplash.com/photo-1606144042614-b2417e99c4e3?auto=format&fit=crop&w=600&q=80',
    ai_reason: 'Complemento recomendado'
  },
  {
    id_product: 5,
    name: 'Pokémon · Elite Trainer Box',
    category: 'TCG & cartas',
    franchise: 'POKÉMON TCG · CARTAS',
    price: 49990,
    stock: 4,
    image_url: 'https://images.unsplash.com/photo-1613771404784-3a5686aa2be3?auto=format&fit=crop&w=600&q=80',
    ai_reason: 'Para tu colección TCG'
  },
  {
    id_product: 6,
    name: 'Figura Goku Super Saiyan',
    category: 'Figuras',
    franchise: 'DRAGON BALL · FIGURAS',
    price: 34990,
    stock: 7,
    image_url: 'https://images.unsplash.com/photo-1581833971358-2c8b550f87b3?auto=format&fit=crop&w=600&q=80',
    ai_reason: '95% Match con tu colección'
  },
  {
    id_product: 7,
    name: 'Hollow Knight · Edición física',
    category: 'Videojuegos',
    franchise: 'NINTENDO SWITCH · VIDEOJUEGOS',
    price: 32990,
    stock: 9,
    image_url: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=600&q=80',
    ai_reason: 'Si te gustó Zelda, te encantará'
  },
  {
    id_product: 8,
    name: 'Kirby · Plush 20 cm',
    category: 'Accesorios',
    franchise: 'NINTENDO · COLECCIONABLES',
    price: 24990,
    stock: 11,
    image_url: 'https://images.unsplash.com/photo-1559715541-5daf8a0296d0?auto=format&fit=crop&w=600&q=80',
    ai_reason: 'Tendencia esta semana'
  }
];

const CATEGORIES = ['Todo', 'Videojuegos', 'Figuras', 'TCG & cartas', 'Accesorios'];

export default function App() {
  const [activeView, setActiveView] = useState('landing');
  const [darkMode, setDarkMode] = useState(true);
  const [token, setToken] = useState(() => localStorage.getItem('token') || '');
  const [userRole, setUserRole] = useState(() => localStorage.getItem('user_role') || '');

  const [products, setProducts] = useState(INITIAL_PRODUCTS);
  const [selectedCategory, setSelectedCategory] = useState('Todo');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('featured');
  const [cart, setCart] = useState(() => {
    const saved = localStorage.getItem('guarida_cart');
    return saved ? JSON.parse(saved) : [];
  });

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await axios.get(`${API_URL}/catalog`);
        if (Array.isArray(res.data) && res.data.length > 0) {
          setProducts(res.data);
        }
      } catch {
        // Mantiene INITIAL_PRODUCTS como respaldo
      }
    };
    fetchProducts();
  }, []);

  const formatCLP = (amount) =>
    new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP',
      minimumFractionDigits: 0
    }).format(amount);

  const handleNavigate = (nextView) => {
    const currentToken = localStorage.getItem('token') || '';
    const currentRole = localStorage.getItem('user_role') || '';
    setToken(currentToken);
    setUserRole(currentRole);
    setActiveView(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user_role');
    setToken('');
    setUserRole('');
    setActiveView('landing');
    toast.success('Sesión cerrada correctamente');
  };

  const handleAddToCart = (product) => {
    const updated = [...cart];
    const index = updated.findIndex((i) => i.id_product === product.id_product);
    if (index >= 0) {
      updated[index].quantity += 1;
    } else {
      updated.push({ ...product, quantity: 1 });
    }
    setCart(updated);
    localStorage.setItem('guarida_cart', JSON.stringify(updated));
    toast.success(`${product.name} agregado al carrito`);
  };

  const scrollToSection = (id) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const filteredProducts = products
    .filter((item) => {
      const matchesCat =
        selectedCategory === 'Todo' ||
        item.category?.toLowerCase() === selectedCategory.toLowerCase();
      const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCat && matchesSearch;
    })
    .sort((a, b) => {
      if (sortBy === 'price-asc') return a.price - b.price;
      if (sortBy === 'price-desc') return b.price - a.price;
      return 0;
    });

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  if (activeView === 'login') {
    return (
      <>
        <Toaster position="top-right" />
        <Login onNavigate={handleNavigate} />
      </>
    );
  }

  if (activeView === 'client') {
    return (
      <>
        <Toaster position="top-right" />
        <ClientDashboard onNavigate={handleNavigate} />
      </>
    );
  }

  if (activeView === 'admin' || activeView === 'worker') {
    return (
      <>
        <Toaster position="top-right" />
        <AdminDashboard
          onNavigate={handleNavigate}
          role={activeView === 'admin' ? 'admin' : 'worker'}
        />
      </>
    );
  }

  return (
    <div
      className={`min-h-screen w-full font-sans transition-colors ${
        darkMode ? 'bg-[#0B0F19] text-slate-100' : 'bg-slate-50 text-slate-900'
      }`}
    >
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#131A2A',
            color: '#F8FAFC',
            border: '1px solid rgba(0, 242, 254, 0.3)'
          }
        }}
      />

      {/* Franja superior */}
      <div className="bg-[#080B13] border-b border-slate-800/70 py-2 px-4 sm:px-6 lg:px-8 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
        <Truck className="w-3.5 h-3.5 text-[#00F2FE]" />
        <span>
          <strong className="text-[#00F2FE] font-semibold">DESDE EL SUR, HASTA TU GUARIDA.</strong>{' '}
          Operaciones en Osorno y Puerto Montt · Envíos a toda la Región de Los Lagos
        </span>
      </div>

      {/* Navbar */}
      <header
        className={`sticky top-0 z-40 w-full backdrop-blur-md border-b ${
          darkMode ? 'bg-[#0B0F19]/90 border-slate-800/80' : 'bg-white/90 border-slate-200'
        }`}
      >
        <div className="w-full px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-8">
            <button
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="flex items-center gap-2.5 group cursor-pointer text-left"
            >
              <div className="flex gap-1">
                <span className="w-1 h-6 bg-[#00F2FE] rounded-full transform -skew-x-12 group-hover:bg-[#FF007F] transition-colors" />
                <span className="w-1 h-6 bg-[#00F2FE] rounded-full transform -skew-x-12" />
                <span className="w-1 h-6 bg-[#00F2FE] rounded-full transform -skew-x-12" />
              </div>
              <div className="leading-none">
                <span className="block text-[9px] tracking-[0.2em] text-slate-400 uppercase">
                  La Guarida
                </span>
                <span className="block text-base font-extrabold tracking-wider">AUSTRAL</span>
              </div>
            </button>

            <nav className="hidden lg:flex items-center gap-6 text-xs font-semibold tracking-wider uppercase">
              <button
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="text-[#00F2FE] cursor-pointer"
              >
                Inicio
              </button>
              <button
                onClick={() => scrollToSection('catalogo')}
                className="hover:text-[#00F2FE] transition-colors cursor-pointer"
              >
                Catálogo
              </button>
              <button
                onClick={() =>
                  toast('La Guarida Austral · Operaciones en Osorno y Puerto Montt.', {
                    icon: '📍'
                  })
                }
                className="hover:text-[#00F2FE] transition-colors cursor-pointer"
              >
                Acerca de
              </button>
              <button
                onClick={() =>
                  toast('Soporte Técnico: contacto@laguaridaaustral.cl', {
                    icon: '📞'
                  })
                }
                className="text-[#00F2FE] hover:opacity-80 transition-opacity cursor-pointer"
              >
                Contacto
              </button>
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="relative hidden md:block w-56 xl:w-80">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="¿Qué estás buscando?"
                className={`w-full border rounded-lg pl-9 pr-3 py-1.5 text-xs outline-none transition-colors ${
                  darkMode
                    ? 'bg-[#131A2A] border-slate-800 text-slate-200 focus:border-[#00F2FE]/60'
                    : 'bg-slate-100 border-slate-300 text-slate-900 focus:border-sky-500'
                }`}
              />
            </div>

            <button
              onClick={() => setDarkMode(!darkMode)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5 transition-colors cursor-pointer ${
                darkMode
                  ? 'bg-[#131A2A] border-slate-800 text-slate-200 hover:border-slate-700'
                  : 'bg-slate-100 border-slate-300 text-slate-800'
              }`}
            >
              {darkMode ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{darkMode ? 'Modo Claro' : 'Modo Oscuro'}</span>
            </button>

            <button
              onClick={() => handleNavigate('client')}
              title="Ver mis pedidos y carrito"
              className={`relative p-2 rounded-lg border transition-colors cursor-pointer ${
                darkMode
                  ? 'bg-[#131A2A] border-slate-800 text-slate-200 hover:border-slate-700'
                  : 'bg-slate-100 border-slate-300 text-slate-800'
              }`}
            >
              <ShoppingCart className="w-4 h-4" />
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-[#FF007F] text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </button>

            {token ? (
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() =>
                    handleNavigate(
                      userRole === 'admin'
                        ? 'admin'
                        : userRole === 'worker'
                        ? 'worker'
                        : 'client'
                    )
                  }
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#00F2FE]/15 text-[#00F2FE] border border-[#00F2FE]/30 flex items-center gap-1.5 cursor-pointer"
                >
                  {userRole === 'admin' || userRole === 'worker' ? (
                    <LayoutDashboard className="w-3.5 h-3.5" />
                  ) : (
                    <User className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {userRole === 'admin'
                      ? 'Panel Admin'
                      : userRole === 'worker'
                      ? 'Panel Operativo'
                      : 'Mi Cuenta'}
                  </span>
                </button>
                <button
                  onClick={handleLogout}
                  title="Cerrar Sesión"
                  className="p-2 rounded-lg border border-rose-500/40 text-rose-400 hover:bg-rose-500 hover:text-white transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => handleNavigate('login')}
                className="px-4 py-1.5 rounded-lg text-xs font-bold text-white bg-gradient-to-r from-[#FF007F] to-[#7928CA] shadow-lg shadow-[#FF007F]/30 hover:opacity-95 transition-opacity cursor-pointer"
              >
                Iniciar Sesión
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="w-full px-4 sm:px-6 lg:px-8 py-8 space-y-10">
        {/* Hero Banner */}
        <section
          className={`relative w-full rounded-2xl border overflow-hidden ${
            darkMode
              ? 'bg-gradient-to-r from-[#131A2A] via-[#131A2A] to-[#0E1628] border-slate-800/90'
              : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
            <div className="lg:col-span-7 p-8 sm:p-12 space-y-5 z-10">
              <span className="inline-block text-[11px] font-bold tracking-[0.2em] uppercase text-[#00F2FE]">
                Invent your own world — Sur Austral
              </span>
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.1]">
                Tu próxima obsesión está en la <span className="text-[#FF007F]">guarida</span>.
              </h1>
              <p className={`text-sm sm:text-base max-w-2xl ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                Llevamos la pasión por el coleccionismo y los videojuegos directamente a tu puerta con
                despacho seguro en la Región de Los Lagos y stock sincronizado en PostgreSQL.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-4">
                <button
                  onClick={() => scrollToSection('catalogo')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm text-[#0B0F19] bg-gradient-to-r from-[#00F2FE] via-[#38BDF8] to-[#FF007F] hover:opacity-95 transition-opacity shadow-lg shadow-[#00F2FE]/20 cursor-pointer"
                >
                  Explorar catálogo
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleNavigate('client')}
                  className="text-xs font-semibold text-[#00F2FE] hover:underline cursor-pointer"
                >
                  Seguir mis pedidos →
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 relative h-64 lg:h-80 w-full">
              <div
                className={`absolute inset-0 bg-gradient-to-r ${
                  darkMode ? 'from-[#131A2A]' : 'from-white'
                } via-transparent to-transparent z-10 hidden lg:block`}
              />
              <img
                src="/images/hero-dragon.webp"
                onError={(e) => {
                  e.target.src =
                    'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=900&q=80';
                }}
                alt="Guardián Austral"
                className="w-full h-full object-cover object-center opacity-85"
              />
              <div className="absolute bottom-3 right-3 z-20 bg-[#0B0F19]/85 backdrop-blur-sm border border-slate-700/70 px-3 py-1 rounded-md text-[10px] tracking-widest uppercase text-slate-300">
                Transacciones ACID · Stock Real
              </div>
            </div>
          </div>
        </section>

        {/* Recomendado por la IA de la Guarida */}
        <section
          className={`w-full rounded-2xl border border-dashed border-[#00F2FE]/40 p-6 space-y-5 ${
            darkMode ? 'bg-[#131A2A]/70' : 'bg-sky-50/60'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#00F2FE]" />
                <h2 className="text-base sm:text-lg font-bold">
                  Recomendado por la IA de la Guarida
                </h2>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Piezas elegidas para seguir expandiendo tu universo.
              </p>
            </div>
            <span className="self-start sm:self-auto text-[10px] font-bold tracking-widest uppercase px-3 py-1 rounded-full bg-[#00F2FE]/10 text-[#00F2FE] border border-[#00F2FE]/30">
              Basado en tus gustos
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {products.slice(0, 4).map((item) => (
              <div
                key={`ai-${item.id_product}`}
                className={`flex items-center gap-3.5 border rounded-xl p-3 transition-all ${
                  darkMode
                    ? 'bg-[#0B0F19] border-slate-800 hover:border-[#00F2FE]/50'
                    : 'bg-white border-slate-200 hover:border-sky-400'
                }`}
              >
                <img
                  src={item.image_url}
                  alt={item.name}
                  className="w-16 h-16 rounded-lg object-cover bg-slate-900 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <span className="block text-[10px] text-[#00F2FE] truncate">
                    {item.ai_reason || 'Sugerencia IA'}
                  </span>
                  <h3 className="text-xs font-semibold truncate mt-0.5">{item.name}</h3>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-sm font-bold">{formatCLP(item.price)}</span>
                    <button
                      onClick={() => handleAddToCart(item)}
                      title="Agregar rápido"
                      className="w-7 h-7 rounded-lg bg-[#131A2A] hover:bg-[#00F2FE] text-[#00F2FE] hover:text-[#0B0F19] border border-slate-700 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Catálogo Principal */}
        <section id="catalogo" className="w-full space-y-6 pt-2">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold">Elige tu siguiente nivel.</h2>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                Para jugar, coleccionar y hacer crecer tu universo.
              </p>
            </div>
            <span className="text-xs text-[#00F2FE] font-medium">
              {filteredProducts.length} productos disponibles
            </span>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {CATEGORIES.map((category) => (
                <button
                  key={category}
                  onClick={() => setSelectedCategory(category)}
                  className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    selectedCategory === category
                      ? 'bg-[#00F2FE] text-[#0B0F19] shadow-md shadow-[#00F2FE]/20'
                      : darkMode
                      ? 'bg-[#131A2A] text-slate-300 border border-slate-800 hover:border-slate-700'
                      : 'bg-white text-slate-700 border border-slate-300'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 self-start md:self-auto">
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className={`border rounded-lg px-3 py-1.5 text-xs outline-none ${
                  darkMode
                    ? 'bg-[#131A2A] border-slate-800 text-slate-200 focus:border-[#00F2FE]'
                    : 'bg-white border-slate-300 text-slate-800'
                }`}
              >
                <option value="featured">Destacados</option>
                <option value="price-asc">Precio: menor a mayor</option>
                <option value="price-desc">Precio: mayor a menor</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-6">
            {filteredProducts.map((product) => (
              <div
                key={product.id_product}
                className={`border rounded-2xl overflow-hidden flex flex-col justify-between transition-all group ${
                  darkMode
                    ? 'bg-[#131A2A] border-slate-800/90 hover:border-[#00F2FE]/40'
                    : 'bg-white border-slate-200 hover:border-sky-400 shadow-sm'
                }`}
              >
                <div className="relative h-52 bg-[#0B0F19] overflow-hidden">
                  <span className="absolute top-3 left-3 z-10 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold bg-[#0B0F19]/85 text-emerald-400 border border-emerald-500/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    {product.stock} disponibles
                  </span>
                  <button
                    aria-label="Favorito"
                    className="absolute top-3 right-3 z-10 p-1.5 rounded-full bg-[#0B0F19]/70 text-slate-400 hover:text-[#FF007F] transition-colors cursor-pointer"
                  >
                    <Heart className="w-4 h-4" />
                  </button>
                  <img
                    src={product.image_url}
                    alt={product.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <span className="block text-[10px] font-semibold tracking-wider uppercase text-slate-500">
                      {product.franchise || product.category}
                    </span>
                    <h3 className="text-sm font-bold mt-1 line-clamp-2">{product.name}</h3>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-lg font-extrabold">{formatCLP(product.price)}</span>
                      <span className="text-[10px] text-slate-500 uppercase">CLP</span>
                    </div>

                    <button
                      onClick={() => handleAddToCart(product)}
                      className="w-full py-2.5 px-4 rounded-xl bg-[#00F2FE]/10 hover:bg-[#00F2FE] text-[#00F2FE] hover:text-[#0B0F19] border border-[#00F2FE]/30 text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                      <ShoppingCart className="w-3.5 h-3.5" />
                      Agregar al carrito
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-[#080B13] mt-16 w-full text-slate-400">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <p>© 2026 La Guarida Austral · Osorno y Puerto Montt, Región de Los Lagos.</p>
          <div className="flex flex-wrap items-center gap-6">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#00F2FE]" />
              Compra segura
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Truck className="w-4 h-4 text-[#00F2FE]" />
              Envíos en Los Lagos
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-200 font-medium">
              <HelpCircle className="w-4 h-4 text-[#FF007F]" />
              ¿Necesitas ayuda?
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}