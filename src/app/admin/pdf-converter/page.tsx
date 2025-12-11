'use client';

import {
    Box,
    Flex,
    Text,
    SimpleGrid,
    Icon,
    useColorModeValue,
    Card,
    Heading,
    useDisclosure,
} from '@chakra-ui/react';
import {
    FaFileWord,
    FaFilePdf,
    FaFileExcel,
    FaFilePowerpoint,
    FaFileImage,
    FaFileSignature,
    FaFileAlt,
    FaObjectGroup,
    FaFileExport,
} from 'react-icons/fa';
import { BsFileEarmarkPdfFill, BsFileEarmarkImageFill } from 'react-icons/bs';
import { MdPictureAsPdf, MdImage } from 'react-icons/md';
import { useState } from 'react';
import PdfModal from './PdfModal'; // Import the new modal component

// Define the tool type
type PdfTool = {
    id: string;
    title: string;
    description: string;
    icon: any;
    color: string;
    bgColor: string;
};

// Local declaration removed. Please use src/types/electron.d.ts

// Tool data
const tools: PdfTool[] = [
    // --- FROM PDF ---
    {
        id: 'pdf-to-word',
        title: 'PDF to Word',
        description: 'Convert your PDF file to editable DOC or DOCX document.',
        icon: FaFilePdf,
        color: '#E53E3E',
        bgColor: '#FED7D7',
    },
    {
        id: 'pdf-to-excel',
        title: 'PDF to Excel',
        description: 'Edit the tables inside your file by converting it into an Excel spreadsheet.',
        icon: BsFileEarmarkPdfFill,
        color: '#E53E3E',
        bgColor: '#FED7D7',
    },
    {
        id: 'pdf-to-ppt',
        title: 'PDF to PowerPoint',
        description: 'Transform PDF to editable PPT and PPTX presentations.',
        icon: FaFilePdf,
        color: '#E53E3E',
        bgColor: '#FED7D7',
    },
    {
        id: 'pdf-to-images',
        title: 'PDF to Images',
        description: 'Convert and extract each page of your PDF file into different images.',
        icon: MdPictureAsPdf,
        color: '#E53E3E',
        bgColor: '#FED7D7',
    },
    {
        id: 'pdf-to-png',
        title: 'PDF to PNG',
        description: 'Extract each page of your PDF to & convert them to PNG.',
        icon: FaFilePdf,
        color: '#E53E3E',
        bgColor: '#FED7D7',
    },
    {
        id: 'extract-pdf',
        title: 'Extract PDF',
        description: 'Split your PDF and extract only the PDF pages that you want.',
        icon: FaFileExport,
        color: '#E53E3E',
        bgColor: '#FED7D7',
    },

    // --- TO PDF (OFFICE) ---
    {
        id: 'word-to-pdf',
        title: 'Word to PDF',
        description: 'Convert Word DOC and DOCX formats to PDF files.',
        icon: FaFileWord,
        color: '#2B579A',
        bgColor: '#E8F0FE',
    },
    {
        id: 'excel-to-pdf',
        title: 'Excel to PDF',
        description: 'Convert Excel spreadsheet to PDF & make them easier to read & share.',
        icon: FaFileExcel,
        color: '#217346',
        bgColor: '#C6F6D5',
    },
    {
        id: 'ppt-to-pdf',
        title: 'PowerPoint to PDF',
        description: 'Convert PowerPoint slideshows to PDF format for easy sharing.',
        icon: FaFilePowerpoint,
        color: '#D24726',
        bgColor: '#FEEBC8',
    },

    // --- TO PDF (IMAGES) ---
    {
        id: 'images-to-pdf',
        title: 'Images to PDF',
        description: 'Convert JPG, PNG, BMP & many more image formats to PDF.',
        icon: MdImage,
        color: '#3182CE',
        bgColor: '#BEE3F8',
    },
    {
        id: 'jpg-to-pdf',
        title: 'JPG to PDF',
        description: 'Convert JPEG and JPG images to PDF files in a few seconds.',
        icon: FaFileImage,
        color: '#2B6CB0',
        bgColor: '#EBF8FF',
    },
    {
        id: 'png-to-pdf',
        title: 'PNG to PDF',
        description: 'Turn your PNG images into readable PDF files.',
        icon: BsFileEarmarkImageFill,
        color: '#3182CE',
        bgColor: '#EBF8FF',
    },
    {
        id: 'bpm-to-pdf',
        title: 'BMP to PDF',
        description: 'Convert easily your Bitmap images to PDF documents.',
        icon: FaFileImage,
        color: '#38A169',
        bgColor: '#F0FFF4',
    },

    // --- UTILS ---
    {
        id: 'merge-pdfs',
        title: 'Merge PDFs',
        description: 'Merge several PDF files into one single document with our PDF merger.',
        icon: FaObjectGroup,
        color: '#38A169',
        bgColor: '#C6F6D5',
    },
];

