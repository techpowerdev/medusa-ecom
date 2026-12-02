"use client"

import { Button } from "@/components/button"
import React, { type ComponentProps } from "react"
import { useFormStatus } from "react-dom"

export function SubmitButton({
  children,
  variant,
  className,
  disabled,
  isLoading,
  "data-testid": dataTestId,
}: {
  children: React.ReactNode
  variant?: ComponentProps<typeof Button>["variant"]
  className?: string
  disabled?: boolean
  /** AF-22: pending จากภายนอก (`isPending` ของ useActionForm) เมื่อฟอร์มส่งผ่าน onSubmit ไม่ใช่ `<form action>` — ใช้แทน useFormStatus
   * เพื่อผูกกับสถานะของ action โดยตรง (useFormStatus เห็น submit แบบนี้ได้ แต่ขึ้นกับกลไก host transition ของ React DOM) */
  isLoading?: boolean
  "data-testid"?: string
}) {
  const { pending } = useFormStatus()

  return (
    <Button
      className={className}
      type="submit"
      isLoading={isLoading ?? pending}
      disabled={disabled}
      variant={variant}
      data-testid={dataTestId}
    >
      {children}
    </Button>
  )
}
