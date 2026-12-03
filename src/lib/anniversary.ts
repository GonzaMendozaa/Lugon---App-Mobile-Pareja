export interface Anniversary {
  kind: 'month' | 'year';
  /** Meses cumplidos en total */
  months: number;
  /** Años cumplidos */
  years: number;
  message: string;
}

/**
 * ¿Hoy cumplen un mes o un año más? Si el día de inicio no existe en el mes
 * actual (31, o 29 de febrero), se festeja el último día del mes.
 */
export function anniversaryToday(startIso: string, today: Date): Anniversary | null {
  const start = new Date(startIso);
  const months = (today.getFullYear() - start.getFullYear()) * 12 + (today.getMonth() - start.getMonth());
  if (months <= 0) return null;

  const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  if (today.getDate() !== Math.min(start.getDate(), lastDay)) return null;

  return months % 12 === 0 ? yearAnniversary(months / 12) : monthAnniversary(months);
}

export const yearAnniversary = (years: number): Anniversary => ({
  kind: 'year',
  months: years * 12,
  years,
  message: `Hoy cumplen ${years} ${years === 1 ? 'año' : 'años'}`,
});

export const monthAnniversary = (months: number): Anniversary => ({
  kind: 'month',
  months,
  years: Math.floor(months / 12),
  message: `Hoy cumplen ${months} ${months === 1 ? 'mes' : 'meses'}`,
});
