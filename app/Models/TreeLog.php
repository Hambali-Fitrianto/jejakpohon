<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;

class TreeLog extends Model
{
    use HasFactory, SoftDeletes;

    /**
     * Kolom yang boleh di-*mass assign*.
     */
    protected $fillable = [
        'tree_id',
        'task_id',
        'user_id',
        'checked_at',
        'officer_name',

        // ukuran & kondisi
        'diameter_dbh_cm',
        'height_est_m',
        'health_condition',
        'maintenance_action',

        // indeks kerusakan (utama / kombinasi pertama)
        'damage_location_code',
        'damage_type_code',
        'severity_code',
        'weight_x',
        'weight_y',
        'weight_z',
        'ik_value',
        'tli_value',

        // semua kombinasi kerusakan (JSON / array)
        'ik_items',

        // biomassa / volume
        'basal_area_m2',
        'volume_m3',
        'biomass_kg',

        // foto & catatan
        'photo_path',
        'notes',
    ];

    /**
     * Casting atribut ke tipe data PHP.
     */
    protected $casts = [
        'checked_at' => 'datetime',

        // angka – pakai float biar enak dihitung di PHP
        'diameter_dbh_cm' => 'float',
        'height_est_m'    => 'float',
        'weight_x'        => 'float',
        'weight_y'        => 'float',
        'weight_z'        => 'float',
        'ik_value'        => 'float',
        'tli_value'       => 'float',
        'basal_area_m2'   => 'float',
        'volume_m3'       => 'float',
        'biomass_kg'      => 'float',

        // list kombinasi kerusakan (disimpan sebagai JSON di DB)
        'ik_items'        => 'array',
    ];

    /**
     * Accessor yang otomatis ditambahkan ketika model di-serialize (toArray / toJson).
     */
    protected $appends = ['photo_url'];

    /*
    |--------------------------------------------------------------------------
    | RELATIONS
    |--------------------------------------------------------------------------
    */

    public function photos()
    {
        // default urut terbaru
        return $this->hasMany(TreeLogPhoto::class, 'tree_log_id')->latest('id');
    }

    public function tree()
    {
        return $this->belongsTo(Tree::class, 'tree_id');
    }

    public function task()
    {
        return $this->belongsTo(Task::class, 'task_id');
    }

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /*
    |--------------------------------------------------------------------------
    | SCOPES
    |--------------------------------------------------------------------------
    */

    /** Log yang berasal dari pekerjaan (punya task_id). */
    public function scopeWorkLogs($q)
    {
        return $q->whereNotNull('task_id');
    }

    /*
    |--------------------------------------------------------------------------
    | MUTATORS / ACCESSORS
    |--------------------------------------------------------------------------
    */

    /**
     * Setter: simpan path foto SELALU dalam bentuk relatif (tanpa `storage/`).
     */
    public function setPhotoPathAttribute($value): void
    {
        if (!$value) {
            $this->attributes['photo_path'] = null;
            return;
        }

        $this->attributes['photo_path'] = ltrim(
            preg_replace('#^/?storage/#', '', (string) $value),
            '/'
        );
    }

    /**
     * Getter: URL publik penuh untuk gambar utama (kompatibel dengan kode lama).
     */
    public function getPhotoUrlAttribute(): ?string
    {
        if (!$this->photo_path) {
            return null;
        }

        // kalau sudah http/https, langsung pakai saja
        if (str_starts_with($this->photo_path, 'http')) {
            return $this->photo_path;
        }

        $relative = ltrim(
            preg_replace('#^/?storage/#', '', $this->photo_path),
            '/'
        );

        // absolute: http(s)://host:port/storage/...
        return asset('storage/' . $relative);
    }
}
