<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class TreeDamageLocation extends Model
{
    use HasFactory;

    protected $table = 'tree_damage_locations';

    protected $fillable = [
        'code',   // unsignedTinyInteger
        'name',
    ];

    protected $casts = [
        'code' => 'integer',
    ];

    // helper untuk dropdown (urut code)
    public function scopeOrdered($q)
    {
        return $q->orderBy('code');
    }
}
