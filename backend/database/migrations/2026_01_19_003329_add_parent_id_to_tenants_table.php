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
        Schema::table('tenants', function (Blueprint $table) {
            // Agregar parent_id para crear jerarquía: Admin -> Revendedores -> Sub-revendedores
            $table->unsignedBigInteger('parent_id')->nullable()->after('id');
            $table->foreign('parent_id')->references('id')->on('tenants')->onDelete('cascade');
            
            // Tipo de usuario: admin, revendedor, sub_revendedor
            $table->enum('tipo_usuario', ['admin', 'revendedor', 'sub_revendedor'])->default('revendedor')->after('is_super_admin');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('tenants', function (Blueprint $table) {
            $table->dropForeign(['parent_id']);
            $table->dropColumn(['parent_id', 'tipo_usuario']);
        });
    }
};
