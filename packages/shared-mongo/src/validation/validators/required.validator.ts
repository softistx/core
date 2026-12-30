import { isEmpty, isNil } from 'lodash';
import type { ValidateOpts } from 'mongoose';
import type { ValidatorOptions } from '../validation.types';
import { parseValidatorOptions } from '../validation.utils';

export function required(args: ValidatorOptions<true>) {
	const options = parseValidatorOptions(args);

	return {
		message: options.message({}, 'validation.errors.required'),
		validator(value) {
			return !isNil(value) && !isBlank(value);
		},
	} satisfies ValidateOpts<object, object>;
}

/**
 * Whether a present value holds nothing: an empty string, array, plain object,
 * map, set or buffer. lodash `isEmpty` answers `true` for every value without
 * own keys, so scalars, dates and BSON values never reach it.
 */
function isBlank(value: unknown): boolean {
	if (typeof value === 'string') return value === '';
	if (typeof value !== 'object' || value === null) return false;
	if (value instanceof Date || '_bsontype' in value) return false;
	return isEmpty(value);
}
