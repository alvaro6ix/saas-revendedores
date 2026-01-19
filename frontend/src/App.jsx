import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import { Toaster } from 'react-hot-toast'; // <--- 1. IMPORTAR LA LIBRERÍA
import { useEffect, useState } from 'react';

// Páginas
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Platforms from './pages/Inventory/Platforms';
import Accounts from './pages/Inventory/Accounts';
import Customers from './pages/Customers'; 
import Sell from './pages/Sell';
import Refunds from './pages/Refunds';
import SalesHistory from './pages/SalesHistory';
import Profile from './pages/Settings/Profile';
import Tenants from './pages/Admin/Tenants';
import PaymentSettings from './pages/PaymentSettings';

// Componentes
import Layout from './components/common/Layout';

// 1. PROTECCIÓN PARA USUARIOS LOGUEADOS
const ProtectedRoute = () => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  return isAuthenticated ? (
    <Layout>
      <Outlet />
    </Layout>
  ) : (
    <Navigate to="/" />
  );
};

// 2. PROTECCIÓN PARA SOLO ADMINISTRADORES (DUEÑO)
const AdminRoute = ({ children }) => {
  const { user } = useAuthStore();
  // Forzamos la conversión a número para asegurar que la comparación sea exitosa
  const isAdmin = Number(user?.is_super_admin) === 1;
  return isAdmin ? children : <Navigate to="/dashboard" replace />;
};

function App() {
  const initializeAuth = useAuthStore((state) => state.initializeAuth);
  const [isInitializing, setIsInitializing] = useState(true);
  
  // Restaurar sesión al recargar página
  useEffect(() => {
    const initialize = async () => {
      await initializeAuth();
      setIsInitializing(false);
    };
    initialize();
  }, [initializeAuth]);

  return (
    <>
      {isInitializing ? (
        <div className="fixed inset-0 bg-zinc-950 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500 mx-auto mb-4"></div>
            <p className="text-zinc-400">Inicializando sesión...</p>
          </div>
        </div>
      ) : (
        <BrowserRouter>
          {/* 2. CONFIGURACIÓN DE NOTIFICACIONES (Se verán en toda la app) */}
          <Toaster 
            position="top-center"
            reverseOrder={false}
            toastOptions={{
              // Estilo oscuro personalizado para tu App
              style: {
                background: '#18181b', // zinc-900
                color: '#fff',
                border: '1px solid #27272a', // zinc-800
                borderRadius: '12px',
                padding: '16px',
                fontSize: '14px',
              },
              success: {
                iconTheme: {
                  primary: '#22c55e', // green-500
                  secondary: 'black',
                },
              },
              error: {
                iconTheme: {
                  primary: '#ef4444', // red-500
                  secondary: 'black',
                },
              },
            }}
          />

          <Routes>
            {/* Ruta Pública (Login Blindado) */}
            <Route path="/" element={<Login />} />
            
            {/* Rutas Privadas (Requieren Token) */}
            <Route element={<ProtectedRoute />}>
              
              {/* --- ACCESIBLES POR TODOS (Admin y Revendedores) --- */}
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/platforms" element={<Platforms />} />
              <Route path="/accounts" element={<Accounts />} />
              <Route path="/customers" element={<Customers />} />
              <Route path="/sell" element={<Sell />} />
              <Route path="/refunds" element={<Refunds />} />
              <Route path="/sales" element={<SalesHistory />} />
              <Route path="/sales-history" element={<SalesHistory />} />

              {/* Configuración de Pagos */}
              <Route path="/payment-settings" element={<PaymentSettings />} />

              {/* --- RUTAS SOLO PARA EL DUEÑO (ADMIN) --- */}
              <Route 
                path="/tenants" 
                element={<AdminRoute><Tenants /></AdminRoute>} 
              />
              <Route 
                path="/profile" 
                element={<AdminRoute><Profile /></AdminRoute>} 
              />
            </Route>

            {/* Redirección por defecto si la ruta no existe */}
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </BrowserRouter>
      )}
    </>
  );
}

export default App;