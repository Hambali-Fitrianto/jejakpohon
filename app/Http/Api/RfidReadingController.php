<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\RfidReading;
use App\Events\RfidTagCaptured;

class RfidReadingController extends Controller
{
    public function store(Request $r)
    {
        $data = $r->validate([
            'epc'       => 'required|string|max:128',
            'rssi'      => 'nullable|numeric',
            'antenna'   => 'nullable|integer',
            'device_id' => 'nullable|string|max:64',
            'timestamp' => 'nullable|date',
        ]);

        $reading = RfidReading::create($data);

        // broadcast ke frontend (opsional, jika pakai Echo)
        broadcast(new RfidTagCaptured($reading))->toOthers();

        return response()->json(['ok' => true, 'id' => $reading->id], 201);
    }
}
