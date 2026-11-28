// --- Бургер-меню ---
const burgerBtn = document.getElementById('burger-btn');
const sideMenu = document.getElementById('side-menu');
const overlay = document.getElementById('overlay');

burgerBtn.addEventListener('click', () => {
    sideMenu.classList.toggle('open');
    overlay.classList.toggle('active');
});

overlay.addEventListener('click', () => {
    sideMenu.classList.remove('open');
    overlay.classList.remove('active');
});

// --- Модальное окно загрузки ---
const uploadBtn = document.getElementById('upload-btn');
const uploadModal = document.getElementById('upload-modal');
const closeModalBtn = document.getElementById('close-modal');

uploadBtn.addEventListener('click', (e) => {
    e.preventDefault();
    uploadModal.classList.add('active');
    sideMenu.classList.remove('open');
    overlay.classList.remove('active');
});

closeModalBtn.addEventListener('click', () => {
    uploadModal.classList.remove('active');
});

// --- Drag-and-Drop ---
const dropZone = document.getElementById('drop-zone');
const fileInput = document.getElementById('file-input');
const fileNameDisplay = document.getElementById('file-name-display');

// Клик по зоне открывает проводник
dropZone.addEventListener('click', () => fileInput.click());

// Выбор файла через проводник
fileInput.addEventListener('change', () => {
    if (fileInput.files.length > 0) {
        fileNameDisplay.textContent = "Выбран: " + fileInput.files[0].name;
    }
});

// Перетаскивание
dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('dragover');
});

dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('dragover');
});

dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    
    if (e.dataTransfer.files.length > 0) {
        fileInput.files = e.dataTransfer.files; // Передаем файл в input
        fileNameDisplay.textContent = "Выбран: " + fileInput.files[0].name;
    }
});

// --- Отправка формы загрузки ---
const uploadForm = document.getElementById('upload-form');

uploadForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (!fileInput.files.length) {
        alert("Пожалуйста, выберите файл!");
        return;
    }

    // Собираем данные формы в специальный объект FormData
    const formData = new FormData();
    formData.append('title', document.getElementById('asset-title').value);
    formData.append('description', document.getElementById('asset-desc').value);
    formData.append('tags', document.getElementById('asset-tags').value);
    formData.append('file', fileInput.files[0]);

    try {
        const response = await fetch('/api/upload', {
            method: 'POST',
            body: formData
        });

        const result = await response.text();

        if (result === "SUCCESS") {
            alert("Ассет успешно загружен!");
            uploadModal.classList.remove('active');
            uploadForm.reset(); // Очищаем форму
            fileNameDisplay.textContent = ""; // Убираем имя файла
            loadAssets(); // Перезагружаем список карточек
        } else {
            alert("Ошибка при загрузке: " + result);
        }
    } catch (error) {
        console.error("Ошибка сети:", error);
        alert("Сервер не отвечает.");
    }
});

// --- Загрузка и отрисовка карточек ---
async function loadAssets() {
    const grid = document.getElementById('assets-grid');
    grid.innerHTML = '<p class="empty-text">Загрузка...</p>';

    try {
        const response = await fetch('/api/assets');
        const assets = await response.json();

        grid.innerHTML = ''; // Очищаем сетку

        if (assets.length === 0) {
            grid.innerHTML = '<p class="empty-text">Пока здесь пусто...</p>';
            return;
        }

        assets.forEach(asset => {
            // Создаем карточку
            const card = document.createElement('div');
            card.className = 'asset-card';
            
            // Определяем, что показывать (картинку или иконку)
            let preview = '';
            if (asset.type === 'image') {
                preview = `<img src="/uploads/${asset.file_path}" alt="${asset.title}">`;
            } else if (asset.type === 'video') {
                preview = `<div class="file-icon">🎬</div>`;
            } else if (asset.type === 'audio') {
                preview = `<div class="file-icon">🎵</div>`;
            } else {
                preview = `<div class="file-icon">📄</div>`;
            }

            card.innerHTML = `
                <div class="card-preview">
                    ${preview}
                </div>
                <div class="card-info">
                    <h3>${asset.title}</h3>
                    <p>${asset.desc || 'Без описания'}</p>
                </div>
            `;
            grid.appendChild(card);
        });
    } catch (error) {
        grid.innerHTML = '<p class="empty-text" style="color:red;">Ошибка загрузки данных</p>';
    }
}

// Загружаем ассеты при открытии страницы
loadAssets();