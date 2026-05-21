<?php

use Illuminate\Support\Facades\Route;
use Illuminate\Http\Request;
use Inertia\Inertia;

use App\Http\Controllers\AuthController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\TreeController;
use App\Http\Controllers\TreeLogController;
use App\Http\Controllers\TaskController;
use App\Http\Controllers\InspectorController;
use App\Http\Controllers\SiteController;
use App\Http\Controllers\TaskCommentController;
use App\Http\Controllers\TreeDamageLocationController;
use App\Http\Controllers\TreeDamageTypeController;
use App\Http\Controllers\TreeSeverityClassController;
use App\Http\Controllers\ScanController;
use App\Http\Controllers\TagAssignController;
use App\Http\Controllers\OriginController;

use App\Http\Controllers\ReportController;

use App\Models\Tree;

/*
|--------------------------------------------------------------------------
| Public landing
|--------------------------------------------------------------------------
*/
Route::get('/', function () {
    return auth()->check()
        ? redirect()->route('dashboard')
        : Inertia::render('Landing');
})->name('landing');

/*
|--------------------------------------------------------------------------
| Public scan entry (dipanggil dari HP: /scan?rfid=XXXX)
|--------------------------------------------------------------------------
*/
// Route::get('/scan', function (Request $request) {
//     $rfid = $request->query('rfid');

//     if (!$rfid) {
//         return redirect()->route('landing');
//     }

//     $uid = Tree::normalizeUid($rfid);
//     if ($uid === '') {
//         $uid = $rfid;
//     }

//     $targetUrl = route('trees.byTag', ['uid' => $uid]);

//     if (auth()->check()) {
//         return redirect()->to($targetUrl);
//     }

//     session()->put('url.intended', $targetUrl);

//     return redirect()->route('login');
// })->name('scan.short');

/*
|--------------------------------------------------------------------------
| Public scan entry (Pilihan: Lihat Detail, Create, atau Ganti Tag)
|--------------------------------------------------------------------------
*/
Route::get('/scan', function (Request $request) {
    $rfid = $request->query('rfid');

    if (!$rfid) {
        return redirect()->route('landing');
    }

    $uid = Tree::normalizeUid($rfid);
    if ($uid === '') {
        $uid = $rfid;
    }

    // 1. Cek apakah RFID sudah ada di database
    $tree = Tree::where('rfid_tag', $uid)->first();

    if ($tree) {
        // Jika RFID SUDAH ADA: Langsung ke halaman detail (Show)
        $targetUrl = route('trees.show', $tree->id);

        if (auth()->check()) {
            return redirect()->to($targetUrl);
        }

        session()->put('url.intended', $targetUrl);
        return redirect()->route('login');
    }

    // 2. Jika RFID BELUM ADA (Tag Baru):
    // Pastikan user login dulu sebelum masuk ke halaman pilihan
    if (!auth()->check()) {
        session()->put('url.intended', url()->full());
        return redirect()->route('login');
    }

    // Lempar ke halaman Pilihan (ScanDecision)
    return Inertia::render('Trees/ScanDecision', [
        'new_rfid'    => $uid,
        // Kirim list semua pohon agar bisa dipilih untuk "Ganti Tag"
        'treeOptions' => Tree::orderBy('code')->get(['id', 'code', 'local_name'])
    ]);
})->name('scan.short');

/*
|--------------------------------------------------------------------------
| Auth (guest only)
|--------------------------------------------------------------------------
*/
Route::middleware('guest')->group(function () {
    Route::get('/login', [AuthController::class, 'showLogin'])->name('login');

    Route::post('/login', [AuthController::class, 'login'])
        ->middleware('throttle:5,1')
        ->name('login.post');

    Route::post('/login/invite', [InspectorController::class, 'acceptInviteInline'])
        ->middleware('throttle:5,1')
        ->name('login.invite');

    Route::get('/invite/{token}', [InspectorController::class, 'showInvite'])
        ->name('invite.show');

    Route::post('/invite/{token}', [InspectorController::class, 'acceptInvite'])
        ->name('invite.accept');
});

// Logout harus POST (CSRF)
Route::post('/logout', [AuthController::class, 'logout'])
    ->middleware('auth')
    ->name('logout');

