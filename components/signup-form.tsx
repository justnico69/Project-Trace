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
import { registerAction } from "@/app/actions/auth"

const signupSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  middleInitial: z.string().max(1, "Max 1 character").optional(),
  lastName: z.string().min(1, "Last name is required"),
  suffix: z.string().optional(),
  email: z.string().email("Invalid email address"),
  universityId: z.string().min(1, "University ID is required"),
  sectionId: z.string().min(1, "Section selection is required"),
  pin: z.string().regex(/^\d{4,6}$/, "PIN must be a 4 to 6 digit number"),
  confirmPin: z.string().min(1, "Please confirm your PIN"),
}).refine((data) => data.pin === data.confirmPin, {
  message: "PINs do not match",
  path: ["confirmPin"],
})

type SignupFormValues = z.infer<typeof signupSchema>

interface SignupFormProps extends React.ComponentProps<"div"> {
  sections: Array<{ id: string; name: string }>
}

export function SignupForm({
  className,
  sections = [],
  ...props
}: SignupFormProps) {
  const router = useRouter()
  const [isLoading, setIsLoading] = React.useState(false)

  const { register, handleSubmit, reset, formState: { errors } } = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      firstName: "",
      middleInitial: "",
      lastName: "",
      suffix: "",
      email: "",
      universityId: "",
      sectionId: "",
      pin: "",
      confirmPin: "",
    }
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
          toast.success("Registration auto-approved! Redirecting...")
          if (res.role === "STUDENT") {
            router.push("/student")
          } else {
            router.push("/instructor")
          }
        } else {
          toast.success("Registration submitted! Pending instructor approval.")
          reset()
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
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card className="border border-slate-200 shadow-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-semibold tracking-tight">Create your account</CardTitle>
          <CardDescription className="text-sm text-muted-foreground">
            Enter your details below to register
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)}>
            <FieldGroup>
              <Field className="grid grid-cols-[2fr_1fr] gap-4">
                <Field>
                  <FieldLabel htmlFor="firstName">First Name</FieldLabel>
                  <Input
                    id="firstName"
                    type="text"
                    placeholder="First Name"
                    {...register("firstName")}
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
                    {...register("middleInitial")}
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
                    {...register("lastName")}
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
                    {...register("suffix")}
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
                  {...register("email")}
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
                  {...register("universityId")}
                  disabled={isLoading}
                />
                {errors.universityId && <FieldError>{errors.universityId.message}</FieldError>}
              </Field>

              <Field>
                <FieldLabel htmlFor="sectionId">Section</FieldLabel>
                <select
                  id="sectionId"
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 dark:bg-slate-900"
                  {...register("sectionId")}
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
                <Field className="grid grid-cols-2 gap-4">
                  <Field>
                    <FieldLabel htmlFor="pin">PIN</FieldLabel>
                    <Input 
                      id="pin" 
                      type="password" 
                      placeholder="4-6 digits"
                      maxLength={6}
                      {...register("pin")} 
                      disabled={isLoading}
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="confirmPin">Confirm PIN</FieldLabel>
                    <Input 
                      id="confirmPin" 
                      type="password" 
                      placeholder="Repeat PIN"
                      maxLength={6}
                      {...register("confirmPin")} 
                      disabled={isLoading}
                    />
                  </Field>
                </Field>
                {errors.pin && <FieldError>{errors.pin.message}</FieldError>}
                {errors.confirmPin && <FieldError>{errors.confirmPin.message}</FieldError>}
                <FieldDescription className="text-xs">
                  Your security PIN code must be exactly 4 to 6 digits.
                </FieldDescription>
              </Field>
              
              <Field className="mt-2">
                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? "Registering..." : "Create Account"}
                </Button>
                <FieldDescription className="text-center text-xs mt-4">
                  Already have an account? <a href="/login" className="underline hover:text-primary">Sign in</a>
                </FieldDescription>
              </Field>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
