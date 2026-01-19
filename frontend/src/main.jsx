import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// --- BLINDAJE DE SEGURIDAD NIVEL PRO CODE69 ---

// 1. Bloqueo de Clic Derecho
document.addEventListener('contextmenu', (e) => e.preventDefault());

// 2. Bloqueo de Teclado (F12, Inspeccionar, Ver Código Fuente)
document.addEventListener('keydown', (e) => {
  if (
    e.key === 'F12' || 
    (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'J' || e.key === 'C')) ||
    (e.ctrlKey && e.key === 'U')
  ) {
    e.preventDefault();
  }
});

// 3. TRAMPA DE DEPURACIÓN (Anti-Hacker)
// Crea un bucle que pausa el navegador si detecta que la consola está abierta
setInterval(() => {
  (function() {
    return false;
  }['constructor']('debugger')['call']());
}, 50);

// 4. Limpieza de Consola y Advertencia
setInterval(() => {
  console.clear();
  console.log("%c¡SISTEMA BLINDADO CODE69!", "color: white; background: red; font-size: 25px; padding: 10px; border-radius: 5px; font-weight: bold; text-shadow: 2px 2px black;");
  console.log("%cCualquier intento de intrusión será registrado.", "color: red; font-size: 14px; font-weight: bold;");
}, 1000);

// --- FIN DEL BLINDAJE ---

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)