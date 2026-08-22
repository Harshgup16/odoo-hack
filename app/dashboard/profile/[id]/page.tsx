import { createClient } from '@/lib/supabase/server';
import { redirect, notFound } from 'next/navigation';
import { ProfileClient } from './ProfileClient';

export default async function ProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  const [{ data: profile }, { data: currentUser }, { data: salary }] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', id).single(),
    supabase.from('profiles').select('*').eq('id', user.id).single(),
    supabase.from('salary').select('*').eq('employee_id', id).single(),
  ]);

  if (!profile || !currentUser) notFound();

  // Non-admin can only view own profile
  if (currentUser.role !== 'admin' && id !== user.id) {
    redirect(`/dashboard/profile/${user.id}`);
  }

  return <ProfileClient profile={profile as any} salary={salary as any} currentUser={currentUser as any} />;
}
