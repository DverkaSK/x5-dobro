/**
 * Контролы на React Aria Components (Adobe, Apache-2.0): правильные роли, стрелки
 * на клавиатуре, фокус только с клавиатуры, нажатия без задержки на телефоне.
 * Внешний вид — наши классы из styles.css; состояния — data-атрибуты RAC.
 */
import type { ReactElement, ReactNode } from 'react'
import {
  Button,
  Group,
  Input,
  NumberField as RacNumberField,
  OverlayArrow,
  Radio,
  RadioGroup,
  Switch as RacSwitch,
  ToggleButton,
  Tooltip,
  TooltipTrigger,
} from 'react-aria-components'
import { IconMinus, IconPlus } from './Icons'

/** Выбор одного варианта: чипы-радиокнопки. */
export function ChoiceGroup<T extends string | number>({
  label,
  labelledBy,
  options,
  value,
  onChange,
  className = 'choice-grid',
  itemClassName = 'chip choice',
}: {
  label?: string
  labelledBy?: string
  options: { value: T; label: ReactNode; className?: string }[]
  value: T | null
  onChange: (v: T) => void
  className?: string
  itemClassName?: string
}) {
  return (
    <RadioGroup
      className={className}
      aria-label={label}
      aria-labelledby={labelledBy}
      value={value === null ? null : String(value)}
      onChange={(v) => {
        const found = options.find((o) => String(o.value) === v)
        if (found) onChange(found.value)
      }}
    >
      {options.map((o) => (
        <Radio
          key={String(o.value)}
          value={String(o.value)}
          className={[itemClassName, o.className].filter(Boolean).join(' ')}
        >
          {o.label}
        </Radio>
      ))}
    </RadioGroup>
  )
}

/** Кнопка-переключатель для фильтров: «Нет плиты». */
export function FilterToggle({
  selected,
  onChange,
  children,
  className = 'chip',
  ...rest
}: {
  selected: boolean
  onChange: (v: boolean) => void
  children: ReactNode
  className?: string
  'data-level'?: string
}) {
  return (
    <ToggleButton className={className} isSelected={selected} onChange={onChange} {...rest}>
      {children}
    </ToggleButton>
  )
}

/** Переключатель «вкл/выкл» в настройках. */
export function Toggle({
  label,
  selected,
  onChange,
  describedBy,
}: {
  label: string
  selected: boolean
  onChange: (v: boolean) => void
  describedBy?: string
}) {
  return (
    <RacSwitch
      className="switch"
      isSelected={selected}
      onChange={onChange}
      aria-describedby={describedBy}
    >
      <span>{label}</span>
      <span className="switch-track" aria-hidden="true">
        <span className="switch-thumb" />
      </span>
    </RacSwitch>
  )
}

/** Число с кнопками «−» и «+»: количество упаковок, сколько раз готовить. */
export function Stepper({
  value,
  min = 0,
  max = 99,
  label,
  labelLess,
  labelMore,
  onChange,
}: {
  label: string
  value: number
  min?: number
  max?: number
  labelLess: string
  labelMore: string
  onChange: (v: number) => void
}) {
  return (
    <RacNumberField
      aria-label={label}
      value={value}
      minValue={min}
      maxValue={max}
      step={1}
      onChange={(v) => {
        if (Number.isFinite(v)) onChange(Math.round(v))
      }}
    >
      <Group className="stepper">
        <Button slot="decrement" className="btn" aria-label={labelLess}>
          <IconMinus />
        </Button>
        <Input className="value" inputMode="numeric" />
        <Button slot="increment" className="btn" aria-label={labelMore}>
          <IconPlus />
        </Button>
      </Group>
    </RacNumberField>
  )
}

/** Подсказка к кнопке без подписи: появляется при наведении и при фокусе с клавиатуры. */
export function Tip({ text, children }: { text: string; children: ReactElement }) {
  return (
    <TooltipTrigger delay={500} closeDelay={100}>
      {children}
      <Tooltip className="tip" offset={8}>
        <OverlayArrow className="tip-arrow">
          <svg width={10} height={6} viewBox="0 0 10 6" aria-hidden="true">
            <path d="M0 0 L5 6 L10 0" />
          </svg>
        </OverlayArrow>
        {text}
      </Tooltip>
    </TooltipTrigger>
  )
}
