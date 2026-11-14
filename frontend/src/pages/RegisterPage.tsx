import { useState } from "react";
import { useForm } from "react-hook-form";
import { Navigate, useNavigate, Link } from "react-router-dom";
import { Loader2, Link2, User, Mail, Lock, Eye, EyeOff, AlertCircle } from "lucide-react";

import { registerUser } from "../services/auth.service";
import { useAuth } from "../contexts/AuthContext";

type RegisterForm = {
  name: string;
  email: string;
  password: string;
};

const RegisterPage = () => {
  const { user, loading, setUser } = useAuth();
  const navigate = useNavigate();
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
  } = useForm<RegisterForm>();

  const onSubmit = async (data: RegisterForm) => {
    try {
      setServerError("");
      const result = await registerUser(data.name, data.email, data.password);
      setUser(result.data.user);
      navigate("/dashboard");
    } catch (error: any) {
      console.error(error);
      setServerError(
        error.response?.data?.message ||
          "Registration failed. Please try again.",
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
            Create an account
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Deploy short links with distributed key generation and Redis caching.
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
              Full Name
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <User className="h-4 w-4" />
              </div>
              <input
                type="text"
                placeholder="Jane Doe"
                className={`w-full text-xs sm:text-sm pl-10 pr-3 py-2.5 rounded-xl border transition-all ${
                  errors.name
                    ? "border-rose-400 focus:ring-2 focus:ring-rose-500/20"
                    : "border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                }`}
                {...register("name", {
                  required: "Name is required",
                })}
              />
            </div>
            {errors.name && (
              <span className="text-rose-500 text-xs mt-1 block">
                {errors.name.message}
              </span>
            )}
          </div>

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
                placeholder="At least 6 characters"
                className={`w-full text-xs sm:text-sm pl-10 pr-10 py-2.5 rounded-xl border transition-all ${
                  errors.password
                    ? "border-rose-400 focus:ring-2 focus:ring-rose-500/20"
                    : "border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                }`}
                {...register("password", {
                  required: "Password is required",
                  minLength: {
                    value: 6,
                    message: "Password must be at least 6 characters",
                  },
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
              "Create Account"
            )}
          </button>

          <p className="text-center text-xs text-slate-500 pt-3">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-semibold text-indigo-600 hover:text-indigo-800 hover:underline"
            >
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
};

export default RegisterPage;
