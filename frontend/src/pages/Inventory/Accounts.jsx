import { useEffect, useState } from 'react';
import api from '../../services/api';
import { notifySuccess, notifyError, notifyInfo, notifyWarning } from '../../services/notificationService.jsx';
import { confirmAsync } from '../../services/confirmService.jsx';
import { 
    Plus, Trash2, Loader2, Copy, Eye, EyeOff, Calendar, 
    Pencil, User, Phone, RefreshCw, AlertTriangle, CheckCircle, Search, Filter, X, 
    DollarSign, Clock, Layers, PlayCircle, Music, Monitor, Shield, Grid, XCircle, ArrowRightLeft, Upload, Lock, Users
} from 'lucide-react';
import { differenceInDays, addDays, format, startOfDay } from 'date-fns'; 
import { es } from 'date-fns/locale'; 
import { useLocation } from 'react-router-dom';

export default function Accounts() {
  const [accounts, setAccounts] = useState([]);
  const [platforms, setPlatforms] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // --- FILTROS Y ESTADOS DE UI ---
  const [searchTerm, setSearchTerm] = useState('');
  const [filterPlatform, setFilterPlatform] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all'); 
  const [typeFilter, setTypeFilter] = useState('all'); 
  const [forcedAccountId, setForcedAccountId] = useState(null);

  const location = useLocation();

  // --- MODALES ---
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [viewingAccount, setViewingAccount] = useState(null);
  const [editingAccount, setEditingAccount] = useState(null);
  const [editingProfile, setEditingProfile] = useState(null);
  
  // Estados para reparación
  const [fixingProfile, setFixingProfile] = useState(null); // Perfil individual
  const [fixingAccount, setFixingAccount] = useState(null); // Cuenta completa (Para migración masiva)
  
  const [replacementCandidates, setReplacementCandidates] = useState([]); 
  const [accountCandidates, setAccountCandidates] = useState([]); 
  const [showReplacementList, setShowReplacementList] = useState(false); 

  // --- FORMULARIOS ---
  const [profileForm, setProfileForm] = useState({ 
      customer_name: '', customer_phone: '', due_date: '', pin: '', price: '', duration: 30 
  });

  const [formData, setFormData] = useState({
    platform_id: '', email: '', password: '', cut_date: '', total_profiles: 1, purchase_cost: ''
  });

  // --- ESTADOS AUXILIARES ---
  const [visiblePasswords, setVisiblePasswords] = useState({});
  const [visiblePins, setVisiblePins] = useState({});
  const [creating, setCreating] = useState(false);

  // --- DEFINICIÓN DE CATEGORÍAS ---
  const categories = [
    { id: 'all', label: 'Todo', icon: Grid },
    { id: 'streaming', label: 'Streaming', icon: PlayCircle },
    { id: 'music', label: 'Música', icon: Music },
    { id: 'software', label: 'Software', icon: Monitor },
    { id: 'vpn', label: 'VPN', icon: Shield },
    { id: 'other', label: 'Otros', icon: Layers },
  ];

  // --- UTILIDADES ---
  const parseLocal = (dateString) => {
      if (!dateString) return new Date();
      try {
        const [year, month, day] = dateString.substring(0, 10).split('-').map(Number);
        return new Date(year, month - 1, day);
      } catch (e) { return new Date(); }
  };

  const isSelectedPlatformAccountType = () => {
    if (!formData.platform_id) return false;
    const plat = platforms.find(p => p.id === parseInt(formData.platform_id));
    return plat?.price_type === 'account';
  };

  // --- CARGA DE DATOS ---
  const fetchData = async () => {
    try {
      const [accRes, platRes] = await Promise.all([api.get('/accounts'), api.get('/platforms')]);
      setAccounts(accRes.data);
      setPlatforms(platRes.data);
    } catch (error) { console.error(error); } finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  useEffect(() => {
    if (location.state?.search) setSearchTerm(location.state.search);
    if (location.state?.highlightId) setForcedAccountId(location.state.highlightId);
  }, [location]);

  // --- LÓGICA DE FILTRADO MAESTRA ---
  const filteredAccounts = accounts.filter(acc => {
    if (forcedAccountId) return acc.id === forcedAccountId;

    const category = acc.platform?.category || 'streaming'; 
    const matchesCategory = selectedCategory === 'all' ? true : category === selectedCategory;

    const priceType = acc.platform?.price_type || 'profile';
    const matchesType = typeFilter === 'all' ? true : priceType === typeFilter;

    const matchesPlatform = filterPlatform ? acc.platform_id === parseInt(filterPlatform) : true;
    
    const term = searchTerm.toLowerCase();
    const matchesSearch = 
        acc.email.toLowerCase().includes(term) || 
        acc.platform?.name.toLowerCase().includes(term) || 
        acc.profiles.some(p => 
            (p.customer_name && p.customer_name.toLowerCase().includes(term)) ||
            (p.customer_phone && p.customer_phone.includes(term))
        );
    
    return matchesCategory && matchesType && matchesPlatform && matchesSearch;
  });

  // --- HANDLERS ---
  const handleSearchChange = (val) => { setSearchTerm(val); if(forcedAccountId) setForcedAccountId(null); };
  const handleFilterChange = (val) => { setFilterPlatform(val); if(forcedAccountId) setForcedAccountId(null); };
  const clearSearch = () => { setSearchTerm(''); setForcedAccountId(null); };

  const handleOpenCreate = () => {
    setEditingAccount(null);
    setFormData({ platform_id: '', email: '', password: '', cut_date: '', total_profiles: 1, purchase_cost: '' });
    setIsFormOpen(true);
  };

  const handleOpenEdit = (acc) => {
    setEditingAccount(acc);
    const formattedDate = acc.cut_date ? acc.cut_date.substring(0, 10) : '';
    setFormData({
      platform_id: acc.platform_id, email: acc.email, password: acc.password, cut_date: formattedDate,
      total_profiles: acc.total_profiles, purchase_cost: acc.purchase_cost !== null ? acc.purchase_cost : '' 
    });
    setIsFormOpen(true);
  };

  const handlePlatformChange = (e) => {
    const platId = e.target.value;
    const plat = platforms.find(p => p.id === parseInt(platId));
    let newProfiles = 1; let newCost = '';
    if (plat) {
        if (plat.price_type === 'account') newProfiles = 1;
        if (!editingAccount && plat.default_price) newCost = plat.default_price;
    }
    if (editingAccount) { newProfiles = editingAccount.total_profiles; newCost = formData.purchase_cost; }
    setFormData({ ...formData, platform_id: platId, total_profiles: newProfiles, purchase_cost: newCost });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setCreating(true);
    const payload = {
        ...formData,
        purchase_cost: formData.purchase_cost === '' ? null : parseFloat(formData.purchase_cost),
        platform_id: parseInt(formData.platform_id),
        total_profiles: parseInt(formData.total_profiles)
    };
    try {
      if (editingAccount) {
        const res = await api.put(`/accounts/${editingAccount.id}`, payload);
        setAccounts(accounts.map(a => a.id === editingAccount.id ? res.data : a));
      } else {
        const res = await api.post('/accounts', payload);
        setAccounts([res.data, ...accounts]);
      }
      setIsFormOpen(false);
    } catch (error) { notifyError('Error al guardar.'); } finally { setCreating(false); }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
        const profilePayload = {
            customer_name: profileForm.customer_name?.trim() || null,
            customer_phone: profileForm.customer_phone?.trim() || null,
            due_date: (!profileForm.due_date || profileForm.due_date === '') ? null : profileForm.due_date,
            pin: profileForm.pin?.trim() || null,
            status: 'ocupado'
        };

        let isRenewal = false;
        
        if (editingProfile.status === 'ocupado' && editingProfile.due_date) {
            const oldDate = parseLocal(editingProfile.due_date);
            const newDate = parseLocal(profileForm.due_date);
            if (newDate > oldDate) {
                const confirmMsg = `Se detectó una renovación. Estás aumentando la fecha. ¿Deseas registrar el cobro de $${profileForm.price || '0.00'}?`;
                const confirmed = await confirmAsync(confirmMsg);
                if (!confirmed) {
                    return; 
                }
                isRenewal = true;
            }
        }

        if (editingProfile.status === 'libre' || isRenewal) {
            await api.post('/sales', {
                account_id: viewingAccount.id,
                profile_id: editingProfile.id,
                customer_name: profileForm.customer_name,
                customer_phone: profileForm.customer_phone,
                amount: parseFloat(profileForm.price) || 0,
                duration_days: parseInt(profileForm.duration) || 30
            });
        }

        const res = await api.put(`/profiles/${editingProfile.id}`, profilePayload);
        updateLocalProfile(editingProfile.id, res.data);
        setEditingProfile(null); 
        
        if (editingProfile.status === 'libre') notifySuccess('¡Venta registrada exitosamente!');
        if (isRenewal) notifySuccess('¡Renovación y cobro registrados!');

    } catch (error) { 
        console.error(error);
        const msg = error.response?.data?.message || 'Error al procesar. Verifica los datos.';
        notifyInfo(msg); 
    }
  };

  const setDurationPlan = (months) => {
      const days = months * 30;
      const basePrice = viewingAccount.platform?.default_price || 0;
      const estimatedPrice = (basePrice * months).toFixed(2); 
      handleDurationChange(days);
      setProfileForm(prev => ({ ...prev, price: estimatedPrice }));
  };

  const handleDurationChange = (days) => {
      setProfileForm(prev => ({ ...prev, duration: days }));
      if (!days || isNaN(parseInt(days))) return;
      try {
          let baseDate = new Date();
          if (editingProfile && editingProfile.status === 'ocupado' && editingProfile.due_date) {
             const currentDue = parseLocal(editingProfile.due_date);
             if (currentDue > new Date()) baseDate = currentDue;
          }
          const date = addDays(baseDate, parseInt(days));
          setProfileForm(prev => ({ ...prev, due_date: format(date, 'yyyy-MM-dd') }));
      } catch (e) { console.error("Error calculando fecha", e); }
  };

  // --- LÓGICA DE ESTADO DE CUENTA (CORREGIDA) ---
  const handleToggleStatus = async (account) => {
    // 1. Si la cuenta NO está dañada, preguntamos si se quiere reportar fallo.
    if (account.status !== 'damaged') {
        const confirmed = await confirmAsync('¿Marcar esta cuenta como dañada? No aparecerá para ventas y se marcará en rojo.');
        if (!confirmed) return;
        try {
            await api.put(`/accounts/${account.id}/status`);
            fetchData(); 
        } catch (error) { notifyError('Error al cambiar estado.'); }
    } 
    // 2. Si la cuenta YA está dañada, ABRIMOS EL MODAL DE OPCIONES (Reactivar vs Migrar)
    else {
        setFixingAccount(account);
        setShowReplacementList(false);
    }
  };

  // 3. Reactivar la misma cuenta (Opción A)
  const resolveAccountSame = async () => {
      try {
          await api.put(`/accounts/${fixingAccount.id}/status`); // Toggles back to active
          notifySuccess('Cuenta reactivada exitosamente.');
          setFixingAccount(null);
          fetchData();
      } catch (error) { notifyError('Error al reactivar.'); }
  };

  // 4. Preparar Migración Masiva (Opción B)
  const prepareAccountMigration = () => {
      const activeClients = fixingAccount.profiles.filter(p => (p.status === 'ocupado' || p.status === 'caido') && p.customer_name);
      const neededSlots = activeClients.length;

      if (neededSlots === 0) {
          notifyWarning("Esta cuenta no tiene clientes activos. Puedes reactivarla o eliminarla.");
          return;
      }

      // Buscar cuentas de la misma plataforma con suficiente espacio
      const candidates = accounts.filter(acc => 
          acc.id !== fixingAccount.id && // No la misma cuenta
          acc.platform_id === fixingAccount.platform_id && // Misma plataforma
          acc.status !== 'damaged' && // Que funcione
          (acc.profiles.filter(p => p.status === 'libre').length >= neededSlots) // Que quepan todos
      );

      setAccountCandidates(candidates);
      setShowReplacementList(true);
  };

  // 5. Ejecutar Migración Masiva
  const executeAccountMigration = async (targetAccount) => {
      const msg = `Se moverán ${fixingAccount.profiles.filter(p => p.customer_name).length} clientes a la cuenta ${targetAccount.email}. ¿Proceder?`;
      const confirmed = await confirmAsync(msg);
      if (!confirmed) return;

      try {
          const clientsToMove = fixingAccount.profiles.filter(p => p.customer_name);
          const freeSlots = targetAccount.profiles.filter(p => p.status === 'libre');

          // Iteramos y movemos uno por uno
          for (let i = 0; i < clientsToMove.length; i++) {
              const client = clientsToMove[i];
              const slot = freeSlots[i];

              // 1. Asignar cliente al nuevo slot (Mismo vencimiento)
              await api.put(`/profiles/${slot.id}`, {
                  customer_name: client.customer_name,
                  customer_phone: client.customer_phone,
                  due_date: client.due_date,
                  pin: client.pin,
                  status: 'ocupado'
              });

              // 2. Limpiar el perfil viejo
              await api.put(`/profiles/${client.id}`, {
                  customer_name: null,
                  customer_phone: null,
                  due_date: null,
                  pin: null,
                  status: 'caido' // Queda vacío
              });
          }

          notifySuccess('Migración masiva completada. La cuenta dañada ahora está vacía.');
          fetchData();
          setFixingAccount(null);
          setShowReplacementList(false);

      } catch (error) {
          console.error(error);
          notifyError('Error durante la migración.');
          fetchData();
      }
  };

  // --- LÓGICA DE REPARACIÓN DE PERFIL INDIVIDUAL ---
  const handleReportIssue = async (profileId) => {
    const confirmed = await confirmAsync('¿Marcar este perfil como dañado?');
    if (!confirmed) return;
    try {
        const res = await api.put(`/profiles/${profileId}`, { status: 'caido' });
        updateLocalProfile(profileId, res.data);
    } catch (error) { notifyError('Error'); }
  };

  const prepareReplacement = () => {
      if (!viewingAccount) return;
      const currentPlatformId = viewingAccount.platform_id;
      const candidates = [];

      accounts.forEach(acc => {
          if (acc.platform_id === currentPlatformId && acc.status !== 'damaged') {
              acc.profiles.forEach(p => {
                  if (p.status === 'libre') {
                      candidates.push({ 
                          ...p, 
                          accountEmail: acc.email, 
                          accountPassword: acc.password,
                          accountCutDate: acc.cut_date
                      });
                  }
              });
          }
      });

      setReplacementCandidates(candidates);
      setShowReplacementList(true);
  };

  const executeReplacement = async (newProfile) => {
      const msg = `Se moverá a ${fixingProfile.customer_name} al perfil ${newProfile.profile_number} de la cuenta ${newProfile.accountEmail}. Se conservará su fecha de vencimiento. ¿Proceder?`;
      const confirmed = await confirmAsync(msg);
      if (!confirmed) return;

      try {
          await api.put(`/profiles/${newProfile.id}`, {
              customer_name: fixingProfile.customer_name,
              customer_phone: fixingProfile.customer_phone,
              due_date: fixingProfile.due_date,
              pin: fixingProfile.pin,
              status: 'ocupado'
          });

          await api.put(`/profiles/${fixingProfile.id}`, {
              customer_name: null,
              customer_phone: null,
              due_date: null,
              pin: null,
              status: 'caido' 
          });

          notifySuccess('Migración exitosa.');
          fetchData(); 
          setFixingProfile(null);
          setShowReplacementList(false);
          setViewingAccount(null); 

      } catch (error) {
          console.error(error);
          notifyError('Error al migrar perfil.');
      }
  };

  const resolveSameAccount = async () => {
      try {
          const res = await api.put(`/profiles/${fixingProfile.id}`, { status: 'ocupado' });
          updateLocalProfile(fixingProfile.id, res.data);
          setFixingProfile(null);
          notifySuccess('Perfil reactivado.');
      } catch (error) { notifyError('Error al actualizar.'); }
  };

  const handleFixEmptyProfile = async (profile) => {
      const confirmed = await confirmAsync('¿Has arreglado este perfil? Se marcará como disponible.');
      if (!confirmed) return;
      try {
          const res = await api.put(`/profiles/${profile.id}`, { status: 'libre' });
          updateLocalProfile(profile.id, res.data);
      } catch (error) { notifyError('Error.'); }
  };

  const handleReleaseProfile = async (profileId) => {
    const confirmed = await confirmAsync('¿Eliminar cliente? Se liberará el perfil.', 'delete');
    if (!confirmed) return;
    try {
        const res = await api.post(`/profiles/${profileId}/release`);
        updateLocalProfile(profileId, res.data);
        notifySuccess('Cliente eliminado correctamente');
    } catch (error) { notifyError('Error al eliminar'); }
  };

  const handleDeleteAccount = async (id) => {
    const confirmed = await confirmAsync('¿Estás seguro de que deseas eliminar esta cuenta?', 'delete');
    if (confirmed) {
      try {
        await api.delete(`/accounts/${id}`);
        setAccounts(accounts.filter(a => a.id !== id));
        notifySuccess('Cuenta eliminada exitosamente');
      } catch (error) {
        notifyError('Error al eliminar la cuenta');
      }
    }
  };

  const updateLocalProfile = (profileId, newData) => {
    if (!viewingAccount) return;
    const updatedProfiles = viewingAccount.profiles.map(p => p.id === profileId ? newData : p);
    const updatedAccount = { ...viewingAccount, profiles: updatedProfiles };
    setViewingAccount(updatedAccount);
    setAccounts(prevAccounts => prevAccounts.map(a => a.id === viewingAccount.id ? updatedAccount : a));
  };

  const openProfileModal = (profile) => {
    setEditingProfile(profile);
    if (profile.status === 'libre') {
        const defaultDuration = 30;
        const calculatedDate = format(addDays(new Date(), defaultDuration), 'yyyy-MM-dd');
        setProfileForm({
            customer_name: '', customer_phone: '', due_date: calculatedDate, pin: '',
            price: viewingAccount.platform?.default_price || '', duration: defaultDuration
        });
    } else {
        const formattedDueDate = profile.due_date ? profile.due_date.substring(0, 10) : '';
        setProfileForm({
            customer_name: profile.customer_name || '', customer_phone: profile.customer_phone || '',
            due_date: formattedDueDate, pin: profile.pin || '', 
            price: viewingAccount.platform?.default_price || '', 
            duration: 30 
        });
    }
  };

  const togglePin = (id) => setVisiblePins(p => ({ ...p, [id]: !p[id] }));
  const togglePass = (id) => setVisiblePasswords(p => ({ ...p, [id]: !p[id] }));

  const getStatusColor = (status) => {
      if (status === 'libre') return 'bg-primary'; 
      if (status === 'caido' || status === 'damaged') return 'bg-yellow-500'; 
      return 'bg-red-500'; 
  };

  return (
    <div className="space-y-6 pb-20">
      
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
            <h2 className="text-3xl font-bold text-white">Inventario</h2>
            <p className="text-zinc-400 text-sm">Gestiona tu stock por categorías.</p>
        </div>
        
        <button onClick={handleOpenCreate} disabled={platforms.length === 0} className="bg-primary hover:bg-primary-hover text-white px-4 py-2 rounded-xl flex items-center gap-2 font-bold shadow-lg shadow-primary/20 disabled:opacity-50 whitespace-nowrap">
            <Plus size={20} /> <span className="hidden md:inline">Agregar</span>
        </button>
      </div>

      {/* FILTROS */}
      <div className="flex flex-col gap-4">
          <div className="flex overflow-x-auto pb-2 gap-2 no-scrollbar">
              {categories.map(cat => {
                  const Icon = cat.icon;
                  const isActive = selectedCategory === cat.id;
                  return (
                      <button key={cat.id} onClick={() => setSelectedCategory(cat.id)}
                          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap transition-all border ${
                              isActive ? 'bg-zinc-100 text-black border-white shadow' : 'bg-dark-card text-zinc-400 border-zinc-800 hover:text-white hover:border-zinc-600'
                          }`}>
                          <Icon size={16}/> {cat.label}
                      </button>
                  )
              })}
          </div>

          <div className="flex flex-col md:flex-row gap-3 bg-zinc-900/50 p-3 rounded-2xl border border-zinc-800">
              <div className="relative group flex-1">
                  <Search className="absolute left-3 top-2.5 text-zinc-500 group-focus-within:text-white" size={18} />
                  <input type="text" placeholder="Buscar correo, cliente..." className="bg-dark-input border border-zinc-700 text-white pl-10 pr-4 py-2 rounded-xl focus:ring-2 focus:ring-primary outline-none w-full"
                      value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                  {searchTerm && <button onClick={clearSearch} className="absolute right-3 top-2.5 text-zinc-500 hover:text-white"><X size={16}/></button>}
              </div>

              <div className="relative md:w-64">
                  <select className="w-full bg-dark-input border border-zinc-700 text-white pl-10 pr-8 py-2 rounded-xl focus:ring-2 focus:ring-primary outline-none appearance-none cursor-pointer"
                      value={filterPlatform} onChange={(e) => handleFilterChange(e.target.value)}>
                      <option value="">Todas las Plataformas</option>
                      {platforms
                        .filter(p => selectedCategory === 'all' || (p.category || 'streaming') === selectedCategory)
                        .map(p => (
                          <option key={p.id} value={p.id}>
                              {p.name} ({p.price_type === 'account' ? 'Completa' : 'Perfil'})
                          </option>
                      ))}
                  </select>
                  <Filter className="absolute left-3 top-2.5 text-zinc-500" size={18} />
              </div>

              <div className="flex bg-black/40 p-1 rounded-xl border border-zinc-700">
                  <button onClick={() => setTypeFilter('all')} className={`px-3 py-1.5 rounded-lg text-xs font-bold ${typeFilter === 'all' ? 'bg-zinc-700 text-white' : 'text-zinc-500 hover:text-white'}`}>Todo</button>
                  <button onClick={() => setTypeFilter('profile')} className={`px-3 py-1.5 rounded-lg text-xs font-bold ${typeFilter === 'profile' ? 'bg-blue-600/20 text-blue-400' : 'text-zinc-500 hover:text-white'}`}>Perfiles</button>
                  <button onClick={() => setTypeFilter('account')} className={`px-3 py-1.5 rounded-lg text-xs font-bold ${typeFilter === 'account' ? 'bg-purple-600/20 text-purple-400' : 'text-zinc-500 hover:text-white'}`}>Completas</button>
              </div>
          </div>
      </div>

      {/* GRID DE CUENTAS */}
      {loading ? <div className="text-center p-10"><Loader2 className="animate-spin inline text-primary" /></div> : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredAccounts.length > 0 ? filteredAccounts.map((acc) => {
            const targetDate = parseLocal(acc.cut_date);
            const today = startOfDay(new Date()); 
            const days = differenceInDays(targetDate, today);
            const free = acc.profiles?.filter(p => p.status === 'libre').length || 0;
            const isAccountDamaged = acc.status === 'damaged';
            const profilesDamaged = acc.profiles?.filter(p => p.status === 'caido').length || 0;
            const isAccountType = acc.platform?.price_type === 'account';

            return (
              <div key={acc.id} className={`bg-dark-card border rounded-2xl overflow-hidden hover:border-zinc-500 transition-all shadow-md relative ${
                  isAccountDamaged ? 'border-red-500 bg-red-900/10' : 
                  profilesDamaged > 0 ? 'border-yellow-500/50' : 'border-zinc-800'
              }`}>
                
                <div className={`absolute top-0 right-0 px-3 py-1 rounded-bl-xl text-[10px] font-bold uppercase tracking-wider border-l border-b z-20 ${
                    isAccountType 
                    ? 'bg-purple-500/10 text-purple-400 border-purple-500/20' 
                    : 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                }`}>
                    {isAccountType ? 'Completa' : 'Perfil'}
                </div>

                {isAccountDamaged && (
                    <div className="absolute top-0 left-0 right-0 bg-red-600 text-white text-[10px] font-bold py-1 text-center shadow-lg flex items-center justify-center gap-1 z-10">
                        <AlertTriangle size={10}/> CUENTA DAÑADA
                    </div>
                )}

                <div className={`p-4 border-b flex justify-between items-start ${isAccountDamaged ? 'mt-4 bg-transparent border-red-500/30' : 'bg-zinc-900/50 border-zinc-800 pt-7'}`}>
                  <div className="flex gap-3">
                    <img src={acc.platform?.logo_url} className={`w-12 h-12 bg-black rounded-lg p-1 border object-contain ${isAccountDamaged ? 'border-red-500 opacity-80' : 'border-zinc-700'}`} />
                    <div>
                      <h3 className={`font-bold leading-tight ${isAccountDamaged ? 'text-red-200 decoration-line-through' : 'text-white'}`}>{acc.platform?.name}</h3>
                      <span className="text-[9px] text-zinc-500 uppercase tracking-wide bg-zinc-800 px-1.5 py-0.5 rounded mt-1 inline-block border border-zinc-700">
                          {acc.platform?.category || 'Streaming'}
                      </span>
                      <div className={`text-[10px] px-2 py-0.5 rounded-full inline-flex items-center gap-1 font-bold border mt-1 ml-2 ${days < 0 ? 'bg-red-500/10 text-red-400 border-red-500/20' : 'bg-green-500/10 text-green-400 border-green-500/20'}`}>
                        <Calendar size={10} /> {days < 0 ? 'Vencida' : `${days} días`}
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => setViewingAccount(acc)} className="p-2 text-zinc-400 hover:text-white hover:bg-zinc-700 rounded-lg"><Eye size={18} /></button>
                    <button onClick={() => handleOpenEdit(acc)} className="p-2 text-zinc-400 hover:text-blue-400 hover:bg-blue-400/10 rounded-lg"><Pencil size={18} /></button>
                    <button onClick={() => handleDeleteAccount(acc.id)} className="p-2 text-zinc-400 hover:text-red-400 hover:bg-red-400/10 rounded-lg"><Trash2 size={18} /></button>
                  </div>
                </div>

                <div className="p-4 space-y-3">
                    <div className="bg-dark-input rounded-lg p-2 flex justify-between items-center border border-zinc-800 text-xs text-zinc-300">
                        <span className="truncate">{acc.email}</span><Copy size={12} className="cursor-pointer hover:text-white" onClick={() => navigator.clipboard.writeText(acc.email)}/>
                    </div>
                    <div className="bg-dark-input rounded-lg p-2 flex justify-between items-center border border-zinc-800 text-xs text-zinc-300">
                        <span className="font-mono truncate select-all">{visiblePasswords[acc.id] ? acc.password : '••••••••'}</span>
                        <div className="flex gap-2">
                             <button onClick={() => togglePass(acc.id)} className="text-zinc-500 hover:text-white">{visiblePasswords[acc.id] ? <EyeOff size={14}/> : <Eye size={14}/>}</button>
                             <button onClick={() => navigator.clipboard.writeText(acc.password)} className="text-zinc-500 hover:text-white"><Copy size={14}/></button>
                        </div>
                    </div>
                    
                    <div className="flex justify-between items-center text-xs text-zinc-400 px-1 mt-2">
                        <div className="flex items-center gap-1.5" title="Fecha de corte">
                            <Calendar size={14} className="text-primary"/> 
                            <span>{format(parseLocal(acc.cut_date), "d MMM yyyy", { locale: es })}</span>
                        </div>
                        {acc.purchase_cost && <span className="text-zinc-300 font-bold border border-zinc-700 px-2 py-0.5 rounded bg-zinc-800">${acc.purchase_cost}</span>}
                    </div>

                    <div className="mt-2">
                        <div className="flex justify-between text-xs text-zinc-500 px-1 mb-1">
                            <span>{free} Libres / {acc.profiles?.length} Total</span>
                        </div>
                        <div className="flex gap-1 h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden">
                            {acc.profiles?.map(p => <div key={p.id} className={`flex-1 ${getStatusColor(p.status)}`} title={p.status} />)}
                        </div>
                    </div>

                    <div className="pt-2 mt-2 border-t border-zinc-800/50 flex justify-end">
                        <button 
                            onClick={() => handleToggleStatus(acc)}
                            className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
                                isAccountDamaged 
                                ? 'bg-green-600 hover:bg-green-500 text-white border-green-500 w-full justify-center' 
                                : 'bg-red-900/10 hover:bg-red-600 hover:text-white text-red-500 border-red-900/20'
                            }`}
                        >
                            {isAccountDamaged ? <><CheckCircle size={12}/> Solucionar</> : <><AlertTriangle size={12}/> Reportar Fallo</>}
                        </button>
                    </div>
                </div>
              </div>
            );
          }) : (
            <div className="col-span-full text-center py-20 text-zinc-500 border-2 border-dashed border-zinc-800 rounded-2xl"><Search size={40} className="mx-auto mb-4 opacity-50" /><p>No se encontraron cuentas.</p></div>
          )}
        </div>
      )}

      {/* MODAL DETALLES */}
      {viewingAccount && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-hidden">
            <div className="bg-dark-card border border-zinc-700 w-full max-w-5xl rounded-2xl shadow-2xl flex flex-col max-h-[90vh]">
                <div className="p-6 border-b border-zinc-700 bg-zinc-900 flex justify-between items-center">
                    <div className='flex items-center gap-3'>
                        <h3 className="text-xl font-bold text-white">Gestionar Perfiles</h3>
                        <div className="flex items-center gap-2 bg-black/30 px-3 py-1 rounded-lg border border-zinc-700">
                            <span className="text-xs font-mono text-zinc-300 select-all">{visiblePasswords[viewingAccount.id] ? viewingAccount.password : '••••••••'}</span>
                            <button onClick={() => togglePass(viewingAccount.id)} className="text-zinc-500 hover:text-white"><Eye size={12}/></button>
                        </div>
                    </div>
                    <button onClick={() => setViewingAccount(null)} className="text-zinc-400 hover:text-white"><XCircle /></button>
                </div>
                <div className="overflow-auto p-6">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="text-zinc-500 text-xs border-b border-zinc-700">
                                <th className="pb-3 w-1/5">PERFIL / PIN</th>
                                <th className="pb-3 w-1/4">ESTADO</th>
                                <th className="pb-3 w-1/4">CLIENTE</th>
                                <th className="pb-3 text-right">ACCIONES</th>
                            </tr>
                        </thead>
                        <tbody className="text-sm">
                            {viewingAccount.profiles?.map((p) => (
                                <tr key={p.id} className={`border-b border-zinc-800/50 hover:bg-zinc-800/20 ${p.status === 'caido' ? 'bg-yellow-500/5' : ''}`}>
                                    <td className="py-4 align-top">
                                        <div className="flex items-start gap-3">
                                            <div className="w-8 h-8 rounded bg-zinc-800 flex items-center justify-center font-bold text-zinc-300 border border-zinc-700 shrink-0">{p.profile_number.replace(/\D/g,'')}</div>
                                            <div>
                                                <div className="font-medium text-white mb-1">{p.profile_number}</div>
                                                <div className="flex items-center gap-2">
                                                    <span className="text-xs bg-black/50 px-2 py-0.5 rounded font-mono text-zinc-400 min-w-[40px] text-center">{p.pin ? (visiblePins[p.id] ? p.pin : '****') : 'Sin PIN'}</span>
                                                    <div className="flex gap-1">
                                                        {p.pin && <button onClick={() => togglePin(p.id)} title="Ver PIN" className="text-zinc-500 hover:text-white"><Eye size={12}/></button>}
                                                        <button onClick={() => openProfileModal(p)} title="Cambiar PIN" className="text-zinc-500 hover:text-blue-400"><Pencil size={12}/></button>
                                                        {p.pin && <button onClick={() => handleRemovePin(p.id)} title="Eliminar PIN" className="text-zinc-500 hover:text-red-400"><Trash2 size={12}/></button>}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="py-4 align-top">
                                        {p.status === 'libre' && <span className="text-green-400 bg-green-500/10 px-2 py-1 rounded text-xs border border-green-500/20">Disponible</span>}
                                        {p.status === 'ocupado' && <span className="text-red-400 bg-red-500/10 px-2 py-1 rounded text-xs border border-red-500/20">Ocupado</span>}
                                        {p.status === 'caido' && <span className="text-yellow-400 bg-yellow-500/10 px-2 py-1 rounded text-xs border border-yellow-500/20 font-bold flex items-center gap-1 w-fit"><AlertTriangle size={12}/> DAÑADO</span>}
                                        {p.status === 'damaged' && <span className="text-red-600 bg-red-500/10 px-2 py-1 rounded text-xs border border-red-500/20 font-bold flex items-center gap-1 w-fit"><XCircle size={12}/> INSERVIBLE</span>}
                                    </td>
                                    <td className="py-4 align-top">
                                        {(p.status === 'ocupado' || p.status === 'caido') && p.customer_name ? (
                                            <div>
                                                <div className="text-white flex items-center gap-2 font-medium">
                                                    {searchTerm && p.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ? (
                                                        <span className="bg-primary/20 text-primary">{p.customer_name}</span>
                                                    ) : (
                                                        <> <User size={14} className="text-primary"/> {p.customer_name} </>
                                                    )}
                                                </div>
                                                {p.customer_phone && <div className="text-zinc-500 text-xs flex items-center gap-2 mt-1"><Phone size={12}/> {searchTerm && p.customer_phone.includes(searchTerm) ? <span className="text-white">{p.customer_phone}</span> : p.customer_phone}</div>}
                                                {p.due_date && <div className="text-xs text-orange-400 mt-1 flex items-center gap-2"><Calendar size={12}/> Vence: {format(parseLocal(p.due_date), "d MMM", { locale: es })}</div>}
                                            </div>
                                        ) : (
                                            p.status === 'caido' ? <span className="text-zinc-500 italic text-xs">Vacío (Esperando reparación)</span> : <span className="text-zinc-600 italic text-xs">-- Sin Asignar --</span>
                                        )}
                                    </td>
                                    <td className="py-4 align-top text-right">
                                        <div className="flex justify-end gap-2">
                                            {/* BOTÓN REACTIVAR (Si está caído pero vacío) */}
                                            {p.status === 'caido' && !p.customer_name && (
                                                <button onClick={() => handleFixEmptyProfile(p)} className="bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1"><Upload size={14} /> Liberar</button>
                                            )}
                                            
                                            {/* BOTÓN REPARADO (Si tiene cliente asignado) */}
                                            {p.status === 'caido' && p.customer_name && (
                                                <button onClick={() => { setFixingProfile(p); setShowReplacementList(false); }} className="bg-green-600 hover:bg-green-500 text-white px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1"><CheckCircle size={14} /> Reparado</button>
                                            )}

                                            {p.status === 'libre' && <button onClick={() => openProfileModal(p)} className="bg-primary hover:bg-primary-hover text-white px-3 py-1.5 rounded-lg text-xs font-bold">Vender</button>}
                                            
                                            {p.status === 'ocupado' && (
                                                <>
                                                    <button onClick={() => handleReportIssue(p.id)} title="Reportar Fallo" className="bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-500 hover:text-yellow-400 p-2 rounded-lg border border-yellow-500/30"><AlertTriangle size={16} /></button>
                                                    <button onClick={() => handleReleaseProfile(p.id)} title="Eliminar" className="bg-zinc-800 hover:bg-red-500/20 text-zinc-400 hover:text-red-400 p-2 rounded-lg border border-zinc-700"><Trash2 size={16} /></button>
                                                    <button onClick={() => openProfileModal(p)} title="Editar" className="bg-zinc-800 hover:bg-blue-500/20 text-zinc-400 hover:text-blue-400 p-2 rounded-lg border border-zinc-700"><Pencil size={16} /></button>
                                                    <button onClick={() => openProfileModal(p)} title="Renovar" className="bg-zinc-800 hover:bg-green-500/20 text-zinc-400 hover:text-green-400 p-2 rounded-lg border border-zinc-700"><RefreshCw size={16} /></button>
                                                </>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
      )}

      {/* --- MODAL DE RESOLUCIÓN DE FALLO (PERFIL) --- */}
      {fixingProfile && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 z-[70]">
            <div className="bg-dark-card border border-zinc-700 w-full max-w-sm rounded-2xl shadow-2xl p-6 relative flex flex-col max-h-[80vh]">
                <button onClick={() => setFixingProfile(null)} className="absolute top-4 right-4 text-zinc-400 hover:text-white"><X size={20}/></button>
                
                <h3 className="text-xl font-bold text-white mb-2 flex items-center gap-2"><CheckCircle className="text-green-500"/> Solucionar Fallo</h3>
                <p className="text-zinc-400 text-sm mb-6">El cliente <strong>{fixingProfile.customer_name}</strong> reportó un fallo. ¿Cómo se resolvió?</p>

                {!showReplacementList ? (
                    <div className="space-y-3">
                        <button onClick={resolveSameAccount} className="w-full bg-green-600 hover:bg-green-500 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all">
                            ✅ Misma Cuenta (Reactivar)
                        </button>
                        <p className="text-[10px] text-center text-zinc-500">El perfil vuelve a estar activo con los mismos datos.</p>
                        
                        <div className="relative flex py-2 items-center">
                            <div className="flex-grow border-t border-zinc-800"></div>
                            <span className="flex-shrink-0 mx-2 text-zinc-600 text-xs">O</span>
                            <div className="flex-grow border-t border-zinc-800"></div>
                        </div>

                        <button onClick={prepareReplacement} className="w-full bg-zinc-800 hover:bg-zinc-700 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 border border-zinc-700 transition-all">
                            <ArrowRightLeft size={18}/> Dar Cuenta Nueva (Reemplazo)
                        </button>
                        <p className="text-[10px] text-center text-zinc-500">Buscaremos perfiles libres en otras cuentas para mover al cliente.</p>
                    </div>
                ) : (
                    <div className="flex-1 overflow-hidden flex flex-col">
                        <button onClick={() => setShowReplacementList(false)} className="text-xs text-zinc-400 hover:text-white mb-3 text-left">← Volver</button>
                        <h4 className="text-sm font-bold text-white mb-3">Selecciona el nuevo perfil:</h4>
                        
                        <div className="overflow-y-auto space-y-2 pr-2 custom-scrollbar flex-1">
                            {replacementCandidates.length === 0 ? (
                                <div className="text-center py-8 text-zinc-500 border border-dashed border-zinc-800 rounded-xl">
                                    <p>No hay perfiles libres de esta plataforma.</p>
                                </div>
                            ) : (
                                replacementCandidates.map((cand, idx) => {
                                    const daysLeft = differenceInDays(parseLocal(cand.accountCutDate), startOfDay(new Date()));
                                    return (
                                        <div key={idx} className="bg-zinc-900 border border-zinc-800 p-3 rounded-xl mb-2 flex flex-col gap-2 hover:border-zinc-600 transition-colors">
                                            {/* Header de Cuenta */}
                                            <div className="flex justify-between items-start border-b border-zinc-800 pb-2">
                                                <div>
                                                    <div className="text-xs text-zinc-400 font-bold uppercase">Cuenta</div>
                                                    <div className="text-sm text-white font-bold truncate w-48">{cand.accountEmail}</div>
                                                    <div className="text-xs text-zinc-500 font-mono mt-0.5 flex items-center gap-1"><Lock size={10}/> {cand.accountPassword}</div>
                                                </div>
                                                <div className={`text-[10px] px-2 py-1 rounded font-bold border ${daysLeft < 5 ? 'bg-red-500/10 text-red-400 border-red-500/20' : 'bg-green-500/10 text-green-400 border-green-500/20'}`}>
                                                    {daysLeft} días
                                                </div>
                                            </div>
                                            
                                            {/* Perfil y Acción */}
                                            <div className="flex justify-between items-center pt-1">
                                                <div className="flex items-center gap-2">
                                                    <div className="w-6 h-6 rounded bg-zinc-800 flex items-center justify-center font-bold text-xs text-zinc-300 border border-zinc-700">
                                                        {cand.profile_number.replace(/\D/g,'')}
                                                    </div>
                                                    <span className="text-xs text-zinc-300">Perfil {cand.profile_number}</span>
                                                </div>
                                                <button onClick={() => executeReplacement(cand)} className="bg-blue-600 hover:bg-blue-500 text-white text-xs px-3 py-1.5 rounded-lg font-bold">
                                                    Seleccionar
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
      )}

      {/* --- MODAL DE RESOLUCIÓN DE FALLO (CUENTA COMPLETA) --- */}
      {fixingAccount && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 z-[70]">
            <div className="bg-dark-card border border-zinc-700 w-full max-w-sm rounded-2xl shadow-2xl p-6 relative flex flex-col max-h-[80vh]">
                <button onClick={() => setFixingAccount(null)} className="absolute top-4 right-4 text-zinc-400 hover:text-white"><X size={20}/></button>
                
                <h3 className="text-xl font-bold text-white mb-2 flex items-center gap-2"><AlertTriangle className="text-red-500"/> Solucionar Cuenta</h3>
                <p className="text-zinc-400 text-sm mb-6">Esta cuenta está marcada como dañada. ¿Qué deseas hacer?</p>

                {!showReplacementList ? (
                    <div className="space-y-3">
                        <button onClick={resolveAccountSame} className="w-full bg-green-600 hover:bg-green-500 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all">
                            ✅ Reactivar Cuenta
                        </button>
                        <p className="text-[10px] text-center text-zinc-500">La cuenta vuelve a estar funcional.</p>
                        
                        <div className="relative flex py-2 items-center">
                            <div className="flex-grow border-t border-zinc-800"></div>
                            <span className="flex-shrink-0 mx-2 text-zinc-600 text-xs">O</span>
                            <div className="flex-grow border-t border-zinc-800"></div>
                        </div>

                        <button onClick={prepareAccountMigration} className="w-full bg-red-900/50 hover:bg-red-900 text-red-200 border border-red-800 py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all">
                            <ArrowRightLeft size={18}/> Migración Masiva
                        </button>
                        <p className="text-[10px] text-center text-zinc-500">Mover TODOS los clientes a otra cuenta funcional.</p>
                    </div>
                ) : (
                    <div className="flex-1 overflow-hidden flex flex-col">
                        <button onClick={() => setShowReplacementList(false)} className="text-xs text-zinc-400 hover:text-white mb-3 text-left">← Volver</button>
                        <h4 className="text-sm font-bold text-white mb-3">Elige cuenta destino:</h4>
                        
                        <div className="overflow-y-auto space-y-2 pr-2 custom-scrollbar flex-1">
                            {accountCandidates.length === 0 ? (
                                <div className="text-center py-8 text-zinc-500 border border-dashed border-zinc-800 rounded-xl">
                                    <p>No hay cuentas con suficiente espacio para migrar a todos.</p>
                                </div>
                            ) : (
                                accountCandidates.map((cand, idx) => {
                                    const daysLeft = differenceInDays(parseLocal(cand.cut_date), startOfDay(new Date()));
                                    const freeSlots = cand.profiles.filter(p => p.status === 'libre').length;
                                    return (
                                        <div key={idx} className="bg-zinc-900 border border-zinc-800 p-3 rounded-xl mb-2 flex flex-col gap-2 hover:border-zinc-600 transition-colors">
                                            <div className="flex justify-between items-start border-b border-zinc-800 pb-2">
                                                <div>
                                                    <div className="text-sm text-white font-bold truncate w-48">{cand.email}</div>
                                                    <div className="text-xs text-zinc-500 font-mono mt-0.5 flex items-center gap-1"><Lock size={10}/> {cand.password}</div>
                                                </div>
                                                <div className={`text-[10px] px-2 py-1 rounded font-bold border ${daysLeft < 5 ? 'bg-red-500/10 text-red-400 border-red-500/20' : 'bg-green-500/10 text-green-400 border-green-500/20'}`}>
                                                    {daysLeft} días
                                                </div>
                                            </div>
                                            
                                            <div className="flex justify-between items-center pt-1">
                                                <div className="text-xs text-zinc-400">{freeSlots} lugares libres</div>
                                                <button onClick={() => executeAccountMigration(cand)} className="bg-red-600 hover:bg-red-500 text-white text-xs px-3 py-1.5 rounded-lg font-bold">
                                                    Migrar Aquí
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
      )}

      {/* MODAL VENTA CON PLANES MULTIMENSUALES */}
      {editingProfile && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-[60]">
             <div className="bg-dark-card border border-zinc-700 p-6 rounded-2xl w-full max-w-sm shadow-2xl">
                <h3 className="text-lg font-bold text-white mb-4">
                    {editingProfile.status === 'libre' ? 'Nueva Venta 💰' : 'Editar / Renovar'}
                </h3>
                
                <form onSubmit={handleSaveProfile} className="space-y-4">
                    
                    {/* ZONA DE PLANES (Siempre visible para facilitar renovaciones) */}
                    <div className="bg-primary/10 border border-primary/30 p-3 rounded-xl mb-4 space-y-3">
                        <div>
                            <label className="text-xs text-primary font-bold block mb-2 flex items-center gap-1"><Layers size={12}/> PLANES RÁPIDOS</label>
                            <div className="grid grid-cols-4 gap-1.5 mb-2">
                                <button type="button" onClick={() => setDurationPlan(1)} className="bg-black border border-primary/30 text-white text-[10px] py-1.5 rounded hover:bg-primary/20">1 Mes</button>
                                <button type="button" onClick={() => setDurationPlan(3)} className="bg-black border border-primary/30 text-white text-[10px] py-1.5 rounded hover:bg-primary/20">3 Meses</button>
                                <button type="button" onClick={() => setDurationPlan(6)} className="bg-black border border-primary/30 text-white text-[10px] py-1.5 rounded hover:bg-primary/20">6 Meses</button>
                                <button type="button" onClick={() => setDurationPlan(12)} className="bg-black border border-primary/30 text-white text-[10px] py-1.5 rounded hover:bg-primary/20">1 Año</button>
                            </div>
                        </div>
                        <div>
                            <label className="text-xs text-primary font-bold block mb-1 flex items-center gap-1"><Clock size={12}/> DURACIÓN (DÍAS)</label>
                            <input type="number" required className="w-full bg-black border border-primary/30 text-white rounded-lg p-2.5 focus:ring-1 focus:ring-primary outline-none"
                                value={profileForm.duration} onChange={e => handleDurationChange(e.target.value)} />
                        </div>
                        <div>
                            <label className="text-xs text-primary font-bold block mb-1 flex items-center gap-1"><DollarSign size={12}/> PRECIO TOTAL</label>
                            <div className="relative">
                                <span className="absolute left-3 top-2.5 text-zinc-400">$</span>
                                <input type="number" step="0.01" required className="w-full bg-black border border-primary/30 text-white rounded-lg p-2.5 pl-7 focus:ring-1 focus:ring-primary outline-none font-bold"
                                    value={profileForm.price} onChange={e => setProfileForm({...profileForm, price: e.target.value})} placeholder="0.00" />
                            </div>
                            <p className="text-[10px] text-zinc-400 mt-1">
                                {editingProfile.status === 'ocupado' ? 'Si es renovación, verifica este precio.' : 'Si es combo o mayoreo, ajusta el precio.'}
                            </p>
                        </div>
                    </div>

                    <div>
                        <label className="text-xs text-zinc-400 block mb-1">Nombre Cliente</label>
                        <input type="text" required className="w-full bg-dark-input border border-zinc-700 text-white rounded-lg p-2.5"
                            value={profileForm.customer_name} onChange={e => setProfileForm({...profileForm, customer_name: e.target.value})} />
                    </div>
                    <div>
                        <label className="text-xs text-zinc-400 block mb-1">Teléfono</label>
                        <input type="text" className="w-full bg-dark-input border border-zinc-700 text-white rounded-lg p-2.5"
                            value={profileForm.customer_phone} onChange={e => setProfileForm({...profileForm, customer_phone: e.target.value})} />
                    </div>
                    
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="text-xs text-zinc-400 block mb-1">Vencimiento</label>
                            <input type="date" className="w-full bg-dark-input border border-zinc-700 text-white rounded-lg p-2.5 [color-scheme:dark]"
                                value={profileForm.due_date} onChange={e => setProfileForm({...profileForm, due_date: e.target.value})} />
                        </div>
                        <div>
                            <label className="text-xs text-zinc-400 block mb-1">PIN</label>
                            <input type="text" maxLength="5" className="w-full bg-dark-input border border-zinc-700 text-white rounded-lg p-2.5 text-center font-mono"
                                value={profileForm.pin} onChange={e => setProfileForm({...profileForm, pin: e.target.value})} />
                        </div>
                    </div>

                    <div className="flex justify-end gap-2 mt-4 pt-2 border-t border-zinc-800">
                        <button type="button" onClick={() => setEditingProfile(null)} className="text-zinc-400 text-sm px-3">Cancelar</button>
                        <button type="submit" className="bg-primary hover:bg-primary-hover text-white text-sm px-4 py-2 rounded-lg font-bold shadow-lg shadow-primary/20">
                            {editingProfile.status === 'libre' ? 'Registrar Venta' : 'Guardar Cambios'}
                        </button>
                    </div>
                </form>
             </div>
        </div>
      )}
      
      {/* FORMULARIO DE CUENTAS */}
      {isFormOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-dark-card border border-zinc-700 p-6 rounded-2xl w-full max-w-lg shadow-2xl">
                <h3 className="text-xl font-bold text-white mb-6">{editingAccount ? 'Editar' : 'Nueva'} Cuenta</h3>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="text-zinc-400 text-sm mb-1 block">Plataforma</label>
                        <select required disabled={!!editingAccount} className="w-full bg-dark-input border border-zinc-700 text-white rounded-xl p-3"
                            value={formData.platform_id} onChange={handlePlatformChange}>
                            <option value="">Selecciona...</option>
                            {platforms.map(p => <option key={p.id} value={p.id}>{p.name} ({p.price_type === 'account' ? 'Completa' : 'Perfiles'})</option>)}
                        </select>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <input type="email" placeholder="Email" required className="bg-dark-input border border-zinc-700 text-white rounded-xl p-3 w-full" 
                            value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
                        <div className="relative">
                            <input type="text" placeholder="Password" required className="bg-dark-input border border-zinc-700 text-white rounded-xl p-3 w-full" 
                                value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} />
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                             <label className="text-zinc-400 text-xs mb-1 block">Vencimiento</label>
                             <input type="date" required className="bg-dark-input border border-zinc-700 text-white rounded-xl p-3 w-full [color-scheme:dark]" 
                                value={formData.cut_date} onChange={e => setFormData({...formData, cut_date: e.target.value})} />
                        </div>
                        <div>
                             <label className="text-zinc-400 text-xs mb-1 block">Perfiles</label>
                             <input type="number" min="1" max="10" required disabled={!!editingAccount || isSelectedPlatformAccountType()} 
                                className={`bg-dark-input border border-zinc-700 text-white rounded-xl p-3 w-full ${isSelectedPlatformAccountType() ? 'opacity-50' : ''}`}
                                value={formData.total_profiles} onChange={e => setFormData({...formData, total_profiles: e.target.value})} />
                        </div>
                    </div>
                    <div>
                          <label className="text-zinc-400 text-xs mb-1 block">Costo de Compra</label>
                          <input type="number" step="0.01" placeholder="0.00" disabled={!editingAccount && formData.purchase_cost !== ''} 
                            className={`bg-dark-input border border-zinc-700 text-white rounded-xl p-3 w-full ${!editingAccount && formData.purchase_cost !== '' ? 'opacity-50 cursor-not-allowed' : ''}`}
                            value={formData.purchase_cost} onChange={e => setFormData({...formData, purchase_cost: e.target.value})} />
                    </div>
                    <div className="flex justify-end gap-3 mt-4">
                        <button type="button" onClick={() => setIsFormOpen(false)} className="text-zinc-300 px-4 py-2">Cancelar</button>
                        <button type="submit" disabled={creating} className="bg-primary hover:bg-primary-hover text-white px-6 py-2 rounded-xl font-bold">
                            {creating ? <Loader2 className="animate-spin" /> : 'Guardar'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
      )}
    </div>
  );
}