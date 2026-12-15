const DB_NAME = 'BangbinDB';
const DB_VERSION = 1;
const STORE_NAME = 'raporStore';
const STORAGE_KEY = 'dataRaporSD';

// Inisialisasi koneksi IndexedDB
const initDB = () => {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        
        request.onerror = (event) => {
            console.error('Database error:', event.target.error);
            reject('Database error');
        };
        
        request.onsuccess = (event) => {
            resolve(event.target.result);
        };
        
        request.onupgradeneeded = (event) => {
            const db = event.target.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME);
            }
        };
    });
};

const showModal = (options) => {
    const { 
        title, 
        message, 
        type = 'confirm',
        confirmText = 'OK',
        cancelText = 'Batal',
        showCancelButton = false 
    } = options;

    const modal = document.getElementById('actionConfirmModal');
    if (!modal) {
        console.error('Struktur HTML modal (#actionConfirmModal) tidak ditemukan!');
        return Promise.resolve(false);
    }

    const modalTitle = document.getElementById('modalActionTitle');
    const modalMessage = document.getElementById('modalActionMessage');
    const modalIcon = document.getElementById('modalActionIcon');
    const confirmButton = document.getElementById('actionConfirmBtn');
    const cancelButton = document.getElementById('actionCancelBtn');
    const closeButton = document.getElementById('actionCloseBtn');

    modalTitle.textContent = title;
    modalMessage.innerHTML = message;
    confirmButton.textContent = confirmText;
    cancelButton.textContent = cancelText;

    modalIcon.className = 'fas'; 
    confirmButton.className = 'action-button'; 
    switch (type) {
        case 'success':
            modalIcon.classList.add('fa-check-circle');
            confirmButton.classList.add('primary');
            break;
        case 'error':
            modalIcon.classList.add('fa-exclamation-triangle');
            confirmButton.classList.add('danger');
            break;
        case 'confirm':
        default:
            modalIcon.classList.add('fa-question-circle');
            confirmButton.classList.add('primary');
            break;
    }
    
    cancelButton.style.display = showCancelButton ? 'inline-block' : 'none';
    modal.classList.add('show');

    return new Promise(resolve => {
        const removeListeners = () => {
            confirmButton.removeEventListener('click', onConfirm);
            cancelButton.removeEventListener('click', onCancel);
            closeButton.removeEventListener('click', onCancel);
            modal.removeEventListener('click', onBackdropClick);
        };

        const onConfirm = () => {
            modal.classList.remove('show');
            removeListeners();
            resolve(true);
        };

        const onCancel = () => {
            modal.classList.remove('show');
            removeListeners();
            resolve(false);
        };
        
        const onBackdropClick = (e) => {
            if (e.target === modal) {
                onCancel();
            }
        };

        confirmButton.addEventListener('click', onConfirm);
        cancelButton.addEventListener('click', onCancel);
        closeButton.addEventListener('click', onCancel);
        modal.addEventListener('click', onBackdropClick);
    });
};

