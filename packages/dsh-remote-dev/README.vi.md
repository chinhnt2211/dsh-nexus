# Phát triển từ xa

[English](README.md)

`dsh-remote-dev` đưa công cụ Bash, đọc, ghi, sửa và tìm kiếm file của Session DeepSeek Harness vào WSL. Bản hiện tại hỗ trợ **DeepSeek Harness Desktop 0.3.0-rc.5** trên Windows và **Ubuntu 24.04 x86-64** trong WSL.

## Cài qua Plugin Manager

1. Trong Desktop, vào **Plugins → Add plugin** và dán URL dưới đây. Bấm **Install**, rồi bấm **Enable now** nếu Desktop hiển thị nút này.

   ```text
   git+https://github.com/chinhnt2211/dsh-nexus.git#main&path:packages/dsh-remote-dev
   ```

2. Vào **New Session**, chọn preset `nexus-wsl`. Mở **Local machine**, chọn **WSL: Ubuntu-24.04**, rồi chọn thư mục Linux và bấm **Open**.

Với profile mặc định, tất cả thao tác trên đều thực hiện trong Desktop. Adapter tích hợp bộ chọn Execution Host và tự phát hiện distro có tên `Ubuntu-24.04` hoặc `Ubuntu`. Distro phải là Ubuntu 24.04 x86-64 đã cài sẵn, có Python 3 và kết nối mạng cho lần đầu. Khi bạn chọn host, adapter chuẩn bị runtime dưới `~/.local/share/dsh-nexus` trong distro. Nếu bộ chọn thư mục hết thời gian chờ, đợi quá trình tải hoàn tất rồi chọn lại host.

## Cập nhật và xử lý lỗi

- Gỡ bản plugin cũ trước khi cài lại từ Git URL nếu Plugin Manager báo đã cài. Session và workspace không cần di chuyển.
- Nếu profile đã có mục cấu hình `nexus-wsl` từ hướng dẫn cũ, adapter tiếp tục dùng danh sách host đó. Bản cài mới trên profile mặc định sử dụng chế độ tự phát hiện.
- Nếu distro có tên khác hoặc cần chỉ định runtime, dùng [cấu hình thủ công và các luồng thay thế](README.md#manual-configuration).
- Nếu bộ chọn báo lỗi ngay, kiểm tra distro đã chạy được và có quyền tải từ GitHub, npm và kho Ubuntu. Adapter không tự cài distro hay dùng sudo.

Terminal, cây thư mục và diff của Desktop vẫn chạy trên Windows. Hãy dùng workspace tin cậy. DSH rc.5 chưa chuyển chính sách sandbox tới công cụ tìm kiếm từ xa.
