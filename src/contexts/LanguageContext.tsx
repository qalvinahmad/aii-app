'use client';

import React, { createContext, useContext, useSyncExternalStore, ReactNode } from 'react';

type Language = 'en' | 'id';

interface LanguageContextType {
    language: Language;
    setLanguage: (lang: Language) => void;
    t: (key: string) => string;
}

const translations: Record<Language, Record<string, string>> = {
    en: {
        'Youtube Downloader': 'Youtube Downloader',
        'PDF Converter': 'PDF Converter',
        'Image Tools': 'Image Tools',
        'About Me': 'About Me',
        'Hey, Guest': 'Hey, Guest',
        'Log out': 'Log out',
        'Type here...': 'Type here...',
        'Search...': 'Search...',
        // YouTube Downloader
        'youtube.title': 'YouTube Downloader',
        'youtube.description': 'Download YouTube videos in best quality with audio',
        'youtube.singleVideo': 'Single Video',
        'youtube.batchDownload': 'Batch Download',
        'youtube.urlLabel': 'YouTube URL',
        'youtube.urlPlaceholder': 'Paste YouTube link here...',
        'youtube.search': 'Search',
        'youtube.sendToJD': 'Send to JDownloader 2',
        'youtube.selectFormat': 'Select Format',
        'youtube.video': 'Video',
        'youtube.audio': 'Audio',
        'youtube.download': 'Download',
        'youtube.downloadAll': 'Download All',
        'youtube.clearAll': 'Clear All',
        'youtube.batchLinks': 'Batch Links (One per line)',
        'youtube.batchPlaceholder': 'Paste multiple YouTube links here...',
        'youtube.addToQueue': 'Add to Queue',
        'youtube.queue': 'Download Queue',
        'youtube.waiting': 'Waiting',
        'youtube.downloading': 'Downloading...',
        'youtube.completed': 'Completed',
        'youtube.finishing': 'Finishing...',
        'youtube.directDownload': 'Direct Download',
        // PDF Converter
        'pdf.title': 'Most Popular PDF Tools',
        'pdf.description': 'Manage your PDF files efficiently with our comprehensive suite of tools.',
        'pdf.desktopOnly': 'This feature only works in the desktop application.',
        'pdf.pdfToWord': 'PDF to Word',
        'pdf.pdfToWordDesc': 'Convert your PDF file to editable DOC or DOCX document.',
        'pdf.pdfToExcel': 'PDF to Excel',
        'pdf.pdfToExcelDesc': 'Edit the tables inside your file by converting it into an Excel spreadsheet.',
        'pdf.pdfToPpt': 'PDF to PowerPoint',
        'pdf.pdfToPptDesc': 'Transform PDF to editable PPT and PPTX presentations.',
        'pdf.pdfToImages': 'PDF to Images',
        'pdf.pdfToImagesDesc': 'Convert and extract each page of your PDF file into different images.',
        'pdf.pdfToPng': 'PDF to PNG',
        'pdf.pdfToPngDesc': 'Extract each page of your PDF to & convert them to PNG.',
        'pdf.extractPdf': 'Extract PDF',
        'pdf.extractPdfDesc': 'Split your PDF and extract only the PDF pages that you want.',
        'pdf.wordToPdf': 'Word to PDF',
        'pdf.wordToPdfDesc': 'Convert Word DOC and DOCX formats to PDF files.',
        'pdf.excelToPdf': 'Excel to PDF',
        'pdf.excelToPdfDesc': 'Convert Excel spreadsheet to PDF & make them easier to read & share.',
        'pdf.pptToPdf': 'PowerPoint to PDF',
        'pdf.pptToPdfDesc': 'Convert PowerPoint slideshows to PDF format for easy sharing.',
        'pdf.imagesToPdf': 'Images to PDF',
        'pdf.imagesToPdfDesc': 'Convert JPG, PNG, BMP & many more image formats to PDF.',
        'pdf.jpgToPdf': 'JPG to PDF',
        'pdf.jpgToPdfDesc': 'Convert JPEG and JPG images to PDF files in a few seconds.',
        'pdf.pngToPdf': 'PNG to PDF',
        'pdf.pngToPdfDesc': 'Turn your PNG images into readable PDF files.',
        'pdf.bmpToPdf': 'BMP to PDF',
        'pdf.bmpToPdfDesc': 'Convert easily your Bitmap images to PDF documents.',
        'pdf.mergePdfs': 'Merge PDFs',
        'pdf.mergePdfsDesc': 'Merge several PDF files into one single document with our PDF merger.',
        // Image Tools
        'image.title': 'Image Tools',
        'image.simpleConverter': 'Simple Converter',
        'image.mobileGenerator': 'Mobile Icon Generator',
        'image.settings': 'Settings',
        'image.format': 'Format',
        'image.width': 'Width',
        'image.height': 'Height',
        'image.keepAspectRatio': 'Keep Aspect Ratio',
        'image.convertNow': 'Convert Now',
        'image.dropImageHere': 'Drop image here',
        'image.supportedFormats': 'JPG, PNG, WEBP, BMP',
        'image.remove': 'Remove',
        'image.uploadMasterIcon': 'Upload Master Icon',
        'image.uploadDesc': 'Recommended: 1024x1024px PNG/SVG. We will generate all Android & iOS sizes.',
        'image.configuration': 'Configuration',
        'image.background': 'Background',
        'image.transparent': 'Transparent',
        'image.outputsIncluded': 'Outputs Included:',
        'image.outputsDesc': '• All iOS App Icon sizes (iPhone/iPad/AppStore)\n• Android Launcher (Legacy + Adaptive)\n• Play Store Assets (Icon, Feature Graphic)\n• Universal Source',
        'image.generateAppBundle': 'Generate App Bundle',
        'image.changeImage': 'Change Image',
        'image.lowResolution': 'Low Resolution',
        'image.lowResolutionDesc': 'For best results, upload an image at least 1024x1024px.',
        'image.success': 'Success',
        'image.iconsGenerated': 'Icons Generated!',
        'image.generationFailed': 'Generation Failed',
    },
    id: {
        'Youtube Downloader': 'Pengunduh Youtube',
        'PDF Converter': 'Konverter PDF',
        'Image Tools': 'Alat Gambar',
        'About Me': 'Tentang Saya',
        'Hey, Guest': 'Hai, Tamu',
        'Log out': 'Keluar',
        'Type here...': 'Ketik di sini...',
        'Search...': 'Cari...',
        // YouTube Downloader
        'youtube.title': 'Pengunduh YouTube',
        'youtube.description': 'Unduh video YouTube dengan kualitas terbaik dengan audio',
        'youtube.singleVideo': 'Video Tunggal',
        'youtube.batchDownload': 'Unduhan Massal',
        'youtube.urlLabel': 'URL YouTube',
        'youtube.urlPlaceholder': 'Tempel link YouTube di sini...',
        'youtube.search': 'Cari',
        'youtube.sendToJD': 'Kirim ke JDownloader 2',
        'youtube.selectFormat': 'Pilih Format',
        'youtube.video': 'Video',
        'youtube.audio': 'Audio',
        'youtube.download': 'Unduh',
        'youtube.downloadAll': 'Unduh Semua',
        'youtube.clearAll': 'Hapus Semua',
        'youtube.batchLinks': 'Link Massal (Satu per baris)',
        'youtube.batchPlaceholder': 'Tempel beberapa link YouTube di sini...',
        'youtube.addToQueue': 'Tambah ke Antrian',
        'youtube.queue': 'Antrian Unduhan',
        'youtube.waiting': 'Menunggu',
        'youtube.downloading': 'Mengunduh...',
        'youtube.completed': 'Selesai',
        'youtube.finishing': 'Menyelesaikan...',
        'youtube.directDownload': 'Unduh Langsung',
        // PDF Converter
        'pdf.title': 'Alat PDF Terpopuler',
        'pdf.description': 'Kelola file PDF Anda dengan efisien menggunakan rangkaian alat lengkap kami.',
        'pdf.desktopOnly': 'Fitur ini hanya berfungsi di aplikasi desktop.',
        'pdf.pdfToWord': 'PDF ke Word',
        'pdf.pdfToWordDesc': 'Konversi file PDF Anda menjadi dokumen DOC atau DOCX yang dapat diedit.',
        'pdf.pdfToExcel': 'PDF ke Excel',
        'pdf.pdfToExcelDesc': 'Edit tabel di dalam file Anda dengan mengonversinya menjadi spreadsheet Excel.',
        'pdf.pdfToPpt': 'PDF ke PowerPoint',
        'pdf.pdfToPptDesc': 'Ubah PDF menjadi presentasi PPT dan PPTX yang dapat diedit.',
        'pdf.pdfToImages': 'PDF ke Gambar',
        'pdf.pdfToImagesDesc': 'Konversi dan ekstrak setiap halaman file PDF Anda menjadi gambar berbeda.',
        'pdf.pdfToPng': 'PDF ke PNG',
        'pdf.pdfToPngDesc': 'Ekstrak setiap halaman PDF Anda dan konversikan ke PNG.',
        'pdf.extractPdf': 'Ekstrak PDF',
        'pdf.extractPdfDesc': 'Pisahkan PDF Anda dan ekstrak hanya halaman yang Anda inginkan.',
        'pdf.wordToPdf': 'Word ke PDF',
        'pdf.wordToPdfDesc': 'Konversi format Word DOC dan DOCX ke file PDF.',
        'pdf.excelToPdf': 'Excel ke PDF',
        'pdf.excelToPdfDesc': 'Konversi spreadsheet Excel ke PDF agar lebih mudah dibaca dan dibagikan.',
        'pdf.pptToPdf': 'PowerPoint ke PDF',
        'pdf.pptToPdfDesc': 'Konversi slideshow PowerPoint ke format PDF untuk dibagikan dengan mudah.',
        'pdf.imagesToPdf': 'Gambar ke PDF',
        'pdf.imagesToPdfDesc': 'Konversi JPG, PNG, BMP dan banyak format gambar lainnya ke PDF.',
        'pdf.jpgToPdf': 'JPG ke PDF',
        'pdf.jpgToPdfDesc': 'Konversi gambar JPEG dan JPG ke file PDF dalam hitungan detik.',
        'pdf.pngToPdf': 'PNG ke PDF',
        'pdf.pngToPdfDesc': 'Ubah gambar PNG Anda menjadi file PDF yang dapat dibaca.',
        'pdf.bmpToPdf': 'BMP ke PDF',
        'pdf.bmpToPdfDesc': 'Konversi gambar Bitmap Anda ke dokumen PDF dengan mudah.',
        'pdf.mergePdfs': 'Gabung PDF',
        'pdf.mergePdfsDesc': 'Gabungkan beberapa file PDF menjadi satu dokumen dengan penggabung PDF kami.',
        // Image Tools
        'image.title': 'Alat Gambar',
        'image.simpleConverter': 'Konverter Gambar',
        'image.mobileGenerator': 'Generator Ikon Mobile',
        'image.settings': 'Pengaturan',
        'image.format': 'Format',
        'image.width': 'Lebar',
        'image.height': 'Tinggi',
        'image.keepAspectRatio': 'Pertahankan Rasio Aspek',
        'image.convertNow': 'Konversi Sekarang',
        'image.dropImageHere': 'Letakkan gambar di sini',
        'image.supportedFormats': 'JPG, PNG, WEBP, BMP',
        'image.remove': 'Hapus',
        'image.uploadMasterIcon': 'Unggah Ikon Utama',
        'image.uploadDesc': 'Disarankan: 1024x1024px PNG/SVG. Kami akan menghasilkan semua ukuran Android & iOS.',
        'image.configuration': 'Konfigurasi',
        'image.background': 'Latar Belakang',
        'image.transparent': 'Transparan',
        'image.outputsIncluded': 'Output yang Disertakan:',
        'image.outputsDesc': '• Semua ukuran Ikon Aplikasi iOS (iPhone/iPad/AppStore)\n• Android Launcher (Legacy + Adaptif)\n• Aset Play Store (Ikon, Grafis Fitur)\n• Sumber Universal',
        'image.generateAppBundle': 'Hasilkan Paket Aplikasi',
        'image.changeImage': 'Ganti Gambar',
        'image.lowResolution': 'Resolusi Rendah',
        'image.lowResolutionDesc': 'Untuk hasil terbaik, unggah gambar minimal 1024x1024px.',
        'image.success': 'Berhasil',
        'image.iconsGenerated': 'Ikon Berhasil Dibuat!',
        'image.generationFailed': 'Pembuatan Gagal',
    },
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

const LANGUAGE_EVENT = 'aii-language-change';

function readStoredLanguage(): Language {
    return localStorage.getItem('language') === 'id' ? 'id' : 'en';
}

function subscribeLanguage(onChange: () => void) {
    window.addEventListener('storage', onChange);
    window.addEventListener(LANGUAGE_EVENT, onChange);
    return () => {
        window.removeEventListener('storage', onChange);
        window.removeEventListener(LANGUAGE_EVENT, onChange);
    };
}

export function LanguageProvider({ children }: { children: ReactNode }) {
    const language = useSyncExternalStore(subscribeLanguage, readStoredLanguage, () => 'en' as Language);

    const handleSetLanguage = (lang: Language) => {
        localStorage.setItem('language', lang);
        window.dispatchEvent(new Event(LANGUAGE_EVENT));
    };

    const t = (key: string): string => {
        return translations[language][key] || key;
    };

    return (
        <LanguageContext.Provider value={{ language, setLanguage: handleSetLanguage, t }}>
            {children}
        </LanguageContext.Provider>
    );
}

export function useLanguage() {
    const context = useContext(LanguageContext);
    if (context === undefined) {
        throw new Error('useLanguage must be used within a LanguageProvider');
    }
    return context;
}
