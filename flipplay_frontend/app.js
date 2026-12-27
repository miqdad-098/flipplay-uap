// 1. Base URL API terpusat
const API_BASE_URL = 'http://127.0.0.1:8000/api';

let currentPage = 1;
let lastPage = 1;
let currentVideos = [];
let heroIndex = 0;
let heroInterval = null;

// 2. Fungsi Fetch Terpusat (apiFetch)
async function apiFetch(endpoint, options = {}) {
    const token = localStorage.getItem('token');
    const isFormData = options.body instanceof FormData;

    const headers = {
        Accept: 'application/json',
        ...(options.headers || {}),
    };

    if (!isFormData && options.body && !headers['Content-Type']) {
        headers['Content-Type'] = 'application/json';
    }

    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers,
    });

    if (response.status === 401) {
        handleExpiredSession();
        throw { status: 401, message: 'Sesi berakhir atau token tidak valid (401).' };
    }

    if (response.status === 204) return null;

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw {
            status: response.status,
            message: data.message || `Server error (${response.status})`,
            errors: data.errors || {},
        };
    }

    return data;
}

function handleExpiredSession() {
    localStorage.removeItem('token');
    localStorage.removeItem('userRole');
    localStorage.removeItem('userName');
    updateAuthUI();
    showToast('Sesi berakhir (401). Silakan login kembali.', 'error');
    openAuthModal('login');
}

// 3. Generator Deskripsi Otomatis (jika deskripsi kosong)
function getAutoDescription(video) {
    if (video.description && video.description.trim() !== '') {
        return video.description;
    }

    const title = video.title || 'Karya ini';
    const category = (video.category || '').toLowerCase();

    if (category.includes('action') || category.includes('superhero')) {
        return `${title} menghadirkan ketegangan dan aksi sinematik penuh adrenalin dalam arsip kurasi FlipPlay.`;
    }
    if (category.includes('sci-fi') || category.includes('adventure')) {
        return `Jelajahi petualangan visual dan dunia fiksi ilmiah melalui ${title} — tersedia dalam katalog FlipPlay.`;
    }
    if (category.includes('edukasi')) {
        return `Materi kurasi edukatif bertajuk "${title}" yang dirancang untuk memperluas wawasan dan referensi visual.`;
    }
    if (category.includes('horror') || category.includes('thriller')) {
        return `Ketegangan atmosferik dan alur misterius menanti dalam "${title}" di koleksi pilihan FlipPlay.`;
    }
    return `Publikasi pilihan berjudul "${title}" dalam kategori ${video.category || 'Arsip Umum'} di koleksi FlipPlay.`;
}

// 4. UI & Auth State
function updateAuthUI() {
    const token = localStorage.getItem('token');
    const role = localStorage.getItem('userRole');
    const name = localStorage.getItem('userName');

    const badgeEl = document.getElementById('auth-badge');
    const btnOpenAuth = document.getElementById('btn-open-auth');
    const btnLogout = document.getElementById('btn-logout');
    const btnOpenStudio = document.getElementById('btn-open-studio');

    if (token) {
        badgeEl.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span> ${escapeHtml(name || 'User')} (${escapeHtml(role || 'user')})`;
        badgeEl.className = 'inline-flex items-center gap-1.5 px-3 py-1.5 border border-emerald-500/30 bg-emerald-500/10 font-mono text-[10px] uppercase tracking-wider text-emerald-300 rounded-full';
        btnOpenAuth.classList.add('hidden');
        btnLogout.classList.remove('hidden');
    } else {
        badgeEl.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-zinc-500"></span> Guest`;
        badgeEl.className = 'inline-flex items-center gap-1.5 px-3 py-1.5 border border-line bg-surface font-mono text-[10px] uppercase tracking-wider text-zinc-400 rounded-full';
        btnOpenAuth.classList.remove('hidden');
        btnLogout.classList.add('hidden');
    }

    btnOpenStudio.classList.toggle('hidden', role !== 'creator');
}

// 5. Hero Spotlight Dinamis (Auto-Slide + Split Poster Tajam)
function getHeroSlides() {
    const images = currentVideos.filter((v) => v.file_url && !/\.(mp4|mov|avi|mkv|webm)$/i.test(v.file_path || ''));
    return images.length > 0 ? images : currentVideos;
}

