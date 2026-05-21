<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\Task;              // opsional, dipakai di show()
use App\Models\InspectorInvite;   // model undangan
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Inertia\Inertia;

class InspectorController extends Controller
{
    /**
     * Helper: cek apakah user adalah superadmin.
     */
    protected function isSuperAdmin(?User $user): bool
    {
        return $user && $user->role === User::ROLE_SUPERADMIN;
    }

    /**
     * Helper: buat username sementara dari email (unik).
     * Dipakai saat invite, nanti diganti saat aktivasi.
     */
    protected function generateTempUsernameFromEmail(string $email): string
    {
        $local = strtolower(strtok($email, '@') ?: 'user');
        $base  = preg_replace('/[^a-z0-9_-]+/i', '_', $local) ?: 'user';

        $username = $base;
        $i        = 1;

        while (User::where('username', $username)->exists()) {
            $username = $base . '_' . $i;
            $i++;

            if ($i > 50) {
                $username = $base . '_' . strtolower(Str::random(4));
                break;
            }
        }

        return $username;
    }

    /**
     * List + search + paginate
     * - Superadmin: lihat admin + inspector
     * - Admin    : hanya inspector
     */
    public function index(Request $request)
    {
        $q       = trim((string) $request->query('q', ''));
        $current = $request->user();
        $isSuper = $this->isSuperAdmin($current);

        $rows = User::query()
            ->when($isSuper, function ($qr) {
                // Superadmin: admin + inspector
                $qr->whereIn('role', [User::ROLE_ADMIN, User::ROLE_INSPECTOR]);
            }, function ($qr) {
                // Admin biasa: hanya inspector
                $qr->where('role', User::ROLE_INSPECTOR);
            })
            ->when($q !== '', function ($qr) use ($q) {
                $qr->where(function ($w) use ($q) {
                    $w->where('name', 'like', "%{$q}%")
                        ->orWhere('username', 'like', "%{$q}%")
                        ->orWhere('email', 'like', "%{$q}%");
                });
            })
            ->withCount(['assignedTasks as tasks_count'])
            ->orderByDesc('created_at')
            ->paginate(10)
            ->withQueryString();

        return Inertia::render('Inspectors/Index', [
            'rows'    => $rows,
            'filters' => ['q' => $q],
        ]);
    }

    /**
     * Detail (Show)
     * - Superadmin: boleh lihat admin + inspector
     * - Admin     : hanya inspector
     */
    public function show(User $user)
    {
        $current = auth()->user();
        $isSuper = $this->isSuperAdmin($current);

        // Jangan pernah kelola superadmin lewat controller ini
        if ($user->role === User::ROLE_SUPERADMIN) {
            abort(404);
        }

        // Admin hanya boleh lihat inspector
        if (!$isSuper && $user->role !== User::ROLE_INSPECTOR) {
            abort(404);
        }

        $stats = null;
        $tasks = [];

        if (class_exists(Task::class)) {
            // basis query untuk semua task yang ditugaskan ke user ini
            $base = Task::query()
                ->whereHas('assignees', function ($q) use ($user) {
                    $q->where('users.id', $user->id);
                });

            // hitung statistik per status
            $total      = (clone $base)->count();
            $open       = (clone $base)->where('status', 'open')->count();
            $inProgress = (clone $base)->where('status', 'in_progress')->count();
            $done       = (clone $base)->where('status', 'done')->count();
            $canceled   = (clone $base)->where('status', 'canceled')->count();

            $stats = [
                'tasks_total'        => $total,
                'tasks_open'         => $open,
                'tasks_in_progress'  => $inProgress,
                'tasks_done'         => $done,
                'tasks_canceled'     => $canceled,
            ];

            // ambil daftar task (max 50) + info pohon
            $tasks = (clone $base)
                ->with([
                    'tree:id,code,site_id',
                    'tree.site:id,name',
                ])
                ->orderByDesc('created_at')
                ->limit(50)
                ->get()
                ->map(function (Task $t) {
                    return [
                        'id'       => $t->id,
                        'title'    => $t->title,
                        'status'   => $t->status,
                        'priority' => $t->priority,
                        'due_date' => optional($t->due_date)->toDateString(),
                        'tree'     => $t->tree ? [
                            'id'        => $t->tree->id,
                            'code'      => $t->tree->code,
                            'site_name' => optional($t->tree->site)->name,
                        ] : null,
                    ];
                })
                ->values()
                ->all();
        }

        // undangan terakhir (untuk OTP)
        $latestInvite = InspectorInvite::where('user_id', $user->id)
            ->orderByDesc('created_at')
            ->first();

        $latestInvitePayload = null;
        if ($latestInvite) {
            $code   = (string) $latestInvite->otp_code;
            $masked = strlen($code) >= 2
                ? substr($code, 0, 2) . '••••'
                : '••••••';

            $latestInvitePayload = [
                'id'         => $latestInvite->id,
                'otp_code'   => $code,   // full (untuk modal; dibatasi di FE)
                'masked_otp' => $masked, // versi sensor di card
                'expires_at' => optional($latestInvite->expires_at)->toIso8601String(),
                'used_at'    => optional($latestInvite->used_at)->toIso8601String(),
            ];
        }

        return Inertia::render('Inspectors/Show', [
            'item' => [
                'id'            => $user->id,
                'name'          => $user->name,
                'username'      => $user->username,
                'email'         => $user->email,
                'role'          => $user->role,
                'created_at'    => optional($user->created_at)->toIso8601String(),
                'updated_at'    => optional($user->updated_at)->toIso8601String(),
                'stats'         => $stats,
                'latest_invite' => $latestInvitePayload,
            ],
            'tasks' => $tasks,
        ]);
    }

