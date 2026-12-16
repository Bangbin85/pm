(() => {
    'use strict';

    // URL Web App Google Apps Script (/exec)
    const DEFAULT_APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbyHdMVhWO1tYoryYFKYgDqZIMIFDC2rLyFi-V7nvZAu0Rs5ZG-eWcmXvkCNj0QANSaA/exec';

    const AUTH_SESSION_KEY = 'bangbin_auth_session_v1';
    const SESSION_DURATION_MS = 60 * 60 * 1000;
    const SESSION_WARNING_MS = 2 * 60 * 1000;
    const DONATION_IDLE_MS = 20 * 60 * 1000;
    const MAX_IMAGE_DIMENSION = 1280;
    const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

    let selectedProofPayload = null;
    let finishPageTurn;
    let activeSession = null;
    let sessionTimer;
    const donationDialog = document.getElementById('idleDonation');
    let donationTimer;
    let lastActivity;

    function recordActivity() {
        if (activeSession && !donationDialog.open) lastActivity = Date.now();
    }

    function stopDonationReminder() {
        clearTimeout(donationTimer);
        if (donationDialog.open) donationDialog.close();
    }

    function checkDonationReminder() {
        if (!activeSession || remainingTime(activeSession.loginAt) <= SESSION_WARNING_MS) {
            stopDonationReminder();
            return;
        }
        clearTimeout(donationTimer);
        if (donationDialog.open || document.hidden) return;

        // Hitung ulang saat timer berbunyi agar gerakan pointer cukup memperbarui waktu terakhir.
        const delay = DONATION_IDLE_MS - (Date.now() - lastActivity);
        if (delay > 0) {
            donationTimer = setTimeout(checkDonationReminder, delay);
        } else {
            donationDialog.showModal();
        }
    }

    function getAppsScriptUrl() {
        return String(DEFAULT_APPS_SCRIPT_URL || '').trim();
    }

    function isValidAppsScriptUrl(url) {
        return /^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec(\?.*)?$/i.test(String(url || '').trim());
    }

    function readStoredSession() {
        try {
            const raw = localStorage.getItem(AUTH_SESSION_KEY);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            if (!parsed || !parsed.npsn) return null;
            return parsed;
        } catch {
            return null;
        }
    }

    function remainingTime(loginAt) {
        const elapsed = Date.now() - Date.parse(loginAt);
        return elapsed >= 0 ? SESSION_DURATION_MS - elapsed : 0;
    }

    function getSession() {
        const session = readStoredSession();
        return session && session.loginAt === activeSession?.loginAt && remainingTime(session.loginAt) > 0
            ? session : null;
    }

    function saveSession(user) {
        const sessionData = {
            npsn: String(user.npsn || '').trim().toUpperCase(),
            namaGuru: String(user.namaGuru || '').trim(),
            namaSekolah: String(user.namaSekolah || '').trim(),
            provinsi: String(user.provinsi || '').trim(),
            kabupatenKota: String(user.kabupatenKota || '').trim(),
            whatsapp: String(user.whatsapp || '').trim(),
            buktiDonasiUrl: String(user.buktiDonasiUrl || '').trim(),
            status: String(user.status || 'Aktif').trim(),
            loginAt: new Date().toISOString()
        };
        localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(sessionData));
        return sessionData;
    }

    function lockSession(expired) {
        clearTimeout(sessionTimer);
        activeSession = null;
        stopDonationReminder();
        document.getElementById('sessionWarning').hidden = true;
        document.getElementById('actionCloseBtn')?.click();
        document.querySelectorAll('.modal-backdrop').forEach(modal => {
            modal.classList.remove('show');
            modal.style.removeProperty('display');
        });
        setLoading(false);
        window.dispatchEvent(new Event('bangbin:logout'));
        updateTopBarUserUI(null);
        switchAuthTab('login');
        document.getElementById('loginIntro').textContent = expired
            ? 'Sesi 1 jam Anda telah berakhir. Silakan masuk kembali.'
            : 'Masuk dengan NPSN sekolah Anda.';
        setAuthGateVisible(true);
        document.getElementById('loginNpsn')?.focus();
    }

    // Selalu hitung dari waktu login awal, termasuk setelah tab atau perangkat tertidur.
    function checkSession() {
        if (!activeSession) return;
        const remaining = remainingTime(activeSession.loginAt);
        const stored = readStoredSession();
        if (!stored || stored.loginAt !== activeSession.loginAt) {
            // Tab lain sudah keluar atau memulai sesi baru.
            lockSession(remaining <= 0);
            return;
        }
        if (remaining <= 0) {
            localStorage.removeItem(AUTH_SESSION_KEY);
            lockSession(true);
            return;
        }

        const warn = remaining <= SESSION_WARNING_MS;
        document.getElementById('sessionWarning').hidden = !warn;
        clearTimeout(sessionTimer);
        sessionTimer = setTimeout(checkSession, warn ? remaining : remaining - SESSION_WARNING_MS);
        checkDonationReminder();
    }

    function startSession(session) {
        activeSession = session;
        recordActivity();
        checkSession();
        if (!activeSession) return false;
        updateTopBarUserUI(session);
        setAuthGateVisible(false);
        return true;
    }

    function setLoading(active, text = 'Memproses...') {
        const overlay = document.getElementById('globalLoadingOverlay');
        if (!overlay) return;
        const label = overlay.querySelector('.loading-text');
        if (label) label.textContent = text;
        overlay.classList.toggle('active', Boolean(active));
    }

    async function notifyDialog(title, message, type = 'error') {
        setLoading(false);
        if (typeof showModal === 'function') {
            await showModal({ title, message, type });
            return;
        }
        window.alert(message);
    }

    async function postToAppsScript(payload) {
        const url = getAppsScriptUrl();
        if (!isValidAppsScriptUrl(url)) {
            throw new Error('Konfigurasi URL server belum valid. Hubungi pengembang.');
        }

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 15000);
        let response;
        try {
            response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                body: JSON.stringify(payload),
                redirect: 'follow',
                signal: controller.signal
            });
        } catch (err) {
            if (err && err.name === 'AbortError') {
                throw new Error('Koneksi ke server habis waktu (timeout). Silakan coba lagi.');
            }
            throw err;
        } finally {
            clearTimeout(timer);
        }

        const rawText = await response.text();
        let parsed;
        try {
            parsed = JSON.parse(rawText);
        } catch {
            throw new Error(
                'Respons server Apps Script tidak valid. Pastikan Web App di-deploy dengan akses "Anyone" (Siapa saja).'
            );
        }

        if (!response.ok || parsed.status !== 'success') {
            throw new Error(parsed.message || 'Permintaan gagal diproses oleh server.');
        }

        return parsed;
    }

    async function syncProfileToLocalStore(session) {
        if (typeof loadData !== 'function' || typeof updateInfoDasar !== 'function') return;

        try {
            const dataRapor = await loadData();
            const info = dataRapor?.infoDasar || {};
            const isDefaultOrDifferentUser =
                !info.npsn ||
                info.npsn === '123456' ||
                String(info.npsn).trim().toUpperCase() !== session.npsn;

            if (!isDefaultOrDifferentUser) return;

            const updates = {
                npsn: session.npsn,
                namaGuru: session.namaGuru,
                namaSekolah: session.namaSekolah,
                provinsi: session.provinsi,
                kabupatenKota: session.kabupatenKota,
                whatsappGuru: session.whatsapp
            };

            await updateInfoDasar(updates);

            Object.entries(updates).forEach(([id, val]) => {
                const input = document.getElementById(id);
                if (input && val) input.value = val;
            });
        } catch (err) {
            console.warn('Gagal menyinkronkan profil ke penyimpanan lokal:', err);
        }
    }

    function updateTopBarUserUI(session) {
        const badge = document.getElementById('authUserBadge');
        const btnLogout = document.getElementById('btnLogout');
        if (badge) {
            if (session) {
                badge.textContent = `${session.npsn} • ${session.namaGuru}`;
                badge.title = `${session.namaSekolah} (${session.kabupatenKota}, ${session.provinsi})`;
                badge.style.display = 'inline-flex';
            } else {
                badge.style.display = 'none';
            }
        }
        if (btnLogout) {
            btnLogout.style.display = session ? 'inline-flex' : 'none';
        }
    }

    function setAuthGateVisible(visible) {
        const gate = document.getElementById('authGateOverlay');
        if (!gate) return;
        if (!visible) finishPageTurn?.();
        gate.classList.toggle('show', Boolean(visible));
        document.body.classList.toggle('auth-locked', Boolean(visible));
        document.querySelectorAll('.sidebar, .main-wrapper, #modalCetakContainer').forEach(el => {
            el.inert = visible;
        });
    }

    function switchAuthTab(tabName) {
        const register = tabName === 'register';
        const selectedId = register ? 'tabBtnRegister' : 'tabBtnLogin';
        const selectedTab = document.getElementById(selectedId);
        if (selectedTab.classList.contains('active')) return;

        finishPageTurn?.();
        const next = document.getElementById(selectedTab.getAttribute('aria-controls'));
        const body = next.parentElement;
        const previous = body.querySelector('[role="tabpanel"]:not([hidden])');
        const startHeight = body.offsetHeight;
        document.querySelectorAll('.auth-tab-btn').forEach(tab => {
            const selected = tab === selectedTab;
            tab.classList.toggle('active', selected);
            tab.setAttribute('aria-selected', String(selected));
            tab.tabIndex = selected ? 0 : -1;
        });
        next.hidden = false;
        if (!startHeight || !body.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            previous.hidden = true;
            selectedTab.focus();
            return;
        }

        previous.inert = true;
        previous.classList.add('auth-leaving');
        body.dataset.turn = register ? 'forward' : 'back';
        const peel = previous.getAnimations().find(animation => animation.animationName?.startsWith('auth-peel-'));
        const resize = peel && body.animate(
            [{ height: startHeight + 'px' }, { height: next.offsetHeight + 'px' }],
            { duration: peel.effect.getTiming().duration, easing: 'ease-in-out' }
        );
        finishPageTurn = () => {
            if (resize) {
                resize.onfinish = null;
                resize.cancel();
            }
            previous.hidden = true;
            previous.inert = false;
            previous.classList.remove('auth-leaving');
            delete body.dataset.turn;
            finishPageTurn = null;
        };
        if (resize) resize.onfinish = finishPageTurn;
        else finishPageTurn();
        selectedTab.focus();
    }

    function compressImageFile(file) {
        return new Promise((resolve, reject) => {
            if (!file || !file.type.startsWith('image/')) {
                reject(new Error('File harus berupa gambar (JPG, PNG, atau WEBP).'));
                return;
            }

            const reader = new FileReader();
            reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
            reader.onload = () => {
                const img = new Image();
                img.onerror = () => reject(new Error('File gambar tidak dapat diproses.'));
                img.onload = () => {
                    let { width, height } = img;
                    if (width > MAX_IMAGE_DIMENSION || height > MAX_IMAGE_DIMENSION) {
                        const scale = Math.min(MAX_IMAGE_DIMENSION / width, MAX_IMAGE_DIMENSION / height);
                        width = Math.round(width * scale);
                        height = Math.round(height * scale);
                    }

                    const canvas = document.createElement('canvas');
                    canvas.width = width;
                    canvas.height = height;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, width, height);

                    const outputMime = file.type === 'image/png' && file.size <= 350 * 1024
                        ? 'image/png'
                        : 'image/jpeg';
                    const dataUrl = canvas.toDataURL(outputMime, 0.82);
                    const approxBytes = Math.round((dataUrl.length * 3) / 4);

                    if (approxBytes > MAX_IMAGE_BYTES) {
                        reject(new Error('Ukuran gambar terlalu besar setelah kompresi (maks. 2 MB).'));
                        return;
                    }

                    resolve({
                        dataUrl,
                        mimeType: outputMime,
                        fileName: file.name,
                        sizeBytes: approxBytes
                    });
                };
                img.src = reader.result;
            };
            reader.readAsDataURL(file);
        });
    }

    function formatBytes(bytes) {
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    }

    function resetProofPreview() {
        selectedProofPayload = null;
        const input = document.getElementById('regBuktiDonasi');
        const previewBox = document.getElementById('regProofPreviewBox');
        const previewImg = document.getElementById('regProofPreviewImg');
        const meta = document.getElementById('regProofMeta');
        if (input) input.value = '';
        if (previewBox) previewBox.style.display = 'none';
        if (previewImg) previewImg.src = '';
        if (meta) meta.textContent = '';
    }

    function setupPasswordToggles() {
        document.querySelectorAll('[data-toggle-password]').forEach(btn => {
            btn.addEventListener('click', () => {
                const targetId = btn.getAttribute('data-toggle-password');
                const input = document.getElementById(targetId);
                if (!input) return;
                const show = input.type === 'password';
                input.type = show ? 'text' : 'password';
                btn.title = show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi';
                const icon = btn.querySelector('i');
                if (icon) {
                    icon.className = show ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye';
                }
            });
        });
    }

    async function handleLoginSubmit(e) {
        e.preventDefault();
        const npsn = document.getElementById('loginNpsn')?.value.trim().toUpperCase() || '';
        const password = document.getElementById('loginPassword')?.value || '';

        if (!npsn || !password) {
            await notifyDialog('Data Belum Lengkap', 'Masukkan NPSN dan Password Anda.', 'error');
            return;
        }

        setLoading(true, 'Memverifikasi akun...');
        try {
            const result = await postToAppsScript({
                action: 'login',
                npsn,
                password
            });

            const session = saveSession(result.user);
            await syncProfileToLocalStore(session);
            if (!startSession(session)) return;
            e.target.reset();

            setLoading(false);
            await notifyDialog(
                'Selamat Datang!',
                `Login berhasil sebagai <b>${escapeText(session.namaGuru)}</b> (${escapeText(session.npsn)}).`,
                'success'
            );
        } catch (err) {
            setLoading(false);
            const pwdInput = document.getElementById('loginPassword');
            if (pwdInput) {
                pwdInput.value = '';
                pwdInput.focus();
            }
            await notifyDialog('Login Gagal', escapeText(err.message), 'error');
        } finally {
            setLoading(false);
        }
    }

    async function handleRegisterSubmit(e) {
        e.preventDefault();
        const npsn = document.getElementById('regNpsn')?.value.trim().toUpperCase() || '';
        const namaGuru = document.getElementById('regNamaGuru')?.value.trim() || '';
        const namaSekolah = document.getElementById('regNamaSekolah')?.value.trim() || '';
        const provinsi = document.getElementById('regProvinsi')?.value.trim() || '';
        const kabupatenKota = document.getElementById('regKabupatenKota')?.value.trim() || '';
        const whatsappGuru = document.getElementById('regWhatsapp')?.value.trim() || '';
        const password = document.getElementById('regPassword')?.value || '';
        const confirmPassword = document.getElementById('regConfirmPassword')?.value || '';

        if (!/^[A-Z0-9]{4,20}$/.test(npsn)) {
            await notifyDialog('NPSN Tidak Valid', 'NPSN harus 4–20 karakter huruf/angka tanpa spasi.', 'error');
            return;
        }
        if (!namaGuru || !namaSekolah || !provinsi || !kabupatenKota || !whatsappGuru) {
            await notifyDialog('Data Belum Lengkap', 'Lengkapi seluruh kolom identitas sekolah dan guru.', 'error');
            return;
        }
        if (password.length < 6) {
            await notifyDialog('Password Terlalu Pendek', 'Password minimal 6 karakter.', 'error');
            return;
        }
        if (password !== confirmPassword) {
            await notifyDialog('Password Tidak Cocok', 'Konfirmasi password harus sama dengan password.', 'error');
            return;
        }
        if (!selectedProofPayload) {
            await notifyDialog('Bukti Donasi Wajib', 'Silakan unggah gambar bukti donasi terlebih dahulu.', 'error');
            return;
        }

        setLoading(true, 'Mengunggah bukti & mendaftarkan akun...');
        try {
            const result = await postToAppsScript({
                action: 'register',
                npsn,
                namaGuru,
                namaSekolah,
                provinsi,
                kabupatenKota,
                whatsappGuru,
                password,
                buktiDonasiBase64: selectedProofPayload.dataUrl,
                buktiDonasiMime: selectedProofPayload.mimeType,
                buktiDonasiFilename: selectedProofPayload.fileName
            });

            e.target.reset();
            resetProofPreview();

            if (!result.user?.npsn) {
                switchAuthTab('login');
                document.getElementById('loginNpsn').value = npsn;
                await notifyDialog('Pendaftaran Tersimpan', 'Silakan masuk dengan NPSN dan kata sandi yang Anda daftarkan.', 'success');
                return;
            }

            const session = saveSession(result.user);
            await syncProfileToLocalStore(session);
            if (!startSession(session)) return;

            await notifyDialog(
                'Pendaftaran Berhasil!',
                `Akun NPSN <b>${escapeText(session.npsn)}</b> berhasil terdaftar dan langsung masuk ke Bangbin 6.2.`,
                'success'
            );
        } catch (err) {
            await notifyDialog('Pendaftaran Gagal', escapeText(err.message), 'error');
        } finally {
            setLoading(false);
        }
    }

    function escapeText(value) {
        if (typeof escapeHtml === 'function') return escapeHtml(value);
        return String(value ?? '')
            .replaceAll('&', '&amp;')
            .replaceAll('<', '&lt;')
            .replaceAll('>', '&gt;')
            .replaceAll('"', '&quot;')
            .replaceAll("'", '&#39;');
    }

    async function handleLogout() {
        const confirmed = typeof showModal === 'function'
            ? await showModal({
                title: 'Keluar Akun',
                message: 'Yakin ingin keluar dari sesi saat ini? Data rapor lokal Anda tetap tersimpan.',
                type: 'confirm',
                confirmText: 'Ya, Keluar',
                showCancelButton: true
            })
            : window.confirm('Yakin ingin keluar dari sesi saat ini?');

        if (!confirmed || !activeSession) return;
        if (readStoredSession()?.loginAt === activeSession.loginAt) localStorage.removeItem(AUTH_SESSION_KEY);
        lockSession(false);
    }

    function initAuth() {
        for (const event of ['pointermove', 'pointerdown', 'keydown', 'input', 'wheel', 'scroll']) {
            document.addEventListener(event, recordActivity, { capture: true, passive: true });
        }
        donationDialog.addEventListener('close', () => {
            recordActivity();
            checkDonationReminder();
        });

        document.getElementById('tabBtnLogin')?.addEventListener('click', () => switchAuthTab('login'));
        document.getElementById('tabBtnRegister')?.addEventListener('click', () => switchAuthTab('register'));
        document.querySelector('.auth-tabs')?.addEventListener('keydown', event => {
            if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
            event.preventDefault();
            const register = event.key === 'End' ||
                (event.key !== 'Home' && event.target.id === 'tabBtnLogin');
            switchAuthTab(register ? 'register' : 'login');
        });
        document.getElementById('linkToRegister')?.addEventListener('click', () => switchAuthTab('register'));
        document.getElementById('linkToLogin')?.addEventListener('click', () => switchAuthTab('login'));

        document.getElementById('formLogin')?.addEventListener('submit', handleLoginSubmit);
        document.getElementById('formRegister')?.addEventListener('submit', handleRegisterSubmit);
        document.getElementById('btnLogout')?.addEventListener('click', handleLogout);

        const proofInput = document.getElementById('regBuktiDonasi');
        if (proofInput) {
            proofInput.addEventListener('change', async (e) => {
                const file = e.target.files?.[0];
                if (!file) {
                    resetProofPreview();
                    return;
                }
                try {
                    const compressed = await compressImageFile(file);
                    selectedProofPayload = compressed;
                    const previewBox = document.getElementById('regProofPreviewBox');
                    const previewImg = document.getElementById('regProofPreviewImg');
                    const meta = document.getElementById('regProofMeta');
                    if (previewImg) previewImg.src = compressed.dataUrl;
                    if (meta) meta.textContent = `${compressed.fileName} (${formatBytes(compressed.sizeBytes)})`;
                    if (previewBox) previewBox.style.display = 'flex';
                } catch (err) {
                    resetProofPreview();
                    await notifyDialog('Gambar Tidak Valid', escapeText(err.message), 'error');
                }
            });
        }

        document.getElementById('btnRemoveProof')?.addEventListener('click', resetProofPreview);

        setupPasswordToggles();

        window.addEventListener('focus', checkSession);
        window.addEventListener('pageshow', checkSession);
        document.addEventListener('visibilitychange', checkSession);
        window.addEventListener('storage', event => {
            if (event.key === AUTH_SESSION_KEY || event.key === null) checkSession();
        });

        const existingSession = readStoredSession();
        if (existingSession) {
            if (startSession(existingSession)) syncProfileToLocalStore(existingSession);
        } else {
            updateTopBarUserUI(null);
            setAuthGateVisible(true);
        }
    }

    document.addEventListener('DOMContentLoaded', initAuth);

    window.bangbinAuth = {
        getSession,
        logout: handleLogout,
        switchTab: switchAuthTab
    };
})();
