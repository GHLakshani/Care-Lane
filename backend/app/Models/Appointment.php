<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class Appointment extends Model
{
    public const STATUSES = ['booked', 'checked_in', 'completed', 'cancelled', 'no_show'];

    protected $fillable = [
        'reference', 'doctor_id', 'date', 'time', 'patient_name', 'phone', 'email', 'reason', 'status',
    ];

    protected $casts = [
        'date' => 'date:Y-m-d',
    ];

    protected static function booted(): void
    {
        static::creating(function (Appointment $appointment) {
            if (! $appointment->reference) {
                do {
                    $ref = 'CL-'.strtoupper(Str::random(6));
                } while (static::where('reference', $ref)->exists());
                $appointment->reference = $ref;
            }
        });
    }

    public function doctor(): BelongsTo
    {
        return $this->belongsTo(Doctor::class);
    }

    /** Appointments that still hold their time slot. */
    public function scopeHoldingSlot(Builder $query): Builder
    {
        return $query->whereNotIn('status', ['cancelled']);
    }

    /** Time as HH:MM regardless of how the database returns it. */
    public function getTimeAttribute($value): string
    {
        return substr((string) $value, 0, 5);
    }
}
