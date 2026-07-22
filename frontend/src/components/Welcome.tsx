/** Lời chào đổi theo giờ trong ngày. Trang này gần như chỉ một người mở, nên
 *  câu chào đúng buổi làm nó giống một chỗ quen hơn là một trang web. */
function greeting(now = new Date()): string {
  const hour = now.getHours()
  if (hour < 5) return 'Khuya rồi đó'
  if (hour < 11) return 'Chào buổi sáng'
  if (hour < 14) return 'Chào buổi trưa'
  if (hour < 18) return 'Chào buổi chiều'
  return 'Chào buổi tối'
}

/** Mở đầu trang chủ: một lời chào, một câu hỏi, và một tấm ảnh.
 *
 *  Bố cục lệch — chữ chiếm bên trái rộng hơn, ảnh neo bên phải và thụt xuống
 *  một nhịp — để màn hình đầu giống trang mở của một cuốn sổ chứ không giống
 *  banner cân đối của trang giới thiệu sản phẩm. */
export function Welcome() {
  return (
    <section className="shell relative pb-14 pt-28 sm:pb-16 sm:pt-32 lg:pb-20 lg:pt-36">
      <div className="grid items-end gap-12 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-7">
          <p
            data-reveal-immediate
            className="eyebrow"
          >
            {greeting()}, Tròn
          </p>

          <h1
            data-reveal-immediate
            style={{ '--reveal-delay': '90ms' } as React.CSSProperties}
            className="mt-5 max-w-[15ch] font-display text-[clamp(2.4rem,6.4vw,4rem)] font-medium leading-[1.08] tracking-[-0.018em] text-ink"
          >
            Hôm nay mình đọc gì nhỉ?
          </h1>

          <p
            data-reveal-immediate
            style={{ '--reveal-delay': '190ms' } as React.CSSProperties}
            className="mt-7 max-w-[42ch] text-[0.9375rem] leading-[1.8] text-ink-dim"
          >
            Một góc nhỏ kê sẵn ghế, đèn để vừa đủ sáng. Không quảng cáo, không ai
            làm phiền — truyện dừng ở đâu thì lần sau mở lại đúng chỗ đó.
          </p>
        </div>

        {/* Ảnh neo bên phải, thụt xuống một nhịp so với chữ */}
        <div
          data-reveal-immediate
          style={{ '--reveal-delay': '280ms' } as React.CSSProperties}
          className="lg:col-span-5"
        >
          <Portrait />
        </div>
      </div>
    </section>
  )
}

/** Khung vòm: bo tròn hẳn cạnh trên, vuông cạnh dưới — như một ô cửa sổ nhỏ.
 *  Một mảng hồng lệch phía sau tạo chiều sâu mà không cần đổ bóng. */
function Portrait() {
  return (
    <div className="relative mx-auto w-[58vw] max-w-[240px] sm:max-w-[264px] lg:mr-0 lg:w-full">
      {/* Mảng hồng lệch xuống dưới bên trái, đúng hình vòm nhưng lớn hơn chút */}
      <span
        aria-hidden
        className="absolute -bottom-3 -left-3 h-full w-full rounded-arch bg-blush/45"
      />

      <div className="arch relative border border-line-strong bg-surface-elevated">
        <img
          src="/tron/tron-chan-dung.jpg"
          alt="Tròn"
          width={480}
          height={640}
          loading="eager"
          decoding="async"
          className="block h-full w-full object-cover"
          style={{ aspectRatio: '3 / 4' }}
        />
        {/* Vệt mận rất nhạt kéo ảnh về đúng tông của trang */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgb(252 182 219 / 0.14) 0%, transparent 42%, rgb(119 63 71 / 0.12) 100%)',
          }}
        />
      </div>
    </div>
  )
}