function updateHeroSpotlight(video) {
    if (!video) return;
    const isCreator = localStorage.getItem('userRole') === 'creator';
    const isVideo = /\.(mp4|mov|avi|mkv|webm)$/i.test(video.file_path || '');

    document.getElementById('hero-title').textContent = video.title || 'Sinema Pilihan';
    document.getElementById('hero-category').textContent = video.category || 'Curated Archive';
    document.getElementById('hero-description').textContent = getAutoDescription(video);

    const backdrop = document.getElementById('hero-backdrop');
    if (video.file_url && !isVideo) {
        backdrop.style.backgroundImage = `url('${video.file_url}')`;
    } else {
        backdrop.style.backgroundImage = 'none';
    }

    const posterImg = document.getElementById('hero-poster');
    if (posterImg) {
        if (video.file_url && !isVideo) {
            posterImg.src = video.file_url;
            posterImg.classList.remove('hidden');
        } else {
            posterImg.src = '';
            posterImg.classList.add('hidden');
        }
    }

    const editBtn = document.getElementById('hero-btn-edit');
    if (isCreator) {
        editBtn.classList.remove('hidden');
        editBtn.onclick = () => startEditVideo(video.id);
    } else {
        editBtn.classList.add('hidden');
    }

    renderHeroDots();
}

function renderHeroDots() {
    const dotsEl = document.getElementById('hero-dots');
    const slides = getHeroSlides();
    if (!dotsEl || slides.length <= 1) {
        if (dotsEl) dotsEl.innerHTML = '';
        return;
    }

    dotsEl.innerHTML = slides.map((_, idx) => `
        <button type="button" onclick="goToHeroSlide(${idx})"
            class="h-1.5 transition-all duration-300 cursor-pointer ${idx === heroIndex ? 'w-6 bg-accent' : 'w-1.5 bg-white/40 hover:bg-white/80'}">
        </button>
    `).join('');
}

function goToHeroSlide(index) {
    const slides = getHeroSlides();
    if (slides.length === 0) return;
    heroIndex = (index + slides.length) % slides.length;
    updateHeroSpotlight(slides[heroIndex]);
}

function nextHeroSlide() {
    goToHeroSlide(heroIndex + 1);
}

function prevHeroSlide() {
    goToHeroSlide(heroIndex - 1);
}

function startHeroSlider() {
    stopHeroSlider();
    const slides = getHeroSlides();
    if (slides.length > 1) {
        heroInterval = setInterval(nextHeroSlide, 5000);
    }
}

function stopHeroSlider() {
    if (heroInterval) {
        clearInterval(heroInterval);
        heroInterval = null;
    }
}

// 6. Menampilkan Data Video / Poster Potret (GET /api/videos)
async function loadVideos(page = 1) {
    const listEl = document.getElementById('video-list');
    const statusEl = document.getElementById('status-message');
    const counterEl = document.getElementById('video-counter');

    statusEl.className = 'font-mono text-xs uppercase tracking-wider text-zinc-400 py-2 animate-pulse';
    statusEl.textContent = 'Mengambil katalog dari server...';
    listEl.innerHTML = '';

    try {
        const res = await apiFetch(`/videos?page=${page}`);
        statusEl.textContent = '';

        const videos = res.data || [];
        currentVideos = videos;
        currentPage = res.current_page || 1;
        lastPage = res.last_page || 1;

        counterEl.textContent = String(res.total || videos.length).padStart(2, '0');
        document.getElementById('page-info').textContent = `HALAMAN ${currentPage} / ${lastPage}`;
        document.getElementById('btn-prev').disabled = currentPage <= 1;
        document.getElementById('btn-next').disabled = currentPage >= lastPage;

        if (videos.length > 0) {
            heroIndex = 0;
            updateHeroSpotlight(getHeroSlides()[0]);
            startHeroSlider();
        }

        renderVideoCards(videos, res.per_page || 10);
    } catch (error) {
        statusEl.className = 'border border-red-500/40 bg-red-500/10 text-red-300 font-mono text-xs p-4 mb-4';
        statusEl.textContent = `ERROR: ${error.message}`;
    }
}

