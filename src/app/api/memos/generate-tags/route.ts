import { GoogleGenAI, Type } from '@google/genai'
import { NextRequest, NextResponse } from 'next/server'

const MAX_TAGS = 5

export async function POST(request: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    return NextResponse.json(
      { error: 'GEMINI_API_KEY 환경 변수가 설정되어 있지 않습니다.' },
      { status: 500 },
    )
  }

  let title: string
  let content: string
  let category: string
  try {
    const body = await request.json()
    title = body.title ?? ''
    content = body.content ?? ''
    category = body.category ?? ''
  } catch {
    return NextResponse.json({ error: '잘못된 요청 형식입니다.' }, { status: 400 })
  }

  if (!title.trim() && !content.trim()) {
    return NextResponse.json(
      { error: '태그를 생성할 메모 내용이 없습니다.' },
      { status: 400 },
    )
  }

  const prompt = `아래 메모의 핵심 키워드를 태그로 추출해 주세요.
- 태그는 한국어 또는 영어 단어(약어 포함)로만 작성하세요.
- 태그 앞에 "#"을 붙이지 마세요.
- 최대 ${MAX_TAGS}개, 각 태그는 1~3 단어 이내로 간결하게 작성하세요.
- 중복 없이, 메모의 주요 주제·개념·행동을 반영하세요.

카테고리: ${category}
제목: ${title}
내용:
${content}`

  try {
    const ai = new GoogleGenAI({ apiKey })
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-lite',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseJsonSchema: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        temperature: 0.3,
        maxOutputTokens: 256,
      },
    })

    const raw: unknown = JSON.parse(response.text ?? '[]')
    const tags = normalizeTagList(raw)

    return NextResponse.json({ tags })
  } catch (error) {
    const message = error instanceof Error ? error.message : '알 수 없는 오류'
    return NextResponse.json(
      { error: `Gemini API 호출 중 오류가 발생했습니다: ${message}` },
      { status: 500 },
    )
  }
}

function normalizeTagList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []

  const seen = new Set<string>()
  const result: string[] = []

  for (const item of raw) {
    if (typeof item !== 'string') continue
    const tag = item.replace(/^#+/, '').trim()
    if (!tag) continue
    const lower = tag.toLowerCase()
    if (seen.has(lower)) continue
    seen.add(lower)
    result.push(tag)
    if (result.length >= MAX_TAGS) break
  }

  return result
}
