# DSH Nexus

DSH Nexus là bundle tổng cho DeepSeek Harness Desktop. Bản đầu đi kèm **Remote Development** để chạy công cụ của Session trong Ubuntu WSL. Remote Development cũng có bản cài độc lập.

## Cài DSH Nexus

Trên DeepSeek Harness Desktop **0.3.0-rc.5**, mở **Plugins → Add plugin** và dán URL sau.

```text
git+https://github.com/chinhnt2211/dsh-nexus.git#main
```

Bấm **Install**, rồi **Enable now** nếu Desktop hiển thị nút này. Nếu profile đã cài `dsh-remote-dev` độc lập, gỡ bản độc lập trước để tránh nạp trùng preset và host.

Ubuntu 24.04 x86-64 phải được cài sẵn trong WSL. Vào **New Session**, chọn preset `nexus-wsl`, mở **Local machine**, chọn **WSL: Ubuntu-24.04** và thư mục Linux. Plugin chuẩn bị runtime khi bạn chọn host lần đầu. Xem [hướng dẫn Remote Development tiếng Việt](packages/dsh-remote-dev/README.vi.md) hoặc [English](packages/dsh-remote-dev/README.md) để biết các yêu cầu và cách xử lý lỗi.

## Nhận bản cập nhật

Khi Nexus bổ sung hoặc phát hành phiên bản mới của plugin con, cập nhật bundle **DSH Nexus** trong Plugin Manager. Với URL nhánh `#main` ở trên, cách lấy bản mới là gỡ bundle tổng rồi cài lại từ cùng URL. Bạn chỉ cần cài lại một bundle. Workspace và runtime Linux nằm ngoài bundle. Giữ bản sao cấu hình profile nếu bạn đã tùy chỉnh.

## Thêm plugin vào bản phân phối

Giữ plugin mới trong thư mục riêng dưới `packages/` và giữ luồng cài độc lập khi cần. Khi đưa plugin vào Nexus, khai báo module và tài nguyên của plugin trong manifest gốc rồi thêm patch của nó vào `scripts/sync-bundle.mjs`. Build plugin, chạy `npm run sync:bundle` và `npm run check:bundle`, kiểm tra danh sách file đóng gói bằng `npm pack --dry-run`, rồi nâng phiên bản `dsh-nexus` trước khi phát hành.
