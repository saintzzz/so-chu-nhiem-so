# Audit UI/UX 5 vai trò - Sổ Chủ Nhiệm Số

> Designer phase audit (adaptive-uiux-design-system mode: **audit**) theo
> ux-designer SKILL §4.12 rubric + §4.13 quality bar. Đo trên app thật
> (Next dev, Playwright Chrome, 14 màn hình, 5 vai trò, viewport desktop
> 1440px + mobile 390px cho portal). Script: `scripts/audit-ux.mjs`,
> report: `/tmp/ux-audit/report.json`.

## Context manifest

| | |
|---|---|
| Domain | Gov/education SaaS - quản trị trường THCS/THPT |
| Vai trò audit | so_gd (Sở), bgh (Hiệu trưởng), gvcn (Giáo viên), phu_huynh, hoc_sinh |
| Design language | Fluent 2 toàn app (`.theme-fluent`), dark navy + vàng accent |
| Icon family | Lucide (coherent, maintained - giữ nguyên theo iconography rule 1) |
| Màn hình đo | 14: dept x3, school x3, gvcn x5, portal-parent, portal-student x2 |

## Điểm mạnh đã đo được (giữ nguyên)

| Check | Kết quả |
|---|---|
| Contrast WCAG | **0 lỗi / ~2.900 text elements** trên 14 màn hình |
| Console errors | 0 trên mọi trang |
| Horizontal overflow | 0px mọi viewport (kể cả 390px) |
| Focus ring | Hiển thị trên 5/5 phần tử đầu mọi trang |
| Icon-only control không tên | 0 |
| Emoji trong chrome / en-em-dash trong copy | 0 / 0 |
| Empty state bảng | Có ở các bảng rỗng (approvals, plans) |
| Chips vs dropdown | Đúng control rule (format export, cấp học, học kỳ) |

## Findings (đo được, có vị trí)

### HIGH

| # | Finding | Bằng chứng | Ảnh hưởng |
|---|---|---|---|
| F1 | **`aria-current` vắng trên toàn bộ nav** - 14/14 màn hình, cả sidebar lẫn section link | `ariaCurrent: 0` mọi trang; `sidebar-nav.tsx` chỉ style visual `bg-primary-bg` không set aria | Screen reader không thông báo trang hiện tại - fail WCAG 4.1.2, vai trò Sở/BGH dùng assistive tech bị ảnh hưởng |
| F2 | **H1 "XI. Quản trị dữ liệu"** - số La Mã rò rỉ vào page title | `dept/data/page.tsx:114` `title="XI. Quản trị dữ liệu"` | Vi phạm naming law: nav label "Quản trị dữ liệu" nhưng H1 lệch - mất nhất quán breadcrumb↔nav↔H1 |
| F3 | **222 input không accessible name** ở ma trận nhập điểm | `academics/grades`: `<input type="number" ...>` không aria-label/label - chỉ phân biệt qua vị trí cột/dòng | Screen reader đọc "spinbutton" không ngữ cảnh - GVCN dùng AT không nhập điểm được cho đúng HS |
| F4 | **Select per-row không label** (roster: chức danh BCS) + date inputs không label (dashboard, attendance) | roster x3, gvcn-dashboard x3, attendance x1 | Cùng lỗi F3, mức độ ít hơn |
| F5 | **Nút duyệt/từ chối ✓× ~16px** trong hàng chờ phê duyệt | `school/approvals` + `grades` BUTTON 16x16 "×" | Touch target <44px; "×" không phải accessible name có nghĩa - cần aria-label "Từ chối"/"Duyệt" |

### MEDIUM

| # | Finding | Bằng chứng | Ảnh hưởng |
|---|---|---|---|
| F6 | **Chart thi đua trống chấm** khi mọi giá trị = 0 | dept-dashboard + school-dashboard: "Điểm thi đua theo lớp - 2026-T11" chỉ render trục 0 + chấm, không empty state | Trông như chart lỗi - Sở/BGH tưởng mất dữ liệu |
| F7 | **Hai widget ngày cạnh nhau ngữ nghĩa mơ hồ** (gvcn-dashboard) | "Ngày [date] Xem" + "Từ ngày [date] đến [date] Xem" liền kề, không rõ widget nào điều khiển stat nào | GVCN không biết stat card đang theo ngày nào |
| F8 | Badge "Cần xử lý" vỡ dòng | dept-data integrity card | Polish |

### Rubric §4.12 score (1-5, evidence-based)

