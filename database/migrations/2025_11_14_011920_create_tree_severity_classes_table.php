<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('tree_severity_classes', function (Blueprint $table) {
            $table->id();

            // Kode 0–9
            $table->unsignedTinyInteger('code')->unique(); // 0–9
            $table->decimal('weight_z', 3, 1)->nullable(); // Bobot Z di tingkat keparahan

            // Rentang persen (kelas %)
            $table->unsignedTinyInteger('min_percent'); // misal 1
            $table->unsignedTinyInteger('max_percent'); // misal 9

            $table->timestamps();

            $table->index('code');
            $table->index(['min_percent', 'max_percent']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tree_severity_classes');
    }
};
