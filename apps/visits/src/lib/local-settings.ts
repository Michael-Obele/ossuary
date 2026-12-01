// shortcut: the SMS number lives in localStorage, because the kit has no app meta API.
const SMS = 'ossuary-visits.sms';

export const readSms = (): string => {
	try {
		return globalThis.localStorage?.getItem(SMS) ?? '';
	} catch {
		return '';
	}
};

export const saveSms = (value: string): boolean => {
	try {
		globalThis.localStorage.setItem(SMS, value.trim());
		return true;
	} catch {
		return false;
	}
};
