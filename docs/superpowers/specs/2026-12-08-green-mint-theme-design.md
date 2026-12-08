# Chế độ giao diện "xanh bạc hà" (mint) — thiết kế ngắn

- Ngày: 2026-12-08
- Trạng thái: chờ duyệt
- Phạm vi: một thay đổi nhỏ (theme thứ 3), không đụng dữ liệu người dùng

## Ý định và lý do

Thêm chế độ giao diện thứ ba, tông xanh bạc hà tươi/sạch, để app bớt cảm giác
tím–indigo và dịu mắt hơn khi dùng buổi tối. Người dùng chọn hướng **A — sáng
xanh bạc hà**, lý do nêu ra: *đỡ mỏi mắt buổi tối, app trông tự nhiên/thư giãn
hơn*.

Vì lý do là "đỡ mỏi mắt", chế độ xanh dùng nền trắng ngả xanh **không chói**
(`#eef6f1`), thẻ `#f7fcf9` thay vì trắng tinh, chữ xanh–đen đậm để tương phản
cao. Đây vẫn là chế độ sáng (không phải dark), nên buổi tối sẽ dễ chịu hơn
trắng tinh nhưng vẫn sáng hơn dark; nếu sau này cần bản xanh–tối thì làm tiếp
như một chế độ thứ tư.

## Mục tiêu

- Có chế độ thứ 3 `mint`, chuyển được bằng nút theme hiện có (vòng
  dark → light → mint).
- Dark và light **giữ nguyên từng pixel** như hiện tại.
- Lưu lựa chọn như cũ (`profiles.theme` trên Supabase), người dùng cũ không cần
  migrate.
- Toàn bộ app đổi màu, không chỉ vài nút: nền, chữ, viền, điểm nhấn.

## Không làm (non-goals)

- Không thêm trang Cài đặt / bộ chọn 4 chế độ.
- Không đổi cấu trúc layout, component, hay logic học tập.
- Không sửa 413 chỗ `dark:` rải khắp ~20 component.
- Không thêm theme "xanh tối" (dark green) trong lần này.

## Chống mục tiêu (anti-goals)

- Chế độ xanh chỉ đổi màu vài nút primary trong khi nền vẫn xám trung tính —
  như vậy không phải "xanh tươi".
- Làm dark/light lệch màu dù chỉ một sắc độ.
- Dùng filter `hue-rotate` — ảnh minh họa, màu trạng thái (đỏ/vàng) sẽ bị bóp
  méo, độ tương phản không kiểm soát được.

## Các phương án đã cân nhắc

1. **Nhân bản class theo theme** (`mint:` variant cho từng chỗ) — 413 chỗ
   `dark:` + 142 chỗ `primary-*`, diff khổng lồ, dễ sót. Loại.
2. **Đưa bảng màu `gray` + `primary` về biến CSS** rồi thêm lớp `.theme-mint`
   ghi đè biến — chỉ sửa `tailwind.config.js`, `globals.css`, `page.jsx`, nhãn
   i18n; component không phải đụng. **Chọn phương án này.**
3. **Phủ filter/wrapper đổi màu toàn cục** — rẻ nhưng ảnh hưởng ảnh và màu
   trạng thái, không kiểm soát tương phản. Loại.

## Thiết kế

### Bảng màu mint

| Vai trò | Mã | Ghi chú |
|---|---|---|
| Nền trang (`gray-50`) | `#eef6f1` | trắng ngả xanh, giảm chói |
| Thẻ (`bg-white`) | `#f7fcf9` | trắng ngà, không tinh |
| Viền (`gray-200`) | `#d5e8dd` | |
| Chữ chính (`gray-900`) | `#0d2b1f` | tương phản ~13:1 trên nền |
| Chữ phụ (`gray-500`) | `#52705f` | 4.97:1 trên nền (đã tối hơn bản nháp để đạt 4.5) |
| Chữ mờ (`gray-400`) | `#6f8c7d` | 3.54:1 trên thẻ, dùng cho placeholder |
| Điểm nhấn (`primary-500`) | `#059669` | emerald |
| Nhấn đậm (`primary-600`) | `#047857` | hover/text nhấn, 4.98:1 trên nền |
| Nhấn nhạt (`primary-50/100`) | `#ecfdf5` / `#d1fae5` | nền chip, focus ring |
| Gradient CTA | `#047857 → #065f46` | chữ trắng trên nút đạt 5.29:1 |

Toàn bộ thang 11 bậc của `gray` và `primary` được khai báo, các màu trạng thái
(`emerald`, `amber`, `rose`, `blue`) giữ nguyên.

### Cách hoạt động

- `tailwind.config.js`: `colors.gray`, `colors.primary` và `colors.white` trỏ về
  biến CSS, dạng `rgb(var(--c-gray-50) / <alpha-value>)` để `bg-primary-500/25`,
  `ring-primary-500/20`… vẫn hoạt động đúng. `backgroundImage.gradient-primary`
  và `gradient-mesh` cũng trỏ về biến, nhờ đó `.btn-primary`, `.progress-bar`,
  `.text-gradient-primary` (sinh bằng `@apply`) cũng đổi theo theme — nếu để
  gradient hằng số thì các class `@apply` vẫn giữ màu tím.
- `globals.css`: `:root` khai báo biến bằng **đúng giá trị hiện tại** (light
  giữ nguyên); `.dark` **không** đổi các biến này (dark mode đang dựa vào class
  `dark:` nên phải giữ nguyên bảng màu gốc); `.theme-mint` ghi đè biến và đặt
  `color-scheme: light`.
- Không đặt `color-scheme` bằng inline style: dark mode giữ nguyên thanh cuộn và
  widget native như trước.
- `page.jsx`: `theme` thành `'dark' | 'light' | 'mint'`;
  effect gắn/bỏ `dark` và `theme-mint` trên `<html>`; `toggleTheme` thành vòng
  3 bước; nút theme hiện icon của chế độ đang dùng (🌙 / ☀️ / 🌿) và nhãn
  `Chuyển sang …` mô tả chế độ kế tiếp.
- `FlashcardsMode.jsx`: nút theme thu nhỏ trong mode này dùng cùng vòng và cùng
  nhãn (hiện đang hardcode tiếng Việt).
- `src/locales/vi.json` + `en.json`: thêm `common.lightMode`, `darkMode`,
  `greenMode` (hiện `lightMode`/`darkMode` **chưa có** trong file locale nên
  `aria-label` đang in ra chuỗi khoá thô).

### Việc còn để người làm quyết

- Sắc độ chính xác của từng bậc mint (có thể chỉnh ±5% độ sáng khi nhìn thật).
- Có thêm hiệu ứng nền mờ (mesh xanh rất nhạt) hay không — mặc định không, để
  giữ phẳng và nhẹ.

## Kiểm chứng

- `npm run build` pass; `npm run lint` không phát sinh lỗi mới.
- Dark/light: so class trên `<html>` và giá trị biến ở `:root` không đổi.
- Mint: đọc contrast của cặp chữ chính/nền ≥ 7:1; nút primary trắng trên
  `#10b981` ≥ 3:1 cho chữ lớn/đậm.
- Chuyển theme 3 bước, tải lại trang vẫn giữ theme đã chọn (Supabase profile).
