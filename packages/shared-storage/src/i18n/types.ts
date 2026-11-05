import type { FlatObject } from '@softistx/shared';
import type { resources } from './resources';

export type StorageLocaleKey = keyof FlatObject<typeof resources.en, string>;
