'use client'

import * as React from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs'
import { useAuthCard } from './auth-card/hooks/useAuthCard'
import { LoginForm } from './auth-card/components/LoginForm'
import { RegisterForm } from './auth-card/components/RegisterForm'

interface AuthCardProps {
  defaultTab: 'login' | 'register'
  sections: Array<{ id: string; name: string }>
}

export function AuthCard({ defaultTab, sections }: AuthCardProps) {
  const {
    activeTab,
    setActiveTab,
    isLoading,
    loginForm,
    registerForm,
    onLoginSubmit,
    onRegisterSubmit,
  } = useAuthCard(defaultTab)

  return (
    <Card className="w-full max-w-[450px] shadow-lg border border-slate-200">
      <CardHeader className="space-y-1">
        <div className="flex justify-center mb-2">
          <img src="/logo.png" alt="TRACE Logo" className="h-12 w-auto object-contain" />
        </div>
        <CardTitle className="text-2xl font-semibold tracking-tight text-center">TRACE Portal</CardTitle>
        <CardDescription className="text-center">
          Access your courses and live learning session trackers.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="login">Sign In</TabsTrigger>
            <TabsTrigger value="register">Register</TabsTrigger>
          </TabsList>
          
          <TabsContent value="login">
            <LoginForm 
              form={loginForm}
              onSubmit={onLoginSubmit}
              isLoading={isLoading}
            />
          </TabsContent>
          
          <TabsContent value="register">
            <RegisterForm 
              form={registerForm}
              sections={sections}
              onSubmit={onRegisterSubmit}
              isLoading={isLoading}
            />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}
