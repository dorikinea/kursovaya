DROP TABLE IF EXISTS users;
-- 1. Пользователи
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user' -- 'user' или 'admin'
);

-- 2. Ассеты
CREATE TABLE IF NOT EXISTS assets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    file_path TEXT NOT NULL,      -- Путь к файлу на сервере
    file_type TEXT NOT NULL,      -- 'video', 'image', 'audio', 'text'
    status TEXT NOT NULL DEFAULT 'draft', -- 'draft', 'review', 'approved'
    uploader_id INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 3. Теги (Пользовательские)
CREATE TABLE IF NOT EXISTS tags (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL
);

-- 4. Связь Ассетов и Тегов
CREATE TABLE IF NOT EXISTS asset_tags (
    asset_id INTEGER,
    tag_id INTEGER,
    PRIMARY KEY (asset_id, tag_id)
);

-- 5. Избранное (просто на будущее, чтобы было)
CREATE TABLE IF NOT EXISTS favorites (
    user_id INTEGER,
    asset_id INTEGER,
    PRIMARY KEY (user_id, asset_id)
);

-- Тестовый админ (пароль '1234')
INSERT INTO users (username, password, role) VALUES ('admin', '1234', 'admin');