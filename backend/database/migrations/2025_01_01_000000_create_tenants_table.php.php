<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // AQUÍ ES DONDE VA EL CÓDIGO QUE MENCIONASTE
        Schema::create('tenants', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('email')->unique();
            $table->string('password');
            
            // Fecha hasta cuando el revendedor puede usar TU sistema SaaS
            $table->date('subscription_expires_at')->nullable();
            
            $table->boolean('is_active')->default(true);
            $table->boolean('is_super_admin')->default(false); // Para ti como dueño
            
            $table->rememberToken();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('tenants');
    }
};