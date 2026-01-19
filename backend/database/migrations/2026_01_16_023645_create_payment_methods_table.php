<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up()
{
    Schema::create('payment_methods', function (Blueprint $table) {
        $table->id();
        // Relación con el vendedor (tenant)
        $table->foreignId('tenant_id')->constrained()->onDelete('cascade');
        
        // Datos de la cuenta
        $table->string('bank_name'); // Ejemplo: BBVA, Banamex
        $table->string('account_holder'); // Titular de la cuenta
        $table->string('account_number')->nullable(); // Los 16 dígitos (Opcional)
        $table->string('clabe', 18)->nullable(); // Los 18 dígitos (Opcional)
        
        $table->boolean('is_active')->default(true);
        $table->timestamps();
    });
}

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('payment_methods');
    }
};