    /**
     * Form Invite (admin / superadmin)
     * - Superadmin: pilih Admin / Inspector
     * - Admin    : hanya Inspector
     */
    public function create()
    {
        $current = auth()->user();
        $isSuper = $this->isSuperAdmin($current);

        $availableRoles = $isSuper
            ? [
                ['value' => User::ROLE_ADMIN,     'label' => 'Admin'],
                ['value' => User::ROLE_INSPECTOR, 'label' => 'Inspector'],
            ]
            : [
                ['value' => User::ROLE_INSPECTOR, 'label' => 'Inspector'],
            ];

        return Inertia::render('Inspectors/Create', [
            'available_roles' => $availableRoles,
            'default_role'    => $availableRoles[0]['value'] ?? User::ROLE_INSPECTOR,
        ]);
    }

    /**
     * Store = INVITE:
     * - Superadmin bisa invite: admin / inspector
     * - Admin hanya boleh invite: inspector (role lain diabaikan)
     *
     * Username TIDAK diinput di sini, akan diisi user saat aktivasi.
     */
    public function store(Request $request)
    {
        $current = $request->user();
        $isSuper = $this->isSuperAdmin($current);

        // role yang diizinkan berdasarkan role yang login
        $allowedRoles = $isSuper
            ? [User::ROLE_ADMIN, User::ROLE_INSPECTOR]
            : [User::ROLE_INSPECTOR];

        $rules = [
            'name'  => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users', 'email')],
        ];

        if ($isSuper) {
            // Superadmin WAJIB kirim role
            $rules['role'] = ['required', 'string', Rule::in($allowedRoles)];
        } else {
            $rules['role'] = ['nullable', 'string'];
        }

        $data = $request->validate($rules);

        // Tentukan role final
        $role = $isSuper
            ? ($data['role'] ?? User::ROLE_INSPECTOR)
            : User::ROLE_INSPECTOR;

        if (!in_array($role, $allowedRoles, true)) {
            $role = User::ROLE_INSPECTOR;
        }

        // 1) Buat user baru dengan username sementara
        $tempUsername = $this->generateTempUsernameFromEmail($data['email']);

        $user = User::create([
            'name'     => trim($data['name']),
            'username' => $tempUsername,
            'email'    => trim($data['email']),
            'password' => Hash::make(Str::random(40)),
            'role'     => $role,
        ]);

        // 2) Buat record undangan
        $token   = Str::random(64);
        $otp     = random_int(100000, 999999);
        $expires = now()->addDays(7);

        $invite = InspectorInvite::create([
            'user_id'    => $user->id,
            'token'      => $token,
            'otp_code'   => (string) $otp,
            'expires_at' => $expires,
        ]);

        // 3) URL aktivasi
        $activationUrl = url(
            route('invite.show', ['token' => $invite->token], false)
        );

        // 4) Kirim email
        Mail::send('emails.user_invite', [
            'userName'      => $user->name,
            'activationUrl' => $activationUrl,
            'otpCode'       => $invite->otp_code,
            'expiresAt'     => $invite->expires_at,
        ], function ($m) use ($user) {
            $m->to($user->email, $user->name)
                ->subject('Jejak Pohon — Undangan Akun');
        });

        return redirect()
            ->route('inspectors.index')
            ->with(
                'success',
                $role === User::ROLE_ADMIN
                    ? 'Undangan admin terkirim. User akan menerima email untuk aktivasi & membuat password.'
                    : 'Undangan inspector terkirim. User akan menerima email untuk aktivasi & membuat password.'
            );
    }

