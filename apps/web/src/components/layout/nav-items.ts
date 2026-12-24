import type { LucideIcon } from 'lucide-react';
import {
  Calculator,
  LayoutDashboard,
  MapPin,
  Package,
  PackageCheck,
  Receipt,
  ScanLine,
  ShoppingCart,
  Tag,
  Tags,
  Truck,
  Wallet,
  UsersRound,
  Warehouse,
} from 'lucide-react';
import type { UserRole } from '@inventory/shared';

/**
 * Each section has its own colour so it can be recognised at a glance: the
 * sidebar icon, the active sidebar item and the page-header icon all use it.
 * Class strings are written out in full so Tailwind picks them up.
 */
export interface SectionTone {
  /** Icon colour on the dark sidebar. */
  icon: string;
  /** Solid background for the active sidebar item. */
  active: string;
  /** Soft chip (background + icon colour) for page headers and stat cards. */
  chip: string;
}

const tone = (icon: string, active: string, chip: string): SectionTone => ({ icon, active, chip });

export const TONES = {
  indigo: tone(
    'text-indigo-400',
    'bg-indigo-600 text-white',
    'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300',
  ),
  violet: tone(
    'text-violet-400',
    'bg-violet-600 text-white',
    'bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300',
  ),
  fuchsia: tone(
    'text-fuchsia-400',
    'bg-fuchsia-600 text-white',
    'bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-500/20 dark:text-fuchsia-300',
  ),
  teal: tone(
    'text-teal-400',
    'bg-teal-600 text-white',
    'bg-teal-100 text-teal-700 dark:bg-teal-500/20 dark:text-teal-300',
  ),
  orange: tone(
    'text-orange-400',
    'bg-orange-600 text-white',
    'bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300',
  ),
  lime: tone(
    'text-lime-400',
    'bg-lime-700 text-white',
    'bg-lime-100 text-lime-800 dark:bg-lime-500/20 dark:text-lime-300',
  ),
  emerald: tone(
    'text-emerald-400',
    'bg-emerald-600 text-white',
    'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
  ),
  blue: tone(
    'text-blue-400',
    'bg-blue-600 text-white',
    'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300',
  ),
  cyan: tone(
    'text-cyan-400',
    'bg-cyan-600 text-white',
    'bg-cyan-100 text-cyan-700 dark:bg-cyan-500/20 dark:text-cyan-300',
  ),
  amber: tone(
    'text-amber-400',
    'bg-amber-600 text-white',
    'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
  ),
  rose: tone(
    'text-rose-400',
    'bg-rose-600 text-white',
    'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300',
  ),
  sky: tone(
    'text-sky-400',
    'bg-sky-600 text-white',
    'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300',
  ),
  pink: tone(
    'text-pink-400',
    'bg-pink-600 text-white',
    'bg-pink-100 text-pink-700 dark:bg-pink-500/20 dark:text-pink-300',
  ),
  slate: tone(
    'text-slate-300',
    'bg-slate-600 text-white',
    'bg-slate-200 text-slate-700 dark:bg-slate-500/20 dark:text-slate-300',
  ),
} satisfies Record<string, SectionTone>;

export interface NavItem {
  title: string;
  to: string;
  icon: LucideIcon;
  minRole: UserRole;
  tone: SectionTone;
}

export const NAV_ITEMS: NavItem[] = [
  { title: 'Dashboard', to: '/', icon: LayoutDashboard, minRole: 'VIEWER', tone: TONES.indigo },
  { title: 'Products', to: '/products', icon: Package, minRole: 'VIEWER', tone: TONES.violet },
  { title: 'Categories', to: '/categories', icon: Tags, minRole: 'VIEWER', tone: TONES.fuchsia },
  {
    title: 'Price calculator',
    to: '/pricing-calculator',
    icon: Calculator,
    minRole: 'VIEWER',
    tone: TONES.teal,
  },
  {
    title: 'FBA targets',
    to: '/fba-targets',
    icon: PackageCheck,
    minRole: 'VIEWER',
    tone: TONES.orange,
  },
  { title: 'Petty book', to: '/petty-book', icon: Wallet, minRole: 'STAFF', tone: TONES.lime },
  { title: 'Inventory', to: '/inventory', icon: Warehouse, minRole: 'VIEWER', tone: TONES.emerald },
  { title: 'Orders', to: '/orders', icon: ShoppingCart, minRole: 'VIEWER', tone: TONES.blue },
  { title: 'Scan', to: '/scan', icon: ScanLine, minRole: 'STAFF', tone: TONES.cyan },
  { title: 'Vendors', to: '/vendors', icon: Truck, minRole: 'VIEWER', tone: TONES.amber },
  { title: 'Purchases', to: '/purchases', icon: Receipt, minRole: 'VIEWER', tone: TONES.rose },
  { title: 'Locations', to: '/locations', icon: MapPin, minRole: 'VIEWER', tone: TONES.sky },
  { title: 'Labels', to: '/labels', icon: Tag, minRole: 'STAFF', tone: TONES.pink },
  { title: 'Users', to: '/users', icon: UsersRound, minRole: 'ADMIN', tone: TONES.slate },
];

/** The nav section a URL belongs to (longest matching prefix; Dashboard for "/"). */
export function findNavItem(pathname: string): NavItem {
  const match = NAV_ITEMS.filter((item) => item.to !== '/' && pathname.startsWith(item.to)).sort(
    (a, b) => b.to.length - a.to.length,
  )[0];
  return match ?? (NAV_ITEMS[0] as NavItem);
}
