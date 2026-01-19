<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\PlatformController;
use App\Http\Controllers\AccountController;
use App\Http\Controllers\CatalogController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\SaleController;
use App\Http\Controllers\CustomerController;
use App\Http\Controllers\RefundController;
use App\Http\Controllers\TenantController;
use App\Http\Controllers\PaymentMethodController;
use App\Http\Controllers\SyncController;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
*/

// Rutas Públicas
Route::post('/login', [AuthController::class, 'login']);

// Rutas Protegidas (Requieren Token)
Route::middleware('auth:sanctum')->group(function () {
    
    // Auth & Perfil
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/profile', [AuthController::class, 'updateProfile']);

    // 🔄 POLLING: Sincronización en tiempo real
    Route::get('/sync', [SyncController::class, 'sync']);
    
    // DEBUG: Info del usuario actual
    Route::get('/debug/user', function(Request $request) {
        $user = $request->user();
        return response()->json([
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'parent_id' => $user->parent_id,
            'tipo_usuario' => $user->tipo_usuario,
            'parent' => $user->parent ? ['id' => $user->parent->id, 'name' => $user->parent->name] : null,
            'platforms_count' => \App\Models\Platform::where('tenant_id', $user->id)->count(),
            'parent_platforms_count' => $user->parent_id ? \App\Models\Platform::where('tenant_id', $user->parent_id)->count() : 0,
        ]);
    });

    // Dashboard
    Route::get('/dashboard', [DashboardController::class, 'index']);

    // Catálogo
    Route::get('/catalog', [CatalogController::class, 'index']);
    Route::post('/catalog', [CatalogController::class, 'store']);

    // Inventario Mayor
    Route::apiResource('platforms', PlatformController::class);
    Route::apiResource('accounts', AccountController::class);
    Route::put('/accounts/{id}/status', [AccountController::class, 'toggleStatus']);

    // Gestión de Perfiles
    Route::put('/profiles/{profile}', [ProfileController::class, 'update']); 
    Route::post('/profiles/{profile}/release', [ProfileController::class, 'release']); 
    Route::delete('/profiles/{profile}/pin', [ProfileController::class, 'removePin']);
    Route::delete('/account/reset-data', [ProfileController::class, 'resetAccountData']);

    // Ventas
    Route::post('/sales', [SaleController::class, 'store']); 
    Route::get('/sales', [SaleController::class, 'index']);
    Route::get('/sales/analytics', [SaleController::class, 'analytics']);

    // Clientes
    Route::get('/customers', [CustomerController::class, 'index']);
    Route::post('/calculate-refund', [CustomerController::class, 'calculateRefund']);

    // Reembolsos
    Route::get('/refunds', [RefundController::class, 'index']);
    Route::post('/refunds', [RefundController::class, 'store']);

    // Gestión SaaS (Revendedores)
    Route::apiResource('tenants', TenantController::class);

    // --- NUEVO: GESTIÓN DE MÉTODOS DE PAGO ---
    // Esta es la línea que faltaba para conectar el controlador de tarjetas
    Route::apiResource('payment-methods', PaymentMethodController::class);
});