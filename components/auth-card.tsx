'use client';

import * as React from "react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "./ui/form"
import { Input } from "./ui/input"
import { Button } from "./ui/button"
import { loginAction, registerAction } from "../app/actions/auth"

const loginSchema = z.object({
  universityId: z.string().min(1, "University ID is required"),
  pin: z.string().regex(/^\d{4,6}$/, "PIN must be a 4 to 6 digit number"),
})

const registerFormSchema = z.object({
  universityId: z.string().min(1, "University ID is required"),
  name: z.string().min(1, "Full name is required"),
  section: z.string().min(1, "Section is required"),
  pin: z.string().regex(/^\d{4,6}$/, "PIN must be a 4 to 6 digit number"),
})

interface AuthCardProps {
  defaultTab: "login" | "register"
}

export function AuthCard({ defaultTab }: AuthCardProps) {
  const router = useRouter()
  const [activeTab, setActiveTab] = React.useState<string>(defaultTab)
  const [isLoading, setIsLoading] = React.useState(false)

  const loginForm = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      universityId: "",
      pin: "",
    },
  })

  const registerForm = useForm<z.infer<typeof registerFormSchema>>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: {
      universityId: "",
      name: "",
      section: "",
      pin: "",
    },
  })

  async function onLoginSubmit(values: z.infer<typeof loginSchema>) {
    setIsLoading(true)
    try {
      const res = await loginAction(values)
      if (res.success) {
        toast.success("Login successful!")
        if (res.role === "STUDENT") {
          router.push("/student")
        } else {
          router.push("/instructor")
        }
      } else {
        toast.error(res.error || "Login failed")
      }
    } catch (error) {
      toast.error("An unexpected error occurred during login.")
    } finally {
      setIsLoading(false)
    }
  }

  async function onRegisterSubmit(values: z.infer<typeof registerFormSchema>) {
    setIsLoading(true)
    try {
      const res = await registerAction({
        universityId: values.universityId,
        name: values.name,
        pin: values.pin,
      })
      if (res.success) {
        if (res.autoApproved) {
          toast.success("Registration auto-approved! Redirecting...")
          if (res.role === "STUDENT") {
            router.push("/student")
          } else {
            router.push("/instructor")
          }
        } else {
          toast.success("Registration submitted! Pending instructor approval.")
          registerForm.reset()
        }
      } else {
        toast.error(res.error || "Registration failed")
      }
    } catch (error) {
      toast.error("An unexpected error occurred during registration.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card className="w-full max-w-[450px] shadow-lg border border-slate-200">
      <CardHeader className="space-y-1">
        <CardTitle className="text-2xl font-semibold tracking-tight text-center">TRACE Portal</CardTitle>
        <CardDescription className="text-sm text-muted-foreground text-center">
          AI-Resistant Programming Assessment Portal
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="login">Login</TabsTrigger>
            <TabsTrigger value="register">Register</TabsTrigger>
          </TabsList>
          
          <TabsContent value="login">
            <Form {...loginForm}>
              <form onSubmit={loginForm.handleSubmit(onLoginSubmit)} className="space-y-4">
                <FormField
                  control={loginForm.control}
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
                  control={loginForm.control}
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
                  {isLoading ? "Authenticating..." : "Sign In"}
                </Button>
              </form>
            </Form>
          </TabsContent>
          
          <TabsContent value="register">
            <Form {...registerForm}>
              <form onSubmit={registerForm.handleSubmit(onRegisterSubmit)} className="space-y-4">
                <FormField
                  control={registerForm.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Full Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Jane Doe" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={registerForm.control}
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
                  control={registerForm.control}
                  name="section"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Section</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. CS-101-A" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={registerForm.control}
                  name="pin"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>PIN</FormLabel>
                      <FormControl>
                        <Input type="password" placeholder="4 to 6 digits" maxLength={6} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <Button type="submit" className="w-full mt-2" disabled={isLoading}>
                  {isLoading ? "Submitting..." : "Create Account"}
                </Button>
              </form>
            </Form>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}
