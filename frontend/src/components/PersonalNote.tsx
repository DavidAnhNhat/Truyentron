import { useReveal } from '../hooks/useReveal'

/** Dải lặng giữa chỉ mục và chân trang.
 *
 *  Không có nút, không có số liệu — chỉ một tấm ảnh và một câu. Nó tồn tại để
 *  trang có một nhịp nghỉ trước khi hết, và để chỗ này thuộc về một người cụ
 *  thể chứ không phải "thư viện truyện" nói chung. */
export function PersonalNote() {
  const containerRef = useReveal<HTMLElement>()

  return (
    <section ref={containerRef} className="border-y border-line bg-blush-wash/70">
      <div className="shell">
        <div className="grid items-center gap-9 py-14 sm:grid-cols-[minmax(0,168px)_1fr] sm:gap-12 sm:py-16 lg:gap-16 lg:py-20">
          <div data-reveal className="relative w-[46vw] max-w-[168px] sm:w-full">
            {/* Khung chỉ lệch ra sau ảnh — kiểu đóng khung của trang in, thay
                cho việc đổ bóng để tạo lớp */}
            <span
              aria-hidden
              className="absolute -bottom-2.5 -right-2.5 h-full w-full border border-line-strong"
            />
            <div className="relative overflow-hidden bg-surface" style={{ aspectRatio: '3 / 4' }}>
              <img
                src="/tron/tron-bien.jpg"
                alt="Tròn ở biển"
                width={420}
                height={560}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
                // Ảnh gốc ngả xanh lạnh; hạ bão hoà và phủ một lớp ấm để nó
                // đứng chung được với phần còn lại của trang.
                style={{ filter: 'saturate(0.78) contrast(1.03) brightness(1.02)', objectPosition: '50% 38%' }}
              />
              <span
                aria-hidden
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(165deg, rgb(252 214 232 / 0.34) 0%, rgb(252 182 219 / 0.16) 45%, rgb(119 63 71 / 0.16) 100%)',
                }}
              />
            </div>
          </div>

          <div data-reveal style={{ '--reveal-delay': '120ms' } as React.CSSProperties}>
            <div className="flex items-center gap-3">
              <span aria-hidden className="h-px w-7 bg-plum/45" />
              <p className="eyebrow">Ghi chú nhỏ</p>
            </div>
            <p className="mt-5 max-w-[24ch] font-display text-[clamp(1.5rem,3.4vw,2.1rem)] leading-[1.3] text-ink">
              Khuya rồi, đọc nốt trang này thôi rồi ngủ nhé.
            </p>
            <p className="mt-4 max-w-[46ch] text-sm leading-[1.85] text-ink-dim">
              Truyện vẫn nằm đây đợi, mai mở lại vẫn còn nguyên. Đừng thức muộn quá,
              mắt nhắm không nổi thì cứ để dành mai đọc tiếp, được không?
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
