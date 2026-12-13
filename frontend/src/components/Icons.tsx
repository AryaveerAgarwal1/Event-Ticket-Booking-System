/** Small inline icon set (stroke icons, 1.75px) so we ship no icon dependency. */
type IconProps = { className?: string };

const base = (path: React.ReactNode, { className = 'size-4' }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    {path}
  </svg>
);

export const PinIcon = (p: IconProps) => base(<><path d="M12 21s-7-6.1-7-11.5A7 7 0 0 1 19 9.5C19 14.9 12 21 12 21Z" /><circle cx="12" cy="9.5" r="2.5" /></>, p);
export const ClockIcon = (p: IconProps) => base(<><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>, p);
export const SearchIcon = (p: IconProps) => base(<><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>, p);
export const TicketIcon = (p: IconProps) => base(<><path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4Z" /><path d="M14 6v12" strokeDasharray="2 2" /></>, p);
export const PlusIcon = (p: IconProps) => base(<path d="M12 5v14M5 12h14" />, p);
export const MinusIcon = (p: IconProps) => base(<path d="M5 12h14" />, p);
export const XIcon = (p: IconProps) => base(<path d="M6 6l12 12M18 6 6 18" />, p);
export const EditIcon = (p: IconProps) => base(<><path d="M4 20h4L19 9l-4-4L4 16v4Z" /><path d="m13.5 6.5 4 4" /></>, p);
export const TrashIcon = (p: IconProps) => base(<><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></>, p);
export const SeatIcon = (p: IconProps) => base(<><path d="M6 11V6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v5" /><path d="M4 11h16v5H4zM6 16v4M18 16v4" /></>, p);
export const LogoutIcon = (p: IconProps) => base(<><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" /><path d="M10 17l-5-5 5-5M5 12h11" /></>, p);
export const MenuIcon = (p: IconProps) => base(<path d="M4 7h16M4 12h16M4 17h16" />, p);
export const SlidersIcon = (p: IconProps) => base(<><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" /><circle cx="16" cy="6" r="2" /><circle cx="10" cy="12" r="2" /><circle cx="18" cy="18" r="2" /></>, p);
