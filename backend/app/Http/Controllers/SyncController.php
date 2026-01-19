<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;

class SyncController extends Controller
{
    /**
     * Endpoint para POLLING desde Frontend
     * 
     * Retorna todos los datos que el usuario necesita actualizar cada 5-10 segundos
     * Esto permite que múltiples usuarios vean cambios en tiempo casi real
     */
    public function sync(Request $request)
    {
        $user = $request->user();
        
        // Si es sub-revendedor, usar datos del revendedor principal (padre)
        $tenantId = $user->parent_id ?? $user->id;
        
        // Si el usuario es sub-revendedor, cargar datos del padre
        $displayUser = $user->parent_id ? $user->parent()->first() : $user;
        
        return response()->json([
            // Datos del usuario actual (o del padre si es sub)
            'user' => $displayUser,
            'currentUserId' => $user->id,
            'parentId' => $user->parent_id,
            'tenantIdUsed' => $tenantId,
            
            // Plataformas del REVENDEDOR PRINCIPAL (no del sub)
            'platforms' => \App\Models\Platform::where('tenant_id', $tenantId)
                ->orderBy('name')
                ->get(),
            
            // Cuentas del REVENDEDOR PRINCIPAL
            'accounts' => \App\Models\Account::whereHas('platform', function ($q) use ($tenantId) {
                $q->where('tenant_id', $tenantId);
            })->get(),
            
            // Perfiles (a través de cuentas)
            'profiles' => \App\Models\Profile::whereHas('account.platform', function ($q) use ($tenantId) {
                $q->where('tenant_id', $tenantId);
            })->get(),
            
            // Ventas del REVENDEDOR PRINCIPAL
            'sales' => \App\Models\Sale::whereHas('account.platform', function ($q) use ($tenantId) {
                $q->where('tenant_id', $tenantId);
            })->with('account', 'profile')->orderBy('created_at', 'desc')->get(),
            
            // Clientes del REVENDEDOR PRINCIPAL (directamente por tenant_id, no por platform)
            'customers' => \App\Models\Client::where('tenant_id', $tenantId)->get(),
            
            // Información útil
            'isSubUser' => (bool) $user->parent_id,
            
            // Timestamp del servidor (para detectar cambios)
            'timestamp' => now()->getTimestamp()
        ]);
    }
}

