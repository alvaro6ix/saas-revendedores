import toast from 'react-hot-toast';
import { AlertTriangle, CheckCircle, X } from 'lucide-react';

/**
 * Componente de confirmación personalizado - Tema Profesional Negro/Verde
 */
const ConfirmationDialog = ({ message, onConfirm, onCancel, type = 'warning' }) => {
  const iconColor = type === 'delete' ? 'text-red-500' : 'text-yellow-500';
  const buttonColor = type === 'delete' ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700';
  
  return (
    <div className="bg-zinc-900 border border-zinc-700 rounded-lg shadow-2xl shadow-black/80 p-6 max-w-sm backdrop-blur-sm">
      <div className="flex items-start gap-4">
        <div className={`flex-shrink-0 p-2 rounded-lg bg-zinc-800/50 ${iconColor}`}>
          {type === 'delete' ? <AlertTriangle size={24} /> : <AlertTriangle size={24} />}
        </div>
        <div className="flex-1">
          <h3 className="text-white font-bold text-base mb-1">Confirmar acción</h3>
          <p className="text-gray-300 text-sm leading-relaxed">{message}</p>
          <div className="flex gap-2 justify-end mt-4">
            <button
              onClick={() => {
                toast.dismiss();
                onCancel?.();
              }}
              className="px-4 py-2 text-sm font-medium text-gray-300 bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-all duration-200"
            >
              Cancelar
            </button>
            <button
              onClick={() => {
                toast.dismiss();
                onConfirm?.();
              }}
              className={`px-4 py-2 text-sm font-medium text-white ${buttonColor} rounded-lg transition-all duration-200`}
            >
              Confirmar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Función para mostrar confirmación personalizada
 * Retorna una Promise que se resuelve con true/false
 * 
 * @param {string} message - Mensaje de confirmación
 * @param {string} type - Tipo: 'warning' o 'delete'
 * @returns {Promise<boolean>}
 */
export const confirmAsync = (message, type = 'warning') => {
  return new Promise((resolve) => {
    toast.custom((t) => (
      <ConfirmationDialog
        message={message}
        type={type}
        onConfirm={() => resolve(true)}
        onCancel={() => resolve(false)}
      />
    ), {
      duration: Infinity,
      position: 'top-center'
    });
  });
};

export default confirmAsync;
