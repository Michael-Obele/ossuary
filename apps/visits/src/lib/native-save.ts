import { setNativeSaver } from '@ossuary/kit';

// Base64 of the file body, without the data: prefix.
function toBase64(file: File): Promise<string> {
	return new Promise((resolve, reject) => {
		const r = new FileReader();
		r.onerror = () => reject(r.error ?? new Error('The file could not be read.'));
		r.onload = () => resolve(typeof r.result === 'string' ? (r.result.split(',', 2)[1] ?? '') : '');
		r.readAsDataURL(file);
	});
}

/**
 * Inside the Android app a WebView cannot share files or save a download. Write the file to the
 * cache folder and open the system share sheet, where the person picks Messages, Drive or Files.
 * The plugins load only here, so the web build never runs them.
 */
export function registerNativeSaver(): void {
	setNativeSaver(async (file) => {
		const [{ Filesystem, Directory }, { Share }] = await Promise.all([
			import('@capacitor/filesystem'),
			import('@capacitor/share')
		]);
		const { uri } = await Filesystem.writeFile({
			path: file.name,
			data: await toBase64(file),
			directory: Directory.Cache
		});
		await Share.share({ title: file.name, files: [uri] });
	});
}
