import { createClient } from 'npm:@supabase/supabase-js@2';
import nodemailer from 'npm:nodemailer@6';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: cors });

async function hash(text: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function trust(userId: string, sessionId: string, deviceId: string) {
  await db.from('devices').update({ trusted: true }).match({ user_id: userId, device_id: deviceId });
  await db.from('verified_sessions').upsert({ session_id: sessionId, user_id: userId, device_id: deviceId });
}

async function alertOwner(userId: string, email: string, name: string, code: string) {
  const mail = nodemailer.createTransport({
    host: Deno.env.get('SMTP_HOST'), port: 465, secure: true,
    auth: { user: Deno.env.get('SMTP_USER'), pass: Deno.env.get('SMTP_PASS') },
  });
  await mail.sendMail({
    from: `CampusHub <${Deno.env.get('SMTP_USER')}>`,
    to: email,
    subject: 'Someone is signing in to your CampusHub account',
    text: `A sign-in with your password started on: ${name}\n\nVerification code: ${code}\nIt expires in 10 minutes.\n\nAnyone with this code can open your account. CampusHub staff will never ask for it.\nIf this was not you, open CampusHub, tap "This isn't me" and change your password.`,
  });
  const { data } = await db.from('devices').select('push_token').match({ user_id: userId, trusted: true }).not('push_token', 'is', null);
  if (data?.length) {
    await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data.map((d) => ({ to: d.push_token, title: 'New sign-in attempt', body: `${name} is trying to sign in. Open CampusHub to approve or deny.`, sound: 'default' }))),
    }).catch(() => {});
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const token = req.headers.get('Authorization')?.replace('Bearer ', '') ?? '';
  const { data: { user } } = await db.auth.getUser(token);
  if (!user) return reply({ error: 'Sign in again.' }, 401);
  // getUser has validated the token, so its claims can be read.
  const b64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  const claims = JSON.parse(atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4)));
  const sessionId: string = claims.session_id;
  const body = await req.json();
  const uid = user.id;
  const { data: session } = await db.from('verified_sessions').select('device_id').eq('session_id', sessionId).maybeSingle();

  if (body.action === 'check') {
    const key = { user_id: uid, device_id: String(body.deviceId) };
    const { data: known } = await db.from('devices').select('trusted').match(key).maybeSingle();
    const row = { ...key, name: String(body.name).slice(0, 60), ...(body.pushToken ? { push_token: body.pushToken } : {}) };
    await db.from('devices').upsert(row);
    // An emailed code (first sign-up or forgotten password) already proves the inbox.
    const provedInbox = claims.amr?.some((m: { method: string }) => m.method === 'otp');
    if (session || known?.trusted || provedInbox) {
      await trust(uid, sessionId, key.device_id);
      return reply({ trusted: true });
    }
    const since = new Date(Date.now() - 10 * 60000).toISOString();
    const { data: recent } = await db.from('login_requests').select('id, session_id, status').eq('user_id', uid).gt('created_at', since);
    const open = recent?.find((r) => r.session_id === sessionId && r.status === 'pending');
    if (open) return reply({ trusted: false, requestId: open.id });
    if ((recent?.length ?? 0) >= 5) return reply({ error: 'Too many attempts. Try again in 10 minutes.' });
    const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0');
    const { data: created } = await db.from('login_requests')
      .insert({ user_id: uid, session_id: sessionId, device_id: key.device_id, device_name: row.name, code_hash: await hash(code) })
      .select('id').single();
    await alertOwner(uid, user.email!, row.name, code);
    return reply({ trusted: false, requestId: created!.id });
  }

  // For the device that is waiting.
  if (body.action === 'status' || body.action === 'verify') {
    const { data: r } = await db.from('login_requests').select('*').match({ id: body.requestId, user_id: uid, session_id: sessionId }).maybeSingle();
    if (!r) return reply({ status: 'expired' });
    if (r.status !== 'pending') return reply({ status: r.status });
    if (new Date(r.expires_at) < new Date()) return reply({ status: 'expired' });
    if (body.action === 'status') return reply({ status: 'pending' });
    // Count the try before comparing, and only if nobody else counted it first.
    const { data: counted } = await db.from('login_requests').update({ attempts: r.attempts + 1 })
      .match({ id: r.id, attempts: r.attempts }).lt('attempts', 5).select('id');
    if (!counted?.length) return reply({ error: 'Too many wrong codes. Sign in again.' });
    if ((await hash(String(body.code))) !== r.code_hash) return reply({ error: 'That code is not correct.' });
    await db.from('login_requests').update({ status: 'approved' }).eq('id', r.id);
    await trust(uid, sessionId, r.device_id);
    return reply({ status: 'approved' });
  }

  // Everything below needs an already verified session.
  if (!session) return reply({ trusted: false });

  if (body.action === 'pending') {
    const { data } = await db.from('login_requests').select('id, device_name').match({ user_id: uid, status: 'pending' })
      .gt('expires_at', new Date().toISOString()).order('created_at', { ascending: false }).limit(1);
    return reply({ trusted: true, request: data?.[0] ?? null });
  }
  if (body.action === 'respond') {
    const { data: r } = await db.from('login_requests').update({ status: body.approve ? 'approved' : 'denied' })
      .match({ id: body.requestId, user_id: uid, status: 'pending' }).gt('expires_at', new Date().toISOString()).select('*').maybeSingle();
    if (r && body.approve) await trust(uid, r.session_id, r.device_id);
    return reply({ ok: Boolean(r) });
  }
  if (body.action === 'list') {
    const { data } = await db.from('devices').select('device_id, name').match({ user_id: uid, trusted: true });
    return reply({ devices: data ?? [], current: session.device_id });
  }
  if (body.action === 'remove') {
    const key = { user_id: uid, device_id: String(body.target) };
    await db.from('verified_sessions').delete().match(key);
    await db.from('devices').delete().match(key);
    return reply({ ok: true });
  }
  return reply({ error: 'Unknown action.' }, 400);
});
