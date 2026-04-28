import { createClient, SupabaseClient } from '@supabase/supabase-js'
import { Memo } from '@/types/memo'

export type MemoRow = {
  id: string
  title: string
  content: string
  category: string
  tags: string[]
  created_at: string
  updated_at: string
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function createSupabaseServerClient(): SupabaseClient<any, 'public', any> {
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY

  // #region agent log
  fetch('http://127.0.0.1:7604/ingest/b2648f57-0c0d-4952-91fb-a9964b901dd8',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'1ed782'},body:JSON.stringify({sessionId:'1ed782',location:'server.ts:createSupabaseServerClient',message:'env var state',data:{urlPresent:!!url,urlValue:url,keyPresent:!!key,keyIsPlaceholder:key==='your-supabase-service-role-key',keyLength:key?.length},timestamp:Date.now(),hypothesisId:'A-B-C'})}).catch(()=>{});
  // #endregion

  if (!url || !key) {
    throw new Error(
      'SUPABASE_URL 또는 SUPABASE_SERVICE_ROLE_KEY 환경변수가 설정되어 있지 않습니다.',
    )
  }

  return createClient(url, key, { auth: { persistSession: false } })
}

export function rowToMemo(row: MemoRow): Memo {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    category: row.category,
    tags: row.tags,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}