/*
|--------------------------------------------------------------------------
| App (authenticated)
|--------------------------------------------------------------------------
*/
Route::middleware('auth')->group(function () {
    // Dashboard (invokable controller)
    Route::get('/app', DashboardController::class)->name('dashboard');

    /*
    |--------------------------------------------------------------------------
    | Sites (MASTER LOKASI) — ADMIN / SUPERADMIN
    |--------------------------------------------------------------------------
    */
    Route::prefix('sites')
        ->name('sites.')
        ->middleware('role:admin,superadmin')
        ->group(function () {
            Route::get('/',            [SiteController::class, 'index'])->name('index');
            Route::get('/create',      [SiteController::class, 'create'])->name('create');
            Route::post('/',           [SiteController::class, 'store'])->name('store');

            Route::get('/{site}',      [SiteController::class, 'show'])->name('show');
            Route::get('/{site}/edit', [SiteController::class, 'edit'])->name('edit');
            Route::put('/{site}',      [SiteController::class, 'update'])->name('update');
            Route::delete('/{site}',   [SiteController::class, 'destroy'])->name('destroy');
        });

    /*
    |--------------------------------------------------------------------------
    | Origins (MASTER ASAL / ORIGIN) — ADMIN / SUPERADMIN
    |--------------------------------------------------------------------------
    */
    Route::prefix('origins')
        ->name('origins.')
        ->middleware('role:admin,superadmin')
        ->group(function () {
            Route::get('/',              [OriginController::class, 'index'])->name('index');
            Route::get('/create',        [OriginController::class, 'create'])->name('create');
            Route::post('/',             [OriginController::class, 'store'])->name('store');

            Route::get('/{origin}',      [OriginController::class, 'show'])->name('show');
            Route::get('/{origin}/edit', [OriginController::class, 'edit'])->name('edit');
            Route::put('/{origin}',      [OriginController::class, 'update'])->name('update');
            Route::delete('/{origin}',   [OriginController::class, 'destroy'])->name('destroy');
        });

    /*
    |--------------------------------------------------------------------------
    | MASTER KERUSAKAN POHON — ADMIN / SUPERADMIN
    |--------------------------------------------------------------------------
    */
    Route::prefix('damage')
        ->middleware('role:admin,superadmin')
        ->group(function () {
            // Lokasi kerusakan
            Route::get('/locations', [TreeDamageLocationController::class, 'index'])
                ->name('damage.locations.index');

            Route::get('/locations/create', [TreeDamageLocationController::class, 'create'])
                ->name('damage.locations.create');

            Route::post('/locations', [TreeDamageLocationController::class, 'store'])
                ->name('damage.locations.store');

            Route::get('/locations/{treeDamageLocation}/edit', [TreeDamageLocationController::class, 'edit'])
                ->name('damage.locations.edit');

            Route::put('/locations/{treeDamageLocation}', [TreeDamageLocationController::class, 'update'])
                ->name('damage.locations.update');

            Route::delete('/locations/{treeDamageLocation}', [TreeDamageLocationController::class, 'destroy'])
                ->name('damage.locations.destroy');

            // Tipe kerusakan
            Route::get('/types', [TreeDamageTypeController::class, 'index'])
                ->name('damage.types.index');

            Route::get('/types/create', [TreeDamageTypeController::class, 'create'])
                ->name('damage.types.create');

            Route::post('/types', [TreeDamageTypeController::class, 'store'])
                ->name('damage.types.store');

            Route::get('/types/{treeDamageType}/edit', [TreeDamageTypeController::class, 'edit'])
                ->name('damage.types.edit');

            Route::put('/types/{treeDamageType}', [TreeDamageTypeController::class, 'update'])
                ->name('damage.types.update');

            Route::delete('/types/{treeDamageType}', [TreeDamageTypeController::class, 'destroy'])
                ->name('damage.types.destroy');

            // Kelas keparahan
            Route::get('/severity-classes', [TreeSeverityClassController::class, 'index'])
                ->name('damage.severity.index');

            Route::get('/severity-classes/create', [TreeSeverityClassController::class, 'create'])
                ->name('damage.severity.create');

            Route::post('/severity-classes', [TreeSeverityClassController::class, 'store'])
                ->name('damage.severity.store');

            Route::get('/severity-classes/{treeSeverityClass}/edit', [TreeSeverityClassController::class, 'edit'])
                ->name('damage.severity.edit');

            Route::put('/severity-classes/{treeSeverityClass}', [TreeSeverityClassController::class, 'update'])
                ->name('damage.severity.update');

            Route::delete('/severity-classes/{treeSeverityClass}', [TreeSeverityClassController::class, 'destroy'])
                ->name('damage.severity.destroy');
        });

    /*
    |--------------------------------------------------------------------------
    | Trees (CRUD) + Scan Mode + Assign Tag + logs + Trash
    |--------------------------------------------------------------------------
    */
    Route::prefix('trees')->name('trees.')->group(function () {
        // Scan Mode
        Route::get('/scan',        [ScanController::class, 'page'])->name('scan.page');
        Route::post('/scan/check', [ScanController::class, 'check'])
            ->name('scan.check')
            ->middleware('throttle:30,1');

        // Assign Tag (ADMIN / SUPERADMIN)
        Route::get('/assign',  [TagAssignController::class, 'create'])
            ->name('assign.create')
            ->middleware('role:admin,superadmin');

        Route::post('/assign', [TagAssignController::class, 'store'])
            ->name('assign.store')
            ->middleware('role:admin,superadmin');

        // Trash (soft deleted) Trees — ADMIN / SUPERADMIN
        Route::get('/trash', [TreeController::class, 'trash'])
            ->name('trash')
            ->middleware('role:admin,superadmin');

        Route::get('/export/excel', [TreeController::class, 'exportExcel'])
            ->name('export.excel')
            ->middleware('role:admin,superadmin,viewer');

        // CRUD Pohon
        Route::get('/', [TreeController::class, 'index'])->name('index');

        Route::get('/create', [TreeController::class, 'create'])
            ->name('create')
            ->middleware('role:admin,superadmin');

        Route::post('/quick-store', [TreeController::class, 'quickStore'])
            ->name('quick-store')
            ->middleware('role:admin,superadmin');

        Route::post('/', [TreeController::class, 'store'])
            ->name('store')
            ->middleware('role:admin,superadmin');

        // quick lookup by tag UID
        Route::get('/tag/{uid}', [ScanController::class, 'redirectByUid'])
            ->where('uid', '.*')
            ->name('byTag');

        // logs sebelum {tree}
        Route::get('/{tree}/logs/{log}', [TreeLogController::class, 'show'])
            ->name('logs.show');

        // Restore & Force Delete (soft delete) — ADMIN / SUPERADMIN
        Route::post('/{tree}/restore', [TreeController::class, 'restore'])
            ->name('restore')
            ->middleware('role:admin,superadmin');

        Route::delete('/{tree}/force-delete', [TreeController::class, 'forceDelete'])
            ->name('force-delete')
            ->middleware('role:admin,superadmin');

        Route::get('/{tree}', [TreeController::class, 'show'])->name('show');

        Route::get('/{tree}/edit', [TreeController::class, 'edit'])
            ->name('edit')
            ->middleware('role:admin,superadmin');

        Route::put('/{tree}', [TreeController::class, 'update'])
            ->name('update')
            ->middleware('role:admin,superadmin');

        // Tambahan Baru:
        Route::put('/{tree}/update-rfid-urgent', [TreeController::class, 'updateRfidUrgent'])
            ->name('update-rfid-urgent')
            ->middleware('role:admin,superadmin');

        Route::delete('/{tree}', [TreeController::class, 'destroy'])
            ->name('destroy')
            ->middleware('role:admin,superadmin');

        // Monitoring logs (ADMIN / SUPERADMIN / INSPECTOR)
        Route::post('/{tree}/logs', [TreeLogController::class, 'store'])
            ->name('logs.store')
            ->middleware('role:admin,superadmin,inspector');
    });

    /*
    |--------------------------------------------------------------------------
    | Tasks (CRUD) + assignment helpers + task logs + comments + Trash
    |--------------------------------------------------------------------------
    | ✅ Dikunci agar VIEWER tidak bisa akses tasks sama sekali
    */
    Route::prefix('tasks')
        ->name('tasks.')
        ->middleware('role:admin,superadmin,inspector')
        ->group(function () {

            Route::get('/', [TaskController::class, 'index'])->name('index');

            // Trash (soft deleted) Tasks — ADMIN / SUPERADMIN
            Route::get('/trash', [TaskController::class, 'trash'])
                ->name('trash')
                ->middleware('role:admin,superadmin');

            // create/store (ADMIN / SUPERADMIN)
            Route::get('/create', [TaskController::class, 'create'])
                ->name('create')
                ->middleware('role:admin,superadmin');

            Route::post('/', [TaskController::class, 'store'])
                ->name('store')
                ->middleware('role:admin,superadmin');

            // edit/update (ADMIN / SUPERADMIN)
            Route::get('/{task}/edit', [TaskController::class, 'edit'])
                ->name('edit')
                ->middleware('role:admin,superadmin');

            Route::put('/{task}', [TaskController::class, 'update'])
                ->name('update')
                ->middleware('role:admin,superadmin');

            // Logs dari halaman task (ADMIN / SUPERADMIN / INSPECTOR)
            Route::post('/{task}/logs', [TreeLogController::class, 'storeForTask'])
                ->name('logs.store')
                ->middleware('role:admin,superadmin,inspector');

            // Comments (ADMIN / SUPERADMIN / INSPECTOR)
            Route::post('/{task}/comments', [TaskCommentController::class, 'store'])
                ->name('comments.store')
                ->middleware('role:admin,superadmin,inspector');

            Route::put('/{task}/comments/{comment}', [TaskCommentController::class, 'update'])
                ->name('comments.update')
                ->middleware('role:admin,superadmin,inspector');

            Route::delete('/{task}/comments/{comment}', [TaskCommentController::class, 'destroy'])
                ->name('comments.destroy')
                ->middleware('role:admin,superadmin,inspector');

            // Restore & Force Delete (soft delete) — ADMIN / SUPERADMIN
            Route::post('/{task}/restore', [TaskController::class, 'restore'])
                ->name('restore')
                ->middleware('role:admin,superadmin');

            Route::delete('/{task}/force-delete', [TaskController::class, 'forceDelete'])
                ->name('force-delete')
                ->middleware('role:admin,superadmin');

            // show & destroy
            Route::get('/{task}', [TaskController::class, 'show'])->name('show');

            Route::delete('/{task}', [TaskController::class, 'destroy'])
                ->name('destroy')
                ->middleware('role:admin,superadmin');

            // assign / unassign (ADMIN / SUPERADMIN)
            Route::post('/{task}/assign', [TaskController::class, 'assign'])
                ->name('assign')
                ->middleware('role:admin,superadmin');

            Route::post('/{task}/unassign', [TaskController::class, 'unassign'])
                ->name('unassign')
                ->middleware('role:admin,superadmin');

            // status (ADMIN / SUPERADMIN / INSPECTOR)
            Route::patch('/{task}/status', [TaskController::class, 'updateStatus'])
                ->name('status')
                ->middleware('role:admin,superadmin,inspector');

            // stop recurring schedule (ADMIN / SUPERADMIN)
            Route::post('/{task}/stop-recurring', [TaskController::class, 'stopRecurring'])
                ->name('stop-recurring')
                ->middleware('role:admin,superadmin');
        });


    Route::prefix('reports')
        ->name('reports.')
        ->middleware('role:admin,superadmin')
        ->group(function () {

            // ✅ INDEX REPORT (INI YANG BENAR)
            Route::get('/', [ReportController::class, 'index'])
                ->name('index');

            // (opsional, kalau nanti mau page terpisah)
            Route::get('/trees-by-type', [\App\Http\Controllers\Report\TreeReportController::class, 'byType'])
                ->name('trees.by-type');

            Route::get('/trees-by-site', [\App\Http\Controllers\Report\TreeReportController::class, 'bySite'])
                ->name('trees.by-site');
        });


    /*
    |--------------------------------------------------------------------------
    | Inspectors (invite & manajemen staff) — ADMIN / SUPERADMIN
    |--------------------------------------------------------------------------
    */
    Route::prefix('inspectors')
        ->name('inspectors.')
        ->middleware('role:admin,superadmin')
        ->group(function () {
            Route::get('/',            [InspectorController::class, 'index'])->name('index');
            Route::get('/create',      [InspectorController::class, 'create'])->name('create');
            Route::post('/',           [InspectorController::class, 'store'])->name('store');
            Route::get('/{user}',      [InspectorController::class, 'show'])->name('show');
            Route::get('/{user}/edit', [InspectorController::class, 'edit'])->name('edit');
            Route::put('/{user}',      [InspectorController::class, 'update'])->name('update');
            Route::delete('/{user}',   [InspectorController::class, 'destroy'])->name('destroy');
        });

    /*
    |--------------------------------------------------------------------------
    | Shortcuts
    |--------------------------------------------------------------------------
    */
    Route::get('/my/trees', [TreeController::class, 'index'])
        ->name('my.trees')
        ->defaults('assigned', 1);

    // ✅ Dikunci agar VIEWER tidak bisa akses
    Route::get('/my/tasks', [TaskController::class, 'index'])
        ->name('my.tasks')
        ->defaults('mine', 1)
        ->middleware('role:admin,superadmin,inspector');
});

/*
|--------------------------------------------------------------------------
| (Optional) 404 fallback → landing
|--------------------------------------------------------------------------
*/
// Route::fallback(fn () => redirect()->route('landing'));
