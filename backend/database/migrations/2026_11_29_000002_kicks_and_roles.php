<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('party_kicks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('party_id')->constrained('parties')->cascadeOnDelete();
            $table->unsignedBigInteger('user_id')->nullable();
            $table->unsignedBigInteger('guest_id')->nullable();
            $table->boolean('banned')->default(false);
            $table->timestamps();
            $table->index(['party_id', 'user_id']);
            $table->index(['party_id', 'guest_id']);
        });

        // Set by hand in the database, never by an endpoint.
        Schema::table('users', function (Blueprint $table) {
            $table->string('role', 12)->nullable();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('party_kicks');
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('role');
        });
    }
};
