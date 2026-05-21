<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class RoleMiddleware
{
    /**
     * Batasi akses berdasarkan role user.
     * Contoh pemakaian di route: ->middleware('role:admin') atau 'role:admin,inspector'
     */
    public function handle(Request $request, Closure $next, ...$roles)
    {
        $user = $request->user();

        if (!$user) {
            // Untuk request API/JSON kembalikan 401
            if ($request->expectsJson()) {
                return response()->json(['message' => 'Unauthenticated.'], 401);
            }
            return redirect()->route('login');
        }

        // 🔑 Superadmin: selalu lolos semua pengecekan role
        if ((string) $user->role === 'superadmin') {
            return $next($request);
        }

        // Normalisasi & cek role
        $roles = array_filter(array_map('trim', $roles));
        if (!empty($roles) && !in_array($user->role, $roles, true)) {
            // Untuk request API/JSON kembalikan 403
            if ($request->expectsJson()) {
                return response()->json(['message' => 'Forbidden.'], 403);
            }
            abort(403, 'Forbidden: insufficient role.');
        }

        return $next($request);
    }
}
