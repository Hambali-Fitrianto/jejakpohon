<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\Storage;

class Tree extends Model
{
    use HasFactory, SoftDeletes;

    /**
     * Status valid (Bahasa Indonesia):
     * - sehat              : TLI < 5          (Sehat)
     * - kerusakan_ringan   : 5 – 9.99         (Kerusakan ringan)
     * - kerusakan_sedang   : 10 – 14.99       (Kerusakan sedang)
     * - kerusakan_berat    : >= 15            (Kerusakan berat)
     */
    const STATUSES = [
        'sehat',
        'kerusakan_ringan',
        'kerusakan_sedang',
        'kerusakan_berat',
    ];

    protected $fillable = [
        'code','rfid_tag',
        'scientific_name','local_name','family','genus',

        // site master (site_id) + fallback nama bebas
        'site_id','site_name',

        // ✅ FIX: origin master ID + teks origin
        'origin_id','origin','planted_at',

        // geo (tetap di Tree)
        'gps_lat','gps_lng','elevation_mdpl','location_desc',

        // measurements
        'diameter_dbh_cm','height_est_m',

        // faktor biomassa
        'berat_jenis','bef_pohon','angka_bentuk',

        'status','photo_path','created_by',
    ];

    protected $casts = [
        'planted_at'       => 'date',

        // ✅ optional tapi aman
        'origin_id'        => 'integer',
        'site_id'          => 'integer',

        // catatan: cast decimal akan mengembalikan string; ini OK untuk form Inertia
        'gps_lat'          => 'decimal:7',
        'gps_lng'          => 'decimal:7',
        'elevation_mdpl'   => 'integer',
        'diameter_dbh_cm'  => 'decimal:2',
        'height_est_m'     => 'decimal:2',
        'berat_jenis'      => 'decimal:4',
        'bef_pohon'        => 'decimal:4',
        'angka_bentuk'     => 'decimal:4',
    ];

    /** ikut diserialisasi ke array/json */
    protected $appends = ['photo_url', 'label', 'status_label'];

    /* =======================
     |  Relationships
     |=======================*/
    public function logs()
    {
        // gunakan latest('checked_at') untuk default ordering
        return $this->hasMany(TreeLog::class, 'tree_id')->latest('checked_at');
    }

