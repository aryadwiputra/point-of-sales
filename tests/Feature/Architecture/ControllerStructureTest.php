<?php

namespace Tests\Feature\Architecture;

use Tests\TestCase;

class ControllerStructureTest extends TestCase
{
    public function test_only_the_base_controller_lives_at_the_controllers_root(): void
    {
        $files = array_map('basename', glob(app_path('Http/Controllers').'/*.php'));

        sort($files);

        $this->assertSame(['Controller.php'], $files);
    }

    public function test_api_controllers_live_below_the_api_directory(): void
    {
        $this->assertSame([], glob(app_path('Http/Controllers/Api').'/*.php'));
    }

    public function test_form_requests_live_in_domain_directories(): void
    {
        $this->assertSame([], glob(app_path('Http/Requests').'/*.php'));
    }
}