export default function PdfConverter() {
    const textColor = useColorModeValue('secondaryGray.900', 'white');
    const cardBg = useColorModeValue('white', 'navy.800');
    const grayText = useColorModeValue('gray.500', 'gray.400');
    // const brandColor = useColorModeValue('brand.500', 'brand.400'); // Unused

    // Modal State
    const { isOpen, onOpen, onClose } = useDisclosure();
    const [activeToolId, setActiveToolId] = useState<string | null>(null);

    const handleToolClick = (toolId: string) => {
        if (typeof window === 'undefined' || !window.electronAPI) {
            alert('This feature only works in the desktop application.');
            return;
        }

        setActiveToolId(toolId);
        onOpen();
    };

    const activeTool = activeToolId ? tools.find(t => t.id === activeToolId) || null : null;

    return (
        <Box pt={{ base: '130px', md: '80px', xl: '80px' }}>
            <Flex direction="column" align="center" justify="center" mb="40px">
                <Heading color={textColor} fontSize="3xl" fontWeight="800" mb="10px">
                    Most Popular PDF Tools
                </Heading>
                <Text color={grayText} fontSize="md" mb="30px" textAlign="center">
                    Manage your PDF files efficiently with our comprehensive suite of tools.
                </Text>
            </Flex>

            <SimpleGrid columns={{ base: 1, md: 2, lg: 3, xl: 4 }} spacing="25px">
                {tools.map((tool) => (
                    <Card
                        key={tool.id}
                        p="30px"
                        bg={cardBg}
                        boxShadow="0px 5px 14px rgba(0, 0, 0, 0.05)"
                        borderRadius="20px"
                        cursor="pointer"
                        transition="all 0.3s ease"
                        _hover={{
                            transform: 'translateY(-5px)',
                            boxShadow: '0px 20px 40px rgba(0, 172, 238, 0.2)',
                            borderColor: 'brand.500',
                        }}
                        onClick={() => handleToolClick(tool.id)}
                        display="flex"
                        flexDirection="column"
                        alignItems="flex-start"
                        justifyContent="space-between"
                        h="200px"
                        border="2px solid transparent"
                    >
                        <Flex direction="column" w="100%" h="100%">
                            <Flex
                                align="center"
                                justify="center"
                                bg={tool.bgColor}
                                w="60px"
                                h="60px"
                                borderRadius="16px"
                                mb="20px"
                            >
                                <Icon as={tool.icon} w="30px" h="30px" color={tool.color} />
                            </Flex>

                            <Text
                                color={textColor}
                                fontSize="lg"
                                fontWeight="800"
                                mb="8px"
                            >
                                {tool.title}
                            </Text>
                            <Text
                                color={grayText}
                                fontSize="sm"
                                lineHeight="1.6"
                                noOfLines={3}
                            >
                                {tool.description}
                            </Text>
                        </Flex>
                    </Card>
                ))}
            </SimpleGrid>

            {/* Use the new extracted Modal */}
            <PdfModal isOpen={isOpen} onClose={onClose} tool={activeTool} />
        </Box>
    );
}
