<?php

namespace App\Policies;

use App\Models\Task;
use App\Models\TaskComment;
use App\Models\User;
use Illuminate\Auth\Access\HandlesAuthorization;

class TaskCommentPolicy
{
    use HandlesAuthorization;

    /**
     * Admin: boleh bikin komentar di semua task.
     * Inspector: boleh jika dia assignee pada task tsb.
     */
    public function create(User $user, Task $task): bool
    {
        if ($user->isAdmin()) return true;

        // inspector: hanya jika ditugaskan pada task
        return $task->assignees()->where('users.id', $user->id)->exists();
    }

    /**
     * Update hanya boleh oleh pemilik komentar sendiri.
     */
    public function update(User $user, TaskComment $comment): bool
    {
        return $comment->user_id === $user->id;
    }

    /**
     * Delete hanya boleh oleh pemilik komentar sendiri.
     * (Admin TIDAK bisa hapus komentar orang lain sesuai aturanmu)
     */
    public function delete(User $user, TaskComment $comment): bool
    {
        return $comment->user_id === $user->id;
    }
}
