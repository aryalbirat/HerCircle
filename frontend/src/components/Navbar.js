import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  BookOpen,
  Heart,
  LogOut,
  Menu,
  MessageSquareHeart,
  Plus,
  Shield,
  Stethoscope,
  UserCircle,
  X
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

function Navbar({ onOpenCreatePost }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleAskClick = () => {
    setMobileOpen(false);
    if (onOpenCreatePost) {
      onOpenCreatePost();
    } else {
      navigate("/?compose=1");
    }
  };

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate("/");
  };

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition ${
      isActive
        ? "bg-plum-50 text-plum-700"
        : "text-gray-600 hover:text-plum-700 hover:bg-plum-50/60"
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#EFE7EB]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-plum-700 text-white flex items-center justify-center shadow-sm group-hover:bg-plum-800 transition">
              <Heart className="w-5 h-5 fill-current" />
            </div>
            <div className="leading-tight">
              <span className="font-display font-bold text-lg text-gray-900 tracking-tight block">
                HerCircle
              </span>
              <span className="text-[11px] text-gray-400 font-medium hidden sm:block">
                Anonymous Health Circle
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1">
            <NavLink to="/" end className={navLinkClass}>
              <MessageSquareHeart className="w-4 h-4" />
              Community
            </NavLink>

            <NavLink to="/resources" className={navLinkClass}>
              <BookOpen className="w-4 h-4" />
              Health Library
            </NavLink>

            {user?.role === "expert" && (
              <NavLink to="/expert" className={navLinkClass}>
                <Stethoscope className="w-4 h-4 text-expert-700" />
                <span>Expert Portal</span>
                {user.approvalStatus !== "approved" && (
                  <span
                    className={`ml-1 px-2 py-0.5 text-[11px] font-semibold rounded-full ${
                      user.approvalStatus === "rejected"
                        ? "bg-rose-100 text-rose-700"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {user.approvalStatus === "rejected" ? "Rejected" : "Pending"}
                  </span>
                )}
              </NavLink>
            )}

            {user?.role === "admin" && (
              <NavLink to="/admin" className={navLinkClass}>
                <Shield className="w-4 h-4 text-plum-700" />
                Admin Console
              </NavLink>
            )}
          </nav>
        </div>

        {/* Desktop Right Actions */}
        <div className="hidden md:flex items-center gap-2.5">
          {user?.role === "user" && (
            <button onClick={handleAskClick} className="hc-btn-primary">
              <Plus className="w-4 h-4" />
              Ask Anonymously
            </button>
          )}

          {user ? (
            <>
              <NavLink
                to="/profile"
                className={({ isActive }) =>
                  `inline-flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium border transition ${
                    isActive
                      ? "border-plum-200 bg-plum-50 text-plum-700"
                      : "border-[#EFE7EB] bg-white text-gray-700 hover:bg-gray-50"
                  }`
                }
              >
                <UserCircle className="w-4 h-4 text-gray-500" />
                <span className="max-w-[120px] truncate">{user.name}</span>
                <span
                  className={`px-2 py-0.5 text-[11px] font-semibold rounded-full capitalize ${
                    user.role === "expert"
                      ? "bg-expert-50 text-expert-700 border border-expert-100"
                      : user.role === "admin"
                      ? "bg-plum-50 text-plum-700 border border-plum-200"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {user.role}
                </span>
              </NavLink>

              <button
                onClick={handleLogout}
                title="Log out"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium text-gray-600 hover:text-rose-700 hover:bg-rose-50 transition"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="hc-btn-secondary">
                Log in
              </Link>
              <Link to="/register" className="hc-btn-primary">
                Sign Up
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          className="md:hidden p-2 rounded-xl border border-[#EFE7EB] text-gray-700 hover:bg-plum-50"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#EFE7EB] bg-white px-4 py-4 space-y-2">
          <NavLink
            to="/"
            end
            onClick={() => setMobileOpen(false)}
            className={navLinkClass}
          >
            <MessageSquareHeart className="w-4 h-4" />
            Community
          </NavLink>

          <NavLink
            to="/resources"
            onClick={() => setMobileOpen(false)}
            className={navLinkClass}
          >
            <BookOpen className="w-4 h-4" />
            Health Library
          </NavLink>

          {user?.role === "expert" && (
            <NavLink
              to="/expert"
              onClick={() => setMobileOpen(false)}
              className={navLinkClass}
            >
              <Stethoscope className="w-4 h-4 text-expert-700" />
              <span>Expert Portal</span>
              {user.approvalStatus !== "approved" && (
                <span className="ml-1 px-2 py-0.5 text-[11px] font-semibold rounded-full bg-amber-100 text-amber-800">
                  {user.approvalStatus === "rejected" ? "Rejected" : "Pending"}
                </span>
              )}
            </NavLink>
          )}

          {user?.role === "admin" && (
            <NavLink
              to="/admin"
              onClick={() => setMobileOpen(false)}
              className={navLinkClass}
            >
              <Shield className="w-4 h-4 text-plum-700" />
              Admin Console
            </NavLink>
          )}

          {user?.role === "user" && (
            <button onClick={handleAskClick} className="hc-btn-primary w-full mt-2">
              <Plus className="w-4 h-4" />
              Ask Anonymously
            </button>
          )}

          <div className="pt-3 mt-3 border-t border-[#EFE7EB] flex flex-col gap-2">
            {user ? (
              <>
                <Link
                  to="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="hc-btn-secondary w-full justify-start"
                >
                  <UserCircle className="w-4 h-4" />
                  Account ({user.name})
                </Link>
                <button
                  onClick={handleLogout}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-50 text-rose-700 text-sm font-medium"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="hc-btn-secondary w-full"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="hc-btn-primary w-full"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

export default Navbar;
