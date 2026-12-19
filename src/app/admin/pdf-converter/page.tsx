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
    Badge,
    HStack,
} from '@chakra-ui/react';
import {
    FaFileWord,
    FaFilePdf,
    FaFileExcel,
    FaFilePowerpoint,
    FaFileImage,
    FaObjectGroup,
    FaFileExport,
} from 'react-icons/fa';
import { BsFileEarmarkPdfFill, BsFileEarmarkImageFill } from 'react-icons/bs';
import { MdPictureAsPdf, MdImage } from 'react-icons/md';
import { useState, useSyncExternalStore } from 'react';
import PdfModal from './PdfModal';
import { useLanguage } from '../../../contexts/LanguageContext';

type PdfTool = {
    id: string;
    titleKey: string;
    descKey: string;
    icon: any;
    color: string;
    bgColor: string;
};

// Tool data with translation keys
const tools: PdfTool[] = [
    // --- FROM PDF ---
    { id: 'pdf-to-word', titleKey: 'pdf.pdfToWord', descKey: 'pdf.pdfToWordDesc', icon: FaFilePdf, color: '#E53E3E', bgColor: '#FED7D7' },
    { id: 'pdf-to-excel', titleKey: 'pdf.pdfToExcel', descKey: 'pdf.pdfToExcelDesc', icon: BsFileEarmarkPdfFill, color: '#E53E3E', bgColor: '#FED7D7' },
    { id: 'pdf-to-ppt', titleKey: 'pdf.pdfToPpt', descKey: 'pdf.pdfToPptDesc', icon: FaFilePdf, color: '#E53E3E', bgColor: '#FED7D7' },
    { id: 'pdf-to-images', titleKey: 'pdf.pdfToImages', descKey: 'pdf.pdfToImagesDesc', icon: MdPictureAsPdf, color: '#E53E3E', bgColor: '#FED7D7' },
    { id: 'pdf-to-png', titleKey: 'pdf.pdfToPng', descKey: 'pdf.pdfToPngDesc', icon: FaFilePdf, color: '#E53E3E', bgColor: '#FED7D7' },
    { id: 'extract-pdf', titleKey: 'pdf.extractPdf', descKey: 'pdf.extractPdfDesc', icon: FaFileExport, color: '#E53E3E', bgColor: '#FED7D7' },
    // --- TO PDF (OFFICE) ---
    { id: 'word-to-pdf', titleKey: 'pdf.wordToPdf', descKey: 'pdf.wordToPdfDesc', icon: FaFileWord, color: '#2B579A', bgColor: '#E8F0FE' },
    { id: 'excel-to-pdf', titleKey: 'pdf.excelToPdf', descKey: 'pdf.excelToPdfDesc', icon: FaFileExcel, color: '#217346', bgColor: '#C6F6D5' },
    { id: 'ppt-to-pdf', titleKey: 'pdf.pptToPdf', descKey: 'pdf.pptToPdfDesc', icon: FaFilePowerpoint, color: '#D24726', bgColor: '#FEEBC8' },
    // --- TO PDF (IMAGES) ---
    { id: 'images-to-pdf', titleKey: 'pdf.imagesToPdf', descKey: 'pdf.imagesToPdfDesc', icon: MdImage, color: '#3182CE', bgColor: '#BEE3F8' },
    { id: 'jpg-to-pdf', titleKey: 'pdf.jpgToPdf', descKey: 'pdf.jpgToPdfDesc', icon: FaFileImage, color: '#2B6CB0', bgColor: '#EBF8FF' },
    { id: 'png-to-pdf', titleKey: 'pdf.pngToPdf', descKey: 'pdf.pngToPdfDesc', icon: BsFileEarmarkImageFill, color: '#3182CE', bgColor: '#EBF8FF' },
    { id: 'bpm-to-pdf', titleKey: 'pdf.bmpToPdf', descKey: 'pdf.bmpToPdfDesc', icon: FaFileImage, color: '#38A169', bgColor: '#F0FFF4' },
    // --- UTILS ---
    { id: 'merge-pdfs', titleKey: 'pdf.mergePdfs', descKey: 'pdf.mergePdfsDesc', icon: FaObjectGroup, color: '#38A169', bgColor: '#C6F6D5' },
];

const subscribeNoop = () => () => {};

export default function PdfConverter() {
    const { language, t } = useLanguage();
    const textColor = useColorModeValue('secondaryGray.900', 'white');
    const cardBg = useColorModeValue('white', 'navy.800');
    const grayText = useColorModeValue('gray.500', 'gray.400');

    // Hydration fix
    const isMounted = useSyncExternalStore(subscribeNoop, () => true, () => false);

    // Modal State
    const { isOpen, onOpen, onClose } = useDisclosure();
    const [activeToolId, setActiveToolId] = useState<string | null>(null);

    const handleToolClick = (toolId: string) => {
        if (typeof window === 'undefined' || !window.electronAPI) {
            alert(t('pdf.desktopOnly'));
            return;
        }

        setActiveToolId(toolId);
        onOpen();
    };

    const activeTool = activeToolId ? tools.find(t => t.id === activeToolId) || null : null;

    return (
        <Box pt={{ base: '130px', md: '80px', xl: '80px' }}>
            <Flex direction="column" align="center" justify="center" mb="40px">
                <HStack spacing={3} mb="10px">
                    <Heading color={textColor} fontSize="3xl" fontWeight="800">
                        {t('pdf.title')}
                    </Heading>
                    {isMounted && (
                        <Badge
                            colorScheme="brand"
                            fontSize="sm"
                            px={3}
                            py={1}
                            borderRadius="full"
                            textTransform="uppercase"
                        >
                            {language.toUpperCase()}
                        </Badge>
                    )}
                </HStack>
                <Text color={grayText} fontSize="md" mb="30px" textAlign="center">
                    {t('pdf.description')}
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
                        minH="200px"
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
                                {t(tool.titleKey)}
                            </Text>
                            <Text
                                color={grayText}
                                fontSize="sm"
                                lineHeight="1.6"
                                noOfLines={3}
                            >
                                {t(tool.descKey)}
                            </Text>
                        </Flex>
                    </Card>
                ))}
            </SimpleGrid>

            {/* Use the new extracted Modal */}
            <PdfModal isOpen={isOpen} onClose={onClose} tool={activeTool ? { ...activeTool, title: t(activeTool.titleKey), description: t(activeTool.descKey) } : null} />
        </Box>
    );
}
