<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Inertia\Inertia;
use App\Models\Tree;

class ScanController extends Controller
{
    /**
     * Halaman Scan Mode (operasional) — hanya cek, tidak membuat.
     */
    public function page(Request $request)
    {
        return Inertia::render('Trees/Scan', [
            'prefillUid' => (string) $request->get('uid', ''),
        ]);
    }

    /**
     * Cek UID dari scanner (normalisasi → cari tree) dan balas JSON ringkas.
     * Throttle dipasang di routes/web.php (30/min).
     */
    public function check(Request $request)
    {
        $request->validate([
            'uid' => ['required', 'string', 'max:191'],
        ]);

        // Normalisasi UID ke format standar (pakai helper di model Tree)
        $uid = Tree::normalizeUid($request->string('uid')->toString());

        if ($uid === '') {
            return response()->json([
                'success' => false,
                'mapped'  => false,
                'message' => 'UID kosong / tidak valid.',
            ], 422);
        }

        // Cari pohon dengan UID tsb
        $tree = Tree::byUid($uid)->first();

        // ====== Kalau ketemu pohon ======
        if ($tree) {
            return response()->json([
                'success'   => true,
                'mapped'    => true,
                'uid'       => $uid,
                'tree_id'   => $tree->id,
                'tree_code' => $tree->code,
                'redirect'  => route('trees.show', $tree->id),
            ]);
        }

        // ====== Kalau TIDAK ketemu pohon ======
        $user     = $request->user();
        $role     = $user?->role ? strtolower($user->role) : null;
        $isAdmin  = $role === 'admin';

        return response()->json([
            'success'     => true,
            'mapped'      => false,
            'uid'         => $uid,
            'is_admin'    => $isAdmin,
            'can_create'  => $isAdmin,                          // hanya admin yang boleh create dari sini
            'create_url'  => $isAdmin ? route('trees.create', ['rfid' => $uid]) : null,
            'message'     => $isAdmin
                ? 'Tag belum terdaftar. Akan diarahkan ke form pohon baru.'
                : 'Tag belum terdaftar. Hubungi admin untuk mendaftarkan pohon baru.',
        ]);
    }

    /**
     * Shortcut: /trees/tag/{uid}
     * Normalisasi UID lalu redirect:
     *  - Jika ketemu → ke halaman show
     *  - Jika tidak → ke Scan Mode dengan prefill UID (biar bisa proses lanjut)
     */
    public function redirectByUid(string $uid)
    {
        $uid = Tree::normalizeUid($uid);
        if ($uid === '') {
            return redirect()
                ->route('trees.scan.page')
                ->with('error', 'UID kosong / tidak valid.');
        }

        $tree = Tree::byUid($uid)->first();
        if ($tree) {
            return redirect()->route('trees.show', $tree->id);
        }

        return redirect()
            ->route('trees.scan.page', ['uid' => $uid])
            ->with('warning', "Tag $uid belum terdaftar.");
    }
}
