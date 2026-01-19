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
        Schema::create('profiles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('account_id')->constrained('accounts')->onDelete('cascade');
            $table->string('profile_number'); // Ej: "Perfil 1"
            $table->string('pin')->nullable();
            $table->enum('status', ['libre', 'ocupado', 'caido'])->default('libre');
            
            // Si está ocupado, guardamos qué cliente lo tiene
            $table->foreignId('client_id')->nullable()->constrained('clients')->onDelete('set null');
            
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('profiles');
    }
};