<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Appointment;
use App\Models\Doctor;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AppointmentAdminController extends Controller
{
    /** Day summary for the dashboard header. */
    public function dashboard(Request $request): JsonResponse
    {
        $date = $request->query('date', now()->toDateString());
        $day = Appointment::whereDate('date', $date);

        $byStatus = (clone $day)->selectRaw('status, count(*) as total')->groupBy('status')->pluck('total', 'status');

        return response()->json([
            'date' => $date,
            'total' => (clone $day)->where('status', '!=', 'cancelled')->count(),
            'by_status' => $byStatus,
            'upcoming_week' => Appointment::whereBetween('date', [now()->toDateString(), now()->addDays(7)->toDateString()])
                ->where('status', 'booked')->count(),
            'per_doctor' => Doctor::where('active', true)->withCount(['appointments as today_count' => fn ($q) => $q
                ->whereDate('date', $date)->where('status', '!=', 'cancelled')])->get(['id', 'name']),
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $data = $request->validate([
            'date' => ['nullable', 'date_format:Y-m-d'],
            'doctor_id' => ['nullable', 'integer'],
            'status' => ['nullable', Rule::in(Appointment::STATUSES)],
            'q' => ['nullable', 'string', 'max:100'],
        ]);

        $appointments = Appointment::with('doctor.specialty')
            ->when($data['date'] ?? null, fn ($q, $d) => $q->whereDate('date', $d))
            ->when($data['doctor_id'] ?? null, fn ($q, $id) => $q->where('doctor_id', $id))
            ->when($data['status'] ?? null, fn ($q, $s) => $q->where('status', $s))
            ->when($data['q'] ?? null, fn ($q, $t) => $q->where(fn ($w) => $w
                ->where('patient_name', 'like', "%{$t}%")
                ->orWhere('reference', 'like', "%{$t}%")
                ->orWhere('phone', 'like', "%{$t}%")))
            ->orderBy('date')->orderBy('time')
            ->paginate(50);

        return response()->json($appointments);
    }

    public function update(Request $request, Appointment $appointment): JsonResponse
    {
        $data = $request->validate(['status' => ['required', Rule::in(Appointment::STATUSES)]]);

        $appointment->update($data);

        return response()->json($appointment->load('doctor.specialty'));
    }
}
