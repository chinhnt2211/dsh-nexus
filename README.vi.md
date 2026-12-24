# DSH Nexus

[English](README.md) · [Tiếng Việt](README.vi.md)

DSH Nexus là bundle cài được trên DeepSeek Harness Desktop. Bạn quản lý các plugin Nexus qua một mục trong Plugin Manager. Bản thử hiện tại đi kèm **Remote Development** để chạy công cụ của Session trong Ubuntu WSL từ Desktop Windows.

## Plugin đi kèm

| Plugin | Chức năng |
| --- | --- |
| Remote Development (`dsh-remote-dev`) | Chạy Bash, đọc, ghi, sửa và tìm kiếm file trong workspace WSL đã chọn cho Session. Có thể cài riêng. [Hướng dẫn tiếng Việt](packages/dsh-remote-dev/README.vi.md) · [English guide](packages/dsh-remote-dev/README.md) |

## Yêu cầu

- DeepSeek Harness Desktop **0.3.0-rc.5** trên Windows.
- **Ubuntu 24.04 trở lên trên x86-64** trong WSL, có Python 3. Chế độ tự phát hiện nhận tên distro bắt đầu bằng `Ubuntu`. Ubuntu 24.04 là bản đã kiểm thử.
- Kết nối GitHub để cài plugin. Lần kết nối WSL đầu tiên cũng cần truy cập GitHub, npm và kho gói Ubuntu để chuẩn bị runtime Linux.

Với profile Desktop mặc định, bạn có thể thiết lập WSL qua giao diện. Luồng này không yêu cầu clone repo trong WSL, cài pnpm trong WSL hay sửa profile.

## Cài đặt

1. Nếu đã cài **Remote Development** dưới dạng bundle độc lập, gỡ bản độc lập trước để tránh trùng preset và host.
2. Trong Desktop, mở **Plugins → Add plugin** và dán URL Git bên dưới.
3. Bấm **Install**, sau đó bấm **Enable now** nếu nút này xuất hiện.

```text
git+https://github.com/chinhnt2211/dsh-nexus.git#main
```

**DSH Nexus** sẽ xuất hiện trong danh sách plugin đã cài. URL này cài cả bundle. Nếu chỉ cần Remote Development, dùng hướng dẫn cài riêng của plugin.

## Mở Session trong WSL

1. Mở **New Session** và chọn **Remote development** (`nexus-remote-dev`).
2. Mở **Local machine**, chọn **WSL: Ubuntu-24.04** và chọn thư mục dự án Linux.
3. Bấm **Open**, sau đó chọn model và bắt đầu Session.

Khi bạn chọn host lần đầu, plugin chuẩn bị runtime trong `~/.local/share/dsh-nexus` của distro. Nếu bộ chọn thư mục hết thời gian chờ khi đang tải, đợi tải xong rồi chọn lại host.

## Cập nhật hoặc gỡ cài đặt

- **Cập nhật.** URL ở trên trỏ tới `main`. Để lấy bản mới, gỡ **DSH Nexus** trong **Plugins** rồi cài lại từ cùng URL. Một lần cài lại sẽ cập nhật toàn bộ plugin trong bundle.
- **Gỡ cài đặt.** Gỡ **DSH Nexus** trong **Plugins**. Workspace và runtime đã tải vẫn nằm trên Linux.
- **Profile tùy chỉnh.** Sao lưu các cấu hình bạn đã sửa. ID preset là `nexus-remote-dev`. Mục `nexus-wsl` trong `cordis.patch.yml` cấu hình nhà cung cấp host WSL và vẫn được ưu tiên hơn cơ chế tự phát hiện.

## Dọn Session cũ

Để gọn sidebar, nhấp chuột phải vào Session và chọn **Archive session**. Khi cần khôi phục, mở **View options → Archived only**, rồi chọn **Unarchive session**. Archive giữ nguyên log. DSH Desktop rc.5 chưa có chức năng xóa vĩnh viễn hoặc tự dọn theo thời hạn lưu giữ.

Với backend JSONL mặc định, có thể dời các log đã chọn ra khỏi vùng lưu trữ đang dùng khi DSH đã thoát:

