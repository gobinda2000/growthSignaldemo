import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { createClient } from '@supabase/supabase-js';
import { serve } from '@hono/node-server';
import 'dotenv/config';

type Variables = {
  accessToken: string;
};

const app = new Hono<{ Variables: Variables }>();

app.use(
  '*',
  cors({
    origin: (origin) => origin || '*',
    allowHeaders: ['Content-Type', 'Authorization'],
    allowMethods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
    maxAge: 86400
  })
);

const SUPABASE_URL = process.env.SUPABASE_URL!;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY!;

function createSupabaseClientForUser(accessToken: string) {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    }
  });
}

app.use('/notes/*', async (c, next) => {
  const authHeader = c.req.header('Authorization') || '';
  const [scheme, token] = authHeader.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return c.json({ error: 'Missing or invalid Authorization header' }, 401);
  }

  // We trust Supabase to validate and enforce RLS using this access token.
  c.set('accessToken', token);
  await next();
});

app.get('/notes', async (c) => {
  const accessToken = c.get('accessToken');
  const supabase = createSupabaseClientForUser(accessToken);

  const { data, error } = await supabase
    .from('notes')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error(error);
    return c.json({ error: error.message }, 500);
  }

  return c.json(data);
});

app.post('/notes', async (c) => {
  const accessToken = c.get('accessToken');
  const supabase = createSupabaseClientForUser(accessToken);

  const body = await c.req.json<{ content?: string }>();
  const content = body.content?.trim();

  if (!content) {
    return c.json({ error: 'Content is required' }, 400);
  }

  const { data, error } = await supabase
    .from('notes')
    .insert({ content })
    .select('*')
    .single();

  if (error) {
    console.error(error);
    return c.json({ error: error.message }, 500);
  }

  return c.json(data, 201);
});

app.delete('/notes/:id', async (c) => {
  const accessToken = c.get('accessToken');
  const supabase = createSupabaseClientForUser(accessToken);

  const id = c.req.param('id');

  const { error } = await supabase.from('notes').delete().eq('id', id);

  if (error) {
    console.error(error);
    return c.json({ error: error.message }, 500);
  }

  return c.json({ success: true });
});

app.get('/', (c) => c.text('Notes API is running'));

const port = Number(process.env.PORT) || 3001;
console.log(`Server listening on port ${port}`);

serve({
  fetch: app.fetch,
  port
});

