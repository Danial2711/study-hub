import type { Exercise } from '../../../platform/types';
import { rngSym } from './rng_sym';
import { hashPkc } from './hash_pkc';
import { prot } from './prot';
import { rest } from './rest';

export const exercises: Exercise[] = [...rngSym, ...hashPkc, ...prot, ...rest];
