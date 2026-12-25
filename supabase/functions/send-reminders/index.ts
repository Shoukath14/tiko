// Supabase Edge Function (Deno) for sending due Web Push reminders.
// Deploy with: supabase functions deploy send-reminders
// Required secrets: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const vapidPublicKey = Deno.env.get('VAPID_PUBLIC_KEY') ?? '';
const vapidPrivateKey = Deno.env.get('VAPID_PRIVATE_KEY') ?? '';
const vapidSubject = Deno.env.get('VAPID_SUBJECT') ?? 'mailto:admin@example.com';

function nextFireDate(currentIso: string, repeat: string): string | null {
  const date = new Date(currentIso);
  if (Number.isNaN(date.getTime()) || repeat === 'none') return null;
  if (repeat === 'daily') date.setUTCDate(date.getUTCDate() + 1);
  else if (repeat === 'weekly') date.setUTCDate(date.getUTCDate() + 7);
  else if (repeat === 'monthly') date.setUTCMonth(date.getUTCMonth() + 1);
  else return null;
  return date.toISOString();
}

Deno.serve(async () => {
  if (!supabaseUrl || !serviceKey || !vapidPublicKey || !vapidPrivateKey) {
    return new Response(JSON.stringify({ error: 'Missing required secrets' }), { status: 500 });
  }

  webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);
  const supabase = createClient(supabaseUrl, serviceKey);
  const nowIso = new Date().toISOString();

  const { data: dueReminders, error } = await supabase
    .from('reminders')
    .select('*')
    .eq('enabled', true)
    .is('deleted_at', null)
    .lte('next_fire_at', nowIso)
    .limit(100);

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }

  let sentCount = 0;

  for (const rem of dueReminders ?? []) {
    const { data: subs } = await supabase
      .from('push_subscriptions')
      .select('*')
      .eq('user_id', rem.user_id)
      .is('deleted_at', null);

    for (const sub of subs ?? []) {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: sub.keys },
          JSON.stringify({
            title: 'Tiko Reminder',
            body: rem.title,
            url: rem.tracker_id ? `/tracker/${rem.tracker_id}` : '/',
          }),
        );
        sentCount += 1;
      } catch (pushErr) {
        console.error('Push failed for subscription', sub.id, pushErr);
      }
    }

    const next = nextFireDate(rem.next_fire_at, rem.repeat);
    await supabase
      .from('reminders')
      .update(
        next
          ? { next_fire_at: next, updated_at: nowIso }
          : { enabled: false, updated_at: nowIso },
      )
      .eq('user_id', rem.user_id)
      .eq('id', rem.id);
  }

  return new Response(
    JSON.stringify({ processed: (dueReminders ?? []).length, sent: sentCount }),
    { headers: { 'Content-Type': 'application/json' } },
  );
});