    /**
     * Edit user:
     * - Superadmin: bisa edit admin/inspector (role bisa diganti)
     * - Admin    : hanya boleh edit inspector
     */
    public function edit(User $user)
    {
        $current = auth()->user();
        $isSuper = $this->isSuperAdmin($current);

        // Jangan kelola superadmin di sini
        if ($user->role === User::ROLE_SUPERADMIN) {
            abort(404);
        }

        // Admin hanya boleh edit inspector
        if (!$isSuper && $user->role !== User::ROLE_INSPECTOR) {
            abort(404);
        }

        $availableRoles = $isSuper
            ? [
                ['value' => User::ROLE_ADMIN,     'label' => 'Admin'],
                ['value' => User::ROLE_INSPECTOR, 'label' => 'Inspector'],
            ]
            : [
                ['value' => User::ROLE_INSPECTOR, 'label' => 'Inspector'],
            ];

        // aturan boleh hapus
        $canDelete = true;
        if ($user->role === User::ROLE_SUPERADMIN) {
            $canDelete = false;
        }
        if ($current && $current->id === $user->id) {
            $canDelete = false;
        }
        if (!$isSuper && $user->role !== User::ROLE_INSPECTOR) {
            $canDelete = false;
        }

        return Inertia::render('Inspectors/Edit', [
            'item' => [
                'id'       => $user->id,
                'name'     => $user->name,
                'username' => $user->username,
                'email'    => $user->email,
                'role'     => $user->role,
            ],
            'available_roles' => $availableRoles,
            'default_role'    => $availableRoles[0]['value'] ?? User::ROLE_INSPECTOR,
            'can_delete'      => $canDelete,
        ]);
    }

    /**
     * Update user (admin / inspector)
     * - Superadmin: bisa ubah role menjadi admin/inspector
     * - Admin    : hanya boleh ubah inspector
     */
    public function update(Request $request, User $user)
    {
        $current = $request->user();
        $isSuper = $this->isSuperAdmin($current);

        // Jangan update superadmin via controller ini
        if ($user->role === User::ROLE_SUPERADMIN) {
            abort(404);
        }

        // Admin hanya boleh update inspector
        if (!$isSuper && $user->role !== User::ROLE_INSPECTOR) {
            abort(404);
        }

        $allowedRoles = $isSuper
            ? [User::ROLE_ADMIN, User::ROLE_INSPECTOR]
            : [User::ROLE_INSPECTOR];

        $rules = [
            'name'     => ['required', 'string', 'max:255'],
            'username' => [
                'required',
                'string',
                'max:50',
                'alpha_dash',
                Rule::unique('users', 'username')->ignore($user->id),
            ],
            'email' => [
                'required',
                'email',
                'max:255',
                Rule::unique('users', 'email')->ignore($user->id),
            ],
            'password' => ['nullable', 'string', 'min:4'],
        ];

        if ($isSuper) {
            $rules['role'] = ['required', 'string', Rule::in($allowedRoles)];
        } else {
            $rules['role'] = ['nullable', 'string'];
        }

        $data = $request->validate($rules);

        // Tentukan role final
        $role = $isSuper
            ? ($data['role'] ?? $user->role)
            : User::ROLE_INSPECTOR;

        if (!in_array($role, $allowedRoles, true)) {
            $role = $user->role;
        }

        $payload = [
            'name'     => trim($data['name']),
            'username' => trim($data['username']),
            'email'    => trim($data['email']),
        ];

        if (in_array($role, $allowedRoles, true)) {
            $payload['role'] = $role;
        }

        $user->fill($payload);

        if (!empty($data['password'])) {
            $user->password = Hash::make($data['password']);
        }

        $user->save();

        return redirect()->route('inspectors.index')->with('success', 'User updated.');
    }

    /**
     * Hapus user:
     * - Superadmin: boleh hapus admin/inspector (kecuali superadmin & dirinya sendiri)
     * - Admin    : hanya boleh hapus inspector (bukan dirinya sendiri)
     */
    public function destroy(User $user)
    {
        $current = auth()->user();
        $isSuper = $this->isSuperAdmin($current);

        // Tidak boleh hapus superadmin
        if ($user->role === User::ROLE_SUPERADMIN) {
            return back()->with('error', 'Tidak dapat menghapus akun superadmin.');
        }

        // Tidak boleh hapus diri sendiri
        if ($current && $current->id === $user->id) {
            return back()->with('error', 'Tidak dapat menghapus akun sendiri.');
        }

        // Admin hanya boleh hapus inspector
        if (!$isSuper && $user->role !== User::ROLE_INSPECTOR) {
            return back()->with('error', 'Anda tidak memiliki izin untuk menghapus akun ini.');
        }

        $user->delete();

        return back()->with('success', 'User removed.');
    }

