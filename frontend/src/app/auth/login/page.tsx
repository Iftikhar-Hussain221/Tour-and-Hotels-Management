// app/auth/login/page.tsx
"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  // Map emails to roles
  const roleMapping: { [key: string]: string } = {
    "admin@gmail.com": "admin",
    "teacher@gmail.com": "teacher",
    "student@gmail.com": "student",
    "finance@gmail.com": "finance",
    "coordinator@gmail.com": "coordinator",
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !password) {
      setError("Please fill all fields");
      return;
    }

    // Check role from email
    const userRole = roleMapping[email.toLowerCase()];
    if (!userRole) {
      setError("Invalid email or role not recognized");
      return;
    }

    // Optionally validate password (dummy here)
    if (password !== "123456") {
      setError("Invalid password");
      return;
    }

    // Save role in localStorage for DashboardLayout
    localStorage.setItem("role", userRole);
    localStorage.setItem("email", email);
    localStorage.setItem("token", "dummyToken123");

    // Redirect to dashboard (all roles use the same layout)
    router.push("/dashboard");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-r from-purple-500 to-indigo-600">
      <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full">
        <h1 className="text-3xl font-bold text-center text-gray-800 mb-6">Login</h1>
        {error && <p className="text-red-600 mb-4 text-center">{error}</p>}
        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="block text-gray-700 mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@gmail.com"
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400"
              required
            />
          </div>
          <div>
            <label className="block text-gray-700 mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400"
              required
            />
          </div>
          <button
            type="submit"
            className="w-full bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 transition font-semibold"
          >
            Login
          </button>
        </form>
        <p className="mt-5 text-center text-gray-600">
          Forgot password?{" "}
          <span className="text-indigo-600 font-semibold cursor-pointer hover:underline">
            Click here
          </span>
        </p>
      </div>
    </div>
  );
}
