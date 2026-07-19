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
  firstName: z.string().min(1, "First name is required"),
  middleInitial: z.string().max(1, "M.I. must be a single letter").optional(),
  lastName: z.string().min(1, "Last name is required"),
  suffix: z.string().optional(),
  email: z.string().email("Invalid email address"),
  sectionId: z.string().min(1, "Section selection is required"),
  pin: z.string().regex(/^\d{4,6}$/, "PIN must be a 4 to 6 digit number"),
})

interface AuthCardProps {
  defaultTab: "login" | "register"
  sections: Array<{ id: string; name: string }>
}

export function AuthCard({ defaultTab, sections }: AuthCardProps) {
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
      firstName: "",
      middleInitial: "",
      lastName: "",
      suffix: "",
      email: "",
      sectionId: "",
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
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={registerForm.control}
                    name="firstName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>First Name</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. Jane" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={registerForm.control}
                    name="lastName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Last Name</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. Doe" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={registerForm.control}
                    name="middleInitial"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>M.I. (Optional)</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. M" maxLength={1} {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={registerForm.control}
                    name="suffix"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Suffix (Optional)</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. Jr." {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={registerForm.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email Address</FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="e.g. jane.doe@university.edu" {...field} />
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
                  name="sectionId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Section</FormLabel>
                      <FormControl>
                        <select
                          className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 dark:bg-slate-900"
                          {...field}
                        >
                          <option value="" disabled>Select your section...</option>
                          {sections.map((sec) => (
                            <option key={sec.id} value={sec.id}>
                              {sec.name}
                            </option>
                          ))}
                        </select>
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
