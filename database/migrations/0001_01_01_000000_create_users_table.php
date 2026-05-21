<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        // === USERS ===
        Schema::create('users', function (Blueprint $table) {
            $table->id();

            // identity
            $table->string('name');
            $table->string('username')->unique();
            $table->string('email')->nullable()->unique();

            // auth basics
            $table->timestamp('email_verified_at')->nullable();
            $table->string('password');

            // role: admin | inspector
            $table->string('role')->default('inspector');

            // settings (TEXT, bukan JSON)
            $table->text('preferences')->nullable();

            // audit login
            $table->timestamp('last_login_at')->nullable();
            $table->string('last_login_ip')->nullable();

            $table->rememberToken();
            $table->timestamps();
            $table->softDeletes();

            $table->index('role');
            $table->index('deleted_at');
        });

        // === PASSWORD RESET TOKENS (Laravel default) ===
        Schema::create('password_reset_tokens', function (Blueprint $table) {
            $table->string('email')->primary();
            $table->string('token');
            $table->timestamp('created_at')->nullable();
        });

        // === SESSIONS (Laravel default; tanpa FK) ===
        Schema::create('sessions', function (Blueprint $table) {
            $table->string('id')->primary();
            $table->unsignedBigInteger('user_id')->nullable()->index();
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->longText('payload');
            $table->integer('last_activity')->index();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sessions');
        Schema::dropIfExists('password_reset_tokens');
        Schema::dropIfExists('users');
    }
};
