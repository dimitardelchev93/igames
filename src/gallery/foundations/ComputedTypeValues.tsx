'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'

const typeProperties = [
  ['font-family', 'family'],
  ['font-weight', 'weight'],
  ['font-size', 'size'],
  ['line-height', 'line height'],
  ['letter-spacing', 'tracking'],
  ['text-transform', 'case'],
] as const

type TypeValue = Readonly<{ label: string; value: string }>

/**
 * Shows a specimen and, below it, the values that the browser computed for
 * it. The values follow the window width, because some sizes are fluid.
 */
export function ComputedTypeValues({
  className,
  children,
}: {
  className?: string
  children: ReactNode
}) {
  const specimenRef = useRef<HTMLDivElement>(null)
  const [values, setValues] = useState<readonly TypeValue[]>([])

  useEffect(() => {
    const specimen = specimenRef.current?.firstElementChild
    if (!specimen) {
      return
    }
    const readValues = () => {
      const style = getComputedStyle(specimen)
      setValues(
        typeProperties.map(([property, label]) => ({
          label,
          value: style.getPropertyValue(property),
        })),
      )
    }
    readValues()
    const observer = new ResizeObserver(readValues)
    observer.observe(specimen)
    return () => observer.disconnect()
  }, [])

  return (
    <>
      <div ref={specimenRef}>{children}</div>
      <dl className={className}>
        {values.map(({ label, value }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </>
  )
}
