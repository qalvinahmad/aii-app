'use client';

import {
    Modal,
    ModalOverlay,
    ModalContent,
    ModalHeader,
    ModalFooter,
    ModalBody,
    ModalCloseButton,
    Button,
    Text,
    VStack,
    HStack,
    Box,
    Icon,
    IconButton,
    Input,
    useColorModeValue,
    Divider,
    useToast,
    Image,
    Badge,
    Flex,
    Heading,
    Spinner,
    Progress
} from '@chakra-ui/react';
import { useState, useCallback, useEffect, useRef } from 'react';
import { useDropzone } from 'react-dropzone';
import {
    FaFilePdf,
    FaFileImage,
    FaTrash,
    FaPlus,
    FaDownload,
    FaFolderOpen,
    FaFileSignature,
    FaUndo
} from 'react-icons/fa';
import { Reorder, motion } from 'framer-motion';

type PdfTool = {
    id: string;
    title: string;
    description: string;
    icon: any;
    color: string;
    bgColor: string;
};

interface PdfModalProps {
    isOpen: boolean;
    onClose: () => void;
    tool: PdfTool | null;
}

export default function PdfModal({ isOpen, onClose, tool }: PdfModalProps) {
    // Array of paths (all we need for electron processing)
    const [filePaths, setFilePaths] = useState<string[]>([]);
    const [signaturePath, setSignaturePath] = useState<string | null>(null);
    const [isUploadProcessing, setIsUploadProcessing] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);

    // Preview States
    const [pdfPreviewUrl, setPdfPreviewUrl] = useState<string | null>(null);
    const [sigPreviewUrl, setSigPreviewUrl] = useState<string | null>(null);
    const [sigPosition, setSigPosition] = useState({ x: 0, y: 0 }); // Relative percentage (0-1)

    const previewContainerRef = useRef<HTMLDivElement>(null);

    const toast = useToast();

    // COLORS
    const listBg = useColorModeValue("gray.50", "navy.700");
    const itemBg = useColorModeValue("white", "navy.800");
    const dropzoneBg = useColorModeValue("gray.50", "whiteAlpha.50");
    const dropzoneBorder = useColorModeValue("gray.300", "gray.600");
    const footerBg = useColorModeValue("gray.50", "navy.900");

    const getFileName = (path: string) => path.split(/[/\\]/).pop() || path;

    // Reset state when tool changes or modal opens
    useEffect(() => {
        if (isOpen) {
            setFilePaths([]);
            setSignaturePath(null);
            setIsProcessing(false);
            setIsUploadProcessing(false);
            setPdfPreviewUrl(null);
            setSigPreviewUrl(null);
        }
    }, [isOpen, tool]);

    // Load Preview URLs
    useEffect(() => {
        const loadPreviews = async () => {
            if (!window.electronAPI) return;

            if (tool?.id === 'sign-pdf') {
                if (filePaths[0] && !pdfPreviewUrl) {
                    // Check if readDataUrl exists (safety)
                    if (window.electronAPI.pdf.readDataUrl) {
                        const url = await window.electronAPI.pdf.readDataUrl(filePaths[0]);
                        setPdfPreviewUrl(url);
                    }
                }
                if (signaturePath && !sigPreviewUrl) {
                    if (window.electronAPI.pdf.readDataUrl) {
                        const url = await window.electronAPI.pdf.readDataUrl(signaturePath);
                        setSigPreviewUrl(url);
                    }
                }
            }
        };
        loadPreviews();
    }, [filePaths, signaturePath, tool, pdfPreviewUrl, sigPreviewUrl]);


    // -- Helper to save temp file logic --
    const saveTempFile = async (file: File): Promise<string | null> => {
        if (!window.electronAPI) return null;
        if (!window.electronAPI.pdf.saveTempFile) {
            toast({ title: 'Restart Required', description: 'Please restart the app to enable this feature.', status: 'error' });
            return null;
        }

        try {
            const arrayBuffer = await file.arrayBuffer();
            const res = await window.electronAPI.pdf.saveTempFile({
                name: file.name,
                data: arrayBuffer
            });
            if (res.success && res.path) return res.path;
            else throw new Error(res.error || 'Failed to save temp file');
        } catch (e) {
            console.error(e);
            return null;
        }
    };

    // -- Dropzone Logic --
    const onDrop = useCallback(async (acceptedFiles: File[]) => {
        if (acceptedFiles.length === 0) return;
        setIsUploadProcessing(true);

        const newPaths: string[] = [];

        try {
            for (const file of acceptedFiles) {
                const tempPath = await saveTempFile(file);
                if (tempPath) newPaths.push(tempPath);
            }
        } catch (e) {
            console.error(e);
            toast({ title: 'Error reading file', status: 'error' });
        } finally {
            setIsUploadProcessing(false);
        }

        if (newPaths.length === 0) return;

        if (tool?.id === 'sign-pdf') {
            // Heuristic: PDF goes to filePaths, Image goes to signaturePath
            const pdfs = newPaths.filter(p => p.toLowerCase().endsWith('.pdf'));
            const images = newPaths.filter(p => /\.(png|jpg|jpeg)$/i.test(p));

            if (pdfs.length > 0) {
                setFilePaths([pdfs[0]]);
                setPdfPreviewUrl(null); // Reset preview to force reload
            }
            if (images.length > 0) {
                setSignaturePath(images[0]);
                setSigPreviewUrl(null);
            }
        } else {
            setFilePaths(prev => {
                if (tool?.id === 'merge-pdfs' || tool?.id?.includes('images-to')) {
                    return [...prev, ...newPaths];
                } else {
                    return [newPaths[0]];
                }
            });
        }
    }, [tool, toast]);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, noClick: true });

    // -- Handlers --
    const handleAddFiles = async () => {
        if (!window.electronAPI) return;
        try {
            const isMulti = tool?.id === 'merge-pdfs' || tool?.id?.includes('images-to');
            const filters = tool?.id?.includes('images-to')
                ? [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'bmp'] }]
                : tool?.id?.includes('word') ? [{ name: 'Word', extensions: ['docx', 'doc'] }]
                    : tool?.id?.includes('excel') ? [{ name: 'Excel', extensions: ['xlsx', 'xls'] }]
                        : tool?.id?.includes('ppt') ? [{ name: 'PowerPoint', extensions: ['pptx', 'ppt'] }]
                            : [{ name: 'PDF', extensions: ['pdf'] }];

            const paths = await window.electronAPI.pdf.selectFiles({
                filters,
                allowMultiSelection: isMulti
            });

            if (paths.length > 0) {
                setFilePaths(prev => isMulti ? [...prev, ...paths] : paths);
                if (tool?.id === 'sign-pdf') setPdfPreviewUrl(null);
            }
        } catch (e) {
            console.error(e);
        }
    };

    const handleAddSignature = async () => {
        if (!window.electronAPI) return;
        const paths = await window.electronAPI.pdf.selectFiles({
            filters: [{ name: 'Signature Image', extensions: ['png', 'jpg', 'jpeg'] }],
            allowMultiSelection: false
        });
        if (paths.length > 0) {
            setSignaturePath(paths[0]);
            setSigPreviewUrl(null);
        }
    };

    const removeFile = (pathToRemove: string) => {
        setFilePaths(prev => prev.filter(p => p !== pathToRemove));
        if (pathToRemove === filePaths[0]) setPdfPreviewUrl(null);
    };

    const executeAction = async () => {
        if (!tool || !window.electronAPI) return;

        setIsProcessing(true);
        const api = window.electronAPI.pdf;
        let result: any;

        try {
            switch (tool.id) {
                case 'merge-pdfs': result = await api.merge(filePaths); break;
                case 'images-to-pdf':
                case 'png-to-pdf':
                case 'jpg-to-pdf':
                case 'bpm-to-pdf':
                    result = await api.imagesToPdf(filePaths); break;
                case 'word-to-pdf': result = await api.wordToPdf(filePaths[0]); break;
                case 'excel-to-pdf': result = await api.excelToPdf(filePaths[0]); break;
                case 'ppt-to-pdf': result = await api.pptToPdf(filePaths[0]); break;
                case 'pdf-to-word': result = await api.pdfToWord(filePaths[0]); break;
                case 'pdf-to-excel': result = await api.pdfToExcel(filePaths[0]); break;
                case 'extract-pdf': result = await api.extractPdf(filePaths[0]); break;
                case 'pdf-to-images':
                case 'pdf-to-png':
                    result = await api.pdfToImages({ filepath: filePaths[0], format: 'png' }); break;
                case 'sign-pdf':
                    // Send coordinates!
                    const signOptions = {
                        x: sigPosition.x,
                        y: sigPosition.y,
                        widthRatio: 0.2 // We currently hardcode width to 20% in renderer below, should match
                    };
                    result = await api.signPdf({ pdfPath: filePaths[0], imagePath: signaturePath!, options: signOptions });
                    break;
                case 'fill-pdf-form':
                    if (confirm('Flatten form?')) result = await api.fillPdfForm(filePaths[0]);
                    else { setIsProcessing(false); return; }
                    break;
            }

            if (result?.success) {
                toast({
                    title: 'Success!',
                    description: `File saved to: ${result.filePath}`,
                    status: 'success',
                    duration: 5000,
                    isClosable: true
                });
                onClose();
            } else {
                toast({ title: 'Error', description: result?.error, status: 'error' });
            }
        } catch (e: any) {
            toast({ title: 'Error', description: e.message, status: 'error' });
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} size={tool?.id === 'sign-pdf' ? "6xl" : "xl"} scrollBehavior="inside">
            <ModalOverlay />
            <ModalContent borderRadius="20px" minH="500px">
                <ModalHeader borderBottomWidth="1px">
                    <HStack>
                        <Icon as={tool?.icon} color={tool?.color} />
                        <Text>{tool?.title}</Text>
                    </HStack>
                    <Text fontSize="sm" fontWeight="normal" color="gray.500" mt={1}>
                        {tool?.description}
                    </Text>
                </ModalHeader>
                <ModalCloseButton />

                <ModalBody py={6} {...(tool?.id !== 'sign-pdf' ? getRootProps() : {})} position="relative">
                    {/* For normal tools, dropzone covers body. For Sign PDF, we use distinct areas or header */}
                    {tool?.id !== 'sign-pdf' && <input {...getInputProps()} />}

                    {isDragActive && tool?.id !== 'sign-pdf' && (
                        <Flex
                            position="absolute" inset={0} zIndex={10}
                            bg="blue.50" opacity={0.9}
                            align="center" justify="center"
                            borderRadius="md" border="2px dashed blue"
                        >
                            <Text fontSize="xl" fontWeight="bold" color="blue.600">Drop files here...</Text>
                        </Flex>
                    )}

                    {isUploadProcessing && (
                        <Flex
                            position="absolute" inset={0} zIndex={100}
                            bg="whiteAlpha.800"
                            align="center" justify="center"
                            borderRadius="md"
                        >
                            <VStack>
                                <Spinner size="xl" color="brand.500" />
                                <Text fontWeight="bold">Uploading...</Text>
                            </VStack>
                        </Flex>
                    )}

                    {/* --- SIGN PDF SPECIFIC UI --- */}
                    {tool?.id === 'sign-pdf' ? (
                        <Flex direction={{ base: 'column', lg: 'row' }} gap={6} h="full" minH="500px">
                            {/* LEFT: Controls & Uploads */}
                            <VStack w={{ base: '100%', lg: '300px' }} align="stretch" spacing={6}>
                                <Box>
                                    <Text fontWeight="bold" fontSize="sm" color="gray.600" mb={2}>Document (PDF)</Text>
                                    {!filePaths[0] ? (
                                        <Button w="full" onClick={handleAddFiles} leftIcon={<FaFilePdf />}>Select PDF</Button>
                                    ) : (
                                        <HStack p={2} bg={listBg} borderRadius="md" justify="space-between" borderWidth="1px">
                                            <Text fontSize="xs" isTruncated title={filePaths[0]}>{getFileName(filePaths[0])}</Text>
                                            <IconButton size="xs" icon={<FaTrash />} aria-label="remove" colorScheme="red" variant="ghost" onClick={() => removeFile(filePaths[0])} />
                                        </HStack>
                                    )}
                                </Box>

                                <Box>
                                    <Text fontWeight="bold" fontSize="sm" color="gray.600" mb={2}>Signature (Image)</Text>
                                    {!signaturePath ? (
                                        <Button w="full" onClick={handleAddSignature} leftIcon={<FaFileSignature />}>Select Signature</Button>
                                    ) : (
                                        <HStack p={2} bg={listBg} borderRadius="md" justify="space-between" borderWidth="1px">
                                            <Text fontSize="xs" isTruncated title={signaturePath}>{getFileName(signaturePath)}</Text>
                                            <IconButton size="xs" icon={<FaTrash />} aria-label="remove" colorScheme="red" variant="ghost" onClick={() => setSignaturePath(null)} />
                                        </HStack>
                                    )}
                                </Box>

                                <Text fontSize="xs" color="gray.500">
                                    Drag the signature on the preview to position it.
                                </Text>
                            </VStack>

                            {/* RIGHT: Visual Preview */}
                            <Box
                                flex={1}
                                bg="gray.100"
                                borderRadius="xl"
                                overflow="hidden"
                                position="relative"
                                border="1px solid"
                                borderColor="gray.300"
                                display="flex"
                                alignItems="center"
                                justifyContent="center"
                                ref={previewContainerRef}
                                minH="500px"
                            >
                                {pdfPreviewUrl ? (
                                    <Box position="relative" shadow="lg">
                                        {/* Using generic object/embed for PDF. Pointer events disabled to allow dragging on top */}
                                        <embed
                                            src={`${pdfPreviewUrl}#toolbar=0&navpanes=0&scrollbar=0`}
                                            type="application/pdf"
                                            width="100%"
                                            height="600px"
                                            style={{ display: 'block', maxWidth: '100%' }}
                                        />

                                        {/* Transparent Overlay to Capture Drags if embed eats events? 
                                            Actually, if we put drag element ON TOP with high z-index, it should work.
                                        */}

                                        {sigPreviewUrl && (
                                            <motion.div
                                                drag
                                                dragMomentum={false}
                                                // constrain to parent?
                                                onDragEnd={(event, info) => {
                                                    const parent = previewContainerRef.current;
                                                    // We need bounds of the PDF page, but here we only have the container or embed.
                                                    // Since we can't easily get inner PDF page bounds from an embed, 
                                                    // we will assume the user places it visually relative to the *visible* area.
                                                    // Best effort: Get the position relative to the preview box.
                                                    if (!parent) return;

                                                    const parentRect = parent.getBoundingClientRect();
                                                    const point = info.point; // Client Coordinates

                                                    // Relative to parent container
                                                    const x = point.x - parentRect.left;
                                                    const y = point.y - parentRect.top;

                                                    setSigPosition({
                                                        x: Math.max(0, Math.min(1, x / parentRect.width)),
                                                        y: Math.max(0, Math.min(1, y / parentRect.height))
                                                    });
                                                }}
                                                style={{
                                                    position: 'absolute',
                                                    top: 0,
                                                    left: 0,
                                                    zIndex: 20,
                                                    width: '20%', // Match widthRatio
                                                    cursor: 'move',
                                                }}
                                            >
                                                <Image
                                                    src={sigPreviewUrl}
                                                    alt="Signature"
                                                    w="100%"
                                                    border="2px dashed"
                                                    borderColor="blue.400"
                                                    bg="whiteAlpha.500"
                                                />
                                            </motion.div>
                                        )}

                                        {!sigPreviewUrl && (
                                            <Flex position="absolute" top={4} right={4} p={2} bg="yellow.100" borderRadius="md" border="1px solid orange">
                                                <Text fontSize="xs" color="orange.800">Please select a signature image</Text>
                                            </Flex>
                                        )}
                                    </Box>
                                ) : (
                                    <Text color="gray.500">PDF Preview will appear here</Text>
                                )}
                            </Box>
                        </Flex>
                    ) : (
                        // --- NORMAL LIST UI ---
                        <VStack spacing={6} align="stretch">
                            <Box>
                                <Flex justify="space-between" align="center" mb={2}>
                                    <Text fontWeight="bold" fontSize="sm" color="gray.600">
                                        Files to Process
                                    </Text>
                                    <Button size="xs" leftIcon={<FaPlus />} onClick={handleAddFiles}>
                                        Add File
                                    </Button>
                                </Flex>

                                {filePaths.length === 0 ? (
                                    <Flex
                                        direction="column" align="center" justify="center"
                                        p={8}
                                        borderWidth="2px" borderStyle="dashed" borderColor={dropzoneBorder} borderRadius="xl"
                                        bg={dropzoneBg}
                                        cursor="pointer"
                                        onClick={handleAddFiles}
                                        transition="all 0.2s"
                                        _hover={{ borderColor: "brand.500", bg: "white" }}
                                    >
                                        <Icon as={FaFolderOpen} w={8} h={8} color="gray.400" mb={2} />
                                        <Text color="gray.500" fontSize="sm">
                                            Click to browse or drop {tool?.id === 'sign-pdf' ? 'PDF' : 'files'} here
                                        </Text>
                                    </Flex>
                                ) : (
                                    <Box bg={listBg} p={2} borderRadius="md" borderWidth="1px">
                                        {tool?.id === 'merge-pdfs' && filePaths.length > 0 && (
                                            <Text fontSize="xs" color="gray.500" mb={2} textAlign="center">
                                                Drag and drop items to reorder
                                            </Text>
                                        )}

                                        <Reorder.Group axis="y" values={filePaths} onReorder={setFilePaths}>
                                            {filePaths.map((path) => (
                                                <Reorder.Item
                                                    key={path}
                                                    value={path}
                                                    style={{ listStyle: 'none' }}
                                                    whileDrag={{ scale: 1.05 }}
                                                >
                                                    <HStack
                                                        p={3}
                                                        bg={itemBg}
                                                        borderRadius="md"
                                                        justify="space-between"
                                                        mb={2}
                                                        boxShadow="sm"
                                                        cursor="grab"
                                                    >
                                                        <HStack spacing={3} overflow="hidden">
                                                            <Icon as={FaFilePdf} color="red.500" />
                                                            <VStack align="start" spacing={0}>
                                                                <Text fontWeight="bold" fontSize="sm" isTruncated maxW="200px" title={path}>{getFileName(path)}</Text>
                                                                <Text fontSize="xs" color="gray.400">Ready</Text>
                                                            </VStack>
                                                        </HStack>
                                                        <IconButton
                                                            aria-label="Remove"
                                                            icon={<FaTrash />}
                                                            size="xs"
                                                            colorScheme="red"
                                                            variant="ghost"
                                                            onMouseDown={(e) => e.stopPropagation()}
                                                            onClick={(e) => { e.stopPropagation(); removeFile(path); }}
                                                        />
                                                    </HStack>
                                                </Reorder.Item>
                                            ))}
                                        </Reorder.Group>
                                    </Box>
                                )}
                            </Box>
                        </VStack>
                    )}

                </ModalBody>

                <ModalFooter bg={footerBg} borderBottomRadius="20px">
                    <Button variant="ghost" mr={3} onClick={onClose} isDisabled={isProcessing || isUploadProcessing}>
                        Cancel
                    </Button>
                    <Button
                        colorScheme="brand"
                        onClick={executeAction}
                        isLoading={isProcessing || isUploadProcessing}
                        loadingText={isUploadProcessing ? "Uploading..." : "Processing..."}
                        isDisabled={filePaths.length === 0 || (tool?.id === 'sign-pdf' && !signaturePath)}
                        leftIcon={tool?.id === 'sign-pdf' ? <FaFileSignature /> : <FaDownload />}
                    >
                        {tool?.id === 'sign-pdf' ? 'Sign Document' : (tool?.id === 'merge-pdfs' ? 'Merge Files' : 'Convert & Save')}
                    </Button>
                </ModalFooter>
            </ModalContent>
        </Modal>
    );
}
