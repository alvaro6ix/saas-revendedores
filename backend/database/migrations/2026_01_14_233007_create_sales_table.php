<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Limpieza preventiva
        Schema::disableForeignKeyConstraints();
        Schema::dropIfExists('sales');
        Schema::enableForeignKeyConstraints();

        // 2. Creación de la tabla
        Schema::create('sales', function (Blueprint $table) {
            $table->id();

            // AQUI ESTA EL CAMBIO: Creamos la columna e Indice, pero SIN 'constrained' para evitar el error 150 con users
            $table->unsignedBigInteger('tenant_id')->index(); 
            
            // Estas sí sabemos que funcionan porque las creamos nosotros
            $table->foreignId('account_id')->constrained('accounts')->onDelete('cascade');
            $table->foreignId('profile_id')->nullable()->constrained('profiles')->onDelete('set null');

            // Datos de la Venta
            $table->string('customer_name')->nullable();
            $table->string('customer_phone')->nullable();
            $table->decimal('amount', 10, 2); // Precio de venta
            $table->string('sale_type'); // 'perfil' o 'cuenta_completa'
            
            // Fechas
            $table->date('start_date');
            $table->date('end_date');
            
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sales');
    }
};