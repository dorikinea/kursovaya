// ==========================================
// 1. БУРГЕР-МЕНЮ И БОКОВАЯ ПАНЕЛЬ
// ==========================================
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

// ==========================================
// 2. ЗАГРУЗКА ФАЙЛОВ (DRAG-AND-DROP)
// ==========================================
const uploadBtn = document.getElementById('upload-btn');
const uploadModal = document.getElementById('upload-modal');
const closeModalBtn = document.getElementById('close-modal');
const dropZone = document.getElementById('drop-zone');
const fileInput = document.getElementById('file-input');
const fileNameDisplay = document.getElementById('file-name-display');

uploadBtn.addEventListener('click', (e) => {
    e.preventDefault();
    uploadModal.classList.add('active');
    sideMenu.classList.remove('open');
    overlay.classList.remove('active');
});

closeModalBtn.addEventListener('click', () => uploadModal.classList.remove('active'));

dropZone.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', () => {
    if (fileInput.files.length > 0) fileNameDisplay.textContent = "Выбран: " + fileInput.files[0].name;
});

dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('dragover'); });
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    if (e.dataTransfer.files.length > 0) {
        fileInput.files = e.dataTransfer.files;
        fileNameDisplay.textContent = "Выбран: " + fileInput.files[0].name;
    }
});

const uploadForm = document.getElementById('upload-form');
uploadForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!fileInput.files.length) return alert("Выберите файл!");

    const formData = new FormData();
    formData.append('title', document.getElementById('asset-title').value);
    formData.append('description', document.getElementById('asset-desc').value);
    formData.append('tags', document.getElementById('asset-tags').value);
    formData.append('file', fileInput.files[0]);

    const response = await fetch('/api/upload', { method: 'POST', body: formData });
    const result = await response.text();

    if (result === "SUCCESS") {
        alert("Ассет загружен!");
        uploadModal.classList.remove('active');
        uploadForm.reset();
        fileNameDisplay.textContent = "";
        loadAssets();
    } else {
        alert("Ошибка: " + result);
    }
});

// ==========================================
// 3. ОТРИСОВКА КАРТОЧЕК
// ==========================================
let allAssetsData = [];

async function loadAssets() {
    const grid = document.getElementById('assets-grid');
    grid.innerHTML = '<p class="empty-text">Загрузка...</p>';
    try {
        const response = await fetch('/api/assets');
        allAssetsData = await response.json();
        renderCards(allAssetsData);
        loadUserTags();
    } catch (error) {
        grid.innerHTML = '<p class="empty-text" style="color:red;">Ошибка загрузки</p>';
    }
}

function renderCards(assets) {
    const grid = document.getElementById('assets-grid');
    grid.innerHTML = ''; 
    if (assets.length === 0) {
        grid.innerHTML = '<p class="empty-text">Пока пусто...</p>';
        return;
    }

    assets.forEach(asset => {
        const card = document.createElement('div');
        card.className = 'asset-card';
        
        let preview = asset.type === 'image' ? `<img src="/uploads/${asset.file_path}">` : 
                      asset.type === 'video' ? `<div class="file-icon">🎬</div>` : 
                      asset.type === 'audio' ? `<div class="file-icon">🎵</div>` : `<div class="file-icon">📄</div>`;

        let tagsHtml = (asset.tags || []).map(tag => `<span class="tag-badge">${tag}</span>`).join('');
        let statusClass = asset.status === 'approved' ? 'status-approved' : 
                          asset.status === 'review' ? 'status-review' : 'status-draft';

        card.innerHTML = `
            <div class="card-preview">
                ${preview}
                <span class="status-badge ${statusClass}">${asset.status}</span>
            </div>
            <div class="card-info">
                <h3>${asset.title}</h3>
                <p>${asset.desc || 'Без описания'}</p>
                <div class="card-tags">${tagsHtml}</div>
            </div>
        `;
        // Передаем объект asset в функцию при клике
        card.addEventListener('click', () => openAssetModal(asset));
        grid.appendChild(card);
    });
}

