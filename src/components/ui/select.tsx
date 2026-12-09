import * as React from 'react';
import * as SelectPrimitive from '@radix-ui/react-select';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '../../lib/utils';

const Select = SelectPrimitive.Root;
const SelectGroup = SelectPrimitive.Group;
const SelectValue = SelectPrimitive.Value;

const SelectTrigger = React.forwardRef<
  React.ComponentRef<typeof SelectPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Trigger> & {
    icon?: React.ReactNode;
  }
>(({ className, children, icon, ...props }, ref) => (
  <SelectPrimitive.Trigger
    ref={ref}
    className={cn(
      'group flex h-10.5 w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 text-left text-sm text-slate-950 transition-all hover:border-slate-300 hover:bg-white focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 data-[state=open]:border-[#2563EB] data-[state=open]:bg-white data-[state=open]:ring-2 data-[state=open]:ring-[#2563EB]/15 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-100 dark:hover:border-slate-700 dark:hover:bg-[#0E1629] dark:focus:border-sky-400 dark:focus:bg-[#0E1629] dark:focus:ring-sky-400/15 dark:data-[state=open]:border-sky-400 dark:data-[state=open]:bg-[#0E1629] dark:data-[state=open]:ring-sky-400/15 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50',
      className
    )}
    {...props}
  >
    <span className="flex min-w-0 items-center gap-2.5 truncate">
      {icon && (
        <span className="shrink-0 text-slate-400 transition-colors group-hover:text-slate-600 group-data-[state=open]:text-[#2563EB] dark:text-slate-500 dark:group-hover:text-slate-300 dark:group-data-[state=open]:text-sky-400">
          {icon}
        </span>
      )}
      <span className="truncate font-medium">{children}</span>
    </span>
    <SelectPrimitive.Icon asChild>
      <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 group-data-[state=open]:rotate-180 group-data-[state=open]:text-[#2563EB] dark:text-slate-500 dark:group-data-[state=open]:text-sky-400" />
    </SelectPrimitive.Icon>
  </SelectPrimitive.Trigger>
));
SelectTrigger.displayName = SelectPrimitive.Trigger.displayName;

const SelectContent = React.forwardRef<
  React.ComponentRef<typeof SelectPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Content>
>(({ className, children, position = 'popper', sideOffset = 6, align = 'start', ...props }, ref) => (
  <SelectPrimitive.Portal>
    <SelectPrimitive.Content
      ref={ref}
      position={position}
      sideOffset={sideOffset}
      align={align}
      collisionPadding={12}
      className={cn(
        'relative z-[80] min-w-[var(--radix-select-trigger-width)] w-max max-w-[min(340px,calc(100vw-2rem))] overflow-hidden rounded-xl border border-slate-200/95 bg-white p-1.5 text-slate-900 shadow-2xl shadow-slate-950/15 ring-1 ring-slate-950/5 dark:border-slate-700/80 dark:bg-[#0F172A] dark:text-slate-100 dark:shadow-black/60 dark:ring-white/5',
        className
      )}
      {...props}
    >
      <SelectPrimitive.Viewport className="subtle-scrollbar max-h-[360px] overflow-y-auto space-y-0.5 p-0.5">
        {children}
      </SelectPrimitive.Viewport>
    </SelectPrimitive.Content>
  </SelectPrimitive.Portal>
));
SelectContent.displayName = SelectPrimitive.Content.displayName;

const SelectItem = React.forwardRef<
  React.ComponentRef<typeof SelectPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Item> & {
    description?: string;
  }
>(({ className, children, description, ...props }, ref) => (
  <SelectPrimitive.Item
    ref={ref}
    className={cn(
      'relative flex w-full cursor-pointer select-none items-start justify-between gap-3 rounded-lg px-3 py-2 text-sm outline-none transition-colors data-[highlighted]:bg-slate-100 data-[highlighted]:text-slate-950 data-[state=checked]:bg-blue-50/90 data-[state=checked]:text-[#2563EB] dark:data-[highlighted]:bg-slate-800/85 dark:data-[highlighted]:text-white dark:data-[state=checked]:bg-blue-950/75 dark:data-[state=checked]:text-sky-300 data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
      className
    )}
    {...props}
  >
    <div className="min-w-0 flex-1 space-y-0.5">
      <SelectPrimitive.ItemText>
        <span className="block font-medium leading-snug">{children}</span>
      </SelectPrimitive.ItemText>
      {description && (
        <span className="block text-[11.5px] leading-snug text-slate-500 dark:text-slate-400">
          {description}
        </span>
      )}
    </div>
    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center">
      <SelectPrimitive.ItemIndicator>
        <Check className="h-3.5 w-3.5 text-[#2563EB] dark:text-sky-400" />
      </SelectPrimitive.ItemIndicator>
    </span>
  </SelectPrimitive.Item>
));
SelectItem.displayName = SelectPrimitive.Item.displayName;

export { Select, SelectGroup, SelectValue, SelectTrigger, SelectContent, SelectItem };
