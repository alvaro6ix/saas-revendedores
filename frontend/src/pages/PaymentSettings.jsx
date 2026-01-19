import { useState, useEffect } from 'react';
import api from '../services/api';
import { notifySuccess, notifyError, notifyInfo, notifyWarning } from '../services/notificationService.jsx';
import { confirmAsync } from '../services/confirmService.jsx';
// 1. Importamos el store para obtener tu nombre
import { useAuthStore } from '../store/authStore';
import { CreditCard, Trash2, Edit2, Plus, Save, Banknote, Smartphone, Loader2 } from 'lucide-react';

export default function PaymentSettings() {
  const [methods, setMethods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  // 2. Obtenemos los datos del usuario
  const { user } = useAuthStore();
  
  // Estado del formulario
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    bank_name: '',
    account_holder: '',
    account_number: '',
    clabe: ''
  });

  // Cargar cuentas al iniciar
  useEffect(() => {
    fetchMethods();
  }, []);

  const fetchMethods = async () => {
    try {
      const res = await api.get('/payment-methods');
      setMethods(res.data);
    } catch (error) {
      console.error("Error cargando cuentas:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        // Modo Edición
        await api.put(`/payment-methods/${editingId}`, form);
      } else {
        // Modo Creación
        await api.post('/payment-methods', form);
      }
      // Limpiar y recargar
      setForm({ bank_name: '', account_holder: '', account_number: '', clabe: '' });
      setEditingId(null);
      fetchMethods();
    } catch (error) {
      notifyError("Error al guardar: " + (error.response?.data?.message || "Verifica los datos"));
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (method) => {
    setEditingId(method.id);
    setForm({
      bank_name: method.bank_name,
      account_holder: method.account_holder,
      account_number: method.account_number || '',
      clabe: method.clabe || ''
    });
    // Scroll suave hacia el formulario
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    const confirmed = await confirmAsync('\u00bfEstas seguro de que deseas eliminar esta cuenta?', 'delete');
    if (!confirmed) return;
    try {
      await api.delete(`/payment-methods/${id}`);
      setMethods(methods.filter(m => m.id !== id));
      notifySuccess('Cuenta de pago eliminada correctamente');
    } catch (error) {
      notifyError('No se pudo eliminar');
    }
  };

  const handleCancel = () => {
    setEditingId(null);
    setForm({ bank_name: '', account_holder: '', account_number: '', clabe: '' });
  };

  return (
    <div className="p-6 max-w-6xl mx-auto text-zinc-100">
      <header className="mb-8">
        <h1 className="text-3xl font-black tracking-tight flex items-center gap-3">
          <Banknote className="text-green-500" size={32} />
          Mis Métodos de Pago
        </h1>
        <p className="text-zinc-400 mt-2">Administra las cuentas donde recibirás los pagos de tus clientes.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* COLUMNA 1: FORMULARIO DE REGISTRO */}
        <div className="lg:col-span-1">
          <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl sticky top-6 shadow-xl shadow-black/50">
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              {editingId ? <Edit2 size={18} className="text-yellow-500"/> : <Plus size={18} className="text-green-500"/>}
              {editingId ? 'Editar Cuenta' : 'Nueva Cuenta'}
            </h2>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-zinc-500 uppercase">Banco</label>
                <input 
                  type="text" 
                  placeholder="Ej: BBVA, Santander, Spin..." 
                  className="w-full bg-black border border-zinc-800 rounded-xl p-3 text-white focus:border-green-500 outline-none"
                  value={form.bank_name}
                  onChange={e => setForm({...form, bank_name: e.target.value})}
                  required
                />
              </div>

              <div>
                <label className="text-xs font-bold text-zinc-500 uppercase">Titular</label>
                <input 
                  type="text" 
                  placeholder="Nombre completo" 
                  className="w-full bg-black border border-zinc-800 rounded-xl p-3 text-white focus:border-green-500 outline-none"
                  value={form.account_holder}
                  onChange={e => setForm({...form, account_holder: e.target.value})}
                  required
                />
              </div>

              <div>
                <label className="text-xs font-bold text-zinc-500 uppercase">Tarjeta (16 dígitos)</label>
                <div className="relative">
                    <CreditCard className="absolute left-3 top-3 text-zinc-600" size={18} />
                    <input 
                    type="text" 
                    placeholder="**** **** **** ****" 
                    className="w-full bg-black border border-zinc-800 rounded-xl p-3 pl-10 text-white focus:border-green-500 outline-none"
                    value={form.account_number}
                    onChange={e => setForm({...form, account_number: e.target.value})}
                    maxLength={20}
                    />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-zinc-500 uppercase">CLABE (18 dígitos)</label>
                <input 
                  type="text" 
                  placeholder="Para transferencias..." 
                  className="w-full bg-black border border-zinc-800 rounded-xl p-3 text-white focus:border-green-500 outline-none"
                  value={form.clabe}
                  onChange={e => setForm({...form, clabe: e.target.value})}
                  maxLength={18}
                />
              </div>

              <div className="flex gap-2 pt-2">
                {editingId && (
                  <button 
                    type="button" 
                    onClick={handleCancel}
                    className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-white py-3 rounded-xl font-bold transition-colors"
                  >
                    Cancelar
                  </button>
                )}
                <button 
                  type="submit" 
                  disabled={saving}
                  className="flex-1 bg-green-600 hover:bg-green-500 text-black font-bold py-3 rounded-xl transition-all shadow-lg shadow-green-900/20 flex justify-center items-center gap-2"
                >
                  {saving ? <Loader2 className="animate-spin" size={20}/> : <Save size={20}/>}
                  {editingId ? 'Actualizar' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* COLUMNA 2: LISTA DE TARJETAS Y VISTA PREVIA */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* LISTA DE CUENTAS */}
          <div className="grid gap-4">
            {loading ? (
              <p className="text-zinc-500 animate-pulse">Cargando tus cuentas...</p>
            ) : methods.length === 0 ? (
              <div className="bg-zinc-900/50 border border-dashed border-zinc-800 rounded-3xl p-8 text-center">
                <p className="text-zinc-500">Aún no has registrado ninguna cuenta.</p>
              </div>
            ) : (
              methods.map((method) => (
                <div key={method.id} className="group relative bg-zinc-900 border border-zinc-800 p-6 rounded-3xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 hover:border-zinc-700 transition-all">
                  
                  {/* Icono de Banco */}
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-zinc-800 rounded-2xl flex items-center justify-center text-green-500">
                      <Banknote size={24} />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg text-white">{method.bank_name}</h3>
                      <p className="text-zinc-400 text-sm">{method.account_holder}</p>
                      
                      <div className="flex flex-wrap gap-2 mt-2">
                        {method.account_number && (
                            <span className="text-xs bg-zinc-950 px-2 py-1 rounded border border-zinc-800 text-zinc-300 font-mono flex items-center gap-1">
                                <CreditCard size={12}/> {method.account_number}
                            </span>
                        )}
                        {method.clabe && (
                            <span className="text-xs bg-zinc-950 px-2 py-1 rounded border border-zinc-800 text-zinc-300 font-mono">
                                CLABE: {method.clabe}
                            </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Acciones */}
                  <div className="flex gap-2">
                    <button 
                      onClick={() => handleEdit(method)}
                      className="p-2 text-zinc-500 hover:text-white hover:bg-zinc-800 rounded-xl transition-colors"
                      title="Editar"
                    >
                      <Edit2 size={20} />
                    </button>
                    <button 
                      onClick={() => handleDelete(method.id)}
                      className="p-2 text-zinc-500 hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-colors"
                      title="Eliminar"
                    >
                      <Trash2 size={20} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* VISTA PREVIA WHATSAPP (CORREGIDA) */}
          {methods.length > 0 && (
            <div className="bg-gradient-to-br from-green-900/20 to-zinc-900 border border-green-500/20 p-6 rounded-3xl mt-8">
              <h3 className="text-green-400 font-bold mb-3 flex items-center gap-2">
                <Smartphone size={20} />
                Así se enviará a tus clientes
              </h3>
              <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800 font-mono text-sm text-zinc-300 relative">
                <div className="absolute -top-2 -right-2 bg-green-500 text-black text-[10px] font-bold px-2 py-1 rounded-full">EJEMPLO</div>
                {/* AQUI ESTÁ EL CAMBIO: Usamos user?.business_name */}
                <p>Hola! 👋 Gracias por tu compra en <strong>{user?.business_name || 'Huayra Mx'}</strong>.</p>
                <p className="mt-2">Puedes realizar tu pago de <strong>$150.00</strong> a la siguiente cuenta:</p>
                <p className="mt-2 text-white">
                    🏦 {methods[0].bank_name}<br/>
                    👤 {methods[0].account_holder}<br/>
                    {methods[0].account_number ? `💳 ${methods[0].account_number}` : ''}<br/>
                    {methods[0].clabe ? `🔢 CLABE: ${methods[0].clabe}` : ''}
                </p>
                <p className="mt-2">Envíanos tu comprobante por aquí. 📸</p>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}