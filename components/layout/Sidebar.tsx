'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LayoutDashboard, Users, FolderOpen, FileText, CreditCard, Settings, LogOut, Wrench, UserCog } from 'lucide-react';
import { clearToken } from '@/lib/auth';

const nav = [
  { href: '/dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
  { href: '/clients', label: 'Clients', icon: Users },
  { href: '/projects', label: 'Projets', icon: FolderOpen },
  { href: '/quotes', label: 'Devis', icon: FileText },
  { href: '/payments', label: 'Paiements', icon: CreditCard },
  { href: '/pricing', label: 'Catalogue de prix', icon: Settings },
  { href: '/users', label: 'Utilisateurs', icon: UserCog },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const logout = () => {
    clearToken();
    router.push('/login');
  };

  return (
    <aside className="w-60 min-h-screen bg-slate-900 text-white flex flex-col">
      <div className="px-5 py-6 border-b border-slate-700">
        <div className="flex items-center gap-2">
          <Wrench className="w-6 h-6 text-blue-400" />
          <div>
            <p className="font-bold text-sm leading-tight">MetalGestion</p>
            <p className="text-xs text-slate-400">Construction Métallique</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1">
        {nav.map(({ href, label, icon: Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                active ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="px-3 py-4 border-t border-slate-700">
        <button
          onClick={logout}
          className="flex items-center gap-3 px-3 py-2.5 w-full rounded-lg text-sm text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Déconnexion
        </button>
      </div>
    </aside>
  );
}
