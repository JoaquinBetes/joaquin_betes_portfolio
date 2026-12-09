import { createClient } from 'npm:@supabase/supabase-js@2';

/** Cliente con service_role: las tablas no tienen policies, solo las funciones acceden. */
export const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false },
});

/** Vector en el formato que espera pgvector a través de PostgREST. */
export const toVector = (values: number[]) => `[${values.join(',')}]`;

/** Llama a una función SQL y falla con un error legible. */
export async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await db.rpc(fn, args);
  if (error) throw new Error(`${fn}: ${error.message}`);
  return data as T;
}
