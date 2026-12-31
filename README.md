# Hồ sơ · CTĐ, CTCT

Bản thử nghiệm 0.2 cho một người dùng. Chỉ dùng dữ liệu thử hoặc tài liệu không mật được phép xử lý trên máy. Không dùng để quản lý bí mật nhà nước. Mã nguồn viết mới, độc lập với bộ cài 4.17.0 và sách hướng dẫn 3.6.

## Bổ sung ở 0.2

- [Bản web GitHub Pages](https://adminvsrm.github.io/quanlyhoso/) dành cho dữ liệu thử. Để làm việc ngoại tuyến, tải HTML xuống máy trước. Tránh đưa dữ liệu nội bộ vào trang công khai vì các dự án Pages trên cùng tên miền có thể dùng chung vùng lưu trình duyệt.
- Chọn chu kỳ tuần, tháng, quý hoặc năm khi tạo việc. Hoàn thành một kỳ sẽ sinh kỳ kế tiếp, giữ ngày gốc khi qua tháng ngắn. Thanh nhắc cho phép hoãn 10 phút hoặc tắt. Xuất .ics theo tháng để nhập lịch ngoài.
- Thiết đặt → Kiểm tra kho để rà soát dung lượng, tên, độ sâu và tệp trùng. Xuất kho năm lấy văn bản, việc, ghi chép trong năm cùng tài liệu liên kết công việc. Tạo kho năm sau xuất cấu hình, mẫu và toàn bộ việc mở kèm văn bản liên quan. Nộp lưu ZIP tạo thư mục theo đợt hoặc ngành, bản gốc, bản thảo TXT, mục lục TSV và dự thảo biên bản. ZIP không mã hóa. Hai nút xuất kho tạo bản sao .qlhs, chưa phải gói nộp lưu theo biểu mẫu cơ quan. Phục hồi trong hồ sơ trình duyệt mới để giữ nguyên kho cũ.
- Đặt mật khẩu trước khi áp dụng lịch sao lưu. Trình duyệt hỗ trợ chọn thư mục có thể ghi bản đầy đủ mỗi lần mở, sau 24 giờ hoặc 7 ngày trong lúc mở. Kiểm tra quyền ghi và dung lượng định kỳ. Không tự xóa bản cũ. Lịch bị tắt sau phục hồi.

## Bắt đầu

- **Web một tệp** — tải [HoSo.html](./HoSo.html) bằng Download raw file, mở bằng Chrome hoặc Edge hiện đại. Giữ nguyên đường dẫn. Không dùng CDN, máy chủ hay API bên ngoài.
- **Windows 10/11 x64** — giải nén HoSo-Windows.zip vào thư mục cố định. Mở HoSo.exe cạnh HoSo.html. Đây là trình khởi chạy cửa sổ ứng dụng Edge hoặc Chrome, dùng trình duyệt đã cài. EXE chưa ký số. Nếu bị chặn, mở HTML theo chính sách của đơn vị.
- **Chrome** — giải nén HoSo-Chrome.zip hoặc lấy thư mục [extension](./extension). Mở chrome://extensions, bật Chế độ dành cho nhà phát triển, chọn Tải tiện ích đã giải nén và trỏ đến thư mục chứa manifest.json. Nhấn biểu tượng tiện ích. Không cần quyền đọc trang web.
- **Từ mã nguồn** — trên Linux x86-64 với GCC và GNU binutils có i386pep, chạy sh win-build.sh để biên dịch EXE. Chạy python build.py để tạo HTML và ZIP. Chỉ cần Python 3 nếu chỉ tạo bản web và Chrome.

## Thực hành lần đầu

1. Trong Thiết đặt, nhập đơn vị, đặt mật khẩu và lưu bản sao thử. Mật khẩu mã hóa bản ghi mới và các bản sao từ thời điểm đặt mật khẩu. Bản đã xuất trước đó giữ nguyên. Không có chức năng lấy lại mật khẩu.
2. Chọn Nhận tệp hoặc thả tệp/thư mục. Tối đa 25 MiB mỗi tệp và 50 MB mỗi lượt. Duyệt riêng từng tệp. Bản sao nằm trong IndexedDB. Đổi tên, xóa hay di chuyển không tác động tệp trên đĩa.
3. Đối chiếu số, ngày, trích yếu và nơi gửi/nhận. Nếu không tìm thấy ngày, ứng dụng điền ngày hiện tại. Cảnh báo mật dựa trên từ khóa trong phần chữ có thể đọc. So trùng tệp bằng SHA-256. Không có cảnh báo không đồng nghĩa an toàn.
4. Chọn sổ, ngành và hồ sơ đợt. Nhập hạn khi lưu để tạo việc. Việc và văn bản sửa độc lập sau khi tạo. Giao thêm việc từ màn hình chi tiết. Kéo thẻ giữa các cột, bấm ngày để thêm việc. Cấp quyền thông báo nếu cần. Trang phải đang chạy, giờ mặc định 08:00, nhắc cách 5 phút. Trình duyệt có thể trì hoãn hoặc chặn nhắc việc.
5. Gõ từ khóa không dấu rồi Enter. Tìm theo từ, cho phép sai một ký tự với từ dài. Lọc hồ sơ đợt để in hoặc xuất danh mục Word RTF và Excel XML. Chọn hai dòng để so phần chữ. Chọn tên trong Thùng rác để phục hồi. Hoàn tác thay đổi gần nhất. Trong Kho, mở cây thư mục, dùng dấu / tạo nhánh. Quy tắc gợi ý xét từ trên xuống.
6. Soạn thảo có 23 dàn ý kết hợp 8 chủ đề ngành tạo 184 khung tham khảo. Không phải 184 mẫu chính thức. Chọn hệ và ngành trước khi dùng khung. Tự điền các chỗ trống. Nút soát hỗ trợ tiêu đề, quốc hiệu, tiêu ngữ và khoảng trắng. Chưa kiểm tra lề, cỡ chữ, chữ ký, thẩm quyền hay toàn bộ yêu cầu của HD 05-HD/VPTW và TT 68/2023/TT-BQP. Kiểm tra thủ công trước khi sử dụng.
7. Trộn từ Excel bằng cách đặt trường như {{Họ tên}} rồi dán vùng bảng có hàng đầu chứa tên cột, 1 đến 200 hàng dữ liệu, mỗi ô trên một dòng. Bản nháp xuất Word dạng RTF. TCVN3 hỗ trợ các ký tự phổ biến, phải đối chiếu lại. Trình chiếu chia theo đoạn trống. In / PDF dùng hộp thoại in của trình duyệt.
8. Trong Nghiệp vụ, ghi nhật ký, nghị quyết, câu hỏi hoặc chỉ tiêu kèm đơn vị tính. Dùng cùng tên chỉ tiêu cho các đơn vị. Báo cáo cộng theo đúng tên và theo ngày ghi. Việc tính theo hạn, văn bản tính theo ngày ban hành. Kiểm tra cảnh báo trùng ngày, đơn vị và chỉ tiêu. Lọc kỳ trước khi xuất.
9. Ctrl+K mở chức năng. Kéo khối Tổng quan để sắp xếp. Thiết đặt cho phép ẩn thẻ, đổi màu, đổi cỡ chữ và xem 500 thao tác gần nhất.

## Tệp và thiết bị

- Đọc chữ UTF-8, DOCX, XLSX và PPTX cơ bản bằng API giải nén của trình duyệt. Không tái tạo bố cục Office. Dùng Tải gốc để mở bằng phần mềm tương ứng. Ảnh và PDF xem trước nếu trình duyệt hỗ trợ. Không lập chỉ mục PDF hay định dạng Office cũ.
- Chạy OCR-Windows.cmd nếu chính sách PowerShell cho phép và máy đã có gói OCR phù hợp. Chọn ảnh, sau đó nhập ảnh cùng tệp .ocr.txt tạo bên cạnh để ghép chữ. Ví dụ scan.png và scan.png.ocr.txt. Tệp chữ này không mã hóa. Cần kiểm tra khả năng đọc tiếng Việt. Không nhận PDF scan trực tiếp.
- Bluetooth.cmd mở tiện ích truyền tệp Windows. Ghép đôi thiết bị trong Windows. Khi nhận, lưu ra đĩa rồi nhập kho. Khi gửi, tải bản gốc và chọn tệp trong tiện ích Windows. Thiết bị phải hỗ trợ truyền tệp Bluetooth.

## Sao lưu và giới hạn

Các trình duyệt, hồ sơ người dùng, tiện ích và đường dẫn khác nhau có thể dùng kho khác nhau. Cửa sổ Windows và HTML có thể dùng chung kho nếu cùng trình duyệt, hồ sơ và đường dẫn. Chỉ sửa trong một cửa sổ. Có kiểm tra phiên bản khi ghi. Kho dùng một bản ghi chứa toàn bộ dữ liệu, tốn bộ nhớ khi kho tăng. Dùng thử với ít tài liệu. Bản sao tự động ngay trước lần ghi gần nhất vẫn nằm trong cùng trình duyệt và được xóa khi đổi mật khẩu. Khi khóa bằng mật khẩu, dữ liệu lưu bằng AES-GCM với khóa dẫn xuất qua PBKDF2. Chưa kiểm toán bảo mật. Tệp gốc, bản in, clipboard, bản xuất Word và Excel nằm ngoài kho.

Xuất .qlhs ra ổ riêng trước khi đổi máy, di chuyển tệp, gỡ tiện ích hoặc dọn dữ liệu trình duyệt. Thử phục hồi trong hồ sơ trình duyệt riêng. Chỉ nhập bản sao tin cậy. Phục hồi thay thế toàn bộ kho và áp dụng thiết lập mật khẩu tại đích.

Chưa có đồng bộ nhiều máy, QR/Wi-Fi, kéo tệp trực tiếp sang ứng dụng khác, ảnh thu nhỏ Office theo trang, soát thể thức toàn diện, nhập biểu Excel tùy ý, xuất PPTX, lịch lặp chạy nền, luồng trình ký nhiều tài khoản hoặc chữ ký số. Các sổ nghiệp vụ là biểu mẫu ghi chép cơ bản.

## Kiểm thử

Đã chạy thử giao diện trong Chromium tích hợp Qt trên Linux với tệp thử, 12 màn hình, nhập siêu dữ liệu, liên kết việc, tìm không dấu, thùng rác, mã hóa và phục hồi, ghép tệp chữ OCR. Xem kết quả theo commit tại [Actions](https://github.com/adminvsrm/quanlyhoso/actions). Máy Windows Server chạy tự động không thay thế Windows 10/11. OCR Windows, Bluetooth, thông báo và độ tương thích Office cần kiểm tra tại máy đích. Để chạy bài thử tự động trong hồ sơ Chromium tạm thời, cài Python Playwright và Chromium trước rồi chạy python smoke.py. Không chạy thử vào kho đang sử dụng.
