<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Tenant;

class DebugSync extends Command
{
    protected $signature = 'debug:sync {userId?}';
    protected $description = 'Simular lo que retorna /api/sync para un usuario';

    public function handle()
    {
        $userId = $this->argument('userId') ?? 5; // Por defecto, user ID 5 (araña)
        
        $user = Tenant::find($userId);
        
        if (!$user) {
            $this->error("Usuario ID {$userId} no encontrado");
            return;
        }
        
        $this->info("=== SIMULANDO /api/sync PARA: {$user->name} (ID: {$user->id}) ===");
        $this->line("Email: {$user->email}");
        $this->line("Parent ID: " . ($user->parent_id ?? 'NULL'));
        
        // Calcular tenant_id como lo hace SyncController
        $tenantId = $user->parent_id ?? $user->id;
        $this->line("TenantID usado para queries: {$tenantId}");
        
        // Calcular displayUser
        $displayUser = $user->parent_id ? $user->parent : $user;
        $this->line("DisplayUser: {$displayUser->name} (ID: {$displayUser->id})");
        
        $this->info("\n=== DATOS RETORNADOS ===");
        
        // Plataformas
        $platforms = \App\Models\Platform::where('tenant_id', $tenantId)
            ->orderBy('name')
            ->get();
        $this->line("Plataformas: {$platforms->count()}");
        foreach ($platforms as $p) {
            $this->line("  - {$p->name} (ID: {$p->id})");
        }
        
        // Cuentas
        $accounts = \App\Models\Account::whereHas('platform', function ($q) use ($tenantId) {
            $q->where('tenant_id', $tenantId);
        })->get();
        $this->line("\nCuentas: {$accounts->count()}");
        foreach ($accounts as $a) {
            $this->line("  - {$a->name} (Platform ID: {$a->platform_id})");
        }
        
        // Perfiles
        $profiles = \App\Models\Profile::whereHas('account.platform', function ($q) use ($tenantId) {
            $q->where('tenant_id', $tenantId);
        })->get();
        $this->line("\nPerfiles: {$profiles->count()}");
        
        // Clientes
        $customers = \App\Models\Client::where('tenant_id', $tenantId)->get();
        $this->line("Clientes: {$customers->count()}");
        
        $this->info("\n✓ Si los datos anteriores son > 0, entonces /api/sync debería traer datos al frontend");
    }
}
