import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { TimeOffClient } from './TimeOffClient';

export default async function TimeOffPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  const [{ data: currentUser }, { data: holidays }] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user.id).single(),
    supabase.from('holidays').select('*').gte('date', new Date().toISOString().split('T')[0]).order('date').limit(10),
  ]);

  if (!currentUser) redirect('/auth/login');

  return <TimeOffClient currentUser={currentUser as any} holidays={holidays ?? []} />;
}
