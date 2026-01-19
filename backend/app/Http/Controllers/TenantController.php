<?php

namespace App\Http\Controllers;

use App\Models\Tenant;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class TenantController extends Controller
{
    public function index(Request $request)
    {
        // Solo admin ve TODOS los revendedores
        // Revendedores solo ven sus sub-revendedores (nunca aplica aquí porque solo admin accede)
        if ($request->user()->is_super_admin) {
            return Tenant::where('parent_id', null)
                        ->where('id', '!=', $request->user()->id)
                        ->with('children') // Traer también los sub-revendedores
                        ->orderBy('created_at', 'desc')
                        ->get();
        }
        
        // Si no es admin, retorna vacío (no debería acceder a esta ruta)
        return response()->json([], 403);
    }

    public function store(Request $request)
    {
        // Solo admin puede crear revendedores
        if (!$request->user()->is_super_admin) {
            return response()->json(['message' => 'No tienes permiso para crear revendedores'], 403);
        }

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'business_name' => 'required|string|max:255',
            'email' => 'required|email|unique:tenants,email',
            'password' => 'required|min:6',
            'whatsapp_number' => 'nullable|string',
            'parent_id' => 'nullable|exists:tenants,id', // Si es sub-revendedor
            'logo_file' => 'nullable|image|max:2048'
        ]);

        $validated['password'] = Hash::make($validated['password']);
        $validated['is_active'] = true;
        $validated['is_super_admin'] = false;
        
        // Determinar tipo de usuario y heredar suscripción del padre
        if ($validated['parent_id']) {
            $validated['tipo_usuario'] = 'sub_revendedor';
            // Los sub-revendedores heredan la fecha de suscripción del padre
            $parent = Tenant::findOrFail($validated['parent_id']);
            $validated['subscription_expires_at'] = $parent->subscription_expires_at;
        } else {
            $validated['tipo_usuario'] = 'revendedor';
            // Dar 30 días de vida por defecto a revendedores
            $validated['subscription_expires_at'] = now()->addDays(30);
        }

        if ($request->hasFile('logo_file')) {
            $path = $request->file('logo_file')->store('avatars', 'public');
            $validated['logo_url'] = asset('storage/' . $path);
        }

        $tenant = Tenant::create($validated);

        return response()->json($tenant, 201);
    }

    public function update(Request $request, $id)
    {
        $tenant = Tenant::findOrFail($id);

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'business_name' => 'required|string|max:255',
            'email' => 'required|email|unique:tenants,email,' . $id,
            'whatsapp_number' => 'nullable|string',
            'password' => 'nullable|min:6',
            'is_active' => 'boolean', // 1 o 0
            'logo_file' => 'nullable|image|max:2048'
        ]);

        if (!empty($validated['password'])) {
            $tenant->password = Hash::make($validated['password']);
        }

        if ($request->hasFile('logo_file')) {
            $path = $request->file('logo_file')->store('avatars', 'public');
            $tenant->logo_url = asset('storage/' . $path);
        }

        // Si reactivamos la cuenta, le damos 30 días más si ya estaba vencida (Opcional)
        if ($request->boolean('is_active') && $tenant->subscription_expires_at < now()) {
             $tenant->subscription_expires_at = now()->addDays(30);
        }

        // Excluimos password y archivo porque ya los tratamos arriba
        $tenant->update(collect($validated)->except(['password', 'logo_file'])->toArray());

        return response()->json($tenant);
    }

    public function destroy($id)
    {
        $tenant = Tenant::findOrFail($id);
        $tenant->delete();
        return response()->json(['message' => 'Vendedor eliminado']);
    }
}