import type { Exercise } from '../../../platform/types';
import { code } from './code';
import { bugs } from './bugs';
import { explain } from './explain';

export const exercises: Exercise[] = [...code, ...bugs, ...explain];
