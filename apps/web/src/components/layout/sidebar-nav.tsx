import { NavLink } from 'react-router-dom';
import { Boxes } from 'lucide-react';

import { NAV_ITEMS } from '@/components/layout/nav-items';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/use-auth';

/** Dark sidebar; every section has its own icon colour and active colour. */
export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const { hasRole } = useAuth();

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto bg-slate-900 text-slate-300">
      <div className="flex h-14 shrink-0 items-center gap-2 border-b border-slate-800 px-4 text-base font-semibold text-white">
        <span className="flex h-7 w-7 items-center justify-center rounded-md bg-gradient-to-br from-indigo-500 to-fuchsia-500">
          <Boxes className="h-4 w-4" />
        </span>
        Inventory System
      </div>
      <nav className="flex-1 space-y-1 px-2 pb-4">
        {NAV_ITEMS.filter((item) => hasRole(item.minRole)).map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'group flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? cn(item.tone.active, 'shadow-sm')
                  : 'hover:bg-slate-800 hover:text-white',
              )
            }
          >
            {({ isActive }) => (
              <>
                <item.icon
                  className={cn('h-4 w-4 shrink-0', isActive ? 'text-white' : item.tone.icon)}
                />
                {item.title}
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
