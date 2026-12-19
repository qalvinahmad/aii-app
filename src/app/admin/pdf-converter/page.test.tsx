import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import PdfConverter from './page';
import { ChakraProvider } from '@chakra-ui/react';
import '@testing-library/jest-dom';
import { LanguageProvider } from 'contexts/LanguageContext';

// Setup Mocks
const mockElectronAPI = {
    pdf: {
        selectFiles: jest.fn(),
        merge: jest.fn(),
        imagesToPdf: jest.fn(),
        wordToPdf: jest.fn(),
        pdfToWord: jest.fn(),
        excelToPdf: jest.fn(),
        pdfToExcel: jest.fn(),
        extractPdf: jest.fn(),
        pdfToImages: jest.fn(),
        signPdf: jest.fn(),
        fillPdfForm: jest.fn(),
        pptToPdf: jest.fn(),
        saveTempFile: jest.fn(),
        readDataUrl: jest.fn(),
    },
    isElectron: true,
};

// Mock ScrollIntoView (used by Chakra Modal sometimes)
window.HTMLElement.prototype.scrollIntoView = function () { };

// Mock Dropzone to trigger onDrop
jest.mock('react-dropzone', () => ({
    useDropzone: ({ onDrop }: any) => {
        return {
            getRootProps: jest.fn(() => ({})),
            getInputProps: jest.fn(() => ({})),
            isDragActive: false,
            // Helper to simulate drop for tests
            // Not standard, but useful if we export a trigger.
            // For integration test, it's harder to simulate drop properly without library support.
            // We will rely on "Add File" buttons which we implemented as alternatives.
        }
    }
}));


beforeAll(() => {
    window.electronAPI = mockElectronAPI;
    window.alert = jest.fn();
    window.confirm = jest.fn(() => true);
});

afterEach(() => {
    jest.clearAllMocks();
});

const renderComponent = () => {
    return render(
        <ChakraProvider>
            <LanguageProvider>
                <PdfConverter />
            </LanguageProvider>
        </ChakraProvider>
    );
};

describe('PdfConverter Page', () => {

    test('renders the page title', () => {
        renderComponent();
        expect(screen.getByText('Most Popular PDF Tools')).toBeInTheDocument();
    });

    test('Open Modal on Tool Click', async () => {
        renderComponent();
        const toolButton = screen.getByText('Merge PDFs').closest('div');

        if (toolButton) fireEvent.click(toolButton);

        // Modal should open with Title
        await waitFor(() => {
            expect(screen.getByText('Files to Process')).toBeInTheDocument();
        });
    });

    test('Add Files via Button (Mocked API)', async () => {
        renderComponent();
        // Use regex to match title exact or partial to avoid issues? 
        // Actually 'Word to PDF' is on card. 
        // Let's find card by testId or just click the text text.
        const cardTitle = screen.getAllByText('Word to PDF')[0];
        fireEvent.click(cardTitle);

        // Open Modal - wait for unique text in modal
        await waitFor(() => screen.getByText('Files to Process'));

        // Click "Click to browse..." or "Add File"
        // We have an "Add File" button in header of list
        // and "Click to browse or drop files here" in empty state

        const browseText = screen.getByText(/Click to browse or drop/i);

        // Mock selection
        mockElectronAPI.pdf.selectFiles.mockResolvedValue(['myitem.docx']);

        fireEvent.click(browseText);

        // Should show in list
        await waitFor(() => {
            expect(screen.getByText('myitem.docx')).toBeInTheDocument();
        });

        // Execute
        const processBtn = screen.getByText('Convert & Save');
        mockElectronAPI.pdf.wordToPdf.mockResolvedValue({ success: true, filePath: '/out/myitem.pdf' });

        fireEvent.click(processBtn);

        await waitFor(() => {
            expect(mockElectronAPI.pdf.wordToPdf).toHaveBeenCalledWith('myitem.docx');
            // Success UI shows "Success!"
            expect(screen.getByText('Success!')).toBeInTheDocument();
        });
    });

    // Sign PDF test removed as feature is hidden
});
