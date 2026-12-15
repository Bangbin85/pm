// Web Service sekolah diakses langsung dari browser operator.
const memuatModulDapodik = (() => {
    const byId = id => document.getElementById(id);
    const form = byId('dpForm');
    const preview = byId('dpPreview');
    const group = byId('dpGroup');
    const students = byId('dpStudents');
    const status = byId('dpStatus');
    const key = byId('dpKey');
    let context;
    let snapshot;
    let generation = 0;
    let busy = false;

    function message(text, state = '') {
        status.textContent = text;
        status.dataset.state = state;
    }
    function resetPreview() {
        snapshot = null;
        preview.hidden = true;
        group.replaceChildren();
        students.replaceChildren();
        byId('dpSchoolName').textContent = '';
    }
    function currentContext(info) {
        const year = String(info.tahunAjaran || '').match(/\d{4}/);
        return {
            npsn: String(info.npsn || '').trim(),
            semester: year && /^[12]$/.test(info.semester) ? year[0] + info.semester : '',
            kelas: info.kelas || '',
            tingkat: info.kelasAktif || '',
            session: window.bangbinAuth?.getSession()?.loginAt || ''
        };
    }
    async function open() {
        try {
            const latest = currentContext((await loadData()).infoDasar);
            if (JSON.stringify(latest) !== JSON.stringify(context)) {
                generation++;
                key.value = '';
                resetPreview();
                message('');
            }
            context = latest;
            byId('dpNpsn').textContent = latest.npsn || 'Belum diisi';
            byId('dpSemester').textContent = latest.semester || 'Belum diisi';
            byId('dpKelas').textContent = latest.kelas || latest.tingkat;
        } catch {
            context = null;
            resetPreview();
            message('Data rapor tidak dapat dibaca. Periksa izin penyimpanan browser.', 'error');
        }
    }
    function rows(payload) {
        const data = payload?.rows ?? payload?.data ?? payload;
        if (Array.isArray(data)) return data;
        if (data && typeof data === 'object' && data !== payload) return [data];
        throw new Error('Format data Dapodik tidak dikenali.');
    }
    async function request(endpoint) {
        const base = new URL(byId('dpUrl').value.trim());
        if (!['http:', 'https:'].includes(base.protocol) || base.username || base.password || base.search || base.hash) {
            throw new Error('Gunakan alamat Web Service HTTP atau HTTPS tanpa parameter.');
        }
        base.pathname = (base.pathname === '/' ? '/WebService' : base.pathname.replace(/\/+$/, '')) + '/' + endpoint;
        base.searchParams.set('npsn', context.npsn);
        if (endpoint !== 'getSekolah') base.searchParams.set('semester_id', context.semester);
        let response;
        let text;
        try {
            response = await fetch(base, {
                headers: { Authorization: 'Bearer ' + key.value.trim() }, credentials: 'omit',
                cache: 'no-store', redirect: 'error', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(30000)
            });
            text = await response.text();
        } catch {
            throw new Error('Browser tidak dapat menjangkau Web Service. Periksa alamat dan izin jaringan, atau gunakan “Impor lewat berkas lokal”.');
        }
        if (/^\s*access denied/i.test(text) || [401,403].includes(response.status)) throw new Error('Akses ditolak. Periksa key dan izin Web Service di Dapodik.');
        if (!response.ok) throw new Error('Web Service menjawab HTTP ' + response.status + '. Periksa alamat server.');
        let json;
        try { json = JSON.parse(text); } catch { throw new Error('Jawaban server bukan JSON Dapodik. Periksa alamat Web Service.'); }
        if (json?.success === false) throw new Error(String(json.message || 'Permintaan ditolak Dapodik.'));
        return rows(json);
    }
    function verifySchool(school) {
        if (!school?.npsn || String(school.npsn).trim() !== context.npsn) throw new Error('NPSN sumber berbeda atau kosong. Periksa NPSN di Data Sekolah sebelum mengimpor.');
    }
    // Hanya salin kolom teks yang digunakan rapor ke penyimpanan lokal.
    function field(row, ...names) {
        for (const name of names) {
            const value = String(row[name] ?? '').trim();
            if (!value || value === '-') continue;
            if (/[<>]/.test(value)) throw new Error('Ada kolom Dapodik yang berisi markup. Periksa data sumber.');
            return value;
        }
        return '';
    }
    function prepare(data) {
        verifySchool(data.sekolah);
        if (String(data.semester_id) !== context.semester) throw new Error('Semester sumber berbeda dari semester rapor.');
        const school = data.sekolah;
        const identity = {
            namaSekolah: field(school,'nama','nama_sekolah'), alamat: field(school,'alamat_jalan','alamat'),
            desaKelurahan: field(school,'desa_kelurahan','kelurahan'), kecamatan: field(school,'kecamatan'),
            kabupatenKota: field(school,'kabupaten_kota','kabupaten','kota'), provinsi: field(school,'provinsi'),
            email: field(school,'email'), telpon: field(school,'nomor_telepon','telepon'),
            kepalaSekolah: field(school,'nama_kepala_sekolah','kepala_sekolah'), nipKepsek: field(school,'nip_kepala_sekolah')
        };
        const groups = new Map();
        const membership = new Map();
        for (const r of rows(data.rombel)) {
            if (r.jenis_rombel && Number(r.jenis_rombel) !== 1) continue;
            if (r.tingkat_pendidikan_id && 'kelas-' + Number(r.tingkat_pendidikan_id) !== context.tingkat) continue;
            const id = field(r, 'rombongan_belajar_id') || field(r, 'nama', 'nama_rombel');
            if (!id) continue;
            groups.set(id, { name: field(r,'nama','nama_rombel') || id, list: [] });
            for (const member of r.anggota_rombel || []) membership.set(String(member.peserta_didik_id), id);
        }
        const groupsByName = new Map();
        for (const g of groups.values()) {
            const label = g.name.toLowerCase();
            groupsByName.set(label, groupsByName.has(label) ? null : g);
        }
        for (const p of rows(data.siswa)) {
            const name = field(p,'nama');
            const sourceId = field(p,'peserta_didik_id');
            const groupId = membership.get(sourceId) || field(p,'rombongan_belajar_id');
            const target = groups.get(groupId) || (!groupId && groupsByName.get(field(p,'nama_rombel').toLowerCase()));
            if (!target || !name) continue;
            const nisn = field(p,'nisn');
            const nis = field(p,'nipd','nis');
            if (!sourceId && !nisn && !nis) continue;
            const date = field(p,'tanggal_lahir').match(/^(\d{4})-(\d{2})-(\d{2})/);
            const religion = field(p,'agama_id_str','agama');
            target.list.push({
                sourceId, nama: name, nisn, nis,
                kelamin: ({L:'Laki-laki',P:'Perempuan'})[field(p,'jenis_kelamin').toUpperCase()] || '',
                agama: /kristen|protestan/i.test(religion) ? 'Protestan' : /katolik|katholik/i.test(religion) ? 'Katholik' : /budd?ha/i.test(religion) ? 'Budha' : religion,
                ttl: [field(p,'tempat_lahir'), date && [date[3],date[2],date[1]].join('-')].filter(Boolean).join(', ')
            });
        }
        snapshot = {identity, groups, context: {...context}};
        byId('dpSchoolName').textContent = identity.namaSekolah || context.npsn;
        byId('dpSchool').checked = true;
        group.replaceChildren(new Option('Pilih rombel untuk melihat siswa', ''));
        for (const [id, g] of groups) group.add(new Option(g.name + ' (' + g.list.length + ' siswa)', id));
        showStudents();
        preview.hidden = false;
    }
    function showStudents() {
        students.replaceChildren();
        const list = snapshot?.groups.get(group.value)?.list;
        if (!list?.length) {
            students.textContent = list ? 'Tidak ada siswa dengan identitas yang dapat diimpor di rombel ini.' : '';
            return;
        }
        const fragment = document.createDocumentFragment();
        for (const [index, row] of list.entries()) {
            const label = document.createElement('label');
            const input = document.createElement('input');
            input.type = 'checkbox';
            input.checked = true;
            input.value = index;
            const id = document.createElement('span');
            id.textContent = row.nisn || row.nis;
            label.append(input, document.createTextNode(row.nama), id);
            fragment.append(label);
        }
        students.append(fragment);
    }
    function importRows(data, selected) {
        for (const {sourceId, ...row} of selected) {
            const stableId = sourceId ? 'siswa-dp-id-' + encodeURIComponent(sourceId).replaceAll("'", '%27') : '';
            let dest = data.dataSiswa.find(s => (row.nisn && String(s.nisn) === row.nisn) || (stableId && s.id === stableId));
            if (!dest && row.nis) dest = data.dataSiswa.find(s => String(s.nis) === row.nis && !(row.nisn && s.nisn));
            if (!dest) {
                dest = {id: stableId || 'siswa-dp-nomor-' + encodeURIComponent(row.nisn || row.nis).replaceAll("'", '%27')};
                data.dataSiswa.push(dest);
            }
            for (const [k, v] of Object.entries(row)) if (v) dest[k] = v;
        }
    }
    async function apply() {
        const source = snapshot;
        if (!source) throw new Error('Tarik data terlebih dahulu.');
        const list = source.groups.get(group.value)?.list || [];
        const selected = [...students.querySelectorAll('input:checked')].map(el => list[Number(el.value)]);
        const identity = byId('dpSchool').checked ? Object.fromEntries(Object.entries(source.identity).filter(([,v]) => v)) : {};
        if (!selected.length && !Object.keys(identity).length) throw new Error('Pilih identitas sekolah atau siswa untuk diimpor.');
        let changed = false;
        await tulisData(store => {
            const read = store.get(STORAGE_KEY);
            read.onsuccess = () => {
                const data = normalisasiData(read.result);
                if (source !== snapshot || JSON.stringify(currentContext(data.infoDasar)) !== JSON.stringify(source.context)) return;
                Object.assign(data.infoDasar, identity);
                importRows(data, selected);
                store.put(data, STORAGE_KEY);
                changed = true;
            };
        });
        if (!changed) throw new Error('Sekolah, kelas, semester, atau sesi telah berubah. Buka kembali Koneksi Dapodik.');
        for (const [id, value] of Object.entries(identity)) byId(id).value = value;
        resetPreview();
        return 'Impor selesai. ' + selected.length + ' siswa diproses' + (Object.keys(identity).length ? ' dan identitas sekolah diperbarui.' : '.');
    }
    async function run(action, file) {
        if (busy) return;
        if (['tes','tarik'].includes(action) && !form.reportValidity()) return;
        const version = generation;
        busy = true;
        const controls = [...form.elements, byId('dpTarik'), byId('dpFile'), byId('dpImport')];
        controls.forEach(el => { el.disabled = true; });
        message(action === 'impor' ? 'Menyimpan pilihan…' : 'Memeriksa data Dapodik…');
        try {
            if (!context?.session || window.bangbinAuth?.getSession()?.loginAt !== context.session) throw new Error('Buka kembali menu Koneksi Dapodik setelah masuk.');
            if (!context.npsn || !context.semester) throw new Error('Lengkapi NPSN, tahun ajaran, dan semester di Data Sekolah.');
            let result;
            if (action === 'impor') result = await apply();
            else {
                resetPreview();
                if (action === 'file') {
                    let data;
                    try { data = JSON.parse(await file.text()); } catch { throw new Error('Berkas bukan JSON yang valid.'); }
                    if (version !== generation) return;
                    prepare(data);
                } else {
                    const [school] = await request('getSekolah');
                    if (version !== generation) return;
                    verifySchool(school);
                    if (action === 'tes') result = 'Terhubung ke ' + (school.nama || 'Dapodik') + '. NPSN ' + context.npsn + ' cocok.';
                    else {
                        const [rombel, siswa] = await Promise.all([request('getRombonganBelajar'), request('getPesertaDidik')]);
                        if (version !== generation) return;
                        prepare({ sekolah: school, semester_id: context.semester, rombel, siswa });
                    }
                }
                result ||= 'Pratinjau siap. Periksa identitas sekolah dan pilih rombel untuk mengimpor siswa.';
            }
            if (version === generation) message(result, 'ok');
        } catch (e) {
            if (version === generation) message(e.message, 'error');
        } finally {
            busy = false;
            controls.forEach(el => { el.disabled = false; });
            byId('dpFile').value = '';
        }
    }
    form.onsubmit = event => { event.preventDefault(); run('tes'); };
    form.oninput = () => { resetPreview(); message(''); };
    byId('dpTarik').onclick = () => run('tarik');
    byId('dpFile').onchange = e => { if (e.target.files[0]) run('file', e.target.files[0]); };
    group.onchange = showStudents;
    byId('dpImport').onclick = () => run('impor');
    function closeSession() {
        generation++;
        context = null;
        form.reset();
        resetPreview();
        message('');
        if (byId('dapodik').classList.contains('active')) switchSection('dashboard', document.querySelector('.sidebar-link'));
    }
    window.addEventListener('bangbin:logout', closeSession);
    window.addEventListener('storage', () => {
        if (context && window.bangbinAuth?.getSession()?.loginAt !== context.session) closeSession();
    });
    return open;
})();
