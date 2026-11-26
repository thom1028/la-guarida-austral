import React, { useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Mail, Lock, User, ArrowRight, ShieldCheck, Eye, EyeOff, ArrowLeft } from 'lucide-react';

const getRoleFromToken = (token) => {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload?.role ? String(payload.role).toLowerCase() : '';
  } catch {
    return '';
  }
};

export default function Login({ onNavigate }) {
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [first_name, setFirstName] = useState('');
  const [last_name, setLastName] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isRegister) {
        await axios.post(`${API_URL}/clients/register`, {
          username,
          email,
          password,
          first_name,
          last_name
        });
        toast.success('Cuenta de cliente creada con éxito. Ahora inicia sesión.');
        setIsRegister(false);
        return;
      }

      let res = null;
      let isEmployeeTable = false;

      // 1. Intentar primero como Empleado (Admin o Trabajador)
      try {
        try {
          res = await axios.post(`${API_URL}/users/login`, { email, password });
        } catch {
          res = await axios.post(`${API_URL}/auth/login`, { email, password });
        }
        isEmployeeTable = true;
      } catch {
        // 2. Si no está en employee, intentar como Cliente normal
        res = await axios.post(`${API_URL}/clients/login`, { email, password });
      }

      const token = res?.data?.token;
      if (!token) {
        toast.error('El servidor no devolvió un token válido.');
        return;
      }

      const rawRole = String(
        res?.data?.role ||
          res?.data?.employee?.role ||
          getRoleFromToken(token) ||
          (isEmployeeTable ? 'worker' : 'client')
      ).toLowerCase();

      let normalizedRole = 'client';
      let targetView = 'client';

      if (rawRole === 'admin' || rawRole === 'administrador' || rawRole === 'administrator') {
        normalizedRole = 'admin';
        targetView = 'admin';
      } else if (
        isEmployeeTable ||
        rawRole === 'worker' ||
        rawRole === 'trabajador' ||
        rawRole === 'employee'
      ) {
        normalizedRole = 'worker';
        targetView = 'worker';
      }

      localStorage.setItem('token', token);
      localStorage.setItem('user_role', normalizedRole);

      const welcomeMsg =
        normalizedRole === 'admin'
          ? 'Bienvenido Administrador'
          : normalizedRole === 'worker'
          ? 'Bienvenido Trabajador'
          : 'Bienvenido a La Guarida Austral';

      toast.success(welcomeMsg);
      if (onNavigate) onNavigate(targetView);
    } catch (error) {
      toast.error(
        error.response?.data?.error ||
          error.response?.data?.message ||
          'Credenciales inválidas o cuenta inactiva.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0F19] text-slate-100 grid grid-cols-1 lg:grid-cols-12 font-sans">
      {/* Columna Izquierda */}
      <div className="hidden lg:flex lg:col-span-6 relative flex-col justify-between p-10 bg-[#080B13] border-r border-slate-800/80 overflow-hidden">
        <img
          src="/images/hero-dragon.webp"
          onError={(e) => {
            e.target.src =
              'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1000&q=80';
          }}
          alt="La Guarida Austral"
          className="absolute inset-0 w-full h-full object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#080B13] via-[#080B13]/40 to-[#080B13]/80" />

        <div className="relative z-10 flex items-center gap-2.5">
          <div className="flex gap-1">
            <span className="w-1 h-6 bg-[#00F2FE] rounded-full transform -skew-x-12" />
            <span className="w-1 h-6 bg-[#00F2FE] rounded-full transform -skew-x-12" />
            <span className="w-1 h-6 bg-[#00F2FE] rounded-full transform -skew-x-12" />
          </div>
          <div className="leading-none">
            <span className="block text-[9px] tracking-[0.2em] text-slate-400 uppercase">
              La Guarida
            </span>
            <span className="block text-base font-extrabold tracking-wider text-white">
              AUSTRAL
            </span>
          </div>
        </div>

        <div className="relative z-10 space-y-4 max-w-md my-auto">
          <span className="inline-block text-[11px] font-bold tracking-[0.2em] uppercase text-[#00F2FE]">
            — Entra a tu universo
          </span>
          <h1 className="text-4xl font-extrabold text-white leading-tight">
            Tu próxima obsesión te espera
          </h1>
          <p className="text-sm text-slate-300">
            Videojuegos, coleccionables y nuevas aventuras. Desde el sur, para tu mundo.
          </p>
        </div>

        <div className="relative z-10 flex items-center justify-between text-[10px] tracking-widest uppercase text-slate-500 border-t border-slate-800/80 pt-4">
          <span>Hecho en el sur de Chile</span>
          <span>Videojuegos · Figuras · TCG</span>
        </div>
      </div>

      {/* Columna Derecha */}
      <div className="lg:col-span-6 flex flex-col justify-between p-6 sm:p-12">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => onNavigate && onNavigate('landing')}
            className="inline-flex items-center gap-2 text-xs text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Volver a la tienda
          </button>
        </div>

        <div className="w-full max-w-md mx-auto space-y-6 my-auto py-6">
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold tracking-[0.2em] uppercase text-[#00F2FE]">
              Acceso al sistema
            </span>
            <h2 className="text-3xl font-extrabold text-white">
              {isRegister ? 'Crea tu guarida.' : 'Vuelve a tu guarida.'}
            </h2>
            <p className="text-xs text-slate-400">
              Inicia sesión como Cliente, Trabajador o Administrador.
            </p>
          </div>

          <div className="grid grid-cols-2 p-1 rounded-xl bg-[#131A2A] border border-slate-800">
            <button
              type="button"
              onClick={() => setIsRegister(false)}
              className={`py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                !isRegister ? 'bg-[#00F2FE]/15 text-[#00F2FE]' : 'text-slate-400 hover:text-white'
              }`}
            >
              Iniciar Sesión
            </button>
            <button
              type="button"
              onClick={() => setIsRegister(true)}
              className={`py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                isRegister ? 'bg-[#00F2FE]/15 text-[#00F2FE]' : 'text-slate-400 hover:text-white'
              }`}
            >
              Crear Cuenta Cliente
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegister && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-300">Nombre</label>
                    <input
                      type="text"
                      required
                      value={first_name}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="Valentina"
                      className="w-full bg-[#131A2A] border border-slate-800 focus:border-[#00F2FE] rounded-xl px-3.5 py-2 text-sm text-white placeholder-slate-500 outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-300">Apellido</label>
                    <input
                      type="text"
                      required
                      value={last_name}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Muñoz"
                      className="w-full bg-[#131A2A] border border-slate-800 focus:border-[#00F2FE] rounded-xl px-3.5 py-2 text-sm text-white placeholder-slate-500 outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-300">Usuario</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="valen_sur"
                      className="w-full bg-[#131A2A] border border-slate-800 focus:border-[#00F2FE] rounded-xl pl-10 pr-4 py-2 text-sm text-white placeholder-slate-500 outline-none"
                    />
                  </div>
                </div>
              </>
            )}

            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-300">Correo</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu@correo.cl"
                  className="w-full bg-[#131A2A] border border-slate-800 focus:border-[#00F2FE] rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-300">Contraseña</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Ingresa tu contraseña"
                  className="w-full bg-[#131A2A] border border-slate-800 focus:border-[#00F2FE] rounded-xl pl-10 pr-10 py-2.5 text-sm text-white placeholder-slate-500 outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 cursor-pointer"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl font-bold text-sm text-[#0B0F19] bg-gradient-to-r from-[#00F2FE] to-[#38BDF8] hover:opacity-95 disabled:opacity-50 transition-opacity flex items-center justify-center gap-2 shadow-lg shadow-[#00F2FE]/20 cursor-pointer"
            >
              <span>{loading ? 'Validando...' : isRegister ? 'Crear cuenta' : 'Iniciar sesión'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="p-3.5 rounded-xl bg-[#131A2A] border border-slate-800 flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#00F2FE] shrink-0" />
            <div>
              <span className="block text-xs font-bold text-white">Detección automática de rol</span>
              <span className="block text-[10px] text-slate-400">
                Redirige a Cliente, Trabajador o Administrador según tus credenciales
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-500">
          <span>© 2026 La Guarida Austral</span>
          <div className="flex gap-4">
            <span>Osorno · Puerto Montt</span>
          </div>
        </div>
      </div>
    </div>
  );
}