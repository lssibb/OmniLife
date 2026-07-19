import { z } from 'zod';
import type { NewObservationInput } from '../db/repository';

// The eight quick-add categories (spec §5). The UI renders these as buttons.
export const EXPENSE_CATEGORIES = [
  'еда',
  'транспорт',
  'дом',
  'здоровье',
  'развлечения',
  'одежда',
  'связь',
  'прочее',
] as const;

const expenseInputSchema = z.object({
  amountRubles: z.number().positive(),
  category: z.enum(EXPENSE_CATEGORIES),
});

// Turn a quick-add expense into a journal observation: money is stored as an
// integer number of kopecks, the category travels in meta (spec §3, §6.1).
export function buildExpenseObservation(
  amountRubles: number,
  category: string,
  timestamp: number,
): NewObservationInput {
  const input = expenseInputSchema.parse({ amountRubles, category });
  return {
    metricId: 'expense',
    timestamp,
    value: Math.round(input.amountRubles * 100),
    textValue: null,
    meta: JSON.stringify({ category: input.category }),
  };
}
