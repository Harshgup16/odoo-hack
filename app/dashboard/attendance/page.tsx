import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { AttendanceClient } from './AttendanceClient';

export default async function AttendancePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  const { data: currentUser } = await supabase.from('profiles').select('*').eq('id', user.id).single();
  if (!currentUser) redirect('/auth/login');

  return <AttendanceClient currentUser={currentUser as any} />;
}
