/**
 * ¿Hoy cumplen un mes o un año más? Si el día de inicio no existe en el mes
 * actual (31, o 29 de febrero), se festeja el último día del mes.
 */
export function anniversaryToday(startIso: string, today: Date): string | null {
  const start = new Date(startIso);
  const months = (today.getFullYear() - start.getFullYear()) * 12 + (today.getMonth() - start.getMonth());
  if (months <= 0) return null;

  const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  if (today.getDate() !== Math.min(start.getDate(), lastDay)) return null;

  if (months % 12 === 0) {
    const years = months / 12;
    return `Hoy cumplen ${years} ${years === 1 ? 'año' : 'años'}`;
  }
  return `Hoy cumplen ${months} ${months === 1 ? 'mes' : 'meses'}`;
}
