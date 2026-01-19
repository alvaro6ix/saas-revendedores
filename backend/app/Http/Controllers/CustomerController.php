<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Profile;
use App\Models\Sale; // <--- Importante
use Illuminate\Support\Facades\DB;

class CustomerController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        // Si es sub-revendedor, usar datos del padre
        $tenantId = $user->parent_id ?? $user->id;

        // 1. Buscamos perfiles activos agrupados por teléfono
        $customers = Profile::whereHas('account', fn($q) => $q->where('tenant_id', $tenantId))
            ->whereNotNull('customer_phone')
            ->where('customer_phone', '!=', '')
            ->select('customer_name', 'customer_phone')
            ->distinct()
            ->get()
            ->map(function ($c) use ($tenantId) {
                
                // 2. Buscamos los servicios de este cliente
                $services = Profile::whereHas('account', fn($q) => $q->where('tenant_id', $tenantId))
                    ->where('customer_phone', $c->customer_phone)
                    ->with(['account.platform'])
                    ->get()
                    ->map(function ($profile) {
                        // 3. ✨ TRUCO: Buscamos la última venta de este perfil
                        // Esto nos dirá cuánto pagó realmente y cuándo empezó
                        $lastSale = Sale::where('profile_id', $profile->id)
                                        ->latest()
                                        ->first();
                        
                        $profile->latest_sale = $lastSale;
                        return $profile;
                    });

                return [
                    'name' => $c->customer_name,
                    'phone' => $c->customer_phone,
                    'total_services' => $services->count(),
                    'active_services' => $services,
                ];
            });

        return response()->json($customers);
    }

    public function calculateRefund(Request $request)
    {
        // ... (Esta función ya no la usamos tanto porque calculamos en frontend, pero la dejamos por si acaso)
        return response()->json([]);
    }
}