1. Chọn **Copy Session ID** cho từng Session cần dọn. Thoát hẳn Desktop và mọi tiến trình DSH dùng chung thư mục dữ liệu.
2. Sao lưu thư mục dữ liệu DSH. Thư mục log mặc định là `%USERPROFILE%\.dsh\sessions`. Nếu dùng `DSH_HOME` tùy chỉnh, kiểm tra thư mục `sessions` bên trong hoặc cấu hình backend lưu trữ.
3. Trong thư mục dự án dưới thư mục log, tìm thư mục Session khớp với ID đã sao chép. Di chuyển nguyên thư mục Session, gồm tất cả các phiên bản log, sang nơi sao lưu nằm ngoài thư mục log đang dùng. Nếu chưa xác định đúng ID, để nguyên thư mục.
4. Mở lại Desktop và kiểm tra các Session còn lại vẫn mở được. Muốn hoàn tác, thoát Desktop và đưa thư mục Session về vị trí cũ.

Di chuyển log sang thư mục khác trên cùng ổ đĩa không giải phóng dung lượng. Cách trên chỉ xử lý log JSONL. Tham chiếu Workspace và tệp media lưu riêng có thể vẫn còn. Nếu dùng SQLite hoặc backend tùy chỉnh, áp dụng quy trình bảo trì của backend đó. Xem [cấu trúc lưu trữ JSONL của DSH](https://github.com/deepseek-ai/deepseek-harness/blob/42235f1263a2e7bd2e07617d27f498dcbb77a261/packages/session/session-persistence-jsonl/README.md#on-disk-layout).

## Xem file WSL trong bảng bên phải

Trong Desktop, thêm Workspace bằng đường dẫn chia sẻ WSL của Windows, ví dụ `\\wsl.localhost\Ubuntu-24.04\home\<LinuxUser>\dev\my-project`. Tạo Session trong Workspace đó. Nếu muốn công cụ chạy trong Linux, chọn **Remote development** và host WSL trỏ đến cùng thư mục Linux. Mở **Workspace files** ở bảng bên phải và bấm vào file để xem nội dung.

Đã thử mở file văn bản trên Desktop rc.5 với Workspace đăng ký bằng đường dẫn này. Chỉ chọn Execution Host WSL trong một Workspace Windows sẽ không chuyển bảng file sang Linux.

## Xử lý lỗi

| Hiện tượng | Cách kiểm tra |
| --- | --- |
| Plugin Manager không tải được repo | Kiểm tra Desktop có truy cập được GitHub. Với repo riêng tư, Git trên Windows cần có quyền truy cập bằng thông tin xác thực của máy. |
| Không thấy host WSL | Kiểm tra bundle đã bật và chạy `wsl --list --quiet` trong PowerShell để xem có distro nào có tên bắt đầu bằng `Ubuntu` hay không. Nếu distro dùng tên khác, xem [hướng dẫn cấu hình thủ công](packages/dsh-remote-dev/README.md#manual-configuration). |
| Bộ chọn thư mục không kết nối được | Kiểm tra phiên bản distro, Python 3 và kết nối mạng từ WSL. Nếu lần đầu vẫn đang tải, chọn lại host sau khi tải xong. |
| Công cụ của Session vẫn chạy trên Windows | Kiểm tra host đang hiển thị trong Session và chọn **Remote development** (`nexus-remote-dev`) cùng một host WSL. |

## Phạm vi

Remote Development chuyển các công cụ Session được hỗ trợ sang WSL. Bảng file, terminal và diff vẫn dùng workspace của Desktop. Chỉ dùng với workspace tin cậy. DSH rc.5 chưa chuyển chính sách sandbox sang công cụ tìm kiếm từ xa. Luồng cài bằng Git URL và chọn thư mục WSL đã được thử trên một profile Desktop Windows riêng.

## Phát triển và đóng góp

File `package.json` ở thư mục gốc khai báo bundle. Mỗi plugin có thư mục riêng trong `packages/`. Cordis patch ở thư mục gốc được tạo từ patch của plugin để luồng cài tổng và cài riêng dùng chung cấu hình.

Khi sửa Remote Development, chạy các lệnh sau tại thư mục gốc của repo.

```sh
pnpm --dir packages/dsh-remote-dev install --frozen-lockfile --ignore-scripts
pnpm --dir packages/dsh-remote-dev run build
npm run sync:bundle
npm run check:bundle
npm pack --dry-run
```

Xem [hướng dẫn kiểm thử plugin](packages/dsh-remote-dev/README.md#scope-and-verification) để biết các lệnh test. Khi thêm plugin, khai báo module và file cần đóng gói trong manifest gốc, rồi thêm patch của plugin vào script tạo bundle. Build lại plugin, commit các file sinh ra và tăng phiên bản Nexus trước khi phát hành.

Khi báo lỗi hoặc đề xuất thay đổi, ghi phiên bản Desktop, phiên bản plugin hoặc commit Git, distro WSL nếu liên quan và các bước tái hiện. [Tạo issue trên GitHub](https://github.com/chinhnt2211/dsh-nexus/issues).
