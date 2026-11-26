import React, { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import {
  MapPin,
  LogOut,
  Check,
  ArrowRight,
  HelpCircle,
  Package
} from 'lucide-react';

const MOCK_CLIENT_ORDERS = [
  {
    id_order: 'GA-1048',
    date: '19 nov, 2026',
    status: 'Preparando',
    items_summary: 'Figura Roronoa Zoro + Kirby · Plush 20 cm',
    items_count: 2,
    total: 54980,
    image_url: 'https://images.unsplash.com/photo-1608889175123-8ee362201f81?auto=format&fit=crop&w=300&q=80'
  },
  {
    id_order: 'GA-1039',
    date: '18 nov, 2026',
    status: 'En Camino',
    items_summary: 'The Legend of Zelda: Tears of the Kingdom',
    items_count: 1,
    total: 59990,
    image_url: 'https://images.unsplash.com/photo-1612036782180-6f0b6cd846fe?auto=format&fit=crop&w=300&q=80'
  },
  {
    id_order: 'GA-1012',
    date: '04 nov, 2026',
    status: 'Entregado',
    items_summary: 'Pokémon · Elite Trainer Box',
    items_count: 1,
    total: 49990,
    image_url: 'https://images.unsplash.com/photo-1613771404784-3a5686aa2be3?auto=format&fit=crop&w=300&q=80'
  }
];

export default function ClientDashboard({ onNavigate }) {
  const [orders, setOrders] = useState(MOCK_CLIENT_ORDERS);
  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

  const formatCLP = (val) =>
    new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP',
      minimumFractionDigits: 0
    }).format(val);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await axios.get(`${API_URL}/orders/my-orders`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (Array.isArray(res.data) && res.data.length > 0) {
          setOrders(res.data);
        }
      } catch {
        // Mantiene datos de respaldo si no hay conexión activa
      }
    };
    fetchOrders();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    toast.success('Sesión cerrada');
    if (onNavigate) onNavigate('login');
  };

  const getStepIndex = (status) => {
    if (status === 'Preparando') return 1;
    if (status === 'En Camino') return 2;
    return 3;
  };

  return (
    <div className="min-h-screen bg-[#0B0F19] text-slate-100 font-sans">
      <header className="border-b border-slate-800/80 bg-[#0B0F19]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex gap-1">
              <span className="w-1 h-6 bg-[#00F2FE] rounded-full transform -skew-x-12" />
              <span className="w-1 h-6 bg-[#00F2FE] rounded-full transform -skew-x-12" />
              <span className="w-1 h-6 bg-[#00F2FE] rounded-full transform -skew-x-12" />
            </div>
            <span className="text-base font-extrabold tracking-wider text-white">AUSTRAL</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => onNavigate && onNavigate('admin')}
              className="px-3 py-1.5 rounded-lg bg-[#131A2A] border border-slate-800 hover:border-[#00F2FE] text-xs font-semibold text-[#00F2FE] cursor-pointer"
            >
              Panel Admin →
            </button>
            <button
              onClick={() => onNavigate && onNavigate('login')}
              className="px-3 py-1.5 rounded-lg bg-[#131A2A] border border-slate-800 text-xs font-semibold text-slate-300 cursor-pointer"
            >
              Login
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold tracking-[0.2em] uppercase text-[#00F2FE]">
              Mi Guarida
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1">Hola, Valentina.</h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Tu perfil, tus pedidos y las piezas que ya son parte de tu universo.
            </p>
          </div>
          <span className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#131A2A] border border-slate-800 text-xs font-semibold text-white">
            Seguir coleccionando
            <ArrowRight className="w-3.5 h-3.5 text-[#00F2FE]" />
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Perfil */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-[#131A2A] border border-slate-800/90 rounded-2xl p-6 space-y-5">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-[#00F2FE] to-[#FF007F] flex items-center justify-center font-bold text-[#0B0F19]">
                  VM
                </div>
                <div>
                  <span className="text-[10px] font-bold tracking-widest uppercase text-[#00F2FE]">
                    Mi Perfil
                  </span>
                  <h2 className="text-base font-bold text-white">Valentina Muñoz</h2>
                  <span className="text-xs text-slate-400">v.munoz@gmail.com</span>
                </div>
              </div>

              <div className="border-t border-slate-800 pt-4 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                  <MapPin className="w-3.5 h-3.5 text-[#00F2FE]" />
                  <span>Dirección principal</span>
                </div>
                <p className="text-xs text-slate-300">Av. Presidente Ibáñez 420</p>
                <p className="text-[11px] text-slate-500">
                  Puerto Montt · Región de Los Lagos, Chile
                </p>
                <span className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  Predeterminada
                </span>
              </div>

              <div className="bg-[#0B0F19] border border-slate-800 rounded-xl p-4 space-y-1">
                <span className="text-[10px] uppercase tracking-wider text-slate-500">
                  Total en compras
                </span>
                <div className="text-2xl font-extrabold text-white">$164.960 CLP</div>
                <span className="text-[11px] text-[#00F2FE]">
                  {orders.length} compras registradas
                </span>
              </div>

              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2 text-xs text-slate-400 hover:text-[#FF007F] pt-2 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Cerrar sesión
              </button>
            </div>

            <div className="bg-[#131A2A] border border-slate-800/90 rounded-2xl p-5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-white">
                <HelpCircle className="w-4 h-4 text-[#00F2FE]" />
                <span>¿Necesitas una mano?</span>
              </div>
              <p className="text-[11px] text-slate-400">
                Te acompañamos desde el sur, antes y después de cada compra.
              </p>
            </div>
          </div>

          {/* Pedidos e Historial */}
          <div className="lg:col-span-8 space-y-6">
            <div className="bg-[#131A2A] border border-slate-800/90 rounded-2xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-white">Mis pedidos</h2>
                  <p className="text-xs text-slate-400">
                    Sigue el viaje de tus próximas piezas favoritas.
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-[#0B0F19] border border-slate-800 text-xs text-slate-300">
                  {orders.length} pedidos
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {orders.slice(0, 3).map((order) => {
                  const step = getStepIndex(order.status);
                  return (
                    <div
                      key={order.id_order}
                      className="bg-[#0B0F19] border border-slate-800 rounded-xl p-4 flex flex-col justify-between space-y-4"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="text-xs font-bold text-white">#{order.id_order}</span>
                          <span className="block text-[10px] text-slate-500">{order.date}</span>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            order.status === 'Entregado'
                              ? 'bg-emerald-500/10 text-emerald-400'
                              : order.status === 'En Camino'
                              ? 'bg-[#00F2FE]/10 text-[#00F2FE]'
                              : 'bg-amber-500/10 text-amber-400'
                          }`}
                        >
                          ● {order.status}
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <img
                          src={order.image_url}
                          alt={order.items_summary}
                          className="w-12 h-12 rounded-lg object-cover shrink-0"
                        />
                        <p className="text-xs font-semibold text-slate-200 line-clamp-2">
                          {order.items_summary}
                        </p>
                      </div>

                      <div className="flex items-center justify-between text-xs border-t border-slate-800/80 pt-3">
                        <span className="text-slate-500">{order.items_count || 1} prod.</span>
                        <span className="text-sm font-extrabold text-white">
                          {formatCLP(order.total)}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-1 text-center pt-1">
                        {['Preparando', 'En Camino', 'Entregado'].map((label, idx) => {
                          const current = idx + 1;
                          const done = step >= current;
                          return (
                            <div key={label} className="space-y-1">
                              <div
                                className={`w-5 h-5 mx-auto rounded-full flex items-center justify-center text-[10px] font-bold ${
                                  done
                                    ? 'bg-[#00F2FE] text-[#0B0F19]'
                                    : 'bg-slate-800 text-slate-500'
                                }`}
                              >
                                {done ? <Check className="w-3 h-3" /> : current}
                              </div>
                              <span
                                className={`block text-[9px] ${
                                  done ? 'text-[#00F2FE] font-semibold' : 'text-slate-500'
                                }`}
                              >
                                {label}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-[#131A2A] border border-slate-800/90 rounded-2xl p-6 space-y-4">
              <h3 className="text-base font-bold text-white">Historial de compras</h3>
              <div className="divide-y divide-slate-800/70">
                {orders.map((order) => (
                  <div
                    key={`hist-${order.id_order}`}
                    className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Package className="w-4 h-4 text-[#00F2FE] shrink-0" />
                      <div className="truncate">
                        <p className="text-xs font-bold text-white truncate">
                          {order.items_summary}
                        </p>
                        <span className="text-[10px] text-slate-500">
                          #{order.id_order} · {order.date}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs font-bold text-white">
                        {formatCLP(order.total)}
                      </span>
                      <button
                        onClick={() => toast.success('Agregado nuevamente al pedido')}
                        className="px-3 py-1.5 rounded-lg bg-[#00F2FE]/10 hover:bg-[#00F2FE] text-[#00F2FE] hover:text-[#0B0F19] text-[11px] font-bold transition-colors cursor-pointer"
                      >
                        Volver a comprar
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}