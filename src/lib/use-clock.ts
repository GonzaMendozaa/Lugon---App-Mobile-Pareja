import { useEffect, useState } from 'react';

/** Marca de tiempo (ms) que se renueva cada minuto. Evita llamar `Date.now()` durante el render. */
export function useMinuteClock(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);
  return now;
}
