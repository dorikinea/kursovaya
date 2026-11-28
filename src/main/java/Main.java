import com.sun.net.httpserver.HttpServer;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.UUID;

public class Main {
    public static void main(String[] args) throws IOException {
        HttpServer server = HttpServer.create(new InetSocketAddress(8000), 0);
        
        // 1. Отдача статических файлов
        server.createContext("/", exchange -> {
            String path = exchange.getRequestURI().getPath();
            if (path.equals("/")) path = "/index.html";

            File file;
            if (path.startsWith("/uploads/")) {
                file = new File("uploads" + path.substring(8));
            } else {
                file = new File("public" + path);
            }
            
            if (file.exists() && !file.isDirectory()) {
                byte[] response = Files.readAllBytes(file.toPath());
                if (path.endsWith(".css")) exchange.getResponseHeaders().set("Content-Type", "text/css");
                else if (path.endsWith(".js")) exchange.getResponseHeaders().set("Content-Type", "application/javascript");
                else if (path.matches("(?i).*\\.(png|jpg|jpeg|gif)$")) exchange.getResponseHeaders().set("Content-Type", "image/jpeg");
                else exchange.getResponseHeaders().set("Content-Type", "text/html; charset=UTF-8");
                
                exchange.sendResponseHeaders(200, response.length);
                OutputStream os = exchange.getResponseBody();
                os.write(response);
                os.close();
            } else {
                String response = "404 Not Found";
                exchange.sendResponseHeaders(404, response.length());
                exchange.getResponseBody().write(response.getBytes());
                exchange.close();
            }
        });

        // 2. Регистрация
        server.createContext("/api/register", exchange -> {
            if ("POST".equals(exchange.getRequestMethod())) {
                String body = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
                String[] parts = body.split(":");
                if (parts.length == 2) {
                    String result = DatabaseHandler.registerUser(parts[0], parts[1]);
                    byte[] response = result.getBytes(StandardCharsets.UTF_8);
                    exchange.sendResponseHeaders(200, response.length);
                    exchange.getResponseBody().write(response);
                    exchange.close();
                }
            }
        });

        // 3. Логин
        server.createContext("/api/login", exchange -> {
            if ("POST".equals(exchange.getRequestMethod())) {
                String body = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
                String[] parts = body.split(":");
                if (parts.length == 2) {
                    String result = DatabaseHandler.loginUser(parts[0], parts[1]);
                    byte[] response = result.getBytes(StandardCharsets.UTF_8);
                    exchange.sendResponseHeaders(200, response.length);
                    exchange.getResponseBody().write(response);
                    exchange.close();
                }
            }
        });

        // 4. ЗАГРУЗКА ФАЙЛА (Ручной разбор)
        server.createContext("/api/upload", exchange -> {
            if ("POST".equals(exchange.getRequestMethod())) {
                try {
                    String contentType = exchange.getRequestHeaders().getFirst("Content-Type");
                    if (contentType == null || !contentType.startsWith("multipart/form-data")) {
                        throw new RuntimeException("Invalid Content-Type");
                    }
                    // Извлекаем boundary (границу между частями запроса)
                    String boundary = contentType.substring(contentType.indexOf("boundary=") + 9);
                    byte[] bodyBytes = exchange.getRequestBody().readAllBytes();
                    
                    // Парсим данные
                    String result = parseAndSaveMultipart(bodyBytes, boundary);
                    
                    byte[] response = result.getBytes(StandardCharsets.UTF_8);
                    exchange.sendResponseHeaders(200, response.length);
                    exchange.getResponseBody().write(response);
                    exchange.close();
                } catch (Exception e) {
                    e.printStackTrace();
                    String error = "ERROR: " + e.getMessage();
                    exchange.sendResponseHeaders(500, error.length());
                    exchange.getResponseBody().write(error.getBytes());
                    exchange.close();
                }
            }
        });

        // 5. Получение всех ассетов
        server.createContext("/api/assets", exchange -> {
            String json = DatabaseHandler.getAllAssets();
            byte[] response = json.getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().set("Content-Type", "application/json; charset=UTF-8");
            exchange.sendResponseHeaders(200, response.length);
            exchange.getResponseBody().write(response);
            exchange.close();
        });

        server.start();
        System.out.println("Сервер запущен! Перейдите по ссылке: http://localhost:8000");
    }

