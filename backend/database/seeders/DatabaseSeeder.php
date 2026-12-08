<?php

namespace Database\Seeders;

use App\Models\Appointment;
use App\Models\Doctor;
use App\Models\Specialty;
use App\Models\User;
use App\Services\SlotService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        User::updateOrCreate(
            ['email' => 'admin@carelane.test'],
            ['name' => 'Front Desk', 'password' => 'password'] // demo only: change before any real use
        );

        $specialties = collect([
            'General Practice', 'Paediatrics', 'Cardiology', 'Dermatology', 'Gynaecology', 'ENT',
        ])->mapWithKeys(fn ($name) => [$name => Specialty::create(['name' => $name, 'slug' => Str::slug($name)])]);

        // [name, specialty, qualifications, fee, years, languages, bio, schedule [weekday, start, end, minutes]]
        $doctors = [
            ['Dr. Nadeesha Wijesinghe', 'General Practice', 'MBBS (Colombo), DFM', 2500, 12, ['English', 'Sinhala'],
                'Family doctor for everyday illness, check-ups, vaccinations and long-term conditions such as diabetes and blood pressure.',
                [[1, '08:00', '12:00', 15], [2, '08:00', '12:00', 15], [3, '14:00', '18:00', 15], [4, '08:00', '12:00', 15], [5, '08:00', '12:00', 15], [6, '09:00', '12:00', 15]]],
            ['Dr. Arjun Selvarajah', 'Paediatrics', 'MBBS, MD (Paed)', 3500, 15, ['English', 'Tamil', 'Sinhala'],
                'Consultant paediatrician caring for newborns to teenagers, including growth checks, allergies and childhood asthma.',
                [[1, '16:00', '19:00', 20], [3, '16:00', '19:00', 20], [6, '09:00', '13:00', 20]]],
            ['Dr. Shehani Gunawardena', 'Cardiology', 'MBBS, MD, MRCP (UK)', 4500, 18, ['English', 'Sinhala'],
                'Consultant cardiologist for chest pain, palpitations, high blood pressure and heart health screening, with ECG on site.',
                [[2, '15:00', '18:00', 20], [4, '15:00', '18:00', 20]]],
            ['Dr. Imran Haniffa', 'Dermatology', 'MBBS, MD (Derm)', 4000, 10, ['English', 'Tamil'],
                'Treats acne, eczema, psoriasis, hair loss and skin checks for moles.',
                [[1, '09:00', '12:00', 20], [5, '15:00', '18:00', 20]]],
            ['Dr. Kumudini Rajapaksha', 'Gynaecology', 'MBBS, MS (O&G), MRCOG', 4500, 20, ['English', 'Sinhala'],
                'Women\'s health, antenatal care, menstrual problems and fertility advice.',
                [[2, '09:00', '12:00', 20], [4, '09:00', '12:00', 20], [6, '14:00', '17:00', 20]]],
            ['Dr. Pradeep Fonseka', 'ENT', 'MBBS, MS (ENT)', 3800, 14, ['English', 'Sinhala'],
                'Ear, nose and throat specialist for sinus problems, hearing loss, tonsils and snoring.',
                [[3, '09:00', '12:00', 20], [5, '09:00', '12:00', 20]]],
        ];

        foreach ($doctors as [$name, $spec, $qual, $fee, $years, $langs, $bio, $hours]) {
            $doctor = Doctor::create([
                'specialty_id' => $specialties[$spec]->id,
                'name' => $name, 'qualifications' => $qual, 'fee' => $fee,
                'experience_years' => $years, 'languages' => $langs, 'bio' => $bio,
            ]);
            foreach ($hours as [$weekday, $start, $end, $minutes]) {
                $doctor->schedules()->create([
                    'weekday' => $weekday, 'start_time' => $start, 'end_time' => $end, 'slot_minutes' => $minutes,
                ]);
            }
        }

        // A few sample bookings over the next week so the dashboard isn't empty.
        $patients = ['Kavindi Silva', 'Mohamed Rizan', 'Tharushi Perera', 'Nimal Jayasuriya', 'Priya Nadarajah', 'Chamath Bandara', 'Anjali de Mel', 'Ruwan Herath'];
        $slots = app(SlotService::class);
        $i = 0;
        foreach (Doctor::all() as $doctor) {
            for ($d = 0; $d <= 7; $d++) {
                $date = now()->addDays($d)->toDateString();
                $free = array_values(array_filter($slots->slotsFor($doctor, $date), fn ($s) => $s['available']));
                foreach (array_slice($free, 0, 2) as $slot) {
                    $name = $patients[$i++ % count($patients)];
                    Appointment::create([
                        'doctor_id' => $doctor->id, 'date' => $date, 'time' => $slot['time'],
                        'patient_name' => $name, 'phone' => '+94 77 555 0'.str_pad((string) (100 + $i), 3, '0', STR_PAD_LEFT),
                        'email' => Str::slug($name, '.').'@example.com', 'reason' => 'Consultation',
                    ]);
                }
            }
        }
    }
}
