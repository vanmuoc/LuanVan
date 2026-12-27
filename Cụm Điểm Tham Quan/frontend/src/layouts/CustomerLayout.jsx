import { useEffect, useRef } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Palmtree,
  CalendarRange,
  Ticket,
  Bell,
  UserCircle2,
  LogOut,
  QrCode,
  ShoppingBag,
  Heart,
  Building2,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { ROUTES } from '../constants/routes';
import { useInboxUnread } from '../hooks/useInbox';
import { MobileBottomNav } from './MobileBottomNav';

const ACCOUNT_SIDEBAR = [
  { to: ROUTES.KH_VE_CUA_TOI, label: 'Xuất trình vé điện tử', icon: QrCode },
  { to: ROUTES.KH_DON_HANG, label: 'Đơn hàng của tôi', icon: ShoppingBag },
  { to: ROUTES.KH_HO_SO, label: 'Hồ sơ, Mật khẩu & TK nhận tiền', icon: UserCircle2 },
  { to: ROUTES.KH_KHO_MA, label: 'Kho Voucher đã lưu', icon: Ticket },
  { to: ROUTES.KH_YEU_THICH, label: 'Yêu thích & KDL theo dõi', icon: Heart },
  { to: ROUTES.KH_THONG_BAO, label: 'Hộp thư thông báo', icon: Bell },
];

export function CustomerLayout() {
  const { khSession, logoutRole } = useAuth();
  const unread = useInboxUnread('kh', { enabled: Boolean(khSession) });
  const location = useLocation();
  const navigate = useNavigate();
  const headerRef = useRef(null);
  const isAccountArea = location.pathname.startsWith('/tai-khoan');

  useEffect(() => {
    const el = headerRef.current;
    if (!el || typeof window === 'undefined') return undefined;
    const sync = () => {
      document.documentElement.style.setProperty('--app-header-h', `${Math.round(el.getBoundingClientRect().height)}px`);
    };
    sync();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const handleLogout = () => {
    logoutRole('KH');
    navigate(ROUTES.HOME);
  };

  return (
    <div className="min-h-dvh w-full flex flex-col bg-slate-50 pb-20 md:pb-0">
      {/* Dải chuyển nhanh cổng Đối tác KDL & Quản trị Sàn */}
      <div className="bg-brand-900 text-brand-50 text-xs py-1.5 px-4 sm:px-6 lg:px-10 2xl:px-14 flex items-center justify-between gap-3">
        <span className="truncate">Sàn TMĐT Du lịch Sinh thái & Cụm Điểm Tham Quan Việt Nam</span>
        <div className="flex items-center gap-4 shrink-0">
          <Link to={ROUTES.KDL_DASHBOARD} className="inline-flex items-center gap-1 hover:text-accent-100 font-medium">
            <Building2 className="w-3.5 h-3.5" />
            <span>Kênh Đối tác KDL</span>
          </Link>
          <Link to={ROUTES.SAN_DASHBOARD} className="inline-flex items-center gap-1 hover:text-ocean-100 font-medium">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Quản trị Sàn</span>
          </Link>
        </div>
      </div>

      {/* Header chính */}
      <header ref={headerRef} className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="w-full px-4 sm:px-6 lg:px-10 2xl:px-14 h-16 flex items-center justify-between gap-4">
          <Link to={ROUTES.HOME} className="flex items-center gap-2.5 shrink-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-700 to-ocean-600 text-white flex items-center justify-center shadow-sm">
              <Palmtree className="w-5 h-5" />
            </div>
            <div>
              <span className="text-base sm:text-lg font-extrabold text-brand-900 tracking-tight block leading-none">
                VietTravel<span className="text-accent-500">Cluster</span>
              </span>
              <span className="text-[11px] text-slate-500 hidden sm:block">Khám phá Cụm Điểm Tham Quan</span>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-1">
            {[
              { to: ROUTES.HOME, label: 'Khám phá', end: true },
              { to: ROUTES.KDL_LIST, label: 'Khu du lịch' },
              { to: ROUTES.DICH_VU_LIST, label: 'Dịch vụ' },
              { to: ROUTES.DTQ_LIST, label: 'Điểm tham quan' },
              { to: ROUTES.VOUCHERS, label: 'Săn Voucher' },
            ].map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `px-3.5 py-2 rounded-xl text-sm font-semibold transition ${
                    isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              to={ROUTES.LICH_TRINH}
              className="hidden sm:inline-flex touch-target items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              <CalendarRange className="w-4 h-4 text-brand-700" />
              <span>Lịch trình</span>
            </Link>

            {khSession ? (
              <div className="flex items-center gap-2">
                <Link
                  to={ROUTES.KH_THONG_BAO}
                  title="Hộp thư thông báo"
                  className="relative touch-target p-2 rounded-xl text-slate-500 hover:bg-slate-100 hover:text-brand-700"
                >
                  <Bell className="w-5 h-5" />
                  {unread > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[16px] rounded-full bg-accent-500 px-1 text-[10px] font-bold leading-4 text-white">
                      {unread > 99 ? '99+' : unread}
                    </span>
                  )}
                </Link>
                <Link
                  to={ROUTES.KH_HO_SO}
                  className="touch-target inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-brand-50 text-brand-800 hover:bg-brand-100 text-sm font-semibold"
                >
                  <UserCircle2 className="w-5 h-5 text-brand-700" />
                  <span className="max-w-[130px] truncate">{khSession.profile?.kh_ten || 'Tài khoản'}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Đăng xuất Khách hàng"
                  className="touch-target p-2 rounded-xl text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to={ROUTES.KH_LOGIN}
                  className="touch-target inline-flex items-center px-3.5 py-2 rounded-xl text-sm font-semibold text-brand-700 hover:bg-brand-50"
                >
                  Đăng nhập
                </Link>
                <Link
                  to={ROUTES.KH_REGISTER}
                  className="touch-target inline-flex items-center px-4 py-2 rounded-xl text-sm font-semibold bg-accent-500 hover:bg-accent-600 text-white shadow-sm"
                >
                  Đăng ký
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Vùng nội dung co giãn toàn dải 320px -> 3440px */}
      <div className="flex-1 w-full px-4 sm:px-6 lg:px-10 2xl:px-14 py-6">
        {isAccountArea && khSession ? (
          <div className="flex flex-col md:flex-row gap-6 items-start">
            <aside className="hidden md:block w-64 lg:w-72 shrink-0 bg-white rounded-2xl border border-slate-200 p-3 shadow-sm sticky top-24">
              <div className="px-3 py-2.5 border-b border-slate-100 mb-2">
                <p className="text-xs text-slate-500">Xin chào du khách,</p>
                <p className="text-sm font-bold text-slate-900 truncate">{khSession.profile?.kh_ten}</p>
                <p className="text-xs text-slate-500">{khSession.profile?.kh_sdt}</p>
              </div>
              <nav className="space-y-1">
                {ACCOUNT_SIDEBAR.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                          isActive
                            ? 'bg-brand-700 text-white font-semibold shadow-sm'
                            : 'text-slate-700 hover:bg-slate-100'
                        }`
                      }
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </nav>
            </aside>
            <main className="flex-1 min-w-0 w-full">
              <Outlet />
            </main>
          </div>
        ) : (
          <main className="w-full">
            <Outlet />
          </main>
        )}
      </div>

      <MobileBottomNav isLoggedIn={Boolean(khSession)} />
    </div>
  );
}