function filterRenderedVideos() {
    const q = document.getElementById('search-input').value.trim().toLowerCase();
    if (!q) {
        renderVideoCards(currentVideos);
        return;
    }
    const filtered = currentVideos.filter(
        (v) =>
            (v.title || '').toLowerCase().includes(q) ||
            (v.category || '').toLowerCase().includes(q)
    );
    renderVideoCards(filtered);
}

function renderVideoCards(videos, perPage = 10) {
    const listEl = document.getElementById('video-list');

    if (videos.length === 0) {
        listEl.innerHTML = `
            <div class="col-span-full border border-dashed border-line bg-surface/50 py-16 px-6 text-center">
                <p class="font-serif text-3xl text-zinc-400 italic">Tidak ada karya ditemukan.</p>
                <p class="font-mono text-xs text-zinc-500 mt-2">Coba kata kunci lain atau unggah karya baru sebagai Creator.</p>
            </div>
        `;
        return;
    }

    const isCreator = localStorage.getItem('userRole') === 'creator';

    listEl.innerHTML = videos.map((v, index) => {
        const indexNumber = String((currentPage - 1) * perPage + index + 1).padStart(2, '0');
        const isVideo = /\.(mp4|mov|avi|mkv|webm)$/i.test(v.file_path || '');
        const mediaHtml = v.file_url
            ? isVideo
                ? `<video src="${escapeHtml(v.file_url)}" controls class="w-full h-full object-cover"></video>`
                : `<img src="${escapeHtml(v.file_url)}" alt="${escapeHtml(v.title)}" loading="lazy" class="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105">`
            : `<div class="w-full h-full flex items-center justify-center font-mono text-xs text-zinc-600">NO MEDIA</div>`;

        const creatorActions = isCreator
            ? `
            <div class="flex items-center gap-2 pt-3 border-t border-white/15">
                <button type="button" onclick="startEditVideo(${v.id})"
                    class="flex-1 font-mono text-[10px] uppercase tracking-wider bg-white text-black font-semibold hover:bg-accent py-1.5 transition cursor-pointer">
                    Edit
                </button>
                <button type="button" onclick="deleteVideo(${v.id})"
                    class="flex-1 font-mono text-[10px] uppercase tracking-wider bg-red-600/90 hover:bg-red-500 text-white py-1.5 transition cursor-pointer">
                    Hapus
                </button>
            </div>`
            : '';

        return `
        <article class="group relative bg-surface border border-line transition-all duration-300 hover:-translate-y-1.5 hover:border-zinc-500 hover:shadow-[0_20px_50px_-15px_rgba(0,0,0,0.8)]">
            <!-- Wadah Poster Potret (2:3 Standar Film) -->
            <div class="relative aspect-[2/3] overflow-hidden bg-zinc-950">
                ${mediaHtml}

                <!-- Bottom Gradient Glass Overlay -->
                <div class="absolute inset-0 bg-gradient-to-t from-black via-black/45 to-transparent opacity-0 pointer-events-none transition-opacity duration-300 group-hover:opacity-100 group-hover:pointer-events-auto flex flex-col justify-end p-4">
                    <span class="font-mono text-[9px] uppercase tracking-widest text-accent mb-1">
                        #${indexNumber} &bull; ${escapeHtml(v.category || 'General')}
                    </span>
                    <h4 class="font-serif text-xl leading-tight text-white mb-1 line-clamp-2">
                        ${escapeHtml(v.title)}
                    </h4>
                    <p class="text-[11px] text-zinc-300 leading-relaxed line-clamp-2 mb-2">
                        ${escapeHtml(getAutoDescription(v))}
                    </p>
                    ${creatorActions}
                </div>
            </div>

            <!-- Footer Kartu Tipis -->
            <div class="px-3.5 py-3 flex items-center justify-between gap-2 border-t border-line bg-surface">
                <div class="min-w-0">
                    <h4 class="text-xs font-medium text-zinc-100 truncate" title="${escapeHtml(v.title)}">
                        ${escapeHtml(v.title)}
                    </h4>
                    <p class="font-mono text-[10px] text-zinc-500 truncate mt-0.5">
                        ${escapeHtml(v.category || 'General')}
                    </p>
                </div>
                <span class="font-mono text-[10px] text-zinc-600 shrink-0">#${indexNumber}</span>
            </div>
        </article>
        `;
    }).join('');
}

