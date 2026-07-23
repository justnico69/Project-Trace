'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { useSignupForm } from './signup/hooks/useSignupForm'
import { SignupFieldsGroup } from './signup/components/SignupFieldsGroup'

interface SignupFormProps extends React.ComponentProps<'div'> {
  sections: Array<{ id: string; name: string }>
}

export function SignupForm({
  className,
  sections = [],
  ...props
}: SignupFormProps) {
  const { form, isLoading, onSubmit } = useSignupForm()

  return (
    <div className={cn('flex flex-col gap-6', className)} {...props}>
      <Card className="border border-slate-200 shadow-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-semibold tracking-tight">Create your account</CardTitle>
          <CardDescription className="text-sm text-muted-foreground">
            Enter your details below to register
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SignupFieldsGroup 
            form={form}
            sections={sections}
            onSubmit={onSubmit}
            isLoading={isLoading}
          />
        </CardContent>
      </Card>
    </div>
  )
}
