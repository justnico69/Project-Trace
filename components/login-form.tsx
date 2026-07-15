'use client';

import * as React from "react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldError,
  FieldDescription,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { loginAction } from "@/app/actions/auth"

const loginSchema = z.object({
  universityId: z.string().min(1, "University ID is required"),
  pin: z.string().regex(/^\d{4,6}$/, "PIN must be a 4 to 6 digit number"),
})

type LoginFormValues = z.infer<typeof loginSchema>

export function LoginForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const router = useRouter()
  const [isLoading, setIsLoading] = React.useState(false)

  const { register, handleSubmit, formState: { errors } } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      universityId: "",
      pin: "",
    }
  })

  async function onSubmit(values: LoginFormValues) {
    setIsLoading(true)
    try {
      const res = await loginAction(values)
      if (res.success) {
        toast.success("Login successful!")
        if (res.role === "STUDENT") {
          router.push("/student")
        } else if (res.role === "SUPER_ADMIN") {
          router.push("/admin")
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

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card className="border border-slate-200 shadow-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-semibold tracking-tight">Login to TRACE</CardTitle>
          <CardDescription className="text-sm text-muted-foreground">
            Enter your University ID and security PIN below
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)}>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="universityId">University ID</FieldLabel>
                <Input
                  id="universityId"
                  type="text"
                  placeholder="e.g. 12345678"
                  {...register("universityId")}
                  disabled={isLoading}
                />
                {errors.universityId && <FieldError>{errors.universityId.message}</FieldError>}
              </Field>
              <Field>
                <div className="flex items-center">
                  <FieldLabel htmlFor="pin">PIN Code</FieldLabel>
                </div>
                <Input 
                  id="pin" 
                  type="password" 
                  placeholder="4 to 6 digit PIN" 
                  maxLength={6}
                  {...register("pin")}
                  disabled={isLoading}
                />
                {errors.pin && <FieldError>{errors.pin.message}</FieldError>}
              </Field>
              <Field className="mt-2">
                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? "Authenticating..." : "Sign In"}
                </Button>
                <FieldDescription className="text-center text-xs mt-4">
                  Don&apos;t have an account? <a href="/signup" className="underline hover:text-primary">Sign up</a>
                </FieldDescription>
              </Field>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
