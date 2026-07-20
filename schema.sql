-- STREAMING_CHUNK: Khởi tạo các bảng cơ sở dữ liệu SQLite cho D1
-- 1. Bảng lưu trữ cấu hình chung (Tên bé, Avatar, Theme, iCal Link)
CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
);

-- Chèn dữ liệu cài đặt mặc định ban đầu
INSERT OR IGNORE INTO settings (key, value) VALUES ('childName', 'Hannah');
INSERT OR IGNORE INTO settings (key, value) VALUES ('avatar', '🦄');
INSERT OR IGNORE INTO settings (key, value) VALUES ('theme', 'pink');
INSERT OR IGNORE INTO settings (key, value) VALUES ('icalUrl', '');

-- 2. Bảng Thời khóa biểu (Học chính khóa & Học thêm ngoại khóa)
CREATE TABLE IF NOT EXISTS schedule (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    day_of_week INTEGER NOT NULL, -- 2: Thứ 2, ..., 8: Chủ nhật
    subject_name TEXT NOT NULL,
    time_range TEXT NOT NULL,
    type TEXT NOT NULL,           -- 'main' (Chính khóa) hoặc 'extra' (Học thêm)
    color TEXT NOT NULL           -- 'pink', 'purple', 'blue', 'green', 'orange'
);

-- 3. Bảng Việc cần làm thông minh (Todo List)
CREATE TABLE IF NOT EXISTS todos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    task_name TEXT NOT NULL,
    repeat TEXT NOT NULL,         -- 'once' (làm một lần), 'daily' (hàng ngày), 'weekly' (hàng tuần)
    day_of_week INTEGER,          -- Giá trị từ 2-8 nếu lặp lại hàng tuần
    due_date TEXT,                -- Định dạng YYYY-MM-DD nếu làm một lần
    completed_dates TEXT          -- Chuỗi JSON mảng lưu các ngày đã hoàn thành, ví dụ: '["2026-07-15", "2026-07-16"]'
);

-- 4. Bảng Dòng thời gian sinh hoạt cố định (Daily Routine)
CREATE TABLE IF NOT EXISTS routine (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    time TEXT NOT NULL,           -- Định dạng giờ "HH:MM"
    activity TEXT NOT NULL,
    icon TEXT NOT NULL            -- Emoji đại diện
);

-- 5. Bảng Nhãn ghi chú dán tường (Notes)
CREATE TABLE IF NOT EXISTS notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    content TEXT NOT NULL,
    color TEXT NOT NULL           -- 'yellow', 'pink', 'blue', 'green'
);

-- 6. Bảng Sự kiện lịch tháng (Events)
CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    date TEXT NOT NULL,           -- Định dạng YYYY-MM-DD
    color TEXT NOT NULL           -- 'red', 'blue', 'purple', 'green'
);

-- 7. Bảng Cuộc thi & Mục tiêu (Competitions)
CREATE TABLE IF NOT EXISTS competitions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    date TEXT NOT NULL,           -- Định dạng YYYY-MM-DD
    time TEXT,                    -- Định dạng giờ
    goal TEXT NOT NULL,           -- Mục tiêu cá nhân của bé
    status TEXT NOT NULL,         -- 'upcoming' hoặc 'completed'
    icon TEXT NOT NULL
);