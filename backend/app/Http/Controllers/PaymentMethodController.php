<?php

namespace App\Http\Controllers;

use App\Models\PaymentMethod;
use Illuminate\Http\Request;

class PaymentMethodController extends Controller
{
    // VER TODAS LAS CUENTAS (Solo las del usuario logueado)
    public function index(Request $request)
    {
        // Blindaje: Laravel busca automáticamente las tarjetas relacionadas al usuario
        return response()->json($request->user()->paymentMethods);
    }

    // GUARDAR NUEVA CUENTA
    public function store(Request $request)
    {
        $validated = $request->validate([
            'bank_name' => 'required|string|max:50',
            'account_holder' => 'required|string|max:100',
            'account_number' => 'nullable|string|max:20', // Opcional
            'clabe' => 'nullable|string|size:18',         // Opcional pero estricto en 18 chars
        ]);

        // Blindaje: Creamos la tarjeta vinculada forzosamente al ID del usuario logueado
        // Esto evita que alguien intente guardar una tarjeta a nombre de otro ID.
        $paymentMethod = $request->user()->paymentMethods()->create($validated);

        return response()->json([
            'message' => 'Método de pago agregado correctamente',
            'data' => $paymentMethod
        ], 201);
    }

    // ACTUALIZAR CUENTA
    public function update(Request $request, $id)
    {
        // 1. Buscamos la tarjeta
        $paymentMethod = PaymentMethod::find($id);

        // 2. BLINDAJE CRÍTICO: Verificamos que la tarjeta pertenezca al usuario que la quiere editar
        if (!$paymentMethod || $paymentMethod->tenant_id !== $request->user()->id) {
            return response()->json(['message' => 'No tienes permiso para editar esta cuenta.'], 403);
        }

        $validated = $request->validate([
            'bank_name' => 'required|string|max:50',
            'account_holder' => 'required|string|max:100',
            'account_number' => 'nullable|string|max:20',
            'clabe' => 'nullable|string|size:18',
            'is_active' => 'boolean'
        ]);

        $paymentMethod->update($validated);

        return response()->json([
            'message' => 'Datos actualizados correctamente',
            'data' => $paymentMethod
        ]);
    }

    // ELIMINAR CUENTA
    public function destroy(Request $request, $id)
    {
        $paymentMethod = PaymentMethod::find($id);

        // BLINDAJE CRÍTICO: Solo el dueño puede borrarla
        if (!$paymentMethod || $paymentMethod->tenant_id !== $request->user()->id) {
            return response()->json(['message' => 'No tienes permiso para eliminar esta cuenta.'], 403);
        }

        $paymentMethod->delete();

        return response()->json(['message' => 'Cuenta eliminada correctamente']);
    }
}