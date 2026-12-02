"use client"

import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { EyeIcon, EyeOffIcon } from "lucide-react"
import React, { useState } from "react"

type PasswordInputProps = Omit<React.ComponentProps<typeof InputGroupInput>, "type"> & {
  "data-testid"?: string
}

// SFUI-26a (spec 09 กฎ 34, 104b; ADR-043 D2 ก): ช่องรหัสผ่านประกอบจาก ui/input-group + ปุ่มแสดง/ซ่อน (`<t>-toggle`)
// รับ props ของ `field` (Controller) ตรงๆ — ref เป็น prop ของ function component ใน React 19 จึงส่งถึง <input>
export default function PasswordInput({ "data-testid": testId, ...props }: PasswordInputProps) {
  const [showPassword, setShowPassword] = useState(false)

  return (
    <InputGroup>
      <InputGroupInput {...props} type={showPassword ? "text" : "password"} data-testid={testId} />
      <InputGroupAddon align="inline-end">
        <InputGroupButton
          size="icon-xs"
          aria-label={showPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
          aria-pressed={showPassword}
          onClick={() => setShowPassword(!showPassword)}
          data-testid={testId && `${testId}-toggle`}
        >
          {showPassword ? <EyeOffIcon /> : <EyeIcon />}
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  )
}
