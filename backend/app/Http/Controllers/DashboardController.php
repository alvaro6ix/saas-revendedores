<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Account;
use App\Models\Profile;
use App\Models\Sale;
use App\Models\Refund;
use Carbon\Carbon;

class DashboardController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        // Si es sub-revendedor, usar datos del padre
        $tenantId = $user->parent_id ?? $user->id;

        // 1. Stats Básicos
        $totalAccounts = Account::where('tenant_id', $tenantId)->count();
        $profiles = Profile::whereHas('account', fn($q) => $q->where('tenant_id', $tenantId))->get();
        $occupied = $profiles->where('status', 'ocupado')->count();
        $free = $profiles->where('status', 'libre')->count();

        // 2. Finanzas
        $totalSales = Sale::whereHas('account', fn($q) => $q->where('tenant_id', $tenantId))->sum('amount');
        $totalRefunds = Refund::where('tenant_id', $tenantId)->sum('amount');
        $netIncome = $totalSales - $totalRefunds;

        // 3. MEZCLAR TRANSACCIONES (Ventas + Reembolsos)
        // Obtenemos las últimas 10 ventas
        $sales = Sale::whereHas('account', fn($q) => $q->where('tenant_id', $tenantId))
            ->with(['account.platform'])
            ->latest()
            ->take(10)
            ->get()
            ->map(function ($sale) {
                return [
                    'id' => 'sale-' . $sale->id,
                    'type' => 'sale', // Tipo Venta
                    'description' => 'Venta: ' . ($sale->account->platform->name ?? 'Servicio'),
                    'amount' => $sale->amount,
                    'date' => $sale->created_at,
                    'customer' => $sale->customer_name
                ];
            });

        // Obtenemos los últimos 10 reembolsos
        $refunds = Refund::where('tenant_id', $tenantId)
            ->latest()
            ->take(10)
            ->get()
            ->map(function ($refund) {
                return [
                    'id' => 'refund-' . $refund->id,
                    'type' => 'refund', // Tipo Reembolso
                    'description' => 'Reembolso: ' . ($refund->platform_name ?? 'Servicio'),
                    'amount' => $refund->amount, // Aquí ya sabemos que es negativo por el tipo
                    'date' => $refund->created_at,
                    'customer' => $refund->customer_name
                ];
            });

        // Unimos, ordenamos por fecha y tomamos las 9 más recientes
        $recentTransactions = $sales->concat($refunds)
            ->sortByDesc('date')
            ->take(9)
            ->values();

        // 4. Perfiles por vencer y Cuentas por renovar (Igual que antes)
        $expiringProfiles = Profile::whereHas('account', fn($q) => $q->where('tenant_id', $tenantId))
            ->where('status', 'ocupado')
            ->whereNotNull('due_date')
            ->whereDate('due_date', '<=', Carbon::now()->addDays(5))
            ->with(['account.platform'])
            ->orderBy('due_date', 'asc')
            ->take(5)
            ->get()
            ->map(function ($p) {
                return [
                    'id' => $p->id,
                    'account_id' => $p->account_id,
                    'customer_name' => $p->customer_name,
                    'customer_phone' => $p->customer_phone,
                    'due_date' => $p->due_date,
                    'days_remaining' => Carbon::now()->diffInDays(Carbon::parse($p->due_date), false),
                    'account' => $p->account
                ];
            });

        $expiringAccounts = Account::where('tenant_id', $tenantId)
            ->whereNotNull('cut_date')
            ->whereDate('cut_date', '<=', Carbon::now()->addDays(5))
            ->with('platform')
            ->orderBy('cut_date', 'asc')
            ->take(5)
            ->get();

        $failedProfiles = Profile::whereHas('account', fn($q) => $q->where('tenant_id', $tenantId))
            ->where('status', 'caido')
            ->with(['account.platform'])
            ->take(6)
            ->get();

        return response()->json([
            'stats' => [
                'income' => $netIncome,
                'gross_income' => $totalSales,
                'refunds' => $totalRefunds,
                'occupied' => $occupied,
                'free' => $free,
                'total_accounts' => $totalAccounts
            ],
            'recent_transactions' => $recentTransactions, // <--- Nueva lista unificada
            'expiring_profiles' => $expiringProfiles,
            'expiring_accounts' => $expiringAccounts,
            'failed_profiles' => $failedProfiles
        ]);
    }
}