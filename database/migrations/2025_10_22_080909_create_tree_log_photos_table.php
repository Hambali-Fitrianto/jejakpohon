<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('tree_log_photos', function (Blueprint $table) {
            $table->id();

            // soft link ke tree_logs (tanpa FK)
            $table->unsignedBigInteger('tree_log_id');
            $table->index('tree_log_id', 'tlp_log_idx');

            // simpan path relatif di disk 'public' (contoh: tree_logs/abc.jpg)
            $table->string('path', 191);

            $table->timestamps();
            $table->softDeletes();

            // index bantu untuk filter soft delete & join cepat
            $table->index('deleted_at', 'tlp_deleted_idx');
            $table->index(['tree_log_id', 'deleted_at'], 'tlp_log_deleted_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tree_log_photos');
    }
};
