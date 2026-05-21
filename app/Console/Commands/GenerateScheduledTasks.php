<?php

namespace App\Console\Commands;

use App\Models\Task;
use Illuminate\Console\Command;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class GenerateScheduledTasks extends Command
{
    /**
     * Nama command artisan:
     *
     * php artisan tasks:generate-scheduled
     */
    protected $signature = 'tasks:generate-scheduled
        {--date= : Override tanggal target (format Y-m-d). Default: hari ini}
        {--dry-run : Hanya simulasi (tidak membuat task anak)}';

    protected $description = 'Generate task anak (reactive) dari task parent scheduled berdasarkan frekuensi & tanggal.';

    public function handle(): int
    {
        // Ambil tanggal target (default: today, pakai timezone app)
        $tz = config('app.timezone', 'Asia/Jakarta');

        $dateOption = $this->option('date');
        if ($dateOption) {
            try {
                $target = Carbon::parse($dateOption, $tz)->startOfDay();
            } catch (\Throwable $e) {
                $this->error("Format --date tidak valid. Pakai Y-m-d. Contoh: --date=2025-12-11");
                return self::FAILURE;
            }
        } else {
            $target = now($tz)->startOfDay();
        }

        $dryRun = (bool) $this->option('dry-run');

        $this->info('=== Generate Scheduled Tasks ===');
        $this->line('Tanggal target : ' . $target->toDateString());
        $this->line('Dry run        : ' . ($dryRun ? 'YES' : 'NO'));
        $this->newLine();

        // Ambil semua parent scheduled yang aktif di tanggal tersebut
        $parents = Task::query()
            ->where('type', Task::TYPE_SCHEDULED)
            ->whereNotNull('schedule_frequency')
            ->whereDate('schedule_start_date', '<=', $target->toDateString())
            ->where(function ($q) use ($target) {
                // schedule_until boleh null (jalan terus)
                $q->whereNull('schedule_until')
                  ->orWhereDate('schedule_until', '>=', $target->toDateString());
            })
            ->with(['assignees:id']) // biar nggak N+1
            ->get();

        if ($parents->isEmpty()) {
            $this->line('Tidak ada parent scheduled yang aktif di tanggal ini.');
            return self::SUCCESS;
        }

        $this->line('Parent scheduled ditemukan: ' . $parents->count());
        $this->newLine();

        $createdCount = 0;

        foreach ($parents as $parent) {
            if (!$this->occursOnDate($parent, $target)) {
                // Tanggal ini bukan giliran task ini (misal weekly tapi bukan kelipatan 7 hari)
                continue;
            }

            // Cek apakah sudah ada anak dengan due_date = target
            $exists = Task::query()
                ->where('parent_id', $parent->id)
                ->whereDate('due_date', $target->toDateString())
                ->exists();

            if ($exists) {
                $this->line(
                    sprintf(
                        '- SKIP parent #%d (%s): anak untuk %s sudah ada.',
                        $parent->id,
                        $parent->title,
                        $target->toDateString()
                    )
                );
                continue;
            }

            // Simulasi saja (dry-run)
            if ($dryRun) {
                $this->line(
                    sprintf(
                        '[DRY] Akan membuat anak dari parent #%d (%s) untuk tanggal %s',
                        $parent->id,
                        $parent->title,
                        $target->toDateString()
                    )
                );
                $createdCount++;
                continue;
            }

            // Buat anak beneran
            DB::transaction(function () use ($parent, $target, &$createdCount) {
                /** @var \App\Models\Task $parent */
                $child = Task::create([
                    'parent_id' => $parent->id,
                    'tree_id'   => $parent->tree_id,

                    'type'      => Task::TYPE_REACTIVE,
                    'title'     => $parent->title,
                    'priority'  => $parent->priority,
                    'status'    => Task::STATUS_OPEN,

                    // anak = instance harian (atau mingguan/dll), jadi pakai start/due_date
                    'start_date'          => $target->toDateString(),
                    'due_date'            => $target->toDateString(),

                    // anak TIDAK lagi punya jadwal recurring
                    'schedule_frequency'  => null,
                    'schedule_start_date' => null,
                    'schedule_until'      => null,

                    'description' => $parent->description,
                    'notes'       => $parent->notes,
                    'created_by'  => $parent->created_by,
                    'updated_by'  => $parent->updated_by,
                    'completed_at'=> null,
                ]);

                // Copy assignees dari parent ke anak
                $assigneeIds = $parent->assignees
                    ->pluck('id')
                    ->map(fn ($v) => (int) $v)
                    ->unique()
                    ->all();

                if (!empty($assigneeIds)) {
                    $attach = [];
                    foreach ($assigneeIds as $uid) {
                        $attach[$uid] = [
                            'role'        => 'member',
                            'assigned_at' => now(),
                        ];
                    }
                    $child->assignees()->attach($attach);
                }

                $this->line(
                    sprintf(
                        '+ Anak dibuat: parent #%d → child #%d (due %s)',
                        $parent->id,
                        $child->id,
                        $child->due_date ?: $target->toDateString()
                    )
                );

                $createdCount++;
            });
        }

        $this->newLine();
        $this->info("Total anak dibuat (atau akan dibuat saat dry-run): {$createdCount}");

        return self::SUCCESS;
    }

    /**
     * Tentukan apakah parent ini SEHARUSNYA jalan di tanggal tertentu,
     * berdasarkan schedule_frequency + schedule_start_date (+ until).
     *
     * Aturan:
     * - DAILY      : setiap hari di antara start..until
     * - WEEKLY     : setiap 7 hari dari start (D+7, D+14, dst)
     * - MONTHLY    : tiap bulan di tanggal yang sama dengan start_date
     * - QUARTERLY  : selisih bulan kelipatan 3, dan tanggal sama
     * - SEMIANNUAL : selisih bulan kelipatan 6, dan tanggal sama
     * - YEARLY     : sama hari & bulan (ulang tiap tahun)
     */
    protected function occursOnDate(Task $task, Carbon $date): bool
    {
        if ($task->type !== Task::TYPE_SCHEDULED || !$task->schedule_frequency) {
            return false;
        }

        if (!$task->schedule_start_date) {
            return false;
        }

        $start = Carbon::parse($task->schedule_start_date)->startOfDay();

        // sebelum start → belum aktif
        if ($date->lt($start)) {
            return false;
        }

        // setelah until → sudah berhenti
        if ($task->schedule_until) {
            $until = Carbon::parse($task->schedule_until)->endOfDay();
            if ($date->gt($until)) {
                return false;
            }
        }

        switch ($task->schedule_frequency) {
            case Task::FREQ_DAILY:
                // setiap hari di dalam range
                return true;

            case Task::FREQ_WEEKLY:
                $diffDays = $start->diffInDays($date);
                return $diffDays % 7 === 0;

            case Task::FREQ_MONTHLY:
                // setiap bulan di tanggal yang sama
                return (int) $date->day === (int) $start->day;

            case Task::FREQ_QUARTERLY:
                $diffMonths = $start->diffInMonths($date);
                return $diffMonths % 3 === 0 && (int) $date->day === (int) $start->day;

            case Task::FREQ_SEMIANNUAL:
                $diffMonths = $start->diffInMonths($date);
                return $diffMonths % 6 === 0 && (int) $date->day === (int) $start->day;

            case Task::FREQ_YEARLY:
                return $date->month === $start->month
                    && $date->day === $start->day;

            default:
                return false;
        }
    }
}
