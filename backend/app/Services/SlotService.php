<?php

namespace App\Services;

use App\Models\Appointment;
use App\Models\Doctor;
use Carbon\Carbon;

class SlotService
{
    /** How many days ahead patients may book. */
    public const BOOKING_WINDOW_DAYS = 30;

    /**
     * All slots for a doctor on a date, each marked available or not.
     *
     * @return array<int, array{time: string, available: bool}>
     */
    public function slotsFor(Doctor $doctor, string $date): array
    {
        $day = Carbon::parse($date)->startOfDay();
        $now = now();

        if ($day->lt($now->copy()->startOfDay()) || $day->gt($now->copy()->addDays(self::BOOKING_WINDOW_DAYS))) {
            return [];
        }

        $taken = Appointment::where('doctor_id', $doctor->id)
            ->whereDate('date', $day)
            ->holdingSlot()
            ->get()
            ->pluck('time')
            ->all();

        $slots = [];
        foreach ($doctor->schedules()->where('weekday', $day->dayOfWeek)->orderBy('start_time')->get() as $schedule) {
            $cursor = $day->copy()->setTimeFromTimeString($schedule->start_time);
            $end = $day->copy()->setTimeFromTimeString($schedule->end_time);

            while ($cursor->copy()->addMinutes($schedule->slot_minutes)->lte($end)) {
                $time = $cursor->format('H:i');
                $slots[] = [
                    'time' => $time,
                    'available' => ! in_array($time, $taken, true) && $cursor->gt($now),
                ];
                $cursor->addMinutes($schedule->slot_minutes);
            }
        }

        return $slots;
    }

    public function isBookable(Doctor $doctor, string $date, string $time): bool
    {
        foreach ($this->slotsFor($doctor, $date) as $slot) {
            if ($slot['time'] === $time) {
                return $slot['available'];
            }
        }

        return false;
    }
}
