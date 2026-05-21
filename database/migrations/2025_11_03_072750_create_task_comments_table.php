<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('task_comments', function (Blueprint $table) {
            $table->bigIncrements('id');

            // Relasi (tanpa FK constraint; relasi di model)
            $table->unsignedBigInteger('task_id')->index();
            $table->unsignedBigInteger('user_id')->index();

            // Isi komentar
            $table->text('body');

            // Audit
            $table->timestamps();     // created_at = waktu kirim, updated_at = waktu edit
            $table->softDeletes();    // deleted_at = soft delete

            // Akses umum: komentar per task urut waktu
            $table->index(['task_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('task_comments');
    }
};
