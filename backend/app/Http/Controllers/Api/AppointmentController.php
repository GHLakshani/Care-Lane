<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreAppointmentRequest;
use App\Models\Appointment;
use App\Models\Doctor;
use App\Services\SlotService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AppointmentController extends Controller
{
    /** Patient books a slot. */
    public function store(StoreAppointmentRequest $request, SlotService $slots): JsonResponse
    {
        $data = $request->validated();

        $appointment = DB::transaction(function () use ($data, $slots) {
            // Lock the doctor row so two patients can't take the same slot at once.
            $doctor = Doctor::whereKey($data['doctor_id'])->lockForUpdate()->firstOrFail();

            if (! $doctor->active || ! $slots->isBookable($doctor, $data['date'], $data['time'])) {
                return null;
            }

            return Appointment::create($data + ['status' => 'booked']);
        });

        if (! $appointment) {
            return response()->json([
                'message' => 'That time is no longer available. Please pick another slot.',
                'errors' => ['time' => ['That time is no longer available.']],
            ], 422);
        }

        return response()->json($appointment->load('doctor.specialty'), 201);
    }

    /** Patient looks up their booking by reference + email. */
    public function show(Request $request, string $reference): JsonResponse
    {
        return response()->json($this->findForPatient($request, $reference)->load('doctor.specialty'));
    }

    /** Patient cancels their own booking. */
    public function cancel(Request $request, string $reference): JsonResponse
    {
        $appointment = $this->findForPatient($request, $reference);

        if ($appointment->status !== 'booked') {
            return response()->json(['message' => 'Only upcoming bookings can be cancelled.'], 422);
        }

        $appointment->update(['status' => 'cancelled']);

        return response()->json($appointment->load('doctor.specialty'));
    }

    private function findForPatient(Request $request, string $reference): Appointment
    {
        $request->validate(['email' => ['required', 'email']]);

        return Appointment::where('reference', strtoupper($reference))
            ->whereRaw('LOWER(email) = ?', [strtolower($request->input('email'))])
            ->firstOrFail();
    }
}