const TP_DEFAULT_MASTER = {
    'kelas-1': {
        'mapel-2': [
            { id: 'tp-k1-m2-1', deskripsi: 'Pengenalan Makna Bendera dan Lagu Kebangsaan.' },
            { id: 'tp-k1-m2-2', deskripsi: 'Aturan dan Norma dalam Keluarga.' },
			{ id: 'tp-k1-m2-3', deskripsi: 'Manfaat Hidup Tertib dan Taat Aturan.' },
			{ id: 'tp-k1-m2-4', deskripsi: 'Hak dan Kewajiban.' },
			{ id: 'tp-k1-m2-5', deskripsi: 'Pengenalan Identitas Diri.' },
			{ id: 'tp-k1-m2-6', deskripsi: 'Perbedaan sebagai Identitas Persatuan.' },
			{ id: 'tp-k1-m2-7', deskripsi: 'Karakteristik Lingkungan Tempat Tinggal dan Sekolah.' },
            { id: 'tp-k1-m2-8', deskripsi: 'Kepedulian dan Tanggung Jawab terhadap Lingkungan.' }
        ],
        'mapel-3': [
            { id: 'tp-k1-m3-1', deskripsi: 'Mengenali dan menyebutkan huruf abjad.' },
            { id: 'tp-k1-m3-2', deskripsi: 'Membaca suku kata dan kata sederhana.' },
			{ id: 'tp-k1-m3-3', deskripsi: 'Huruf Kapital dan Huruf Kecil.' },
			{ id: 'tp-k1-m3-4', deskripsi: 'Pengenalan Suku Kata.' },
			{ id: 'tp-k1-m3-5', deskripsi: 'Aktivitas Membaca Nyaring.' },
			{ id: 'tp-k1-m3-6', deskripsi: 'Aktivitas Mendengarkan dan Menanggapi Dongeng.' },
			{ id: 'tp-k1-m3-7', deskripsi: 'Penulisan Nama dan Kata Sederhana.' },
			{ id: 'tp-k1-m3-8', deskripsi: 'Aktivitas Berbicara di Depan Kelas.' },
			{ id: 'tp-k1-m3-9', deskripsi: 'Penjelasan Hubungan Sebab- dan Akibat.' },
            { id: 'tp-k1-m3-10', deskripsi: 'Menuliskan namanya sendiri.' }
        ],
        'mapel-4': [
            { id: 'tp-k1-m4-1', deskripsi: 'Membilang dan menuliskan lambang bilangan 1-20.' },
            { id: 'tp-k1-m4-2', deskripsi: 'Melakukan penjumlahan sederhana (hasil di bawah 20).' },
			{ id: 'tp-k1-m4-3', deskripsi: 'Pengenalan Pola.' },
			{ id: 'tp-k1-m4-4', deskripsi: 'Pengukuran Panjang.' },
			{ id: 'tp-k1-m4-5', deskripsi: 'Pengukuran Waktu.' },
			{ id: 'tp-k1-m4-6', deskripsi: 'Pengukuran Berat.' },
			{ id: 'tp-k1-m4-7', deskripsi: 'Penyajian Data dalam Bentuk Turus.' },
			{ id: 'tp-k1-m4-8', deskripsi: 'Dasar Pengolahan Data.' },
			{ id: 'tp-k1-m4-9', deskripsi: 'Penyajian Data dalam Bentuk Piktogram.' },
            { id: 'tp-k1-m4-10', deskripsi: 'Mengenal bentuk-bentuk geometri dasar (lingkaran, segitiga, persegi).' }
        ]
    },
    'kelas-2': {
        'mapel-2': [
            { id: 'tp-k2-m2-1', deskripsi: 'Pengenalan Makna Bendera dan Lagu Kebangsaan.' },
            { id: 'tp-k2-m2-2', deskripsi: 'Aturan dan Norma dalam Keluarga.' },
			{ id: 'tp-k2-m2-3', deskripsi: 'Manfaat Hidup Tertib dan Taat Aturan.' },
			{ id: 'tp-k2-m2-4', deskripsi: 'Hak dan Kewajiban.' },
			{ id: 'tp-k2-m2-5', deskripsi: 'Pengenalan Identitas Diri.' },
			{ id: 'tp-k2-m2-6', deskripsi: 'Perbedaan sebagai Identitas Persatuan.' },
			{ id: 'tp-k2-m2-7', deskripsi: 'Karakteristik Lingkungan Tempat Tinggal dan Sekolah.' },
            { id: 'tp-k2-m2-8', deskripsi: 'Kepedulian dan Tanggung Jawab terhadap Lingkungan.' }
        ],
        'mapel-3': [
            { id: 'tp-k2-m3-1', deskripsi: 'Mengenali dan menyebutkan huruf abjad.' },
            { id: 'tp-k2-m3-2', deskripsi: 'Membaca suku kata dan kata sederhana.' },
			{ id: 'tp-k2-m3-3', deskripsi: 'Huruf Kapital dan Huruf Kecil.' },
			{ id: 'tp-k2-m3-4', deskripsi: 'Pengenalan Suku Kata.' },
			{ id: 'tp-k2-m3-5', deskripsi: 'Aktivitas Membaca Nyaring.' },
			{ id: 'tp-k2-m3-6', deskripsi: 'Aktivitas Mendengarkan dan Menanggapi Dongeng.' },
			{ id: 'tp-k2-m3-7', deskripsi: 'Penulisan Nama dan Kata Sederhana.' },
			{ id: 'tp-k2-m3-8', deskripsi: 'Aktivitas Berbicara di Depan Kelas.' },
			{ id: 'tp-k2-m3-9', deskripsi: 'Penjelasan Hubungan Sebab- dan Akibat.' },
            { id: 'tp-k2-m3-10', deskripsi: 'Menuliskan namanya sendiri.' }
        ],
        'mapel-4': [
            { id: 'tp-k2-m4-1', deskripsi: 'Membilang dan menuliskan lambang bilangan 1-20.' },
            { id: 'tp-k2-m4-2', deskripsi: 'Melakukan penjumlahan sederhana (hasil di bawah 20).' },
			{ id: 'tp-k2-m4-3', deskripsi: 'Pengenalan Pola.' },
			{ id: 'tp-k2-m4-4', deskripsi: 'Pengukuran Panjang.' },
			{ id: 'tp-k2-m4-5', deskripsi: 'Pengukuran Waktu.' },
			{ id: 'tp-k2-m4-6', deskripsi: 'Pengukuran Berat.' },
			{ id: 'tp-k2-m4-7', deskripsi: 'Penyajian Data dalam Bentuk Turus.' },
			{ id: 'tp-k2-m4-8', deskripsi: 'Dasar Pengolahan Data.' },
			{ id: 'tp-k2-m4-9', deskripsi: 'Penyajian Data dalam Bentuk Piktogram.' }
        ]
    },
    'kelas-3': {
        'mapel-2': [
            { id: 'tp-k3-m2-1', deskripsi: 'Pengenalan Makna Bendera dan Lagu Kebangsaan.' },
            { id: 'tp-k3-m2-2', deskripsi: 'Aturan dan Norma dalam Keluarga.' },
			{ id: 'tp-k3-m2-3', deskripsi: 'Manfaat Hidup Tertib dan Taat Aturan.' },
			{ id: 'tp-k3-m2-4', deskripsi: 'Hak dan Kewajiban.' },
			{ id: 'tp-k3-m2-5', deskripsi: 'Pengenalan Identitas Diri.' },
			{ id: 'tp-k3-m2-6', deskripsi: 'Perbedaan sebagai Identitas Persatuan.' },
			{ id: 'tp-k3-m2-7', deskripsi: 'Karakteristik Lingkungan Tempat Tinggal dan Sekolah.' },
            { id: 'tp-k3-m2-8', deskripsi: 'Kepedulian dan Tanggung Jawab terhadap Lingkungan.' }
        ],
        'mapel-3': [
            { id: 'tp-k3-m3-1', deskripsi: 'Kalimat dengan Urutan SPOK.' },
            { id: 'tp-k3-m3-2', deskripsi: 'Kalimat Transitif dan Intransitif.' },
			{ id: 'tp-k3-m3-3', deskripsi: 'HKalimat Aktif dan Pasif.' },
			{ id: 'tp-k3-m3-4', deskripsi: 'Kalimat Langsung dan Tidak Langsung.' },
			{ id: 'tp-k3-m3-5', deskripsi: 'Tata Bahasa dan Struktur Kalimat.' },
			{ id: 'tp-k3-m3-6', deskripsi: 'Unsur Kalimat.' },
			{ id: 'tp-k3-m3-7', deskripsi: 'Tanda Baca dan Ejaan.' },
			{ id: 'tp-k3-m3-8', deskripsi: 'Morfologi dan Pembentukan Kata.' },
			{ id: 'tp-k3-m3-9', deskripsi: 'Gaya Bahasa dan Ekspresi.' },
            { id: 'tp-k3-m3-10', deskripsi: 'Paragraf dan Teks.' }
        ],
        'mapel-4': [
            { id: 'tp-k3-m4-1', deskripsi: 'Membilang dan menuliskan lambang bilangan 1-500.' },
            { id: 'tp-k3-m4-2', deskripsi: 'Melakukan penjumlahan sederhana (hasil di bawah 1000).' },
			{ id: 'tp-k3-m4-3', deskripsi: 'Pengenalan Pola.' },
			{ id: 'tp-k3-m4-4', deskripsi: 'Kelipatan dan Faktor.' },
			{ id: 'tp-k3-m4-5', deskripsi: 'Komposisi dan Dekomposisi Bangun Datar.' },
			{ id: 'tp-k3-m4-6', deskripsi: 'Pengurutan dan Pembandingan Data.' },
			{ id: 'tp-k3-m4-7', deskripsi: 'Penyajian Data dalam Bentuk Turus.' },
			{ id: 'tp-k3-m4-8', deskripsi: 'Dasar Pengolahan Data.' },
			{ id: 'tp-k3-m4-9', deskripsi: 'Penyajian Data dalam Bentuk Piktogram.' },
            { id: 'tp-k3-m4-10', deskripsi: 'Mengenal bentuk-bentuk geometri dasar (lingkaran, segitiga, persegi).' }
        ],
        'mapel-5': [
            { id: 'tp-k3-m5-1', deskripsi: 'Pancaindra dan Siklus Makhluk Hidup.' },
            { id: 'tp-k3-m5-2', deskripsi: 'Energi dan Perubahan Wujud Zat.' },
			{ id: 'tp-k3-m5-3', deskripsi: 'Gaya dan Gerak.' },
			{ id: 'tp-k3-m5-4', deskripsi: 'Masyarakat, Budaya, dan Kearifan Lokal Indonesia.' },
			{ id: 'tp-k3-m5-5', deskripsi: 'Uang.' },
			{ id: 'tp-k3-m5-6', deskripsi: 'Cuaca, Musim, dan Perubahan Iklim.' },
			{ id: 'tp-k3-m5-7', deskripsi: 'Geografi dan Bentang Alam.' }
        ],
        'mapel-8': [
            { id: 'tp-k3-m4-1', deskripsi: 'Vocabulary and Grammar (Counting with Numbers, Using Prepositions of Place, Using Can for Abilities, Using Adverbs of Frequency).' },
            { id: 'tp-k3-m4-2', deskripsi: 'Listening (Daily Activities, Time and Schedules, Directions and Locations, Reading Simple Texts, Writing about Time and Daily Activities).' },
			{ id: 'tp-k3-m4-3', deskripsi: 'Speaking (Talking about Time and Daily Activities, Talking About Objects, Talking About Public Places and Transportation).' }
        ]
    },
    'kelas-4': {
        'mapel-2': [
            { id: 'tp-k4-m2-1', deskripsi: 'Pengenalan Makna Bendera dan Lagu Kebangsaan.' },
            { id: 'tp-k4-m2-2', deskripsi: 'Aturan dan Norma dalam Keluarga.' },
			{ id: 'tp-k4-m2-3', deskripsi: 'Manfaat Hidup Tertib dan Taat Aturan.' },
			{ id: 'tp-k4-m2-4', deskripsi: 'Hak dan Kewajiban.' },
			{ id: 'tp-k4-m2-5', deskripsi: 'Pengenalan Identitas Diri.' },
			{ id: 'tp-k4-m2-6', deskripsi: 'Perbedaan sebagai Identitas Persatuan.' },
			{ id: 'tp-k4-m2-7', deskripsi: 'Karakteristik Lingkungan Tempat Tinggal dan Sekolah.' },
            { id: 'tp-k4-m2-8', deskripsi: 'Kepedulian dan Tanggung Jawab terhadap Lingkungan.' }
        ],
        'mapel-3': [
            { id: 'tp-k4-m3-1', deskripsi: 'Menemukan ide pokok dalam sebuah paragraf.' },
            { id: 'tp-k4-m3-2', deskripsi: 'Menggunakan kalimat majemuk setara.' },
            { id: 'tp-k4-m3-3', deskripsi: 'Menulis surat pribadi sederhana.' }
        ],
        'mapel-4': [
            { id: 'tp-k4-m4-1', deskripsi: 'Menggunakan operasi perkalian dan pembagian.' },
            { id: 'tp-k4-m4-2', deskripsi: 'Memahami konsep pecahan senilai.' },
            { id: 'tp-k4-m4-3', deskripsi: 'Mengukur sudut menggunakan busur derajat.' }
        ],
        'mapel-5': [
            { id: 'tp-k4-m5-1', deskripsi: 'Pancaindra dan Siklus Makhluk Hidup.' },
            { id: 'tp-k4-m5-2', deskripsi: 'Energi dan Perubahan Wujud Zat.' },
			{ id: 'tp-k4-m5-3', deskripsi: 'Gaya dan Gerak.' },
			{ id: 'tp-k4-m5-4', deskripsi: 'Masyarakat, Budaya, dan Kearifan Lokal Indonesia.' },
			{ id: 'tp-k4-m5-5', deskripsi: 'Uang.' },
			{ id: 'tp-k4-m5-6', deskripsi: 'Cuaca, Musim, dan Perubahan Iklim.' },
			{ id: 'tp-k4-m5-7', deskripsi: 'Geografi dan Bentang Alam.' }
        ],
        'mapel-8': [
            { id: 'tp-k4-m4-1', deskripsi: 'Vocabulary and Grammar (Counting with Numbers, Using Prepositions of Place, Using Can for Abilities, Using Adverbs of Frequency).' },
            { id: 'tp-k4-m4-2', deskripsi: 'Listening (Daily Activities, Time and Schedules, Directions and Locations, Reading Simple Texts, Writing about Time and Daily Activities).' },
			{ id: 'tp-k4-m4-3', deskripsi: 'Speaking (Talking about Time and Daily Activities, Talking About Objects, Talking About Public Places and Transportation).' }
        ]
    },
    'kelas-5': {
        'mapel-2': [
            { id: 'tp-k5-m2-1', deskripsi: 'Sejarah Pancasila.' },
			{ id: 'tp-k5-m2-2', deskripsi: 'Tokoh Perumus Pancasila.' },
			{ id: 'tp-k5-m2-3', deskripsi: 'Norma, Hak, dan Kewajiban.' },
			{ id: 'tp-k5-m2-4', deskripsi: 'Musyawarah dan Pengambilan Keputusan.' },
			{ id: 'tp-k5-m2-5', deskripsi: 'Bahasa sebagai Perekat Bangsa.' },
			{ id: 'tp-k5-m2-6', deskripsi: 'Keragaman Budaya Daerah.' },
			{ id: 'tp-k5-m2-7', deskripsi: 'Kota/Kabupaten dan Provinsi.' },
            { id: 'tp-k5-m2-8', deskripsi: 'Gotong Royong.' }
        ],
        'mapel-3': [
            { id: 'tp-k5-m3-1', deskripsi: 'Awalan, Akhiran, dan Imbuhan.' },
            { id: 'tp-k5-m3-2', deskripsi: 'Penggunaan Huruf Kapital.' },
			{ id: 'tp-k5-m3-3', deskripsi: 'Ejaan dan Bentuk Kata (katahubung, kata sifat, kata tanya).' },
			{ id: 'tp-k5-m3-4', deskripsi: 'Kalimat Perintah, Kalimat Majemuk, Kalimat langsung tidak langsung, Kalimat saran dan tanggapan.' },
			{ id: 'tp-k5-m3-5', deskripsi: 'Teknik Membaca Cepat (Skimming dan Scanning).' },
			{ id: 'tp-k5-m3-6', deskripsi: 'Perbedaan Opini dan Fakta.' },
			{ id: 'tp-k5-m3-7', deskripsi: 'Penulisan teks (eksplanasi, Eksposisi, Deskripsi).' },
            { id: 'tp-k5-m3-8', deskripsi: 'Penulisan Laporan Hasil Pengamatan.' }
        ],
        'mapel-4': [
            { id: 'tp-k5-m4-1', deskripsi: 'Bilangan Cacah Hingga 100.000.' },
			{ id: 'tp-k5-m4-2', deskripsi: 'Operasi Hitung Bilangan Cacah Hingga 100.000.' },
			{ id: 'tp-k5-m4-3', deskripsi: 'Bilangan Prima, KPK, dan FPB.' },
			{ id: 'tp-k5-m4-4', deskripsi: 'Bilangan Pecahan.' },
			{ id: 'tp-k5-m4-5', deskripsi: 'Operasi Aritmatika: Penjumlahan dan Pengurangan.' },
			{ id: 'tp-k5-m4-6', deskripsi: 'Operasi Aritmatika: Perkalian dan Pembagian.' },
			{ id: 'tp-k5-m4-7', deskripsi: 'Keliling dan Luas Bangun Datar.' },
            { id: 'tp-k5-m4-8', deskripsi: 'Pengurutan dan Pembandingan Data.' },
			{ id: 'tp-k5-m4-9', deskripsi: 'Penyajian Data dalam Bentuk Tabel dan Piktogram.' },
			{ id: 'tp-k5-m4-10', deskripsi: 'Peluang.' }
        ],
        'mapel-5': [
            { id: 'tp-k5-m5-1', deskripsi: 'Sistem Organ Tubuh dan Kesehatan.' },
			{ id: 'tp-k5-m5-2', deskripsi: 'Air, Ekosistem, dan Lingkungan.' },
			{ id: 'tp-k5-m5-3', deskripsi: 'Penghematan Energi dan Perubahan Iklim.' },
			{ id: 'tp-k5-m5-4', deskripsi: 'Letak dan Kondisi Geografis Indonesia.' },
			{ id: 'tp-k5-m5-5', deskripsi: 'Pengaruh Letak Geografis Indonesia pada Masyarakat.' },
			{ id: 'tp-k5-m5-6', deskripsi: 'Keragaman Budaya Nasional.' },
			{ id: 'tp-k5-m5-7', deskripsi: 'Produksi, Konsumsi, dan Distribusi.' }
        ],
        'mapel-8': [
            { id: 'tp-k5-m8-1', deskripsi: 'Vocabulary and Grammar (Food, Drinks, Price, and Shopping, Describing Quantity, Date and Months).' },
			{ id: 'tp-k5-m8-2', deskripsi: 'Listening (Conversation about Family and School, Conversation about Food, Drinks, and Health).' },
			{ id: 'tp-k5-m8-3', deskripsi: 'Reading (Reading Descriptive Texts, Reading Informational Texts, Reading Stories).' },
			{ id: 'tp-k5-m8-4', deskripsi: 'Writing (Writing Simple Sentences, Writing Short Descriptive Texts, Making Posters).' },
			{ id: 'tp-k5-m8-5', deskripsi: 'Speaking (Introducing Myself and Others, Asking and Giving Information , Asking for Permission).' }
        ],
        'mapel-9': [
            { id: 'tp-k5-m9-1', deskripsi: 'Menyanyikan lagu Sirih Kuning.' },
			{ id: 'tp-k5-m9-2', deskripsi: 'Memahami Gambang Kromong.' },
			{ id: 'tp-k5-m9-3', deskripsi: 'Monas.' },
			{ id: 'tp-k5-m9-4', deskripsi: 'Bir Pletok.' },
			{ id: 'tp-k5-m9-5', deskripsi: 'Tugu Jakarta.' },
			{ id: 'tp-k5-m9-6', deskripsi: 'Permainan Betawi (Bentengan, Tak Kadal Lobang).' },
			{ id: 'tp-k5-m9-7', deskripsi: 'Maen Pukul.' },
			{ id: 'tp-k5-m9-8', deskripsi: 'Transportasi Umum.' }
        ],
        'mapel-10': [
            { id: 'tp-k5-m10-1', deskripsi: 'Menerapkan pemecahan masalah dalam kehidupan sehari-hari.' },
			{ id: 'tp-k5-m10-2', deskripsi: 'Memahami konsep berpikir Komputasional.' },
			{ id: 'tp-k5-m10-3', deskripsi: 'Menuliskan urutan Instruksi Secara Logis.' },
			{ id: 'tp-k5-m10-4', deskripsi: 'Memahami Konsep Dasar Teknologi Digital.' },
			{ id: 'tp-k5-m10-5', deskripsi: 'Memahami Perangkat Keras dan Perangkat Lunak Komputer.' },
			{ id: 'tp-k5-m10-6', deskripsi: 'Memahami Konsep Dasar Kecerdasan Artifisial.' },
			{ id: 'tp-k5-m10-7', deskripsi: 'Memahami Perbedaan Komputer dan Manusia dalam Penginderaan.' },
			{ id: 'tp-k5-m10-8', deskripsi: 'Memahami Mesin Cerdas vs Mesin Non Cerdas.' },
			{ id: 'tp-k5-m10-9', deskripsi: 'Memahami Manfaat Kecerdasan Artifisial dalam Kehidupan Sehari-hari.' },
			{ id: 'tp-k5-m10-10', deskripsi: 'Menerapkan Konsep Klasifikasi dalam Kehidupan Sehari-hari.' }
        ]
    },
    'kelas-6': {
        'mapel-2': [
            { id: 'tp-k6-m2-1', deskripsi: 'Sejarah Pancasila.' },
			{ id: 'tp-k6-m2-2', deskripsi: 'Tokoh Perumus Pancasila.' },
			{ id: 'tp-k6-m2-3', deskripsi: 'Norma, Hak, dan Kewajiban.' },
			{ id: 'tp-k6-m2-4', deskripsi: 'Musyawarah dan Pengambilan Keputusan.' },
			{ id: 'tp-k6-m2-5', deskripsi: 'Bahasa sebagai Perekat Bangsa.' },
			{ id: 'tp-k6-m2-6', deskripsi: 'Keragaman Budaya Daerah.' },
			{ id: 'tp-k6-m2-7', deskripsi: 'Kota/Kabupaten dan Provinsi.' },
            { id: 'tp-k6-m2-8', deskripsi: 'Gotong Royong.' }
        ],
        'mapel-3': [
            { id: 'tp-k6-m3-1', deskripsi: 'Awalan, Akhiran, dan Imbuhan.' },
            { id: 'tp-k6-m3-2', deskripsi: 'Penggunaan Huruf Kapital.' },
			{ id: 'tp-k6-m3-3', deskripsi: 'Ejaan dan Bentuk Kata (katahubung, kata sifat, kata tanya).' },
			{ id: 'tp-k6-m3-4', deskripsi: 'Kalimat Perintah, Kalimat Majemuk, Kalimat langsung tidak langsung, Kalimat saran dan tanggapan.' },
			{ id: 'tp-k6-m3-5', deskripsi: 'Teknik Membaca Cepat (Skimming dan Scanning).' },
			{ id: 'tp-k6-m3-6', deskripsi: 'Perbedaan Opini dan Fakta.' },
			{ id: 'tp-k6-m3-7', deskripsi: 'Penulisan teks (eksplanasi, Eksposisi, Deskripsi).' },
            { id: 'tp-k6-m3-8', deskripsi: 'Penulisan Laporan Hasil Pengamatan.' }
        ],
        'mapel-4': [
            { id: 'tp-k6-m4-1', deskripsi: 'Bilangan Cacah Hingga 100.000.' },
			{ id: 'tp-k6-m4-2', deskripsi: 'Operasi Hitung Bilangan Cacah Hingga 100.000.' },
			{ id: 'tp-k6-m4-3', deskripsi: 'Bilangan Prima, KPK, dan FPB.' },
			{ id: 'tp-k6-m4-4', deskripsi: 'Bilangan Pecahan.' },
			{ id: 'tp-k6-m4-5', deskripsi: 'Operasi Aritmatika: Penjumlahan dan Pengurangan.' },
			{ id: 'tp-k6-m4-6', deskripsi: 'Operasi Aritmatika: Perkalian dan Pembagian.' },
			{ id: 'tp-k6-m4-7', deskripsi: 'Keliling dan Luas Bangun Datar.' },
            { id: 'tp-k6-m4-8', deskripsi: 'Pengurutan dan Pembandingan Data.' },
			{ id: 'tp-k6-m4-9', deskripsi: 'Penyajian Data dalam Bentuk Tabel dan Piktogram.' },
			{ id: 'tp-k6-m4-10', deskripsi: 'Peluang.' }
        ],
        'mapel-5': [
            { id: 'tp-k6-m5-1', deskripsi: 'Sistem Organ Tubuh dan Kesehatan.' },
			{ id: 'tp-k6-m5-2', deskripsi: 'Air, Ekosistem, dan Lingkungan.' },
			{ id: 'tp-k6-m5-3', deskripsi: 'Penghematan Energi dan Perubahan Iklim.' },
			{ id: 'tp-k6-m5-4', deskripsi: 'Letak dan Kondisi Geografis Indonesia.' },
			{ id: 'tp-k6-m5-5', deskripsi: 'Pengaruh Letak Geografis Indonesia pada Masyarakat.' },
			{ id: 'tp-k6-m5-6', deskripsi: 'Keragaman Budaya Nasional.' },
			{ id: 'tp-k6-m5-7', deskripsi: 'Produksi, Konsumsi, dan Distribusi.' }
        ],
        'mapel-8': [
            { id: 'tp-k6-m8-1', deskripsi: 'Vocabulary and Grammar (Food, Drinks, Price, and Shopping, Describing Quantity, Date and Months).' },
			{ id: 'tp-k6-m8-2', deskripsi: 'Listening (Conversation about Family and School, Conversation about Food, Drinks, and Health).' },
			{ id: 'tp-k6-m8-3', deskripsi: 'Reading (Reading Descriptive Texts, Reading Informational Texts, Reading Stories).' },
			{ id: 'tp-k6-m8-4', deskripsi: 'Writing (Writing Simple Sentences, Writing Short Descriptive Texts, Making Posters).' },
			{ id: 'tp-k6-m8-5', deskripsi: 'Speaking (Introducing Myself and Others, Asking and Giving Information , Asking for Permission).' }
        ]
    }
};

