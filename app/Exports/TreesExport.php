<?php

namespace App\Exports;

use App\Models\Tree;
use Illuminate\Support\Collection;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;

class TreesExport implements FromCollection, WithHeadings, WithMapping
{
    protected array $filters;

    public function __construct(array $filters = [])
    {
        $this->filters = $filters;
    }

    public function collection(): Collection
    {
        $q           = trim((string) ($this->filters['q'] ?? ''));
        $status      = $this->filters['status'] ?? null;
        $site        = $this->filters['site'] ?? null;       // legacy
        $siteId      = $this->filters['site_id'] ?? null;
        $localName   = $this->filters['local_name'] ?? null;
        $plantedFrom = $this->filters['planted_from'] ?? null;
        $plantedTo   = $this->filters['planted_to'] ?? null;

        return Tree::query()
            ->with(['creator:id,name,username'])
            ->search($q)
            ->status($status)
            ->site($site)
            ->siteId($siteId)
            ->when($localName, fn ($qq) =>
                $qq->where('local_name', $localName)
            )
            ->when($plantedFrom, fn ($qq) =>
                $qq->whereDate('planted_at', '>=', $plantedFrom)
            )
            ->when($plantedTo, fn ($qq) =>
                $qq->whereDate('planted_at', '<=', $plantedTo)
            )
            ->orderBy('code')
            ->get();
    }

    /**
     * HEADER EXCEL (URUT SESUAI MIGRATION)
     */
    public function headings(): array
    {
        return [
            'ID',
            'Kode Pohon',
            'RFID Tag',

            'Nama Ilmiah',
            'Nama Lokal',
            'Family',
            'Genus',

            'Site ID',
            'Site Name',

            'Origin',
            'Tanggal Tanam',

            'GPS Latitude',
            'GPS Longitude',
            'Elevasi (mdpl)',
            'Deskripsi Lokasi',

            'Diameter DBH (cm)',
            'Tinggi Estimasi (m)',

            'Berat Jenis',
            'BEF Pohon',
            'Angka Bentuk',

            'Status',
            'Photo Path',

            'Created By',
            'Created At',
            'Updated At',
            'Deleted At',
        ];
    }

    /**
     * ISI ROW
     */
    public function map($t): array
    {
        return [
            $t->id,
            $t->code,
            $t->rfid_tag,

            $t->scientific_name,
            $t->local_name,
            $t->family,
            $t->genus,

            $t->site_id,
            $t->site_name,

            $t->origin,
            optional($t->planted_at)?->format('Y-m-d'),

            $t->gps_lat,
            $t->gps_lng,
            $t->elevation_mdpl,
            $t->location_desc,

            $t->diameter_dbh_cm,
            $t->height_est_m,

            $t->berat_jenis,
            $t->bef_pohon,
            $t->angka_bentuk,

            $t->status,
            $t->photo_path,

            // show creator name if available, otherwise fallback to id
            $t->creator?->name ?? $t->created_by,
            optional($t->created_at)?->format('Y-m-d H:i:s'),
            optional($t->updated_at)?->format('Y-m-d H:i:s'),
            optional($t->deleted_at)?->format('Y-m-d H:i:s'),
        ];
    }
}
