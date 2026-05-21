<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('tasks', function (Blueprint $table) {
            $table->id();

            // recurring parent (soft link, TANPA FK)
            $table->unsignedBigInteger('parent_id')->nullable();
            $table->index('parent_id', 'tasks_parent_id_idx');

            // target tree (soft link, TANPA FK)
            $table->unsignedBigInteger('tree_id')->index();

            // meta
            $table->string('type')->default('reactive');   // reactive|scheduled (default reactive)
            $table->string('title');
            $table->string('priority')->default('medium'); // low|medium|high|urgent
            $table->string('status')->default('open');     // open|in_progress|done|canceled

            // scheduling (nullable agar kompatibel dgn reactive)
            $table->string('schedule_frequency')->nullable();   // daily|weekly|monthly|quarterly|semiannual|yearly
            $table->date('schedule_start_date')->nullable();
            $table->date('schedule_until')->nullable();

            // tanggal eksekusi instance (dipakai utk reactive / child)
            $table->date('start_date')->nullable();
            $table->date('due_date')->nullable();

            // detail
            $table->text('description');
            $table->text('notes')->nullable();

            // audit (soft link, TANPA FK)
            $table->unsignedBigInteger('created_by')->nullable()->index();
            $table->unsignedBigInteger('updated_by')->nullable()->index();
            $table->timestamp('completed_at')->nullable();

            $table->timestamps();
            $table->softDeletes();

            // index bantu query
            $table->index(['status', 'priority'], 'tasks_status_priority_idx');
            $table->index(['type', 'due_date'], 'tasks_type_due_idx');
            $table->index(['schedule_frequency', 'schedule_start_date'], 'tasks_sched_freq_start_idx');
            $table->index(['parent_id', 'due_date'], 'tasks_parent_due_idx');
            $table->index('deleted_at', 'tasks_deleted_at_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tasks');
    }
};
