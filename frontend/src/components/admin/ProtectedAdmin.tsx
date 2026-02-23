'use client';
import { ReactNode, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

// Replace with your auth logic
const useUser = () => ({
  isAdmin: true,
  name: "Admin User",
});

interface Props {
  children: ReactNode;
}

export default function ProtectedAdmin({ children }: Props) {
  const user = useUser();
  const router = useRouter();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !user.isAdmin) router.push("/auth/login");
    else setLoading(false);
  }, [user, router]);

  if (loading) return <div>Loading...</div>;
  return <>{children}</>;
}
