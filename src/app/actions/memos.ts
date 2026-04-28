'use server'

import { v4 as uuidv4 } from 'uuid'
import { GoogleGenAI } from '@google/genai'
import { Memo, MemoFormData } from '@/types/memo'
import { createSupabaseServerClient, rowToMemo, MemoRow } from '@/utils/supabase/server'

export async function getMemos(): Promise<Memo[]> {
  const supabase = createSupabaseServerClient()
  const { data, error } = await supabase
    .from('memos')
    .select('*')
    .order('created_at', { ascending: false })

  // #region agent log
  fetch('http://127.0.0.1:7604/ingest/b2648f57-0c0d-4952-91fb-a9964b901dd8',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'1ed782'},body:JSON.stringify({sessionId:'1ed782',location:'memos.ts:getMemos',message:'supabase query result',data:{hasError:!!error,errorMessage:error?.message,errorCode:error?.code,errorDetails:error?.details,dataCount:data?.length},timestamp:Date.now(),hypothesisId:'A-D'})}).catch(()=>{});
  // #endregion

  if (error) {
    throw new Error(`메모 조회 실패: ${error.message}`)
  }

  return (data as MemoRow[]).map(rowToMemo)
}

export async function createMemo(formData: MemoFormData): Promise<Memo> {
  const supabase = createSupabaseServerClient()
  const id = uuidv4()
  const now = new Date().toISOString()

  const { data, error } = await supabase
    .from('memos')
    .insert({
      id,
      title: formData.title,
      content: formData.content,
      category: formData.category,
      tags: formData.tags,
      created_at: now,
      updated_at: now,
    })
    .select()
    .single()

  if (error) {
    throw new Error(`메모 생성 실패: ${error.message}`)
  }

  return rowToMemo(data as MemoRow)
}

export async function updateMemo(id: string, formData: MemoFormData): Promise<Memo> {
  const supabase = createSupabaseServerClient()

  const { data, error } = await supabase
    .from('memos')
    .update({
      title: formData.title,
      content: formData.content,
      category: formData.category,
      tags: formData.tags,
    })
    .eq('id', id)
    .select()
    .single()

  if (error) {
    throw new Error(`메모 수정 실패: ${error.message}`)
  }

  return rowToMemo(data as MemoRow)
}

export async function deleteMemo(id: string): Promise<void> {
  const supabase = createSupabaseServerClient()

  const { error } = await supabase.from('memos').delete().eq('id', id)

  if (error) {
    throw new Error(`메모 삭제 실패: ${error.message}`)
  }
}

export async function clearAllMemos(): Promise<void> {
  const supabase = createSupabaseServerClient()

  const { error } = await supabase.from('memos').delete().neq('id', '')

  if (error) {
    throw new Error(`전체 메모 삭제 실패: ${error.message}`)
  }
}

export async function summarizeMemo(id: string): Promise<string> {
  const supabase = createSupabaseServerClient()

  const { data, error } = await supabase
    .from('memos')
    .select('title, content')
    .eq('id', id)
    .single()

  if (error || !data) {
    throw new Error('메모를 찾을 수 없습니다.')
  }

  const { title, content } = data as Pick<MemoRow, 'title' | 'content'>

  if (!title?.trim() && !content?.trim()) {
    throw new Error('요약할 메모 내용이 없습니다.')
  }

  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY 환경 변수가 설정되어 있지 않습니다.')
  }

  const prompt = `아래 메모를 3~5문장의 한국어로 간결하게 요약해 주세요. 원문에 없는 내용은 추가하지 마세요.

제목: ${title}

내용:
${content}`

  const ai = new GoogleGenAI({ apiKey })
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-lite',
    contents: prompt,
    config: {
      temperature: 0.3,
      maxOutputTokens: 512,
    },
  })

  return response.text ?? ''
}
