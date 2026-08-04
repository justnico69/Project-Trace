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
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp"
import { EyeIcon, EyeOffIcon } from "lucide-react"
import { loginAction } from "@/app/actions/auth"

const loginSchema = z.object({
  universityId: z.string().min(1, "University ID is required"),
  pin: z.string().regex(/^\d{6}$/, "PIN must be exactly 6 digits"),
})

type LoginFormValues = z.infer<typeof loginSchema>

export function LoginForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const router = useRouter()
  const [isLoading, setIsLoading] = React.useState(false)
  const [showPin, setShowPin] = React.useState(false)

  const form = useForm<LoginFormValues>({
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
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="universityId">University ID</FieldLabel>
                <Input
                  id="universityId"
                  type="text"
                  placeholder="e.g. 12345678"
                  {...form.register("universityId")}
                  disabled={isLoading}
                />
                {form.formState.errors.universityId && <FieldError>{form.formState.errors.universityId.message}</FieldError>}
              </Field>
              <Field>
                <div className="flex items-center">
                  <FieldLabel htmlFor="pin">PIN Code</FieldLabel>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex-1">
                    <InputOTP 
                      maxLength={6} 
                      value={form.watch('pin') || ''} 
                      onChange={(value) => form.setValue('pin', value, { shouldValidate: true })}
                      disabled={isLoading}
                    >
                      <InputOTPGroup className="w-full justify-between gap-1 sm:gap-2">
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
                {form.formState.errors.pin && <FieldError>{form.formState.errors.pin.message}</FieldError>}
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
