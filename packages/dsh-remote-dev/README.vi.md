# Phát triển từ xa

[English](README.md)

`dsh-remote-dev` đưa công cụ Bash, đọc, ghi, sửa và tìm kiếm file của Session DeepSeek Harness vào WSL. Bản hiện tại hỗ trợ **DeepSeek Harness Desktop 0.3.0-rc.5** trên Windows và **Ubuntu 24.04 x86-64** trong WSL.

## Cài qua Plugin Manager

1. Trên Desktop, vào **Plugins → Add plugin** và dán URL dưới đây. Bundle đã có mã adapter biên dịch sẵn. Nếu GitHub yêu cầu xác thực, Desktop dùng thông tin đăng nhập Git của Windows.

   ```text
   git+https://github.com/chinhnt2211/dsh-nexus.git#main&path:packages/dsh-remote-dev
   ```

2. Trong Ubuntu WSL, chạy script đã được Plugin Manager cài. Thay `<WindowsUser>` bằng tên thư mục tài khoản Windows và đối số cuối bằng workspace Linux đã tồn tại. Nếu dùng `DSH_HOME` tùy chỉnh, sửa đường dẫn cho đúng profile.

   ```sh
   /usr/bin/python3 "/mnt/c/Users/<WindowsUser>/.dsh/profiles/desktop/node_modules/dsh-remote-dev/bootstrap.py" "$HOME/dev/my-project"
   ```

   Lần đầu cần mạng để tải Electron tương thích, daemon và gói Ubuntu. Script in cấu hình JSON một dòng. Bạn không cần clone repo hoặc cài pnpm trong WSL cho luồng này.

3. Thoát hẳn Desktop. Trong `%USERPROFILE%\.dsh\profiles\desktop`, thêm `"@deepseek-ai/dsh-client-ui-exec-host"` vào mảng `dsh.profile.bundles` trong `package.json` nếu mục này chưa có. Giữ các mục khác.
4. Trong cùng thư mục, thêm hoặc cập nhật mục sau trong `cordis.patch.yml`. Thay toàn bộ JSON mẫu sau `config:` bằng JSON in ở bước 2. Nếu file chỉ có `[]`, thay nó bằng khối dưới. Giữ các mục đang dùng.

   ```yaml
   - id: nexus-wsl
     config: {"hosts":[]}
   ```

5. Mở lại Desktop. Trong **New Session**, chọn preset `nexus-wsl`, mở **Local machine**, chọn **WSL: Ubuntu-24.04** và thư mục làm việc.

## Cập nhật, gỡ cài đặt và xử lý lỗi

- Nếu đã cài từ thư mục local, gỡ bundle cũ trong **Plugins** trước khi cài từ Git URL. Giữ bản sao cấu hình profile khi cập nhật.
- Nếu host WSL không xuất hiện, kiểm tra bundle bộ chọn Execution Host, mục `nexus-wsl` trong profile và việc Desktop đã thoát hẳn trước khi mở lại.
- Nếu muốn thử bằng profile riêng hoặc cài qua thư mục local, xem [các luồng thay thế](README.md#install-from-a-local-directory-in-plugin-manager).
- Khi gỡ plugin, xóa mục cấu hình `nexus-wsl` khỏi profile nếu đã thêm thủ công. Workspace và runtime Linux vẫn còn trên đĩa.

Terminal, cây thư mục và diff của Desktop vẫn chạy trên Windows. Hãy dùng workspace tin cậy. DSH rc.5 chưa chuyển chính sách sandbox tới công cụ tìm kiếm từ xa.
