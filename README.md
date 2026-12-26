# Dược Viên Tool

Thu hoạch, bắt Linh Trùng và gieo lại cây ở Dược Viên (Tu Tiên Hội).

## Cài đặt

Cần Node.js 20 trở lên và Google Chrome.

1. IntelliJ IDEA: **File > Open**, chọn thư mục `duoc-vien-tool`.
2. Mở Terminal trong IntelliJ, chạy:

```
npm install
npm test
```

`npm test` chạy trên vườn giả lập, không đụng tới game.

## Chạy

| Lệnh | Việc làm |
|---|---|
| `npm run check` | Chỉ xem trạng thái từng chậu, không thu, không trồng |
| `npm start` | Làm một lượt rồi thoát |
| `npm run loop` | Lặp lại theo `intervalMinutes`, dừng bằng Ctrl+C |

Tool điều khiển thẳng tab Dược Viên trong Chrome đang mở của bạn, không mở cửa sổ mới.
Làm một lần duy nhất: trong Chrome mở `chrome://inspect/#remote-debugging` và bật
"Allow remote debugging for this browser instance" (cần Chrome 144+). Chrome có thể hỏi
cho phép kết nối, bấm Cho phép. Sau đó mở sẵn tab Dược Viên đã đăng nhập rồi chạy lệnh.

Bảng điều khiển trên web: `npm run panel`, rồi mở http://127.0.0.1:3456.

## Cấu hình (`config.json`)

- `crops`: cây trồng cho từng tầng, ghi đúng tên trong game. Để `""` thì chỉ thu, không trồng.
- `intervalMinutes`: số phút giữa hai lượt, tối thiểu 5.
- `maxSpendPerRound`: số Dược Tiền tối đa được chi trong một lượt.

## Giới hạn

- Không bấm Chín ngay, Nhổ bỏ, Chiết Cành, mua bán, nhận lò hay mở tầng.
- Không chạm vào cửa sổ Chrome của tool khi nó đang chạy.
- Chỉ dùng trong phạm vi admin game đã cho phép.

# ToolClaude

# ToolClaude
