<?php

namespace Tests\Feature;

use App\Models\Doctor;
use App\Models\Specialty;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class BookingTest extends TestCase
{
    use RefreshDatabase;

    private Doctor $doctor;

    private string $date;

    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow('2026-12-07 07:00:00'); // a Monday morning

        $specialty = Specialty::create(['name' => 'General Practice', 'slug' => 'general-practice']);
        $this->doctor = Doctor::create([
            'specialty_id' => $specialty->id, 'name' => 'Dr. Test', 'qualifications' => 'MBBS', 'fee' => 2500,
        ]);
        $this->doctor->schedules()->create(['weekday' => 1, 'start_time' => '09:00', 'end_time' => '10:00', 'slot_minutes' => 20]);
        $this->date = '2026-12-07';
    }

    private function booking(array $overrides = []): array
    {
        return array_merge([
            'doctor_id' => $this->doctor->id, 'date' => $this->date, 'time' => '09:20',
            'patient_name' => 'Kavindi Silva', 'phone' => '+94 77 555 0101', 'email' => 'kavindi@example.com',
        ], $overrides);
    }

    public function test_lists_slots_from_the_weekly_schedule(): void
    {
        $this->getJson("/api/doctors/{$this->doctor->id}/slots?date={$this->date}")
            ->assertOk()
            ->assertJsonPath('slots.*.time', ['09:00', '09:20', '09:40']);
    }

    public function test_patient_can_book_and_slot_becomes_unavailable(): void
    {
        $this->postJson('/api/appointments', $this->booking())
            ->assertCreated()
            ->assertJsonPath('status', 'booked');

        $this->getJson("/api/doctors/{$this->doctor->id}/slots?date={$this->date}")
            ->assertJsonPath('slots.1.available', false);
    }

    public function test_same_slot_cannot_be_booked_twice(): void
    {
        $this->postJson('/api/appointments', $this->booking())->assertCreated();
        $this->postJson('/api/appointments', $this->booking(['email' => 'other@example.com']))
            ->assertStatus(422)->assertJsonValidationErrors('time');
    }

    public function test_time_outside_working_hours_is_rejected(): void
    {
        $this->postJson('/api/appointments', $this->booking(['time' => '11:00']))->assertStatus(422);
    }

    public function test_patient_can_cancel_with_reference_and_email(): void
    {
        $ref = $this->postJson('/api/appointments', $this->booking())->json('reference');

        $this->postJson("/api/appointments/{$ref}/cancel", ['email' => 'wrong@example.com'])->assertNotFound();
        $this->postJson("/api/appointments/{$ref}/cancel", ['email' => 'kavindi@example.com'])
            ->assertOk()->assertJsonPath('status', 'cancelled');

        // The freed slot can be booked again.
        $this->postJson('/api/appointments', $this->booking(['email' => 'new@example.com']))->assertCreated();
    }

    public function test_staff_routes_need_a_token(): void
    {
        $this->getJson('/api/admin/appointments')->assertUnauthorized();

        User::create(['name' => 'Desk', 'email' => 'admin@carelane.test', 'password' => 'password']);
        $token = $this->postJson('/api/admin/login', ['email' => 'admin@carelane.test', 'password' => 'password'])->json('token');

        $this->withToken($token)->getJson('/api/admin/appointments')->assertOk();
    }
}
