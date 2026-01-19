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
        // 1. Agregar tipo de precio a Plataformas (Solo si no existe)
        if (Schema::hasTable('platforms')) {
            Schema::table('platforms', function (Blueprint $table) {
                if (!Schema::hasColumn('platforms', 'price_type')) {
                    $table->string('price_type')->default('profile');
                }
            });
        }

        // 2. Agregar columnas a Perfiles (Solo si no existen)
        if (Schema::hasTable('profiles')) {
            Schema::table('profiles', function (Blueprint $table) {
                
                // Verificar customer_phone
                if (!Schema::hasColumn('profiles', 'customer_phone')) {
                    $table->string('customer_phone')->nullable();
                }
                
                // Verificar due_date
                if (!Schema::hasColumn('profiles', 'due_date')) {
                    $table->date('due_date')->nullable();
                }
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        //
    }
};