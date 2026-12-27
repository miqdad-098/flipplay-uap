<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('videos', function (Blueprint $table) {
            if (!Schema::hasColumn('videos', 'title')) {
                $table->string('title')->nullable()->after('user_id');
            }
            if (!Schema::hasColumn('videos', 'description')) {
                $table->text('description')->nullable()->after('title');
            }
            if (!Schema::hasColumn('videos', 'category')) {
                $table->string('category')->nullable()->after('description');
            }
            if (!Schema::hasColumn('videos', 'file_path')) {
                $table->string('file_path')->nullable()->after('category');
            }
        });
    }

    public function down(): void
    {
        Schema::table('videos', function (Blueprint $table) {
            $table->dropColumn(['title', 'description', 'category', 'file_path']);
        });
    }
};