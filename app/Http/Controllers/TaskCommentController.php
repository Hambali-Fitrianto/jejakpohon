<?php

namespace App\Http\Controllers;

use App\Models\Task;
use App\Models\TaskComment;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;

class TaskCommentController extends Controller
{
    use AuthorizesRequests;

    /**
     * GET /tasks/{task}/comments
     * List komentar untuk sebuah task (hanya untuk yang bisa melihat task).
     */
    public function index(Task $task)
    {
        // Akses lihat task sudah dibatasi di TaskController@show (admin/assignee).
        // Di sini kita cukup return data komentar terbaru.
        $comments = $task->comments()
            ->with('user:id,name,username')
            ->latest('created_at')
            ->get()
            ->map(function (TaskComment $c) {
                return [
                    'id'         => $c->id,
                    'body'       => $c->body,
                    'user_id'    => $c->user_id,
                    'author'     => [
                        'name'     => $c->user?->name,
                        'username' => $c->user?->username,
                    ],
                    'created_at' => optional($c->created_at)->toIso8601String(),
                    'updated_at' => optional($c->updated_at)->toIso8601String(),
                ];
            });

        return response()->json(['data' => $comments]);
    }

    /**
     * POST /tasks/{task}/comments
     * Admin: boleh komentar di semua task; Inspector: hanya bila assignee.
     * -> di-policy: TaskCommentPolicy@create(User $user, Task $task)
     */
    public function store(Request $request, Task $task)
    {
        // NOTE: Karena signature policy `create(User, Task)`,
        // panggilan authorize-nya harus kirim class + $task:
        $this->authorize('create', [TaskComment::class, $task]);

        $data = $request->validate([
            'body' => ['required','string','max:2000'],
        ]);

        $task->comments()->create([
            'user_id' => auth()->id(),
            'body'    => $data['body'],
        ]);

        // Kembalikan ke halaman task (Inertia) atau JSON kalau dipakai fetch.
        return back()->with('success', 'Komentar ditambahkan.');
    }

    /**
     * PUT/PATCH /tasks/{task}/comments/{comment}
     * Hanya pemilik komentar (inspector/admin) yang boleh edit komennya sendiri.
     */
    public function update(Request $request, Task $task, TaskComment $comment)
    {
        // Pastikan komentar memang milik task yang sama (hindari ID nyasar).
        abort_unless($comment->task_id === $task->id, 404);

        $this->authorize('update', $comment);

        $data = $request->validate([
            'body' => ['required','string','max:2000'],
        ]);

        $comment->update(['body' => $data['body']]);

        return back()->with('success', 'Komentar diperbarui.');
    }

    /**
     * DELETE /tasks/{task}/comments/{comment}
     * Hanya pemilik komentar yang boleh hapus (admin TIDAK bisa hapus milik orang lain).
     */
    public function destroy(Task $task, TaskComment $comment)
    {
        abort_unless($comment->task_id === $task->id, 404);

        $this->authorize('delete', $comment);

        $comment->delete();

        return back()->with('success', 'Komentar dihapus.');
    }
}
