import React from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { registerAction } from '@/app/actions/auth'

export const signupSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  middleInitial: z.string().max(1, 'Max 1 character').optional(),
  lastName: z.string().min(1, 'Last name is required'),
  suffix: z.string().optional(),
  email: z.string().email('Invalid email address'),
  universityId: z.string().min(1, 'University ID is required'),
  sectionId: z.string().min(1, 'Section selection is required'),
  pin: z.string().regex(/^\d{4,6}$/, 'PIN must be a 4 to 6 digit number'),
  confirmPin: z.string().min(1, 'Please confirm your PIN'),
}).refine((data) => data.pin === data.confirmPin, {
  message: 'PINs do not match',
  path: ['confirmPin'],
})

export type SignupFormValues = z.infer<typeof signupSchema>

export function useSignupForm() {
  const router = useRouter()
  const [isLoading, setIsLoading] = React.useState(false)

  const form = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      firstName: '',
      middleInitial: '',
      lastName: '',
      suffix: '',
      email: '',
      universityId: '',
      sectionId: '',
      pin: '',
      confirmPin: '',
    },
  })

  async function onSubmit(values: SignupFormValues) {
    setIsLoading(true)
    try {
      const res = await registerAction({
        universityId: values.universityId,
        firstName: values.firstName,
        middleInitial: values.middleInitial,
        lastName: values.lastName,
        suffix: values.suffix,
        email: values.email,
        pin: values.pin,
        sectionId: values.sectionId,
      })
      if (res.success) {
        if (res.autoApproved) {
          toast.success('Registration auto-approved! Redirecting...')
          if (res.role === 'STUDENT') {
            router.push('/student')
          } else {
            router.push('/instructor')
          }
        } else {
          toast.success('Registration submitted! Pending instructor approval.')
          form.reset()
        }
      } else {
        toast.error(res.error || 'Registration failed')
      }
    } catch (error) {
      toast.error('An unexpected error occurred during registration.')
    } finally {
      setIsLoading(false)
    }
  }

  return {
    form,
    isLoading,
    onSubmit,
  }
}
