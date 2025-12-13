export { };

declare global {
    interface Window {
        electronAPI?: {
            pdf?: {
                selectFiles: (options: { filters: { name: string; extensions: string[] }[]; allowMultiSelection?: boolean }) => Promise<string[]>;
                merge: (files: string[]) => Promise<{ success: boolean; filePath?: string; error?: string }>;
                imagesToPdf: (files: string[]) => Promise<{ success: boolean; filePath?: string; error?: string }>;
                wordToPdf: (file: string) => Promise<{ success: boolean; filePath?: string; error?: string }>;
                pdfToWord: (file: string) => Promise<{ success: boolean; filePath?: string; error?: string }>;
                excelToPdf: (file: string) => Promise<{ success: boolean; filePath?: string; error?: string }>;
                pdfToExcel: (file: string) => Promise<{ success: boolean; filePath?: string; error?: string }>;
                extractPdf: (file: string) => Promise<{ success: boolean; filePath?: string; error?: string }>;
                pdfToImages: (options: { filepath: string; format?: string }) => Promise<{ success: boolean; filePath?: string; error?: string }>;
                signPdf: (options: { pdfPath: string; imagePath: string; options?: { x: number; y: number; widthRatio: number } }) => Promise<{ success: boolean; filePath?: string; error?: string }>;
                readDataUrl: (filepath: string) => Promise<string | null>;
                fillPdfForm: (file: string) => Promise<{ success: boolean; filePath?: string; error?: string }>;
                pptToPdf: (file: string) => Promise<{ success: boolean; filePath?: string; error?: string }>;
                saveTempFile: (data: { name: string; data: ArrayBuffer }) => Promise<{ success: boolean; path?: string; error?: string }>;
            };
            youtube?: {
                getInfo: (url: string) => Promise<any>;
                download: (options: { url: string; formatId: string; title: string }) => Promise<any>;
                checkYtDlp: () => Promise<{ available: boolean; version?: string; error?: string }>;
                onProgress: (callback: (data: { progress: number }) => void) => void;
                removeProgressListener: () => void;
            };
            jdownloader?: {
                addLinks: (options: { urls: string[] | string; packageName?: string }) => Promise<{ success: boolean; error?: string }>;
            };
            platform?: string;
            isElectron?: boolean;
        };
    }
}
