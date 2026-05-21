<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class TaskComment extends Model
{
    use HasFactory, SoftDeletes;

    /* =======================
     * Table & Fillable
     * ======================= */
    protected $table = 'task_comments';

    protected $fillable = [
        'task_id',
        'user_id',
        'body',
    ];

    protected $casts = [
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
        'deleted_at' => 'datetime',
    ];

    /* =======================
     * Relations
     * ======================= */

    /** Komentar milik task mana */
    public function task()
    {
        return $this->belongsTo(Task::class, 'task_id');
    }

    /** Siapa yang menulis komentar */
    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /* =======================
     * Scopes (opsional)
     * ======================= */

    /** Urut dari lama ke baru (sesuai tampilan chat) */
    public function scopeChrono($q)
    {
        return $q->orderBy('created_at', 'asc');
    }

    /** Urut terbaru dulu */
    public function scopeLatestFirst($q)
    {
        return $q->orderBy('created_at', 'desc');
    }
}
