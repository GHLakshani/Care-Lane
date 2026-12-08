<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Doctor;
use App\Models\Specialty;
use App\Services\SlotService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DoctorController extends Controller
{
    public function specialties(): JsonResponse
    {
        return response()->json(
            Specialty::withCount(['doctors' => fn ($q) => $q->where('active', true)])->orderBy('name')->get()
        );
    }

    public function index(Request $request): JsonResponse
    {
        $doctors = Doctor::with(['specialty', 'schedules'])
            ->where('active', true)
            ->when($request->query('specialty'), fn ($q, $slug) => $q->whereHas('specialty', fn ($s) => $s->where('slug', $slug)))
            ->when($request->query('q'), fn ($q, $term) => $q->where('name', 'like', "%{$term}%"))
            ->orderBy('name')
            ->get();

        return response()->json($doctors);
    }

    public function show(Doctor $doctor): JsonResponse
    {
        abort_unless($doctor->active, 404);

        return response()->json($doctor->load(['specialty', 'schedules' => fn ($q) => $q->orderBy('weekday')->orderBy('start_time')]));
    }

    public function slots(Request $request, Doctor $doctor, SlotService $slots): JsonResponse
    {
        $data = $request->validate(['date' => ['required', 'date_format:Y-m-d']]);

        return response()->json([
            'date' => $data['date'],
            'slots' => $slots->slotsFor($doctor, $data['date']),
        ]);
    }
}
