import { useEffect, useState, useRef } from 'react';
import api from '../../services/api';
import { notifySuccess, notifyError, notifyInfo, notifyWarning } from '../../services/notificationService.jsx';
import { confirmAsync } from '../../services/confirmService.jsx';
import { Link } from 'react-router-dom';
import { 
    Plus, Search, X, Edit2, Trash2, Save, Loader2, 
    User, Smartphone, Building, Lock, Upload, Power, ShieldAlert, ArrowLeft, Calendar, Camera
} from 'lucide-react';

export default function Tenants() {
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTenant, setEditingTenant] = useState(null);
  const [creatingSubFor, setCreatingSubFor] = useState(null); // ID del revendedor padre
  const [form, setForm] = useState({ 
      name: '', email: '', password: '', 
      business_name: '', whatsapp_number: '', 
      is_active: true,
      subscription_expires_at: '',
      parent_id: null // Nuevo: para sub-revendedores
  });

  // Imagen
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => { fetchTenants(); }, []);

  const fetchTenants = async () => {
    try {
      const res = await api.get('/tenants');
      setTenants(res.data);
    } catch (error) { console.error(error); } finally { setLoading(false); }
  };

  const getRemainingDays = (date) => {
    if (!date) return 0;
    const diff = new Date(date) - new Date();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  };

  const handleFileChange = (e) => {
      const file = e.target.files[0];
      if (file) {
          setSelectedFile(file);
          setPreviewUrl(URL.createObjectURL(file));
      }
  };

  const handleSubmit = async (e) => {
      e.preventDefault();
      
      // Para subs, la contraseña es OBLIGATORIA (es su acceso único)
      if (creatingSubFor && !form.password) {
          notifyWarning('La contraseña es obligatoria para sub-revendedores');
          return;
      }
      
      const payload = new FormData();
      payload.append('name', form.name);
      payload.append('email', form.email);
      payload.append('business_name', form.business_name);
      payload.append('whatsapp_number', form.whatsapp_number || '');
      payload.append('is_active', form.is_active ? '1' : '0');
      payload.append('subscription_expires_at', form.subscription_expires_at);
      
      // Nuevo: Si estamos creando un sub-revendedor, agregar parent_id
      if (creatingSubFor) {
          payload.append('parent_id', creatingSubFor);
      }
      
      // Solo agregamos password si el usuario escribió algo
      if (form.password) payload.append('password', form.password);
      
      // Agregamos el archivo de imagen si existe uno seleccionado
      if (selectedFile) payload.append('logo_file', selectedFile);

      try {
          if (editingTenant) {
              // IMPORTANTE: Laravel requiere _method PUT para procesar archivos vía FormData
              payload.append('_method', 'PUT');
              const res = await api.post(`/tenants/${editingTenant.id}`, payload, { 
                  headers: { 'Content-Type': 'multipart/form-data' }
              });
              setTenants(tenants.map(t => t.id === editingTenant.id ? res.data : t));
          } else {
              const res = await api.post('/tenants', payload, { 
                  headers: { 'Content-Type': 'multipart/form-data' }
              });
              setTenants([res.data, ...tenants]);
          }
          closeModal();
          notifySuccess(creatingSubFor ? 'Sub-revendedor creado con éxito' : editingTenant ? 'Cambios guardados' : 'Revendedor creado con éxito');
      } catch (error) { 
          notifyError(error.response?.data?.message || 'Error al guardar cambios'); 
      }
  };

  const openModal = (tenant = null) => {
      setSelectedFile(null); // Limpiar archivo seleccionado previo
      if (tenant) {
          setEditingTenant(tenant);
          setForm({ 
              name: tenant.name || '', 
              email: tenant.email || '', 
              password: '', 
              business_name: tenant.business_name || '', 
              whatsapp_number: tenant.whatsapp_number || '', 
              is_active: Boolean(tenant.is_active),
              subscription_expires_at: tenant.subscription_expires_at ? tenant.subscription_expires_at.split(' ')[0] : ''
          });
          setPreviewUrl(tenant.logo_url);
      } else {
          setEditingTenant(null);
          const nextMonth = new Date();
          nextMonth.setDate(nextMonth.getDate() + 30);
          setForm({ 
              name: '', email: '', password: '', business_name: '', whatsapp_number: '', is_active: true,
              subscription_expires_at: nextMonth.toISOString().split('T')[0]
          });
          setPreviewUrl(null);
      }
      setIsModalOpen(true);
  };

  const closeModal = () => { 
    setIsModalOpen(false); 
    setEditingTenant(null);
    setCreatingSubFor(null); // Limpiar estado de sub-revendedor
    setSelectedFile(null);
    setPreviewUrl(null);
  };

  // Función para abrir modal de crear sub-revendedor
  const openCreateSubModal = (parentId) => {
      const parent = tenants.find(t => t.id === parentId);
      if (!parent) return;
      
      setCreatingSubFor(parentId);
      setEditingTenant(null);
      
      // Pre-llenar con datos del padre
      setForm({ 
          name: parent.name, // Del padre (solo lectura)
          email: '', // Campo editable
          password: '', // Campo editable
          business_name: parent.business_name, // Del padre (solo lectura)
          whatsapp_number: '', // Campo editable
          is_active: true,
          subscription_expires_at: parent.subscription_expires_at.split(' ')[0], // Del padre (solo lectura)
          parent_id: parentId
      });
      setPreviewUrl(parent.logo_url);
      setSelectedFile(null);
      setIsModalOpen(true);
  };

  const filteredTenants = tenants.filter(t => 
      t.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
      t.business_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-zinc-950 text-white p-4 md:p-8">
      <div className="space-y-6 pb-20">
        <div>
            <Link to="/dashboard" className="inline-flex items-center gap-2 text-zinc-400 hover:text-white transition-colors text-sm font-medium hover:bg-zinc-900 px-3 py-2 rounded-lg">
                <ArrowLeft size={18} /> Volver al Dashboard
            </Link>
        </div>

        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div><h2 className="text-3xl font-bold text-white">Revendedores</h2><p className="text-zinc-400 text-sm">Control de acceso y vencimientos.</p></div>
            <button onClick={() => openModal()} className="bg-green-600 hover:bg-green-500 text-white px-6 py-2.5 rounded-xl flex items-center gap-2 font-bold shadow-lg shadow-green-900/20 transition-all active:scale-95"><Plus size={18}/> Nuevo Vendedor</button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTenants.map(tenant => {
                const daysLeft = getRemainingDays(tenant.subscription_expires_at);
                const subrevendedores = tenant.children || [];
                return (
                    <div key={tenant.id} className="bg-zinc-900 border rounded-2xl overflow-hidden shadow-lg border-zinc-800">
                        {/* REVENDEDOR PRINCIPAL */}
                        <div className="p-5 flex items-center gap-4 border-b border-zinc-800/50 bg-zinc-800/30">
                            <div className="w-14 h-14 rounded-full bg-black border border-zinc-700 overflow-hidden shrink-0 flex items-center justify-center">
                                {tenant.logo_url ? <img src={tenant.logo_url} className="w-full h-full object-cover"/> : <User className="text-zinc-600" size={24}/>}
                            </div>
                            <div className="min-w-0">
                                <h3 className="font-bold text-white truncate">{tenant.business_name}</h3>
                                <div className={`text-[10px] inline-flex items-center gap-1 px-2 py-0.5 rounded mt-1 font-bold ${daysLeft <= 0 ? 'bg-red-500/10 text-red-500 border border-red-500/20' : daysLeft <= 5 ? 'bg-yellow-500/10 text-yellow-500 border border-yellow-500/20' : 'bg-green-500/10 text-green-500 border border-green-500/20'}`}>
                                    <Calendar size={10}/> {daysLeft <= 0 ? 'VENCIDO' : `QUEDAN ${daysLeft} DÍAS`}
                                </div>
                            </div>
                        </div>
                        <div className="p-4 space-y-2 text-sm text-zinc-400">
                            <p className="flex justify-between"><span>Dueño:</span> <span className="text-white">{tenant.name}</span></p>
                            <p className="flex justify-between"><span>Vence:</span> <span className="text-white font-mono">{new Date(tenant.subscription_expires_at).toLocaleDateString()}</span></p>
                        </div>
                        
                        {/* LISTA DE SUBREVENDEDORES */}
                        {subrevendedores.length > 0 && (
                            <div className="border-t border-zinc-800/50 p-3 bg-black/20">
                                <p className="text-[11px] font-bold text-zinc-500 uppercase mb-2">Sub-revendedores ({subrevendedores.length})</p>
                                <div className="space-y-1">
                                    {subrevendedores.map(sub => (
                                        <div key={sub.id} className="bg-zinc-800/30 p-2 rounded text-[11px] flex justify-between items-center">
                                            <span className="text-zinc-300">{sub.business_name}</span>
                                            <button onClick={() => openModal(sub)} className="text-zinc-500 hover:text-white transition-colors">
                                                <Edit2 size={12} />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                        
                        <div className="p-3 border-t border-zinc-800/50 flex gap-2">
                            <button onClick={() => openModal(tenant)} className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-white py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-all">
                                <Edit2 size={14}/> Editar
                            </button>
                            <button onClick={() => openCreateSubModal(tenant.id)} className="flex-1 bg-blue-600 hover:bg-blue-500 text-white py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-all">
                                <Plus size={14}/> Sub
                            </button>
                        </div>
                    </div>
                );
            })}
        </div>

        {isModalOpen && (
            <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                <div className="bg-zinc-900 border border-zinc-700 p-6 rounded-2xl w-full max-w-md shadow-2xl max-h-[90vh] overflow-y-auto custom-scrollbar">
                    <div className="flex justify-between items-center mb-6">
                        <h3 className="text-xl font-bold text-white">
                            {editingTenant ? 'Editar Vendedor' : creatingSubFor ? `Nuevo Sub-revendedor` : 'Nuevo Vendedor'}
                        </h3>
                        <button onClick={closeModal} className="text-zinc-500 hover:text-white transition-colors"><X/></button>
                    </div>
                    
                    <form onSubmit={handleSubmit} className="space-y-4">
                        
                        {/* SECCIÓN DE LOGO */}
                        <div className="flex flex-col items-center mb-4">
                            <div className="relative group">
                                <div className="w-24 h-24 rounded-full bg-black border-2 border-dashed border-zinc-700 flex items-center justify-center overflow-hidden">
                                    {previewUrl ? (
                                        <img src={previewUrl} className="w-full h-full object-cover" alt="Preview"/>
                                    ) : (
                                        <Upload className="text-zinc-600" size={24}/>
                                    )}
                                </div>
                                <button 
                                    type="button"
                                    onClick={() => fileInputRef.current.click()}
                                    className="absolute bottom-0 right-0 bg-green-600 p-2 rounded-full text-white shadow-lg hover:bg-green-500 transition-all"
                                >
                                    <Camera size={14}/>
                                </button>
                                <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />
                            </div>
                            <span className="text-[10px] text-zinc-500 mt-2">LOGO DEL VENDEDOR</span>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="text-xs text-zinc-400 mb-1 block">Nombre Dueño {creatingSubFor && <span className="text-[10px] text-zinc-500">(heredado)</span>}</label>
                                <input 
                                    readOnly={creatingSubFor ? true : false}
                                    required 
                                    className={`w-full bg-black border border-zinc-700 text-white rounded-lg p-2.5 outline-none focus:border-green-500 transition-all ${creatingSubFor ? 'opacity-60 cursor-not-allowed' : ''}`} 
                                    value={form.name} 
                                    onChange={e => !creatingSubFor && setForm({...form, name: e.target.value})}
                                />
                            </div>
                            <div>
                                <label className="text-xs text-zinc-400 mb-1 block">Nombre Negocio {creatingSubFor && <span className="text-[10px] text-zinc-500">(heredado)</span>}</label>
                                <input 
                                    readOnly={creatingSubFor ? true : false}
                                    required 
                                    className={`w-full bg-black border border-zinc-700 text-white rounded-lg p-2.5 outline-none focus:border-green-500 transition-all ${creatingSubFor ? 'opacity-60 cursor-not-allowed' : ''}`} 
                                    value={form.business_name} 
                                    onChange={e => !creatingSubFor && setForm({...form, business_name: e.target.value})}
                                />
                            </div>
                        </div>
                        
                        <div>
                            <label className="text-xs text-zinc-400 mb-1 block text-green-500 font-bold uppercase tracking-wider">Fecha de Próximo Corte {creatingSubFor && <span className="text-[10px] text-zinc-500 normal-case font-normal">(heredada)</span>}</label>
                            <input 
                                type="date" 
                                readOnly={creatingSubFor ? true : false}
                                required 
                                className={`w-full bg-black border border-green-900/50 text-white rounded-lg p-2.5 focus:border-green-500 outline-none transition-all ${creatingSubFor ? 'opacity-60 cursor-not-allowed' : ''}`} 
                                value={form.subscription_expires_at} 
                                onChange={e => !creatingSubFor && setForm({...form, subscription_expires_at: e.target.value})}
                            />
                        </div>

                        <div>
                            <label className="text-xs text-zinc-400 mb-1 block">WhatsApp (Notificaciones)</label>
                            <input className="w-full bg-black border border-zinc-700 text-white rounded-lg p-2.5 outline-none focus:border-green-500 transition-all" value={form.whatsapp_number} onChange={e => setForm({...form, whatsapp_number: e.target.value})} placeholder="521..."/>
                        </div>

                        <div className="bg-black/50 p-4 rounded-xl border border-zinc-800 space-y-3">
                             <h4 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Credenciales</h4>
                             <div>
                                <label className="text-xs text-zinc-400 mb-1 block">Correo de Acceso</label>
                                <input type="email" required className="w-full bg-zinc-900 border border-zinc-700 text-white rounded-lg p-2.5 outline-none focus:border-green-500" value={form.email} onChange={e => setForm({...form, email: e.target.value})}/>
                             </div>
                             <div>
                                <label className="text-xs text-zinc-400 mb-1 block">Contraseña {editingTenant ? '(Solo para cambiar)' : ''}</label>
                                <input type="password" placeholder={editingTenant ? "Dejar en blanco para mantener" : "Mínimo 6 caracteres"} className="w-full bg-zinc-900 border border-zinc-700 text-white rounded-lg p-2.5 outline-none focus:border-green-500" value={form.password} onChange={e => setForm({...form, password: e.target.value})}/>
                             </div>
                        </div>

                        <div className="flex items-center justify-between bg-black p-3 rounded-xl border border-zinc-800">
                            <span className="text-sm font-bold text-white">Estado de Cuenta</span>
                            <div className="flex items-center gap-2">
                                <span className={`text-[10px] font-bold ${form.is_active ? 'text-green-500' : 'text-red-500'}`}>{form.is_active ? 'ACTIVA' : 'SUSPENDIDA'}</span>
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input type="checkbox" checked={form.is_active} onChange={e => setForm({...form, is_active: e.target.checked})} className="sr-only peer"/>
                                    <div className="w-9 h-5 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-green-600"></div>
                                </label>
                            </div>
                        </div>

                        <button type="submit" className="w-full bg-green-600 hover:bg-green-500 text-white font-bold py-3 rounded-xl shadow-lg transition-all active:scale-95 shadow-green-900/20">
                            {editingTenant ? 'Guardar Cambios' : creatingSubFor ? 'Crear Sub-revendedor' : 'Crear Revendedor'}
                        </button>
                    </form>
                </div>
            </div>
        )}
      </div>
    </div>
  );
}