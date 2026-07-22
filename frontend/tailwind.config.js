/** Bảng màu/typography đều trỏ về CSS custom properties trong index.css
 *  để token là một nguồn sự thật duy nhất (dùng được cả trong CSS thuần). */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      // Màu tham chiếu tới biến ba kênh RGB kèm <alpha-value>, nhờ vậy các tiện
      // ích dạng bg-base/90 hay text-plum/85 sinh ra màu hợp lệ. Nếu trỏ thẳng
      // vào biến chứa mã hex thì mọi tiện ích có alpha sẽ hỏng âm thầm.
      colors: {
        base: 'rgb(var(--bg-primary-rgb) / <alpha-value>)',
        raised: 'rgb(var(--bg-secondary-rgb) / <alpha-value>)',
        surface: {
          DEFAULT: 'rgb(var(--surface-rgb) / <alpha-value>)',
          elevated: 'rgb(var(--surface-elevated-rgb) / <alpha-value>)',
          hover: 'rgb(var(--surface-hover-rgb) / <alpha-value>)',
        },
        // Đường kẻ đã có alpha sẵn trong token nên không nhận thêm alpha.
        line: {
          DEFAULT: 'var(--border-subtle)',
          strong: 'var(--border-strong)',
        },
        // Chữ: mực mận ba nấc đậm nhạt.
        ink: {
          DEFAULT: 'rgb(var(--text-primary-rgb) / <alpha-value>)',
          dim: 'rgb(var(--text-secondary-rgb) / <alpha-value>)',
          mute: 'rgb(var(--text-muted-rgb) / <alpha-value>)',
        },
        // Mận chín: màu neo — nút, gạch chỉ, trạng thái đang chọn.
        plum: {
          DEFAULT: 'rgb(var(--plum-rgb) / <alpha-value>)',
          deep: 'rgb(var(--plum-deep-rgb) / <alpha-value>)',
          dim: 'var(--plum-dim)',
        },
        // Hồng phấn: chỉ làm nền và vệt phủ, không bao giờ làm màu chữ.
        blush: {
          DEFAULT: 'rgb(var(--blush-rgb) / <alpha-value>)',
          wash: 'rgb(var(--blush-wash-rgb) / <alpha-value>)',
          deep: 'rgb(var(--blush-deep-rgb) / <alpha-value>)',
        },
        danger: 'rgb(var(--danger-rgb) / <alpha-value>)',
      },
      fontFamily: {
        display: ['Lora', 'Georgia', 'serif'],
        sans: ['"Be Vietnam Pro"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        read: ['"Noto Serif"', 'Georgia', 'serif'],
      },
      // Bìa truyện dùng góc vuông; radius chỉ dành cho control nhỏ và khung vòm.
      borderRadius: {
        none: '0',
        xs: '2px',
        sm: '4px',
        md: '6px',
        arch: '999px 999px 6px 6px',
      },
      transitionTimingFunction: {
        out: 'cubic-bezier(0.22, 1, 0.36, 1)',
        soft: 'cubic-bezier(0.33, 0.9, 0.4, 1)',
      },
      maxWidth: {
        shell: '1180px',
      },
    },
  },
  plugins: [],
}
