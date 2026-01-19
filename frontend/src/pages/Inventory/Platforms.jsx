import { useEffect, useState, useRef } from 'react';
import api from '../../services/api';
import { notifySuccess, notifyError, notifyInfo, notifyWarning } from '../../services/notificationService.jsx';
import { confirmAsync } from '../../services/confirmService.jsx';
// 1. IMPORTAR EL STORE DE AUTENTICACIÓN
import { useAuthStore } from '../../store/authStore';
import { 
    Plus, Trash2, Loader2, Edit2, Search, X, 
    MonitorPlay, Music, Shield, Grid, Layers, Monitor, Share2, Upload, Image as ImageIcon, Copy, MessageCircle
} from 'lucide-react';

export default function Platforms() {
  const [platforms, setPlatforms] = useState([]);
  const [accounts, setAccounts] = useState([]); 
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // 2. OBTENER EL USUARIO PARA SABER EL NOMBRE DEL NEGOCIO
  const { user } = useAuthStore();

  // Modal y Formulario
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPlatform, setEditingPlatform] = useState(null);
  const [form, setForm] = useState({ 
      name: '', logo_url: '', default_price: '', price_type: 'profile', category: 'streaming'
  });
  
  // MODAL DE COMPARTIR CATÁLOGO
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [catalogMessage, setCatalogMessage] = useState('');
  
  // ESTADOS PARA IMAGEN
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const fileInputRef = useRef(null); 

  const categories = [
      { value: 'streaming', label: 'Streaming', icon: MonitorPlay },
      { value: 'music', label: 'Música', icon: Music },
      { value: 'software', label: 'Software', icon: Monitor },
      { value: 'vpn', label: 'VPN', icon: Shield },
      { value: 'other', label: 'Otros', icon: Layers },
  ];

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      const [platRes, accRes] = await Promise.all([api.get('/platforms'), api.get('/accounts')]);
      setPlatforms(platRes.data);
      setAccounts(accRes.data);
    } catch (error) { console.error(error); } finally { setLoading(false); }
  };

  const handleFileChange = (e) => {
      const file = e.target.files[0];
      if (file) {
          setSelectedFile(file);
          setPreviewUrl(URL.createObjectURL(file));
      }
  };

  const handleCreateOrUpdate = async (e) => {
      e.preventDefault();
      
      const payload = new FormData();
      payload.append('name', form.name);
      payload.append('default_price', form.default_price);
      payload.append('price_type', form.price_type);
      payload.append('category', form.category);
      
      if (selectedFile) {
          payload.append('logo_file', selectedFile);
      } else {
          payload.append('logo_url', form.logo_url || '');
      }

      try {
          if (editingPlatform) {
              payload.append('_method', 'PUT');
              const res = await api.post(`/platforms/${editingPlatform.id}`, payload, {
                  headers: { 'Content-Type': 'multipart/form-data' }
              });
              setPlatforms(platforms.map(p => p.id === editingPlatform.id ? res.data : p));
          } else {
              const res = await api.post('/platforms', payload, {
                  headers: { 'Content-Type': 'multipart/form-data' }
              });
              setPlatforms([...platforms, res.data]);
          }
          closeModal();
      } catch (error) { notifyError('Error al guardar.'); console.error(error); }
  };

  const generateCatalogMessage = () => {
      const stockMap = {};
      accounts.forEach(acc => {
          const freeProfiles = acc.profiles?.filter(p => p.status === 'libre').length || 0;
          if (freeProfiles > 0) stockMap[acc.platform_id] = (stockMap[acc.platform_id] || 0) + freeProfiles;
      });

      const availablePlatforms = platforms.filter(p => (stockMap[p.id] || 0) > 0);
      if (availablePlatforms.length === 0) {
          notifyWarning("No tienes stock disponible.");
          return null;
      }

      const groups = { streaming: [], music: [], software: [], vpn: [], other: [] };
      availablePlatforms.forEach(p => {
          const cat = p.category || 'streaming';
          if (groups[cat]) groups[cat].push(p); else groups.other.push(p);
      });

      const businessName = user?.business_name || user?.name || 'NOSOTROS';
      let msg = `🔥 *CATÁLOGO DISPONIBLE - ${businessName.toUpperCase()}* 🔥\n_Apps Premium al mejor precio_\n\n`;
      
      const addSection = (title, items) => {
          if (items.length > 0) {
              msg += `*${title}* 👇\n`;
              items.forEach(p => {
                  const price = p.default_price ? `$${p.default_price}` : 'Inbox';
                  const type = p.price_type === 'account' ? 'Cuenta' : 'Perfil';
                  const stock = stockMap[p.id] || 0;
                  msg += `✅ ${p.name} - *${price}* (${type}) - ${stock} disponibles\n`;
              });
              msg += `\n`;
          }
      };

      addSection("🎬 PELÍCULAS Y SERIES", groups.streaming);
      addSection("🎵 MÚSICA", groups.music);
      addSection("💻 SOFTWARE", groups.software);
      addSection("🛡️ VPN", groups.vpn);
      addSection("📦 OTROS", groups.other);
      msg += `📩 *Responde para activar!*`;

      return msg;
  };

  const handleShareCatalog = () => {
      const msg = generateCatalogMessage();
      if (!msg) return;
      
      setCatalogMessage(msg);
      setShareModalOpen(true);
  };

  const shareViaWhatsApp = () => {
      window.open(`https://wa.me/?text=${encodeURIComponent(catalogMessage)}`, '_blank');
      setShareModalOpen(false);
      notifySuccess('¡Abriendo WhatsApp!');
  };

  const copyToClipboard = async () => {
      try {
          await navigator.clipboard.writeText(catalogMessage);
          notifySuccess('¡Catálogo copiado! Pega en Messenger');
          setShareModalOpen(false);
      } catch (error) {
          notifyError('Error al copiar al portapapeles');
      }
  };

  const handleDelete = async (id) => {
      const confirmed = await confirmAsync('\u00bfDeseas eliminar esta plataforma?', 'delete');
      if (!confirmed) return;
      try { 
        await api.delete(`/platforms/${id}`); 
        setPlatforms(platforms.filter(p => p.id !== id)); 
        notifySuccess('Plataforma eliminada correctamente'); 
      } 
      catch (error) { notifyError(error.response?.data?.message || 'Error al eliminar'); }
  };

  const openModal = (plat = null) => {
      setSelectedFile(null);
      setPreviewUrl(null);
      if (plat) {
          setEditingPlatform(plat);
          setForm({ 
              name: plat.name, logo_url: plat.logo_url || '', default_price: plat.default_price || '', 
              price_type: plat.price_type || 'profile', category: plat.category || 'streaming' 
          });
          setPreviewUrl(plat.logo_url);
      } else {
          setEditingPlatform(null);
          setForm({ name: '', logo_url: '', default_price: '', price_type: 'profile', category: 'streaming' });
      }
      setIsModalOpen(true);
  };

  const closeModal = () => { setIsModalOpen(false); setEditingPlatform(null); };

  const getCategoryIcon = (catValue) => {
      const cat = categories.find(c => c.value === catValue);
      const Icon = cat ? cat.icon : Layers;
      return <Icon size={14} />;
  };

  const filteredPlatforms = platforms.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()));

  if (loading) return <div className="p-20 text-center"><Loader2 className="animate-spin inline text-primary"/></div>;

  return (
    <div className="space-y-6 pb-20">
      <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div><h2 className="text-3xl font-bold text-white">Plataformas</h2><p className="text-zinc-400 text-sm">Catálogo de productos.</p></div>
          <div className="flex gap-2 w-full md:w-auto">
              <div className="relative w-full">
                  <Search className="absolute left-3 top-2.5 text-zinc-500" size={18}/>
                  <input type="text" placeholder="Buscar..." className="w-full bg-dark-input border border-zinc-700 text-white pl-10 pr-4 py-2 rounded-xl focus:ring-2 focus:ring-primary outline-none" value={searchTerm} onChange={e => setSearchTerm(e.target.value)}/>
              </div>
              <button onClick={handleShareCatalog} className="bg-green-600 hover:bg-green-500 text-white px-4 py-2 rounded-xl flex items-center gap-2 font-bold shadow-lg shadow-green-900/20 whitespace-nowrap transition-all"><Share2 size={18}/> <span className="hidden md:inline">Catálogo</span></button>
              <button onClick={() => openModal()} className="bg-primary hover:bg-primary-hover text-white px-4 py-2 rounded-xl flex items-center gap-2 font-bold shadow-lg shadow-primary/20 whitespace-nowrap"><Plus size={18}/> Agregar</button>
          </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredPlatforms.map(plat => (
              <div key={plat.id} className="bg-dark-card border border-zinc-800 p-4 rounded-xl flex items-center gap-4 hover:border-zinc-600 transition-all group relative">
                  <div className="w-14 h-14 bg-black rounded-lg p-1.5 border border-zinc-700 flex-shrink-0">
                      <img src={plat.logo_url} alt={plat.name} className="w-full h-full object-contain"/>
                  </div>
                  <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-white text-lg truncate">{plat.name}</h3>
                      <div className="flex flex-wrap gap-1 mt-1">
                          <span className="text-[10px] bg-zinc-800 text-zinc-400 px-1.5 py-0.5 rounded flex items-center gap-1 border border-zinc-700">{getCategoryIcon(plat.category)} <span className="capitalize">{plat.category || 'Streaming'}</span></span>
                          <span className={`text-[10px] px-1.5 py-0.5 rounded border ${plat.price_type === 'account' ? 'bg-purple-500/10 text-purple-400 border-purple-500/20' : 'bg-blue-500/10 text-blue-400 border-blue-500/20'}`}>{plat.price_type === 'account' ? 'Completa' : 'Perfiles'}</span>
                      </div>
                      {plat.default_price && <div className="text-xs text-green-400 font-bold mt-1">${plat.default_price}</div>}
                  </div>
                  <div className="absolute right-2 top-2 flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-dark-card/90 rounded p-1 border border-zinc-800 shadow-xl z-10">
                      <button onClick={() => openModal(plat)} className="p-1.5 text-blue-400 hover:bg-blue-400/10 rounded"><Edit2 size={14}/></button>
                      <button onClick={() => handleDelete(plat.id)} className="p-1.5 text-red-400 hover:bg-red-400/10 rounded"><Trash2 size={14}/></button>
                  </div>
              </div>
          ))}
      </div>

      {isModalOpen && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
              <div className="bg-dark-card border border-zinc-700 p-6 rounded-2xl w-full max-w-md shadow-2xl">
                  <div className="flex justify-between items-center mb-6">
                      <h3 className="text-xl font-bold text-white">{editingPlatform ? 'Editar' : 'Nueva'} Plataforma</h3>
                      <button onClick={closeModal} className="text-zinc-500 hover:text-white"><X/></button>
                  </div>
                  <form onSubmit={handleCreateOrUpdate} className="space-y-4">
                      <div className="flex justify-center mb-4">
                          <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />
                          <div onClick={() => fileInputRef.current.click()} className="w-24 h-24 rounded-2xl border-2 border-dashed border-zinc-600 flex flex-col items-center justify-center cursor-pointer hover:border-primary hover:bg-zinc-800/50 transition-all relative overflow-hidden">
                              {previewUrl ? (<img src={previewUrl} className="w-full h-full object-contain p-2" />) : (<><Upload className="text-zinc-500 mb-1" size={24}/><span className="text-[10px] text-zinc-500">Subir Logo</span></>)}
                          </div>
                      </div>
                      <div><label className="text-xs text-zinc-400 mb-1 block">Nombre</label><input required type="text" className="w-full bg-dark-input border border-zinc-600 text-white rounded-lg p-2.5 focus:border-primary outline-none" value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder="Ej: Netflix"/></div>
                      <div>
                          <label className="text-xs text-zinc-400 mb-1 block">Categoría</label>
                          <div className="grid grid-cols-2 gap-2">
                              {categories.map(cat => (
                                  <button key={cat.value} type="button" onClick={() => setForm({...form, category: cat.value})} className={`text-xs p-2 rounded-lg border flex items-center gap-2 transition-all ${form.category === cat.value ? 'bg-primary text-white border-primary' : 'bg-zinc-800 text-zinc-400 border-zinc-700 hover:bg-zinc-700'}`}><cat.icon size={14}/> {cat.label}</button>
                              ))}
                          </div>
                      </div>
                      <div>
                          <label className="text-xs text-zinc-400 mb-1 block">Tipo de Venta</label>
                          <select className="w-full bg-dark-input border border-zinc-600 text-white rounded-lg p-2.5 outline-none" value={form.price_type} onChange={e => setForm({...form, price_type: e.target.value})}><option value="profile">Perfiles Individuales</option><option value="account">Cuentas Completas</option></select>
                      </div>
                      <div><label className="text-xs text-zinc-400 mb-1 block">Precio Sugerido</label><input type="number" step="0.01" className="w-full bg-dark-input border border-zinc-600 text-white rounded-lg p-2.5 outline-none" value={form.default_price} onChange={e => setForm({...form, default_price: e.target.value})} placeholder="0.00"/></div>
                      <div className="relative">
                          <div className="flex items-center gap-2 mb-1"><label className="text-xs text-zinc-500 block">O usa una URL externa (Opcional)</label></div>
                          <div className="relative"><ImageIcon className="absolute left-3 top-2.5 text-zinc-600" size={14}/><input type="url" className="w-full bg-black/20 border border-zinc-700 text-zinc-400 rounded-lg p-2.5 pl-9 text-xs outline-none focus:border-zinc-500" value={form.logo_url} onChange={e => { setForm({...form, logo_url: e.target.value}); setPreviewUrl(e.target.value); }} placeholder="https://..."/></div>
                      </div>
                      <button type="submit" className="w-full bg-primary hover:bg-primary-hover text-white font-bold py-3 rounded-xl mt-4 shadow-lg shadow-primary/20">{editingPlatform ? 'Guardar Cambios' : 'Crear Plataforma'}</button>
                  </form>
              </div>
          </div>
      )}

      {shareModalOpen && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
              <div className="bg-zinc-900 border border-green-500/30 p-6 rounded-2xl w-full max-w-lg shadow-2xl shadow-green-900/20">
                  <div className="flex justify-between items-center mb-6">
                      <h3 className="text-xl font-bold text-white">📤 Compartir Catálogo</h3>
                      <button onClick={() => setShareModalOpen(false)} className="text-zinc-500 hover:text-white transition-colors"><X size={20}/></button>
                  </div>

                  {/* Vista Previa del Mensaje */}
                  <div className="bg-black/30 border border-zinc-700 rounded-lg p-4 mb-6 max-h-64 overflow-y-auto">
                      <p className="text-sm text-zinc-300 whitespace-pre-wrap font-mono">{catalogMessage}</p>
                  </div>

                  {/* Botones de Acción */}
                  <div className="space-y-3">
                      <button
                          onClick={shareViaWhatsApp}
                          className="w-full flex items-center justify-center gap-3 bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-4 rounded-lg transition-all shadow-lg shadow-green-900/20"
                      >
                          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
                          </svg>
                          Enviar por WhatsApp
                      </button>

                      <button
                          onClick={copyToClipboard}
                          className="w-full flex items-center justify-center gap-3 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-lg transition-all shadow-lg shadow-blue-900/20"
                      >
                          <Copy size={18} />
                          Copiar en portapapeles
                      </button>
                  </div>

                  <p className="text-xs text-zinc-400 text-center mt-4">Elige cómo compartir tu catálogo de productos</p>
              </div>
          </div>
      )}
    </div>
    );
  };