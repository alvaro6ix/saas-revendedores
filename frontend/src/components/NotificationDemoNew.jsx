/**
 * 🎨 DEMOSTRACIÓN DEL NUEVO SISTEMA DE NOTIFICACIONES Y CONFIRMACIONES
 * Con tema profesional Negro/Verde
 * 
 * Para probar: Navega por tu aplicación y realiza acciones como:
 * - Agregar/Editar elementos (notificaciones verdes)
 * - Intentar eliminar algo (confirmación en rojo)
 * - Los errores mostrarán notificaciones rojas
 * - Las validaciones mostrarán notificaciones amarillas
 */

// NOTIFICACIONES DISPONIBLES:

// ✅ ÉXITO (Verde - 3 segundos)
// import { notifySuccess } from '../services/notificationService.jsx';
// notifySuccess('¡Venta registrada exitosamente!');
// notifySuccess('Cuenta eliminada exitosamente');
// notifySuccess('Perfil actualizado correctamente');

// ❌ ERROR (Rojo - 4 segundos)
// import { notifyError } from '../services/notificationService.jsx';
// notifyError('Error al guardar');
// notifyError('Error al eliminar la cuenta');
// notifyError('Ocurrió un problema inesperado');

// ⚠️ ADVERTENCIA (Amarillo - 3.5 segundos)
// import { notifyWarning } from '../services/notificationService.jsx';
// notifyWarning('No hay stock disponible');
// notifyWarning('Calcula el reembolso primero');
// notifyWarning('Por favor verifica los datos');

// ℹ️ INFORMACIÓN (Azul - 3 segundos)
// import { notifyInfo } from '../services/notificationService.jsx';
// notifyInfo('Operación completada');
// notifyInfo('Información importante');

// ⏳ CARGA (Gris - Sin límite)
// import { notifyLoading, dismissNotification } from '../services/notificationService.jsx';
// const id = notifyLoading('Procesando...');
// dismissNotification(id); // Cuando termine

// CONFIRMACIONES DISPONIBLES:

// ⚠️ CONFIRMACIÓN ESTÁNDAR (Amarillo)
// import { confirmAsync } from '../services/confirmService.jsx';
// const confirmed = await confirmAsync('¿Estás seguro de continuar?');
// if (confirmed) {
//   // Hacer algo...
// }

// 🗑️ CONFIRMACIÓN DE ELIMINACIÓN (Rojo)
// const confirmed = await confirmAsync('¿Deseas eliminar esto?', 'delete');
// if (confirmed) {
//   // Eliminar...
//   notifySuccess('Elemento eliminado correctamente');
// }

// FLUJO COMPLETO EJEMPLO:
/*
const handleDelete = async (id) => {
  // 1. Mostrar confirmación con tipo 'delete' (botón rojo)
  const confirmed = await confirmAsync('¿Eliminar esta cuenta?', 'delete');
  
  if (!confirmed) return; // Usuario canceló
  
  try {
    // 2. Hacer la operación
    await api.delete(`/items/${id}`);
    
    // 3. Actualizar estado
    setItems(items.filter(i => i.id !== id));
    
    // 4. Mostrar notificación de éxito (automática, verde)
    notifySuccess('Cuenta eliminada correctamente');
    
  } catch (error) {
    // 5. Si hay error, mostrar notificación roja
    notifyError('Error al eliminar la cuenta');
  }
};
*/

