import { useState } from 'react'
import { coverAt, initialsOf } from '../../lib/format'

interface CoverProps {
  src?: string | null
  title: string
  /** Bề ngang thật khi render, dùng để xin đúng cỡ ảnh từ CDN. */
  width: number
  className?: string
  /** Ảnh bìa đầu trang không nên lazy — nó là nội dung chính của màn hình đầu. */
  priority?: boolean
}

/** Ô ảnh bìa tỉ lệ 2:3 cố định.
 *  Khung giữ nguyên kích thước kể cả khi ảnh chưa tải hoặc tải hỏng, nên
 *  danh sách không bao giờ bị nhảy layout. Góc vuông: bìa sách vốn vuông. */
export function Cover({ src, title, width, className = '', priority = false }: CoverProps) {
  const [failed, setFailed] = useState(false)
  const resolved = failed ? undefined : coverAt(src, width)

  return (
    <div
      className={`relative overflow-hidden bg-blush-wash ${className}`}
      style={{ aspectRatio: '2 / 3' }}
    >
      {resolved ? (
        <img
          src={resolved}
          alt=""
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        // Không có bìa thì để chữ đầu trên nền hồng nhạt — trông như một cuốn
        // bìa trơn trên kệ, chứ không phải một ô ảnh hỏng.
        <div className="flex h-full w-full items-center justify-center bg-blush-wash">
          <span className="font-display text-2xl text-plum/45">{initialsOf(title)}</span>
        </div>
      )}
    </div>
  )
}
