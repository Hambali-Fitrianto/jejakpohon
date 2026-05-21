<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class TreeOrigin extends Model
{
    use SoftDeletes;

    protected $table = 'tree_origins';

    protected $fillable = [
        'name',
        'code',
        'description',
        'created_by',
        'updated_by',
    ];

    public function scopeOrdered($query)
    {
        return $query->orderBy('name');
    }

    public function getLabelAttribute(): string
    {
        if ($this->code) {
            return "{$this->code} — {$this->name}";
        }

        return $this->name;
    }

    protected static function booted()
    {
        static::creating(function (self $model) {
            if (auth()->check()) {
                if (!$model->created_by) {
                    $model->created_by = auth()->id();
                }
                if (!$model->updated_by) {
                    $model->updated_by = auth()->id();
                }
            }
        });

        static::updating(function (self $model) {
            if (auth()->check()) {
                $model->updated_by = auth()->id();
            }
        });
    }
}
