<?php

namespace App\Http\Controllers;

use App\Models\Sale;
use App\Models\Profile;
use App\Models\Refund;
use App\Models\Platform;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class SaleController extends Controller
{
    /**
     * REGISTRAR VENTA O RENOVACIÓN (Store)
     */
    public function store(Request $request)
    {
        $request->validate([
            'profile_id' => 'required|exists:profiles,id',
            'customer_name' => 'required|string',
            'customer_phone' => 'nullable|string',
            'amount' => 'required|numeric', 
        ]);

        $user = $request->user();

        DB::beginTransaction();

        try {
            // 1. Buscamos el perfil
            $profile = Profile::with('account')->find($request->profile_id);

            // 2. Validaciones de seguridad
            if (!$profile) {
                throw new \Exception("El perfil no existe.");
            }
            if ($profile->account->tenant_id !== $user->id) {
                throw new \Exception("No tienes permiso para vender este perfil.");
            }
            
            // --- CORRECCIÓN CRÍTICA AQUÍ ---
            // Antes bloqueábamos 'ocupado'. Ahora SOLO bloqueamos 'sold'.
            // Esto permite que las RENOVACIONES pasen y registren la venta.
            if ($profile->status === 'sold') {
                throw new \Exception("Este perfil ya está vendido permanentemente.");
            }

            // 3. Preparamos fechas
            // Usamos 'duration_days' si el frontend lo envía (tu nuevo código lo hace), si no, 30 días.
            $days = $request->input('duration_days', 30);
            
            $startDate = Carbon::now();
            $endDate = Carbon::now()->addDays($days);

            // 4. Creamos el registro de VENTA (Aquí entra el dinero)
            $sale = Sale::create([
                'tenant_id' => $user->id,
                'account_id' => $profile->account_id,
                'profile_id' => $profile->id,
                'customer_name' => $request->customer_name,
                'customer_phone' => $request->customer_phone,
                'amount' => $request->amount,
                'sale_type' => 'perfil',
                'start_date' => $startDate,
                'end_date' => $endDate
            ]);

            // 5. Actualizamos el perfil (Esto extiende la fecha en el inventario)
            // Nota: El frontend también hace un update, pero esto asegura consistencia.
            $profile->update([
                'status' => 'ocupado',
                'customer_name' => $request->customer_name,
                'customer_phone' => $request->customer_phone,
                'due_date' => $endDate // Extendemos la fecha base
            ]);

            DB::commit();

            return response()->json(['message' => 'Operación registrada exitosamente', 'sale' => $sale], 201);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'message' => 'Error al procesar venta',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function index(Request $request)
    {
        return Sale::where('tenant_id', $request->user()->id)
            ->with(['account.platform', 'profile'])
            ->orderBy('created_at', 'desc')
            ->paginate(20);
    }

    /**
     * ANALÍTICAS (Manteniendo la corrección de logos que ya tenías)
     */
    public function analytics(Request $request)
    {
        $user = $request->user();
        // Si es sub-revendedor, usar datos del padre
        $tenantId = $user->parent_id ?? $user->id;
        
        $range = $request->query('range', 'month');
        $startDate = null;

        if ($range === 'week') $startDate = Carbon::now()->startOfWeek();
        if ($range === 'month') $startDate = Carbon::now()->startOfMonth();

        $salesQuery = Sale::where('tenant_id', $tenantId)->with(['account.platform']);
        if ($startDate) $salesQuery->where('created_at', '>=', $startDate);
        $sales = $salesQuery->orderBy('created_at', 'desc')->get();

        $refundsQuery = Refund::where('tenant_id', $tenantId);
        if ($startDate) $refundsQuery->where('created_at', '>=', $startDate);
        $refunds = $refundsQuery->orderBy('created_at', 'desc')->get();

        $refundPlatformNames = $refunds->pluck('platform_name')->unique();
        $logosMap = Platform::whereIn('name', $refundPlatformNames)->pluck('logo_url', 'name');

        $grossIncome = $sales->sum('amount');
        $totalRefunds = $refunds->sum('amount');

        $platformStats = $sales->groupBy(fn($s) => $s->account?->platform?->name ?? 'N/A')
            ->map(function ($group) {
                $first = $group->first();
                $platform = $first->account?->platform;
                
                $logoUrl = null;
                if ($platform && $platform->logo_url) {
                    $logoUrl = str_starts_with($platform->logo_url, 'http') ? $platform->logo_url : asset('storage/' . $platform->logo_url);
                }

                return [
                    'name' => $platform->name ?? 'N/A',
                    'logo' => $logoUrl,
                    'count' => $group->count(),
                    'total' => $group->sum('amount')
                ];
            })->sortByDesc('count');

        $history = collect();

        foreach ($sales as $s) {
            $platform = $s->account?->platform;
            $logoUrl = null;
            if ($platform && $platform->logo_url) {
                $logoUrl = str_starts_with($platform->logo_url, 'http') ? $platform->logo_url : asset('storage/' . $platform->logo_url);
            }

            $history->push([
                'id' => 'S-'.$s->id,
                'type' => 'sale',
                'date' => $s->created_at,
                'customer' => $s->customer_name,
                'phone' => $s->customer_phone,
                'amount' => $s->amount,
                'platform' => $platform->name ?? 'General',
                'logo' => $logoUrl,
                'detail' => $s->sale_type === 'account' ? 'Cuenta Completa' : 'Perfil'
            ]);
        }
        
        foreach ($refunds as $r) {
            $logoPath = $logosMap[$r->platform_name] ?? null;
            $refundLogo = null;
            if ($logoPath) {
                $refundLogo = str_starts_with($logoPath, 'http') ? $logoPath : asset('storage/' . $logoPath);
            }

            $history->push([
                'id' => 'R-'.$r->id,
                'type' => 'refund',
                'date' => $r->created_at,
                'customer' => $r->customer_name,
                'phone' => '-',
                'amount' => $r->amount,
                'platform' => $r->platform_name ?? 'Reembolso',
                'logo' => $refundLogo,
                'detail' => 'Devolución'
            ]);
        }

        return response()->json([
            'cards' => [
                'net_income' => $grossIncome - $totalRefunds,
                'gross_income' => $grossIncome,
                'total_refunds' => $totalRefunds,
                'sales_count' => $sales->count()
            ],
            'platforms' => [
                'best' => $platformStats->first(),
                'worst' => $platformStats->last()
            ],
            'history' => $history->sortByDesc('date')->values()
        ]);
    }
}