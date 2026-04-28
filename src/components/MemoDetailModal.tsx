'use client'

import { useState, useEffect, useCallback } from 'react'
import { Memo, MEMO_CATEGORIES } from '@/types/memo'
import Modal from '@/components/Modal'
import MarkdownViewer from '@/components/MarkdownViewer'
import { summarizeMemo } from '@/app/actions/memos'

interface MemoDetailModalProps {
  memo: Memo | null
  isOpen: boolean
  onClose: () => void
  onEdit: (memo: Memo) => void
  onDelete: (id: string) => void | Promise<void>
}

export default function MemoDetailModal({
  memo,
  isOpen,
  onClose,
  onEdit,
  onDelete,
}: MemoDetailModalProps) {
  const [summary, setSummary] = useState<string | null>(null)
  const [summaryLoading, setSummaryLoading] = useState(false)
  const [summaryError, setSummaryError] = useState<string | null>(null)

  useEffect(() => {
    setSummary(null)
    setSummaryError(null)
    setSummaryLoading(false)
  }, [memo?.id])
  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const getCategoryColor = (category: string) => {
    const colors = {
      personal: 'bg-blue-100 text-blue-800',
      work: 'bg-green-100 text-green-800',
      study: 'bg-purple-100 text-purple-800',
      idea: 'bg-yellow-100 text-yellow-800',
      other: 'bg-gray-100 text-gray-800',
    }
    return colors[category as keyof typeof colors] || colors.other
  }

  const handleSummarize = useCallback(async () => {
    if (!memo) return
    setSummaryLoading(true)
    setSummaryError(null)
    setSummary(null)
    try {
      const result = await summarizeMemo(memo.id)
      setSummary(result)
    } catch (error) {
      setSummaryError(
        error instanceof Error ? error.message : '요약 중 오류가 발생했습니다.',
      )
    } finally {
      setSummaryLoading(false)
    }
  }, [memo])

  const handleEdit = () => {
    if (!memo) return
    onEdit(memo)
    onClose()
  }

  const handleDelete = () => {
    if (!memo) return
    if (window.confirm('정말로 이 메모를 삭제하시겠습니까?')) {
      onDelete(memo.id)
    }
  }

  if (!memo) return null

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="메모 상세">
      <div className="space-y-4">
        <div className="flex flex-wrap items-start gap-2">
          <span
            className={`shrink-0 px-2 py-1 rounded-full text-xs font-medium ${getCategoryColor(memo.category)}`}
          >
            {MEMO_CATEGORIES[memo.category as keyof typeof MEMO_CATEGORIES] ||
              memo.category}
          </span>
        </div>

        <h3 className="text-lg font-semibold text-gray-900 leading-snug">
          {memo.title}
        </h3>

        <div className="text-xs text-gray-500 space-y-1">
          <p>작성: {formatDate(memo.createdAt)}</p>
          <p>수정: {formatDate(memo.updatedAt)}</p>
        </div>

        <div className="max-h-[min(40vh,24rem)] overflow-y-auto border border-gray-100 rounded-lg p-3 bg-gray-50">
          <MarkdownViewer content={memo.content} />
        </div>

        {memo.tags.length > 0 && (
          <div className="flex gap-2 flex-wrap">
            {memo.tags.map((tag, index) => (
              <span
                key={index}
                className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-md"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}

        <div className="pt-2">
          <button
            type="button"
            onClick={handleSummarize}
            disabled={summaryLoading}
            data-testid="summarize-btn"
            className="w-full inline-flex justify-center items-center gap-2 px-4 py-2 bg-violet-600 text-white hover:bg-violet-700 disabled:opacity-60 disabled:cursor-not-allowed rounded-lg transition-colors font-medium"
          >
            {summaryLoading ? (
              <>
                <svg
                  className="w-4 h-4 animate-spin"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                  />
                </svg>
                요약 중...
              </>
            ) : (
              <>
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
                  />
                </svg>
                AI 요약
              </>
            )}
          </button>

          {summaryError && (
            <p
              data-testid="summary-error"
              className="mt-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2"
            >
              {summaryError}
            </p>
          )}

          {summary && (
            <div
              data-testid="summary-result"
              className="mt-2 bg-violet-50 border border-violet-200 rounded-lg px-3 py-2"
            >
              <p className="text-xs font-semibold text-violet-700 mb-1">AI 요약</p>
              <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
                {summary}
              </p>
            </div>
          )}
        </div>

        <div className="flex gap-3 pt-4 border-t border-gray-200">
          <button
            type="button"
            onClick={handleEdit}
            className="flex-1 inline-flex justify-center items-center px-4 py-2 bg-blue-600 text-white hover:bg-blue-700 rounded-lg transition-colors font-medium"
          >
            편집
          </button>
          <button
            type="button"
            onClick={handleDelete}
            className="flex-1 inline-flex justify-center items-center px-4 py-2 border border-red-300 text-red-700 hover:bg-red-50 rounded-lg transition-colors font-medium"
          >
            삭제
          </button>
        </div>
      </div>
    </Modal>
  )
}