export const NotificationDemo = () => {
  return (
    <div className="p-8 bg-black min-h-screen space-y-8">
      <div>
        <h1 className="text-4xl font-bold text-white mb-2">🎨 Sistema de Notificaciones Profesional</h1>
        <p className="text-gray-400">Tema Negro/Verde con Notificaciones Automáticas</p>
      </div>

      {/* Notificación de Éxito */}
      <div>
        <h3 className="text-white font-bold mb-3 text-lg">✅ Notificación de Éxito</h3>
        <div className="bg-zinc-900 border border-green-500/30 text-green-400 px-5 py-3 rounded-lg shadow-2xl shadow-black/50 flex items-center gap-3 max-w-md">
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
          </svg>
          <span className="text-sm font-medium">Cuenta eliminada exitosamente</span>
        </div>
      </div>

      {/* Notificación de Error */}
      <div>
        <h3 className="text-white font-bold mb-3 text-lg">❌ Notificación de Error</h3>
        <div className="bg-zinc-900 border border-red-500/30 text-red-400 px-5 py-3 rounded-lg shadow-2xl shadow-black/50 flex items-center gap-3 max-w-md">
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          <span className="text-sm font-medium">Error al guardar los datos</span>
        </div>
      </div>

      {/* Notificación de Advertencia */}
      <div>
        <h3 className="text-white font-bold mb-3 text-lg">⚠️ Notificación de Advertencia</h3>
        <div className="bg-zinc-900 border border-yellow-500/30 text-yellow-400 px-5 py-3 rounded-lg shadow-2xl shadow-black/50 flex items-center gap-3 max-w-md">
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          <span className="text-sm font-medium">No hay stock disponible</span>
        </div>
      </div>

      {/* Notificación de Información */}
      <div>
        <h3 className="text-white font-bold mb-3 text-lg">ℹ️ Notificación de Información</h3>
        <div className="bg-zinc-900 border border-blue-500/30 text-blue-400 px-5 py-3 rounded-lg shadow-2xl shadow-black/50 flex items-center gap-3 max-w-md">
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
          </svg>
          <span className="text-sm font-medium">Operación completada</span>
        </div>
      </div>

      {/* Confirmación de Eliminación */}
      <div>
        <h3 className="text-white font-bold mb-3 text-lg">🗑️ Diálogo de Confirmación (Eliminación)</h3>
        <div className="bg-zinc-900 border border-zinc-700 rounded-lg shadow-2xl shadow-black/80 p-6 max-w-sm">
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0 p-2 rounded-lg bg-zinc-800/50 text-red-500">
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="flex-1">
              <h3 className="text-white font-bold text-base mb-1">Confirmar acción</h3>
              <p className="text-gray-300 text-sm leading-relaxed">¿Estás seguro de que deseas eliminar esta cuenta?</p>
              <div className="flex gap-2 justify-end mt-4">
                <button className="px-4 py-2 text-sm font-medium text-gray-300 bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-all duration-200">
                  Cancelar
                </button>
                <button className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-all duration-200">
                  Confirmar
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Confirmación Estándar */}
      <div>
        <h3 className="text-white font-bold mb-3 text-lg">⚠️ Diálogo de Confirmación (Estándar)</h3>
        <div className="bg-zinc-900 border border-zinc-700 rounded-lg shadow-2xl shadow-black/80 p-6 max-w-sm">
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0 p-2 rounded-lg bg-zinc-800/50 text-yellow-500">
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="flex-1">
              <h3 className="text-white font-bold text-base mb-1">Confirmar acción</h3>
              <p className="text-gray-300 text-sm leading-relaxed">¿Deseas actualizar la información del cliente?</p>
              <div className="flex gap-2 justify-end mt-4">
                <button className="px-4 py-2 text-sm font-medium text-gray-300 bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-all duration-200">
                  Cancelar
                </button>
                <button className="px-4 py-2 text-sm font-medium text-white bg-green-600 hover:bg-green-700 rounded-lg transition-all duration-200">
                  Confirmar
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Características */}
      <div className="bg-zinc-900 border border-green-500/30 p-6 rounded-lg mt-8">
        <h3 className="text-white font-bold text-lg mb-4">✨ Características del Sistema</h3>
        <ul className="space-y-2 text-gray-300">
          <li>✓ Tema profesional Negro/Verde personalizado</li>
          <li>✓ 5 tipos de notificaciones con colores diferenciados</li>
          <li>✓ Confirmaciones inteligentes (warning/delete)</li>
          <li>✓ Notificaciones automáticas después de confirmación</li>
          <li>✓ Sin bloquear la interfaz (a diferencia de alert/confirm)</li>
          <li>✓ Desaparición automática según el tipo</li>
          <li>✓ Sombras y backdrop blur profesional</li>
          <li>✓ Compatible con tu diseño actual</li>
        </ul>
      </div>
    </div>
  );
};

export default NotificationDemo;
