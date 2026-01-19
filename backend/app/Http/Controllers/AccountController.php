<?php

namespace App\Http\Controllers;

use App\Models\Account;
use App\Models\Profile;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AccountController extends Controller
{
    // Listar todas las cuentas del usuario
    public function index(Request $request)
    {
        $user = $request->user();
        $tenantId = $user->parent_id ?? $user->id;
        
        return Account::where('tenant_id', $tenantId)
            ->with(['platform', 'profiles'])
            ->orderBy('created_at', 'desc')
            ->get();
    }

    // Guardar nueva cuenta
    public function store(Request $request)
    {
        $validated = $request->validate([
            'platform_id' => 'required|exists:platforms,id',
            'email' => 'required|email',
            'password' => 'required',
            'cut_date' => 'required|date',
            'total_profiles' => 'required|integer|min:1|max:10',
            'purchase_cost' => 'nullable|numeric',
            'provider_id' => 'nullable|exists:providers,id'
        ]);

        return DB::transaction(function () use ($request, $validated) {
            // 1. Crear la Cuenta Madre (Status por defecto será 'active' si falla la asignación directa)
            $account = Account::create([
                'tenant_id' => $request->user()->id,
                'status' => 'active', // Forzamos activo al crear
                ...$validated
            ]);

            // 2. Generar perfiles vacíos
            for ($i = 1; $i <= $validated['total_profiles']; $i++) {
                Profile::create([
                    'account_id' => $account->id,
                    'profile_number' => "Perfil $i",
                    'status' => 'libre'
                ]);
            }

            return response()->json($account->load('profiles'), 201);
        });
    }

    // Actualizar datos
    public function update(Request $request, Account $account)
    {
        if ($account->tenant_id !== $request->user()->id) {
            return response()->json(['message' => 'No autorizado'], 403);
        }

        $validated = $request->validate([
            'email' => 'required|email',
            'password' => 'required',
            'cut_date' => 'required|date',
            'purchase_cost' => 'nullable|numeric'
        ]);

        $account->update($validated);

        return response()->json($account->load('platform', 'profiles'));
    }

    // Eliminar cuenta
    public function destroy(Request $request, Account $account)
    {
        if ($account->tenant_id !== $request->user()->id) {
            return response()->json(['message' => 'No autorizado'], 403);
        }
        
        $account->delete(); 
        return response()->json(['message' => 'Cuenta eliminada']);
    }

    // --- NUEVA FUNCIÓN CON DETECTOR DE ERRORES ---
    public function toggleStatus(Request $request, $id)
    {
        try {
            // 1. Buscamos la cuenta (Si no existe, fallará aquí)
            $account = Account::findOrFail($id);

            // 2. Verificamos que la cuenta sea tuya
            if ($account->tenant_id !== $request->user()->id) {
                return response()->json(['message' => 'No autorizado'], 403);
            }

            // 3. Cambiamos el estado
            // Si estaba 'active', pasa a 'damaged'. Si no, vuelve a 'active'.
            $account->status = ($account->status === 'active') ? 'damaged' : 'active';
            
            // 4. Guardamos
            $account->save();

            return response()->json([
                'message' => 'Estado actualizado',
                'status' => $account->status
            ]);

        } catch (\Exception $e) {
            // ESTO ES LO IMPORTANTE:
            // Si algo falla, devolvemos el error exacto para verlo en la pantalla
            return response()->json([
                'message' => 'ERROR DEL SISTEMA: ' . $e->getMessage()
            ], 500);
        }
    }
}