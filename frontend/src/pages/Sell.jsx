import { useEffect, useState } from 'react';
import api from '../services/api';
import { notifySuccess, notifyError, notifyInfo, notifyWarning } from '../services/notificationService.jsx';
// IMPORTANTE: Importamos el store para obtener el nombre de tu negocio
import { useAuthStore } from '../store/authStore'; 
import { Loader2, User, Zap, CheckCircle, ShoppingBag, Plus, Trash2, Copy, MonitorPlay, MessageCircle, ClipboardCheck, Banknote } from 'lucide-react';
import { addDays, format, startOfDay } from 'date-fns';
import { useNavigate } from 'react-router-dom';

export default function Sell() {
  const navigate = useNavigate();
  const { user } = useAuthStore(); // Obtenemos tus datos (nombre de negocio)
  const [loading, setLoading] = useState(true);
  
  // Datos
  const [accounts, setAccounts] = useState([]);
  const [platforms, setPlatforms] = useState([]);
  const [paymentMethods, setPaymentMethods] = useState([]); // Lista de bancos
  
  // Estado de la Vista
  const [viewMode, setViewMode] = useState('combo'); 
  
  // Carrito y Cliente
  const [cart, setCart] = useState([]);
  const [customer, setCustomer] = useState({ name: '', phone: '' });
  
  // Estado Final
  const [purchasedItems, setPurchasedItems] = useState(null);
  const [selectedBankId, setSelectedBankId] = useState(''); // Banco seleccionado para el mensaje

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      // Ahora cargamos también los métodos de pago (banksRes)
      const [accRes, platRes, banksRes] = await Promise.all([
          api.get('/accounts'), 
          api.get('/platforms'),
          api.get('/payment-methods')
      ]);
      setAccounts(accRes.data);
      setPlatforms(platRes.data);
      setPaymentMethods(banksRes.data);
      
      // Si hay bancos, seleccionamos el primero por defecto
      if (banksRes.data.length > 0) {
          setSelectedBankId(banksRes.data[0].id);
      }
    } catch (error) { console.error(error); } finally { setLoading(false); }
  };

  const parseLocal = (dateString) => {
      if (!dateString) return new Date();
      const [year, month, day] = dateString.substring(0, 10).split('-').map(Number);
      return new Date(year, month - 1, day);
  };

  // --- LÓGICA DE STOCK (CON FILTRO DE DAÑADOS) ---
  const getRealStock = (platformId, type) => {
      const today = startOfDay(new Date());
      
      const validAccounts = accounts.filter(acc => {
          const isSamePlatform = parseInt(acc.platform_id) === parseInt(platformId);
          const cutDate = parseLocal(acc.cut_date);
          const isActive = acc.status !== 'damaged'; 

          return isSamePlatform && cutDate >= today && isActive;
      });

      let physicalStock = 0;
      if (type === 'profile') {
          validAccounts.forEach(acc => {
              if (acc.platform?.price_type !== 'account') {
                  physicalStock += acc.profiles.filter(p => p.status === 'libre').length;
              }
          });
      } else {
          validAccounts.forEach(acc => {
              if (acc.platform?.price_type === 'account') {
                  const allFree = acc.profiles.every(p => p.status === 'libre');
                  if (allFree) physicalStock++;
              }
          });
      }

      const inCart = cart.filter(item => parseInt(item.platform.id) === parseInt(platformId) && item.type === type).length;
      return Math.max(0, physicalStock - inCart);
  };

  const addToCart = (platform, type) => {
      const stock = getRealStock(platform.id, type);
      if (stock <= 0) return notifyWarning(`No hay stock disponible (Las cuentas dañadas no cuentan).`);

      const newItem = {
          id: Date.now(), platform, type, duration: 30,
          price: platform.default_price || '',
          due_date: format(addDays(new Date(), 30), 'yyyy-MM-dd'), pin: ''
      };
      setCart([...cart, newItem]);
  };

  const updateCartItem = (id, field, value) => {
      setCart(cart.map(item => {
          if (item.id === id) return { ...item, [field]: value };
          return item;
      }));
  };

  const setItemDuration = (id, months) => {
      const days = months * 30;
      setCart(cart.map(item => {
          if (item.id === id) {
              const basePrice = parseFloat(item.platform.default_price) || 0;
              const suggestedPrice = (basePrice * months).toFixed(2);
              const newDate = format(addDays(new Date(), days), 'yyyy-MM-dd');
              return { ...item, duration: days, due_date: newDate, price: suggestedPrice };
          }
          return item;
      }));
  };

  const removeCartItem = (id) => setCart(cart.filter(i => i.id !== id));

  // --- GENERADOR DE TICKET (CORREGIDO Y MEJORADO) ---
  const generateReceiptText = () => {
      if (!purchasedItems) return '';
      
      // 1. Saludo personalizado
      let text = `*HOLA ${customer.name.toUpperCase()}!* 👋\nAquí tienes tu compra:\n\n`;
      
      // 2. Detalles de productos
      purchasedItems.forEach(item => {
          text += `━━━━━━━━━━━━━━━━\n`;
          text += `📺 *${item.platformName}* (${item.type === 'account' ? 'Completa' : 'Perfil'})\n`;
          text += `📧 Usuario: ${item.email}\n`;
          text += `🔑 Clave: ${item.password}\n`;
          if (item.type === 'profile') {
              text += `👤 Perfil: ${item.profileName}\n`;
              if (item.pin) text += `📌 PIN: ${item.pin}\n`;
          }
          text += `📅 Vence: ${item.dueDate}\n`;
      });
      text += `━━━━━━━━━━━━━━━━\n`;

      // 3. DATOS BANCARIOS (Nuevo)
      if (selectedBankId) {
          const bank = paymentMethods.find(b => b.id === parseInt(selectedBankId));
          if (bank) {
              text += `\n💰 *MÉTODO DE PAGO:*\n`;
              text += `🏦 *${bank.bank_name}*\n`;
              text += `👤 ${bank.account_holder}\n`;
              if (bank.account_number) text += `💳 Tarjeta: ${bank.account_number}\n`;
              if (bank.clabe) text += `🔢 CLABE: ${bank.clabe}\n`;
              text += `━━━━━━━━━━━━━━━━\n`;
          }
      }

      // 4. Despedida con TU nombre de negocio
      text += `\nGracias por tu preferencia! 🚀\n*${user?.business_name?.toUpperCase() || 'HUAYRA MX'}*`;
      return text;
  };

  const handleCopyReceipt = () => {
      const text = generateReceiptText();
      navigator.clipboard.writeText(text);
      notifySuccess('¡Ticket copiado al portapapeles!');
  };

  const handleWhatsAppReceipt = () => {
      const text = generateReceiptText();
      const phone = customer.phone?.replace(/\D/g, '');
      if (!phone) return notifyWarning('No hay número de teléfono registrado.');
      const url = `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
      window.open(url, '_blank');
  };

  // --- PROCESAR VENTA ---
  const findStockForCart = () => {
      const today = startOfDay(new Date());
      const assignments = [];
      const usedProfileIds = new Set(); 

      for (const item of cart) {
          const candidates = accounts.filter(acc => {
              const cutDate = parseLocal(acc.cut_date);
              const isValidDate = cutDate >= today;
              const isSameId = parseInt(acc.platform_id) === parseInt(item.platform.id);
              const isActive = acc.status !== 'damaged'; 

              let typeMatch = false;
              if (item.type === 'profile') typeMatch = acc.platform?.price_type !== 'account';
              else typeMatch = acc.platform?.price_type === 'account';

              return isSameId && isValidDate && typeMatch && isActive;
          });

          candidates.sort((a, b) => new Date(a.cut_date) - new Date(b.cut_date));

          let found = null;
          for (const acc of candidates) {
              if (item.type === 'profile') {
                  const freeProfile = acc.profiles.find(p => p.status === 'libre' && !usedProfileIds.has(p.id));
                  if (freeProfile) {
                      found = { profile: freeProfile, account: acc };
                      usedProfileIds.add(freeProfile.id);
                      break;
                  }
              } else {
                  const allFree = acc.profiles.every(p => p.status === 'libre' && !usedProfileIds.has(p.id));
                  if (allFree && acc.profiles.length > 0) {
                      found = { profile: acc.profiles[0], account: acc }; 
                      acc.profiles.forEach(p => usedProfileIds.add(p.id));
                      break;
                  }
              }
          }

          if (found) assignments.push({ ...item, target: found });
          else { notifyWarning(`Sin stock (o cuentas dañadas) para ${item.platform.name}.`); return null; }
      }
      return assignments;
  };

  const handleProcessSale = async (e) => {
      e.preventDefault();
      if (!customer.name) return notifyWarning("Ingresa el nombre del cliente");
      if (cart.length === 0) return notifyWarning("El carrito está vacío");

      setLoading(true);
      const assignments = findStockForCart();
      if (!assignments) { setLoading(false); return; }

      try {
          const results = [];
          for (const item of assignments) {
              await api.post('/sales', {
                  account_id: item.target.account.id,
                  profile_id: item.target.profile.id,
                  customer_name: customer.name,
                  customer_phone: customer.phone,
                  amount: parseFloat(item.price),
                  duration_days: parseInt(item.duration),
                  sale_type: item.type
              });

              if (item.type === 'profile') {
                  await api.put(`/profiles/${item.target.profile.id}`, {
                      customer_name: customer.name,
                      customer_phone: customer.phone,
                      due_date: item.due_date,
                      pin: item.pin,
                      status: 'ocupado'
                  });
              } else {
                  for (const p of item.target.account.profiles) {
                      await api.put(`/profiles/${p.id}`, {
                          customer_name: customer.name,
                          customer_phone: customer.phone,
                          due_date: item.due_date,
                          status: 'ocupado'
                      });
                  }
              }

              results.push({
                  platformName: item.platform.name,
                  logo: item.platform.logo_url,
                  email: item.target.account.email,
                  password: item.target.account.password, 
                  profileName: item.target.profile.profile_number,
                  pin: item.pin || item.target.profile.pin,
                  dueDate: item.due_date,
                  type: item.type
              });
          }
          setPurchasedItems(results); 
          setCart([]);
          fetchData(); 
      } catch (error) { console.error(error); notifyError("Error procesando venta."); } finally { setLoading(false); }
  };

  if (loading) return <div className="p-20 text-center"><Loader2 className="animate-spin inline text-primary" size={40}/></div>;

  // --- VISTA RECIBO FINAL ---
  if (purchasedItems) {
      return (
          <div className="max-w-3xl mx-auto">
              <div className="bg-green-500/10 border border-green-500/50 p-6 rounded-2xl mb-6 text-center">
                  <h2 className="text-2xl font-bold text-green-400 flex justify-center items-center gap-2"><CheckCircle /> ¡Venta Exitosa!</h2>
                  <p className="text-zinc-400 mb-4">La venta se ha registrado correctamente.</p>
                  
                  {/* SELECTOR DE BANCO (NUEVO) */}
                  <div className="mb-4 max-w-sm mx-auto">
                      <label className="text-xs text-zinc-400 block mb-1">Elige dónde debe pagar el cliente:</label>
                      <div className="relative">
                        <Banknote className="absolute left-3 top-2.5 text-zinc-500" size={16}/>
                        <select 
                            value={selectedBankId} 
                            onChange={(e) => setSelectedBankId(e.target.value)}
                            className="w-full bg-zinc-900 border border-zinc-700 text-white rounded-lg p-2 pl-9 outline-none focus:border-green-500"
                        >
                            {paymentMethods.length === 0 && <option value="">Sin métodos de pago registrados</option>}
                            {paymentMethods.map(bank => (
                                <option key={bank.id} value={bank.id}>
                                    {bank.bank_name} - {bank.account_number || bank.clabe || bank.account_holder}
                                </option>
                            ))}
                        </select>
                      </div>
                  </div>

                  <div className="flex justify-center gap-4">
                      <button onClick={handleCopyReceipt} className="flex items-center gap-2 bg-zinc-800 hover:bg-zinc-700 text-white px-4 py-2 rounded-lg font-bold transition-all border border-zinc-600"><ClipboardCheck size={18} /> Copiar Todo</button>
                      <button onClick={handleWhatsAppReceipt} className="flex items-center gap-2 bg-green-600 hover:bg-green-500 text-white px-4 py-2 rounded-lg font-bold transition-all shadow-lg shadow-green-900/20"><MessageCircle size={18} /> Enviar WhatsApp</button>
                  </div>
              </div>
              <div className="space-y-4">
                  {purchasedItems.map((item, idx) => (
                      <div key={idx} className="bg-dark-card border border-zinc-700 p-6 rounded-xl flex flex-col md:flex-row gap-6 items-start shadow-lg">
                          <img src={item.logo} className="w-16 h-16 bg-black rounded-xl object-contain p-2 border border-zinc-700"/>
                          <div className="flex-1 space-y-2 w-full">
                              <h3 className="font-bold text-xl text-white">{item.platformName} <span className="text-xs bg-zinc-800 px-2 py-1 rounded text-zinc-400 font-normal">{item.type === 'account' ? 'Completa' : 'Perfil'}</span></h3>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-black/30 p-3 rounded-lg border border-zinc-800">
                                  <div className="flex flex-col"><span className="text-[10px] text-zinc-500 uppercase font-bold">Correo</span><div className="flex items-center gap-2"><span className="text-sm text-white select-all">{item.email}</span><Copy size={12} className="text-zinc-500 hover:text-white cursor-pointer" onClick={() => navigator.clipboard.writeText(item.email)}/></div></div>
                                  <div className="flex flex-col"><span className="text-[10px] text-zinc-500 uppercase font-bold">Contraseña</span><div className="flex items-center gap-2"><span className="text-sm text-white font-mono select-all">{item.password}</span><Copy size={12} className="text-zinc-500 hover:text-white cursor-pointer" onClick={() => navigator.clipboard.writeText(item.password)}/></div></div>
                              </div>
                              <div className="flex gap-4 text-sm text-zinc-300">
                                  <span>Perfil: <b className="text-white">{item.profileName}</b></span>
                                  {item.pin && <span>PIN: <b className="text-white font-mono">{item.pin}</b></span>}
                                  <span className="text-orange-400">Vence: {item.dueDate}</span>
                              </div>
                          </div>
                      </div>
                  ))}
              </div>
              <div className="flex justify-center gap-4 mt-8">
                  <button onClick={() => navigate('/customers')} className="text-zinc-400 hover:text-white">Ir a Clientes</button>
                  <button onClick={() => { setPurchasedItems(null); setCart([]); setCustomer({name:'', phone:''}); setViewMode('combo'); }} className="bg-primary hover:bg-primary-hover text-white px-6 py-3 rounded-xl font-bold shadow-lg">Nueva Venta</button>
              </div>
          </div>
      );
  }

  // --- VISTA CARRITO ---
  if (cart.length > 0) {
      const totalPrice = cart.reduce((sum, item) => sum + (parseFloat(item.price) || 0), 0);
      const availableProfiles = platforms.filter(p => getRealStock(p.id, 'profile') > 0);
      const availableAccounts = platforms.filter(p => getRealStock(p.id, 'account') > 0);

      return (
          <div className="max-w-5xl mx-auto">
              <button onClick={() => setCart([])} className="mb-4 text-zinc-400 hover:text-white text-sm">← Cancelar y Volver</button>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  <div className="lg:col-span-2 space-y-6">
                      <h2 className="text-2xl font-bold text-white flex items-center gap-2"><ShoppingBag className="text-primary"/> Tu Combo</h2>
                      {cart.map((item) => (
                          <div key={item.id} className="bg-dark-card border border-zinc-700 p-4 rounded-xl flex flex-col gap-4 shadow-lg relative">
                              <button onClick={() => removeCartItem(item.id)} className="absolute top-3 right-3 text-zinc-500 hover:text-red-500"><Trash2 size={18}/></button>
                              <div className="flex items-center gap-4 border-b border-zinc-800 pb-3">
                                  <img src={item.platform.logo_url} className="w-12 h-12 object-contain bg-black rounded-lg p-1 border border-zinc-700"/>
                                  <div><h3 className="font-bold text-white">{item.platform.name}</h3><span className="text-xs bg-zinc-800 px-2 py-1 rounded text-zinc-400 border border-zinc-700">{item.type === 'account' ? 'Cuenta Completa' : 'Perfil'}</span></div>
                              </div>
                              <div className="space-y-3">
                                  <div className="flex gap-1 mb-2">
                                      {[1, 3, 6, 12].map(m => ( <button key={m} onClick={() => setItemDuration(item.id, m)} className="flex-1 text-[10px] bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-white py-1 rounded transition-colors">{m === 12 ? '1A' : `${m}M`}</button> ))}
                                  </div>
                                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-black/20 p-3 rounded-lg">
                                      <div><label className="text-[9px] text-zinc-500 block">Días</label><input type="number" className="w-full bg-dark-input border border-zinc-600 rounded p-1 text-xs text-white" value={item.duration} onChange={e => updateCartItem(item.id, 'duration', e.target.value)} /></div>
                                      <div><label className="text-[9px] text-zinc-500 block">Precio</label><input type="number" className="w-full bg-dark-input border border-zinc-600 rounded p-1 text-xs text-green-400 font-bold" value={item.price} onChange={e => updateCartItem(item.id, 'price', e.target.value)} /></div>
                                      {item.type === 'profile' && (<div><label className="text-[9px] text-zinc-500 uppercase font-bold">PIN</label><input type="text" className="w-full bg-dark-input border border-zinc-600 text-white rounded p-1.5 text-center text-sm font-mono" value={item.pin} onChange={e => updateCartItem(item.id, 'pin', e.target.value)} placeholder="****" /></div>)}
                                      <div><label className="text-[10px] text-zinc-500 uppercase font-bold">Vence</label><div className="text-xs text-zinc-300 mt-2">{item.due_date}</div></div>
                                  </div>
                              </div>
                          </div>
                      ))}
                      <div className="space-y-4">
                          {availableProfiles.length > 0 && (
                              <div className="border border-zinc-800 rounded-xl p-4 bg-zinc-900/30">
                                  <h4 className="text-xs font-bold text-zinc-500 uppercase mb-3 flex items-center gap-2"><User size={12}/> Agregar Perfil</h4>
                                  <div className="flex flex-wrap gap-2">{availableProfiles.map(p => ( <button key={p.id} onClick={() => addToCart(p, 'profile')} className="flex items-center gap-2 bg-zinc-800 hover:bg-zinc-700 text-white px-3 py-1.5 rounded-full text-xs transition-all border border-zinc-700"><img src={p.logo_url} className="w-4 h-4 object-contain"/> {p.name} <Plus size={12}/></button> ))}</div>
                              </div>
                          )}
                          {availableAccounts.length > 0 && (
                              <div className="border border-zinc-800 rounded-xl p-4 bg-zinc-900/30">
                                  <h4 className="text-xs font-bold text-zinc-500 uppercase mb-3 flex items-center gap-2"><MonitorPlay size={12}/> Agregar Cuenta Completa</h4>
                                  <div className="flex flex-wrap gap-2">{availableAccounts.map(p => ( <button key={p.id} onClick={() => addToCart(p, 'account')} className="flex items-center gap-2 bg-zinc-800 hover:bg-zinc-700 text-white px-3 py-1.5 rounded-full text-xs transition-all border border-zinc-700"><img src={p.logo_url} className="w-4 h-4 object-contain"/> {p.name} <Plus size={12}/></button> ))}</div>
                              </div>
                          )}
                      </div>
                  </div>
                  <div className="space-y-6">
                      <div className="bg-dark-card border border-zinc-700 p-6 rounded-2xl shadow-xl sticky top-6">
                          <h3 className="font-bold text-white mb-4">Datos del Cliente</h3>
                          <div className="space-y-3">
                              <div><label className="text-xs text-zinc-400">Nombre</label><input type="text" className="w-full bg-dark-input border border-zinc-600 text-white rounded-lg p-2.5" value={customer.name} onChange={e => setCustomer({...customer, name: e.target.value})} placeholder="Ej: Juan Pérez" /></div>
                              <div><label className="text-xs text-zinc-400">WhatsApp</label><input type="text" className="w-full bg-dark-input border border-zinc-600 text-white rounded-lg p-2.5" value={customer.phone} onChange={e => setCustomer({...customer, phone: e.target.value})} placeholder="55..." /></div>
                          </div>
                          <div className="mt-6 pt-6 border-t border-zinc-700">
                              <div className="flex justify-between items-center mb-4"><span className="text-zinc-400">Total a Pagar</span><span className="text-3xl font-bold text-white">${totalPrice.toFixed(2)}</span></div>
                              <button onClick={handleProcessSale} className="w-full bg-primary hover:bg-primary-hover text-white font-bold py-3 rounded-xl shadow-lg shadow-primary/20 flex justify-center gap-2"><CheckCircle /> Confirmar Venta</button>
                          </div>
                      </div>
                  </div>
              </div>
          </div>
      );
  }

  // --- VISTA SELECTOR INICIAL ---
  const profileOptions = platforms.filter(p => getRealStock(p.id, 'profile') > 0);
  const accountOptions = platforms.filter(p => getRealStock(p.id, 'account') > 0);

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div><h2 className="text-3xl font-bold text-white flex items-center gap-2"><Zap className="text-yellow-400 fill-current"/> Venta Rápida</h2><p className="text-zinc-400">Selecciona el modo de venta.</p></div>
        <div className="bg-zinc-900 p-1 rounded-xl flex border border-zinc-800">
             <button onClick={() => setViewMode('profile')} className={`px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-all ${viewMode === 'profile' ? 'bg-blue-600 text-white shadow' : 'text-zinc-400 hover:text-white'}`}><User size={16}/> Solo Perfiles</button>
             <button onClick={() => setViewMode('account')} className={`px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-all ${viewMode === 'account' ? 'bg-purple-600 text-white shadow' : 'text-zinc-400 hover:text-white'}`}><MonitorPlay size={16}/> Cuentas Completas</button>
             <button onClick={() => setViewMode('combo')} className={`px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-all ${viewMode === 'combo' ? 'bg-gradient-to-r from-orange-500 to-red-500 text-white shadow' : 'text-zinc-400 hover:text-white'}`}><ShoppingBag size={16}/> Armar Combo</button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {(viewMode === 'combo' || viewMode === 'profile') && (
              <div className="space-y-4">
                 <h3 className="text-xl font-bold text-white flex items-center gap-2 border-b border-zinc-800 pb-2"><User className="text-blue-400"/> Perfiles Individuales</h3>
                 <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                     {profileOptions.map(plat => (
                         <button key={plat.id} onClick={() => addToCart(plat, 'profile')} className="bg-dark-card border border-zinc-800 hover:border-blue-500 p-3 rounded-xl flex flex-col items-center gap-2 transition-all group">
                             <img src={plat.logo_url} className="w-10 h-10 object-contain"/>
                             <span className="text-sm font-bold text-white">{plat.name}</span>
                             <span className="text-[10px] bg-blue-500/10 text-blue-400 px-2 rounded-full border border-blue-500/20">{getRealStock(plat.id, 'profile')} disp.</span>
                         </button>
                     ))}
                     {profileOptions.length === 0 && <p className="text-zinc-500 text-sm">No hay perfiles disponibles.</p>}
                 </div>
              </div>
          )}
          {(viewMode === 'combo' || viewMode === 'account') && (
              <div className="space-y-4">
                 <h3 className="text-xl font-bold text-white flex items-center gap-2 border-b border-zinc-800 pb-2"><MonitorPlay className="text-purple-400"/> Cuentas Completas</h3>
                 <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                     {accountOptions.map(plat => (
                         <button key={plat.id} onClick={() => addToCart(plat, 'account')} className="bg-dark-card border border-zinc-800 hover:border-purple-500 p-3 rounded-xl flex flex-col items-center gap-2 transition-all group">
                             <img src={plat.logo_url} className="w-10 h-10 object-contain"/>
                             <span className="text-sm font-bold text-white">{plat.name}</span>
                             <span className="text-[10px] bg-purple-500/10 text-purple-400 px-2 rounded-full border border-purple-500/20">{getRealStock(plat.id, 'account')} disp.</span>
                         </button>
                     ))}
                     {accountOptions.length === 0 && <p className="text-zinc-500 text-sm">No hay cuentas completas.</p>}
                 </div>
              </div>
          )}
      </div>
    </div>
  );
}