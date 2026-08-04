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
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp'
import { EyeIcon, EyeOffIcon } from 'lucide-react'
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
  const [showPin, setShowPin] = React.useState(false)
  const [showConfirmPin, setShowConfirmPin] = React.useState(false)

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
          <Field className="flex flex-col gap-4">
            <Field>
              <div className="flex items-center justify-between mb-2">
                <FieldLabel htmlFor="pin" className="mb-0">PIN</FieldLabel>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1">
                  <InputOTP 
                    maxLength={6} 
                    value={form.watch('pin') || ''} 
                    onChange={(value) => form.setValue('pin', value, { shouldValidate: true })}
                    disabled={isLoading}
                  >
                    <InputOTPGroup className="w-full justify-between gap-1">
                      <InputOTPSlot index={0} isSecure={!showPin} />
                      <InputOTPSlot index={1} isSecure={!showPin} />
                      <InputOTPSlot index={2} isSecure={!showPin} />
                      <InputOTPSlot index={3} isSecure={!showPin} />
                      <InputOTPSlot index={4} isSecure={!showPin} />
                      <InputOTPSlot index={5} isSecure={!showPin} />
                    </InputOTPGroup>
                  </InputOTP>
                </div>
                {form.watch('pin')?.length > 0 && (
                  <Button 
                    type="button" 
                    variant="ghost" 
                    size="icon" 
                    className="shrink-0 text-muted-foreground hover:bg-transparent hover:text-foreground"
                    onClick={() => setShowPin(!showPin)}
                    title={showPin ? "Hide PIN" : "Show PIN"}
                  >
                    {showPin ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}
                  </Button>
                )}
              </div>
              {errors.pin && <FieldError>{errors.pin.message}</FieldError>}
            </Field>
            <Field>
              <div className="flex items-center justify-between mb-2">
                <FieldLabel htmlFor="confirmPin" className="mb-0">Confirm PIN</FieldLabel>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1">
                  <InputOTP 
                    maxLength={6} 
                    value={form.watch('confirmPin') || ''} 
                    onChange={(value) => form.setValue('confirmPin', value, { shouldValidate: true })}
                    disabled={isLoading}
                  >
                    <InputOTPGroup className="w-full justify-between gap-1">
                      <InputOTPSlot index={0} isSecure={!showConfirmPin} />
                      <InputOTPSlot index={1} isSecure={!showConfirmPin} />
                      <InputOTPSlot index={2} isSecure={!showConfirmPin} />
                      <InputOTPSlot index={3} isSecure={!showConfirmPin} />
                      <InputOTPSlot index={4} isSecure={!showConfirmPin} />
                      <InputOTPSlot index={5} isSecure={!showConfirmPin} />
                    </InputOTPGroup>
                  </InputOTP>
                </div>
                {form.watch('confirmPin')?.length > 0 && (
                  <Button 
                    type="button" 
                    variant="ghost" 
                    size="icon" 
                    className="shrink-0 text-muted-foreground hover:bg-transparent hover:text-foreground"
                    onClick={() => setShowConfirmPin(!showConfirmPin)}
                    title={showConfirmPin ? "Hide PIN" : "Show PIN"}
                  >
                    {showConfirmPin ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}
                  </Button>
                )}
              </div>
              {errors.confirmPin && <FieldError>{errors.confirmPin.message}</FieldError>}
            </Field>
          </Field>
          <FieldDescription className="text-xs">
            Your security PIN code must be exactly 6 digits.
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
