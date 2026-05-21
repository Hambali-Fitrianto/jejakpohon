<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('task_assignees', function (Blueprint $table) {
            $table->id();

            // many-to-many (tanpa FK)
            $table->unsignedBigInteger('task_id');
            $table->unsignedBigInteger('user_id');

            // per-assignee meta
            $table->string('role', 32)->nullable();  // e.g. lead/member
            $table->timestamp('assigned_at')->useCurrent();

            $table->timestamps();
            $table->softDeletes();

            // indeks umum
            $table->index('task_id', 'ta_task_id_idx');
            $table->index('user_id', 'ta_user_id_idx');
            $table->index('assigned_at', 'ta_assigned_at_idx');

            // soft-delete aware indexes
            $table->index(['task_id','deleted_at'], 'ta_task_deleted_idx');
            $table->index(['user_id','deleted_at'], 'ta_user_deleted_idx');

            // UNIQUE mempertimbangkan deleted_at agar bisa re-assign setelah soft delete
            $table->unique(['task_id','user_id','deleted_at'], 'ta_task_user_unique');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('task_assignees');
    }
};
