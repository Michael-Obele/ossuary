<script lang="ts">
  import { ANSWER_LABEL, ASK_LABEL } from '../sync-view';

  interface Props {
    circleName: string;
  }
  let { circleName }: Props = $props();
</script>

<section
  class="space-y-3 rounded-lg border border-primary bg-secondary p-4 text-secondary-foreground"
  aria-labelledby="joined-title"
>
  <div class="space-y-2">
    <h3 id="joined-title" class="font-semibold">Joined, 1 of 3</h3>
    <div class="flex gap-1" aria-hidden="true">
      <span class="h-1.5 flex-1 rounded-full bg-primary"></span>
      <span class="h-1.5 flex-1 rounded-full bg-border"></span>
      <span class="h-1.5 flex-1 rounded-full bg-border"></span>
    </div>
  </div>
  <ol class="m-0 list-none space-y-3 p-0 text-sm">
    <li class="flex gap-3">
      <span
        class="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 24 24"
          class="size-4"
          fill="none"
          stroke="currentColor"
          stroke-width="3"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="m5 12 5 5 9-10" />
        </svg>
      </span>
      <span>Done. You joined {circleName}.</span>
    </li>
    <li class="flex gap-3" aria-current="step">
      <span
        class="flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-primary font-semibold"
        aria-hidden="true"
      >
        2
      </span>
      <span>
        <strong>Get records from the device you joined from.</strong>
        Here, press {ASK_LABEL} below. On that device, open Sync and press {ANSWER_LABEL}.
      </span>
    </li>
    <li class="flex gap-3">
      <span
        class="flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-border text-muted-foreground"
        aria-hidden="true"
      >
        3
      </span>
      <span>Then send your own records back, so both devices match.</span>
    </li>
  </ol>
</section>
