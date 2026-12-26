# Phát triển từ xa

[English](README.md)

`dsh-remote-dev` đưa công cụ Bash, đọc, ghi, sửa và tìm kiếm file của Session DeepSeek Harness vào WSL. Bản hiện tại hỗ trợ **DeepSeek Harness Desktop 0.3.0-rc.5** trên Windows và **Ubuntu 24.04 trở lên trên x86-64** trong WSL. Đã kiểm thử trực tiếp với Ubuntu 24.04.

## Cài qua Plugin Manager

1. Trong Desktop, vào **Plugins → Add plugin** và dán URL dưới đây. Bấm **Install**, rồi bấm **Enable now** nếu Desktop hiển thị nút này.

   ```text
   git+https://github.com/chinhnt2211/dsh-nexus.git#main&path:packages/dsh-remote-dev
   ```

2. Vào **New Session**, chọn **Remote development** (`nexus-remote-dev`). Mở **Local machine**, chọn **WSL: Ubuntu-24.04**, rồi chọn thư mục Linux và bấm **Open**.

Với profile mặc định, tất cả thao tác trên đều thực hiện trong Desktop. Adapter tích hợp bộ chọn Execution Host và tự phát hiện tên distro bắt đầu bằng `Ubuntu`. Distro cần Ubuntu 24.04 trở lên trên x86-64, Python 3 và kết nối mạng cho lần đầu. Ubuntu 24.04 là bản đã kiểm thử. Khi bạn chọn host, adapter chuẩn bị runtime dưới `~/.local/share/dsh-nexus` trong distro. Nếu bộ chọn thư mục hết thời gian chờ, đợi quá trình tải hoàn tất rồi chọn lại host.

## Tạo Workspace WSL

Trong hàng Workspaces, bấm biểu tượng đám mây cạnh **Add workspace** để mở **Add remote workspace**, chọn distro WSL, duyệt đến thư mục dự án rồi bấm **Create workspace**. Nexus lưu đường dẫn chia sẻ của Windows để DSH có thể mở cây thư mục, rồi mở Session **Remote development** mới trong Workspace đó. WSL là môi trường được hỗ trợ trong bộ chọn này.

## Xem file WSL trong bảng bên phải

Trong Desktop, thêm Workspace bằng đường dẫn chia sẻ WSL của Windows, ví dụ `\\wsl.localhost\Ubuntu-24.04\home\<LinuxUser>\dev\my-project`. Tạo Session trong Workspace đó. Nếu muốn công cụ chạy trong Linux, chọn **Remote development** và host WSL trỏ đến cùng thư mục Linux. Mở **Workspace files** ở bảng bên phải và bấm vào file để xem nội dung.

Đã thử mở file văn bản trên Desktop rc.5 với Workspace đăng ký bằng đường dẫn này. Chỉ chọn Execution Host WSL trong một Workspace Windows sẽ không chuyển bảng file sang Linux.

Khi một Session mới khởi tạo với preset **Remote development** trong Workspace UNC của distro đã đăng ký, plugin dùng distro và thư mục đó làm mặc định. Bạn có thể chọn thư mục khác trong bộ chọn host. Nếu mặc định không dùng được hoặc bạn đổi preset trên bản nháp đang mở, hãy kiểm tra bộ chọn host trước khi gửi yêu cầu. **Workspace files** vẫn hiển thị cây dự án từ thư mục gốc của Workspace.

## Mở Bash trong thư mục WSL

Trong Session mới đã chọn host WSL, bấm **New terminal** ở bảng bên phải để mở Bash trực tiếp. Menu cạnh nút này cho phép chọn **WSL: Ubuntu-24.04 (bash)**, PowerShell hoặc CMD. Nếu bạn đã chọn shell Windows trong Session này, chọn lại mục WSL để quay về Bash. Khi đổi thư mục của Session, hãy mở tab Terminal mới để dùng thư mục mới.

Kiểm tra distro, thư mục và shell hiện tại bằng lệnh sau.

```bash
echo "$WSL_DISTRO_NAME"
pwd
ps -p "$$" -o comm=
```

## Cập nhật và xử lý lỗi

- Gỡ bản plugin cũ trước khi cài lại từ Git URL nếu Plugin Manager báo đã cài. Session và workspace không cần di chuyển.
- Nếu profile đã có mục cấu hình `nexus-wsl` từ hướng dẫn cũ, adapter tiếp tục dùng danh sách host đó. Bản cài mới trên profile mặc định sử dụng chế độ tự phát hiện.
- Nếu distro có tên khác hoặc cần chỉ định runtime, dùng [cấu hình thủ công và các luồng thay thế](README.md#manual-configuration).
- Nếu bộ chọn báo lỗi ngay, kiểm tra distro đã chạy được và có quyền tải từ GitHub, npm và kho Ubuntu. Adapter không tự cài distro hay dùng sudo.

Files và diff dùng thư mục gốc của Workspace trên Desktop. Hãy dùng workspace tin cậy. DSH rc.5 chưa chuyển chính sách sandbox tới công cụ tìm kiếm từ xa.
