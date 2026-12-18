import { z } from 'zod';
const integer = z.number().int();
export const drawSchema = z.discriminatedUnion('kind', [
 z.object({kind:z.literal('number'), min:integer.min(-1e9).max(1e9), max:integer.min(-1e9).max(1e9)}).refine(v=>v.min<=v.max, 'Minimum must not exceed maximum'),
 z.object({kind:z.literal('coin')}),
 z.object({kind:z.literal('dice'), count:integer.min(1).max(20), sides:integer.min(2).max(1000)}),
 z.object({kind:z.literal('choice'), choices:z.array(z.string().trim().min(1).max(200)).min(2).max(100).refine(v=>new Set(v).size===v.length,'Choices must be distinct')})
]);
export const contributionSchema = z.object({inputHash:z.string().regex(/^[a-f0-9]{64}$/)});
