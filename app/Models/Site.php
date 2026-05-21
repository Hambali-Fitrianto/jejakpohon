<?php

namespace App\Models;

use App\Models\Tree;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Site extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'name',
        'code',
        'description',
        'created_by',
        'updated_by',
    ];

    /**
     * Pohon-pohon yang berada di site ini.
     */
    public function trees(): HasMany
    {
        // pakai site_id sesuai foreign key di tabel trees
        return $this->hasMany(Tree::class, 'site_id');
    }

    /* =======================
     |  Scopes
     |=======================*/

    /**
     * Scope pencarian sederhana berdasarkan name, code, dan description.
     */
    public function scopeSearch($q, ?string $term)
    {
        if (!$term) {
            return $q;
        }

        $like = '%' . trim($term) . '%';

        return $q->where(function ($qq) use ($like) {
            $qq->where('name', 'like', $like)
               ->orWhere('code', 'like', $like)
               ->orWhere('description', 'like', $like);
        });
    }

    /**
     * Scope default ordering: by name lalu code.
     */
    public function scopeOrdered($q)
    {
        // urutkan lebih stabil: by name lalu code
        return $q->orderBy('name')
                 ->orderBy('code');
    }
}
