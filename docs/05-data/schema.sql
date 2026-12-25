-- =====================================================================
-- LichViet - Schema MySQL / MariaDB
-- Suy ra từ: my/*.md, my/*.txt (User Stories) + các type trong src/lib.
-- Quy ước:
--   * Engine InnoDB, utf8mb4 (tiếng Việt + emoji).
--   * Múi giờ: Task, Activity và mọi cột created_at/updated_at/deleted_at... lưu THẲNG giờ
--     Việt Nam (UTC+07:00), không quy đổi UTC. RIÊNG Event bám Google: giờ bắt đầu/kết thúc
--     lưu dạng giờ treo tường (wall-clock) trong events.time_zone (mặc định Asia/Ho_Chi_Minh).
--     PHP nên chạy ngay sau khi kết nối:  SET time_zone = '+07:00';
--   * created_at / updated_at dùng DATETIME(3) (mili-giây) để so sánh
--     Last-Write-Wins khi đồng bộ Google.
--   * Xóa mềm (deleted_at) cho Event, Task, Activity -> Thùng rác.
--   * LƯU Ý CHECK: MySQL < 8.0.16 chỉ phân tích cú pháp rồi BỎ QUA CHECK. Chạy
--     SELECT VERSION(); trên host. Nếu là MySQL 5.7 thì mọi ck_* phải được PHP kiểm tra.
--   * ROW_FORMAT=DYNAMIC (index tới 3072 byte với page 16KB; COMPACT chỉ 767 byte). Trước khi chạy:
--     SELECT VERSION(); SHOW VARIABLES LIKE 'innodb_page_size'; (và innodb_default_row_format).
--     Nếu phải bỏ DYNAMIC thì phải rút ngắn CẢ google_*_id VÀ uq_gacc_email (255 x 4 = 1020 byte).
--   * Tương thích MySQL 5.7+/8 và MariaDB 10.2+ (InfinityFree). Không dùng
--     trigger/event bắt buộc; các quy tắc cần trigger được ghi ở mục cuối.
-- =====================================================================

SET NAMES utf8mb4;

-- ---------------------------------------------------------------------
-- 1. Xác thực, tài khoản Google & cài đặt
-- ---------------------------------------------------------------------
-- LỚP 1 - Đăng nhập web (1 người dùng duy nhất): KHÔNG có bảng users.
--   Mật khẩu cố định lưu dưới dạng hash (password_hash của PHP) trong file cấu hình
--   NẰM NGOÀI thư mục public (hoặc biến môi trường), không lưu trong DB, không commit git.
--   Phiên đăng nhập dùng PHP session (cookie HttpOnly + Secure + SameSite=Lax).
-- Bảng dưới chỉ để chặn dò mật khẩu (đếm lần sai theo IP, khóa tạm).
CREATE TABLE login_attempts (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  ip            VARCHAR(45) NOT NULL,
  attempted_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  success       TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_la_ip (ip, attempted_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci ROW_FORMAT=DYNAMIC;

-- LỚP 2 - Tài khoản Google chỉ để đồng bộ Calendar/Tasks API (KHÔNG dùng để đăng nhập web).
CREATE TABLE google_accounts (
  id                  BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  email               VARCHAR(255) NOT NULL,
  display_name        VARCHAR(100) NULL,
  refresh_token_enc   TEXT NULL,                    -- mã hóa ở tầng PHP, KHÔNG lưu thô
  last_synced_at      DATETIME(3) NULL,
  created_at          DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at          DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_gacc_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci ROW_FORMAT=DYNAMIC;

-- Cài đặt ứng dụng: đúng 1 dòng (id = 1)
CREATE TABLE app_settings (
  id                            TINYINT UNSIGNED NOT NULL DEFAULT 1,
  theme                         ENUM('light','dark','system') NOT NULL DEFAULT 'system',
  default_view                  ENUM('day','week','month','year','schedule') NOT NULL DEFAULT 'week',
  week_start                    TINYINT UNSIGNED NOT NULL DEFAULT 1,       -- 1 = Thứ Hai, 0 = Chủ Nhật
  show_weekend                  TINYINT(1) NOT NULL DEFAULT 1,
  use_24h                       TINYINT(1) NOT NULL DEFAULT 1,
  show_task_layer               TINYINT(1) NOT NULL DEFAULT 1,
  default_event_reminder_min    INT UNSIGNED NULL DEFAULT 10,              -- NULL = Không nhắc
  default_task_reminder_time    TIME NOT NULL DEFAULT '09:00:00',          -- Task chỉ có ngày hạn
  default_google_account_id     BIGINT UNSIGNED NULL,                      -- tài khoản cho Event mới
  updated_at                    DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  CONSTRAINT ck_set_single CHECK (id = 1),
  CONSTRAINT fk_set_gacc FOREIGN KEY (default_google_account_id) REFERENCES google_accounts (id) ON DELETE SET NULL,
  CONSTRAINT ck_set_week_start CHECK (week_start IN (0, 1)),
  CONSTRAINT ck_set_reminder CHECK (default_event_reminder_min IS NULL OR default_event_reminder_min <= 40320)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci ROW_FORMAT=DYNAMIC;

-- Tạo sẵn dòng cài đặt duy nhất.
INSERT INTO app_settings (id) VALUES (1);

-- ---------------------------------------------------------------------
-- 2. Calendar
--    1 Calendar chứa nhiều Event; 1 Event thuộc đúng 1 Calendar.
--    Ẩn/hiện Calendar chỉ đổi is_visible, không xóa dữ liệu.
-- ---------------------------------------------------------------------
CREATE TABLE calendars (
  id                 BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  google_account_id  BIGINT UNSIGNED NULL,           -- "Nguồn (email)"; NULL = chưa gắn Google
  name               VARCHAR(100) NOT NULL,
  description        VARCHAR(500) NULL,
  color              ENUM('blue','green','coral','amber','pink','teal') NOT NULL DEFAULT 'blue',
  is_visible         TINYINT(1) NOT NULL DEFAULT 1,
  is_default         TINYINT(1) NOT NULL DEFAULT 0,  -- Calendar "Chưa phân loại" của mỗi tài khoản
  google_calendar_id VARCHAR(255) CHARACTER SET ascii COLLATE ascii_bin NULL,
  events_sync_token  VARCHAR(255) NULL,
  created_at         DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at         DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_cal_google (google_account_id, google_calendar_id),
  -- Ngắt liên kết tài khoản => xóa Calendar (kéo theo Event) của tài khoản đó.
  CONSTRAINT fk_cal_gacc FOREIGN KEY (google_account_id) REFERENCES google_accounts (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci ROW_FORMAT=DYNAMIC;

-- ---------------------------------------------------------------------
-- 3. Event - BÁM SÁT Google Calendar API (Events resource)
--    Thời gian (như start/end của Google):
--      time_zone     : IANA, múi giờ của start. Google khai triển chuỗi lặp theo múi giờ này.
--      end_time_zone : NULL = trùng time_zone (Google cho phép end.timeZone khác start).
--      ca_ngay = 1 : start.date / end.date. ngay_ket_thuc là NGÀY CUỐI (tính cả ngày đó);
--                    đẩy Google: end.date = ngay_ket_thuc + 1 ngày. gio_* = NULL.
--      ca_ngay = 0 : start.dateTime / end.dateTime, lưu dạng giờ treo tường trong time_zone
--                    (end: end_time_zone nếu có). Hiển thị cho người dùng thì quy đổi sang giờ VN.
--    Lặp lại (như trường `recurrence` của Google):
--      recurrence  : các dòng RFC 5545, mỗi dòng 1 hàng. Ví dụ:
--                      RRULE:FREQ=MONTHLY;BYDAY=2TU;COUNT=12
--                      EXDATE;TZID=Asia/Ho_Chi_Minh:20261215T090000
--                      RDATE;TZID=Asia/Ho_Chi_Minh:20261220T090000
--                    NULL = không lặp. KHÔNG chứa DTSTART/DTEND (Google không cho phép).
--                    Lưu NGUYÊN BẢN để đồng bộ hai chiều không làm mất quy tắc.
--      recur_until : ngày cuối có thể xuất hiện của CẢ recurrence set (RRULE + RDATE; EXDATE không
--                    làm tăng mốc này). NULL = không lặp hoặc không giới hạn. PHP tính lại mỗi khi
--                    sửa recurrence; chỉ để lọc nhanh, nguồn sự thật là `recurrence`.
--                    Lần xuất hiện bị DỜI ra ngoài mốc này nằm trong event_overrides (xem mục 9).
--    status, busy_status (transparency), etag, updated: lưu như Google.
-- ---------------------------------------------------------------------
CREATE TABLE events (
  id                 BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  calendar_id        BIGINT UNSIGNED NOT NULL,
  title              VARCHAR(255) NOT NULL,
  description        TEXT NULL,
  location           VARCHAR(255) NULL,
  status             ENUM('confirmed','tentative','cancelled') NOT NULL DEFAULT 'confirmed',
  ca_ngay            TINYINT(1) NOT NULL DEFAULT 0,
  ngay_bat_dau       DATE NOT NULL,
  ngay_ket_thuc      DATE NOT NULL,
  gio_bat_dau        TIME NULL,
  gio_ket_thuc       TIME NULL,
  time_zone          VARCHAR(64) NOT NULL DEFAULT 'Asia/Ho_Chi_Minh',
  end_time_zone      VARCHAR(64) NULL,
  busy_status        ENUM('busy','free') NOT NULL DEFAULT 'busy',
  phan_loai          ENUM('SU_KIEN') NOT NULL DEFAULT 'SU_KIEN',
  event_type         VARCHAR(32) NOT NULL DEFAULT 'default',   -- eventType của Google; khác 'default' => chỉ đọc
  recurrence         MEDIUMTEXT NULL,                 -- nhiều EXDATE/RDATE có thể vượt 64KB của TEXT
  recur_until        DATE NULL,
  split_from_id      BIGINT UNSIGNED NULL,            -- "Các lần sau": chuỗi mới tách từ chuỗi cũ
  google_event_id    VARCHAR(1024) CHARACTER SET ascii COLLATE ascii_bin NULL,   -- Google: 5..1024 ký tự
  google_etag        VARCHAR(255) NULL,
  google_updated_at  DATETIME(3) NULL,                -- trường `updated` của Google (đã đổi sang giờ VN)
  last_synced_at     DATETIME(3) NULL,
  deleted_at         DATETIME(3) NULL,                -- NULL = chưa xóa (Thùng rác)
  created_at         DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at         DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_ev_range (deleted_at, ngay_bat_dau, ngay_ket_thuc),
  -- calendar_id đã có index qua uq_ev_google (tiền tố); deleted_at đã có qua idx_ev_range.
  UNIQUE KEY uq_ev_google (calendar_id, google_event_id),
  CONSTRAINT fk_ev_cal   FOREIGN KEY (calendar_id) REFERENCES calendars (id) ON DELETE CASCADE,
  CONSTRAINT fk_ev_split FOREIGN KEY (split_from_id) REFERENCES events (id) ON DELETE SET NULL,
  -- end_time_zone khác start thì giờ treo tường của end có thể "đi lùi" (vd bay qua múi giờ).
  CONSTRAINT ck_ev_dates CHECK (ngay_ket_thuc >= ngay_bat_dau OR end_time_zone IS NOT NULL),
  CONSTRAINT ck_ev_time CHECK (
    (ca_ngay = 1 AND gio_bat_dau IS NULL AND gio_ket_thuc IS NULL AND end_time_zone IS NULL)
    OR (ca_ngay = 0 AND gio_bat_dau IS NOT NULL AND gio_ket_thuc IS NOT NULL
        AND (end_time_zone IS NOT NULL OR ngay_ket_thuc > ngay_bat_dau OR gio_ket_thuc >= gio_bat_dau))   -- Google cho phép start = end
  ),
  CONSTRAINT ck_ev_recur CHECK (recur_until IS NULL OR (recurrence IS NOT NULL AND recur_until >= ngay_bat_dau))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci ROW_FORMAT=DYNAMIC;

-- Ngoại lệ của 1 lần xuất hiện (instance), như Google:
--   recurringEventId = events.google_event_id; originalStartTime = original_start
--   (giờ treo tường theo time_zone của chuỗi; sự kiện cả ngày: ngày đó lúc 00:00:00).
--   status = 'cancelled' nghĩa là lần đó bị xóa.
--   NULL = kế thừa giá trị của chuỗi. Muốn XÓA giá trị riêng ở instance (vd bỏ địa điểm):
--   chuỗi rỗng '' cho title/description/location.
CREATE TABLE event_overrides (
  id                 BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  event_id           BIGINT UNSIGNED NOT NULL,
  original_start     DATETIME NOT NULL,
  status             ENUM('confirmed','tentative','cancelled') NULL,
  title              VARCHAR(255) NULL,
  description        TEXT NULL,
  location           VARCHAR(255) NULL,
  ca_ngay            TINYINT(1) NULL,                 -- NULL = kế thừa; 0/1 = instance đổi kiểu cả ngày/có giờ
  ngay_bat_dau       DATE NULL,
  ngay_ket_thuc      DATE NULL,
  gio_bat_dau        TIME NULL,
  gio_ket_thuc       TIME NULL,
  time_zone          VARCHAR(64) NULL,
  busy_status        ENUM('busy','free') NULL,
  google_event_id    VARCHAR(1024) CHARACTER SET ascii COLLATE ascii_bin NULL,   -- id của instance
  google_etag        VARCHAR(255) NULL,
  google_updated_at  DATETIME(3) NULL,
  created_at         DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at         DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_eo (event_id, original_start),
  KEY idx_eo_date (ngay_bat_dau, ngay_ket_thuc),      -- tìm instance đã dời vào khoảng đang xem
  CONSTRAINT fk_eo_event FOREIGN KEY (event_id) REFERENCES events (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci ROW_FORMAT=DYNAMIC;

-- Nhắc nhở của Event: tối đa 5 mốc / Event, dùng chung cho cả ca_ngay = 0 và = 1 (như Kotlin).
-- Quy đổi phút: PHUT = 1, GIO = 60, NGAY = 1440, TUAN = 10080. Tối đa 4 tuần (40320 phút).
CREATE TABLE event_reminders (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  event_id    BIGINT UNSIGNED NOT NULL,
  so_luong    INT UNSIGNED NOT NULL,
  don_vi      ENUM('PHUT','GIO','NGAY','TUAN') NOT NULL,
  method      ENUM('popup','email') NOT NULL DEFAULT 'popup',   -- Google bắt buộc có method
  PRIMARY KEY (id),
  KEY idx_er_event (event_id),
  CONSTRAINT fk_er_event FOREIGN KEY (event_id) REFERENCES events (id) ON DELETE CASCADE,
  CONSTRAINT ck_er_max CHECK (
    so_luong * CASE don_vi WHEN 'PHUT' THEN 1 WHEN 'GIO' THEN 60 WHEN 'NGAY' THEN 1440 ELSE 10080 END <= 40320
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci ROW_FORMAT=DYNAMIC;

-- ---------------------------------------------------------------------
-- 3b. Danh sách Task (Google Tasks: /lists/{tasklist}/tasks)
--     Google Tasks KHÔNG có syncToken; mốc đồng bộ là updatedMin (lưu theo từng list).
-- ---------------------------------------------------------------------
CREATE TABLE task_lists (
  id                 BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  google_account_id  BIGINT UNSIGNED NULL,
  google_tasklist_id VARCHAR(255) CHARACTER SET ascii COLLATE ascii_bin NULL,
  title              VARCHAR(1024) NOT NULL,           -- Google cho phép tới 1024 ký tự
  tasks_updated_min  DATETIME(3) NULL,               -- mốc updatedMin cho lần đồng bộ sau
  created_at         DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at         DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_tl_google (google_account_id, google_tasklist_id),
  CONSTRAINT fk_tl_gacc FOREIGN KEY (google_account_id) REFERENCES google_accounts (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci ROW_FORMAT=DYNAMIC;

-- ---------------------------------------------------------------------
-- 4. Task (+ Task con, tối đa 1 cấp)
--    status chỉ lưu 'incomplete' | 'completed'. "Overdue" được TÍNH từ hạn
--    (xem view v_tasks) vì nó thay đổi theo thời gian, không phải dữ liệu.
-- ---------------------------------------------------------------------
CREATE TABLE tasks (
  id               BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  task_list_id     BIGINT UNSIGNED NULL,               -- NULL = Task chỉ có ở app, chưa gắn list Google
  parent_id        BIGINT UNSIGNED NULL,               -- NULL = Task cha; có giá trị = Task con
  title            VARCHAR(1024) NOT NULL,             -- Google cho phép tới 1024 ký tự
  description      TEXT NULL,
  color            ENUM('blue','green','coral','amber','pink','teal') NULL,
  due_date         DATE NULL,
  due_time         TIME NULL,                          -- NULL = chỉ có ngày (cả ngày)
  is_important     TINYINT(1) NOT NULL DEFAULT 0,      -- Ma trận Eisenhower
  is_urgent        TINYINT(1) NOT NULL DEFAULT 0,
  status           ENUM('incomplete','completed') NOT NULL DEFAULT 'incomplete',
  completed_at     DATETIME NULL,                      -- người dùng được sửa tay
  google_task_id   VARCHAR(255) CHARACTER SET ascii COLLATE ascii_bin NULL,
  google_etag      VARCHAR(255) NULL,
  google_updated_at DATETIME(3) NULL,                  -- trường `updated` của Google (đã đổi sang giờ VN)
  last_synced_at   DATETIME(3) NULL,
  deleted_at       DATETIME(3) NULL,
  created_at       DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at       DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_task_user (deleted_at, status),
  KEY idx_task_due (due_date),
  KEY idx_task_parent (parent_id),
  -- task_list_id đã có index qua uq_task_google (tiền tố).
  UNIQUE KEY uq_task_google (task_list_id, google_task_id),
  -- Xóa Task cha => xóa luôn Task con (sau khi người dùng xác nhận ở UI).
  CONSTRAINT fk_task_list FOREIGN KEY (task_list_id) REFERENCES task_lists (id) ON DELETE CASCADE,
  CONSTRAINT fk_task_parent FOREIGN KEY (parent_id) REFERENCES tasks (id) ON DELETE CASCADE,
  CONSTRAINT ck_task_due CHECK (due_time IS NULL OR due_date IS NOT NULL),
  CONSTRAINT ck_task_done CHECK (
    (status = 'incomplete' AND completed_at IS NULL)
    OR (status = 'completed' AND completed_at IS NOT NULL)
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci ROW_FORMAT=DYNAMIC;

-- ---------------------------------------------------------------------
-- 5. Activity (Ghi nhận hoạt động)
--    point : chỉ có ngày (+ giờ tùy chọn), không có status/duration.
--    range : bắt buộc start_time; chưa có end => in_progress; có end => completed;
--            người dùng hủy => cancelled.
-- ---------------------------------------------------------------------
CREATE TABLE activities (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  title         VARCHAR(255) NOT NULL,
  kind          ENUM('point','range') NOT NULL,
  start_date    DATE NOT NULL,
  start_time    TIME NULL,
  end_date      DATE NULL,
  end_time      TIME NULL,
  note          TEXT NULL,
  status        ENUM('in_progress','completed','cancelled') NULL,   -- NULL với 'point'
  -- Duration tự tính = End - Start (phút); NULL nếu chưa kết thúc / bị hủy / point.
  duration_min  INT GENERATED ALWAYS AS (
    CASE WHEN kind = 'range' AND status = 'completed'
              AND end_date IS NOT NULL AND end_time IS NOT NULL AND start_time IS NOT NULL
         THEN TIMESTAMPDIFF(MINUTE, TIMESTAMP(start_date, start_time), TIMESTAMP(end_date, end_time))
         ELSE NULL END
  ) VIRTUAL,
  deleted_at    DATETIME(3) NULL,
  created_at    DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at    DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_act_user (deleted_at, start_date),
  KEY idx_act_status (status),
  CONSTRAINT ck_act_point CHECK (kind <> 'point' OR (status IS NULL AND end_date IS NULL AND end_time IS NULL)),
  CONSTRAINT ck_act_range CHECK (kind <> 'range' OR (start_time IS NOT NULL AND status IS NOT NULL)),
  CONSTRAINT ck_act_status CHECK (
    status IS NULL
    OR (status = 'cancelled' AND end_date IS NULL AND end_time IS NULL)   -- chỉ hủy được từ in_progress
    OR (status = 'in_progress' AND end_date IS NULL AND end_time IS NULL)
    OR (status = 'completed'   AND end_date IS NOT NULL AND end_time IS NOT NULL)
  ),
  CONSTRAINT ck_act_order CHECK (
    end_date IS NULL OR end_time IS NULL OR start_time IS NULL
    OR TIMESTAMP(end_date, end_time) >= TIMESTAMP(start_date, start_time)
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci ROW_FORMAT=DYNAMIC;

-- ---------------------------------------------------------------------
-- 6. View tiện dụng
-- ---------------------------------------------------------------------
-- Task kèm trạng thái "overdue" tính theo giờ hiện tại (giờ VN, nhờ SET time_zone).
--   Chỉ có ngày  : quá hạn từ ngày kế tiếp.
--   Có ngày + giờ: quá hạn khi NOW() vượt deadline.
CREATE OR REPLACE VIEW v_tasks AS
SELECT t.*,
  CASE
    WHEN t.status = 'completed' THEN 'completed'
    WHEN t.due_date IS NULL THEN 'incomplete'
    WHEN t.due_time IS NULL AND CURDATE() > t.due_date THEN 'overdue'
    WHEN t.due_time IS NOT NULL AND NOW() > TIMESTAMP(t.due_date, t.due_time) THEN 'overdue'
    ELSE 'incomplete'
  END AS effective_status
FROM tasks t;

-- Tiến độ Task cha = số Task con hoàn thành / tổng Task con.
CREATE OR REPLACE VIEW v_task_progress AS
SELECT p.id AS task_id,
       COUNT(c.id) AS total_subtasks,
       SUM(c.status = 'completed') AS done_subtasks,
       CASE WHEN COUNT(c.id) = 0 THEN 0
            ELSE ROUND(100 * SUM(c.status = 'completed') / COUNT(c.id)) END AS progress_pct
FROM tasks p
LEFT JOIN tasks c ON c.parent_id = p.id AND c.deleted_at IS NULL
WHERE p.parent_id IS NULL AND p.deleted_at IS NULL
GROUP BY p.id;

-- ---------------------------------------------------------------------
-- 7. Thùng rác: giữ tối đa 90 ngày rồi xóa vĩnh viễn
--    Chạy bằng cron PHP mỗi ngày (InfinityFree thường không có EVENT scheduler).
-- ---------------------------------------------------------------------
-- DELETE FROM events     WHERE deleted_at IS NOT NULL AND deleted_at < NOW() - INTERVAL 90 DAY;
-- DELETE FROM tasks      WHERE deleted_at IS NOT NULL AND deleted_at < NOW() - INTERVAL 90 DAY;
-- DELETE FROM activities WHERE deleted_at IS NOT NULL AND deleted_at < NOW() - INTERVAL 90 DAY;

-- ---------------------------------------------------------------------
-- 8. Quy tắc KHÔNG ép được bằng khóa/CHECK -> làm ở PHP (hoặc trigger nếu host cho phép)
-- ---------------------------------------------------------------------
--  * Tối đa 5 reminder / Event (đếm event_reminders trước khi INSERT).
--  * Task chỉ 1 cấp: khi gán parent_id, Task cha phải có parent_id IS NULL.
--  * Lặp: recurrence phải là các dòng RFC 5545 hợp lệ (RRULE/RDATE/EXDATE, không DTSTART).
--    Google giới hạn 730 lần: COUNT <= 730; "Không bao giờ" thì lưu COUNT=730. PHP tính lại
--    recur_until mỗi khi sửa recurrence.
--  * Cả ngày: ngay_ket_thuc là ngày cuối; khi đẩy Google thì end.date = ngay_ket_thuc + 1.
--  * Nhắc nhở không trùng nhau sau khi quy đổi phút (60 PHUT trùng 1 GIO).
--  * Sửa chuỗi lặp theo phạm vi: "Chỉ lần này" = tạo/sửa event_overrides (xóa lần đó:
--    status='cancelled'); "Các lần sau" tách chuỗi mới (split_from_id); "Tất cả" sửa dòng chủ.
--  * Mỗi google_account có đúng 1 Calendar is_default = 1 ("Chưa phân loại").
--  * Hoàn thành Task: set status='completed' + completed_at = NOW() (nếu chưa nhập tay);
--    bỏ hoàn thành: status='incomplete' + completed_at = NULL.
--  * Hủy Activity chỉ cho phép khi status = 'in_progress'.
--  * Mọi API (trừ /login) phải kiểm tra session đã đăng nhập; chặn đăng nhập sai quá
--    5 lần/15 phút theo IP bằng login_attempts. Luôn dùng prepared statements.
--  * Đồng bộ Google: giờ hạn (due_time) của Task không đẩy sang Google Tasks, và khi
--    nhập từ Google KHÔNG được ghi đè due_time thành NULL.
--
-- ---------------------------------------------------------------------
-- 9. Ghi chú cho logic ĐỒNG BỘ GOOGLE (làm ở PHP, không đổi DB)
-- ---------------------------------------------------------------------
--  Event:
--  * Ghi lên Google bằng PATCH (không dùng PUT) để không xóa các trường Google có
--    mà schema không có (attendees, conference...).
--  * Gửi start.timeZone = events.time_zone (và end.timeZone = end_time_zone nếu có). Bắt buộc với
--    sự kiện lặp. Sự kiện cả ngày dùng start.date/end.date, không có timeZone.
--  * Nhắc nhở: gửi reminders.useDefault = false + overrides[{method, minutes}].
--  * Kéo về: dùng events_sync_token; gặp 410 thì xóa token + đồng bộ lại toàn bộ.
--    Ghi: dùng google_etag (If-Match); xung đột thì kéo bản Google về rồi thử lại.
--    LWW theo updated_at chỉ là phương án cuối (Google `updated` không đổi khi
--    chỉ sửa reminder).
--  * recurrence gửi/nhận NGUYÊN BẢN (mảng chuỗi RFC 5545). Không tự sinh lại từ cột khác.
--    Sự kiện có giờ: UNTIL dạng UTC (RFC 5545); sự kiện cả ngày: UNTIL dạng ngày.
--  * Kéo instance (singleEvents hoặc events.instances): instance có recurringEventId +
--    originalStartTime -> lưu vào event_overrides (original_start theo time_zone của chuỗi).
--    Instance status='cancelled' -> override status='cancelled'.
--  * "Các lần sau": đặt UNTIL cho chuỗi cũ rồi tạo chuỗi mới, split_from_id = chuỗi cũ, trong
--    1 transaction. Chuỗi cũ dùng COUNT: tính lần xuất hiện cuối trước điểm tách, đặt UNTIL đúng
--    tại đó (giữ nguyên tập lần xuất hiện cũ), chuỗi mới nhận COUNT còn lại. RDATE, EXDATE và
--    event_overrides từ điểm tách trở đi chuyển sang chuỗi mới; trước điểm tách giữ ở chuỗi cũ.
--  * Event gốc status='cancelled' từ Google là tombstone (chỉ có id): tìm theo google_event_id
--    rồi đánh dấu xóa; KHÔNG tạo Event mới từ resource chỉ có id. Instance cancelled: giữ trong
--    event_overrides suốt vòng đời chuỗi.
--  * Giữ nguyên mọi dòng recurrence Google gửi (kể cả EXRULE, RDATE;VALUE=PERIOD); không tự xóa.
--    Event có event_type <> 'default' hoặc recurrence PHP không khai triển được: chỉ đọc.
--    PATCH chỉ gửi trường LichViet quản lý.
--  * Kiểm tra end >= start: quy cả hai về mốc thời gian thực (theo time_zone / end_time_zone) rồi
--    so sánh; không so wall-clock giữa hai múi giờ (CHECK chỉ bắt lỗi thô).
--  * Xem lịch (tách 2 truy vấn, KHÔNG dùng ngay_ket_thuc cho chuỗi lặp):
--      Không lặp: WHERE deleted_at IS NULL AND recurrence IS NULL
--                   AND ngay_bat_dau <= :den AND ngay_ket_thuc >= :tu
--      Chuỗi lặp: WHERE deleted_at IS NULL AND recurrence IS NOT NULL
--                   AND ngay_bat_dau <= :den AND (recur_until IS NULL OR recur_until >= :tu)
--      Instance đã dời: SELECT ... FROM event_overrides WHERE ngay_bat_dau <= :den AND
--                   ngay_ket_thuc >= :tu (độc lập với truy vấn chuỗi; chuỗi cha lấy theo event_id).
--    PHP khai triển DTSTART + RRULE + RDATE - EXDATE, áp override theo original_start, bỏ
--    cancelled, rồi quy về giờ VN để lọc. SQL lấy khoảng RỘNG hơn 1 ngày hai đầu (sự kiện múi
--    giờ khác có thể lệch ngày); sự kiện cả ngày thì so theo DATE, không quy múi giờ.
--  Task:
--  * Task đã liên kết Google thuộc 1 task_list (google_tasklist_id); Task chỉ có ở app thì task_list_id = NULL. Kéo về bằng
--    tasks.list?updatedMin=task_lists.tasks_updated_min&showDeleted=true&showHidden=true.
--  * due gửi dạng 'YYYY-MM-DDT00:00:00.000Z', đọc phần NGÀY theo UTC (không quy đổi múi giờ).
--  * parent là chỉ-đọc: tạo Task con dùng tham số parent khi insert, đổi cha dùng move.
--  * status: incomplete <-> needsAction; completed <-> completed (+ completed_at).
--  * Đồng bộ hai chiều: lưu google_updated_at và google_etag mỗi lần kéo về. Khi đẩy lên
--    dùng If-Match (etag); lỗi 412 => kéo bản Google về, so sánh, rồi quyết định.
--  * Kéo Google Tasks: đọc hết nextPageToken (tối đa 100 Task/trang), xử lý xong TẤT CẢ
--    mới cập nhật task_lists.tasks_updated_min. Lọc quá hạn viết trực tiếp trên bảng tasks
--    (để dùng index), không lọc theo cột effective_status của view:
--      WHERE deleted_at IS NULL AND status='incomplete'
--        AND (due_date < CURDATE() OR (due_date = CURDATE() AND due_time IS NOT NULL AND due_time < CURTIME()))
--  * Ngữ nghĩa: Google coi `due` là ngày dự kiến làm, LichViet coi due_date là hạn. Chấp nhận
--    khác biệt này khi ánh xạ.
--  * Ngắt tài khoản Google: xóa Calendar (kéo theo Event) VÀ task_lists (kéo theo Task của list đó),
--    không qua thùng rác. UI phải cảnh báo. (Muốn giữ Task: đổi fk_tl_gacc thành SET NULL.)
--  Toàn vẹn Task (PHP, trong transaction; CHECK không dùng được vì cột nằm trong FK cascade):
--  * Task không được tự làm cha (parent_id <> id); cha phải có parent_id IS NULL (1 cấp).
--  * Xóa mềm Task cha => xóa mềm luôn Task con cùng deleted_at; khôi phục cha => khôi phục
--    các con có deleted_at trùng. Task cha hoàn thành KHÔNG tự đổi trạng thái con (và ngược lại).
--  Thùng rác 90 ngày: cron ghi log kết quả; chỉ xóa vĩnh viễn khi bản ghi đã đẩy xóa lên Google
--    thành công (hoặc không có google_*_id). Cron lỗi thì lần chạy sau tự xử lý tiếp.
