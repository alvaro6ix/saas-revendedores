<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Sale extends Model
{
    use HasFactory;

    protected $fillable = [
        'tenant_id',
        'account_id',
        'profile_id',
        'customer_name',
        'customer_phone',
        'amount',
        'sale_type',
        'start_date',
        'end_date'
    ];

    public function account()
    {
        return $this->belongsTo(Account::class);
    }

    public function profile()
    {
        return $this->belongsTo(Profile::class);
    }
}