// ==========================================
// 4. ФИЛЬТРАЦИЯ
// ==========================================
const tagsBtn = document.getElementById('tags-btn');
const tagsModal = document.getElementById('tags-modal');
const closeTagsModal = document.getElementById('close-tags-modal');
const applyTagsBtn = document.getElementById('apply-tags-btn');

tagsBtn.addEventListener('click', () => tagsModal.classList.add('active'));
closeTagsModal.addEventListener('click', () => tagsModal.classList.remove('active'));

applyTagsBtn.addEventListener('click', () => {
    tagsModal.classList.remove('active');
    const selectedTags = Array.from(document.querySelectorAll('#tags-modal input[type="checkbox"]:checked')).map(cb => cb.value);
    
    if (selectedTags.length === 0) {
        renderCards(allAssetsData);
        return;
    }

    const filtered = allAssetsData.filter(asset => {
        if (selectedTags.includes(asset.status)) return true;
        if (selectedTags.includes(asset.type)) return true;
        const assetTags = asset.tags || [];
        return selectedTags.some(tag => assetTags.includes(tag));
    });

    renderCards(filtered);
});

async function loadUserTags() {
    const response = await fetch('/api/tags');
    const tags = await response.json();
    const container = document.getElementById('user-tags-list');
    
    if (tags.length === 0) {
        container.innerHTML = '<p style="color: #888; font-size: 12px;">Пока тегов нет...</p>';
        return;
    }
    container.innerHTML = tags.map(tag => `<label><input type="checkbox" value="${tag}"> ${tag}</label>`).join('');
}

// ==========================================
// 4.1. ЖИВОЙ ПОИСК ПО НАЗВАНИЮ
// ==========================================
const searchInput = document.getElementById('search-input');

searchInput.addEventListener('input', () => {
    const query = searchInput.value.toLowerCase().trim();
    
    if (query === '') {
        // Если строка пустая, показываем всё
        renderCards(allAssetsData);
        return;
    }

    // Фильтруем массив по названию
    const filtered = allAssetsData.filter(asset => 
        asset.title.toLowerCase().includes(query)
    );

    renderCards(filtered);
});

// ==========================================
// 5. ПРОСМОТР КАРТОЧКИ И РЕЖИМ АДМИНА
// ==========================================
const viewModal = document.getElementById('view-modal');
const closeViewModal = document.getElementById('close-view-modal');
const adminBtn = document.getElementById('admin-btn');
const adminLogoutBtn = document.getElementById('admin-logout-btn');
const adminModal = document.getElementById('admin-modal');
const closeAdminModal = document.getElementById('close-admin-modal');
const submitAdminPass = document.getElementById('submit-admin-pass');
const editModal = document.getElementById('edit-modal');
const closeEditModal = document.getElementById('close-edit-modal');
const editForm = document.getElementById('edit-form');

let isAdmin = localStorage.getItem('isAdmin') === 'true';
toggleAdminUI();

function toggleAdminUI() {
    const changePassBtn = document.getElementById('change-pass-btn');
    if (isAdmin) {
        adminBtn.style.display = 'none';
        adminLogoutBtn.style.display = 'block';
        changePassBtn.style.display = 'block';
    } else {
        adminBtn.style.display = 'block';
        adminLogoutBtn.style.display = 'none';
        changePassBtn.style.display = 'none';
    }
}

