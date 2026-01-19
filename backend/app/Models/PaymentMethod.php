<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PaymentMethod extends Model
{
    use HasFactory;

    protected $fillable = [
        'tenant_id',
        'bank_name',
        'account_holder',
        'account_number',
        'clabe',
        'is_active'
    ];

    // Blindaje: Ocultamos datos de auditoría al enviarlos al frontend
    protected $hidden = [
        'created_at',
        'updated_at',
    ];

    // Relación inversa: Un método de pago pertenece a un Tenant
    public function tenant()
    {
        return $this->belongsTo(Tenant::class);
    }
}