import { CheckCircle, AlertCircle, Info, AlertTriangle, Loader } from 'lucide-react';

/**
 * 📱 COMPONENTE DE DEMOSTRACIÓN DE NOTIFICACIONES
 * Este archivo sirve como referencia visual para ver cómo se ven las notificaciones
 * 
 * Para usar:
 * npm run dev
 * Navega por la aplicación y verás las notificaciones en acción
 */

export function NotificationDemo() {
  return (
    <div className="p-8 bg-gray-100 min-h-screen space-y-6">
      <h1 className="text-3xl font-bold mb-8">🎨 Demostración de Notificaciones</h1>

      {/* Notificación de Éxito */}
      <div className="max-w-md">
        <p className="text-sm font-semibold text-gray-600 mb-2">✅ Notificación de Éxito</p>
        <div className="bg-green-50 border-l-4 border-green-500 text-green-800 px-4 py-3 rounded-lg shadow-lg flex items-center gap-3">
          <CheckCircle size={20} className="text-green-600" />
          <span className="text-sm font-medium">¡Venta registrada exitosamente!</span>
        </div>
      </div>

      {/* Notificación de Error */}
      <div className="max-w-md">
        <p className="text-sm font-semibold text-gray-600 mb-2">❌ Notificación de Error</p>
        <div className="bg-red-50 border-l-4 border-red-500 text-red-800 px-4 py-3 rounded-lg shadow-lg flex items-center gap-3">
          <AlertCircle size={20} className="text-red-600" />
          <span className="text-sm font-medium">Error al guardar la información</span>
        </div>
      </div>

      {/* Notificación de Advertencia */}
      <div className="max-w-md">
        <p className="text-sm font-semibold text-gray-600 mb-2">⚠️ Notificación de Advertencia</p>
        <div className="bg-yellow-50 border-l-4 border-yellow-500 text-yellow-800 px-4 py-3 rounded-lg shadow-lg flex items-center gap-3">
          <AlertTriangle size={20} className="text-yellow-600" />
          <span className="text-sm font-medium">No hay stock disponible</span>
        </div>
      </div>

      {/* Notificación de Información */}
      <div className="max-w-md">
        <p className="text-sm font-semibold text-gray-600 mb-2">ℹ️ Notificación de Información</p>
        <div className="bg-blue-50 border-l-4 border-blue-500 text-blue-800 px-4 py-3 rounded-lg shadow-lg flex items-center gap-3">
          <Info size={20} className="text-blue-600" />
          <span className="text-sm font-medium">Calcula el reembolso primero</span>
        </div>
      </div>

      {/* Notificación de Carga */}
      <div className="max-w-md">
        <p className="text-sm font-semibold text-gray-600 mb-2">⏳ Notificación de Carga</p>
        <div className="bg-slate-50 border-l-4 border-slate-500 text-slate-800 px-4 py-3 rounded-lg shadow-lg flex items-center gap-3">
          <Loader size={20} className="text-slate-600 animate-spin" />
          <span className="text-sm font-medium">Procesando tu solicitud...</span>
        </div>
      </div>

      {/* Características */}
      <div className="mt-12 bg-white p-6 rounded-lg shadow">
        <h2 className="text-2xl font-bold mb-4">✨ Características</h2>
        <ul className="space-y-2 text-gray-700">
          <li>✓ Diseño moderno y atractivo</li>
          <li>✓ Colores diferenciados por tipo de mensaje</li>
          <li>✓ Íconos visuales claros</li>
          <li>✓ Animaciones suaves (fade-in, slide-in)</li>
          <li>✓ Posicionamiento superior para mejor visibilidad</li>
          <li>✓ Sin bloquer la interfaz (a diferencia de alert())</li>
          <li>✓ Desaparece automáticamente después del tiempo configurado</li>
          <li>✓ Se pueden descartar manualmente</li>
        </ul>
      </div>

      {/* Tiempos de visualización */}
      <div className="mt-8 bg-white p-6 rounded-lg shadow">
        <h2 className="text-2xl font-bold mb-4">⏱️ Tiempos de Visualización</h2>
        <div className="space-y-2 text-gray-700 font-mono">
          <p>✅ Éxito: <span className="font-bold text-green-600">3 segundos</span></p>
          <p>❌ Error: <span className="font-bold text-red-600">4 segundos</span></p>
          <p>⚠️ Advertencia: <span className="font-bold text-yellow-600">3.5 segundos</span></p>
          <p>ℹ️ Información: <span className="font-bold text-blue-600">3 segundos</span></p>
          <p>⏳ Carga: <span className="font-bold text-slate-600">Sin límite (manual)</span></p>
        </div>
      </div>
    </div>
  );
}

export default NotificationDemo;
