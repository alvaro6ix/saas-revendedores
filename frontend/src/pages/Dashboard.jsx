import { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuthStore } from '../store/authStore';
import { useSyncData } from '../hooks/useSyncData';
import { 
  TrendingUp, Users, MonitorPlay, Calendar, Loader2, ArrowRight, 
  AlertOctagon, Wallet, Zap, TrendingDown, AlertTriangle, ExternalLink, RefreshCw
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { differenceInDays, startOfDay } from 'date-fns';
import { sendWhatsappReminder } from '../utils/whatsapp';

const WhatsAppIcon = ({ size = 18 }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
  </svg>
);

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuthStore();
  const navigate = useNavigate();
  
  // 🔄 POLLING AUTOMÁTICO cada 7 segundos
  const { syncData, isSyncing, lastSync } = useSyncData(7000);

  useEffect(() => {
    api.get('/dashboard')
      .then(res => setData(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);
  
  // Actualizar datos cuando llega sincronización
  useEffect(() => {
    if (syncData && syncData.platforms) {
      // El dashboard se actualiza automáticamente cuando vuelven datos nuevos
      setData(prev => prev ? { ...prev, ...syncData } : syncData);
    }
  }, [syncData]);

  const calculateDaysLeft = (dateString) => {
    if (!dateString) return 0;
    return differenceInDays(new Date(dateString.substring(0, 10)), startOfDay(new Date()));
  };

  const goToInventory = (searchTerm, accountId) => {
    navigate('/accounts', { state: { search: searchTerm, highlightId: accountId } });
  };

  const getFirstFailedAccountId = () => {
    if (data?.failed_profiles && data.failed_profiles.length > 0) return data.failed_profiles[0].account_id;
    return null;
  };

  // Lógica para el banner de suscripción
  const daysUntilSubscriptionExpires = calculateDaysLeft(user?.subscription_expires_at);
  const isAdmin = Number(user?.is_super_admin) === 1;

  if (loading) return <div className="flex justify-center p-20"><Loader2 className="animate-spin text-primary" size={40} /></div>;
  if (!data) return null;

  return (
    <div className="space-y-8 pb-10">
      {/* SALUDO Y ENCABEZADO */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-white">Hola, {user?.name || 'Admin'} 👋</h2>
          <p className="text-zinc-400">Resumen operativo del día para <strong>{user?.business_name || 'Huayra Mx'}</strong>.</p>
        </div>
      </div>

      {/* BANNER DE SUSCRIPCIÓN (Solo para Revendedores con 5 días o menos) */}
      {!isAdmin && daysUntilSubscriptionExpires !== null && daysUntilSubscriptionExpires <= 5 && (
        <div className={`p-4 rounded-2xl border flex flex-col md:flex-row items-center justify-between gap-4 animate-pulse ${
          daysUntilSubscriptionExpires <= 0 
          ? 'bg-red-500/10 border-red-500 text-red-500' 
          : 'bg-yellow-500/10 border-yellow-500 text-yellow-500'
        }`}>
          <div className="flex items-center gap-3 text-center md:text-left">
            <div className={`p-2 rounded-full shrink-0 ${daysUntilSubscriptionExpires <= 0 ? 'bg-red-500 text-white' : 'bg-yellow-500 text-black'}`}>
              <AlertTriangle size={24} />
            </div>
            <div>
              <p className="font-bold text-sm md:text-base uppercase tracking-wide">
                {daysUntilSubscriptionExpires <= 0 
                  ? 'Suscripción Expirada' 
                  : `Tu renta vence en ${daysUntilSubscriptionExpires} día(s)`}
              </p>
              <p className="text-xs opacity-90">Renueva para evitar el corte automático de tu acceso al panel.</p>
            </div>
          </div>
          <a 
            href={`https://wa.me/5217227453989?text=Hola,%20necesito%20renovar%20mi%20renta%20de%20${user?.business_name}`} 
            target="_blank" 
            rel="noopener noreferrer"
            className={`px-6 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 transition-transform active:scale-95 shadow-lg ${
              daysUntilSubscriptionExpires <= 0 ? 'bg-red-600 hover:bg-red-500 text-white shadow-red-900/20' : 'bg-yellow-500 hover:bg-yellow-400 text-black shadow-yellow-900/20'
            }`}
          >
            Renovar por WhatsApp <ExternalLink size={16}/>
          </a>
        </div>
      )}

      {/* ACCESO RÁPIDO */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Link to="/sell" className="bg-gradient-to-r from-green-600 to-emerald-600 p-6 rounded-2xl shadow-lg shadow-green-500/20 flex items-center justify-between hover:scale-[1.02] transition-transform cursor-pointer group">
          <div><h3 className="text-2xl font-bold text-white mb-1">Nueva Venta</h3><p className="text-green-100 text-sm">Registrar perfil o cuenta completa</p></div>
          <div className="bg-white/20 p-3 rounded-full text-white group-hover:rotate-12 transition-transform"><Zap size={32} fill="currentColor" /></div>
        </Link>
      </div>

      {/* SOPORTE URGENTE */}
      {data.failed_profiles?.length > 0 && (
        <div className="bg-yellow-500/10 border border-yellow-500/50 rounded-2xl p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-xl font-bold text-yellow-500 flex items-center gap-2"><AlertOctagon /> SOPORTE TÉCNICO URGENTE</h3>
            <button onClick={() => { const id = getFirstFailedAccountId(); if (id) goToInventory(null, id); }} className="bg-yellow-500 text-black px-4 py-2 rounded-lg font-bold text-sm hover:bg-yellow-400 shadow-lg transition-colors">Ir a Reparar</button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.failed_profiles.map(p => (
              <div key={p.id} onClick={() => goToInventory(null, p.account_id)} className="bg-black/40 p-3 rounded-xl border border-yellow-500/30 flex items-center gap-3 cursor-pointer hover:bg-yellow-500/10 transition-colors">
                <div className="h-10 w-10 bg-black rounded-lg p-1 border border-zinc-700 shrink-0"><img src={p.account?.platform?.logo_url} className="w-full h-full object-contain" alt="logo"/></div>
                <div><div className="text-yellow-200 font-bold text-sm">{p.account?.platform?.name}</div><div className="text-zinc-400 text-xs">Cliente: {p.customer_name || 'Sin nombre'}</div></div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* STATS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Link to="/sales-history" className="bg-dark-card border border-zinc-800 p-6 rounded-2xl shadow-lg relative overflow-hidden hover:border-green-500/50 transition-colors group">
          <div className="flex items-center gap-4 mb-4"><div className="p-3 bg-green-500/20 rounded-xl text-green-400"><TrendingUp size={24} /></div><span className="text-zinc-400 font-medium text-sm group-hover:text-white transition-colors">Ingresos Netos</span></div>
          <div className="text-3xl font-bold text-white mb-1">${data.stats?.income || '0.00'}</div>
          <p className="text-[10px] text-zinc-500 flex items-center gap-1 group-hover:text-green-400 uppercase font-bold tracking-wider">Ver historial <ArrowRight size={10}/></p>
        </Link>

        <Link to="/refunds" className="bg-dark-card border border-zinc-800 p-6 rounded-2xl shadow-lg relative overflow-hidden hover:border-red-500/50 transition-colors group">
          <div className="flex items-center gap-4 mb-4"><div className="p-3 bg-red-500/20 rounded-xl text-red-400"><TrendingDown size={24} /></div><span className="text-zinc-400 font-medium text-sm group-hover:text-white transition-colors">Total Reembolsado</span></div>
          <div className="text-3xl font-bold text-white mb-1">-${data.stats?.refunds || '0.00'}</div>
          <p className="text-[10px] text-zinc-500 flex items-center gap-1 group-hover:text-red-400 uppercase font-bold tracking-wider">Ver detalles <ArrowRight size={10}/></p>
        </Link>

        <Link to="/customers" className="bg-dark-card border border-zinc-800 p-6 rounded-2xl shadow-lg relative overflow-hidden hover:border-purple-500/50 transition-colors group">
          <div className="flex items-center gap-4 mb-4"><div className="p-3 bg-purple-500/20 rounded-xl text-purple-400"><Users size={24} /></div><span className="text-zinc-400 font-medium text-sm group-hover:text-white transition-colors">Clientes Activos</span></div>
          <div className="text-3xl font-bold text-white mb-1">{data.stats?.occupied || 0}</div>
          <p className="text-[10px] text-zinc-500 flex items-center gap-1 group-hover:text-purple-400 uppercase font-bold tracking-wider">Ir a Cartera <ArrowRight size={10}/></p>
        </Link>

        <Link to="/accounts" state={{ filterStatus: 'libre' }} className="bg-dark-card border border-zinc-800 p-6 rounded-2xl shadow-lg relative overflow-hidden hover:border-blue-500/50 transition-colors group">
          <div className="flex items-center gap-4 mb-4"><div className="p-3 bg-blue-500/20 rounded-xl text-blue-400"><MonitorPlay size={24} /></div><span className="text-zinc-400 font-medium text-sm group-hover:text-white transition-colors">Stock Disponible</span></div>
          <div className="text-3xl font-bold text-white mb-1">{data.stats?.free || 0}</div>
          <p className="text-[10px] text-zinc-500 flex items-center gap-1 group-hover:text-blue-400 uppercase font-bold tracking-wider">Ver inventario <ArrowRight size={10}/></p>
        </Link>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        {/* PRÓXIMOS COBROS */}
        <div className="bg-dark-card border border-zinc-800 rounded-2xl p-6 shadow-xl">
          <div className="flex justify-between items-center mb-6"><h3 className="text-xl font-bold text-white flex items-center gap-2"><Wallet className="text-green-400" size={20}/> Próximos Cobros</h3><Link to="/customers" className="text-xs text-primary hover:underline uppercase font-bold">Ver todo</Link></div>
          {(!data.expiring_profiles || data.expiring_profiles.length === 0) ? (
            <div className="text-center py-10 text-zinc-500 border border-dashed border-zinc-800 rounded-xl"><p>🎉 Todo al día.</p></div>
          ) : (
            <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
              {data.expiring_profiles.map(p => {
                const daysRemaining = calculateDaysLeft(p.due_date);
                return (
                  <div key={p.id} className="bg-zinc-900/50 border border-zinc-800 p-3 rounded-xl flex items-center gap-3 hover:bg-zinc-800 transition-colors group">
                    <div className="h-10 w-10 bg-black rounded-lg p-1 border border-zinc-700 shrink-0 cursor-pointer" onClick={() => goToInventory(p.customer_name, p.account_id)}><img src={p.account?.platform?.logo_url} className="w-full h-full object-contain" alt="logo"/></div>
                    <div className="flex-1 min-w-0 cursor-pointer" onClick={() => goToInventory(p.customer_name, p.account_id)}>
                      <div className="flex justify-between items-center"><h4 className="text-white font-bold text-sm truncate group-hover:text-primary transition-colors">{p.customer_name || 'Desconocido'}</h4><span className={`text-[10px] font-bold px-2 rounded uppercase ${daysRemaining < 0 ? 'text-red-400 bg-red-500/10' : daysRemaining === 0 ? 'text-orange-400 bg-orange-500/10' : 'text-green-400 bg-green-500/10'}`}>{daysRemaining < 0 ? 'VENCIDO' : daysRemaining === 0 ? 'HOY' : `${daysRemaining} días`}</span></div>
                      <p className="text-zinc-500 text-xs truncate">{p.account?.platform?.name} • {p.customer_phone || 'Sin tel'}</p>
                    </div>
                    <button onClick={(e) => { e.stopPropagation(); sendWhatsappReminder(p.customer_name, p.customer_phone, p.account?.platform?.name, p.due_date, user?.business_name || user?.name); }} className="h-8 w-8 bg-green-600/20 hover:bg-green-600 hover:text-white text-green-500 rounded-lg flex items-center justify-center transition-all" title="WhatsApp"><WhatsAppIcon /></button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* CUENTAS PROVEEDOR */}
        <div className="bg-dark-card border border-zinc-800 rounded-2xl p-6 shadow-xl">
          <div className="flex justify-between items-center mb-6"><h3 className="text-xl font-bold text-white flex items-center gap-2"><Calendar className="text-red-400" size={20}/> A Renovar (Proveedor)</h3></div>
          {(!data.expiring_accounts || data.expiring_accounts.length === 0) ? (
            <div className="text-center py-10 text-zinc-500 border border-dashed border-zinc-800 rounded-xl"><p>✨ Cuentas al día.</p></div>
          ) : (
            <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
              {data.expiring_accounts.map(acc => {
                const daysRemaining = calculateDaysLeft(acc.cut_date);
                return (
                  <div key={acc.id} onClick={() => goToInventory(acc.email, acc.id)} className="bg-zinc-900/50 border border-zinc-800 p-3 rounded-xl flex items-center gap-3 cursor-pointer hover:bg-zinc-800 transition-colors">
                    <img src={acc.platform?.logo_url} className="h-10 w-10 bg-black rounded-lg object-contain border border-zinc-700" alt="platform"/>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between"><h4 className="text-white font-bold text-sm truncate">{acc.platform?.name}</h4><span className="text-[10px] text-red-400 font-bold bg-red-500/10 px-2 rounded uppercase">{daysRemaining < 0 ? 'VENCIDA' : `${daysRemaining} días`}</span></div>
                      <p className="text-zinc-500 text-xs truncate">{acc.email}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}