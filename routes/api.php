<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\RfidReadingController;

/*
|--------------------------------------------------------------------------
| API Routes (prefix otomatis: /api, middleware: api)
|--------------------------------------------------------------------------
*/

// Health check (tanpa auth)
Route::get('/ping', fn () => response()->json(['pong' => true]));

// Endpoint untuk device kirim hasil scan RFID
Route::middleware(['auth:sanctum', 'throttle:60,1'])
    ->post('/rfid/readings', [RfidReadingController::class, 'store'])
    ->name('api.rfid.readings.store');

// (Opsional) ambil user login via Sanctum token
Route::middleware('auth:sanctum')->get('/me', function () {
    return auth()->user();
});
