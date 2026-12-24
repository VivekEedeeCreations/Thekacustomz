import { Outlet, useLocation } from 'react-router-dom';

import { findNavItem } from '@/components/layout/nav-items';
import { SidebarNav } from '@/components/layout/sidebar-nav';
import { Topbar } from '@/components/layout/topbar';

function resolveTitle(pathname: string): string {
  if (pathname.startsWith('/products/new')) return 'New product';
  if (/^\/products\/[^/]+$/.test(pathname)) return 'Product';
  if (pathname.startsWith('/orders/new')) return 'New order';
  if (/^\/orders\/[^/]+$/.test(pathname)) return 'Order';
  return findNavItem(pathname).title;
}

export function AppShell() {
  const location = useLocation();

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-64 shrink-0 lg:block print:hidden">
        <div className="fixed inset-y-0 left-0 w-64">
          <SidebarNav />
        </div>
      </aside>
      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <div className="print:hidden">
          <Topbar
            title={resolveTitle(location.pathname)}
            section={findNavItem(location.pathname)}
          />
        </div>
        <main className="min-w-0 flex-1 p-4 sm:p-6 print:p-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
