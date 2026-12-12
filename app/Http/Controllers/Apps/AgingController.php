<?php

namespace App\Http\Controllers\Apps;

use App\Http\Controllers\Controller;
use App\Support\Appearance\Appearance;
use Inertia\Inertia;

class AgingController extends Controller
{
    public function index()
    {
        return Inertia::render(Appearance::page(request()->user(), 'Dashboard/Aging/Index'));
    }
}
