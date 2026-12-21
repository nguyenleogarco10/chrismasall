# Thư mời Giáng sinh 2026 — Toàn thể cán bộ công nhân viên tầng 3

Thư mời điện tử Chương trình Giáng sinh 2026 của Đoàn Thanh niên Tổng công ty May 10, dành riêng cho **Toàn thể cán bộ công nhân viên tầng 3** (Tổng công ty May 10).

- **Thời gian:** 9h00, thứ Năm, ngày 24/12/2026
- **Địa điểm:** Khu vực chung tầng 3
- **Người mời:** Ông Nguyễn Vinh Quang — Bí thư Đoàn Thanh niên Tổng công ty May 10

Trải nghiệm: phong thư đỏ niêm phong sáp → giấy mời → chương trình. Tuyết rơi, cây thông lấp lánh, dây đèn, xe tuần lộc bay ngang trăng, nhạc chuông (tùy chọn), nút tạm dừng hoạt ảnh và hỗ trợ giảm chuyển động. Nút "Thêm vào lịch" tải file .ics.

Site tĩnh, Vercel dùng thư mục `dist` (xem `vercel.json`). Xem cục bộ:

```sh
python -m http.server 4180 --directory dist
```

Mã nguồn chung được sinh bằng `build.mjs` từ thư mục `giang-sinh-may10`; sửa ở đó rồi build lại cho cả ba thư mời.