    public function latestLog()
    {
        return $this->hasOne(TreeLog::class, 'tree_id')->latestOfMany('checked_at');
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function tasks()
    {
        // Sesuaikan dengan skema kamu (di controller dipakai whereHas('tasks'))
        return $this->hasMany(Task::class, 'tree_id');
    }

    public function workLogs()
    {
        return $this->hasMany(TreeLog::class, 'tree_id')
            ->whereNotNull('task_id')
            ->latest('checked_at');
    }

    public function site()
    {
        return $this->belongsTo(Site::class, 'site_id');
    }

    public function originMaster()
    {
        return $this->belongsTo(TreeOrigin::class, 'origin_id');
    }

    /* =======================
     |  Scopes
     |=======================*/
    public function scopeStatus($q, ?string $status)
    {
        if ($status !== null && $status !== '') {
            $q->where('status', $status);
        }
        return $q;
    }

    public function scopeSite($q, ?string $siteName)
    {
        if ($siteName !== null && $siteName !== '') {
            $q->where('site_name', $siteName);
        }
        return $q;
    }

    public function scopeSiteId($q, $siteId)
    {
        // sengaja tidak pakai if ($siteId) supaya '0' / falsy string tidak ter-skip
        if ($siteId !== null && $siteId !== '') {
            $q->where('site_id', $siteId);
        }
        return $q;
    }

    public function scopeSearch($q, ?string $term)
    {
        if (!$term) return $q;
        $like = '%'.trim($term).'%';
        return $q->where(function ($qq) use ($like) {
            $qq->where('code', 'like', $like)
               ->orWhere('rfid_tag', 'like', $like)
               ->orWhere('local_name', 'like', $like)
               ->orWhere('scientific_name', 'like', $like)
               ->orWhere('site_name', 'like', $like);
        });
    }

    /** Cari berdasarkan UID / RFID (dengan normalisasi hex-spasi) */
    public function scopeByUid($q, ?string $uid)
    {
        $n = static::normalizeUid($uid);
        if ($n === '') {
            // berikan kondisi false agar tak kembalikan apa pun bila UID invalid
            return $q->whereRaw('1=0');
        }
        return $q->where('rfid_tag', $n);
    }

    /* =======================
     |  Accessors / Mutators
     |=======================*/

    /**
     * URL publik dari foto (jika photo_path berisi path relatif di disk public).
     * Menghandle juga input yang sudah berupa URL absolut.
     */
    public function getPhotoUrlAttribute(): ?string
    {
        if (!$this->photo_path) return null;

        // Jika sudah URL absolut, kembalikan apa adanya
        if (str_starts_with($this->photo_path, 'http://') || str_starts_with($this->photo_path, 'https://')) {
            return $this->photo_path;
        }

        // normalisasi jika tersimpan dengan prefix "/storage/"
        $relative = ltrim(preg_replace('#^/?storage/#', '', $this->photo_path), '/');

        // Karena upload menggunakan disk 'public', generate URL dari disk 'public'
        return Storage::disk('public')->url($relative);
    }

    /**
     * Label ringkas untuk UI: "CODE — local/scientific"
     */
    public function getLabelAttribute(): string
    {
        $name = $this->local_name ?: ($this->scientific_name ?: 'Tree');
        return ($this->code ? ($this->code.' — ') : '').$name;
    }

    /**
     * Label status dalam bahasa Indonesia untuk UI.
     * Support data lama (healthy/light/moderate/heavy) dan yang baru (sehat/kerusakan_*).
     */
    public function getStatusLabelAttribute(): string
    {
        return match ($this->status) {
            // NEW (Bahasa Indonesia)
            'sehat'              => 'Sehat',
            'kerusakan_ringan'   => 'Kerusakan ringan',
            'kerusakan_sedang'   => 'Kerusakan sedang',
            'kerusakan_berat'    => 'Kerusakan berat',

            // LEGACY (English) – untuk kompatibilitas data lama
            'healthy'            => 'Sehat',
            'light'              => 'Kerusakan ringan',
            'moderate'           => 'Kerusakan sedang',
            'heavy'              => 'Kerusakan berat',

            default              => 'Tidak diketahui',
        };
    }

    /**
     * Simpan hanya path relatif ke disk public (tanpa "/storage/").
     */
    public function setPhotoPathAttribute($value): void
    {
        if (!$value) {
            $this->attributes['photo_path'] = null;
            return;
        }
        $relative = ltrim(preg_replace('#^/?storage/#', '', (string) $value), '/');
        $this->attributes['photo_path'] = $relative;
    }

    /**
     * Rapikan nama site kalau diisi manual.
     */
    public function setSiteNameAttribute($value): void
    {
        $this->attributes['site_name'] = $value !== null ? trim((string) $value) : null;
    }

    /**
     * Saat set site_id, jika site_name belum diisi, otomatis isi dari master Sites.
     */
    public function setSiteIdAttribute($value): void
    {
        $this->attributes['site_id'] = $value;

        if (
            (!array_key_exists('site_name', $this->attributes) || !$this->attributes['site_name'])
            && $value !== null && $value !== ''
        ) {
            try {
                $site = Site::query()->select('name')->find($value);
                if ($site) {
                    $this->attributes['site_name'] = $site->name;
                }
            } catch (\Throwable $e) {
                // abaikan
            }
        }
    }

    /**
     * ✅ OPTIONAL (tapi recommended):
     * Saat set origin_id, auto set origin (text) dari master origin.
     * Jadi create/update pasti sinkron.
     */
    public function setOriginIdAttribute($value): void
    {
        $this->attributes['origin_id'] = $value !== '' ? $value : null;

        // kalau origin_id dikosongkan → origin juga kosong
        if ($value === null || $value === '') {
            $this->attributes['origin'] = null;
            return;
        }

        // kalau origin text belum ada / atau mau dipaksa sinkron → set dari master
        try {
            $o = TreeOrigin::query()->select('name')->find($value);
            if ($o) {
                $this->attributes['origin'] = $o->name;
            }
        } catch (\Throwable $e) {
            // abaikan
        }
    }

    /**
     * Saat set rfid_tag:
     * - Normalisasi UID ke format: "XX XX XX ..."
     * - Kalau tidak valid → simpan null.
     */
    public function setRfidTagAttribute($value): void
    {
        $n = static::normalizeUid($value);

        if ($n === '') {
            $this->attributes['rfid_tag'] = null;
            return;
        }

        $this->attributes['rfid_tag'] = $n;
    }

    /* =======================
     |  Utilities
     |=======================*/

    public static function normalizeUid(?string $raw): string
    {
        $raw = (string) $raw;
        $raw = trim($raw);

        if ($raw === '') {
            return '';
        }

        $hex = strtoupper(preg_replace('/[^0-9A-F]/', '', $raw) ?? '');

        if ($hex === '') {
            return '';
        }

        if (strlen($hex) % 2 !== 0) {
            return '';
        }

        $bytes = str_split($hex, 2);
        return implode(' ', $bytes);
    }

    public static function computeBiomass(
        ?float $diameterDbhCm,
        ?float $heightM,
        ?float $beratJenis,
        ?float $befPohon,
        ?float $angkaBentuk
    ): ?array {
        if ($diameterDbhCm === null || $diameterDbhCm <= 0 || $heightM === null || $heightM <= 0) {
            return null;
        }

        $dMeter = $diameterDbhCm / 100.0;
        $g = (pi() * $dMeter * $dMeter) / 4.0;

        $f = $angkaBentuk ?? 1.0;
        $v = $f * $g * $heightM;

        $b = null;
        if ($beratJenis !== null && $befPohon !== null) {
            $b = $beratJenis * $v * $befPohon;
        }

        return [
            'g_m2'       => $g,
            'volume_m3'  => $v,
            'biomass_kg' => $b,
        ];
    }

    public static function statusFromTli(?float $tli): ?string
    {
        if ($tli === null) {
            return null;
        }

        if ($tli < 5) {
            return 'sehat';
        }

        if ($tli < 10) {
            return 'kerusakan_ringan';
        }

        if ($tli < 15) {
            return 'kerusakan_sedang';
        }

        return 'kerusakan_berat';
    }
}
