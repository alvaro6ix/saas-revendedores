<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Profile extends Model
{
    use HasFactory;

    // Agregamos 'customer_phone' y 'due_date'
    protected $fillable = [
        'account_id', 
        'profile_number', 
        'status', 
        'pin', 
        'customer_name', 
        'customer_phone',
        'due_date'
    ];

    public function account()
    {
        return $this->belongsTo(Account::class);
    }
}