import { Button, type ButtonProps } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useTrade, type Perm } from "@/lib/store";

export function RoleButton({ permission, disabled, ...props }: ButtonProps & { permission: Perm }) {
  const s = useTrade();
  if (s.can(permission)) return <Button {...props} disabled={disabled} />;
  return <TooltipProvider delayDuration={150}><Tooltip><TooltipTrigger asChild>
    <span tabIndex={0} className={props.className} aria-label={s.permissionHint(permission)}>
      <Button {...props} disabled />
    </span>
  </TooltipTrigger><TooltipContent>{s.permissionHint(permission)}</TooltipContent></Tooltip></TooltipProvider>;
}