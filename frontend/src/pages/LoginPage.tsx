import { useState } from "react";
import { useForm } from "react-hook-form";
import { Navigate, useNavigate, Link } from "react-router-dom";
import { Loader2, Link2, Mail, Lock, Eye, EyeOff, AlertCircle } from "lucide-react";

import { loginUser } from "../services/auth.service";
import { useAuth } from "../contexts/AuthContext";

type LoginForm = {
  email: string;
  password: string;
};

const LoginPage = () => {
  const navigate = useNavigate();
  const { user, loading, setUser } = useAuth();
  const [serverError, setServerError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  if (loading) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center">
        <Loader2 className="animate-spin h-9 w-9 text-indigo-500 mb-3" />
        <span className="text-xs text-slate-500 font-medium">Verifying session...</span>
      </div>
    );
  }

  if (user) {
    return <Navigate to="/dashboard" />;
  }

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>();

  const onSubmit = async (data: LoginForm) => {
    try {
      setServerError("");
      const result = await loginUser(data.email, data.password);
      setUser(result.data.user);
      navigate("/dashboard");
    } catch (error: any) {
      console.error(error);
      setServerError(
        error.response?.data?.message ||
          "Invalid email or password. Please try again.",
      );
    }
  };

  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white border border-slate-200/80 rounded-2xl p-7 sm:p-9 shadow-sm">
        {/* Brand header */}
        <div className="text-center mb-8">
          <div className="h-11 w-11 rounded-2xl bg-slate-900 text-white flex items-center justify-center mx-auto mb-3 shadow-sm">
            <Link2 className="h-6 w-6 text-indigo-400" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Welcome back
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Sign in to manage your distributed short links and telemetry.
          </p>
        </div>

        {serverError && (
          <div className="text-rose-600 bg-rose-50 p-3 rounded-xl text-xs font-medium border border-rose-200 mb-6 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Mail className="h-4 w-4" />
              </div>
              <input
                type="email"
                placeholder="name@example.com"
                className={`w-full text-xs sm:text-sm pl-10 pr-3 py-2.5 rounded-xl border transition-all ${
                  errors.email
                    ? "border-rose-400 focus:ring-2 focus:ring-rose-500/20"
                    : "border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                }`}
                {...register("email", {
                  required: "Email is required",
                })}
              />
            </div>
            {errors.email && (
              <span className="text-rose-500 text-xs mt-1 block">
                {errors.email.message}
              </span>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Password
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Lock className="h-4 w-4" />
              </div>
              <input
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                className={`w-full text-xs sm:text-sm pl-10 pr-10 py-2.5 rounded-xl border transition-all ${
                  errors.password
                    ? "border-rose-400 focus:ring-2 focus:ring-rose-500/20"
                    : "border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                }`}
                {...register("password", {
                  required: "Password is required",
                })}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            {errors.password && (
              <span className="text-rose-500 text-xs mt-1 block">
                {errors.password.message}
              </span>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs sm:text-sm font-semibold shadow-sm hover:shadow transition-all mt-2 cursor-pointer"
          >
            {isSubmitting ? (
              <Loader2 className="animate-spin h-4 w-4" />
            ) : (
              "Sign In to Account"
            )}
          </button>

          <p className="text-center text-xs text-slate-500 pt-3">
            Don't have an account?{" "}
            <Link
              to="/register"
              className="font-semibold text-indigo-600 hover:text-indigo-800 hover:underline"
            >
              Create one now
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
};

export default LoginPage;
