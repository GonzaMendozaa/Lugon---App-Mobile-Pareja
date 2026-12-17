import { DatePickerField } from '@/components/date-time-fields';
import { Field } from '@/components/ui';
import { type CoupleForm } from '@/lib/couple-form';
import { maskTime } from '@/lib/date';

/** Los cuatro datos con los que empieza un espacio. */
export function CoupleFields({ value, onChange }: { value: CoupleForm; onChange: (next: CoupleForm) => void }) {
  const edit = (key: keyof CoupleForm) => (text: string) => onChange({ ...value, [key]: text });
  return (
    <>
      <Field label="Tu nombre" value={value.nameA} onChangeText={edit('nameA')} placeholder="Gonzalo" autoCapitalize="words" maxLength={40} />
      <Field label="Nombre de tu pareja" value={value.nameB} onChangeText={edit('nameB')} placeholder="Luana" autoCapitalize="words" maxLength={40} />
      <DatePickerField label="Día en que empezaron" value={value.date} onChange={edit('date')} disableFuture />
      <Field
        label="Hora (opcional)"
        value={value.time}
        onChangeText={(t) => edit('time')(maskTime(t))}
        placeholder="HH:MM"
        keyboardType="number-pad"
        maxLength={5}
      />
    </>
  );
}
