/** Loading flags for one screen. `slow` turns on after 200 ms so quick loads never flash a skeleton. */
export class Load {
	loaded = $state(false);
	failed = $state(false);
	slow = $state(false);

	async run(fn: () => Promise<unknown>, delayMs = 200): Promise<void> {
		this.loaded = this.failed = this.slow = false;
		const timer = setTimeout(() => (this.slow = true), delayMs);
		try {
			await fn();
			this.loaded = true;
		} catch {
			this.failed = true;
		} finally {
			clearTimeout(timer);
		}
	}
}
