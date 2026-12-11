<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Account appearance defaults
    |--------------------------------------------------------------------------
    |
    | These values are the server-side source of truth. Unknown or empty stored
    | values fall back to these defaults, so old accounts keep the classic UI.
    |
    */

    'default' => [
        'theme' => 'classic',
        'mode' => 'system',
        'color' => 'indigo',
        'font' => 'inter',
    ],

    'themes' => ['classic', 'modern'],

    'modes' => ['light', 'dark', 'system'],

    'colors' => ['indigo', 'emerald', 'rose', 'amber', 'cafe'],

    'fonts' => ['inter', 'jakarta', 'system'],

    /*
    |--------------------------------------------------------------------------
    | Modern page registry
    |--------------------------------------------------------------------------
    |
    | Controllers keep their logical page name. Only pages listed here are
    | swapped for a dedicated modern implementation when the account opts in.
    | Other pages share their existing components and select the shell by theme.
    |
    */

    'modern_pages' => [
        'Dashboard/Index' => 'Themes/Modern/Pages/Dashboard/Index',
        'Dashboard/Products/Index' => 'Themes/Modern/Pages/Dashboard/Products/Index',
        'Dashboard/Products/Create' => 'Themes/Modern/Pages/Dashboard/Products/Create',
        'Dashboard/Products/Edit' => 'Themes/Modern/Pages/Dashboard/Products/Edit',
        'Settings/Appearance' => 'Themes/Modern/Pages/Settings/Appearance',
    ],

];
