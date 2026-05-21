<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Inertia\Middleware;
use App\Models\Task; // 🔔 dipakai untuk hitung jumlah task aktif

class HandleInertiaRequests extends Middleware
{
    /**
     * Blade root view Inertia.
     */
    protected $rootView = 'app';

    /**
     * Data global yang dishare ke semua halaman Inertia.
     */
    public function share(Request $request): array
    {
        $user = $request->user();

        return array_merge(parent::share($request), [
            'auth' => [
                // kirim user minimal & aman
                'user' => fn () => $user
                    ? [
                        'id'       => $user->id,
                        'name'     => $user->name,
                        'username' => $user->username,
                        'email'    => $user->email,
                        'role'     => $user->role,

                        // 🔔 jumlah task aktif untuk badge lonceng di FE
                        'active_tasks_count' => $this->getActiveTasksCount($user),
                    ]
                    : null,
            ],

            'flash' => [
                'success' => fn () => session('success'),
                'error'   => fn () => session('error'),
            ],
        ]);
    }

    /**
     * Hitung jumlah task untuk badge lonceng:
     *
     * - Inspector   : jumlah task dengan status open / in_progress
     *                  yang ditugaskan ke inspector tsb.
     * - Admin       : jumlah task dengan status waiting_review (pending review),
     *                  untuk semua task.
     * - Superadmin  : sama seperti Admin → waiting_review.
     * - Role lain   : 0.
     */
    protected function getActiveTasksCount($user): int
    {
        if (!$user) {
            return 0;
        }

        $role = strtolower((string) $user->role);

        // Inspector: task open + in_progress yang ditugaskan ke dia
        if ($role === 'inspector') {
            return Task::query()
                ->active()                // scope: status open + in_progress
                ->forAssignee($user->id)  // scope: yang ditugaskan ke user ini
                ->count();
        }

        // Admin & Superadmin: task yang menunggu review admin (waiting_review)
        if (in_array($role, ['admin', 'superadmin'], true)) {
            return Task::query()
                ->pendingReview() // scope: status waiting_review
                ->count();
        }

        // role lain: tidak ada badge
        return 0;
    }
}
