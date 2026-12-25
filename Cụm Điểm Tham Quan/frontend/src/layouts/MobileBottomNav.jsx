import { NavLink } from 'react-router-dom';
import { Compass, CalendarRange, QrCode, Bell, User } from 'lucide-react';
import { ROUTES } from '../constants/routes';

export function MobileBottomNav({ isLoggedIn }) {
  const navItems = [
    { to: ROUTES.HOME, label: 'Khám phá', icon: Compass, end: true },
    { to: ROUTES.LICH_TRINH, label: 'Lịch trình', icon: CalendarRange },
    { to: ROUTES.KH_VE_CUA_TOI, label: 'Xuất trình vé', icon: QrCode, highlight: true },
    { to: ROUTES.KH_THONG_BAO, label: 'Thông báo', icon: Bell },
    { to: isLoggedIn ? ROUTES.KH_HO_SO : ROUTES.KH_LOGIN, label: 'Cá nhân', icon: User },
  ];

  return (
    <nav
      aria-label="Thanh điều hướng di động"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200 px-1 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(15,23,42,0.06)]"
    >
      <div className="grid grid-cols-5 items-end">
        {navItems.map((item) => {
          const Icon = item.icon;
          if (item.highlight) {
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `touch-target flex flex-col items-center justify-center py-1.5 -mt-3 transition ${
                    isActive ? 'text-accent-600' : 'text-brand-700'
                  }`
                }
              >
                <span className="w-11 h-11 rounded-2xl bg-gradient-to-br from-brand-700 to-ocean-600 text-white shadow-md flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </span>
                <span className="text-[11px] font-bold mt-0.5 leading-tight">{item.label}</span>
              </NavLink>
            );
          }
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `touch-target flex flex-col items-center justify-center py-2 text-[11px] font-medium transition ${
                  isActive ? 'text-brand-700 font-semibold' : 'text-slate-500 hover:text-slate-800'
                }`
              }
            >
              <Icon className="w-5 h-5 mb-0.5" />
              <span className="leading-tight truncate max-w-full px-0.5">{item.label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
