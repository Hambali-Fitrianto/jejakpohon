<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Task;
use App\Models\Tree;
use App\Models\User;
use Carbon\Carbon;

class TaskSeeder extends Seeder
{
    public function run(): void
    {
        // Ambil 1 creator: admin atau superadmin
        $creatorId = User::whereIn('role', ['admin', 'superadmin'])->value('id');

        // Kumpulan inspector sebagai assignee kandidat
        $inspectorIds = User::where('role', 'inspector')->pluck('id')->all();

        // Kalau belum ada user / inspector, hentikan seeding tasks
        if (!$creatorId || empty($inspectorIds)) {
            return;
        }

        // Ambil beberapa pohon acak sebagai target task
        $trees = Tree::inRandomOrder()->take(12)->get();

        if ($trees->isEmpty()) {
            return;
        }

        $priorities = ['low', 'medium', 'high', 'urgent'];
        $statuses   = ['open', 'in_progress', 'done', 'canceled'];
        // frekuensi termasuk 'daily' agar selaras dengan model/controller/UI
        $freqs      = ['daily', 'weekly', 'monthly', 'quarterly', 'semiannual', 'yearly'];

        foreach ($trees as $tree) {
            foreach ($statuses as $status) {
                /* =========================
                 * 1) Task REACTIVE
                 * ========================= */
                $priority = $priorities[array_rand($priorities)];

                $reactiveTitle = 'Pemeriksaan Insidentil — ' . (
                    $tree->local_name ?: ($tree->scientific_name ?: 'Tree')
                );

                // Tanggal instance untuk reactive
                $start = now()->subDays(rand(0, 10))->toDateString();
                $due   = now()->addDays(rand(0, 10))->toDateString();

                $reactivePayload = [
                    'tree_id'      => $tree->id,
                    'type'         => 'reactive',
                    'title'        => $reactiveTitle,
                    'priority'     => $priority,
                    'status'       => $status,
                    'description'  => 'Pemeriksaan insidentil pasca cuaca ekstrem / laporan warga.',
                    'notes'        => $priority === 'urgent' ? 'Prioritaskan eksekusi lapangan.' : null,
                    'created_by'   => $creatorId,
                    'updated_by'   => $creatorId,
                    'completed_at' => $status === 'done' ? now()->subDays(rand(0, 3)) : null,

                    // tanggal instance (reactive)
                    'start_date'   => $start,
                    'due_date'     => $due,

                    // kosongkan jadwal untuk reactive
                    'schedule_frequency'  => null,
                    'schedule_start_date' => null,
                    'schedule_until'      => null,
                ];

                $reactive = Task::create($reactivePayload);

                // Attach 1–3 inspector acak
                $pick   = $this->pickInspectors($inspectorIds, 1, 3);
                $attach = [];
                foreach ($pick as $uid) {
                    $attach[$uid] = ['role' => 'member', 'assigned_at' => now()];
                }
                if (!empty($attach)) {
                    $reactive->assignees()->attach($attach);
                }

                /* =========================
                 * 2) Task SCHEDULED (parent)
                 * ========================= */
                $priority2 = $priorities[array_rand($priorities)];

                $scheduledTitle = 'Monitoring Berkala — ' . (
                    $tree->local_name ?: ($tree->scientific_name ?: 'Tree')
                );

                $startSchedule = Carbon::now()->subDays(rand(0, 14))->startOfDay();

                $freqPick = $freqs[array_rand($freqs)];
                if ($freqPick === 'daily') {
                    // Sampai ~1–2 minggu (opsional)
                    $untilSchedule = rand(0, 1)
                        ? (clone $startSchedule)->addDays(rand(7, 14))
                        : null;
                } else {
                    // Pilih 0/3/6/12 bulan (opsional)
                    $monthsOptions = [0, 3, 6, 12];
                    $untilMonths   = $monthsOptions[array_rand($monthsOptions)];
                    $untilSchedule = rand(0, 1)
                        ? (clone $startSchedule)->addMonths($untilMonths)
                        : null;
                }

                $scheduledPayload = [
                    'tree_id'      => $tree->id,
                    'type'         => 'scheduled',
                    'title'        => $scheduledTitle,
                    'priority'     => $priority2,
                    'status'       => $status,
                    'description'  => 'Monitoring berkala: pengukuran DBH/tinggi dan pemeriksaan visual.',
                    'notes'        => $priority2 === 'urgent' ? 'Prioritaskan eksekusi lapangan.' : null,
                    'created_by'   => $creatorId,
                    'updated_by'   => $creatorId,
                    'completed_at' => $status === 'done' ? now()->subDays(rand(0, 3)) : null,

                    // JADWAL (parent)
                    'schedule_frequency'  => $freqPick,
                    'schedule_start_date' => $startSchedule->toDateString(),
                    'schedule_until'      => $untilSchedule?->toDateString(),

                    // kosongkan tanggal instance untuk parent
                    'start_date'          => null,
                    'due_date'            => null,
                ];

                $scheduled = Task::create($scheduledPayload);

                // Attach 1–3 inspector acak
                $pick2   = $this->pickInspectors($inspectorIds, 1, 3);
                $attach2 = [];
                foreach ($pick2 as $uid) {
                    $attach2[$uid] = ['role' => 'member', 'assigned_at' => now()];
                }
                if (!empty($attach2)) {
                    $scheduled->assignees()->attach($attach2);
                }
            }
        }
    }

    /**
     * Ambil N inspector acak tanpa mengubah array sumber di luar fungsi.
     */
    protected function pickInspectors(array $ids, int $min = 1, int $max = 3): array
    {
        $copy = $ids;
        shuffle($copy);
        $take = rand($min, $max);
        return array_slice($copy, 0, $take);
    }
}
