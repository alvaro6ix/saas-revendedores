<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
   public function up() {
    Schema::table('platforms', function (Blueprint $table) {
        // Por defecto todo será 'streaming' para no romper lo que ya tienes
        $table->string('category')->default('streaming')->after('name'); 
    });
}

public function down() {
    Schema::table('platforms', function (Blueprint $table) {
        $table->dropColumn('category');
    });
}
};
