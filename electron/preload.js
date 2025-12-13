const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
    // YouTube downloader methods
    youtube: {
        getInfo: (url) => ipcRenderer.invoke('youtube:getInfo', url),
        download: (options) => ipcRenderer.invoke('youtube:download', options),
        checkYtDlp: () => ipcRenderer.invoke('youtube:checkYtDlp'),
        onProgress: (callback) => {
            ipcRenderer.on('youtube:progress', (event, data) => callback(data));
        },
        removeProgressListener: () => {
            ipcRenderer.removeAllListeners('youtube:progress');
        }
    },
    jdownloader: {
        addLinks: (options) => ipcRenderer.invoke('jdownloader:addLinks', options)
    },

    // PDF Converter methods
    pdf: {
        selectFiles: (options) => ipcRenderer.invoke('pdf:selectFiles', options),
        merge: (files) => ipcRenderer.invoke('pdf:merge', files),
        imagesToPdf: (files) => ipcRenderer.invoke('pdf:imagesToPdf', files),
        wordToPdf: (file) => ipcRenderer.invoke('pdf:wordToPdf', file),
        pdfToWord: (file) => ipcRenderer.invoke('pdf:pdfToWord', file),
        excelToPdf: (file) => ipcRenderer.invoke('pdf:excelToPdf', file),
        pdfToExcel: (file) => ipcRenderer.invoke('pdf:pdfToExcel', file),
        extractPdf: (file) => ipcRenderer.invoke('pdf:extractPdf', file),
        pdfToImages: (options) => ipcRenderer.invoke('pdf:pdfToImages', options),
        signPdf: (options) => ipcRenderer.invoke('pdf:signPdf', options),
        readDataUrl: (filepath) => ipcRenderer.invoke('pdf:readDataUrl', filepath),
        fillPdfForm: (file) => ipcRenderer.invoke('pdf:fillPdfForm', file),
        pptToPdf: (file) => ipcRenderer.invoke('pdf:pptToPdf', file),
        saveTempFile: (data) => ipcRenderer.invoke('pdf:saveTempFile', data),
    },

    // Platform info
    platform: process.platform,
    exitApp: () => ipcRenderer.invoke('app:exit'),

    // Check if running in Electron
    isElectron: true
});
