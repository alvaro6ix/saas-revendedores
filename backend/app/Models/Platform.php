<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Platform extends Model
{
    use HasFactory;
    
    // Agregamos 'default_price', 'description' y 'price_type'
    protected $fillable = ['tenant_id', 'name', 'category','logo_url','is_active', 'default_price', 'description', 'price_type'];

    public function accounts()
    {
        return $this->hasMany(Account::class);
    }
}