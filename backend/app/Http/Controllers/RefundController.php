<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Refund;

class RefundController extends Controller
{
    // MÉTODO 1: Listar Reembolsos (Actualizado para usar tenant_id)
    public function index(Request $request)
    {
        $user = $request->user();
        $tenantId = $user->parent_id ?? $user->id;
        
        // CORRECCIÓN: Usamos tenant_id para ser consistentes con el resto del sistema
        return Refund::where('tenant_id', $tenantId)
            ->orderBy('created_at', 'desc')
            ->get();
    }

    // MÉTODO 2: Guardar Nuevo Reembolso
    public function store(Request $request)
    {
        $request->validate([
            'amount' => 'required|numeric',
            'customer_name' => 'nullable|string',
            'platform_name' => 'nullable|string'
        ]);

        $user = $request->user();

        Refund::create([
            'tenant_id' => $user->id, // <--- ¡ESTA LÍNEA FALTABA!
            'user_id' => $user->id,   // Mantenemos este por si acaso lo usas en otro lado
            'customer_name' => $request->customer_name,
            'platform_name' => $request->platform_name, // Importante para que salga el logo
            'amount' => $request->amount,
            'reason' => 'Reembolso desde sistema'
        ]);

        return response()->json(['message' => 'Reembolso registrado con éxito']);
    }
}