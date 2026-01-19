<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Subscription extends Model {
    use HasFactory;
    protected $fillable = ['tenant_id', 'client_id', 'platform_id', 'profile_id', 'start_date', 'end_date', 'price', 'status'];
    protected $casts = ['start_date' => 'date', 'end_date' => 'date'];

    public function client() { return $this->belongsTo(Client::class); }
    public function platform() { return $this->belongsTo(Platform::class); }
    public function profile() { return $this->belongsTo(Profile::class); }
}