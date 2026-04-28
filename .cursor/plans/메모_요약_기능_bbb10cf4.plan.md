---
name: 메모 요약 기능
overview: 메모 상세보기 모달에 Gemini 기반 요약 버튼과 결과 영역을 추가하고, Next.js API Route에서 Google Gen AI SDK를 호출하도록 구성합니다. API 키는 서버 환경 변수로만 읽고, `.env.example`에 필요한 키 이름을 문서화합니다.
todos:
  - id: add-sdk
    content: "`@google/genai` 의존성을 설치하고 잠금 파일을 갱신한다."
    status: completed
  - id: add-api-route
    content: "`src/app/api/memos/summarize/route.ts`에 Gemini 요약 API Route를 추가한다."
    status: completed
  - id: update-detail-modal
    content: "`MemoDetailModal`에 요약 요청 버튼과 결과/로딩/오류 UI를 추가한다."
    status: completed
  - id: add-env-example
    content: "`.env.example`에 `GEMINI_API_KEY` 예시를 추가한다."
    status: completed
  - id: verify
    content: 린트와 빌드로 변경 사항을 검증한다.
    status: completed
isProject: false
---

# 메모 요약 기능 구현 계획

## 목표
- 메모 상세보기(`MemoDetailModal`)에서 현재 메모 제목/본문을 LLM으로 요약할 수 있는 기능을 추가합니다.
- Google Gemini SDK 패키지 `@google/genai`를 설치하고, 모델은 `gemini-2.5-flash-lite`를 사용합니다.
- API 키는 클라이언트에 노출하지 않고 서버 API Route에서만 사용하며, `.env.example`을 새로 만듭니다.

## Context7 확인 내용
- Context7에서 `/googleapis/js-genai` 문서를 확인했습니다.
- SDK 사용 패턴은 `import { GoogleGenAI } from '@google/genai'`, `new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })`, `ai.models.generateContent({ model, contents, config })`, `response.text` 기반입니다.

## 변경 대상
- [`package.json`](package.json): `@google/genai` 의존성 추가
- [`package-lock.json`](package-lock.json): 의존성 잠금 파일 갱신
- [`src/app/api/memos/summarize/route.ts`](src/app/api/memos/summarize/route.ts): 신규 API Route 추가
- [`src/components/MemoDetailModal.tsx`](src/components/MemoDetailModal.tsx): 요약 버튼, 로딩/오류/결과 UI 추가
- [`.env.example`](.env.example): `GEMINI_API_KEY=` 예시 추가

## 구현 방식
1. 서버 API Route 추가
- `POST /api/memos/summarize`를 만들고 `{ title, content }` JSON을 입력받습니다.
- `GEMINI_API_KEY`가 없으면 `500`, 제목/본문이 비어 있으면 `400`을 반환합니다.
- `GoogleGenAI`로 `gemini-2.5-flash-lite`를 호출하고 한국어 요약을 반환합니다.
- 프롬프트는 메모 앱에 맞게 짧고 실용적인 한국어 요약을 요구하되, 원문에 없는 내용을 만들지 않도록 제한합니다.

2. 상세보기 UI 연결
- `MemoDetailModal`에 `useState` 기반으로 `summary`, `summaryLoading`, `summaryError` 상태를 추가합니다.
- “AI 요약” 버튼을 추가하고 클릭 시 API Route를 호출합니다.
- 로딩 중 버튼 비활성화, 실패 메시지 표시, 성공 시 요약 박스를 표시합니다.
- 모달에서 다른 메모를 열거나 닫을 때 이전 요약 상태가 남지 않도록 초기화합니다.

3. 환경 변수 예시
- `.env.example`에 아래 키를 추가합니다.

```env
GEMINI_API_KEY=your-gemini-api-key
```

4. 검증
- `npm run lint`로 TypeScript/ESLint 문제를 확인합니다.
- 가능하면 `npm run build`로 Next.js API Route와 클라이언트 컴포넌트 빌드를 확인합니다.
- 수동 확인: 메모 상세 모달에서 “AI 요약” 클릭 시 요약/로딩/오류 상태가 정상 표시되는지 확인합니다.

## 주의사항
- API 키 보호를 위해 `NEXT_PUBLIC_` 환경 변수는 사용하지 않습니다.
- 클라이언트 컴포넌트에서는 Gemini SDK를 import하지 않습니다.
- 기존 LocalStorage 기반 메모 저장 구조는 변경하지 않습니다.