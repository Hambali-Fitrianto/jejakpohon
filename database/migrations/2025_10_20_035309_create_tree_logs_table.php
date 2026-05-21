<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('tree_logs', function (Blueprint $table) {
            $table->id();

            // soft link (tanpa FK)
            $table->unsignedBigInteger('tree_id');                      // trees.id
            $table->unsignedBigInteger('task_id')->nullable()->index(); // kaitkan ke tasks.id (monitoring via task)
            $table->unsignedBigInteger('user_id')->nullable();          // inspector/admin (users.id)

            // waktu & petugas
            $table->timestamp('checked_at')->useCurrent();
            $table->string('officer_name')->nullable();

            // ukuran dasar pohon saat monitoring
            $table->decimal('diameter_dbh_cm', 6, 2)->nullable(); // DBH (cm)
            $table->decimal('height_est_m', 6, 2)->nullable();    // tinggi (m)
            $table->string('health_condition')->nullable();
            $table->string('maintenance_action')->nullable();

            // ====== KODE KERUSAKAN (USDA) ======
            $table->unsignedTinyInteger('damage_location_code')
                  ->nullable()
                  ->comment('0–9, lokasi kerusakan (hanya 1st kombinasi utk compat)');
            $table->string('damage_type_code', 2)
                  ->nullable()
                  ->comment('01–26, tipe kerusakan (hanya 1st kombinasi utk compat)');
            $table->unsignedTinyInteger('severity_code')
                  ->nullable()
                  ->comment('0–9, kelas keparahan (%) (hanya 1st kombinasi)');

            // bobot pembobotan x, y, z (dari master, untuk kombinasi pertama)
            $table->decimal('weight_x', 3, 1)->nullable();
            $table->decimal('weight_y', 3, 1)->nullable();
            $table->decimal('weight_z', 3, 1)->nullable();

            // IK tunggal (jika cuma 1 kombinasi) – optional
            $table->decimal('ik_value', 8, 3)->nullable()->comment('Indeks Kerusakan kombinasi pertama (x*y*z)');

            // TLI (Tree Level Index) = Σ IK dari semua kerusakan di log ini
            $table->decimal('tli_value', 8, 3)->nullable()->comment('Tree Level Index (Σ IK kerusakan)');

            // NEW: simpan semua kombinasi kerusakan dalam satu kolom JSON
            // contoh:
            // [
            //   {"x_code":1,"y_code":"02","z_code":3,"x":2.0,"y":1.7,"z":1.3,"ik":4.42},
            //   {"x_code":4,"y_code":"11","z_code":5,"x":1.8,"y":2.0,"z":1.5,"ik":5.40}
            // ]
            $table->json('ik_items')->nullable()->comment('Daftar kombinasi kerusakan (x,y,z,ik)');

            // ====== BIOMASSA / VOLUME ======
            $table->decimal('basal_area_m2', 10, 4)->nullable()->comment('g = 1/4 π d²');
            $table->decimal('volume_m3', 12, 4)->nullable()->comment('V = f * g * h');
            $table->decimal('biomass_kg', 14, 4)->nullable()->comment('B = BJ * V * BEF pohon');

            // foto utama (legacy single photo)
            $table->string('photo_path')->nullable();

            $table->longText('notes')->nullable();

            $table->timestamps();
            $table->softDeletes();

            // indexes
            $table->index(['tree_id','task_id','checked_at']);
            $table->index('user_id');
            $table->index('damage_location_code');
            $table->index('damage_type_code');
            $table->index('severity_code');
            $table->index('deleted_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tree_logs');
    }
};
