import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { TimeOffClient } from './TimeOffClient';

export default async function TimeOffPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  const { data: currentUser } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (!currentUser) redirect('/auth/login');

  const isAdmin = currentUser.role === 'admin';

  // Fetch initial leave requests on the server
  let leaveQuery = supabase
    .from('leave_requests')
    .select('*, profiles!employee_id(id, full_name, employee_id, avatar_url)')
    .order('created_at', { ascending: false });

  if (!isAdmin) {
    leaveQuery = leaveQuery.eq('employee_id', user.id);
  }

  const [{ data: initialRequests, error: reqError }, { data: initialBalances }, { data: holidays }] = await Promise.all([
    leaveQuery,
    supabase.from('leave_balances').select('*').eq('employee_id', user.id),
    supabase.from('holidays').select('*').gte('date', new Date().toISOString().split('T')[0]).order('date').limit(10),
  ]);

  // If ambiguous embedding occurs, fallback gracefully to clean query
  let finalRequests = initialRequests;
  if (reqError || !finalRequests) {
    let fallbackQuery = supabase
      .from('leave_requests')
      .select('*')
      .order('created_at', { ascending: false });

    if (!isAdmin) {
      fallbackQuery = fallbackQuery.eq('employee_id', user.id);
    }
    const { data: fallbackData } = await fallbackQuery;
    finalRequests = fallbackData;
  }

  return (
    <TimeOffClient
      currentUser={currentUser as any}
      initialRequests={(finalRequests as any) ?? []}
      initialBalances={initialBalances ?? []}
      holidays={holidays ?? []}
    />
  );
}