function changePage(delta) {
    const target = currentPage + delta;
    if (target >= 1 && target <= lastPage) {
        loadVideos(target);
    }
}

// 7. Slide-Over Studio Drawer Controls
function openStudioDrawer() {
    if (localStorage.getItem('userRole') !== 'creator') {
        showToast('Akses khusus Creator. Silakan login terlebih dahulu.', 'error');
        openAuthModal('login');
        return;
    }
    document.getElementById('studio-drawer').classList.remove('hidden');
}

function closeStudioDrawer() {
    document.getElementById('studio-drawer').classList.add('hidden');
    resetFormToCreateMode();
}

function startEditVideo(videoId) {
    const video = currentVideos.find((v) => v.id === videoId);
    if (!video) return;

    clearFieldErrors();
    document.getElementById('video-id').value = video.id;
    document.getElementById('video-title').value = video.title || '';
    document.getElementById('video-category').value = video.category || '';
    document.getElementById('video-description').value = video.description || '';

    document.getElementById('form-method-badge').textContent = `UPDATE / PATCH #${video.id}`;
    document.getElementById('form-heading').textContent = 'Sunting Karya';
    document.getElementById('btn-save-video').innerHTML = 'Simpan Perubahan (PATCH) &rarr;';
    document.getElementById('btn-cancel-edit').classList.remove('hidden');

    document.getElementById('studio-drawer').classList.remove('hidden');
}

function resetFormToCreateMode() {
    document.getElementById('video-form').reset();
    document.getElementById('video-id').value = '';
    clearFieldErrors();

    document.getElementById('form-method-badge').textContent = 'STUDIO / POST';
    document.getElementById('form-heading').textContent = 'Unggah Karya Baru';
    document.getElementById('btn-save-video').innerHTML = 'Publikasikan Karya &rarr;';
    document.getElementById('btn-cancel-edit').classList.add('hidden');
}

// 8. Submit Create / Update Video (FormData + Method Spoofing)
document.getElementById('video-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFieldErrors();
    const btn = document.getElementById('btn-save-video');
    btn.disabled = true;

    const id = document.getElementById('video-id').value.trim();
    const formData = new FormData();
    formData.append('title', document.getElementById('video-title').value);
    formData.append('category', document.getElementById('video-category').value);
    formData.append('description', document.getElementById('video-description').value);

    const fileInput = document.getElementById('video-file');
    if (fileInput.files.length > 0) {
        formData.append('file', fileInput.files[0]);
    }

    let endpoint = '/videos';
    if (id) {
        formData.append('_method', 'PATCH');
        endpoint = `/videos/${id}`;
    }

    try {
        await apiFetch(endpoint, { method: 'POST', body: formData });
        showToast(id ? 'Karya berhasil diperbarui (PATCH).' : 'Karya berhasil dipublikasikan!', 'success');
        closeStudioDrawer();
        await loadVideos(currentPage);
    } catch (err) {
        if (err.status === 422 && err.errors) {
            if (err.errors.title) document.getElementById('err-title').textContent = err.errors.title[0];
            if (err.errors.category) document.getElementById('err-category').textContent = err.errors.category[0];
            if (err.errors.description) document.getElementById('err-description').textContent = err.errors.description[0];
            if (err.errors.file) document.getElementById('err-file').textContent = err.errors.file[0];
            showToast('Periksa kembali isian form yang merah.', 'error');
        } else {
            showToast(err.message || 'Gagal menyimpan karya.', 'error');
        }
    } finally {
        btn.disabled = false;
    }
});

// 9. Hapus Video (DELETE)
async function deleteVideo(id) {
    if (!confirm('Hapus karya ini dari arsip FlipPlay secara permanen?')) return;
    try {
        await apiFetch(`/videos/${id}`, { method: 'DELETE' });
        showToast('Karya telah dihapus.', 'success');
        await loadVideos(currentPage);
    } catch (err) {
        showToast(err.message || 'Gagal menghapus.', 'error');
    }
}

// 10. Autentikasi Modal (Login / Register / Logout)
function openAuthModal(tab = 'login') {
    document.getElementById('auth-modal').classList.remove('hidden');
    switchAuthTab(tab);
}

