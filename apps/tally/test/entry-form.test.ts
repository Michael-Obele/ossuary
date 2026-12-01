import { expect, test } from 'bun:test';
import * as fc from 'fast-check';
import {
	entryFields,
	isOverpayment,
	savedMessage,
	validateEntry,
	validateName,
	ITEM_MAX_BYTES,
	type EntryDraft
} from '#lib/entry-form.js';
import { toKobo } from '#lib/money.js';

const base: EntryDraft = { type: 'sale_cash', amount: '1500', customerId: '', item: '' };

test('amount must be a positive naira amount with at most two decimals', () => {
	for (const bad of ['', '0', '0.00', '-5', '1.234', 'abc', '1,500']) {
		expect(validateEntry({ ...base, amount: bad }).amount).toBeDefined();
	}
	expect(validateEntry({ ...base, amount: '1500.5' })).toEqual({});
});

test('credit sales and payments need a customer; cash and expenses do not', () => {
	expect(validateEntry({ ...base, type: 'sale_credit' }).customer).toBeDefined();
	expect(validateEntry({ ...base, type: 'payment' }).customer).toBeDefined();
	expect(validateEntry({ ...base, type: 'expense' }).customer).toBeUndefined();
	expect(validateEntry({ ...base, type: 'payment', customerId: 'c1' })).toEqual({});
});

test('item text is limited to 60 UTF-8 bytes', () => {
	expect(validateEntry({ ...base, item: 'a'.repeat(ITEM_MAX_BYTES) })).toEqual({});
	expect(validateEntry({ ...base, item: 'a'.repeat(ITEM_MAX_BYTES + 1) }).item).toBeDefined();
	// Each Yoruba tone letter is two bytes, so 31 of them are 62 bytes.
	expect(validateEntry({ ...base, item: 'ọ'.repeat(31) }).item).toBeDefined();
});

// Property 1 (integer money): the stored amount is the exact integer kobo for every valid text.
test('Property 1: stored amountKobo is the integer kobo of the typed naira', () => {
	fc.assert(
		fc.property(
			fc.integer({ min: 1, max: 999_999_999 }),
			fc.integer({ min: 0, max: 99 }),
			(n, c) => {
				const text = `${n}.${String(c).padStart(2, '0')}`;
				const f = entryFields({ ...base, amount: text }, '2026-11-27T08:00:00.000Z');
				expect(Number.isInteger(f.amountKobo)).toBe(true);
				expect(f.amountKobo).toBe(n * 100 + c);
				expect(f.amountKobo).toBe(toKobo(text));
			}
		)
	);
});

test('entry fields hold a customer only for credit sales and payments', () => {
	const at = '2026-11-27T08:00:00.000Z';
	expect(entryFields({ ...base, customerId: 'c1' }, at)).not.toHaveProperty('customerId');
	expect(entryFields({ ...base, type: 'payment', customerId: 'c1' }, at).customerId).toBe('c1');
	expect(entryFields({ ...base, item: '  rice  ' }, at).item).toBe('rice');
	expect(entryFields({ ...base, item: '   ' }, at)).not.toHaveProperty('item');
});

test('only a payment larger than the owed amount needs confirmation', () => {
	expect(isOverpayment('payment', 5001, 5000)).toBe(true);
	expect(isOverpayment('payment', 5000, 5000)).toBe(false);
	// A customer who paid ahead owes less than zero, so any payment is more than they owe.
	expect(isOverpayment('payment', 100, -200)).toBe(true);
	expect(isOverpayment('sale_credit', 999_999, 0)).toBe(false);
});

test('the saved line reads type then amount', () => {
	expect(savedMessage('sale_cash', 150_000, 'NGN')).toBe('Saved: Cash sale ₦1,500.00');
});

test('customer names need 1 to 60 characters', () => {
	expect(validateName('   ')).toBeDefined();
	expect(validateName('Ngozi Eze')).toBeUndefined();
	expect(validateName('x'.repeat(61))).toBeDefined();
});
