<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class Task extends Model
{
    use HasFactory, SoftDeletes;

    /* =======================
     * Constants
     * ======================= */
    public const TYPE_SCHEDULED = 'scheduled';
    public const TYPE_REACTIVE  = 'reactive';

    public const STATUS_OPEN           = 'open';
    public const STATUS_IN_PROGRESS    = 'in_progress';
    public const STATUS_WAITING_REVIEW = 'waiting_review'; // 🔹 baru
    public const STATUS_DONE           = 'done';
    public const STATUS_CANCELED       = 'canceled';

    public const PRIORITY_LOW    = 'low';
    public const PRIORITY_MEDIUM = 'medium';
    public const PRIORITY_HIGH   = 'high';
    public const PRIORITY_URGENT = 'urgent';

    // Termasuk "daily" agar selaras dengan UI & controller terbaru
    public const FREQ_DAILY      = 'daily';
    public const FREQ_WEEKLY     = 'weekly';
    public const FREQ_MONTHLY    = 'monthly';
    public const FREQ_QUARTERLY  = 'quarterly';
    public const FREQ_SEMIANNUAL = 'semiannual';
    public const FREQ_YEARLY     = 'yearly';

    public const ALL_TYPES = [
        self::TYPE_SCHEDULED,
        self::TYPE_REACTIVE,
    ];

    public const ALL_STATUSES = [
        self::STATUS_OPEN,
        self::STATUS_IN_PROGRESS,
        self::STATUS_WAITING_REVIEW, // 🔹 ikut daftar
        self::STATUS_DONE,
        self::STATUS_CANCELED,
    ];

    public const ALL_PRIORITIES = [
        self::PRIORITY_LOW,
        self::PRIORITY_MEDIUM,
        self::PRIORITY_HIGH,
        self::PRIORITY_URGENT,
    ];

    public const ALL_FREQS = [
        self::FREQ_DAILY,
        self::FREQ_WEEKLY,
        self::FREQ_MONTHLY,
        self::FREQ_QUARTERLY,
        self::FREQ_SEMIANNUAL,
        self::FREQ_YEARLY,
    ];

    /* =======================
     * Attributes
     * ======================= */

    protected $fillable = [
        // links
        'parent_id',
        'tree_id',

        // meta
        'type',
        'title',
        'priority',
        'status',

        // schedule (parent recurring) — termasuk 'daily'
        'schedule_frequency',     // daily|weekly|monthly|quarterly|semiannual|yearly
        'schedule_start_date',
        'schedule_until',

        // actual execution dates (reactive / child instance)
        'start_date',
        'due_date',

        // detail & audit
        'description',
        'notes',
        'created_by',
        'updated_by',
        'completed_at',
    ];

    protected $casts = [
        'schedule_start_date' => 'date',
        'schedule_until'      => 'date',
        'start_date'          => 'date',
        'due_date'            => 'date',
        'completed_at'        => 'datetime',
    ];

    protected $appends = [
        // QoL untuk UI
        'tree_label',
        'is_overdue',
        'is_recurring_parent',
        'is_child_instance',
        // ID 4 digit (display only)
        'id4',
    ];

    /* =======================
     * Relations
     * ======================= */

    /** Parent/children (recurring) */
    public function parent() /*: \Illuminate\Database\Eloquent\Relations\BelongsTo*/
    {
        return $this->belongsTo(Task::class, 'parent_id');
    }

    public function children() /*: \Illuminate\Database\Eloquent\Relations\HasMany*/
    {
        return $this->hasMany(Task::class, 'parent_id');
    }

    /** Target tree (soft link—tanpa FK strict) */
    public function tree() /*: \Illuminate\Database\Eloquent\Relations\BelongsTo*/
    {
        return $this->belongsTo(Tree::class, 'tree_id');
    }

    public function creator() /*: \Illuminate\Database\Eloquent\Relations\BelongsTo*/
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function updater() /*: \Illuminate\Database\Eloquent\Relations\BelongsTo*/
    {
        return $this->belongsTo(User::class, 'updated_by');
    }

    /** Assignees via pivot (soft-delete aware di pivot) */
    public function assignees() /*: \Illuminate\Database\Eloquent\Relations\BelongsToMany*/
    {
        return $this->belongsToMany(User::class, 'task_assignees', 'task_id', 'user_id')
            ->withPivot(['role', 'assigned_at', 'deleted_at'])
            ->wherePivotNull('deleted_at')
            ->withTimestamps();
    }

    public function assignments() /*: \Illuminate\Database\Eloquent\Relations\HasMany*/
    {
        return $this->hasMany(TaskAssignee::class, 'task_id');
    }

    /** Logs yang terikat ke task */
    public function logs() /*: \Illuminate\Database\Eloquent\Relations\HasMany*/
    {
        return $this->hasMany(TreeLog::class, 'task_id')->latest('checked_at');
    }

    public function comments()
    {
        return $this->hasMany(TaskComment::class, 'task_id')->orderBy('created_at', 'asc');
    }

    /* =======================
     * Scopes
     * ======================= */

    public function scopeOpen($q)
    {
        return $q->where('status', self::STATUS_OPEN);
    }

    public function scopeInProgress($q)
    {
        return $q->where('status', self::STATUS_IN_PROGRESS);
    }

    public function scopeWaitingReview($q)
    {
        return $q->where('status', self::STATUS_WAITING_REVIEW);
    }

    public function scopeDone($q)
    {
        return $q->where('status', self::STATUS_DONE);
    }

    public function scopeCanceled($q)
    {
        return $q->where('status', self::STATUS_CANCELED);
    }

    public function scopeOverdue($q)
    {
        // 🔹 overdue = due_date < today dan status belum selesai / belum dibatalkan
        return $q->whereDate('due_date', '<', now()->toDateString())
                 ->whereIn('status', [
                     self::STATUS_OPEN,
                     self::STATUS_IN_PROGRESS,
                     self::STATUS_WAITING_REVIEW,
                 ]);
    }

    public function scopeScheduled($q)
    {
        return $q->where('type', self::TYPE_SCHEDULED);
    }

    public function scopeReactive($q)
    {
        return $q->where('type', self::TYPE_REACTIVE);
    }

    /**
     * 🔹 Task aktif untuk inspector: open + in_progress (dipakai untuk badge lonceng inspector)
     */
    public function scopeActive($q)
    {
        return $q->whereIn('status', [
            self::STATUS_OPEN,
            self::STATUS_IN_PROGRESS,
        ]);
    }

    /**
     * 🔹 Task yang ditugaskan ke user tertentu (berdasarkan relasi assignees)
     */
    public function scopeForAssignee($q, int $userId)
    {
        return $q->whereHas('assignees', function ($qq) use ($userId) {
            $qq->where('users.id', $userId);
        });
    }

    /**
     * 🔹 Task yang sedang menunggu review admin.
     *    Dipakai untuk badge lonceng di admin.
     */
    public function scopePendingReview($q)
    {
        return $q->where('status', self::STATUS_WAITING_REVIEW);
    }

    /**
     * Urutkan due_date null di akhir (nulls last) + ascending date.
     * Dipakai jika ingin konsisten dari model:
     * Task::query()->nullsLastByDueDate()->get();
     */
    public function scopeNullsLastByDueDate($q)
    {
        return $q->orderByRaw('due_date IS NULL, due_date asc');
    }

    /* =======================
     * Mutators / Normalizers
     * ======================= */

    public function setTypeAttribute($value)
    {
        $this->attributes['type'] = $value ? strtolower($value) : null;
    }

    public function setStatusAttribute($value)
    {
        $this->attributes['status'] = $value ? strtolower($value) : null;
    }

    public function setPriorityAttribute($value)
    {
        $this->attributes['priority'] = $value ? strtolower($value) : null;
    }

    public function setScheduleFrequencyAttribute($value)
    {
        $this->attributes['schedule_frequency'] = $value ? strtolower($value) : null;
    }

    /* =======================
     * Accessors (QoL untuk UI)
     * ======================= */

    public function getIsRecurringParentAttribute(): bool
    {
        return $this->type === self::TYPE_SCHEDULED && !empty($this->schedule_frequency);
    }

    public function getIsChildInstanceAttribute(): bool
    {
        return !is_null($this->parent_id);
    }

    public function getIsOverdueAttribute(): bool
    {
        if (is_null($this->due_date)) {
            return false;
        }

        if (in_array($this->status, [self::STATUS_DONE, self::STATUS_CANCELED], true)) {
            return false;
        }

        return $this->due_date->lt(now()->startOfDay());
    }

    public function getTreeLabelAttribute(): string
    {
        // Asumsikan controller sudah eager-load 'tree'
        if (!$this->relationLoaded('tree') || !$this->tree) {
            return '-';
        }

        $name = $this->tree->local_name ?: ($this->tree->scientific_name ?: 'Tree');

        return $this->tree->code . ' — ' . $name;
    }

    /**
     * ID 4 digit (display only), contoh: 0001, 0042, 1234.
     * Tetap menggunakan primary key integer di DB.
     */
    public function getId4Attribute(): string
    {
        return $this->id ? str_pad((string) $this->id, 4, '0', STR_PAD_LEFT) : '0000';
    }

    /* =======================
     * Helpers
     * ======================= */

    public function markDone(?int $byUserId = null): void
    {
        $this->forceFill([
            'status'       => self::STATUS_DONE,
            'completed_at' => now(),
            'updated_by'   => $byUserId ?: $this->updated_by,
        ])->save();
    }
}
