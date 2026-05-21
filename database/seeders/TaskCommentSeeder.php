<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Carbon\Carbon;

use App\Models\User;
use App\Models\Task;
use App\Models\TaskComment;

class TaskCommentSeeder extends Seeder
{
    public function run(): void
    {
        // Ambil satu admin (kalau ada lebih dari satu, pakai yang pertama)
        $admin = User::where('role', 'admin')->first();

        // Kalau belum ada task, keluar
        if (!Task::query()->exists()) {
            $this->command?->warn('TaskCommentSeeder: tidak ada task, lewati.');
            return;
        }

        // Kalimat contoh untuk mengisi body komentar
        $samples = [
            'Noted. Akan saya tindaklanjuti.',
            'Mohon update kondisi terbaru di lapangan ya.',
            'Foto sudah jelas, terima kasih.',
            'Apakah diperlukan alat tambahan untuk pengukuran?',
            'Deadline masih on track.',
            'Perlu koordinasi dengan tim site.',
            'Akan saya cek kembali besok pagi.',
            'Siap, akan dieksekusi hari ini.',
            'Tolong prioritas untuk pohon ini.',
            'Catatan: area licin setelah hujan.',
        ];

        // Proses bertahap untuk menghemat memori
        Task::with(['assignees:id'])  // kita butuh list inspector yang assigned
            ->orderBy('id')
            ->chunk(100, function ($tasks) use ($admin, $samples) {

                $bulk = []; // kumpulkan insert massal

                foreach ($tasks as $task) {
                    // Kumpulkan kandidat penulis: admin (jika ada) + assignees
                    $authorIds = $task->assignees->pluck('id')->all();
                    if ($admin) {
                        array_unshift($authorIds, $admin->id);
                    }
                    $authorIds = array_values(array_unique($authorIds));
                    if (empty($authorIds)) {
                        // kalau task ini tidak punya penulis potensial, skip
                        continue;
                    }

                    // Tentukan jumlah komentar untuk task ini
                    $count = random_int(1, 5);

                    // Tanggal dasar: acak 1–14 hari lalu
                    $base = Carbon::now()->subDays(random_int(1, 14))->startOfDay();

                    for ($i = 0; $i < $count; $i++) {
                        // Pilih penulis bergantian/acak dari kandidat
                        $userId = $authorIds[array_rand($authorIds)];

                        // Pick isi komentar acak + variasi kecil
                        $body = $samples[array_rand($samples)];
                        if (random_int(0, 1)) {
                            $body .= ' #' . Str::upper(Str::random(4));
                        }

                        // Waktu komentar: bertambah beberapa jam/menit dari base
                        $created = (clone $base)
                            ->addHours($i * random_int(1, 4))
                            ->addMinutes(random_int(0, 59));

                        $bulk[] = [
                            'task_id'    => $task->id,
                            'user_id'    => $userId,
                            'body'       => $body,
                            'created_at' => $created,
                            'updated_at' => $created,
                        ];
                    }
                }

                if (!empty($bulk)) {
                    // Insert massal untuk efisiensi
                    DB::table((new TaskComment)->getTable())->insert($bulk);
                }
            });
    }
}
