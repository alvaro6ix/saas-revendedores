<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Account extends Model
{
    use HasFactory;

    protected $fillable = [
        'tenant_id', 
        'platform_id', 
        'provider_id', 
        'email', 
        'password', 
        'cut_date', 
        'total_profiles', 
        'purchase_cost', 
        'status' // <--- Importante: Esto permite guardar el estado
    ];

    protected $casts = [
        'cut_date' => 'date'
    ];

    public function tenant() { return $this->belongsTo(Tenant::class); }
    public function platform() { return $this->belongsTo(Platform::class); }
    public function provider() { return $this->belongsTo(Provider::class); }
    public function profiles() { return $this->hasMany(Profile::class); }
}