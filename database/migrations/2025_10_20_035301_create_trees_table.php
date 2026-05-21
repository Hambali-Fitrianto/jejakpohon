<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('trees', function (Blueprint $table) {
            $table->id();

            // master
            // jangan unique per kolom; kita akan pakai unique komposit dengan deleted_at
            $table->string('code');      // e.g. P-00001
            $table->string('rfid_tag');  // EPC RFID

            $table->string('scientific_name')->nullable();
            $table->string('local_name')->nullable();
            $table->string('family')->nullable();
            $table->string('genus')->nullable();

            // site / macro area (tanpa relasi FK)
            $table->unsignedBigInteger('site_id')->nullable()->index(); // refer ke sites.id (soft link)
            $table->string('site_name')->nullable();                    // denormalisasi utk tampilan/filter cepat
            $table->index('site_name');

            $table->string('origin')->nullable();     // free text
            $table->date('planted_at')->nullable();

            // geo
            $table->decimal('gps_lat', 10, 7)->nullable();
            $table->decimal('gps_lng', 10, 7)->nullable();
            $table->integer('elevation_mdpl')->nullable(); // meters above sea level
            $table->text('location_desc')->nullable();

            // measurements
            $table->decimal('diameter_dbh_cm', 6, 2)->nullable(); // DBH (cm)
            $table->decimal('height_est_m', 6, 2)->nullable();    // estimasi tinggi (m)

            // faktor kayu / biomassa
            $table->decimal('berat_jenis', 8, 4)->nullable();   // berat jenis kayu (BJ)
            $table->decimal('bef_pohon', 8, 4)->nullable();     // biomass expansion factor (BEF)
            $table->decimal('angka_bentuk', 8, 4)->nullable();  // form factor (f)

            // status & media
            // status di-set berdasarkan TLI:
            // healthy  (<5), light (5–9.99), moderate (10–14.99), heavy (>=15), unknown
            $table->string('status')->default('healthy');
            $table->string('photo_path')->nullable();   // simpan RELATIVE path

            // creator (soft link)
            $table->unsignedBigInteger('created_by')->nullable()->index();

            $table->timestamps();
            $table->softDeletes();

            // index tambahan
            $table->index(['scientific_name','local_name','status']);
            $table->index('deleted_at');

            // === UNIQUE komposit ramah soft delete ===
            $table->unique(['rfid_tag', 'deleted_at'], 'uniq_trees_rfid_tag_active');
            $table->unique(['code', 'deleted_at'], 'uniq_trees_code_active');

            // index bantu untuk filter area + status
            $table->index(['site_id','status'], 'idx_trees_site_status');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('trees');
    }
};
