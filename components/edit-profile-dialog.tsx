'use client'

import * as React from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Field, FieldGroup, FieldLabel, FieldError, FieldDescription } from '@/components/ui/field'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { KeyRoundIcon, UserIcon, ShieldAlertIcon, CheckCircle2Icon, EyeIcon, EyeOffIcon, InfoIcon, XCircleIcon } from 'lucide-react'
import { changePinAction } from '@/app/actions/user'
import { toast } from 'sonner'

interface EditProfileDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  user: {
    name: string
    email?: string | null
    universityId?: string
    role?: string
  }
}

export function EditProfileDialog({ open, onOpenChange, user }: EditProfileDialogProps) {
  const [currentPin, setCurrentPin] = React.useState('')
  const [newPin, setNewPin] = React.useState('')
  const [confirmPin, setConfirmPin] = React.useState('')
  const [showCurrentPin, setShowCurrentPin] = React.useState(false)
  const [showNewPin, setShowNewPin] = React.useState(false)
  const [showConfirmPin, setShowConfirmPin] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null)

  const initials = user.name
    ? user.name
        .split(' ')
        .filter(Boolean)
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : 'U'

  const isMismatch = Boolean(confirmPin && newPin && confirmPin !== newPin)
  const isMatch = Boolean(confirmPin && newPin && confirmPin === newPin && newPin.length === 6)
  const isNewPinIncomplete = Boolean(newPin && newPin.length > 0 && newPin.length < 6)

  function handleReset() {
    setCurrentPin('')
    setNewPin('')
    setConfirmPin('')
    setShowCurrentPin(false)
    setShowNewPin(false)
    setShowConfirmPin(false)
    setErrorMsg(null)
    setIsSubmitting(false)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrorMsg(null)

    if (!currentPin) {
      setErrorMsg('Please enter your current PIN.')
      return
    }
    if (!/^\d{6}$/.test(newPin)) {
      setErrorMsg('New PIN must be exactly 6 digits (numbers only).')
      return
    }
    if (newPin !== confirmPin) {
      setErrorMsg('New PIN and confirmation PIN do not match.')
      return
    }

    setIsSubmitting(true)
    try {
      const res = await changePinAction({
        currentPin,
        newPin,
        confirmPin,
      })

      if (res.success) {
        toast.success('Your security PIN has been updated successfully!')
        handleReset()
        onOpenChange(false)
      } else {
        setErrorMsg(res.error || 'Failed to update PIN.')
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'An unexpected error occurred.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(val) => {
        if (!val) handleReset()
        onOpenChange(val)
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl font-semibold">
            <UserIcon className="size-5 text-primary" />
            User Profile & Security
          </DialogTitle>
          <DialogDescription>
            View your registered academic identity and manage your login security PIN.
          </DialogDescription>
        </DialogHeader>

        {/* User Card Profile Summary */}
        <div className="bg-muted/40 rounded-xl p-4 border border-border/60 flex items-center gap-3.5">
          <Avatar className="size-12 rounded-full ring-2 ring-primary/20">
            <AvatarFallback className="bg-primary/10 text-primary font-bold text-base">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h4 className="font-semibold text-sm text-foreground truncate">{user.name}</h4>
              {user.role && (
                <Badge variant="outline" className="text-[10px] px-1.5 py-0 uppercase tracking-wider font-semibold">
                  {user.role}
                </Badge>
              )}
            </div>
            {user.universityId && (
              <p className="text-xs text-muted-foreground font-mono mt-0.5">
                ID: {user.universityId}
              </p>
            )}
            {user.email && (
              <p className="text-xs text-muted-foreground truncate">
                {user.email}
              </p>
            )}
          </div>
        </div>

        {/* Admin Request Notice */}
        <div className="bg-blue-50/70 dark:bg-blue-950/20 border border-blue-200/60 dark:border-blue-900/30 rounded-lg p-3 flex items-start gap-2.5 text-xs text-blue-900 dark:text-blue-300">
          <InfoIcon className="size-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
          <span>
            Official names and email accounts are managed by university administration. To request corrections, please contact your instructor.
          </span>
        </div>

        {/* PIN Change Form */}
        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          <div className="border-t pt-3">
            <h5 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5 mb-3">
              <KeyRoundIcon className="size-3.5" />
              Change Login PIN
            </h5>

            <FieldGroup className="space-y-3">
              <Field>
                <FieldLabel htmlFor="currentPin" className="text-xs">Current PIN</FieldLabel>
                <div className="relative">
                  <Input
                    id="currentPin"
                    type={showCurrentPin ? 'text' : 'password'}
                    placeholder="Enter current PIN"
                    value={currentPin}
                    onChange={(e) => setCurrentPin(e.target.value)}
                    maxLength={6}
                    disabled={isSubmitting}
                    className="pr-10 text-sm font-mono tracking-widest"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3 text-muted-foreground hover:bg-transparent"
                    onClick={() => setShowCurrentPin(!showCurrentPin)}
                    aria-label={showCurrentPin ? 'Hide current PIN' : 'Show current PIN'}
                  >
                    {showCurrentPin ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}
                  </Button>
                </div>
              </Field>

              <Field>
                <div className="flex items-center justify-between">
                  <FieldLabel htmlFor="newPin" className="text-xs">New 6-Digit PIN</FieldLabel>
                  {isNewPinIncomplete && (
                    <span className="text-[11px] text-muted-foreground font-mono">
                      {newPin.length}/6 digits
                    </span>
                  )}
                </div>
                <div className="relative">
                  <Input
                    id="newPin"
                    type={showNewPin ? 'text' : 'password'}
                    placeholder="6 digits (e.g. 123456)"
                    value={newPin}
                    onChange={(e) => {
                      setNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))
                      setErrorMsg(null)
                    }}
                    maxLength={6}
                    disabled={isSubmitting}
                    className="pr-10 text-sm font-mono tracking-widest"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3 text-muted-foreground hover:bg-transparent"
                    onClick={() => setShowNewPin(!showNewPin)}
                    aria-label={showNewPin ? 'Hide new PIN' : 'Show new PIN'}
                  >
                    {showNewPin ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}
                  </Button>
                </div>
              </Field>

              <Field>
                <FieldLabel htmlFor="confirmPin" className="text-xs">Confirm New PIN</FieldLabel>
                <div className="relative">
                  <Input
                    id="confirmPin"
                    type={showConfirmPin ? 'text' : 'password'}
                    placeholder="Re-enter 6 digits"
                    value={confirmPin}
                    onChange={(e) => {
                      setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 6))
                      setErrorMsg(null)
                    }}
                    maxLength={6}
                    disabled={isSubmitting}
                    className={`pr-10 text-sm font-mono tracking-widest transition-colors ${
                      isMismatch
                        ? 'border-destructive focus-visible:ring-destructive/30 focus-visible:border-destructive text-destructive'
                        : isMatch
                        ? 'border-green-500/80 focus-visible:ring-green-500/30 focus-visible:border-green-500'
                        : ''
                    }`}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3 text-muted-foreground hover:bg-transparent"
                    onClick={() => setShowConfirmPin(!showConfirmPin)}
                    aria-label={showConfirmPin ? 'Hide confirm PIN' : 'Show confirm PIN'}
                  >
                    {showConfirmPin ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}
                  </Button>
                </div>

                {/* Inline Error / Match Indication */}
                {isMismatch && (
                  <p className="text-xs text-destructive flex items-center gap-1.5 mt-1.5 font-medium animate-in fade-in-50 duration-200">
                    <XCircleIcon className="size-3.5 shrink-0" />
                    New PIN and confirmation PIN do not match.
                  </p>
                )}
                {isMatch && (
                  <p className="text-xs text-green-600 dark:text-green-400 flex items-center gap-1.5 mt-1.5 font-medium animate-in fade-in-50 duration-200">
                    <CheckCircle2Icon className="size-3.5 shrink-0" />
                    PINs match.
                  </p>
                )}
              </Field>

              {errorMsg && (
                <div className="bg-destructive/10 text-destructive text-xs p-2.5 rounded-md flex items-center gap-2">
                  <ShieldAlertIcon className="size-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}
            </FieldGroup>
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isSubmitting || !currentPin || newPin.length !== 6 || newPin !== confirmPin}
            >
              {isSubmitting ? 'Updating PIN...' : 'Update PIN'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