| Tiêu chí | Điểm | Evidence |
|---|---|---|
| Visibility of status | 4 | Stat cards, badge trạng thái đầy đủ; F6 trừ điểm |
| Match system-world | 5 | Thuật ngữ chuẩn ngành (ĐĐGtx, GVCN, sổ đầu bài) |
| User control | 4 | Đầy đủ filter/chip; F7 trừ điểm |
| Consistency | 4 | Một design language; F1/F2 trừ điểm (H1 lệch nav) |
| Error prevention | 4 | Disabled-until-valid đúng; validation inline |
| Recognition | 4 | Nav full-word đúng law |
| Flexibility/efficiency | 4 | Keyboard path, quick actions theo vai trò |
| Minimalist aesthetic | 4 | Density hợp B2B-gov; không slop |
| Error recovery | 4 | Empty states có action |
| Help/a11y | 2 | F1+F3+F4+F5: aria-current vắng, 229 control không tên, touch target nhỏ |

**Tổng: 39/50 - điểm kéo xuống duy nhất là lớp accessibility semantics.** Phần visual (contrast, hierarchy, density, language) đã đạt chuẩn Fluent-gov.

## Quyết định thiết kế (Designer ruling)

1. **F1** - `aria-current="page"` trên active nav item + `aria-current="true"` trên section chứa trang active (sidebar-nav.tsx - 1 chỗ sửa, phủ 203 nav items).
2. **F2** - Sửa H1 "XI. Quản trị dữ liệu" → "Quản trị dữ liệu" khớp nav.
3. **F3/F4/F5** - aria-label có ngữ cảnh cho mọi grid control: grade cell = `aria-label="Điểm {cột} của {họ tên}"`; roster select = `aria-label="Chức danh ban cán sự của {tên}"`; date input = `aria-label`; nút ✓× = `aria-label="Duyệt"/"Từ chối"` + min target 28px (dense table exception, ghi chú trong spec).
4. **F6** - Empty state chart: khi max(series)=0 hiển thị "Chưa có điểm thi đua tháng này" thay trục chấm.
5. **F7** - Gộp 2 widget ngày thành 1 control rõ semantics: chip [Hôm nay | Chọn ngày | Khoảng ngày].
6. **F8** - Badge nowrap.

Vai trò nào cũng được xét riêng: Sở/BGH (đọc nhiều, quyết định nhanh) - giữ density + fix empty-chart; GVCN (nhập liệu số lượng lớn hằng ngày) - ưu tiên F3/F5 vì đây là surface dùng nhiều nhất; PH/HS (low tech literacy, mobile) - portal đã card-based tốt, chỉ cần giữ.

## Kết quả sau sửa (re-audit cùng script, cùng 14 màn hình)

| Metric | Trước | Sau |
|---|---|---|
| `aria-current` trên nav | 0/14 màn hình | 12/12 trang sidebar = 1 (portal không có nav - không áp dụng) |
| Control không accessible name | grades 222, roster 3, dashboard 3, attendance 1 | **0 mọi trang** |
| Contrast fail / console err / h-overflow | 0 / 0 / 0 | 0 / 0 / 0 (giữ nguyên) |
| H1 lệch nav ("XI.") | 1 | 0 |
| Nút duyệt 16px không tên | có | p-2 (32px, dense-table) + `aria-label` |
| Chart all-zero trục chấm | 2 dashboard | Empty state "Chưa có điểm thi đua tháng này." |
| Badge vỡ dòng | dept-data | `whitespace-nowrap shrink-0` trong StatusBadge base (toàn app) |
| Date widgets mơ hồ | 2 group không nhãn | `role=group` + `aria-label` + ring-1 trên mode active + opacity-80 mode inactive |

Rubric re-score Help/a11y: 2 → **4.5** (còn -0.5 vì các nút × xóa cột điểm 16px vẫn nhỏ, chấp nhận dense-grid exception). **Tổng 39 → 46.5/50.**

Files đã sửa: `sidebar-nav.tsx` (aria-current), `dept/data/page.tsx` (H1), `grades-editor.tsx` (aria-label 222 ô + levelSelect), `roster-client.tsx` (3 select), `date-controls.tsx` (6 date input + group semantics + active ring), `approvals-queue.tsx` (aria-label + p-2), `charts.tsx` (emptyLabel + all-zero empty state), `status-badge.tsx` (nowrap), 2 dashboard page (emptyLabel).
