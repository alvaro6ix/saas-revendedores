import { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuthStore } from '../store/authStore';
import { notifySuccess, notifyError, notifyInfo, notifyWarning } from '../services/notificationService.jsx';
import { confirmAsync } from '../services/confirmService.jsx';
import { Loader2, User, Phone, Calculator, Search, X, Pencil, Trash2, Save, CheckCircle, AlertTriangle, Users, DollarSign, Calendar, Layers, Clock } from 'lucide-react';
import { sendWhatsappReminder } from '../utils/whatsapp';
import { differenceInDays, startOfDay, parseISO, format, addDays } from 'date-fns'; 
import { es } from 'date-fns/locale';

const WhatsAppIcon = ({ size = 18 }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className="fill-current"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>
);

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const { user } = useAuthStore();

  const [refundModalOpen, setRefundModalOpen] = useState(false);
  const [selectedService, setSelectedService] = useState(null);
  const [refundData, setRefundData] = useState({ price: '', totalDays: '', daysUsed: '', result: null, dailyRate: null });
  const [registeringRefund, setRegisteringRefund] = useState(false); 

  const [editingService, setEditingService] = useState(null);
  const [editForm, setEditForm] = useState({ 
      customer_name: '', customer_phone: '', due_date: '', pin: '', price: '', duration: 30 
  });

  useEffect(() => { fetchCustomers(); }, []);

  const fetchCustomers = async () => {
    try {
      const res = await api.get('/accounts');
      processCustomerData(res.data);
    } catch (error) { console.error(error); } finally { setLoading(false); }
  };

  const processCustomerData = (accountsData) => {
      const groups = {};
      accountsData.forEach(account => {
          account.profiles.forEach(profile => {
              if ((profile.status === 'ocupado' || profile.status === 'caido') && profile.customer_name) {
                  let groupKey = profile.customer_phone ? profile.customer_phone.replace(/\D/g, '') : profile.customer_name.trim().toLowerCase();
                  if (!groupKey) groupKey = 'sin_datos';
                  if (!groups[groupKey]) {
                      groups[groupKey] = { uniqueNames: new Set(), phone: profile.customer_phone || 'Sin número', total_services: 0, active_services: [] };
                  }
                  groups[groupKey].uniqueNames.add(profile.customer_name.trim());
                  groups[groupKey].total_services += 1;
                  groups[groupKey].active_services.push({
                      id: profile.id,
                      customer_name: profile.customer_name,
                      customer_phone: profile.customer_phone,
                      due_date: profile.due_date,
                      pin: profile.pin,
                      latest_sale: profile.latest_sale,
                      account: { id: account.id, email: account.email, platform: { name: account.platform?.name || 'Desconocido', logo_url: account.platform?.logo_url, default_price: account.platform?.default_price } }
                  });
              }
          });
      });
      const customersArray = Object.values(groups).map(group => {
          const namesList = Array.from(group.uniqueNames);
          return { ...group, mainName: namesList.join(' / '), isMultiUser: namesList.length > 1 };
      });
      setCustomers(customersArray.sort((a, b) => a.mainName.localeCompare(b.mainName)));
  };

  const parseLocal = (dateString) => {
      if (!dateString) return new Date();
      try { const [year, month, day] = dateString.substring(0, 10).split('-').map(Number); return new Date(year, month - 1, day); } catch (e) { return new Date(); }
  };

  // --- LÓGICA DE REEMBOLSO ---
  const handleRegisterRefund = async () => {
      if (!refundData.result || parseFloat(refundData.result) <= 0) return notifyWarning("Calcula el reembolso primero.");
      const confirmed = await confirmAsync('Se dará de baja el servicio. ¿Continuar?');
      if (!confirmed) return;
      setRegisteringRefund(true);
      try {
          await api.post('/refunds', { amount: parseFloat(refundData.result), customer_name: selectedService.clientName, platform_name: selectedService.account?.platform?.name });
          await api.post(`/profiles/${selectedService.id}/release`);
          notifySuccess('Reembolso registrado.');
          setRefundModalOpen(false);
          fetchCustomers();
      } catch (error) { notifyError('Error al registrar.'); } finally { setRegisteringRefund(false); }
  };

  const calculateRefund = () => {
      const price = parseFloat(refundData.price);
      const daysUsed = parseInt(refundData.daysUsed);
      const totalDays = parseInt(refundData.totalDays);
      if (!price || isNaN(daysUsed) || !totalDays) return;
      const dailyRate = price / totalDays;
      const daysRemaining = totalDays - daysUsed;
      const refund = daysRemaining > 0 ? dailyRate * daysRemaining : 0;
      setRefundData({ ...refundData, result: refund.toFixed(2), daysRemaining, dailyRate: dailyRate.toFixed(2) });
  };

  const openRefundModal = (clientName, service) => {
      setSelectedService({ ...service, clientName });
      let autoPrice = service.latest_sale?.amount || service.account?.platform?.default_price || '';
      let autoTotalDays = 30;
      let autoDaysUsed = '';
      if (service.latest_sale) {
          const saleDate = startOfDay(parseISO(service.latest_sale.created_at));
          const today = startOfDay(new Date());
          if (service.due_date) {
              const dueDate = startOfDay(parseLocal(service.due_date));
              const calcDays = differenceInDays(dueDate, saleDate);
              autoTotalDays = calcDays > 0 ? calcDays : 30;
          }
          const used = differenceInDays(today, saleDate);
          autoDaysUsed = used >= 0 ? used : 0;
      }
      setRefundData({ price: autoPrice, totalDays: autoTotalDays, daysUsed: autoDaysUsed, result: null, dailyRate: null });
      setRefundModalOpen(true);
  };

  // --- EDICIÓN Y RENOVACIÓN ---
  const handleEditClick = (service) => {
      setEditingService(service);
      setEditForm({ 
          customer_name: service.customer_name || '', 
          customer_phone: service.customer_phone || '', 
          due_date: service.due_date ? service.due_date.substring(0, 10) : '', 
          pin: service.pin || '',
          price: service.account?.platform?.default_price || '',
          duration: 30 // Default para cálculos
      });
  };

  // NUEVO: Funciones para botones rápidos (Copia de Accounts.jsx)
  const setDurationPlan = (months) => {
      const days = months * 30;
      const basePrice = editingService.account?.platform?.default_price || 0;
      const estimatedPrice = (basePrice * months).toFixed(2); 
      
      // Calcular nueva fecha sumando a la FECHA DE VENCIMIENTO ACTUAL
      let baseDate = new Date();
      if (editingService.due_date) {
          const currentDue = parseLocal(editingService.due_date);
          // Si no ha vencido, sumamos desde el vencimiento. Si ya venció, desde hoy.
          if (currentDue > new Date()) baseDate = currentDue;
      }
      
      const newDate = addDays(baseDate, days);
      
      setEditForm(prev => ({ 
          ...prev, 
          duration: days, 
          price: estimatedPrice,
          due_date: format(newDate, 'yyyy-MM-dd')
      }));
  };

  const handleUpdateService = async (e) => {
      e.preventDefault();
      try { 
          // 1. Detectar Renovación
          let isRenewal = false;
          if (editingService.due_date) {
              const oldDate = parseLocal(editingService.due_date);
              const newDate = parseLocal(editForm.due_date);
              
              // Solo si la nueva fecha es mayor, preguntamos
              if (newDate > oldDate) {
                  const confirmMsg = `Se detectó una renovación. Estás aumentando la fecha. ¿Deseas registrar el cobro de $${editForm.price || '0.00'}?`;
                  const confirmed = await confirmAsync(confirmMsg);
                  if (!confirmed) {
                      // CORRECCIÓN CRÍTICA: Si cancela, NO hacemos nada.
                      return; 
                  }
                  isRenewal = true;
              }
          }

          // 2. Crear Venta (Solo si se confirmó renovación)
          if (isRenewal) {
              await api.post('/sales', {
                  account_id: editingService.account.id,
                  profile_id: editingService.id,
                  customer_name: editForm.customer_name,
                  customer_phone: editForm.customer_phone,
                  amount: parseFloat(editForm.price) || 0,
                  duration_days: parseInt(editForm.duration) || 30
              });
          }

          // 3. Actualizar Perfil (Fecha y Datos)
          await api.put(`/profiles/${editingService.id}`, { ...editForm, status: 'ocupado' }); 
          
          if (isRenewal) notifySuccess('¡Renovación exitosa y venta registrada!');
          else notifySuccess('¡Datos del cliente actualizados!');
          
          setEditingService(null); 
          fetchCustomers(); 
      } catch (error) { 
          console.error(error);
          notifyError('Error: ' + (error.response?.data?.message || error.message)); 
      }
  };

  const handleDeleteService = async (serviceId, platformName) => {
      const confirmed = await confirmAsync(`\u00bfEliminar el servicio de ${platformName}?`, 'delete');
      if (!confirmed) return;
      try { 
        await api.post(`/profiles/${serviceId}/release`);
        notifySuccess('Servicio eliminado correctamente');
        fetchCustomers();
      } catch (error) { notifyError('Error al eliminar'); }
  };

  const filteredCustomers = customers.filter(c => {
      const term = searchTerm.toLowerCase();
      return c.mainName?.toLowerCase().includes(term) || c.phone?.includes(term);
  });

  if (loading) return <div className="p-20 text-center"><Loader2 className="animate-spin inline text-primary" size={40}/></div>;

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div><h2 className="text-3xl font-bold text-white">Cartera de Clientes 👥</h2><p className="text-zinc-400">Agrupados por teléfono (Familia).</p></div>
        <div className="relative group w-full md:w-auto">
            <input type="text" placeholder="Buscar..." className="bg-dark-input border border-zinc-700 text-white pl-10 pr-4 py-2 rounded-xl focus:ring-2 focus:ring-primary outline-none w-full md:w-64" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            <Search className="absolute left-3 top-2.5 text-zinc-500" size={18} />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCustomers.map((client, index) => (
              <div key={index} className="bg-dark-card border border-zinc-800 rounded-2xl overflow-hidden hover:border-zinc-600 transition-all shadow-lg">
                  <div className="p-4 bg-zinc-900/50 border-b border-zinc-800 flex justify-between items-start">
                      <div className="flex items-start gap-3">
                          <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold shrink-0">{client.isMultiUser ? <Users size={20}/> : (client.mainName?.charAt(0).toUpperCase() || <User size={20}/>)}</div>
                          <div><h3 className="font-bold text-white leading-tight mb-1">{client.mainName}</h3><div className="flex items-center gap-1 text-xs text-zinc-400 bg-black/40 px-2 py-0.5 rounded w-fit"><Phone size={10} /> {client.phone}</div></div>
                      </div>
                      <span className="bg-zinc-800 text-zinc-300 text-xs px-2 py-1 rounded-full font-bold whitespace-nowrap">{client.total_services} Serv.</span>
                  </div>
                  <div className="p-4 space-y-3">
                      {client.active_services.map(service => (
                          <div key={service.id} className="flex flex-col gap-2 bg-black/20 p-2 rounded-lg border border-zinc-800/50">
                              <div className="flex justify-between items-center">
                                  <div className="flex items-center gap-2 overflow-hidden">
                                      <img src={service.account?.platform?.logo_url} className="w-6 h-6 rounded bg-black object-contain"/>
                                      <div className="truncate"><div className="text-xs text-white font-medium flex items-center gap-2">{service.account?.platform?.name}{client.isMultiUser && (<span className="text-[9px] bg-zinc-800 px-1.5 rounded text-zinc-400 border border-zinc-700">{service.customer_name}</span>)}</div><div className="text-[10px] text-zinc-500">{service.account?.email}</div></div>
                                  </div>
                                  <div className="flex gap-1">
                                      <button onClick={() => handleEditClick(service)} className="text-zinc-500 hover:text-blue-400 p-1.5 rounded-lg"><Pencil size={14} /></button>
                                      <button onClick={() => handleDeleteService(service.id, service.account?.platform?.name)} className="text-zinc-500 hover:text-red-400 p-1.5 rounded-lg"><Trash2 size={14} /></button>
                                  </div>
                              </div>
                              <div className="flex gap-2 pt-2 border-t border-zinc-800/50 justify-end">
                                  <button onClick={() => sendWhatsappReminder(service.customer_name, client.phone, service.account?.platform?.name, service.due_date, user?.business_name || user?.name)} className="flex items-center gap-1 text-[10px] bg-green-500/10 text-green-400 px-2 py-1 rounded hover:bg-green-500/20"><WhatsAppIcon size={12} /> Cobrar</button>
                                  <button onClick={() => openRefundModal(service.customer_name, service)} className="flex items-center gap-1 text-[10px] bg-red-500/10 text-red-400 px-2 py-1 rounded hover:bg-red-500/20"><Calculator size={12} /> Reembolsar</button>
                              </div>
                          </div>
                      ))}
                  </div>
              </div>
          ))}
      </div>
      
      {/* MODAL EDITAR SERVICIO MEJORADO */}
      {editingService && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-[60]">
             <div className="bg-dark-card border border-zinc-700 p-6 rounded-2xl w-full max-w-sm shadow-2xl">
                <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2"><Pencil className="text-primary" size={20}/> Editar / Renovar</h3>
                
                <form onSubmit={handleUpdateService} className="space-y-4">
                    
                    {/* BOTONES RÁPIDOS DE RENOVACIÓN */}
                    <div className="bg-zinc-900/50 border border-zinc-800 p-3 rounded-xl">
                        <label className="text-xs text-green-400 font-bold block mb-2 flex items-center gap-1"><Layers size={12}/> RENOVACIÓN RÁPIDA</label>
                        <div className="grid grid-cols-4 gap-1.5 mb-2">
                            <button type="button" onClick={() => setDurationPlan(1)} className="bg-zinc-800 hover:bg-zinc-700 text-white text-[10px] py-1.5 rounded border border-zinc-700">1 Mes</button>
                            <button type="button" onClick={() => setDurationPlan(3)} className="bg-zinc-800 hover:bg-zinc-700 text-white text-[10px] py-1.5 rounded border border-zinc-700">3 Meses</button>
                            <button type="button" onClick={() => setDurationPlan(6)} className="bg-zinc-800 hover:bg-zinc-700 text-white text-[10px] py-1.5 rounded border border-zinc-700">6 Meses</button>
                            <button type="button" onClick={() => setDurationPlan(12)} className="bg-zinc-800 hover:bg-zinc-700 text-white text-[10px] py-1.5 rounded border border-zinc-700">1 Año</button>
                        </div>
                    </div>

                    <div><label className="text-xs text-zinc-400 block mb-1">Nombre</label><input type="text" className="w-full bg-dark-input border border-zinc-700 text-white rounded-lg p-2.5" value={editForm.customer_name} onChange={e => setEditForm({...editForm, customer_name: e.target.value})} /></div>
                    <div><label className="text-xs text-zinc-400 block mb-1">Teléfono</label><input type="text" className="w-full bg-dark-input border border-zinc-700 text-white rounded-lg p-2.5" value={editForm.customer_phone} onChange={e => setEditForm({...editForm, customer_phone: e.target.value})} /></div>
                    
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="text-xs text-zinc-400 block mb-1">Vencimiento</label>
                            <input type="date" className="w-full bg-dark-input border border-zinc-700 text-white rounded-lg p-2.5 [color-scheme:dark]" value={editForm.due_date} onChange={e => setEditForm({...editForm, due_date: e.target.value})} />
                        </div>
                        <div>
                            <label className="text-xs text-zinc-400 block mb-1">PIN</label>
                            <input type="text" maxLength="5" className="w-full bg-dark-input border border-zinc-700 text-white rounded-lg p-2.5 text-center font-mono" value={editForm.pin} onChange={e => setEditForm({...editForm, pin: e.target.value})} />
                        </div>
                    </div>

                    {/* CAMPO DE PRECIO (Calculado) */}
                    <div className="bg-zinc-900/50 p-3 rounded-xl border border-zinc-800">
                        <label className="text-xs font-bold text-green-400 block mb-1 flex items-center gap-1"><DollarSign size={12}/> Precio a Cobrar</label>
                        <div className="flex gap-2 items-center">
                            <input type="number" step="0.01" className="w-full bg-black border border-zinc-700 text-white rounded-lg p-2 font-bold" 
                                value={editForm.price} onChange={e => setEditForm({...editForm, price: e.target.value})} placeholder="0.00"/>
                            <span className="text-[10px] text-zinc-500 w-24 leading-tight">Calculado automáticamente.</span>
                        </div>
                    </div>

                    <div className="flex justify-end gap-2 mt-4 pt-2 border-t border-zinc-800">
                        <button type="button" onClick={() => setEditingService(null)} className="text-zinc-400 text-sm px-3">Cancelar</button>
                        <button type="submit" className="bg-primary hover:bg-primary-hover text-white text-sm px-4 py-2 rounded-lg font-bold flex items-center gap-2"><Save size={14}/> Guardar</button>
                    </div>
                </form>
             </div>
        </div>
      )}

      {/* MODAL REEMBOLSO (Sin cambios) */}
      {refundModalOpen && selectedService && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-white text-black w-full max-w-sm rounded-lg shadow-2xl p-0 overflow-hidden relative">
                <div className="bg-zinc-100 p-4 border-b border-dashed border-zinc-300 text-center">
                    <h3 className="font-bold text-lg uppercase tracking-wider">Comprobante de Reembolso</h3>
                    <p className="text-xs text-zinc-500 font-mono">{user?.business_name || 'HUAYRA MX'} - SOPORTE</p>
                    <button onClick={() => setRefundModalOpen(false)} className="absolute top-2 right-2 text-zinc-400 hover:text-red-500"><X size={20}/></button>
                </div>
                <div className="p-6 space-y-4">
                    <div className="flex gap-3 items-center bg-zinc-50 p-3 rounded border border-zinc-200">
                         <img src={selectedService.account?.platform?.logo_url} className="w-10 h-10 object-contain"/>
                         <div><p className="font-bold text-sm">{selectedService.account?.platform?.name}</p><p className="text-xs text-zinc-500">{selectedService.account?.email}</p><p className="text-xs font-bold text-zinc-600 mt-0.5">Cliente: {selectedService.clientName}</p></div>
                    </div>
                    <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="text-[10px] font-bold text-zinc-400 uppercase">Pagado ($)</label>
                                <input type="number" className="w-full bg-zinc-100 border border-zinc-300 rounded p-2 text-sm font-bold opacity-60 cursor-not-allowed" 
                                    value={refundData.price} readOnly />
                            </div>
                            <div>
                                <label className="text-[10px] font-bold text-zinc-400 uppercase">Plan (Días)</label>
                                <input type="number" className="w-full bg-zinc-100 border border-zinc-300 rounded p-2 text-sm opacity-60 cursor-not-allowed" 
                                    value={refundData.totalDays} readOnly />
                            </div>
                        </div>
                        <div>
                            <label className="text-[10px] font-bold text-zinc-400 uppercase">Días Usados</label>
                            <input type="number" className="w-full bg-zinc-100 border border-zinc-300 rounded p-2 text-sm" value={refundData.daysUsed} onChange={e => setRefundData({...refundData, daysUsed: e.target.value})} placeholder="0" />
                        </div>
                        <button onClick={calculateRefund} className="w-full bg-black hover:bg-zinc-800 text-white font-bold py-2 rounded text-sm uppercase tracking-wide">Calcular Devolución</button>
                    </div>
                    {refundData.result !== null && (
                        <div className="border-t-2 border-dashed border-zinc-300 pt-4 mt-4">
                            <div className="flex justify-between text-xs text-zinc-500 mb-1"><span>Costo Diario:</span><span>${refundData.dailyRate} / día</span></div>
                            <div className="flex justify-between text-xs text-zinc-500 mb-1"><span>Tiempo Restante:</span><span>{refundData.daysRemaining} días</span></div>
                            <div className="flex justify-between items-end mt-3 mb-4"><span className="font-bold text-sm text-zinc-800 uppercase">Total a Reembolsar:</span><span className="font-mono text-3xl font-bold text-black">${refundData.result}</span></div>
                            
                            <button onClick={handleRegisterRefund} disabled={registeringRefund} className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded text-sm flex items-center justify-center gap-2 shadow-lg">
                                {registeringRefund ? <Loader2 className="animate-spin"/> : <><CheckCircle size={16}/> Registrar y Dar de Baja</>}
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
      )}
    </div>
  );
}