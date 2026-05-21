<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('trees', function (Blueprint $table) {
            // origin_id soft link ke tree_origins.id (tanpa FK)
            $table->unsignedBigInteger('origin_id')
                ->nullable()
                ->after('site_name')
                ->index();
        });
    }

    public function down(): void
    {
        Schema::table('trees', function (Blueprint $table) {
            // nama index default: trees_origin_id_index
            $table->dropIndex('trees_origin_id_index');
            $table->dropColumn('origin_id');
        });
    }
};
