import * as React from 'react'
import { cn } from '#/lib/utils'

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: React.ReactNode
  description?: React.ReactNode
  errorMessage?: React.ReactNode
  isInvalid?: boolean
  isRequired?: boolean
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      label,
      description,
      errorMessage,
      isInvalid,
      isRequired,
      id,
      ...props
    },
    ref,
  ) => {
    const generatedId = React.useId()
    const inputId = id || generatedId

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-sm font-medium text-ink"
          >
            {label}
            {isRequired && <span className="text-red-500 ml-1">*</span>}
          </label>
        )}
        <input
          id={inputId}
          ref={ref}
          className={cn(
            'flex h-10 w-full rounded-md border border-rule bg-sheet px-3 py-2 text-sm file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-graphite/70 focus-visible:border-ink disabled:cursor-not-allowed disabled:opacity-50',
            isInvalid && 'border-red-500 focus-visible:ring-red-500',
            className,
          )}
          {...props}
        />
        {description && <p className="text-xs text-graphite">{description}</p>}
        {errorMessage && <p className="text-xs text-red-600">{errorMessage}</p>}
      </div>
    )
  },
)
Input.displayName = 'Input'

export type CustomInputProps = InputProps
