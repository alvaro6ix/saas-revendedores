<?php

namespace App\Http\Controllers;

use App\Models\Profile;
use App\Models\Account;
use App\Models\Platform;
use App\Models\Client;
use App\Models\Sale;
use App\Models\Transaction;
use App\Models\Refund;
use App\Models\Subscription;
use Illuminate\Http\Request;

class ProfileController extends Controller
{
    public function update(Request $request, Profile $profile)
    {
        if ($profile->account->tenant_id !== $request->user()->id) {
            return response()->json(['message' => 'No autorizado'], 403);
        }

        // Validación: Aceptamos nulos explícitamente
        $validated = $request->validate([
            'customer_name' => 'nullable|string|max:255',
            'customer_phone' => 'nullable|string|max:50',
            'due_date' => 'nullable|date',
            'pin' => 'nullable|string|max:10',
            'status' => 'required|string'
        ]);

        $profile->update($validated);
        
        return response()->json($profile);
    }

    public function release(Request $request, Profile $profile)
    {
        if ($profile->account->tenant_id !== $request->user()->id) {
            return response()->json(['message' => 'No autorizado'], 403);
        }

        $profile->update([
            'customer_name' => null,
            'customer_phone' => null,
            'due_date' => null,
            'status' => 'libre'
        ]);

        return response()->json($profile);
    }

    public function removePin(Request $request, Profile $profile)
    {
        if ($profile->account->tenant_id !== $request->user()->id) {
            return response()->json(['message' => 'No autorizado'], 403);
        }

        $profile->update(['pin' => null]);
        return response()->json($profile);
    }

    public function resetAccountData(Request $request)
    {
        $user = $request->user();
        
        try {
            // Obtener todos los IDs de cuentas del usuario
            $accountIds = Account::where('tenant_id', $user->id)->pluck('id');
            
            // Obtener IDs de perfiles asociados a estas cuentas
            $profileIds = Profile::whereIn('account_id', $accountIds)->pluck('id');
            
            // Obtener IDs de clientes del usuario
            $clientIds = Client::where('tenant_id', $user->id)->pluck('id');
            
            // Borrar en orden de dependencias
            // Las transacciones se eliminan por subscription_id
            $subscriptionIds = Subscription::whereIn('profile_id', $profileIds)
                ->orWhereIn('client_id', $clientIds)
                ->pluck('id');
            
            Transaction::whereIn('subscription_id', $subscriptionIds)->delete();
            Sale::whereIn('account_id', $accountIds)->delete();
            Refund::where('user_id', $user->id)->delete();
            Subscription::whereIn('profile_id', $profileIds)
                ->orWhereIn('client_id', $clientIds)
                ->delete();
            Profile::whereIn('account_id', $accountIds)->delete();
            Account::where('tenant_id', $user->id)->delete();
            Platform::where('tenant_id', $user->id)->delete();
            Client::where('tenant_id', $user->id)->delete();
            
            return response()->json([
                'message' => 'Datos limpiados correctamente. Tu acceso sigue intacto.',
                'success' => true
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Error al limpiar datos: ' . $e->getMessage(),
                'success' => false
            ], 500);
        }
    }
}
