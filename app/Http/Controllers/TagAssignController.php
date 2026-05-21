<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Inertia\Inertia;
use App\Models\Tree;
use Illuminate\Validation\Rule;

class TagAssignController extends Controller
{
    /**
     * Form Assign Tag ke pohon yang sudah ada.
     * Akses dibatasi role:admin via routes.
     */
    public function create(Request $request)
    {
        return Inertia::render('Trees/Assign', [
            'prefillUid' => (string) $request->get('uid', ''),
        ]);
    }

    /**
     * Simpan perubahan/penetapan RFID tag ke pohon yang dipilih.
     * Menjaga UNIQUE rfid_tag pada tabel trees (abaikan soft-deleted).
     */
    public function store(Request $request)
    {
        $data = $request->validate([
            'uid'     => ['required', 'string', 'max:191'],
            'tree_id' => ['required', 'integer', Rule::exists('trees', 'id')],
        ]);

        // Normalisasi di sisi server (double safety)
        $uid = Tree::normalizeUid($data['uid']);
        if ($uid === '') {
            return back()->withErrors(['uid' => 'UID kosong / tidak valid.'])->withInput();
        }

        // Pastikan tidak dipakai pohon aktif lain (abaikan yang soft-deleted)
        $existsOnOther = Tree::whereNull('deleted_at')
            ->where('rfid_tag', $uid)
            ->where('id', '!=', $data['tree_id'])
            ->exists();

        if ($existsOnOther) {
            return back()->withErrors([
                'uid' => "UID $uid sudah digunakan oleh pohon lain.",
            ])->withInput();
        }

        $tree = Tree::findOrFail($data['tree_id']);

        // Set / ganti rfid_tag (mutator model akan menormalkan lagi)
        $tree->rfid_tag = $uid;
        $tree->save();

        return redirect()
            ->route('trees.show', $tree->id)
            ->with('success', "RFID $uid berhasil di-assign ke {$tree->code}.");
    }
}
