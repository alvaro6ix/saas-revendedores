<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up() {
        // PASO 1: LIMPIEZA (Esto soluciona tu error actual)
        // Si la tabla ya existe por el error anterior, la borramos.
        Schema::dropIfExists('refunds');

        // PASO 2: CREACIÓN (Versión Blindada)
        Schema::create('refunds', function (Blueprint $table) {
            $table->id();
            
            // Usamos BigInteger sin restricción estricta para evitar el error 150
            $table->unsignedBigInteger('user_id')->nullable(); 
            
            $table->string('customer_name')->nullable();
            $table->string('platform_name')->nullable();
            $table->decimal('amount', 10, 2);
            $table->text('reason')->nullable();
            $table->timestamps();
        });
    }

    public function down() {
        Schema::dropIfExists('refunds');
    }
};