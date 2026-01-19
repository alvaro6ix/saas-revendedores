import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore'; // Asegúrate que esta ruta sea correcta para ti
import { 
  LayoutDashboard, Layers, LogOut, Menu, X, Users, 
  TrendingUp, UserCheck, Zap, Settings, Briefcase,
  Banknote 
} from 'lucide-react';
import { useState } from 'react';

export default function Layout({ children }) {
  const navigate = useNavigate();
  const { logout, user } = useAuthStore();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Forzamos que sea número
  const isAdmin = Number(user?.is_super_admin) === 1;

  const allNavItems = [
    { label: 'Venta Rápida', path: '/sell', icon: Zap },
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { label: 'Plataformas', path: '/platforms', icon: Layers },
    { label: 'Inventario', path: '/accounts', icon: Users },
    { label: 'Clientes', path: '/customers', icon: UserCheck },
    { label: 'Ventas', path: '/sales', icon: TrendingUp },
    { label: 'Métodos de Pago', path: '/payment-settings', icon: Banknote },
    { label: 'Revendedores', path: '/tenants', icon: Briefcase, adminOnly: true }, 
    { label: 'Configuración', path: '/profile', icon: Settings, adminOnly: true }, 
  ];

  const navItems = allNavItems.filter(item => !item.adminOnly || isAdmin);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col md:flex-row">
      
      {/* 1. MOBILE HEADER (FIJO / APP STYLE) */}
      <div className="md:hidden fixed top-0 left-0 w-full z-50 bg-zinc-900 border-b border-zinc-800 p-4 shadow-xl flex justify-between items-center h-16">
          <div className="flex items-center gap-3">
             {user?.logo_url ? (
                <img src={user.logo_url} className="w-8 h-8 rounded-full object-cover border border-zinc-700"/>
             ) : (
                <div className="w-8 h-8 rounded-full bg-green-500/20 flex items-center justify-center text-green-500 font-bold border border-green-500/30">
                    {user?.name?.charAt(0) || 'A'}
                </div>
             )}
             <h1 className="text-lg font-bold text-white truncate max-w-[150px]">{user?.business_name || 'Panel'}</h1>
          </div>
          <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="text-white p-2 active:bg-zinc-800 rounded-lg transition-colors">
            {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
      </div>

      {/* 2. MOBILE MENU DROPDOWN (Debajo del header fijo) */}
      {isMobileMenuOpen && (
        <div className="md:hidden fixed top-16 left-0 w-full bg-zinc-900 border-b border-zinc-800 z-40 shadow-2xl max-h-[80vh] overflow-y-auto">
          <div className="p-4 space-y-1">
              {navItems.map((item) => (
                <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${
                        location.pathname === item.path ? 'bg-green-600 text-white' : 'text-zinc-300 hover:bg-zinc-800'
                    }`}
                >
                    <item.icon size={20} />
                    <span className="font-medium">{item.label}</span>
                </Link>
              ))}
              <div className="h-px bg-zinc-800 my-2"></div>
              <button onClick={async () => { 
                await logout(); 
                navigate('/'); 
              }} className="flex items-center gap-3 px-4 py-3 text-red-400 w-full hover:bg-red-500/10 rounded-xl font-bold">
                <LogOut size={20} /> Salir
              </button>
          </div>
        </div>
      )}

      {/* 3. SIDEBAR DESKTOP (Sin cambios) */}
      <aside className="hidden md:flex flex-col w-64 border-r border-zinc-800 bg-zinc-900 fixed h-full transition-all z-50">
        <div className="p-6 border-b border-zinc-800 flex items-center gap-3">
            {user?.logo_url ? (
                <img src={user.logo_url} alt="Logo" className="w-10 h-10 rounded-full object-cover border border-zinc-700 bg-black" />
            ) : (
                <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center text-green-500 font-bold border border-green-500/30">
                    {user?.name?.charAt(0) || 'A'}
                </div>
            )}
            <div className="min-w-0">
                <h1 className="text-lg font-bold text-white truncate leading-tight">
                    {user?.business_name || 'Panel'}
                </h1>
                <p className={`text-[10px] uppercase tracking-wider font-bold ${isAdmin ? 'text-green-500' : 'text-zinc-500'}`}>
                    {isAdmin ? 'ADMINISTRADOR' : 'REVENDEDOR'}
                </p>
            </div>
        </div>

        <nav className="flex-1 p-4 space-y-2 overflow-y-auto custom-scrollbar">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium text-sm ${
                location.pathname === item.path 
                  ? 'bg-green-600 text-white shadow-lg shadow-green-900/20' 
                  : 'text-zinc-400 hover:bg-zinc-800 hover:text-white'
              }`}
            >
              <item.icon size={20} />
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="p-4 border-t border-zinc-800">
          <div className="flex items-center gap-3 mb-4 px-2">
              <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-400 text-xs font-bold">
                  {user?.name?.charAt(0)}
              </div>
              <div className="truncate min-w-0">
                  <p className="text-xs text-white font-bold truncate">{user?.name}</p>
                  <p className="text-[10px] text-zinc-500 truncate">{user?.email}</p>
              </div>
          </div>
          <button onClick={async () => { 
            await logout(); 
            navigate('/'); 
          }} className="flex items-center gap-3 w-full px-4 py-3 text-red-400 hover:bg-red-500/10 rounded-xl transition-colors text-sm font-bold">
            <LogOut size={18} /> Cerrar Sesión
          </button>
        </div>
      </aside>

      {/* 4. MAIN CONTENT */}
      {/* pt-20 en móvil para que el header fijo no tape el contenido */}
      <main className="flex-1 md:ml-64 w-full min-h-screen bg-zinc-950 pt-20 px-4 pb-8 md:p-8 md:pt-8 overflow-x-hidden">
        {children}
      </main>
    </div>
  );
}