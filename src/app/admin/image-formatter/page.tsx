'use client';

import {
    Box,
    Flex,
    Text,
    Button,
    Image,
    Icon,
    useColorModeValue,
    Card,
    Heading,
    SimpleGrid,
    Select,
    useToast,
    VStack,
    HStack,
    Badge,
    Input,
    FormControl,
    FormLabel,
    Checkbox,
} from '@chakra-ui/react';
import { useCallback, useState, useRef, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import { MdCloudUpload, MdImage, MdDownload, MdDelete, MdAspectRatio } from 'react-icons/md';

export default function ImageFormatter() {
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [preview, setPreview] = useState<string | null>(null);
    const [targetFormat, setTargetFormat] = useState<string>('image/png');
    const [converting, setConverting] = useState(false);

    // Resize options
    const [width, setWidth] = useState<number | ''>('');
    const [height, setHeight] = useState<number | ''>('');
    const [originalDimensions, setOriginalDimensions] = useState<{ w: number, h: number } | null>(null);
    const [keepAspectRatio, setKeepAspectRatio] = useState(true);

    const toast = useToast();

    const textColor = useColorModeValue('secondaryGray.900', 'white');
    const brandColor = useColorModeValue('brand.500', 'brand.400');
    const cardBg = useColorModeValue('white', 'navy.800');
    const grayText = useColorModeValue('gray.500', 'gray.400');
    const dropZoneBg = useColorModeValue('gray.50', 'navy.700');
    const dropZoneBorder = useColorModeValue('gray.200', 'whiteAlpha.200');
    const inputBg = useColorModeValue('secondaryGray.300', 'navy.900');

    const onDrop = useCallback((acceptedFiles: File[]) => {
        const file = acceptedFiles[0];
        if (file) {
            setSelectedFile(file);
            const objectUrl = URL.createObjectURL(file);
            setPreview(objectUrl);

            // Determine format and dimensions
            const img = document.createElement('img');
            img.onload = () => {
                setOriginalDimensions({ w: img.width, h: img.height });
                setWidth(img.width);
                setHeight(img.height);
            };
            img.src = objectUrl;

            // Default target format logic
            if (file.type === 'image/png') {
                setTargetFormat('image/jpeg');
            } else {
                setTargetFormat('image/png');
            }
        }
    }, []);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: 'image/*' as any,
        maxFiles: 1,
        multiple: false
    });

    // Handle aspect ratio updates
    const handleWidthChange = (val: string) => {
        const newW = parseInt(val) || '';
        setWidth(newW);
        if (keepAspectRatio && originalDimensions && newW !== '') {
            const ratio = originalDimensions.h / originalDimensions.w;
            setHeight(Math.round(newW * ratio));
        }
    };

    const handleHeightChange = (val: string) => {
        const newH = parseInt(val) || '';
        setHeight(newH);
        if (keepAspectRatio && originalDimensions && newH !== '') {
            const ratio = originalDimensions.w / originalDimensions.h;
            setWidth(Math.round(newH * ratio));
        }
    };

    const handleConvert = async () => {
        if (!selectedFile || !preview) return;

        setConverting(true);

        try {
            const img = document.createElement('img');
            img.src = preview;

            await new Promise((resolve) => {
                img.onload = resolve;
            });

            const canvas = document.createElement('canvas');

            // Use custom dimensions or fallback to original
            canvas.width = (typeof width === 'number' ? width : img.width);
            canvas.height = (typeof height === 'number' ? height : img.height);

            const ctx = canvas.getContext('2d');

            if (!ctx) throw new Error('Could not get canvas context');

            // Handle transparent backgrounds for non-transparent formats
            if (targetFormat === 'image/jpeg' || targetFormat === 'image/bmp') {
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
            }

            // Draw image with resizing
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

            // Determine MIME type for download
            // Note: for ICO, we use PNG temporarily then rename extension, 
            // as canvas doesn't support image/x-icon natively in all browsers
            const mimeType = targetFormat === 'image/x-icon' ? 'image/png' : targetFormat;

            canvas.toBlob((blob) => {
                if (!blob) {
                    throw new Error('Conversion failed');
                }

                // Create download link
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');

                // Get original name without extension
                const originalName = selectedFile.name.substring(0, selectedFile.name.lastIndexOf('.')) || selectedFile.name;

                // Get new extension
                let ext = mimeType.split('/')[1];
                if (targetFormat === 'image/x-icon') ext = 'ico';

                link.download = `${originalName}_formatted.${ext}`;
                link.href = url;
                link.click();

                // Cleanup
                URL.revokeObjectURL(url);

                toast({
                    title: 'Success!',
                    description: `Image saved as ${ext.toUpperCase()}`,
                    status: 'success',
                    duration: 3000,
                    isClosable: true,
                });

                setConverting(false);
            }, mimeType, 0.9);

        } catch (error) {
            console.error(error);
            toast({
                title: 'Error',
                description: 'Failed to convert image.',
                status: 'error',
                duration: 3000,
                isClosable: true,
            });
            setConverting(false);
        }
    };

    const handleClear = () => {
        if (preview) URL.revokeObjectURL(preview);
        setSelectedFile(null);
        setPreview(null);
        setWidth('');
        setHeight('');
        setOriginalDimensions(null);
    };

    const formatOptions = [
        { value: 'image/jpeg', label: 'JPG' },
        { value: 'image/png', label: 'PNG' },
        { value: 'image/webp', label: 'WEBP' },
        { value: 'image/bmp', label: 'BMP' },
        { value: 'image/x-icon', label: 'ICO (Favicon)' },
    ];

    return (
        <Box pt={{ base: '130px', md: '80px', xl: '80px' }}>
            <Flex direction="column" align="center" justify="center" mb="40px">
                <Heading color={textColor} fontSize="3xl" fontWeight="800" mb="10px">
                    Image Formatter
                </Heading>
                <Text color={grayText} fontSize="md" mb="30px" textAlign="center">
                    Convert, resize and format your images easily. Drag & drop to start.
                </Text>

                {!selectedFile ? (
                    <Card
                        bg={cardBg}
                        p={{ base: "30px", md: "60px" }}
                        w={{ base: '100%', md: '80%', lg: '60%' }}
                        maxW="800px"
                        minH="350px"
                        boxShadow="0px 10px 40px rgba(0, 172, 238, 0.3)"
                        borderRadius="30px"
                        border="3px dashed"
                        borderColor={isDragActive ? brandColor : dropZoneBorder}
                        cursor="pointer"
                        transition="all 0.3s ease"
                        _hover={{
                            borderColor: brandColor,
                            bg: dropZoneBg,
                            transform: "scale(1.02)",
                            boxShadow: "0px 20px 50px rgba(0, 172, 238, 0.4)"
                        }}
                        {...getRootProps()}
                        alignItems="center"
                        justifyContent="center"
                        flexDirection="column"
                        gap="20px"
                        position="relative"
                        overflow="hidden"
                    >
                        <input {...getInputProps()} />

                        <Flex
                            w="100px"
                            h="100px"
                            bg="brand.50"
                            borderRadius="full"
                            align="center"
                            justify="center"
                            mb="4"
                            transition="all 0.3s"
                            _groupHover={{ bg: "brand.100", transform: "scale(1.1)" }}
                        >
                            <Icon as={MdCloudUpload} w="50px" h="50px" color={brandColor} />
                        </Flex>

                        <VStack spacing={2}>
                            <Text fontSize="2xl" fontWeight="800" color={textColor} textAlign="center">
                                {isDragActive ? 'Drop image here' : 'Click or Drag & Drop Image'}
                            </Text>
                            <Text color={grayText} fontSize="md" textAlign="center">
                                Supports JPG, PNG, WEBP, BMP, GIF
                            </Text>
                        </VStack>
                    </Card>
                ) : (
                    <Card
                        bg={cardBg}
                        p={{ base: "20px", md: "40px" }}
                        w={{ base: '100%', md: '90%', lg: '80%' }}
                        maxW="1100px"
                        boxShadow="0px 10px 40px rgba(0, 172, 238, 0.3)"
                        borderRadius="30px"
                        display="flex"
                        flexDirection={{ base: 'column', md: 'row' }}
                        gap="40px"
                    >
                        {/* Preview Section */}
                        <Flex
                            flex="1.2"
                            direction="column"
                            align="center"
                            bg={dropZoneBg}
                            p="30px"
                            borderRadius="24px"
                            justify="center"
                            position="relative"
                        >
                            {preview && (
                                <Image
                                    src={preview}
                                    alt="Preview"
                                    maxH="450px"
                                    objectFit="contain"
                                    borderRadius="16px"
                                    boxShadow="lg"
                                />
                            )}
                            <Flex mt="20px" gap="10px" align="center" wrap="wrap" justify="center">
                                <Badge colorScheme="brand" borderRadius="8px" px="3" py="1.5" fontSize="sm">
                                    {selectedFile.type.split('/')[1]?.toUpperCase() || 'UNKNOWN'}
                                </Badge>
                                <Badge colorScheme="gray" borderRadius="8px" px="3" py="1.5" fontSize="sm">
                                    {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                                </Badge>
                                <Badge colorScheme="gray" borderRadius="8px" px="3" py="1.5" fontSize="sm">
                                    {originalDimensions ? `${originalDimensions.w}x${originalDimensions.h}px` : ''}
                                </Badge>
                            </Flex>
                        </Flex>

                        {/* Controls Section */}
                        <Flex flex="0.8" direction="column" gap="25px" justify="center">
                            <Box>
                                <Text fontSize="sm" color={grayText} mb="5px" fontWeight="600">Selected File</Text>
                                <Text fontSize="xl" fontWeight="800" color={textColor} mb="25px" noOfLines={1} title={selectedFile.name}>
                                    {selectedFile.name}
                                </Text>

                                <Text fontSize="sm" color={grayText} mb="8px" fontWeight="600">Target Format</Text>
                                <Select
                                    size="lg"
                                    h="60px"
                                    value={targetFormat}
                                    onChange={(e) => setTargetFormat(e.target.value)}
                                    borderRadius="20px"
                                    mb="25px"
                                    icon={<Icon as={MdImage} />}
                                    bg={inputBg}
                                    border="2px solid"
                                    borderColor="transparent"
                                    _focus={{ border: `2px solid ${brandColor}`, bg: "white" }}
                                >
                                    {formatOptions.map(opt => (
                                        <option key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </option>
                                    ))}
                                </Select>

                                <Text fontSize="sm" color={grayText} mb="8px" fontWeight="600">Resize Dimensions (Optional)</Text>
                                <HStack spacing={4} mb="15px">
                                    <FormControl>
                                        <FormLabel fontSize="xs" color={grayText} ml="2" mb="1">Width (px)</FormLabel>
                                        <Input
                                            type="number"
                                            value={width}
                                            onChange={(e) => handleWidthChange(e.target.value)}
                                            borderRadius="20px"
                                            h="50px"
                                            bg={inputBg}
                                            border="2px solid"
                                            borderColor="transparent"
                                            _focus={{ border: `2px solid ${brandColor}`, bg: "white" }}
                                        />
                                    </FormControl>
                                    <FormControl>
                                        <FormLabel fontSize="xs" color={grayText} ml="2" mb="1">Height (px)</FormLabel>
                                        <Input
                                            type="number"
                                            value={height}
                                            onChange={(e) => handleHeightChange(e.target.value)}
                                            borderRadius="20px"
                                            h="50px"
                                            bg={inputBg}
                                            border="2px solid"
                                            borderColor="transparent"
                                            _focus={{ border: `2px solid ${brandColor}`, bg: "white" }}
                                        />
                                    </FormControl>
                                </HStack>

                                <Checkbox
                                    isChecked={keepAspectRatio}
                                    onChange={(e) => setKeepAspectRatio(e.target.checked)}
                                    colorScheme="brand"
                                    mb="35px"
                                    size="md"
                                    ml="2"
                                >
                                    Keep Aspect Ratio
                                </Checkbox>

                                <VStack spacing={3} w="100%">
                                    <Button
                                        leftIcon={<Icon as={MdDownload} />}
                                        colorScheme="brand"
                                        onClick={handleConvert}
                                        isLoading={converting}
                                        loadingText="Converting..."
                                        w="full"
                                        h="60px"
                                        borderRadius="20px"
                                        fontSize="lg"
                                        boxShadow="lg"
                                        _hover={{ transform: "translateY(-2px)", boxShadow: "xl" }}
                                        transition="all 0.2s"
                                    >
                                        Convert & Save
                                    </Button>

                                    <Button
                                        leftIcon={<Icon as={MdDelete} />}
                                        variant="ghost"
                                        colorScheme="red"
                                        onClick={handleClear}
                                        w="full"
                                        h="50px"
                                        borderRadius="20px"
                                        fontSize="md"
                                        _hover={{ bg: "red.50" }}
                                    >
                                        Remove & Upload New
                                    </Button>
                                </VStack>
                            </Box>
                        </Flex>
                    </Card>
                )}
            </Flex>
        </Box>
    );
}
