// Конфигурация
const MAX_IMAGES = 100; // Максимальное количество изображений для проверки
const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'webp']; // Поддерживаемые форматы

// Категории изображений
const CATEGORIES = {
    AI: 'ai',
    LEGACY: 'legacy'
};

// Состояние приложения
let imageQueue = [];
let currentImageIndex = 0;
let notificationTimeout;
let failedLoads = 0;
const MAX_FAILED_LOADS = 5; // Максимум ошибок загрузки подряд

// DOM элементы
const currentImage = document.getElementById('current-image');
const aiBtn = document.getElementById('ai-btn');
const humanBtn = document.getElementById('human-btn');
const notification = document.getElementById('notification');
const currentIndexSpan = document.getElementById('current-index');
const totalImagesSpan = document.getElementById('total-images');
const aiCountSpan = document.getElementById('ai-count');
const legacyCountSpan = document.getElementById('legacy-count');
const imageLoader = document.getElementById('image-loader');

// Инициализация приложения
async function init() {
    showNotification('🔄 Загружаем изображения...', 'info');
    
    // Создаем очередь изображений
    await buildImageQueue();
    
    if (imageQueue.length === 0) {
        showNotification('❌ Нет изображений! Положите файлы в папки images/ai/ и images/legacy/', 'error');
        return;
    }
    
    updateStats();
    totalImagesSpan.textContent = imageQueue.length;
    
    // Загружаем первое изображение
    loadImage(currentImageIndex);
}

// Построение очереди изображений (raw-спам)
async function buildImageQueue() {
    imageQueue = [];
    
    // Пробуем загрузить до MAX_IMAGES изображений из каждой категории
    for (let i = 1; i <= MAX_IMAGES; i++) {
        let foundInCategory = false;
        
        // Проверяем AI категорию
        for (const ext of IMAGE_EXTENSIONS) {
            const aiPath = `images/ai/image.${ext}`;
            if (await imageExists(aiPath)) {
                imageQueue.push({
                    path: `${aiPath}?v=${Date.now()}_ai_${i}`, // Кэш-бастер
                    category: CATEGORIES.AI,
                    index: i
                });
                foundInCategory = true;
                break;
            }
        }
        
        // Проверяем LEGACY категорию
        for (const ext of IMAGE_EXTENSIONS) {
            const legacyPath = `images/legacy/image.${ext}`;
            if (await imageExists(legacyPath)) {
                imageQueue.push({
                    path: `${legacyPath}?v=${Date.now()}_legacy_${i}`,
                    category: CATEGORIES.LEGACY,
                    index: i
                });
                foundInCategory = true;
                break;
            }
        }
        
        // Если в этой итерации ничего не нашли, прекращаем поиск
        if (!foundInCategory && i > 1) {
            break;
        }
    }
    
    // Перемешиваем очередь для разнообразия
    shuffleArray(imageQueue);
}

// Проверка существования изображения
function imageExists(url) {
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve(true);
        img.onerror = () => resolve(false);
        img.src = url.split('?')[0]; // Без кэш-бастера для проверки
    });
}

// Перемешивание массива (алгоритм Фишера-Йейтса)
function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}

// Обновление статистики категорий
function updateStats() {
    const aiCount = imageQueue.filter(img => img.category === CATEGORIES.AI).length;
    const legacyCount = imageQueue.filter(img => img.category === CATEGORIES.LEGACY).length;
    
    aiCountSpan.textContent = `AI: ${aiCount}`;
    legacyCountSpan.textContent = `Legacy: ${legacyCount}`;
}

// Загрузка изображения
function loadImage(index) {
    if (!imageQueue.length || index >= imageQueue.length) {
        handleEndOfQueue();
        return;
    }
    
    const imageData = imageQueue[index];
    
    // Показываем лоадер
    imageLoader.classList.remove('hidden');
    currentImage.classList.add('loading');
    
    // Устанавливаем новое изображение
    currentImage.src = imageData.path;
    currentImage.alt = `${imageData.category} image ${imageData.index}`;
    
    // Обновляем счетчик
    currentIndexSpan.textContent = index + 1;
}

