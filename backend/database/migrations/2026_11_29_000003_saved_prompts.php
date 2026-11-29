<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('saved_prompts', function (Blueprint $table) {
            $table->id();
            $table->string('owner_kind', 8);
            $table->string('owner_id', 64);
            $table->string('game', 20);
            $table->string('prompt', 200);
            $table->string('answer', 200)->nullable();
            $table->timestamps();
            $table->index(['owner_kind', 'owner_id', 'game']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('saved_prompts');
    }
};
