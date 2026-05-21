<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('inspector_invites', function (Blueprint $table) {
            $table->id();

            // HANYA kolom user_id + index, TANPA foreign key constraint
            $table->unsignedBigInteger('user_id')->index();

            // Token unik buat URL /invite/{token}
            $table->string('token', 128)->unique();

            // OTP 6 digit (boleh lebih, makanya string)
            $table->string('otp_code', 10);

            // Kadaluarsa & kapan dipakai
            $table->timestamp('expires_at')->nullable();
            $table->timestamp('used_at')->nullable();

            $table->timestamps();
            $table->softDeletes();

            $table->index('token');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('inspector_invites');
    }
};
