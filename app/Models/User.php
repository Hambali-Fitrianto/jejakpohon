<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class User extends Authenticatable
{
    use HasFactory, Notifiable, SoftDeletes;

    // ====== ROLE CONSTANTS ======
    public const ROLE_SUPERADMIN = 'superadmin';
    public const ROLE_ADMIN      = 'admin';
    public const ROLE_INSPECTOR  = 'inspector';
    public const ROLE_VIEWER = 'viewer';

    protected $fillable = [
        'name',
        'username',
        'email',
        'password',
        'role',
        'preferences',
        'last_login_at',
        'last_login_ip',
    ];

    protected $hidden = ['password', 'remember_token'];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'last_login_at'     => 'datetime',
            'password'          => 'hashed',
        ];
    }

    // ================== HELPERS ==================

    public function isRole(string ...$roles): bool
    {
        return in_array($this->role, $roles, true);
    }

    public function isSuperAdmin(): bool
    {
        return $this->role === self::ROLE_SUPERADMIN;
    }

    /**
     * Admin di sini = admin BIASA + superadmin.
     * Jadi semua pengecekan $user->isAdmin() juga berlaku untuk superadmin.
     */
    public function isAdmin(): bool
    {
        return in_array($this->role, [self::ROLE_ADMIN, self::ROLE_SUPERADMIN], true);
    }

    public function isInspector(): bool
    {
        return $this->role === self::ROLE_INSPECTOR;
    }

    // ================== RELATIONS ==================

    public function treesCreated()
    {
        return $this->hasMany(Tree::class, 'created_by');
    }

    public function treeLogs()
    {
        return $this->hasMany(TreeLog::class, 'user_id');
    }

    public function tasksCreated()
    {
        return $this->hasMany(Task::class, 'created_by');
    }

    public function tasksUpdated()
    {
        return $this->hasMany(Task::class, 'updated_by');
    }

    public function assignedTasks()
    {
        return $this->belongsToMany(Task::class, 'task_assignees')
            ->withPivot(['role', 'assigned_at', 'deleted_at'])
            ->wherePivotNull('deleted_at')
            ->withTimestamps();
    }

    // ================== SCOPES ==================

    /**
     * Scope admin = admin biasa + superadmin.
     */
    public function scopeAdmins($q)
    {
        return $q->whereIn('role', [self::ROLE_ADMIN, self::ROLE_SUPERADMIN]);
    }

    public function scopeInspectors($q)
    {
        return $q->where('role', self::ROLE_INSPECTOR);
    }

    // ================== LAIN-LAIN ==================

    public function taskComments()
    {
        return $this->hasMany(TaskComment::class, 'user_id');
    }

    public function isViewer(): bool
    {
        return $this->role === self::ROLE_VIEWER;
    }

}
