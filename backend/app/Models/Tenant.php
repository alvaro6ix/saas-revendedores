<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class Tenant extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $table = 'tenants'; // Forzamos el nombre de la tabla

    // 1. Campos que se pueden llenar
    protected $fillable = [
        'name',
        'email',
        'password',
        'logo_url',
        'business_name',
        'whatsapp_number',
        'subscription_expires_at',
        'is_active',
        'is_super_admin',
        'parent_id',
        'tipo_usuario',
    ];

    // 2. EL CANDADO: Campos que NUNCA saldrán del servidor
    protected $hidden = [
        'password',
        'remember_token',
        'created_at',        // Ocultar para no dar pistas
        'updated_at',        // Ocultar
        'email_verified_at', // Ocultar
    ];

    // 3. CASTS: Forzamos tipos de datos
    protected $casts = [
        'email_verified_at' => 'datetime',
        'password' => 'hashed',
        'subscription_expires_at' => 'date',
        'is_active' => 'boolean',
        'is_super_admin' => 'boolean',
    ];

    /* -------------------------------------------------------------------------- */
    /* RELACIONES                                 */
    /* -------------------------------------------------------------------------- */

    // Relación: Este tenant pertenece a un parent (si es sub-revendedor o admin)
    public function parent()
    {
        return $this->belongsTo(Tenant::class, 'parent_id');
    }

    // Relación: Este tenant tiene muchos hijos (sub-revendedores)
    public function children()
    {
        return $this->hasMany(Tenant::class, 'parent_id');
    }

    // Relación con plataformas (1 Vendedor -> Muchas Plataformas)
    public function platforms() {
        return $this->hasMany(Platform::class);
    }

    // NUEVO: Relación con métodos de pago (1 Vendedor -> Muchas Cuentas)
    public function paymentMethods()
    {
        return $this->hasMany(PaymentMethod::class);
    }
}