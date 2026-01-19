import { useEffect, useState } from 'react';
import api from '../services/api';
import { Loader2, DollarSign, TrendingUp, Calendar, Search } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

export default function Sales() {
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ total: 0, count: 0, topPlatform: null });
  const [platformStats, setPlatformStats] = useState([]);

  useEffect(() => {
    fetchSales();
  }, []);

  const fetchSales = async () => {
    try {
      const res = await api.get('/sales');
      const data = res.data;
      setSales(data);
      calculateStats(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (data) => {
    // 1. Total Dinero y Cantidad
    const totalAmount = data.reduce((sum, sale) => sum + parseFloat(sale.amount), 0);
    
    // 2. Agrupar por Plataforma para saber la más vendida
    const groups = {};
    data.forEach(sale => {
        const name = sale.account?.platform?.name || 'Desconocido';
        if (!groups[name]) groups[name] = { name, total: 0, count: 0, color: sale.account?.platform?.color || '#6366f1' };
        groups[name].total += parseFloat(sale.amount);
        groups[name].count += 1;
    });

    // Convertir a array y ordenar
    const sortedPlatforms = Object.values(groups).sort((a, b) => b.total - a.total);

    setStats({
        total: totalAmount,
        count: data.length,
        topPlatform: sortedPlatforms[0]
    });
    setPlatformStats(sortedPlatforms);
  };

  if (loading) return <div className="p-20 text-center"><Loader2 className="animate-spin inline text-primary" size={40}/></div>;

  return (
    <div className="space-y-8 pb-10">
      <div>
        <h2 className="text-3xl font-bold text-white">Reporte de Ventas 📈</h2>
        <p className="text-zinc-400">Tus ingresos y rendimiento.</p>
      </div>

      {/* TARJETAS KPI */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Total Ingresos */}
        <div className="bg-dark-card border border-zinc-800 p-6 rounded-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10"><DollarSign size={100} className="text-green-500"/></div>
            <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-green-500/20 rounded-lg text-green-400"><DollarSign size={20}/></div>
                <span className="text-zinc-400 font-bold">Ingresos Totales</span>
            </div>
            <div className="text-4xl font-bold text-white">${stats.total.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
            <p className="text-xs text-zinc-500 mt-1">Acumulado histórico</p>
        </div>

        {/* Ventas Totales */}
        <div className="bg-dark-card border border-zinc-800 p-6 rounded-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10"><TrendingUp size={100} className="text-blue-500"/></div>
            <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-blue-500/20 rounded-lg text-blue-400"><TrendingUp size={20}/></div>
                <span className="text-zinc-400 font-bold">Ventas Realizadas</span>
            </div>
            <div className="text-4xl font-bold text-white">{stats.count}</div>
            <p className="text-xs text-zinc-500 mt-1">Transacciones exitosas</p>
        </div>

        {/* Top Plataforma */}
        <div className="bg-dark-card border border-zinc-800 p-6 rounded-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10"><TrendingUp size={100} className="text-purple-500"/></div>
            <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-purple-500/20 rounded-lg text-purple-400"><TrendingUp size={20}/></div>
                <span className="text-zinc-400 font-bold">Más Vendida</span>
            </div>
            <div className="text-2xl font-bold text-white truncate">{stats.topPlatform?.name || '--'}</div>
            <div className="text-sm text-zinc-400">
                ${stats.topPlatform?.total.toLocaleString() || '0'} generados
            </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* GRÁFICA DE BARRAS (Top Plataformas) */}
          <div className="bg-dark-card border border-zinc-800 p-6 rounded-2xl col-span-1">
              <h3 className="text-white font-bold mb-6">Rendimiento por Plataforma</h3>
              <div className="space-y-5">
                  {platformStats.map((p, index) => (
                      <div key={index}>
                          <div className="flex justify-between text-sm mb-1">
                              <span className="text-white font-medium">{p.name}</span>
                              <span className="text-zinc-400">${p.total.toLocaleString()}</span>
                          </div>
                          <div className="w-full h-3 bg-zinc-800 rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-primary rounded-full"
                                style={{ width: `${(p.total / stats.total) * 100}%` }}
                              ></div>
                          </div>
                      </div>
                  ))}
                  {platformStats.length === 0 && <p className="text-zinc-500 text-sm italic">Sin datos aún.</p>}
              </div>
          </div>

          {/* HISTORIAL DE VENTAS (TABLA) */}
          <div className="bg-dark-card border border-zinc-800 rounded-2xl col-span-1 lg:col-span-2 overflow-hidden flex flex-col">
              <div className="p-6 border-b border-zinc-800 flex justify-between items-center">
                  <h3 className="text-white font-bold">Últimas Transacciones</h3>
                  <div className="text-xs text-zinc-500 bg-black/30 px-3 py-1 rounded-full border border-zinc-700">
                      Mostrando las últimas {sales.length}
                  </div>
              </div>
              <div className="overflow-auto flex-1">
                  <table className="w-full text-left border-collapse">
                      <thead className="bg-zinc-900/50 text-xs uppercase text-zinc-500 font-medium">
                          <tr>
                              <th className="p-4">Fecha</th>
                              <th className="p-4">Cliente</th>
                              <th className="p-4">Servicio</th>
                              <th className="p-4 text-right">Monto</th>
                          </tr>
                      </thead>
                      <tbody className="text-sm text-zinc-300 divide-y divide-zinc-800">
                          {sales.map(sale => (
                              <tr key={sale.id} className="hover:bg-zinc-800/30 transition-colors">
                                  <td className="p-4 whitespace-nowrap">
                                      <div className="flex items-center gap-2">
                                          <Calendar size={14} className="text-zinc-500"/>
                                          {format(new Date(sale.created_at), "d MMM, yyyy", { locale: es })}
                                      </div>
                                      <div className="text-xs text-zinc-500 pl-6">
                                          {format(new Date(sale.created_at), "HH:mm")}
                                      </div>
                                  </td>
                                  <td className="p-4">
                                      <div className="font-bold text-white">{sale.customer_name}</div>
                                      <div className="text-xs text-zinc-500">{sale.customer_phone || 'Sin tel'}</div>
                                  </td>
                                  <td className="p-4">
                                      <div className="flex items-center gap-2">
                                          {sale.account?.platform?.logo_url && (
                                              <img src={sale.account.platform.logo_url} className="w-5 h-5 rounded object-contain bg-black"/>
                                          )}
                                          <span>{sale.account?.platform?.name || 'Eliminada'}</span>
                                      </div>
                                      <div className="text-xs text-zinc-500 mt-0.5">
                                          {sale.sale_type === 'perfil' ? 'Perfil Individual' : 'Cuenta Completa'}
                                      </div>
                                  </td>
                                  <td className="p-4 text-right font-bold text-green-400">
                                      + ${parseFloat(sale.amount).toFixed(2)}
                                  </td>
                              </tr>
                          ))}
                          {sales.length === 0 && (
                              <tr>
                                  <td colSpan="4" className="p-8 text-center text-zinc-500 italic">
                                      No hay ventas registradas todavía. ¡Ve al inventario y vende algo!
                                  </td>
                              </tr>
                          )}
                      </tbody>
                  </table>
              </div>
          </div>
      </div>
    </div>
  );
}