const DEFAULT_PREDIKAT = [
    { dari: 90, sampai: 100, predikat: 'Sangat Baik' },
    { dari: 71, sampai: 89, predikat: 'Baik' },
    { dari: 61, sampai: 70, predikat: 'Cukup' },
    { dari: 0, sampai: 60, predikat: 'Perlu Peningkatan' }
];

const getPredikatForNilai = (mapelId, nilai, dataRapor) => {
    if (typeof nilai !== 'number' || isNaN(nilai)) return '';
    const rentangPredikat = (dataRapor.predikat && dataRapor.predikat[mapelId]) ? dataRapor.predikat[mapelId] : DEFAULT_PREDIKAT;
    for (const rentang of rentangPredikat) {
        if (nilai >= rentang.dari && nilai <= rentang.sampai) { return rentang.predikat; }
    }
    return '';
};

const getDefaultData = () => ({
    'infoDasar': {
        'namaSekolah': 'SDN Lubang Buaya 01',
        'logoSekolah': '',
        'npsn': '123456',
        'jenjang': 'Sekolah Dasar',
        'alamat': 'Jl. Yusufiyah No. 50, Lubang Buaya',
        'desaKelurahan': 'Lubang Buaya',
        'kecamatan': 'Cipayung',
        'kabupatenKota': 'Jakarta Timur',
        'provinsi': 'DKI Jakarta',
        'website': 'www.bangbin.id',
        'email': 'bangbin@edu.jakarta.go.id',
        'telpon': '',
        'kepalaSekolah': 'Rizki Arlini, M.Pd',
        'nipKepsek': '196508171990031005',
        'namaGuru': 'Bintang A. Permana',
        'nipGuru': '081310051985',
        'whatsappGuru': '6281310051985',
        'kelas': 'V A',
        'fase': 'C',
        'semester': '1',
        'tahunAjaran': '2025/2026',
        'tanggalRaporDepan': '',
        'tanggalRaporNilai': '',
        'kelasAktif': 'kelas-5'
    },
    'dataSiswa': [
        { 'id': 'siswa-1', 'nama': 'Dhoy Edu', 'nis': '12345', 'nisn': '0051234567', 'kelamin': 'Laki-laki', 'agama': 'Islam', 'ttl': 'Jakarta, 01-01-2015' },
        { 'id': 'siswa-2', 'nama': 'Rizal Mahardika', 'nis': '12346', 'nisn': '0051234568', 'kelamin': 'Laki-laki', 'agama': 'Islam', 'ttl': 'Bandung, 02-02-2015' },
        { 'id': 'siswa-3', 'nama': 'Bintang Adhi Permana', 'nis': '12347', 'nisn': '0051234569', 'kelamin': 'Laki-laki', 'agama': 'Protestan', 'ttl': 'Surabaya, 03-03-2015' },
        { 'id': 'siswa-4', 'nama': 'Ronal Stefanus Siregar', 'nis': '12348', 'nisn': '0051234570', 'kelamin': 'Laki-laki', 'agama': 'Katholik', 'ttl': 'Medan, 04-04-2015' },
        { 'id': 'siswa-5', 'nama': 'I Wayan Yogi', 'nis': '12349', 'nisn': '0051234571', 'kelamin': 'Laki-laki', 'agama': 'Hindu', 'ttl': 'Denpasar, 05-05-2015' },
        { 'id': 'siswa-6', 'nama': 'Edi Brata', 'nis': '12351', 'nisn': '0051234572', 'kelamin': 'Laki-laki', 'agama': 'Budha', 'ttl': 'Semarang, 06-06-2015' },
        { 'id': 'siswa-7', 'nama': 'Yoga Adi Pratama', 'nis': '12352', 'nisn': '0051234573', 'kelamin': 'Laki-laki', 'agama': 'Konghucu', 'ttl': 'Bogor, 06-06-2015' },
        { 'id': 'siswa-8', 'nama': 'Didik Rahmadi', 'nis': '12353', 'nisn': '0051234574', 'kelamin': 'Perempuan', 'agama': 'Budha', 'ttl': 'Pandeglang, 06-06-2015' },
        { 'id': 'siswa-9', 'nama': 'Muslim Mackbook', 'nis': '12354', 'nisn': '0051234575', 'kelamin': 'Laki-laki', 'agama': 'Konghucu', 'ttl': 'Fakfak, 07-07-2015' },
        { 'id': 'siswa-10', 'nama': 'Ika Nirmala', 'nis': '12355', 'nisn': '0051234576', 'kelamin': 'Laki-laki', 'agama': 'Protestan', 'ttl': 'Nabire, 06-06-2015' }
    ],

    mataPelajaran: [
        { id: 'mapel-agama-1', nama: 'Pendidikan Agama Islam dan Budi Pekerti', singkat: 'PAI', agama: 'Islam' },
		{ id: 'mapel-agama-2', nama: 'Pendidikan Agama Protestan dan Budi Pekerti', singkat: 'PAP', agama: 'Protestan' },
		{ id: 'mapel-agama-3', nama: 'Pendidikan Agama Katholik dan Budi Pekerti', singkat: 'PAK', agama: 'Katholik' },
		{ id: 'mapel-agama-4', nama: 'Pendidikan Agama Hindu dan Budi Pekerti', singkat: 'PAH', agama: 'Hindu' },
		{ id: 'mapel-agama-5', nama: 'Pendidikan Agama Budha dan Budi Pekerti', singkat: 'PAB', agama: 'Budha' },
		{ id: 'mapel-agama-6', nama: 'Pendidikan Agama Konghucu dan Budi Pekerti', singkat: 'PKong', agama: 'Konghucu' },
        { id: 'mapel-2', nama: 'Pendidikan Pancasila', singkat: 'PP', agama: null },
        { id: 'mapel-3', nama: 'Bahasa Indonesia', singkat: 'BI', agama: null },
        { id: 'mapel-4', nama: 'Matematika', singkat: 'MTK', agama: null },
        { id: 'mapel-5', nama: 'Ilmu Pengetahuan Alam dan Sosial', singkat: 'IPAS', agama: null },
        { id: 'mapel-6', nama: 'Seni dan Budaya', singkat: 'SB', agama: null },
        { id: 'mapel-7', nama: 'Pendidikan Jasmani Olahraga dan Kesehatan', singkat: 'PJOK', agama: null },
        { id: 'mapel-8', nama: 'Bahasa Inggris', singkat: 'BIng', agama: null },
		{ id: 'mapel-9', nama: 'Pendidikan Lingkungan dan Budaya Jakarta', singkat: 'PLBJ', agama: null },
		{ id: 'mapel-10', nama: 'Koding dan Kecerdasan Artifisial', singkat: 'KKA', agama: null },
		{ id: 'mapel-11', nama: 'Mulok 3', singkat: 'M3', agama: null }
    ],

    ekstrakurikuler: [
        { id: 'eskul-1', nama: 'Pramuka' }, { id: 'eskul-2', nama: 'Seni Tari' }, { id: 'eskul-3', nama: 'Mancing' },
        { id: 'eskul-4', nama: 'Gaming' }, { id: 'eskul-5', nama: 'Touring' }, { id: 'eskul-6', nama: 'Turu' },
    ],
    kokurikuler: [
        { id: 'koku-1', nama: 'Senam Sehat' }, { id: 'koku-2', nama: 'Peduli Lingkungan' },
        { id: 'koku-3', nama: 'Rekayasa Teknologi' }
    ],
    dimensiKokurikuler: {
        iman: { nama: "Keimanan dan Ketakwaan terhadap Tuhan YME", tujuan: ["Menunjukkan keyakinan terhadap Tuhan YME", "Menghayati nilai-nilai akhlak mulia", "Menjaga hubungan harmonis", "Menghargai dan merawat lingkungan", "Mengembangkan sikap syukur dan sabar", "Menerapkan nilai-nilai keagamaan", "Berperilaku jujur, adil, dan bertanggung jawab"]},
        warga: { nama: "Kewargaan", tujuan: ["Menunjukkan rasa bangga terhadap identitas bangsa", "Menghargai keberagaman", "Menaati hukum dan norma", "Berpartisipasi menjaga persatuan", "Menerapkan prinsip hidup berkelanjutan", "Berkontribusi menjaga perdamaian", "Mengembangkan kesadaran hak dan kewajiban"]},
        kritis: { nama: "Penalaran Kritis", tujuan: ["Mengembangkan rasa ingin tahu", "Menerapkan berpikir logis dan analitis", "Menganalisis informasi secara kritis", "Membangun argumen yang logis", "Memanfaatkan literasi dan numerasi", "Mengevaluasi berbagai solusi", "Mengidentifikasi bias dan kesalahan logika"]},
        kreatif: { nama: "Kreativitas", tujuan: ["Menghasilkan gagasan orisinal", "Mengembangkan produk inovatif", "Menerapkan berpikir divergen", "Memadukan berbagai disiplin ilmu", "Mengekspresikan ide", "Beradaptasi dengan perubahan", "Menerima umpan balik"]},
        kolaborasi: { nama: "Kolaborasi", tujuan: ["Menunjukkan sikap peduli dan empati", "Bekerja sama dalam tim", "Berkomunikasi efektif dalam kelompok", "Membangun hubungan positif", "Berbagi sumber daya dan pengetahuan", "Menyelesaikan konflik secara konstruktif", "Berpartisipasi dalam kegiatan sosial"]},
        mandiri: { nama: "Kemandirian", tujuan: ["Bertanggung jawab atas tugas", "Mengambil inisiatif", "Beradaptasi dengan tantangan", "Mengelola waktu dan sumber daya", "Mengembangkan disiplin diri", "Meningkatkan problem-solving mandiri", "Membangun motivasi intrinsik"]},
        sehat: { nama: "Kesehatan", tujuan: ["Menerapkan pola hidup bersih dan sehat", "Memahami pentingnya kebugaran jasmani", "Mengenali tanda-tanda gangguan kesehatan", "Menjaga keseimbangan fisik dan mental", "Menghindari perilaku berisiko", "Berkontribusi menjaga kebersihan lingkungan", "Mengembangkan kebiasaan makan bergizi"]},
        komunikasi: { nama: "Komunikasi", tujuan: ["Menyimak dengan aktif", "Membaca secara kritis", "Berbicara dengan jelas dan santun", "Menulis dengan struktur yang baik", "Menggunakan media digital bertanggung jawab", "Menyesuaikan gaya komunikasi", "Menerapkan etika komunikasi"]}
    },

    'nilai': {},
    'tujuanPembelajaran': {}, 
    'tujuanKokurikuler': {}, 
    'nilaiKokurikuler': {},
    'deskripsiKokurikuler': {},
    'predikat': {},
	'pembobotan': {},
    'predikatKokurikuler': {},
    'pelengkap': { 'absensi': {}, 'catatanWaliKelas': {}, 'kesehatan': {}, 'prestasi': [], 'kokurikuler': {}, 'ekstrakurikuler': {}, 'kenaikanKelas': {} }
});

