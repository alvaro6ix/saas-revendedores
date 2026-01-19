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
        Schema::create('accounts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->constrained('tenants')->onDelete('cascade');
            $table->foreignId('platform_id')->constrained('platforms')->onDelete('cascade');
            // El proveedor es opcional (nullable)
            $table->foreignId('provider_id')->nullable()->constrained('providers')->onDelete('set null');
            
            $table->string('email');
            $table->string('password');
            $table->date('cut_date'); // Fecha de corte
            $table->integer('total_profiles')->default(1);
            $table->decimal('purchase_cost', 10, 2)->nullable(); // <--- IMPORTANTE
            $table->enum('status', ['activa', 'caida', 'suspendida', 'reembolsada'])->default('activa');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('accounts');
    }
};