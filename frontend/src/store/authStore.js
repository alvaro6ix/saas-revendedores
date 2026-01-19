import { create } from 'zustand';
import api from '../services/api';

export const useAuthStore = create((set) => ({
  // BLINDAJE: NO cargar credenciales al iniciar, PERO sí cargar token existente
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,
  formData: { email: '', password: '' },
  
  // NUEVO: Restaurar sesión existente (al recargar página)
  initializeAuth: async () => {
    const token = localStorage.getItem('auth_token');
    const userData = localStorage.getItem('user_data');
    
    if (token && userData) {
      try {
        // Validar que el token sea válido llamando a /me
        const response = await api.get('/me', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        
        const secureUser = Object.freeze({ ...response.data });
        
        set({
          token,
          user: secureUser,
          isAuthenticated: true
        });
      } catch (error) {
        // Token inválido, limpiar
        localStorage.removeItem('auth_token');
        localStorage.removeItem('user_data');
        set({
          token: null,
          user: null,
          isAuthenticated: false
        });
      }
    }
  },

  login: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.post('/login', { email, password });
      const { access_token, user } = response.data;
      
      // BLINDAJE: Congelamos el objeto 'user' antes de guardarlo en cualquier lugar
      // Esto previene que alguien modifique propiedades como 'is_super_admin' en memoria
      const secureUser = Object.freeze({ ...user });

      // Guardar en el navegador (en formato string)
      localStorage.setItem('auth_token', access_token);
      localStorage.setItem('user_data', JSON.stringify(secureUser));
      
      set({ 
        token: access_token, 
        user: secureUser, 
        isAuthenticated: true, 
        isLoading: false,
        formData: { email: '', password: '' } // NUEVO: Limpiar formulario
      });

      return true; // Éxito
    } catch (error) {
      set({ 
        error: error.response?.data?.message || 'Error de conexión', 
        isLoading: false 
      });
      return false; // Error
    }
  },

  logout: async () => {
    try { 
      await api.post('/logout'); 
    } catch (e) { 
      // Si hay error en logout (como token expirado), igual limpiamos el rastro local
      console.warn('Cerrando sesión localmente ante error de red'); 
    }
    finally {
      // BLINDAJE: Limpieza total de rastro
      localStorage.removeItem('auth_token');
      localStorage.removeItem('user_data');
      localStorage.clear(); // Asegura que no queden rastros de otros datos
      
      set({ 
        user: null, 
        token: null, 
        isAuthenticated: false,
        formData: { email: '', password: '' } // NUEVO: Limpiar formulario
      });
    }
  }
}));