function escapeHtml(value) {
    return String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

function normalisasiData(tersimpan) {
    const awal = getDefaultData();
    const infoDasar = { ...awal.infoDasar, ...tersimpan?.infoDasar };
    delete infoDasar.passwordSekolah; // Abaikan kredensial dari cadangan 6.1.
    infoDasar.semester = String(infoDasar.semester || '1');
    return {
        ...awal,
        ...tersimpan,
        infoDasar,
        pelengkap: { ...awal.pelengkap, ...tersimpan?.pelengkap }
    };
}

const loadData = async () => {
    const db = await initDB();
    try {
        const tersimpan = await new Promise((resolve, reject) => {
            const request = db.transaction(STORE_NAME).objectStore(STORE_NAME).get(STORAGE_KEY);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
        return normalisasiData(tersimpan);
    } finally {
        db.close();
    }
};

// Semua perubahan dibaca dan ditulis dalam satu transaksi untuk pengaturan sekolah.
async function tulisData(operation) {
    let db;
    try {
        db = await initDB();
        await new Promise((resolve, reject) => {
            const tx = db.transaction(STORE_NAME, 'readwrite');
            tx.oncomplete = resolve;
            tx.onabort = () => reject(tx.error || new Error('Transaksi dibatalkan.'));
            operation(tx.objectStore(STORE_NAME));
        });
    } catch (error) {
        showModal({ title: 'Gagal menyimpan', message: 'Periksa izin atau ruang penyimpanan browser, lalu coba lagi.', type: 'error' });
        throw error;
    } finally {
        db?.close();
    }
}

const saveData = data => tulisData(store => store.put(normalisasiData(data), STORAGE_KEY));

function updateInfoDasar(perubahan) {
    return tulisData(store => {
        const request = store.get(STORAGE_KEY);
        request.onsuccess = () => {
            const data = normalisasiData(request.result);
            Object.assign(data.infoDasar, perubahan);
            store.put(data, STORAGE_KEY);
        };
    });
}

function kelasTingkatAkhir(info) {
    return ['kelas-6', 'kelas-9', 'kelas-12'].includes(info.kelasAktif);
}

const backupData = async () => {
    const dataToBackup = await loadData();
    const dataString = JSON.stringify(dataToBackup, null, 2);
    const blob = new Blob([dataString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    const tahunAjaran = (dataToBackup.infoDasar.tahunAjaran || 'Tahun').replace(/[\/\\?%*:|"<>]/g, '-');
    const timestamp = new Date().toISOString().slice(0, 10);

    link.href = url;
    link.download = `backup_rapor_${tahunAjaran}_${timestamp}.json`;
    link.click();

    URL.revokeObjectURL(url);
    await showModal({
        title: 'Backup Berhasil',
        message: 'Data Anda telah berhasil diunduh.',
        type: 'success'
    });
};

const restoreData = async (event) => {
    const inputElement = event.target;
    const file = inputElement.files[0];
    if (!file) return;

    const isConfirmed = await showModal({
        title: 'Konfirmasi Restore',
        message: 'Yakin ingin me-restore data? <b>Semua data yang ada akan ditimpa.</b>',
        type: 'confirm',
        confirmText: 'Ya, Restore',
        showCancelButton: true
    });

    if (!isConfirmed) {
        inputElement.value = '';
        return;
    }

    const reader = new FileReader();
    reader.onload = async (e) => {
        try {
            const data = JSON.parse(e.target.result);
            if (data && data.infoDasar && Array.isArray(data.dataSiswa)) {
                await saveData(data);
                await showModal({
                    title: 'Restore Berhasil',
                    message: 'Data berhasil di-restore! Halaman akan dimuat ulang.',
                    type: 'success',
                    confirmText: 'Muat Ulang'
                });
                location.reload();
            } else {
                await showModal({ title: 'Error', message: 'Format file backup tidak valid!', type: 'error' });
            }
        } catch (error) {
            await showModal({ title: 'Error Membaca File', message: 'Terjadi kesalahan: ' + error.message, type: 'error' });
        } finally {
            inputElement.value = '';
        }
    };
    reader.readAsText(file);
};

const resetAllData = async () => {
    const isConfirmed = await showModal({
        title: 'Konfirmasi Reset',
        message: 'Anda akan menghapus <b>SEMUA</b> data. Pastikan Anda sudah backup.<br><br>Yakin?',
        type: 'error',
        confirmText: 'Ya, Hapus Semua',
        showCancelButton: true
    });

    if (isConfirmed) {
        try {
            await tulisData(store => store.delete(STORAGE_KEY));
            await showModal({
                title: 'Reset Berhasil',
                message: 'Semua data telah dihapus. Aplikasi akan dimulai ulang.',
                type: 'success',
                confirmText: 'Mulai Ulang'
            });
            location.reload();
        } catch (e) {
            await showModal({ title: 'Error', message: 'Gagal mereset data.', type: 'error' });
        }
    }
};

const setupGlobalButtons = () => {
    const backupButton = document.getElementById('backupButton');
    if (backupButton) {
        backupButton.addEventListener('click', backupData);
    }

    const restoreInput = document.getElementById('restoreFile');
    if (restoreInput) {
        restoreInput.addEventListener('change', restoreData); 
    }

    const resetButton = document.getElementById('resetButton');
    if (resetButton) {
        resetButton.addEventListener('click', resetAllData);
    }
};

document.addEventListener('DOMContentLoaded', setupGlobalButtons);