    // --- РУЧНОЙ ПАРСЕР ФАЙЛОВ ---
    private static String parseAndSaveMultipart(byte[] body, String boundary) throws IOException, SQLException {
        String boundaryStr = "--" + boundary;
        String title = "", desc = "", tags = "", filePath = "", fileType = "text";

        // Ищем границы в виде байтов
        byte[] boundaryBytes = boundaryStr.getBytes(StandardCharsets.UTF_8);
        int start = 0;
        
        while (true) {
            int boundaryIndex = indexOf(body, boundaryBytes, start);
            if (boundaryIndex == -1) break;
            
            int nextBoundaryIndex = indexOf(body, boundaryBytes, boundaryIndex + boundaryBytes.length);
            if (nextBoundaryIndex == -1) break;

            // Вырезаем часть между границами
            int partStart = boundaryIndex + boundaryBytes.length;
            byte[] part = new byte[nextBoundaryIndex - partStart];
            System.arraycopy(body, partStart, part, 0, part.length);
            
            // Разделяем заголовки и тело части (ищем двойной перенос строки)
            int headerEnd = indexOf(part, "\r\n\r\n".getBytes(StandardCharsets.UTF_8), 0);
            if (headerEnd != -1) {
                String headers = new String(part, 0, headerEnd, StandardCharsets.UTF_8);
                byte[] partBody = new byte[part.length - headerEnd - 4];
                System.arraycopy(part, headerEnd + 4, partBody, 0, partBody.length);
                
                // Убираем последний перенос строки из тела
                int bodyLen = partBody.length;
                if (bodyLen >= 2 && partBody[bodyLen-2] == '\r' && partBody[bodyLen-1] == '\n') {
                    bodyLen -= 2;
                }

                // Если это файл
                if (headers.contains("filename=\"")) {
                    String fileName = headers.substring(headers.indexOf("filename=\"") + 10, headers.indexOf("\"", headers.indexOf("filename=\"") + 10));
                    if (!fileName.isEmpty()) {
                        String uniqueName = UUID.randomUUID().toString() + "_" + fileName;
                        Files.write(Paths.get("uploads/" + uniqueName), java.util.Arrays.copyOf(partBody, bodyLen));
                        filePath = uniqueName;
                        if (fileName.matches("(?i).*\\.(jpg|jpeg|png|gif|bmp)")) fileType = "image";
                        else if (fileName.matches("(?i).*\\.(mp4|avi|mov)")) fileType = "video";
                        else if (fileName.matches("(?i).*\\.(mp3|wav|ogg)")) fileType = "audio";
                    }
                } else {
                    // Если это текстовое поле
                    String name = headers.substring(headers.indexOf("name=\"") + 6, headers.indexOf("\"", headers.indexOf("name=\"") + 6));
                    String value = new String(partBody, 0, bodyLen, StandardCharsets.UTF_8);
                    if (name.equals("title")) title = value;
                    if (name.equals("description")) desc = value;
                    if (name.equals("tags")) tags = value;
                }
            }
            start = nextBoundaryIndex;
        }
        return DatabaseHandler.saveAsset(title, desc, filePath, fileType, tags);
    }

    // Вспомогательный метод для поиска байтов в массиве
    private static int indexOf(byte[] array, byte[] target, int start) {
        outer:
        for (int i = start; i < array.length - target.length + 1; i++) {
            for (int j = 0; j < target.length; j++) {
                if (array[i + j] != target[j]) continue outer;
            }
            return i;
        }
        return -1;
    }
}

class DatabaseHandler {
    private static final String DB_URL = "jdbc:sqlite:asset.db";

