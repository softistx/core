/**
 * The default normaliser of each comparison. Each takes the text of a value and
 * answers the form that is compared; an empty answer means "no value".
 */

/** Letters that Unicode decomposition leaves whole. */
const LETTERS: Record<string, string> = {
	ß: 'ss',
	æ: 'ae',
	œ: 'oe',
	ø: 'o',
	đ: 'd',
	ð: 'd',
	ł: 'l',
	þ: 'th',
};

/** Lower case, no accents, punctuation as spaces, single spaces. */
export const normaliseText = (value: string): string =>
	value
		.normalize('NFKD')
		.replace(/\p{M}/gu, '')
		.toLowerCase()
		.replace(/[ßæœøđðłþ]/g, (letter) => LETTERS[letter] ?? letter)
		.replace(/[^\p{L}\p{N}]+/gu, ' ')
		.trim();

/** Lower case and trimmed, punctuation kept: for e-mail addresses and the like. */
export const normaliseExact = (value: string): string =>
	value.normalize('NFKC').trim().toLowerCase();

/** Letters and digits only, upper case: `ab-12 3` is `AB123`. */
export const normaliseIdentifier = (value: string): string =>
	value
		.normalize('NFKC')
		.toUpperCase()
		.replace(/[^\p{L}\p{N}]+/gu, '');

/** Digits only, with a leading `+` for an international number (`00` too). */
export const normalisePhone = (value: string): string => {
	const trimmed = value.normalize('NFKC').trim();
	// "(0)" is the national prefix written inside an international number.
	const digits = trimmed.replace(/\(0\)/g, '').replace(/\D/g, '');
	if (digits === '') return '';
	if (trimmed.startsWith('+')) return `+${digits}`;
	return digits.startsWith('00') ? `+${digits.slice(2)}` : digits;
};

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})(?:$|[T ])/;

/** `YYYY-MM-DD` from an ISO date or date-time; anything else is no value. */
export const normaliseDate = (value: string): string => {
	const match = ISO_DATE.exec(value.trim());
	if (!match) return '';
	const [, year, month, day] = match;
	const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
	date.setUTCFullYear(Number(year));
	const iso = `${year}-${month}-${day}`;
	return date.toISOString().startsWith(iso) ? iso : '';
};
