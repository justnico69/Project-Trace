import React from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { loginAction, registerAction } from '@/app/actions/auth'

export const loginSchema = z.object({
  universityId: z.string().min(1, 'University ID is required'),
  pin: z.string().regex(/^\d{4,6}$/, 'PIN must be a 4 to 6 digit number'),
})

export const registerFormSchema = z.object({
  universityId: z.string().min(1, 'University ID is required'),
  firstName: z.string().min(1, 'First name is required'),
  middleInitial: z.string().max(1, 'M.I. must be a single letter').optional(),
  lastName: z.string().min(1, 'Last name is required'),
  suffix: z.string().optional(),
  email: z.string().email('Invalid email address'),
  sectionId: z.string().min(1, 'Section selection is required'),
  pin: z.string().regex(/^\d{4,6}$/, 'PIN must be a 4 to 6 digit number'),
})

export function useAuthCard(defaultTab: 'login' | 'register') {
  const router = useRouter()
  const [activeTab, setActiveTab] = React.useState<string>(defaultTab)
  const [isLoading, setIsLoading] = React.useState(false)

  const loginForm = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      universityId: '',
      pin: '',
    },
  })

  const registerForm = useForm<z.infer<typeof registerFormSchema>>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: {
      universityId: '',
      firstName: '',
      middleInitial: '',
      lastName: '',
      suffix: '',
      email: '',
      sectionId: '',
      pin: '',
    },
  })

  async function onLoginSubmit(values: z.infer<typeof loginSchema>) {
    setIsLoading(true)
    try {
      const res = await loginAction(values)
      if (res.success) {
        toast.success('Login successful!')
        if (res.role === 'STUDENT') {
          router.push('/student')
        } else {
          router.push('/instructor')
        }
      } else {
        toast.error(res.error || 'Login failed')
      }
    } catch (error) {
      toast.error('An unexpected error occurred during login.')
    } finally {
      setIsLoading(false)
    }
  }

  async function onRegisterSubmit(values: z.infer<typeof registerFormSchema>) {
    setIsLoading(true)
    try {
      const res = await registerAction({
        universityId: values.universityId,
        firstName: values.firstName,
        middleInitial: values.middleInitial || undefined,
        lastName: values.lastName,
        suffix: values.suffix || undefined,
        email: values.email,
        sectionId: values.sectionId,
        pin: values.pin,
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
          registerForm.reset()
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
    activeTab,
    setActiveTab,
    isLoading,
    loginForm,
    registerForm,
    onLoginSubmit,
    onRegisterSubmit,
  }
}
