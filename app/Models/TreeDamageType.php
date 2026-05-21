<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class TreeDamageType extends Model
{
    use HasFactory;

    protected $table = 'tree_damage_types';

    protected $fillable = [
        'code', // string 4
        'name',
    ];

    public function scopeOrdered($q)
    {
        return $q->orderBy('code');
    }
}
