<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('specialties', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->timestamps();
        });

        Schema::create('doctors', function (Blueprint $table) {
            $table->id();
            $table->foreignId('specialty_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('qualifications');
            $table->text('bio')->nullable();
            $table->unsignedInteger('fee'); // consultation fee in LKR
            $table->unsignedTinyInteger('experience_years')->default(0);
            $table->json('languages')->nullable();
            $table->boolean('active')->default(true);
            $table->timestamps();
        });

        // Weekly working hours. weekday: 0 = Sunday ... 6 = Saturday
        Schema::create('schedules', function (Blueprint $table) {
            $table->id();
            $table->foreignId('doctor_id')->constrained()->cascadeOnDelete();
            $table->unsignedTinyInteger('weekday');
            $table->time('start_time');
            $table->time('end_time');
            $table->unsignedSmallInteger('slot_minutes')->default(20);
            $table->timestamps();
            $table->index(['doctor_id', 'weekday']);
        });

        Schema::create('appointments', function (Blueprint $table) {
            $table->id();
            $table->string('reference', 12)->unique();
            $table->foreignId('doctor_id')->constrained()->cascadeOnDelete();
            $table->date('date');
            $table->time('time');
            $table->string('patient_name');
            $table->string('phone', 30);
            $table->string('email');
            $table->string('reason', 500)->nullable();
            $table->enum('status', ['booked', 'checked_in', 'completed', 'cancelled', 'no_show'])->default('booked');
            $table->timestamps();
            $table->index(['doctor_id', 'date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('appointments');
        Schema::dropIfExists('schedules');
        Schema::dropIfExists('doctors');
        Schema::dropIfExists('specialties');
    }
};
