<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('tree_damage_types', function (Blueprint $table) {
            $table->id();

            // kode: 01, 02, 03, 04, ... 31
            $table->string('code', 4)->unique();
            $table->decimal('weight_y', 3, 1)->nullable(); // Bobot Y di tipe kerusakan
            $table->string('name'); // deskripsi tipe kerusakan

            $table->timestamps();

            $table->index('code');
            $table->index('name');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tree_damage_types');
    }
};
