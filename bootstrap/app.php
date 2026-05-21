<?php

use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__ . '/../routes/web.php',
        commands: __DIR__ . '/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // Alias
        $middleware->alias([
            'auth'  => \App\Http\Middleware\Authenticate::class,
            'guest' => \App\Http\Middleware\RedirectIfAuthenticated::class,
            'role'  => \App\Http\Middleware\RoleMiddleware::class,
        ]);

        // ⬇️ Tambahkan ke grup web (bukan mengganti seluruh grup)
        $middleware->appendToGroup('web', [
            \App\Http\Middleware\HandleInertiaRequests::class,
        ]);

        // ⛔️ Jangan pakai:
        // $middleware->group('web', [\App\Http\Middleware\HandleInertiaRequests::class]);
        // $middleware->append(\App\Http\Middleware\HandleInertiaRequests::class); // (global)
    })
    ->withSchedule(function (Schedule $schedule): void {
        /*
        |--------------------------------------------------------------------------
        | Scheduler: generate task anak dari parent scheduled
        |--------------------------------------------------------------------------
        |
        | Ini akan dieksekusi oleh:
        |
        |   php artisan schedule:run
        |
        | yang nanti kita panggil via cron di Debian setiap menit.
        | Di sini kita atur agar command `tasks:generate-scheduled`
        | hanya dieksekusi sekali sehari, jam 05:00 (timezone ikut config app).
        |
        */
        $schedule->command('tasks:generate-scheduled')
            ->dailyAt('05:00')
            ->withoutOverlapping();
            // ->onOneServer(); // optional kalau nanti pakai multi server / queue
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        //
    })
    ->create();
