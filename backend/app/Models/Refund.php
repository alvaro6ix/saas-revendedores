<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Refund extends Model
{
    use HasFactory;

    protected $fillable = [
        'tenant_id',      // <--- ¡CRUCIAL! Agregamos esto para permitir guardar el ID
        'user_id',        // (Opcional) Lo mantenemos por compatibilidad con datos viejos
        'customer_name',
        'platform_name',
        'amount',
        'reason'
    ];
    
    // Relación correcta: Un reembolso pertenece a un Vendedor (Tenant)
    public function tenant()
    {
        return $this->belongsTo(Tenant::class);
    }
}