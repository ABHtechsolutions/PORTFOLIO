export function Logo({ className = "", color = "#202e86" }: { className?: string; color?: string }) {
  return <span aria-hidden className={`logo-mark ${className}`} style={{ color }} />;
}
