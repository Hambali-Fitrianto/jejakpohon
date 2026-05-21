<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class TreeLogPhoto extends Model
{
    use SoftDeletes;

    protected $fillable = ['tree_log_id','path'];
    protected $appends  = ['url'];
    protected $hidden   = ['deleted_at']; // supaya tidak ikut terserialisasi

    public function log()
    {
        return $this->belongsTo(TreeLog::class,'tree_log_id');
    }

    public function setPathAttribute($value): void
    {
        $this->attributes['path'] = $value
            ? ltrim(preg_replace('#^/?storage/#','',(string)$value),'/')
            : null;
    }

    /** URL absolut agar tidak tergantung host/port browser */
    public function getUrlAttribute(): ?string
    {
        if (!$this->path) return null;
        if (str_starts_with($this->path,'http')) return $this->path;
        return asset('storage/'.ltrim(preg_replace('#^/?storage/#','',$this->path),'/'));
    }
}
