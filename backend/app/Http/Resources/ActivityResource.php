<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Spatie\Activitylog\Models\Activity;

/**
 * @mixin Activity
 */
class ActivityResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $causer = $this->causer;

        return [
            'id' => $this->id,
            'log_name' => $this->log_name,
            'event' => $this->event,
            'description' => $this->description,
            'subject_type' => $this->subject_type ? class_basename($this->subject_type) : null,
            'subject_id' => $this->subject_id,
            'causer' => $causer ? [
                'id' => $causer->getKey(),
                'name' => $causer->getAttribute('name'),
            ] : null,
            'properties' => (object) ($this->properties?->all() ?? []),
            // Model diffs ({attributes, old}); laravel-activitylog v5 stores them apart from properties.
            'changes' => (object) ($this->attribute_changes?->all() ?? []),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