// Обработка успешной загрузки изображения
currentImage.addEventListener('load', () => {
    imageLoader.classList.add('hidden');
    currentImage.classList.remove('loading');
    failedLoads = 0; // Сбрасываем счетчик ошибок
});

// Обработка ошибок загрузки
currentImage.addEventListener('error', (e) => {
    console.warn('Failed to load image:', currentImage.src);
    
    failedLoads++;
    
    if (failedLoads >= MAX_FAILED_LOADS) {
        showNotification('⚠️ Слишком много ошибок загрузки', 'error');
        handleEndOfQueue();
        return;
    }
    
    // Пробуем следующее изображение
    nextImage();
});

// Конец очереди
function handleEndOfQueue() {
    if (imageQueue.length === 0) {
        showNotification('🎉 Изображения закончились! Обновите страницу для новой игры', 'success');
    } else {
        showNotification('🏁 Вы прошли все изображения!', 'success');
        currentIndexSpan.textContent = imageQueue.length;
    }
    
    // Деактивируем кнопки
    aiBtn.disabled = true;
    humanBtn.disabled = true;
    aiBtn.style.opacity = '0.5';
    humanBtn.style.opacity = '0.5';
}

// Показать уведомление
function showNotification(message, type = 'info') {
    if (notificationTimeout) {
        clearTimeout(notificationTimeout);
    }
    
    notification.textContent = message;
    notification.className = `notification ${type}`;
    notification.classList.remove('hidden');
    
    // Настраиваем цвета для разных типов
    switch(type) {
        case 'error':
            notification.style.backgroundColor = '#ff4757';
            break;
        case 'success':
            notification.style.backgroundColor = '#51cf66';
            break;
        case 'info':
            notification.style.backgroundColor = '#339af0';
            break;
        default:
            notification.style.backgroundColor = '#ff4757';
    }
    
    notificationTimeout = setTimeout(() => {
        notification.classList.add('hidden');
    }, 2000);
}

// Переход к следующему изображению
function nextImage() {
    if (currentImageIndex < imageQueue.length - 1) {
        currentImageIndex++;
        loadImage(currentImageIndex);
    } else {
        handleEndOfQueue();
    }
}

// Обработка ответа
function handleAnswer(isAI) {
    if (currentImageIndex >= imageQueue.length || aiBtn.disabled) {
        return;
    }
    
    const currentImageData = imageQueue[currentImageIndex];
    const isCorrect = (isAI && currentImageData.category === CATEGORIES.AI) ||
                      (!isAI && currentImageData.category === CATEGORIES.LEGACY);
    
    if (isCorrect) {
        showNotification('✓ Правильно!', 'success');
    } else {
        showNotification('so, this not right', 'error');
    }
    
    // Переход к следующему изображению
    setTimeout(() => {
        nextImage();
    }, 500);
}

// Обработчики событий
aiBtn.addEventListener('click', () => handleAnswer(true));
humanBtn.addEventListener('click', () => handleAnswer(false));

// Обработка клавиатуры
document.addEventListener('keydown', (e) => {
    // Предотвращаем скролл страницы при нажатии цифр
    if (e.key === '1' || e.key === '2' || e.key === 'й' || e.key === 'ц') {
        e.preventDefault();
    }
    
    if (e.key === '1' || e.key === 'й') {
        handleAnswer(true);
    } else if (e.key === '2' || e.key === 'ц') {
        handleAnswer(false);
    }
});

// Предзагрузка следующего изображения для плавности
currentImage.addEventListener('load', () => {
    if (currentImageIndex < imageQueue.length - 1) {
        const nextImg = new Image();
        nextImg.src = imageQueue[currentImageIndex + 1].path;
    }
});

// Запуск приложения
document.addEventListener('DOMContentLoaded', init);
