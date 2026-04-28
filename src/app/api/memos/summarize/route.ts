import { GoogleGenAI } from '@google/genai'
import { NextRequest, NextResponse } from 'next/server'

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
  try {
    const body = await request.json()
    title = body.title
    content = body.content
  } catch {
    return NextResponse.json({ error: '잘못된 요청 형식입니다.' }, { status: 400 })
  }

  if (!title?.trim() && !content?.trim()) {
    return NextResponse.json(
      { error: '요약할 메모 내용이 없습니다.' },
      { status: 400 },
    )
  }

  const prompt = `아래 메모를 3~5문장의 한국어로 간결하게 요약해 주세요. 원문에 없는 내용은 추가하지 마세요.

제목: ${title}

내용:
${content}`

  try {
    const ai = new GoogleGenAI({ apiKey })
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-lite',
      contents: prompt,
      config: {
        temperature: 0.3,
        maxOutputTokens: 512,
      },
    })

    return NextResponse.json({ summary: response.text })
  } catch (error) {
    const message = error instanceof Error ? error.message : '알 수 없는 오류'
    return NextResponse.json(
      { error: `Gemini API 호출 중 오류가 발생했습니다: ${message}` },
      { status: 500 },
    )
  }
}
