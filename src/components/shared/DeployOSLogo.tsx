import { cn } from '../../lib/utils';

interface DeployOSLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
}

export function DeployOSLogo({
  size = 'md',
  showWordmark = true,
  className,
}: DeployOSLogoProps) {
  const dim = size === 'sm' ? 'h-6 w-6' : size === 'lg' ? 'h-9 w-9' : 'h-7 w-7';
  const textSize =
    size === 'sm' ? 'text-sm' : size === 'lg' ? 'text-xl' : 'text-[15px]';

  return (
    <span className={cn('inline-flex items-center gap-2.5 shrink-0', className)}>
      <svg
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn(dim, 'shrink-0')}
        aria-hidden="true"
      >
        {/* Back architectural cyan plane */}
        <path
          d="M11 6H20.5C27.4036 6 33 11.5964 33 18.5C33 25.4036 27.4036 31 20.5 31H11V6Z"
          fill="#0EA5E9"
          fillOpacity="0.22"
        />
        {/* Mid layered plane */}
        <path
          d="M8 8.5H18C23.799 8.5 28.5 13.201 28.5 19C28.5 24.799 23.799 29.5 18 29.5H8V8.5Z"
          fill="#0EA5E9"
          fillOpacity="0.55"
        />
        {/* Foreground primary Electric Blue "D" frame */}
        <path
          d="M5 6.5C5 5.67157 5.67157 5 6.5 5H16C22.6274 5 28 10.3726 28 17C28 23.6274 22.6274 29 16 29H6.5C5.67157 29 5 28.3284 5 27.5V6.5Z"
          fill="#2563EB"
        />
        {/* Precision inner cutout */}
        <path
          d="M11.5 11.25H15.75C18.9256 11.25 21.5 13.8244 21.5 17C21.5 20.1756 18.9256 22.75 15.75 22.75H11.5V11.25Z"
          fill="#FFFFFF"
          className="dark:fill-[#090D16]"
        />
        {/* Subtle cyan accent bar */}
        <rect x="11.5" y="15.5" width="6.5" height="3" rx="1.5" fill="#0EA5E9" />
      </svg>
      {showWordmark && (
        <span
          className={cn(
            'font-semibold tracking-[-0.03em] text-slate-950 dark:text-white whitespace-nowrap',
            textSize
          )}
        >
          DeployOS
        </span>
      )}
    </span>
  );
}
