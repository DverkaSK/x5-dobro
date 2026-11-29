import { parseDate } from '@internationalized/date'
import {
  DateField as RacDateField,
  DateInput,
  DateSegment,
  I18nProvider,
  Label,
} from 'react-aria-components'

/**
 * Дата по-русски: дд.мм.гггг, независимо от языка браузера (у <input type="date"> формат берётся из него).
 * Значение — строка ISO «2026-11-29», как и у прежнего поля.
 */
export function DateField({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (iso: string) => void
}) {
  let parsed = null
  try {
    parsed = value ? parseDate(value) : null
  } catch {
    parsed = null
  }
  return (
    <I18nProvider locale="ru-RU">
      <RacDateField
        className="field date-field"
        value={parsed}
        onChange={(d) => {
          if (d) onChange(d.toString())
        }}
      >
        <Label>{label}</Label>
        <DateInput className="date-input">
          {(segment) => <DateSegment segment={segment} className="date-segment" />}
        </DateInput>
      </RacDateField>
    </I18nProvider>
  )
}
