import React from 'react'
import { UseFormReturn } from 'react-hook-form'
import { z } from 'zod'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { loginSchema } from '../hooks/useAuthCard'

interface LoginFormProps {
  form: UseFormReturn<z.infer<typeof loginSchema>>
  onSubmit: (values: z.infer<typeof loginSchema>) => void
  isLoading: boolean
}

export function LoginForm({ form, onSubmit, isLoading }: LoginFormProps) {
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="universityId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>University ID</FormLabel>
              <FormControl>
                <Input placeholder="e.g. 12345678" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={form.control}
          name="pin"
          render={({ field }) => (
            <FormItem>
              <FormLabel>PIN</FormLabel>
              <FormControl>
                <Input type="password" placeholder="4 to 6 digit security PIN" maxLength={6} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <Button type="submit" className="w-full mt-2" disabled={isLoading}>
          {isLoading ? 'Authenticating...' : 'Sign In'}
        </Button>
      </form>
    </Form>
  )
}
