import React, { useState } from "react";
import {
  X,
  Lock,
  User,
  Mail,
  Phone,
  MapPin,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

export default function AuthModal() {
  const { isAuthModalOpen, closeAuthModal, login, register } = useAuth();
  const [mode, setMode] = useState("login"); // 'login' | 'register'

  // Shared fields
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  // Register fields
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");

  const [errorMsg, setErrorMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isAuthModalOpen) return null;

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setErrorMsg("");
    setPassword("");
    setConfirmPassword("");
  };

  const handleClose = () => {
    setErrorMsg("");
    closeAuthModal();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (mode === "login") {
      if (!username.trim() || !password) return;
      setIsSubmitting(true);
      try {
        await login(username.trim(), password);
      } catch (err) {
        setErrorMsg(err.message || "Đăng nhập thất bại.");
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    // Register mode
    if (!fullName.trim() || !username.trim() || !email.trim() || !password) {
      setErrorMsg("Vui lòng điền đầy đủ các trường bắt buộc.");
      return;
    }
    if (username.trim().length < 3) {
      setErrorMsg("Tên tài khoản phải có ít nhất 3 ký tự.");
      return;
    }
    if (password.length < 6) {
      setErrorMsg("Mật khẩu phải có ít nhất 6 ký tự.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg("Mật khẩu xác nhận không khớp.");
      return;
    }

    setIsSubmitting(true);
    try {
      await register({
        username: username.trim(),
        email: email.trim(),
        password,
        full_name: fullName.trim(),
        phone: phone.trim() || null,
        shipping_address: shippingAddress.trim() || null,
      });
    } catch (err) {
      setErrorMsg(err.message || "Đăng ký tài khoản thất bại.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const isRegister = mode === "register";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-stone-950/60 backdrop-blur-sm transition-opacity"
        onClick={handleClose}
      ></div>

      {/* Modal Dialog */}
      <div className="relative z-10 w-full max-w-md bg-white rounded-3xl shadow-2xl border border-stone-200 p-6 md:p-8 space-y-5 animate-fadeIn my-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-stone-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-crimson-50 text-crimson-700 flex items-center justify-center text-xl shadow-inner border border-crimson-100">
              {isRegister ? <UserPlus className="w-5 h-5" /> : "⛩️"}
            </div>
            <div>
              <h3 className="font-serif-title font-bold text-lg text-stone-900">
                {isRegister ? "Đăng Ký Tài Khoản" : "Đăng Nhập Tài Khoản"}
              </h3>
              <p className="text-xs text-stone-500">
                BookHaven — Hiệu Sách Tinh Hoa & Sưu Tầm
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-2 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-1.5 p-1 bg-stone-100 rounded-2xl">
          <button
            type="button"
            onClick={() => switchMode("login")}
            className={`py-2 rounded-xl text-xs font-bold transition ${
              !isRegister
                ? "bg-white text-crimson-700 shadow-sm"
                : "text-stone-500 hover:text-stone-800"
            }`}
          >
            Đăng Nhập
          </button>
          <button
            type="button"
            onClick={() => switchMode("register")}
            className={`py-2 rounded-xl text-xs font-bold transition ${
              isRegister
                ? "bg-white text-crimson-700 shadow-sm"
                : "text-stone-500 hover:text-stone-800"
            }`}
          >
            Tạo Tài Khoản
          </button>
        </div>

        {errorMsg && (
          <div className="px-3.5 py-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
            {errorMsg}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {isRegister && (
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Họ và tên <span className="text-crimson-600">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs text-stone-800 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-crimson-700/20 focus:bg-white transition"
                  placeholder="Nguyễn Văn A"
                />
                <User className="w-4 h-4 text-stone-400 absolute right-3.5 top-3 pointer-events-none" />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Tên tài khoản (Username){" "}
              {isRegister && <span className="text-crimson-600">*</span>}
            </label>
            <div className="relative">
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs text-stone-800 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-crimson-700/20 focus:bg-white transition"
                placeholder={
                  isRegister
                    ? "Ít nhất 3 ký tự (vd: docgia01)"
                    : "Nhập tên tài khoản hoặc email..."
                }
              />
              <User className="w-4 h-4 text-stone-400 absolute right-3.5 top-3 pointer-events-none" />
            </div>
          </div>

          {isRegister && (
            <>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Địa chỉ Email <span className="text-crimson-600">*</span>
                </label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs text-stone-800 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-crimson-700/20 focus:bg-white transition"
                    placeholder="email@example.com"
                  />
                  <Mail className="w-4 h-4 text-stone-400 absolute right-3.5 top-3 pointer-events-none" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Số điện thoại
                  </label>
                  <div className="relative">
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs text-stone-800 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-crimson-700/20 focus:bg-white transition"
                      placeholder="0901234567"
                    />
                    <Phone className="w-4 h-4 text-stone-400 absolute right-3 top-3 pointer-events-none" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Địa chỉ giao hàng
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={shippingAddress}
                      onChange={(e) => setShippingAddress(e.target.value)}
                      className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs text-stone-800 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-crimson-700/20 focus:bg-white transition"
                      placeholder="Quận, Thành phố..."
                    />
                    <MapPin className="w-4 h-4 text-stone-400 absolute right-3 top-3 pointer-events-none" />
                  </div>
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Mật khẩu (Password){" "}
              {isRegister && <span className="text-crimson-600">*</span>}
            </label>
            <div className="relative">
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs text-stone-800 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-crimson-700/20 focus:bg-white transition"
                placeholder={
                  isRegister ? "Ít nhất 6 ký tự..." : "Nhập mật khẩu..."
                }
              />
              <Lock className="w-4 h-4 text-stone-400 absolute right-3.5 top-3 pointer-events-none" />
            </div>
          </div>

          {isRegister && (
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Xác nhận mật khẩu <span className="text-crimson-600">*</span>
              </label>
              <div className="relative">
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3.5 py-2.5 text-xs text-stone-800 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-crimson-700/20 focus:bg-white transition"
                  placeholder="Nhập lại mật khẩu..."
                />
                <Lock className="w-4 h-4 text-stone-400 absolute right-3.5 top-3 pointer-events-none" />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3.5 mt-1 rounded-full bg-crimson-700 hover:bg-crimson-800 text-white text-xs font-bold transition shadow-lg hover:shadow-crimson-900/30 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isSubmitting
              ? isRegister
                ? "Đang Tạo Tài Khoản..."
                : "Đang Đăng Nhập..."
              : isRegister
                ? "Xác Nhận Đăng Ký"
                : "Xác Nhận Đăng Nhập"}
          </button>

          <div className="pt-2 flex items-center justify-center gap-1.5 text-[11px] text-stone-400 text-center">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Kết nối an toàn • Bảo mật thông tin phiên giao dịch</span>
          </div>
        </form>
      </div>
    </div>
  );
}