    /**
     * GET /invite/{token} — halaman aktivasi via link
     */
    public function showInvite(string $token)
    {
        $invite = InspectorInvite::with('user')->where('token', $token)->first();

        if (!$invite || !$invite->user) {
            return Inertia::render('Auth/InviteAccept', [
                'token'         => $token,
                'invalid'       => true,
                'invalidReason' => 'Undangan tidak ditemukan.',
            ]);
        }

        if ($invite->used_at) {
            return Inertia::render('Auth/InviteAccept', [
                'token'         => $token,
                'invalid'       => true,
                'invalidReason' => 'Undangan ini sudah digunakan.',
            ]);
        }

        if ($invite->expires_at && $invite->expires_at->isPast()) {
            return Inertia::render('Auth/InviteAccept', [
                'token'         => $token,
                'invalid'       => true,
                'invalidReason' => 'Undangan sudah kedaluwarsa.',
            ]);
        }

        $user = $invite->user;

        // Label role (untuk heading di halaman aktivasi)
        $role = (string) ($user->role ?? '');
        $roleLabel = match ($role) {
            User::ROLE_SUPERADMIN => 'Superadmin',
            User::ROLE_ADMIN      => 'Admin',
            User::ROLE_INSPECTOR  => 'Inspector',
            default               => 'User',
        };

        return Inertia::render('Auth/InviteAccept', [
            'token'       => $invite->token,
            'invalid'     => false,
            'name'        => $user->name,
            'email'       => $user->email,
            'expires_at'  => optional($invite->expires_at)->toIso8601String(),
            'role_label'  => $roleLabel,
        ]);
    }

    /**
     * POST /invite/{token}
     * Submit OTP + username + password baru (via link di email).
     */
    public function acceptInvite(Request $request, string $token)
    {
        $invite = InspectorInvite::with('user')->where('token', $token)->firstOrFail();

        $data = $request->validate([
            'username'              => ['required', 'string', 'max:50', 'alpha_dash', Rule::unique('users', 'username')],
            'otp'                   => ['required', 'digits:6'],
            'password'              => ['required', 'string', 'min:6', 'confirmed'],
        ]);

        if ($invite->used_at) {
            return back()->withErrors(['otp' => 'Undangan ini sudah digunakan.'])->withInput();
        }

        if ($invite->expires_at && $invite->expires_at->isPast()) {
            return back()->withErrors(['otp' => 'Undangan sudah kedaluwarsa.'])->withInput();
        }

        if ($invite->otp_code !== $data['otp']) {
            return back()->withErrors(['otp' => 'Kode OTP tidak sesuai.'])->withInput();
        }

        $user = $invite->user;
        $user->username = trim($data['username']);
        $user->password = Hash::make($data['password']);
        $user->save();

        $invite->used_at = now();
        $invite->save();

        auth()->login($user);

        return redirect()->route('dashboard')
            ->with('success', 'Password berhasil dibuat. Selamat datang di Jejak Pohon!');
    }

    /**
     * POST /login/invite
     * Aktivasi + login via tab "Invitation Code" di halaman login.
     * Field: email, username, otp, password.
     */
    public function acceptInviteInline(Request $request)
    {
        $data = $request->validate([
            'email'                 => ['required', 'email'],
            'username'              => ['required', 'string', 'max:50', 'alpha_dash', Rule::unique('users', 'username')],
            'otp'                   => ['required', 'digits:6'],
            'password'              => ['required', 'string', 'min:6', 'confirmed'],
        ]);

        // Cari undangan berdasarkan EMAIL user (ambil yang terbaru)
        $invite = InspectorInvite::with('user')
            ->whereHas('user', function ($q) use ($data) {
                $q->where('email', $data['email']);
            })
            ->orderByDesc('created_at')
            ->first();

        if (!$invite || !$invite->user) {
            return back()
                ->withErrors(['email' => 'Undangan untuk email ini tidak ditemukan.'])
                ->withInput();
        }

        if ($invite->used_at) {
            return back()
                ->withErrors(['otp' => 'Undangan ini sudah digunakan.'])
                ->withInput();
        }

        if ($invite->expires_at && $invite->expires_at->isPast()) {
            return back()
                ->withErrors(['otp' => 'Undangan sudah kedaluwarsa.'])
                ->withInput();
        }

        if ($invite->otp_code !== $data['otp']) {
            return back()
                ->withErrors(['otp' => 'Kode OTP tidak sesuai.'])
                ->withInput();
        }

        $user = $invite->user;
        $user->username = trim($data['username']);
        $user->password = Hash::make($data['password']);
        $user->save();

        $invite->used_at = now();
        $invite->save();

        auth()->login($user);

        return redirect()->route('dashboard')
            ->with('success', 'Akun berhasil diaktivasi. Selamat datang di Jejak Pohon!');
    }
}
