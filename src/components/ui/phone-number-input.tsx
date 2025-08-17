
import * as React from "react"

import { cn } from "@/lib/utils"
import { Input } from "./input"

const PhoneNumberInput = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, ...props }, ref) => {
    return (
        <div className={cn("flex items-center h-10 w-full rounded-md border border-input bg-background text-base ring-offset-background focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 md:text-sm", className)}>
            <div className="flex items-center pl-3 pr-2 text-sm text-muted-foreground">
                <span>+91</span>
                <div className="h-4 w-px bg-input mx-2" />
            </div>
            <Input
                type="tel"
                className="border-0 h-auto p-0 focus-visible:ring-0 focus-visible:ring-offset-0"
                maxLength={10}
                ref={ref}
                {...props}
            />
        </div>
    )
  }
)
PhoneNumberInput.displayName = "PhoneNumberInput"

export { PhoneNumberInput }
