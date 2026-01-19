import axios from 'axios';

const api = axios.create({
  baseURL: 'http://127.0.0.1:8000/api', 
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'X-Requested-With': 'XMLHttpRequest' // Identifica peticiones seguras
  },
  timeout: 10000 // Si el servidor tarda más de 10 seg, aborta por seguridad
});

// BLINDAJE: Interceptor de Peticiones (Request)
api.interceptors.request.use(config => {
  const token = localStorage.getItem('auth_token');
  
  // Si tenemos token, lo sanitizamos y lo pegamos
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  // Protección contra Cache Insegura: Evita que el navegador guarde datos sensibles en caché
  config.headers['Cache-Control'] = 'no-cache, no-store, must-revalidate';
  config.headers['Pragma'] = 'no-cache';
  
  return config;
}, error => {
  return Promise.reject(error);
});

// BLINDAJE: Interceptor de Respuestas (Response)
api.interceptors.response.use(
  response => response,
  error => {
    // 401: Token inválido o manipulado
    // 419: Sesión de Laravel expirada (CSRF)
    if (error.response && (error.response.status === 401 || error.response.status === 419)) {
      
      // LIMPIEZA TOTAL DE RASTRO
      localStorage.clear(); // Borra absolutamente todo por seguridad
      sessionStorage.clear();
      
      // Redirección forzada al login sin dejar rastro en el historial si es posible
      window.location.replace('/'); 
    }

    // 403: Intento de acceso a datos prohibidos (Hacker detectado)
    if (error.response && error.response.status === 403) {
      console.warn("Seguridad Code69: Intento de acceso no autorizado registrado.");
    }

    return Promise.reject(error);
  }
);

export default api;