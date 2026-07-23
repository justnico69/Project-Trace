import React from 'react'
import { UseFormReturn } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldError,
  FieldDescription,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { SignupFormValues } from '../hooks/useSignupForm'

interface SignupFieldsGroupProps {
  form: UseFormReturn<SignupFormValues>
  sections: Array<{ id: string; name: string }>
  onSubmit: (values: SignupFormValues) => void
  isLoading: boolean
}

export function SignupFieldsGroup({
  form,
  sections,
  onSubmit,
  isLoading
}: SignupFieldsGroupProps) {
  const { register, handleSubmit, formState: { errors } } = form

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <FieldGroup>
        <Field className="grid grid-cols-[2fr_1fr] gap-4">
          <Field>
            <FieldLabel htmlFor="firstName">First Name</FieldLabel>
            <Input
              id="firstName"
              type="text"
              placeholder="First Name"
              {...register('firstName')}
              disabled={isLoading}
            />
            {errors.firstName && <FieldError>{errors.firstName.message}</FieldError>}
          </Field>
          <Field>
            <FieldLabel htmlFor="middleInitial">Middle Initial</FieldLabel>
            <Input
              id="middleInitial"
              type="text"
              placeholder="M.I. (Optional)"
              maxLength={1}
              {...register('middleInitial')}
              disabled={isLoading}
            />
            {errors.middleInitial && <FieldError>{errors.middleInitial.message}</FieldError>}
          </Field>
        </Field>

        <Field className="grid grid-cols-[2fr_1fr] gap-4">
          <Field>
            <FieldLabel htmlFor="lastName">Last Name</FieldLabel>
            <Input
              id="lastName"
              type="text"
              placeholder="Last Name"
              {...register('lastName')}
              disabled={isLoading}
            />
            {errors.lastName && <FieldError>{errors.lastName.message}</FieldError>}
          </Field>
          <Field>
            <FieldLabel htmlFor="suffix">Suffix</FieldLabel>
            <Input
              id="suffix"
              type="text"
              placeholder="Jr., Sr. (Optional)"
              {...register('suffix')}
              disabled={isLoading}
            />
          </Field>
        </Field>

        <Field>
          <FieldLabel htmlFor="email">Email Address</FieldLabel>
          <Input
            id="email"
            type="email"
            placeholder="name@example.com"
            {...register('email')}
            disabled={isLoading}
          />
          {errors.email && <FieldError>{errors.email.message}</FieldError>}
        </Field>

        <Field>
          <FieldLabel htmlFor="universityId">University ID</FieldLabel>
          <Input
            id="universityId"
            type="text"
            placeholder="e.g. 12345678"
            {...register('universityId')}
            disabled={isLoading}
          />
          {errors.universityId && <FieldError>{errors.universityId.message}</FieldError>}
        </Field>

        <Field>
          <FieldLabel htmlFor="sectionId">Section</FieldLabel>
          <select
            id="sectionId"
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 dark:bg-slate-900"
            {...register('sectionId')}
            disabled={isLoading}
            defaultValue=""
          >
            <option value="" disabled>Select your section...</option>
            {sections.map((sec) => (
              <option key={sec.id} value={sec.id}>
                {sec.name}
              </option>
            ))}
            {sections.length === 0 && (
              <option value="" disabled>No active sections available</option>
            )}
          </select>
          {errors.sectionId && <FieldError>{errors.sectionId.message}</FieldError>}
        </Field>

        <Field>
          <Field className="grid grid-cols-2 gap-4">
            <Field>
              <FieldLabel htmlFor="pin">PIN</FieldLabel>
              <Input 
                id="pin" 
                type="password" 
                placeholder="4-6 digits"
                maxLength={6}
                {...register('pin')} 
                disabled={isLoading}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="confirmPin">Confirm PIN</FieldLabel>
              <Input 
                id="confirmPin" 
                type="password" 
                placeholder="Repeat PIN"
                maxLength={6}
                {...register('confirmPin')} 
                disabled={isLoading}
              />
            </Field>
          </Field>
          {errors.pin && <FieldError>{errors.pin.message}</FieldError>}
          {errors.confirmPin && <FieldError>{errors.confirmPin.message}</FieldError>}
          <FieldDescription className="text-xs">
            Your security PIN code must be exactly 4 to 6 digits.
          </FieldDescription>
        </Field>
        
        <Field className="mt-2">
          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? 'Registering...' : 'Create Account'}
          </Button>
          <FieldDescription className="text-center text-xs mt-4">
            Already have an account? <a href="/login" className="underline hover:text-primary">Sign in</a>
          </FieldDescription>
        </Field>
      </FieldGroup>
    </form>
  )
}
