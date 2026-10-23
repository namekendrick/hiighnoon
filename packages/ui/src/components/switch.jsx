"use client";

import { Switch as SwitchPrimitive } from "radix-ui";

import { cn } from "@workspace/ui/lib/utils";

function Switch({ className, size = "default", ...props }) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      data-size={size}
      className={cn(
        "peer data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=unchecked]:border-fg-2 focus-visible:focus-ring group/switch rounded-pill relative inline-flex shrink-0 items-center border-2 transition-colors outline-none disabled:cursor-not-allowed disabled:opacity-50 data-[size=default]:h-[28px] data-[size=default]:w-[48px] data-[size=sm]:h-[20px] data-[size=sm]:w-[34px]",
        // Stretches the default hit area to 44px tall. The pseudo-element is
        // placed from the padding box, inside the 2px border.
        "after:absolute after:-inset-x-[6px] after:-inset-y-[10px]",
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={cn(
          "data-[state=checked]:bg-primary-foreground data-[state=unchecked]:bg-fg-2 rounded-pill pointer-events-none block transition-[translate,background-color] group-data-[size=default]/switch:ml-[3px] group-data-[size=default]/switch:size-[18px] group-data-[size=sm]/switch:ml-[2px] group-data-[size=sm]/switch:size-[12px] group-data-[size=default]/switch:data-[state=checked]:translate-x-[20px] group-data-[size=sm]/switch:data-[state=checked]:translate-x-[14px]",
        )}
      />
    </SwitchPrimitive.Root>
  );
}

export { Switch };
