<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('tree_origins', function (Blueprint $table) {
            $table->id();

            // Nama origin (unik), misal: Planted, Natural, Donation
            $table->string('name')->unique();

            // Kode opsional, misal: PLANT, NAT, DON
            $table->string('code')->nullable();

            // Keterangan tambahan
            $table->text('description')->nullable();

            // soft link pembuat/pengubah (tanpa FK)
            $table->unsignedBigInteger('created_by')->nullable()->index();
            $table->unsignedBigInteger('updated_by')->nullable()->index();

            $table->timestamps();
            $table->softDeletes();
            $table->index('deleted_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tree_origins');
    }
};
