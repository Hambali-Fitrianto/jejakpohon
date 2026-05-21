<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;

/*
|--------------------------------------------------------------------------
| Contoh command bawaan "inspire"
|--------------------------------------------------------------------------
|
| File ini untuk mendefinisikan command berbasis closure.
| Scheduler sekarang kita pindah ke bootstrap/app.php (withSchedule),
| jadi di sini tidak perlu lagi memanggil Schedule::command().
|
*/

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');
