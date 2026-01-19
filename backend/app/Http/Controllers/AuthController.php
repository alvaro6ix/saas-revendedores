<?php

namespace App\Http\Controllers;

use App\Models\Tenant;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter; 
use Illuminate\Validation\ValidationException;
use Carbon\Carbon;

class AuthController extends Controller
{
    /**
     * INICIO DE SESIÓN BLINDADO
     */
    public function login(Request $request)
    {
        $request->validate([
            'email' => 'required|email',
            'password' => 'required',
        ]);

        $throttleKey = strtolower($request->input('email')) . '|' . $request->ip();

        if (RateLimiter::tooManyAttempts($throttleKey, 5)) {
            $seconds = RateLimiter::availableIn($throttleKey);
            return response()->json([
                'message' => 'Seguridad: Demasiados intentos fallidos. Intenta en ' . $seconds . ' segundos.'
            ], 429);
        }

        $tenant = Tenant::where('email', $request->email)->first();

        if (!$tenant || !Hash::check($request->password, $tenant->password)) {
            RateLimiter::hit($throttleKey, 60);
            throw ValidationException::withMessages([
                'email' => ['Credenciales incorrectas.'],
            ]);
        }

        RateLimiter::clear($throttleKey);

        // Verificación de Suscripción para Revendedores
        if (!$tenant->is_super_admin) {
            if (!$tenant->is_active) {
                return response()->json(['message' => 'Cuenta suspendida.'], 403);
            }
            if ($tenant->subscription_expires_at && Carbon::parse($tenant->subscription_expires_at)->isPast()) {
                return response()->json(['message' => 'Suscripción vencida.'], 403);
            }
        }

        $token = $tenant->createToken('auth_token')->plainTextToken;

        return response()->json([
            'status' => 'success',
            'user' => $tenant,
            'access_token' => $token,
            'token_type' => 'Bearer',
        ]);
    }

    /**
     * OBTENER DATOS DEL USUARIO (Ruta /me)
     */
    public function me(Request $request)
    {
        return response()->json($request->user());
    }

    /**
     * CERRAR SESIÓN (Ruta /logout)
     */
    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();
        return response()->json(['message' => 'Sesión cerrada']);
    }

    /**
     * ACTUALIZAR PERFIL (Ruta /profile)
     */
    public function updateProfile(Request $request)
    {
        $tenant = $request->user();

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'business_name' => 'required|string|max:255',
            'whatsapp_number' => 'nullable|string',
            'password' => 'nullable|min:6|confirmed',
        ]);

        if ($request->filled('password')) {
            $validated['password'] = Hash::make($request->password);
        } else {
            unset($validated['password']);
        }

        $tenant->update($validated);

        return response()->json([
            'message' => 'Perfil actualizado correctamente',
            'user' => $tenant
        ]);
    }
}