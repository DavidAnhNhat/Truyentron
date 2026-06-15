// Lớp nền trang trí: vầng sáng (glow) radial-gradient mềm phía trên trang.
// Thuần trình bày, không nhận sự kiện chuột, nằm dưới nội dung.

interface BackgroundGlowProps {
  /** Màu lõi của vầng sáng. Mặc định vàng ấm hợp tông sepia của app. */
  color?: string
  /** Độ đậm tổng thể (0–1). */
  opacity?: number
  className?: string
}

export function BackgroundGlow({
  color = '#FFE89A',
  opacity = 0.55,
  className = '',
}: BackgroundGlowProps) {
  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute inset-0 z-0 ${className}`}
      style={{
        backgroundImage: `radial-gradient(60rem 36rem at 50% -8%, ${color} 0%, transparent 65%)`,
        opacity,
        mixBlendMode: 'multiply',
      }}
    />
  )
}

export default BackgroundGlow
