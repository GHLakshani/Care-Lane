<?php

use App\Http\Controllers\Api\Admin\AppointmentAdminController;
use App\Http\Controllers\Api\Admin\AuthController;
use App\Http\Controllers\Api\AppointmentController;
use App\Http\Controllers\Api\DoctorController;
use Illuminate\Support\Facades\Route;

// ---- Public (patients) ----
Route::get('/specialties', [DoctorController::class, 'specialties']);
Route::get('/doctors', [DoctorController::class, 'index']);
Route::get('/doctors/{doctor}', [DoctorController::class, 'show']);
Route::get('/doctors/{doctor}/slots', [DoctorController::class, 'slots']);

Route::middleware('throttle:20,1')->group(function () {
    Route::post('/appointments', [AppointmentController::class, 'store']);
    Route::get('/appointments/{reference}', [AppointmentController::class, 'show']);
    Route::post('/appointments/{reference}/cancel', [AppointmentController::class, 'cancel']);
});

// ---- Staff dashboard ----
Route::post('/admin/login', [AuthController::class, 'login'])->middleware('throttle:10,1');

Route::middleware('auth:sanctum')->prefix('admin')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/dashboard', [AppointmentAdminController::class, 'dashboard']);
    Route::get('/appointments', [AppointmentAdminController::class, 'index']);
    Route::patch('/appointments/{appointment}', [AppointmentAdminController::class, 'update']);
});
