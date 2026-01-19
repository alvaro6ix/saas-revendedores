import { useEffect, useState } from 'react';
import api from '../services/api';

/**
 * Hook personalizado para sincronización automática (polling)
 * 
 * Sincroniza datos cada 5-10 segundos haciendo llamadas a /api/sync
 * Perfecto para que múltiples usuarios vean cambios casi en tiempo real
 */
export const useSyncData = (interval = 7000) => {
  const [syncData, setSyncData] = useState(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSync, setLastSync] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Primera sincronización al montar
    const fetchSync = async () => {
      setIsSyncing(true);
      try {
        const res = await api.get('/sync');
        setSyncData(res.data);
        setLastSync(new Date());
        setError(null);
      } catch (err) {
        setError(err.response?.data?.message || 'Error de sincronización');
        console.error('Error sincronizando:', err);
      } finally {
        setIsSyncing(false);
      }
    };

    // Llamar inmediatamente
    fetchSync();

    // Luego repetir cada X milisegundos
    const syncInterval = setInterval(fetchSync, interval);

    return () => clearInterval(syncInterval);
  }, [interval]);

  return {
    syncData,
    isSyncing,
    lastSync,
    error
  };
};
