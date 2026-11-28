// --- РЕГИСТРАЦИЯ ---
const registerForm = document.getElementById('register-form');
if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault(); // Останавливаем перезагрузку страницы
        
        const username = document.getElementById('reg-username').value;
        const pass = document.getElementById('reg-password').value;
        const passConfirm = document.getElementById('reg-password-confirm').value;

        // Проверка совпадения паролей
        if (pass !== passConfirm) {
            alert("Ошибка: Пароли не совпадают!");
            return; // Останавливаем отправку
        }

        console.log("Отправка данных на регистрацию:", username);

        try {
            const response = await fetch('/api/register', {
                method: 'POST',
                body: `${username}:${pass}`
            });
            
            const result = await response.text();
            console.log("Ответ сервера:", result);
            
            if (result === "SUCCESS") {
                alert("Регистрация прошла успешно! Теперь войдите.");
                window.location.href = 'login.html';
            } else {
                alert("Ошибка при регистрации: " + result);
            }
        } catch (error) {
            console.error("Ошибка сети:", error);
            alert("Сервер не отвечает.");
        }
    });
}

// --- ВХОД ---
const loginForm = document.getElementById('login-form');
if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const username = document.getElementById('username').value;
        const pass = document.getElementById('password').value;

        console.log("Попытка входа:", username);

        try {
            const response = await fetch('/api/login', {
                method: 'POST',
                body: `${username}:${pass}`
            });
            
            const result = await response.text();
            console.log("Ответ сервера:", result);
            
            if (result === "SUCCESS") {
                localStorage.setItem('currentUser', username);
                window.location.href = 'index.html';
            } else {
                alert("Неверный логин или пароль!");
            }
        } catch (error) {
            console.error("Ошибка сети:", error);
            alert("Сервер не отвечает.");
        }
    });
}