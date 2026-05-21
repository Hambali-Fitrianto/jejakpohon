<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class TreeSeverityClass extends Model
{
    use HasFactory;

    protected $table = 'tree_severity_classes';

    protected $fillable = [
        'code',         // tinyint 0–9
        'min_percent',
        'max_percent',
    ];

    protected $casts = [
        'code'        => 'integer',
        'min_percent' => 'integer',
        'max_percent' => 'integer',
    ];

    public function scopeOrdered($q)
    {
        return $q->orderBy('code');
    }

    // helper label, contoh: "0 (1–4%)"
    public function getLabelAttribute(): string
    {
        return sprintf('%d (%d–%d%%)', $this->code, $this->min_percent, $this->max_percent);
    }
}
