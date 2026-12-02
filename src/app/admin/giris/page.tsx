import type { Metadata } from "next";
import { AdminLogin } from "@/components/orders/AdminLogin";

export const metadata: Metadata = { title: "Yönetici girişi", robots: { index: false, follow: false } };
export default function AdminLoginPage() { return <AdminLogin />; }
