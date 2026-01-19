<?php

namespace App\Http\Controllers;

use App\Models\Platform;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class PlatformController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $tenantId = $user->parent_id ?? $user->id;
        
        return Platform::where('tenant_id', $tenantId)->orderBy('name')->get();
    }

    public function store(Request $request)
    {
        // 1. Validaciones
        $rules = [
            'name' => 'required|string|max:255',
            'default_price' => 'nullable|numeric',
            'description' => 'nullable|string',
            'price_type' => 'nullable|string|in:profile,account',
            'category' => 'nullable|string',
            'logo_url' => 'nullable|string', // URL manual
            'logo_file' => 'nullable|image|max:2048' // NUEVO: Archivo de imagen (max 2MB)
        ];

        $validated = $request->validate($rules);

        // 2. Valores por defecto
        if (!isset($validated['price_type'])) $validated['price_type'] = 'profile';
        if (!isset($validated['category'])) $validated['category'] = 'streaming';

        // 3. Lógica de Subida de Imagen
        if ($request->hasFile('logo_file')) {
            // Guardamos en la carpeta 'public/platforms'
            $path = $request->file('logo_file')->store('platforms', 'public');
            // Generamos la URL completa para guardarla en la BD
            $validated['logo_url'] = asset('storage/' . $path);
        }

        $platform = $request->user()->platforms()->create($validated);
        return response()->json($platform, 201);
    }

    public function update(Request $request, Platform $platform)
    {
        if ($platform->tenant_id !== $request->user()->id) {
            return response()->json(['message' => 'No autorizado'], 403);
        }

        $rules = [
            'name' => 'sometimes|string|max:255',
            'default_price' => 'nullable|numeric',
            'description' => 'nullable|string',
            'price_type' => 'nullable|string|in:profile,account',
            'category' => 'nullable|string',
            'logo_url' => 'nullable|string',
            'logo_file' => 'nullable|image|max:2048'
        ];

        $validated = $request->validate($rules);

        // Si suben nueva imagen, borramos la vieja (opcional) y guardamos la nueva
        if ($request->hasFile('logo_file')) {
            $path = $request->file('logo_file')->store('platforms', 'public');
            $validated['logo_url'] = asset('storage/' . $path);
        }

        $platform->update($validated);
        return response()->json($platform);
    }

    public function destroy(Request $request, Platform $platform)
    {
        if ($platform->tenant_id !== $request->user()->id) return response()->json(['message' => 'No autorizado'], 403);
        if ($platform->accounts()->count() > 0) return response()->json(['message' => 'No se puede eliminar: tiene cuentas activas'], 400);

        $platform->delete();
        return response()->json(['message' => 'Plataforma eliminada']);
    }
}