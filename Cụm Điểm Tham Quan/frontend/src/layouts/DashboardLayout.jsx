import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  Bell,
  Home,
  X,
} from 'lucide-react';
import { ROUTES } from '../constants/routes';
import { EntityNewTabLink } from '../components/common/EntityNewTabLink';
import { useInboxUnread } from '../hooks/useInbox';

export function DashboardLayout({
  variant = 'kdl', // 'kdl' (Emerald/Teal) | 'san' (Ocean Blue)
  brandTitle,
  brandSubtitle,
  actorName,
  actorEmail,
  kdlPreviewSlug = null,
  menuGroups = [],
  notificationPath,
  onLogout,
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const isSan = variant === 'san';
  const unread = useInboxUnread(isSan ? 'san' : 'kdl');
  const sidebarBg = isSan ? 'bg-ocean-900 text-ocean-50' : 'bg-brand-900 text-brand-50';
  const activeItemCls = isSan
    ? 'bg-ocean-600 text-white font-semibold shadow-sm'
    : 'bg-brand-600 text-white font-semibold shadow-sm';
  const hoverItemCls = isSan ? 'text-ocean-100 hover:bg-ocean-800' : 'text-brand-100 hover:bg-brand-800';
  const badgeCls = isSan
    ? 'bg-ocean-100 text-ocean-800 border-ocean-200'
    : 'bg-brand-100 text-brand-800 border-brand-200';

  const handleLogoutClick = () => {
    onLogout?.();
    navigate(isSan ? ROUTES.SAN_LOGIN : ROUTES.KDL_LOGIN);
  };

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex flex-col h-full">
      <div className="h-16 px-4 flex items-center justify-between border-b border-white/10 shrink-0">
        {(!collapsed || isMobile) && (
          <div className="min-w-0">
            <p className="text-sm font-extrabold tracking-tight text-white truncate">{brandTitle}</p>
            <p className="text-[11px] text-white/70 truncate">{brandSubtitle}</p>
          </div>
        )}
        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="p-2 rounded-lg text-white/80 hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="p-2 rounded-lg text-white/80 hover:bg-white/10 mx-auto"
            title={collapsed ? 'Mở rộng Sidebar' : 'Thu gọn Sidebar'}
          >
            {collapsed ? <PanelLeftOpen className="w-5 h-5" /> : <PanelLeftClose className="w-5 h-5" />}
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto py-3 px-2.5 space-y-4">
        {menuGroups.map((group) => (
          <div key={group.groupLabel}>
            {(!collapsed || isMobile) && (
              <p className="px-2.5 mb-1.5 text-[11px] font-bold uppercase tracking-wider text-white/50">
                {group.groupLabel}
              </p>
            )}
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileOpen(false)}
                    title={collapsed && !isMobile ? item.label : undefined}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm transition ${
                        isActive ? activeItemCls : hoverItemCls
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="p-3 border-t border-white/10 shrink-0">
        <Link
          to={ROUTES.HOME}
          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-white/80 hover:bg-white/10"
        >
          <Home className="w-4 h-4 shrink-0" />
          {(!collapsed || isMobile) && <span>Về Trang khách hàng</span>}
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh w-full flex bg-slate-50">
      {/* Sidebar Desktop */}
      <aside
        className={`hidden lg:block shrink-0 ${sidebarBg} transition-all duration-200 sticky top-0 h-dvh ${
          collapsed ? 'w-16' : 'w-64 2xl:w-72'
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Sidebar Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setMobileOpen(false)} />
          <aside className={`relative w-72 max-w-[82vw] h-full ${sidebarBg} z-10 shadow-2xl`}>
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content Fluid w-full */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 lg:px-8 2xl:px-10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden touch-target p-2 rounded-xl text-slate-600 hover:bg-slate-100"
              aria-label="Mở menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className={`px-2.5 py-1 rounded-full text-xs font-bold border shrink-0 ${badgeCls}`}>
              {isSan ? 'ADMIN SÀN' : 'ĐỐI TÁC KDL'}
            </span>
            {!isSan && actorName && kdlPreviewSlug ? (
              <EntityNewTabLink
                type="kdl"
                slug={kdlPreviewSlug}
                label={actorName}
                className="text-sm font-bold truncate"
              />
            ) : (
              <span className="text-sm font-bold text-slate-800 truncate">{actorName}</span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {notificationPath && (
              <Link
                to={notificationPath}
                className="relative touch-target p-2 rounded-xl text-slate-600 hover:bg-slate-100"
                title="Hộp thư thông báo"
              >
                <Bell className="w-5 h-5" />
                {unread > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] rounded-full bg-accent-500 px-1 text-[10px] font-bold leading-4 text-white">
                    {unread > 99 ? '99+' : unread}
                  </span>
                )}
              </Link>
            )}
            <span className="hidden sm:inline text-xs text-slate-500 max-w-[180px] truncate">{actorEmail}</span>
            <button
              type="button"
              onClick={handleLogoutClick}
              className="touch-target inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 transition"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Đăng xuất</span>
            </button>
          </div>
        </header>

        <main className="flex-1 w-full px-4 sm:px-6 lg:px-8 2xl:px-10 3xl:px-14 py-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
