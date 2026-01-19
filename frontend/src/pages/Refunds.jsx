import { useEffect, useState } from 'react';
import api from '../services/api';
import { Loader2, ArrowLeft, TrendingDown } from 'lucide-react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

export default function Refunds() {
  const [refunds, setRefunds] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/refunds').then(res => setRefunds(res.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-20 text-center"><Loader2 className="animate-spin inline text-primary"/></div>;

  return (
    <div className="max-w-4xl mx-auto pb-10">
      <Link to="/dashboard" className="text-zinc-400 hover:text-white flex items-center gap-2 mb-6"><ArrowLeft size={16}/> Volver</Link>
      <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2"><TrendingDown className="text-red-500"/> Historial de Reembolsos</h2>
      <div className="bg-dark-card border border-zinc-800 rounded-xl overflow-hidden">
          <table className="w-full text-left text-sm">
              <thead className="bg-zinc-900/50 text-zinc-500 border-b border-zinc-700">
                  <tr><th className="p-4">Fecha</th><th className="p-4">Plataforma</th><th className="p-4">Cliente</th><th className="p-4 text-right">Devuelto</th></tr>
              </thead>
              <tbody>
                  {refunds.map(r => (
                      <tr key={r.id} className="border-b border-zinc-800 hover:bg-zinc-800/30">
                          <td className="p-4 text-zinc-400">{r.created_at ? format(new Date(r.created_at), "d MMM, HH:mm", { locale: es }) : '-'}</td>
                          <td className="p-4 font-bold text-white">{r.platform_name}</td>
                          <td className="p-4 text-zinc-300">{r.customer_name}</td>
                          <td className="p-4 text-right font-bold text-red-400">-${r.amount}</td>
                      </tr>
                  ))}
                  {refunds.length === 0 && <tr><td colSpan="4" className="p-8 text-center text-zinc-500">Sin reembolsos.</td></tr>}
              </tbody>
          </table>
      </div>
    </div>
  );
}