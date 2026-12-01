/** The one status line in the layout. It shows a message for a few seconds, then clears. */
export const announcer = $state({ text: '' });

let timer: ReturnType<typeof setTimeout> | undefined;

/** Shows `text` in the layout's status line. Screens call this right before they leave. */
export function announce(text: string): void {
	announcer.text = text;
	clearTimeout(timer);
	timer = setTimeout(() => (announcer.text = ''), 4000);
}
