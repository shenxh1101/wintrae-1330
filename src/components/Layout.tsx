import { useState } from "react";
import { Link, useLocation, Outlet } from "react-router-dom";
import {
  BookOpen,
  Calendar,
  Users,
  UserCircle,
  LayoutDashboard,
  ChevronDown,
  User,
  Shield,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ToastContainer } from "@/components/ui/Toast";
import { useAppStore } from "@/store";
import type { UserRole } from "@/types";

interface NavItem {
  to: string;
  label: string;
  icon: React.ElementType;
  staffOnly?: boolean;
}

const navItems: NavItem[] = [
  { to: "/", label: "活动列表", icon: Calendar },
  { to: "/management", label: "报名管理", icon: Users, staffOnly: true },
  { to: "/member", label: "会员中心", icon: UserCircle },
  { to: "/dashboard", label: "数据看板", icon: LayoutDashboard, staffOnly: true },
];

export default function Layout() {
  const location = useLocation();
  const role = useAppStore((state) => state.currentRole);
  const setCurrentRole = useAppStore((state) => state.setCurrentRole);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);

  const isStaff = role === "staff";

  const visibleNavItems = navItems.filter((item) => !item.staffOnly || isStaff);

  const toggleRole = () => {
    setRoleMenuOpen(!roleMenuOpen);
  };

  const selectRole = (newRole: UserRole) => {
    setCurrentRole(newRole);
    setRoleMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-cream">
      <ToastContainer />
      <header className="bg-warm-brown shadow-warm-md sticky top-0 z-40">
        <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link to="/" className="flex items-center gap-2 text-white group">
              <BookOpen className="w-7 h-7 transition-transform duration-200 group-hover:scale-110" />
              <span className="font-serif text-xl font-bold tracking-wide">墨香书斋</span>
            </Link>

            <div className="hidden md:flex items-center gap-1">
              {visibleNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={cn("nav-link", isActive && "nav-link-active")}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>

            <div className="flex items-center gap-3">
              <div className="relative">
                <button
                  onClick={toggleRole}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-white/90 bg-white/10 rounded-md hover:bg-white/20 transition-colors duration-200"
                >
                  {isStaff ? (
                    <Shield className="w-4 h-4" />
                  ) : (
                    <User className="w-4 h-4" />
                  )}
                  <span className="font-medium">{isStaff ? "店员" : "会员"}</span>
                  <ChevronDown
                    className={cn(
                      "w-3.5 h-3.5 transition-transform duration-200",
                      roleMenuOpen && "rotate-180"
                    )}
                  />
                </button>

                {roleMenuOpen && (
                  <div className="absolute right-0 mt-2 w-36 bg-white rounded-lg shadow-warm-lg border border-warm-brown-100 overflow-hidden animate-scale-in">
                    <button
                      onClick={() => selectRole("member")}
                      className={cn(
                        "w-full flex items-center gap-2 px-4 py-2.5 text-sm text-left transition-colors duration-150",
                        role === "member"
                          ? "bg-warm-brown-50 text-warm-brown-700"
                          : "text-gray-700 hover:bg-cream-100"
                      )}
                    >
                      <User className="w-4 h-4" />
                      <span>会员</span>
                    </button>
                    <button
                      onClick={() => selectRole("staff")}
                      className={cn(
                        "w-full flex items-center gap-2 px-4 py-2.5 text-sm text-left transition-colors duration-150",
                        role === "staff"
                          ? "bg-warm-brown-50 text-warm-brown-700"
                          : "text-gray-700 hover:bg-cream-100"
                      )}
                    >
                      <Shield className="w-4 h-4" />
                      <span>店员</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="w-9 h-9 rounded-full bg-cream-200 flex items-center justify-center text-warm-brown-700 cursor-pointer hover:bg-cream-300 transition-colors duration-200 ring-2 ring-white/20">
                <UserCircle className="w-6 h-6" />
              </div>
            </div>
          </div>
        </nav>
      </header>

      <main className="flex-1">
        <div className="max-w-7xl mx-auto p-6 animate-fade-in">
          <Outlet />
        </div>
      </main>

      <footer className="border-t border-warm-brown-100 bg-cream-100/50 py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-sm text-warm-brown-600">
            <p className="font-serif">© 2024 墨香书斋 · 独立书店活动管理系统</p>
            <p className="text-warm-brown-500">让阅读成为生活的一部分</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
