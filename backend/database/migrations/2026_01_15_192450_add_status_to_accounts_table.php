<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up() {
        Schema::table('accounts', function (Blueprint $table) {
            // VERIFICACIÓN: Solo agrega la columna si NO existe
            if (!Schema::hasColumn('accounts', 'status')) {
                $table->string('status')->default('active')->after('password'); 
            }
        });
    }

    public function down() {
        Schema::table('accounts', function (Blueprint $table) {
            // VERIFICACIÓN: Solo borra la columna si SÍ existe
            if (Schema::hasColumn('accounts', 'status')) {
                $table->dropColumn('status');
            }
        });
    }
};