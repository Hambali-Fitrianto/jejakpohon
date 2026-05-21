<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('tree_damage_locations', function (Blueprint $table) {
            $table->id();

            // kode 0–9
            $table->unsignedTinyInteger('code')->unique(); // 0–255 cukup
            $table->decimal('weight_x', 3, 1)->nullable(); // Bobot X di lokasi kerusakan
            $table->string('name');                        // "Tidak ada kerusakan", dll

            $table->timestamps();

            $table->index('code');
            $table->index('name');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tree_damage_locations');
    }
};