    public static String registerUser(String username, String password) {
        String sql = "INSERT INTO users(username, password) VALUES(?, ?)";
        try (Connection conn = DriverManager.getConnection(DB_URL);
             PreparedStatement pstmt = conn.prepareStatement(sql)) {
            pstmt.setString(1, username);
            pstmt.setString(2, password);
            pstmt.executeUpdate();
            return "SUCCESS"; 
        } catch (SQLException e) { return "ERROR: " + e.getMessage(); }
    }

    public static String loginUser(String username, String password) {
        String sql = "SELECT * FROM users WHERE username = ? AND password = ?";
        try (Connection conn = DriverManager.getConnection(DB_URL);
             PreparedStatement pstmt = conn.prepareStatement(sql)) {
            pstmt.setString(1, username);
            pstmt.setString(2, password);
            try (ResultSet rs = pstmt.executeQuery()) {
                if (rs.next()) return "SUCCESS"; 
            }
        } catch (SQLException e) { return "ERROR: " + e.getMessage(); }
        return "FAIL"; 
    }

    public static String saveAsset(String title, String description, String filePath, String fileType, String tags) {
        String sqlAsset = "INSERT INTO assets(title, description, file_path, file_type) VALUES(?, ?, ?, ?)";
        try (Connection conn = DriverManager.getConnection(DB_URL);
             PreparedStatement pstmt = conn.prepareStatement(sqlAsset, PreparedStatement.RETURN_GENERATED_KEYS)) {
            
            pstmt.setString(1, title);
            pstmt.setString(2, description);
            pstmt.setString(3, filePath);
            pstmt.setString(4, fileType);
            pstmt.executeUpdate();

            ResultSet rs = pstmt.getGeneratedKeys();
            int assetId = 0;
            if (rs.next()) assetId = rs.getInt(1);

            if (!tags.trim().isEmpty()) {
                String[] tagArray = tags.split(",");
                for (String tagName : tagArray) {
                    tagName = tagName.trim();
                    if (tagName.isEmpty()) continue;
                    
                    String sqlTag = "INSERT OR IGNORE INTO tags(name) VALUES(?)";
                    try (PreparedStatement pstmtTag = conn.prepareStatement(sqlTag)) {
                        pstmtTag.setString(1, tagName);
                        pstmtTag.executeUpdate();
                    }
                    
                    String getTagId = "SELECT id FROM tags WHERE name = ?";
                    int tagId = 0;
                    try (PreparedStatement pstmtGet = conn.prepareStatement(getTagId)) {
                        pstmtGet.setString(1, tagName);
                        ResultSet rsTag = pstmtGet.executeQuery();
                        if (rsTag.next()) tagId = rsTag.getInt(1);
                    }
                    
                    if (tagId > 0) {
                        String linkSql = "INSERT OR IGNORE INTO asset_tags(asset_id, tag_id) VALUES(?, ?)";
                        try (PreparedStatement pstmtLink = conn.prepareStatement(linkSql)) {
                            pstmtLink.setInt(1, assetId);
                            pstmtLink.setInt(2, tagId);
                            pstmtLink.executeUpdate();
                        }
                    }
                }
            }
            return "SUCCESS";
        } catch (SQLException e) { return "ERROR: " + e.getMessage(); }
    }

    public static String getAllAssets() {
        StringBuilder json = new StringBuilder("[");
        String sql = "SELECT id, title, description, file_path, file_type FROM assets";
        try (Connection conn = DriverManager.getConnection(DB_URL);
             PreparedStatement pstmt = conn.prepareStatement(sql);
             ResultSet rs = pstmt.executeQuery()) {
            
            boolean first = true;
            while (rs.next()) {
                if (!first) json.append(",");
                first = false;
                json.append(String.format(
                    "{\"id\":%d,\"title\":\"%s\",\"desc\":\"%s\",\"file_path\":\"%s\",\"type\":\"%s\"}",
                    rs.getInt("id"),
                    rs.getString("title").replace("\"", "\\\""),
                    rs.getString("description") != null ? rs.getString("description").replace("\"", "\\\"") : "",
                    rs.getString("file_path"),
                    rs.getString("file_type")
                ));
            }
        } catch (SQLException e) { e.printStackTrace(); }
        json.append("]");
        return json.toString();
    }
}