// Открытие карточки
function openAssetModal(asset) {
    // Заполняем данные
    document.getElementById('view-title').textContent = asset.title;
    document.getElementById('view-desc').textContent = asset.desc || 'Без описания';
    document.getElementById('download-btn').href = `/uploads/${asset.file_path}`;
    
    const previewContainer = document.getElementById('view-preview');
    if (asset.type === 'image') {
        previewContainer.innerHTML = `<img src="/uploads/${asset.file_path}">`;
    } else if (asset.type === 'video') {
        previewContainer.innerHTML = `<div class="file-icon">🎬</div>`;
    } else if (asset.type === 'audio') {
        previewContainer.innerHTML = `<div class="file-icon">🎵</div>`;
    } else {
        previewContainer.innerHTML = `<div class="file-icon">📄</div>`;
    }

    document.getElementById('view-tags').innerHTML = (asset.tags || []).map(tag => `<span class="tag-badge">${tag}</span>`).join('');

    // Управление кнопками админа ВНУТРИ окна карточки
    const adminActions = document.getElementById('admin-actions');
    if (isAdmin) {
        adminActions.classList.remove('hidden');
        
        document.getElementById('edit-asset-btn').onclick = () => {
            viewModal.classList.remove('active');
            editModal.classList.add('active');
            document.getElementById('edit-id').value = asset.id;
            document.getElementById('edit-title').value = asset.title;
            document.getElementById('edit-desc').value = asset.desc || '';
            document.getElementById('edit-status').value = asset.status;
            document.getElementById('edit-tags').value = (asset.tags || []).join(', ');
        };

        document.getElementById('delete-asset-btn').onclick = async () => {
            if (confirm("Удалить ассет навсегда?")) {
                const response = await fetch('/api/assets/delete', { method: 'POST', body: asset.id });
                if (await response.text() === "SUCCESS") {
                    viewModal.classList.remove('active');
                    loadAssets();
                }
            }
        };
    } else {
        adminActions.classList.add('hidden');
    }

    viewModal.classList.add('active');
}

closeViewModal.addEventListener('click', () => viewModal.classList.remove('active'));

// Вход в режим админа
adminBtn.addEventListener('click', (e) => {
    e.preventDefault();
    sideMenu.classList.remove('open');
    overlay.classList.remove('active');
    adminModal.classList.add('active');
});
closeAdminModal.addEventListener('click', () => adminModal.classList.remove('active'));

submitAdminPass.addEventListener('click', async () => {
    const pass = document.getElementById('admin-password').value;
    const response = await fetch('/api/admin/login', { method: 'POST', body: pass });
    const result = await response.text();

    if (result === "SUCCESS") {
        isAdmin = true;
        localStorage.setItem('isAdmin', 'true');
        adminModal.classList.remove('active');
        alert("Режим администратора включен!");
        toggleAdminUI();
        loadAssets();
    } else {
        alert("Неверный пароль!");
    }
});

// Выход из режима админа
adminLogoutBtn.addEventListener('click', (e) => {
    e.preventDefault();
    isAdmin = false;
    localStorage.removeItem('isAdmin');
    sideMenu.classList.remove('open');
    overlay.classList.remove('active');
    toggleAdminUI();
    loadAssets();
    alert("Вы вышли из режима администратора.");
});

// Сохранение отредактированных данных
editForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('edit-id').value;
    const title = document.getElementById('edit-title').value;
    const desc = document.getElementById('edit-desc').value;
    const status = document.getElementById('edit-status').value;
    const tags = document.getElementById('edit-tags').value;
    const body = `${id}|${title}|${desc}|${status}|${tags}`;

    const response = await fetch('/api/assets/update', { method: 'POST', body: body });
    if (await response.text() === "SUCCESS") {
        alert("Сохранено!");
        editModal.classList.remove('active');
        loadAssets();
    }
});
closeEditModal.addEventListener('click', () => editModal.classList.remove('active'));

// ==========================================
// 6. СМЕНА ПАРОЛЯ АДМИНА
// ==========================================
const changePassModal = document.getElementById('change-pass-modal');
const changePassBtn = document.getElementById('change-pass-btn');
const closePassModal = document.getElementById('close-pass-modal');
const saveNewPassBtn = document.getElementById('save-new-pass');

changePassBtn.addEventListener('click', (e) => {
    e.preventDefault();
    sideMenu.classList.remove('open');
    overlay.classList.remove('active');
    changePassModal.classList.add('active');
});

closePassModal.addEventListener('click', () => changePassModal.classList.remove('active'));

saveNewPassBtn.addEventListener('click', async () => {
    const newPass = document.getElementById('new-admin-pass').value;
    if (!newPass) return alert("Введите новый пароль!");

    const response = await fetch('/api/admin/change-password', { method: 'POST', body: newPass });
    if (await response.text() === "SUCCESS") {
        alert("Пароль успешно изменен!");
        changePassModal.classList.remove('active');
        document.getElementById('new-admin-pass').value = '';
    } else {
        alert("Ошибка при смене пароля.");
    }
});

// ==========================================
// ЗАПУСК
// ==========================================
loadAssets();