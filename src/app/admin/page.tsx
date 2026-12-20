import type { Metadata } from 'next';
import AdminDashboard from '@/components/AdminDashboard';

export const metadata: Metadata = {
  title: 'Super Admin Dashboard — FIND ME',
  description: 'FIND ME Super Admin portal for live group monitoring, Bin management, and audit logs.',
};

export default function AdminPage() {
  return <AdminDashboard />;
}
