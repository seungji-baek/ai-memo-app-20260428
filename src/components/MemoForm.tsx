'use client'

import { useState, useEffect } from 'react'
import {
  Memo,
  MemoFormData,
  MEMO_CATEGORIES,
  DEFAULT_CATEGORIES,
} from '@/types/memo'
import Modal from '@/components/Modal'
import MarkdownViewer from '@/components/MarkdownViewer'

interface MemoFormProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: MemoFormData) => void | Promise<void>
  editingMemo?: Memo | null
}

export default function MemoForm({
  isOpen,
  onClose,
  onSubmit,
  editingMemo,
}: MemoFormProps) {
  const [formData, setFormData] = useState<MemoFormData>({
    title: '',
    content: '',
    category: 'personal',
    tags: [],
  })
  const [tagInput, setTagInput] = useState('')
  const [previewMode, setPreviewMode] = useState(false)
  const [tagsLoading, setTagsLoading] = useState(false)
  const [tagsError, setTagsError] = useState<string | null>(null)

  // 편집 모드일 때 폼 데이터 설정
  useEffect(() => {
    if (editingMemo) {
      setFormData({
        title: editingMemo.title,
        content: editingMemo.content,
        category: editingMemo.category,
        tags: editingMemo.tags,
      })
    } else {
      setFormData({
        title: '',
        content: '',
        category: 'personal',
        tags: [],
      })
    }
    setTagInput('')
    setPreviewMode(false)
    setTagsError(null)
  }, [editingMemo, isOpen])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.title.trim() || !formData.content.trim()) {
      alert('제목과 내용을 모두 입력해주세요.')
      return
    }

    let finalTags = formData.tags

    if (!editingMemo) {
      setTagsLoading(true)
      setTagsError(null)
      try {
        const res = await fetch('/api/memos/generate-tags', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: formData.title,
            content: formData.content,
            category: formData.category,
          }),
        })
        const data = await res.json()
        if (res.ok && Array.isArray(data.tags)) {
          const manualLower = new Set(formData.tags.map(t => t.toLowerCase()))
          const merged = [
            ...formData.tags,
            ...data.tags.filter(
              (t: string) => !manualLower.has(t.toLowerCase()),
            ),
          ]
          finalTags = merged
        } else {
          setTagsError(data.error ?? '태그 자동생성에 실패했습니다. 수동 태그로 저장합니다.')
        }
      } catch {
        setTagsError('태그 자동생성 중 네트워크 오류가 발생했습니다. 수동 태그로 저장합니다.')
      } finally {
        setTagsLoading(false)
      }
    }

    onSubmit({ ...formData, tags: finalTags })
    onClose()
  }

  const handleAddTag = () => {
    const tag = tagInput.trim()
    if (tag && !formData.tags.includes(tag)) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, tag],
      }))
      setTagInput('')
    }
  }

  const handleRemoveTag = (tagToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove),
    }))
  }

  const handleTagInputKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleAddTag()
    }
  }

  const modalTitle = editingMemo ? '메모 편집' : '새 메모 작성'

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={modalTitle} size="xl">
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* 제목 */}
        <div>
          <label
            htmlFor="title"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            제목 *
          </label>
          <input
            type="text"
            id="title"
            value={formData.title}
            onChange={e =>
              setFormData(prev => ({
                ...prev,
                title: e.target.value,
              }))
            }
            className="placeholder-gray-400 text-gray-400 w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
            placeholder="메모 제목을 입력하세요"
            required
          />
        </div>

        {/* 카테고리 */}
        <div>
          <label
            htmlFor="category"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            카테고리
          </label>
          <select
            id="category"
            value={formData.category}
            onChange={e =>
              setFormData(prev => ({
                ...prev,
                category: e.target.value,
              }))
            }
            className="text-gray-400 w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
          >
            {DEFAULT_CATEGORIES.map(category => (
              <option key={category} value={category}>
                {MEMO_CATEGORIES[category]}
              </option>
            ))}
          </select>
        </div>

        {/* 내용 */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label
              htmlFor="content"
              className="block text-sm font-medium text-gray-700"
            >
              내용 *
            </label>
            <div className="flex rounded-lg border border-gray-300 overflow-hidden text-xs">
              <button
                type="button"
                onClick={() => setPreviewMode(false)}
                className={`px-3 py-1 transition-colors ${
                  !previewMode
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-600 hover:bg-gray-50'
                }`}
              >
                작성
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode(true)}
                className={`px-3 py-1 transition-colors ${
                  previewMode
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-600 hover:bg-gray-50'
                }`}
              >
                미리보기
              </button>
            </div>
          </div>

          {previewMode ? (
            <div className="w-full min-h-[13rem] px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 overflow-y-auto">
              <MarkdownViewer content={formData.content} />
            </div>
          ) : (
            <textarea
              id="content"
              value={formData.content}
              onChange={e =>
                setFormData(prev => ({
                  ...prev,
                  content: e.target.value,
                }))
              }
              className="placeholder-gray-400 text-gray-700 w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors resize-none"
              placeholder="메모 내용을 입력하세요 (마크다운 문법 지원)"
              rows={8}
              required
            />
          )}
        </div>

        {/* 태그 */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            태그
          </label>
          <div className="flex gap-2 mb-3">
            <input
              type="text"
              value={tagInput}
              onChange={e => setTagInput(e.target.value)}
              onKeyDown={handleTagInputKeyDown}
              className="placeholder-gray-400 text-black flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              placeholder="태그를 입력하고 Enter를 누르세요"
            />
            <button
              type="button"
              onClick={handleAddTag}
              className="px-4 py-2 bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors"
            >
              추가
            </button>
          </div>

          {/* 태그 목록 */}
          {formData.tags.length > 0 && (
            <div className="flex gap-2 flex-wrap">
              {formData.tags.map((tag, index) => (
                <span
                  key={index}
                  className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-800 text-sm rounded-full"
                >
                  #{tag}
                  <button
                    type="button"
                    onClick={() => handleRemoveTag(tag)}
                    className="text-blue-600 hover:text-blue-800"
                  >
                    <svg
                      className="w-3 h-3"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* 태그 자동생성 오류 안내 */}
        {tagsError && (
          <p className="text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            {tagsError}
          </p>
        )}

        {/* 버튼 */}
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={tagsLoading}
            className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-60 disabled:cursor-not-allowed rounded-lg transition-colors"
          >
            취소
          </button>
          <button
            type="submit"
            disabled={tagsLoading}
            data-testid="submit-memo-btn"
            className="flex-1 inline-flex justify-center items-center gap-2 px-4 py-2 bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed rounded-lg transition-colors"
          >
            {tagsLoading ? (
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
                태그 생성 중...
              </>
            ) : editingMemo ? (
              '수정하기'
            ) : (
              '저장하기'
            )}
          </button>
        </div>
      </form>
    </Modal>
  )
}
