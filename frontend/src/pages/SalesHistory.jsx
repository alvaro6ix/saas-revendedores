import { useEffect, useState, useMemo, useCallback } from 'react';
import api from '../services/api';
import { 
    Loader2, TrendingUp, TrendingDown, DollarSign, 
    Star, AlertCircle, Search, Filter, X, ImageOff 
} from 'lucide-react';

export default function SalesHistory() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Filtros
  const [timeRange, setTimeRange] = useState('month'); 
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all'); // 'all', 'sale', 'refund'

  // Carga de datos
  useEffect(() => {
    let isMounted = true;
    
    const fetchData = async () => {
      setLoading(true);
      try {
          const res = await api.get(`/sales/analytics?range=${timeRange}`);
          if (isMounted) setData(res.data);
      } catch (error) {
          console.error("Error cargando datos:", error);
      } finally {
          if (isMounted) setLoading(false);
      }
    };

    fetchData();

    // Limpieza para evitar errores si cambias de pestaña rápido
    return () => { isMounted = false; };
  }, [timeRange]);

  // --- OPTIMIZACIÓN CRÍTICA (useMemo) ---
  // Esto evita que la página se congele al dar clic. Solo recalcula si cambian los datos.
  const filteredHistory = useMemo(() => {
      if (!data || !data.history) return [];
      
      return data.history.filter(item => {
          const term = searchTerm.toLowerCase().trim();
          const customer = (item.customer || '').toLowerCase();
          const platform = (item.platform || '').toLowerCase(); 
          const detail = (item.detail || '').toLowerCase();

          // Filtro de Texto
          const matchesSearch = 
            !term || // Si no hay termino, pasa todo
            customer.includes(term) || 
            platform.includes(term) ||
            detail.includes(term);
          
          // Filtro de Tipo
          const matchesType = typeFilter === 'all' 
              ? true 
              : item.type === typeFilter;

          return matchesSearch && matchesType;
      });
  }, [data, searchTerm, typeFilter]); // Solo se ejecuta si estas variables cambian

  // --- MANEJADORES OPTIMIZADOS (useCallback) ---
  const handleCardClick = useCallback((type, searchVal = '') => {
      setTypeFilter(type);
      if (searchVal) {
          setSearchTerm(searchVal);
      } else if (type === 'all' && !searchVal) {
          setSearchTerm('');
      }
  }, []);

  const resetFilters = useCallback(() => {
      setTypeFilter('all');
      setSearchTerm('');
  }, []);

  // Formato de fecha ligero
  const formatDate = (dateString) => {
      if (!dateString) return '-';
      return new Date(dateString).toLocaleDateString('es-MX', { day: '2-digit', month: 'short' });
  };

  const formatTime = (dateString) => {
      if (!dateString) return '-';
      return new Date(dateString).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="space-y-8 pb-10">
      
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
              <h2 className="text-3xl font-bold text-white flex items-center gap-2">Reporte de Ventas 📈</h2>
              <p className="text-zinc-400">Tus ingresos, reembolsos y rendimiento.</p>
          </div>
          
          <div className="flex flex-col md:flex-row gap-3 w-full md:w-auto">
              <div className="relative group w-full md:w-auto">
                  <Search className="absolute left-3 top-2.5 text-zinc-500" size={18}/>
                  <input 
                    type="text" 
                    placeholder="Buscar..." 
                    className="bg-zinc-900 border border-zinc-700 text-white pl-10 pr-4 py-2 rounded-xl focus:ring-2 focus:ring-green-500 outline-none w-full md:w-64 transition-all" 
                    value={searchTerm} 
                    onChange={e => setSearchTerm(e.target.value)}
                  />
                  {searchTerm && (
                    <button onClick={() => setSearchTerm('')} className="absolute right-3 top-2.5 text-zinc-500 hover:text-white">
                        <X size={14}/>
                    </button>
                  )}
              </div>

              <div className="flex bg-zinc-900 p-1 rounded-xl border border-zinc-800 self-start">
                  {['week', 'month', 'all'].map((range) => (
                      <button 
                        key={range}
                        onClick={() => setTimeRange(range)} 
                        className={`px-4 py-2 rounded-lg text-xs font-bold transition-all capitalize ${timeRange === range ? 'bg-zinc-700 text-white shadow' : 'text-zinc-500 hover:text-zinc-300'}`}
                      >
                        {range === 'week' ? 'Semana' : range === 'month' ? 'Mes' : 'Todo'}
                      </button>
                  ))}
              </div>
          </div>
      </div>

      {loading ? (
          <div className="p-20 text-center"><Loader2 className="animate-spin inline text-green-500" size={40}/></div>
      ) : (
          <>
            {/* --- TARJETAS INTERACTIVAS --- */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                
                {/* 1. Ingreso Neto */}
                <div 
                    onClick={resetFilters}
                    className={`p-6 rounded-2xl shadow-lg relative overflow-hidden group cursor-pointer transition-all border ${typeFilter === 'all' && !searchTerm ? 'bg-gradient-to-br from-green-900/40 to-black border-green-500' : 'bg-zinc-900 border-zinc-800 hover:border-green-500/50'}`}
                >
                    <div className="absolute top-0 right-0 p-4 opacity-10"><DollarSign size={80}/></div>
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-green-500/20 rounded-lg text-green-400"><DollarSign size={20}/></div>
                        <span className="text-sm text-green-400 font-bold">Ingresos Netos</span>
                    </div>
                    <div className="text-3xl font-bold text-white">${data?.cards?.net_income?.toFixed(2) || '0.00'}</div>
                    <p className="text-zinc-500 text-[10px] mt-2 flex items-center gap-1">
                        <Filter size={10}/> Ver todo
                    </p>
                </div>

                {/* 2. Ventas */}
                <div 
                    onClick={() => handleCardClick('sale')}
                    className={`p-6 rounded-2xl relative overflow-hidden group cursor-pointer transition-all border ${typeFilter === 'sale' ? 'bg-blue-900/20 border-blue-500' : 'bg-zinc-900 border-zinc-800 hover:border-blue-500/50'}`}
                >
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-blue-500/20 rounded-lg text-blue-400"><TrendingUp size={20}/></div>
                        <span className="text-sm text-zinc-400 font-bold">Ventas</span>
                    </div>
                    <div className="text-3xl font-bold text-white">{data?.cards?.sales_count || 0}</div>
                    <p className="text-zinc-500 text-[10px] mt-2 flex items-center gap-1">
                        <Filter size={10}/> Ver solo ingresos
                    </p>
                </div>

                {/* 3. Reembolsos */}
                <div 
                    onClick={() => handleCardClick('refund')}
                    className={`p-6 rounded-2xl relative overflow-hidden group cursor-pointer transition-all border ${typeFilter === 'refund' ? 'bg-red-900/20 border-red-500' : 'bg-zinc-900 border-zinc-800 hover:border-red-500/50'}`}
                >
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-red-500/20 rounded-lg text-red-400"><TrendingDown size={20}/></div>
                        <span className="text-sm text-zinc-400 font-bold">Reembolsos</span>
                    </div>
                    <div className="text-3xl font-bold text-white">-${Math.abs(data?.cards?.total_refunds || 0).toFixed(2)}</div>
                    <p className="text-zinc-500 text-[10px] mt-2 flex items-center gap-1">
                        <Filter size={10}/> Ver solo pérdidas
                    </p>
                </div>

                {/* 4. Top Plataforma */}
                <div 
                    onClick={() => {
                        if (data?.platforms?.best?.name) {
                            handleCardClick('all', data.platforms.best.name);
                        }
                    }}
                    className={`p-6 rounded-2xl relative overflow-hidden group cursor-pointer transition-all border bg-zinc-900 border-zinc-800 hover:border-purple-500/50 ${searchTerm === data?.platforms?.best?.name ? 'border-purple-500 bg-purple-900/10' : ''}`}
                >
                    <div className="flex items-center gap-3 mb-2 relative z-10">
                        <div className="p-2 bg-purple-500/20 rounded-lg text-purple-400"><Star size={20}/></div>
                        <span className="text-sm text-zinc-400 font-bold">Más Vendida</span>
                    </div>
                    {data?.platforms?.best ? (
                        <div className="relative z-10">
                            <div className="text-xl font-bold text-white truncate">{data.platforms.best.name}</div>
                            <p className="text-zinc-500 text-[10px] mt-2 flex items-center gap-1">
                                <Search size={10}/> Filtrar por {data.platforms.best.name}
                            </p>
                        </div>
                    ) : <span className="text-zinc-500">--</span>}
                    {data?.platforms?.best?.logo && <img src={data.platforms.best.logo} className="absolute -bottom-2 -right-2 w-24 h-24 object-contain opacity-10 grayscale group-hover:opacity-20 transition-opacity z-0"/>}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                
                {/* TABLA DE RESULTADOS */}
                <div className="lg:col-span-2 bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-lg flex flex-col">
                    <div className="p-5 border-b border-zinc-800 flex justify-between items-center bg-zinc-900/30">
                        <h3 className="font-bold text-white flex items-center gap-2">
                            {typeFilter === 'all' && !searchTerm && 'Historial Completo'}
                            {typeFilter === 'sale' && <span className="text-blue-400 flex items-center gap-2"><TrendingUp size={16}/> Solo Ventas</span>}
                            {typeFilter === 'refund' && <span className="text-red-400 flex items-center gap-2"><TrendingDown size={16}/> Solo Reembolsos</span>}
                            {searchTerm && <span className="text-purple-400 flex items-center gap-2"><Search size={16}/> "{searchTerm}"</span>}
                        </h3>
                        
                        {(typeFilter !== 'all' || searchTerm) && (
                            <button onClick={resetFilters} className="text-xs text-zinc-400 hover:text-white underline">Limpiar filtros</button>
                        )}
                    </div>

                    <div className="overflow-auto max-h-[500px] custom-scrollbar">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-zinc-900/80 text-zinc-500 font-bold text-[10px] uppercase tracking-wider sticky top-0 backdrop-blur-md z-10">
                                <tr>
                                    <th className="p-4">Fecha</th>
                                    <th className="p-4">Cliente</th>
                                    <th className="p-4">Servicio</th>
                                    <th className="p-4 text-right">Monto</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-zinc-800/50">
                                {filteredHistory.map((item) => (
                                    <tr key={item.id} className="hover:bg-zinc-800/30 transition-colors group">
                                        <td className="p-4">
                                            <div className="font-bold text-zinc-300">{formatDate(item.date)}</div>
                                            <div className="text-[10px] text-zinc-500 font-mono">{formatTime(item.date)}</div>
                                        </td>
                                        <td className="p-4">
                                            <div className="font-medium text-white">{item.customer || 'Anónimo'}</div>
                                            <div className="text-[10px] text-zinc-500">{item.phone || '-'}</div>
                                        </td>
                                        <td className="p-4">
                                            <div className="flex items-center gap-2">
                                                {/* CORRECCIÓN DE IMAGEN: Si hay logo lo muestra, si no, inicial */}
                                                {item.logo ? (
                                                    <img 
                                                        src={item.logo} 
                                                        alt={item.platform}
                                                        className="w-8 h-8 rounded-md object-contain bg-white/5 border border-zinc-700"
                                                    />
                                                ) : (
                                                    <div className="w-8 h-8 rounded-md bg-zinc-800 border border-zinc-700 flex items-center justify-center text-zinc-500 font-bold text-xs">
                                                        {(item.platform || '?').charAt(0).toUpperCase()}
                                                    </div>
                                                )}
                                                <div>
                                                    <div className="text-zinc-200 text-xs font-bold capitalize">{item.platform || 'General'}</div>
                                                    <div className={`text-[9px] px-1.5 rounded inline-block mt-0.5 ${item.type === 'refund' ? 'bg-red-500/10 text-red-400' : 'bg-zinc-800 text-zinc-400'}`}>
                                                        {item.detail}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className={`p-4 text-right font-bold ${item.type === 'refund' ? 'text-red-500' : 'text-green-500'}`}>
                                            {item.type === 'refund' ? '-' : '+'}${parseFloat(item.amount).toFixed(2)}
                                        </td>
                                    </tr>
                                ))}
                                {filteredHistory.length === 0 && (
                                    <tr>
                                        <td colSpan="4" className="p-10 text-center text-zinc-500 italic">
                                            {searchTerm ? `No hay resultados para "${searchTerm}"` : "No hay movimientos registrados."}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* RESUMEN LATERAL (Estático) */}
                <div className="space-y-6">
                    <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl h-full">
                        <h3 className="font-bold text-white mb-6 text-sm">Rendimiento por Plataforma</h3>
                        {data?.platforms?.best ? (
                            <div className="space-y-4">
                                {/* Mejor Plataforma */}
                                <div className="p-4 bg-zinc-900/50 border border-zinc-800 rounded-xl">
                                    <span className="text-[10px] text-green-400 uppercase font-bold flex items-center gap-1 mb-3"><TrendingUp size={12}/> Mayor Demanda</span>
                                    <div className="flex items-center gap-3">
                                        {data.platforms.best.logo ? (
                                            <img src={data.platforms.best.logo} className="w-10 h-10 object-contain"/> 
                                        ) : (
                                            <div className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center font-bold text-zinc-500">{data.platforms.best.name.charAt(0)}</div>
                                        )}
                                        <div>
                                            <div className="font-bold text-white">{data.platforms.best.name}</div>
                                            <div className="text-xs text-zinc-400">{data.platforms.best.count} ventas</div>
                                        </div>
                                    </div>
                                </div>

                                {/* Peor Plataforma */}
                                {data.platforms.worst && data.platforms.best.name !== data.platforms.worst.name && (
                                    <div className="p-4 bg-zinc-900/50 border border-zinc-800 rounded-xl">
                                        <span className="text-[10px] text-red-400 uppercase font-bold flex items-center gap-1 mb-3"><AlertCircle size={12}/> Menor Demanda</span>
                                        <div className="flex items-center gap-3">
                                            {data.platforms.worst.logo ? (
                                                <img src={data.platforms.worst.logo} className="w-10 h-10 object-contain"/> 
                                            ) : (
                                                <div className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center font-bold text-zinc-500">{data.platforms.worst.name.charAt(0)}</div>
                                            )}
                                            <div>
                                                <div className="font-bold text-white">{data.platforms.worst.name}</div>
                                                <div className="text-xs text-zinc-400">{data.platforms.worst.count} ventas</div>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        ) : <p className="text-zinc-500 text-xs italic">Sin datos suficientes.</p>}
                    </div>
                </div>

            </div>
          </>
      )}
    </div>
  );
}