function closeAuthModal() {
    document.getElementById('auth-modal').classList.add('hidden');
    clearFieldErrors();
}

function switchAuthTab(tab) {
    const isLogin = tab === 'login';
    document.getElementById('form-login').classList.toggle('hidden', !isLogin);
    document.getElementById('form-register').classList.toggle('hidden', isLogin);

    document.getElementById('tab-login').className = `flex-1 pb-3 font-mono text-xs uppercase tracking-widest border-b-2 cursor-pointer ${isLogin ? 'border-accent text-white' : 'border-transparent text-zinc-500 hover:text-white'}`;
    document.getElementById('tab-register').className = `flex-1 pb-3 font-mono text-xs uppercase tracking-widest border-b-2 cursor-pointer ${!isLogin ? 'border-accent text-white' : 'border-transparent text-zinc-500 hover:text-white'}`;
}

document.getElementById('form-login').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-login-submit');
    btn.disabled = true;

    try {
        const res = await fetch(`${API_BASE_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({
                email: document.getElementById('login-email').value,
                password: document.getElementById('login-password').value,
            }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Login gagal.');

        localStorage.setItem('token', data.token);
        localStorage.setItem('userRole', data.user.role);
        localStorage.setItem('userName', data.user.name);
        updateAuthUI();
        closeAuthModal();
        showToast('Login berhasil! Token tersimpan di localStorage.', 'success');
        loadVideos(currentPage);
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        btn.disabled = false;
    }
});

document.getElementById('form-register').addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFieldErrors();
    const btn = document.getElementById('btn-register-submit');
    btn.disabled = true;

    try {
        const res = await fetch(`${API_BASE_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({
                name: document.getElementById('reg-name').value,
                email: document.getElementById('reg-email').value,
                role: document.getElementById('reg-role').value,
                password: document.getElementById('reg-password').value,
                password_confirmation: document.getElementById('reg-password-confirm').value,
            }),
        });
        const data = await res.json();
        if (res.status === 422 && data.errors) {
            if (data.errors.name) document.getElementById('err-reg-name').textContent = data.errors.name[0];
            if (data.errors.email) document.getElementById('err-reg-email').textContent = data.errors.email[0];
            if (data.errors.password) document.getElementById('err-reg-password').textContent = data.errors.password[0];
            return;
        }
        if (!res.ok) throw new Error(data.message || 'Registrasi gagal.');

        localStorage.setItem('token', data.token);
        localStorage.setItem('userRole', data.user.role);
        localStorage.setItem('userName', data.user.name);
        updateAuthUI();
        closeAuthModal();
        showToast('Registrasi berhasil!', 'success');
        loadVideos(currentPage);
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        btn.disabled = false;
    }
});

async function handleLogout() {
    try {
        await apiFetch('/auth/logout', { method: 'POST' });
    } catch (_) {
        // Tetap hapus token lokal meskipun request gagal
    } finally {
        localStorage.removeItem('token');
        localStorage.removeItem('userRole');
        localStorage.removeItem('userName');
        updateAuthUI();
        closeStudioDrawer();
        showToast('Logout berhasil.', 'info');
        loadVideos(currentPage);
    }
}

// --- Helpers ---
function clearFieldErrors() {
    document.querySelectorAll('[id^="err-"]').forEach((el) => (el.textContent = ''));
}

function escapeHtml(text) {
    if (!text) return '';
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    const borderClass = type === 'error' ? 'border-red-500/50 text-red-200' : 'border-line text-zinc-100';
    const dotClass = type === 'error' ? 'bg-red-500' : 'bg-accent';

    toast.className = `pointer-events-auto bg-surface border ${borderClass} px-4 py-3 shadow-2xl font-mono text-xs flex items-center gap-3 transition-all duration-300`;
    toast.innerHTML = `<span class="w-1.5 h-1.5 rounded-full ${dotClass}"></span><span>${escapeHtml(message)}</span>`;

    container.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(8px)';
        setTimeout(() => toast.remove(), 300);
    }, 3200);
}

// Shortcut ESC untuk tutup modal / drawer
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeAuthModal();
        closeStudioDrawer();
    }
});

// Inisialisasi awal
updateAuthUI();
loadVideos(1);