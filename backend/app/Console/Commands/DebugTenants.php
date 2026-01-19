<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Tenant;

class DebugTenants extends Command
{
    protected $signature = 'debug:tenants';
    protected $description = 'Ver la estructura de tenants en la BD';

    public function handle()
    {
        $this->info('=== TENANTS EN LA BASE DE DATOS ===');
        
        $tenants = Tenant::all();
        
        if ($tenants->isEmpty()) {
            $this->error('No hay tenants en la base de datos');
            return;
        }
        
        foreach ($tenants as $tenant) {
            $this->line('');
            $this->info("ID: {$tenant->id}");
            $this->line("  Nombre: {$tenant->name}");
            $this->line("  Email: {$tenant->email}");
            $this->line("  Negocio: {$tenant->business_name}");
            $this->line("  Parent ID: " . ($tenant->parent_id ?? 'NULL (es revendedor principal)'));
            $this->line("  Tipo Usuario: {$tenant->tipo_usuario}");
            $this->line("  Es Admin: " . ($tenant->is_super_admin ? 'SÍ' : 'NO'));
            $this->line("  Activo: " . ($tenant->is_active ? 'SÍ' : 'NO'));
            $this->line("  Vence: {$tenant->subscription_expires_at}");
            
            // Mostrar plataformas
            $platformCount = $tenant->platforms()->count();
            $this->line("  ✓ Plataformas: {$platformCount}");
            
            // Si es sub, mostrar padre
            if ($tenant->parent_id) {
                $parent = $tenant->parent;
                $this->line("  ↑ Padre: {$parent->name} (ID: {$parent->id})");
            }
            
            // Si tiene hijos
            $childrenCount = $tenant->children()->count();
            if ($childrenCount > 0) {
                $this->line("  ↓ Sub-revendedores: {$childrenCount}");
                foreach ($tenant->children as $child) {
                    $this->line("    - {$child->name} ({$child->email})");
                }
            }
        }
        
        $this->info("\n=== RESUMEN ===");
        $this->line("Total de usuarios: " . $tenants->count());
        $this->line("Revendedores principales: " . $tenants->where('parent_id', null)->count());
        $this->line("Sub-revendedores: " . $tenants->where('parent_id', '!=', null)->count());
    }
}
