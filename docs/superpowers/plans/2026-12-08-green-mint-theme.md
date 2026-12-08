# Chế độ giao diện mint — kế hoạch triển khai

> **For agentic workers:** REQUIRED SUB-SKILL: Use subagent-driven-development (recommended) or executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thêm chế độ giao diện thứ ba `mint` (xanh bạc hà, sáng, dịu mắt) mà không đổi giao diện dark/light hiện có.

**Architecture:** Bảng màu Tailwind `gray` + `primary` được trỏ về biến CSS (`rgb(var(--c-*) / <alpha-value>)`). `:root` giữ đúng giá trị hiện tại nên light không đổi; `.dark` không đụng biến nên dark không đổi; `.theme-mint` trên `<html>` ghi đè biến thành tông bạc hà. Component gần như không phải sửa vì mọi class `bg-gray-*`, `text-primary-*`, `dark:` đều dùng lại các biến này.

**Tech Stack:** Next.js 16 (app router), Tailwind CSS 3.4, React 19, i18next.

**Spec:** `docs/superpowers/specs/2026-12-08-green-mint-theme-design.md`

## Global Constraints

- Không sửa quá 413 chỗ `dark:` hiện có; không thêm variant Tailwind mới.
- Giá trị `:root` của biến phải khớp tuyệt đối bảng màu hiện tại (gray mặc định của Tailwind, primary `#f5f7ff… #1e1b4b`).
- `profiles.theme` là cột text, không cần migration; giá trị hợp lệ: `dark` | `light` | `mint`.
- Mọi chuỗi UI mới phải có ở cả `vi.json` và `en.json`.

## Review Focus

- Người dùng cũ đang lưu `theme = 'light'`: tải lại phải ra đúng light, không rơi về dark.
- Chuỗi theme lạ trong DB (`''`, `null`, giá trị cũ): phải coi như `dark`, không crash và không gắn class lạ lên `<html>`.
- `ng-repeat` không áp dụng; thay vào đó: bấm nút theme 3 lần phải quay lại chế độ ban đầu.
- Ảnh minh họa từ vựng và màu trạng thái (đỏ/vàng/xanh dương) không được đổi màu ở chế độ mint.
- Chế độ mint không được để lại class `dark` trên `<html>` (nếu còn, toàn bộ `dark:` sẽ bật và nền sẽ tối).

---

### Task 1: Bảng màu theo biến CSS + lớp `.theme-mint`

**Files:**
- Modify: `tailwind.config.js` (mục `theme.extend.colors.gray`, `colors.primary`)
- Modify: `src/app/globals.css` (khối `:root`, thêm `.theme-mint`)

**Interfaces:**
- Produces: biến `--c-gray-{50..950}`, `--c-primary-{50..950}` dạng `R G B`; class `theme-mint` trên `<html>`.

- [ ] **Step 1: Trỏ `gray` và `primary` về biến** — trong `tailwind.config.js`, mỗi bậc thành `'rgb(var(--c-gray-50) / <alpha-value>)'` (tương tự primary).
- [ ] **Step 2: Khai báo `:root`** với đúng hex hiện tại: gray `#f9fafb #f3f4f6 #e5e7eb #d1d5db #9ca3af #6b7280 #4b5563 #374151 #1f2937 #111827 #030712`; primary `#f5f7ff #ebf0ff #d6e0ff #b8c9ff #8fa3ff #667eea #5568d3 #4451b8 #343d94 #2a3177 #1e1b4b`.
- [ ] **Step 3: Thêm `.theme-mint`** ghi đè gray → `#eef6f1 #e3efe8 #d5e8dd #bcd8cb #8fb3a2 #5b7a6b #456355 #35503f #25402f #0d2b1f #061a12`, primary → `#ecfdf5 #d1fae5 #a7f3d0 #6ee7b7 #10b981 #059669 #047857 #065f46 #064e3b #022c22 #011f17`; kèm `color-scheme: light`, `.theme-mint .bg-white { background-color: #f7fcf9 }`, `.theme-mint .bg-gradient-primary { background-image: linear-gradient(135deg,#059669,#047857) }`.
- [ ] **Step 4: Kiểm** — `npx tailwindcss -i src/app/globals.css -o .tmp-check.css --content "src/**/*.jsx"` rồi `Select-String .tmp-check.css "var(--c-primary-500"`; kỳ vọng thấy class `.bg-primary-500` sinh ra dùng biến. Sau đó `npm run build` phải pass.

### Task 2: Chu kỳ 3 theme trong UI + nhãn i18n

**Files:**
- Modify: `src/app/page.jsx:63`, `:147-158`, `:645-653`
- Modify: `src/components/FlashcardsMode.jsx:173-177`
- Modify: `src/locales/vi.json`, `src/locales/en.json` (mục `common`)

**Interfaces:**
- Consumes: class `theme-mint` + `dark` trên `<html>` (Task 1).
- Produces: hằng `THEMES = ['dark','light','mint']`, `toggleTheme: () => void`, khoá i18n `common.lightMode|darkMode|greenMode`.

- [ ] **Step 1: `page.jsx`** — `theme` mặc định `'dark'`; khi nhận profile: chỉ nhận nếu `['dark','light','mint'].includes(theme)`; effect gắn `document.documentElement.classList.toggle('theme-mint', theme==='mint')` và bỏ `dark` khi không phải dark.
- [ ] **Step 2: `toggleTheme`** chuyển vòng `dark → light → mint → dark`.
- [ ] **Step 3: Nút theme** — icon ☀️ (dark) / 🌿 (light) / 🌙 (mint), `aria-label` lấy từ `t('common.lightMode'|'greenMode'|'darkMode')` tương ứng chế độ **kế tiếp**.
- [ ] **Step 4: `FlashcardsMode`** dùng cùng bảng icon/nhãn thay chuỗi hardcode.
- [ ] **Step 5: i18n** — thêm `lightMode/darkMode/greenMode` vào cả hai file.
- [ ] **Step 6: Kiểm** — `npm run build` pass; `npm run lint` không lỗi mới.

### Task 3: Kiểm chứng hành vi và tương phản

- [ ] **Step 1: Script kiểm tương phản** — tính contrast của `#0d2b1f` trên `#eef6f1` (≥ 7) và `#ffffff` trên `#059669` (≥ 3).
- [ ] **Step 2: Kiểm chuỗi theme lạ** — mô phỏng giá trị DB `'weird'` → kỳ vọng rơi về `dark`, không có class `theme-mint`.
- [ ] **Step 3: Commit** — `feat(theme): add mint (fresh green) UI mode`.
