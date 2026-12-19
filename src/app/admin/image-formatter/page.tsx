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
    Select,
    useToast,
    VStack,
    HStack,
    Badge,
    Input,
    FormControl,
    FormLabel,
    Checkbox,
    Tabs,
    TabList,
    TabPanels,
    Tab,
    TabPanel,
    Alert,
    AlertIcon,
    SimpleGrid,
} from '@chakra-ui/react';
import { useCallback, useState, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import { MdCloudUpload, MdImage, MdDownload, MdDelete, MdPhoneIphone, MdAndroid, MdLayers, MdCheckCircle } from 'react-icons/md';
import JSZip from 'jszip';
import { useLanguage } from '../../../contexts/LanguageContext';

// --- CONFIGURATION ---

const ANDROID_CONFIG = [
    { path: 'android/launcher/mdpi/ic_launcher.png', size: 48 },
    { path: 'android/launcher/hdpi/ic_launcher.png', size: 72 },
    { path: 'android/launcher/xhdpi/ic_launcher.png', size: 96 },
    { path: 'android/launcher/xxhdpi/ic_launcher.png', size: 144 },
    { path: 'android/launcher/xxxhdpi/ic_launcher.png', size: 192 },
    // Adaptive - Simplified to just resizing the icon for foreground
    { path: 'android/adaptive/foreground.png', size: 432, pad: 0 },
    // Play Store
    { path: 'android/playstore/icon_512.png', size: 512 },
];

const IOS_CONFIG = [
    // App Store
    { path: 'ios/appstore/1024.png', size: 1024 },
    // iPhone
    { path: 'ios/iphone/notification/20.png', size: 20 },
    { path: 'ios/iphone/notification/40.png', size: 40 }, // @2x
    { path: 'ios/iphone/notification/60.png', size: 60 }, // @3x
    { path: 'ios/iphone/settings/29.png', size: 29 },
    { path: 'ios/iphone/settings/58.png', size: 58 }, // @2x
    { path: 'ios/iphone/settings/87.png', size: 87 }, // @3x
    { path: 'ios/iphone/spotlight/40.png', size: 40 },
    { path: 'ios/iphone/spotlight/80.png', size: 80 }, // @2x
    { path: 'ios/iphone/spotlight/120.png', size: 120 }, // @3x
    { path: 'ios/iphone/appicon/60.png', size: 60 }, // @2x (iOS 12-16 uses 120/180 but older devices use 60)
    { path: 'ios/iphone/appicon/120.png', size: 120 }, // @2x
    { path: 'ios/iphone/appicon/180.png', size: 180 }, // @3x
    // iPad
    { path: 'ios/ipad/notification/20.png', size: 20 },
    { path: 'ios/ipad/notification/40.png', size: 40 },
    { path: 'ios/ipad/settings/29.png', size: 29 },
    { path: 'ios/ipad/settings/58.png', size: 58 },
    { path: 'ios/ipad/spotlight/40.png', size: 40 },
    { path: 'ios/ipad/spotlight/80.png', size: 80 },
    { path: 'ios/ipad/appicon/76.png', size: 76 },
    { path: 'ios/ipad/appicon/152.png', size: 152 },
    { path: 'ios/ipad/pro/167.png', size: 167 },
];


export default function ImageFormatter() {
    // --- COMMON HOOKS & STYLES ---
    const { language, t } = useLanguage();
    const toast = useToast();
    const textColor = useColorModeValue('secondaryGray.900', 'white');
    const brandColor = useColorModeValue('brand.500', 'brand.400');
    const cardBg = useColorModeValue('white', 'navy.800');
    const grayText = useColorModeValue('gray.500', 'gray.400');
    const dropZoneBg = useColorModeValue('gray.50', 'navy.700');
    const dropZoneBorder = useColorModeValue('gray.200', 'whiteAlpha.200');
    const inputBg = useColorModeValue('secondaryGray.300', 'navy.900');

    // Hydration fix
    const [isMounted, setIsMounted] = useState(false);

    useEffect(() => {
        setIsMounted(true);
    }, []);

    // ==========================================
    // SIMPLE CONVERTER STATE
    // ==========================================
    const [simpleFile, setSimpleFile] = useState<File | null>(null);
    const [simplePreview, setSimplePreview] = useState<string | null>(null);
    const [targetFormat, setTargetFormat] = useState<string>('image/png');
    const [simpleConverting, setSimpleConverting] = useState(false);
    const [width, setWidth] = useState<number | ''>('');
    const [height, setHeight] = useState<number | ''>('');
    const [originalDimensions, setOriginalDimensions] = useState<{ w: number, h: number } | null>(null);
    const [keepAspectRatio, setKeepAspectRatio] = useState(true);

    // ==========================================
    // MOBILE GENERATOR STATE
    // ==========================================
    const [mobileFile, setMobileFile] = useState<File | null>(null);
    const [mobilePreview, setMobilePreview] = useState<string | null>(null);
    const [mobileGenerating, setMobileGenerating] = useState(false);
    const [bgColor, setBgColor] = useState('#ffffff');
    const [useTransparentBg, setUseTransparentBg] = useState(true);


    // ==========================================
    // SIMPLE CONVERTER LOGIC
    // ==========================================
    const onDropSimple = useCallback((acceptedFiles: File[]) => {
        const file = acceptedFiles[0];
        if (file) {
            setSimpleFile(file);
            const objectUrl = URL.createObjectURL(file);
            setSimplePreview(objectUrl);

            const img = document.createElement('img');
            img.onload = () => {
                setOriginalDimensions({ w: img.width, h: img.height });
                setWidth(img.width);
                setHeight(img.height);
            };
            img.src = objectUrl;

            // Default format
            if (file.type === 'image/png') setTargetFormat('image/jpeg');
            else setTargetFormat('image/png');
        }
    }, []);

    const { getRootProps: getSimpleRoot, getInputProps: getSimpleInput, isDragActive: isSimpleDrag } = useDropzone({
        onDrop: onDropSimple,
        accept: { 'image/*': [] },
        maxFiles: 1,
        multiple: false
    });

    const handleSimpleConvert = async () => {
        if (!simpleFile || !simplePreview) return;
        setSimpleConverting(true);
        try {
            const img = document.createElement('img');
            img.src = simplePreview;
            await new Promise((resolve) => { img.onload = resolve; });

            const canvas = document.createElement('canvas');
            canvas.width = (typeof width === 'number' ? width : img.width);
            canvas.height = (typeof height === 'number' ? height : img.height);
            const ctx = canvas.getContext('2d');
            if (!ctx) throw new Error('No canvas context');

            if (targetFormat === 'image/jpeg' || targetFormat === 'image/bmp') {
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
            }

            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            const mimeType = targetFormat === 'image/x-icon' ? 'image/png' : targetFormat;

            canvas.toBlob((blob) => {
                if (!blob) throw new Error('Conversion failed');
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                const originalName = simpleFile.name.substring(0, simpleFile.name.lastIndexOf('.')) || simpleFile.name;
                let ext = mimeType.split('/')[1];
                if (targetFormat === 'image/x-icon') ext = 'ico';

                link.download = `${originalName}_formatted.${ext}`;
                link.href = url;
                link.click();
                URL.revokeObjectURL(url);

                toast({ title: 'Success', status: 'success', duration: 3000 });
                setSimpleConverting(false);
            }, mimeType, 0.9);

        } catch (error) {
            toast({ title: 'Error', description: 'Failed to convert', status: 'error' });
            setSimpleConverting(false);
        }
    };

    const handleWidthChange = (val: string) => {
        const newW = parseInt(val) || '';
        setWidth(newW);
        if (keepAspectRatio && originalDimensions && newW !== '') {
            setHeight(Math.round(newW * (originalDimensions.h / originalDimensions.w)));
        }
    };
    const handleHeightChange = (val: string) => {
        const newH = parseInt(val) || '';
        setHeight(newH);
        if (keepAspectRatio && originalDimensions && newH !== '') {
            setWidth(Math.round(newH * (originalDimensions.w / originalDimensions.h)));
        }
    };

    // ==========================================
    // MOBILE GENERATOR LOGIC
    // ==========================================
    const onDropMobile = useCallback((acceptedFiles: File[]) => {
        const file = acceptedFiles[0];
        if (file) {
            setMobileFile(file);
            const objectUrl = URL.createObjectURL(file);
            setMobilePreview(objectUrl);

            // Check dimensions
            const img = document.createElement('img');
            img.onload = () => {
                if (img.width < 1024 || img.height < 1024) {
                    toast({
                        title: 'Low Resolution',
                        description: 'For best results, upload an image at least 1024x1024px.',
                        status: 'warning',
                        duration: 5000,
                        isClosable: true,
                    });
                }
            };
            img.src = objectUrl;
        }
    }, [toast]);

    const { getRootProps: getMobileRoot, getInputProps: getMobileInput, isDragActive: isMobileDrag } = useDropzone({
        onDrop: onDropMobile,
        accept: { 'image/*': [] },
        maxFiles: 1,
        multiple: false
    });

    const generateIcons = async () => {
        if (!mobileFile || !mobilePreview) return;
        setMobileGenerating(true);

        try {
            const zip = new JSZip();
            const img = document.createElement('img');
            img.src = mobilePreview;
            await new Promise((resolve) => { img.onload = resolve; });

            // Helper to add file to zip
            const addToZip = (blob: Blob, path: string) => {
                zip.file(path, blob);
            };

            const resizeAndAdd = async (w: number, h: number, path: string, pad = false, forFeature = false) => {
                const canvas = document.createElement('canvas');
                canvas.width = w;
                canvas.height = h;
                const ctx = canvas.getContext('2d');
                if (!ctx) return;

                // Background
                if (!useTransparentBg || forFeature) {
                    ctx.fillStyle = bgColor;
                    ctx.fillRect(0, 0, w, h);
                }

                // Draw Logic
                if (forFeature) {
                    // Center the icon, keeping aspect ratio, maybe 50% height of canvas?
                    const scale = Math.min(w, h) * 0.5 / Math.max(img.width, img.height);
                    const dh = img.height * scale;
                    const dw = img.width * scale;
                    const dx = (w - dw) / 2;
                    const dy = (h - dh) / 2;
                    ctx.drawImage(img, dx, dy, dw, dh);
                } else if (pad) {
                    // Center with padding (for adaptive foreground or similar if defined)
                    // Currently used for adaptive 432x432 where we might want safety
                    // But typically safe area is central 66px diameter in 108px area.. 
                    // Let's just fit contain with some margin?
                    const scale = Math.min(w, h) * 0.8 / Math.max(img.width, img.height); // 80% size
                    const dh = img.height * scale;
                    const dw = img.width * scale;
                    const dx = (w - dw) / 2;
                    const dy = (h - dh) / 2;
                    ctx.drawImage(img, dx, dy, dw, dh);
                } else {
                    // Default Stretch/Fit
                    ctx.drawImage(img, 0, 0, w, h);
                }

                const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
                if (blob) addToZip(blob, path);
            };

            // 1. Android Standard Icons
            for (const c of ANDROID_CONFIG) {
                await resizeAndAdd(c.size, c.size, c.path, !!c.pad);
            }
            // 2. Android Play Store Special
            await resizeAndAdd(1024, 500, 'android/playstore/feature_graphic_1024x500.png', false, true);
            await resizeAndAdd(1800, 1200, 'android/playstore/promo_1800x1200.png', false, true);
            // Background for Adaptive
            const bgCanvas = document.createElement('canvas');
            bgCanvas.width = 432;
            bgCanvas.height = 432;
            const bgCtx = bgCanvas.getContext('2d');
            if (bgCtx) {
                bgCtx.fillStyle = useTransparentBg ? '#FFFFFF' : bgColor; // Adaptive bg usually solid
                bgCtx.fillRect(0, 0, 432, 432);
                const bgBlob = await new Promise<Blob | null>(r => bgCanvas.toBlob(r, 'image/png'));
                if (bgBlob) addToZip(bgBlob, 'android/adaptive/background.png');
            }


            // 3. iOS Icons
            for (const c of IOS_CONFIG) {
                await resizeAndAdd(c.size, c.size, c.path);
            }

            // 4. Universal Sources
            zip.file('universal/source_original.png', mobileFile);
            // Could add others like square preview

            // Generate Zip
            const content = await zip.generateAsync({ type: 'blob' });
            const link = document.createElement('a');
            link.href = URL.createObjectURL(content);
            link.download = 'AppIcons_Bundle.zip';
            link.click();

            toast({ title: 'Icons Generated!', status: 'success', duration: 3000 });

        } catch (e: any) {
            console.error(e);
            toast({ title: 'Generation Failed', description: e.message, status: 'error' });
        } finally {
            setMobileGenerating(false);
        }
    };


    return (
        <Box pt={{ base: '130px', md: '80px', xl: '80px' }}>
            <Flex direction="column" align="center" justify="center" mb="40px">
                <HStack spacing={3} mb="10px">
                    <Heading color={textColor} fontSize="3xl" fontWeight="800">
                        {t('image.title')}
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

                <Box w="100%" maxW="1200px" mt="20px">
                    <Tabs id="image-formatter-tabs" isFitted variant="soft-rounded" colorScheme="brand">
                        <TabList mb="1em" bg={cardBg} p="10px" borderRadius="20px" boxShadow="lg">
                            <Tab _selected={{ color: 'white', bg: brandColor }}><Icon as={MdImage} mr="2" /> {t('image.simpleConverter')}</Tab>
                            <Tab _selected={{ color: 'white', bg: brandColor }}><Icon as={MdPhoneIphone} mr="2" /> {t('image.mobileGenerator')}</Tab>
                        </TabList>

                        <TabPanels>
                            {/* --- TAB 1: SIMPLE CONVERTER --- */}
                            <TabPanel p="0">
                                <Flex direction={{ base: 'column', md: 'row' }} gap="40px" justify="center">
                                    {/* Upload/Preview */}
                                    <Card
                                        bg={cardBg}
                                        p="30px"
                                        boxShadow="lg"
                                        borderRadius="30px"
                                        flex="1"
                                        alignItems="center"
                                        justifyContent="center"
                                        minH="400px"
                                        {...getSimpleRoot()}
                                        border="3px dashed"
                                        borderColor={isSimpleDrag ? brandColor : dropZoneBorder}
                                        cursor="pointer"
                                        transition="all 0.3s"
                                        _hover={{ borderColor: brandColor, bg: dropZoneBg }}
                                    >
                                        <input {...getSimpleInput()} />
                                        {simplePreview ? (
                                            <VStack>
                                                <Image src={simplePreview} alt="Selected image preview" maxH="300px" borderRadius="xl" shadow="md" />
                                                <Text fontSize="sm" color={grayText} mt="2">{simpleFile?.name} ({(simpleFile?.size! / 1024 / 1024).toFixed(2)} MB)</Text>
                                                <Button size="sm" colorScheme="red" onClick={(e) => { e.stopPropagation(); setSimpleFile(null); setSimplePreview(null); }}>{t('image.remove')}</Button>
                                            </VStack>
                                        ) : (
                                            <VStack>
                                                <Image src="/img/dashboards/upload.gif" alt="" boxSize="80px" objectFit="contain" />
                                                <Text fontSize="xl" fontWeight="bold" color={textColor}>{t('image.dropImageHere')}</Text>
                                                <Text color={grayText}>{t('image.supportedFormats')}</Text>
                                            </VStack>
                                        )}
                                    </Card>

                                    {/* Controls */}
                                    <Card bg={cardBg} p="30px" boxShadow="lg" borderRadius="30px" flex="0.6" h="fit-content">
                                        <Text fontSize="lg" fontWeight="bold" mb="4" color={textColor}>{t('image.settings')}</Text>
                                        <VStack spacing="4" align="stretch">
                                            <FormControl>
                                                <FormLabel>{t('image.format')}</FormLabel>
                                                <Select value={targetFormat} onChange={(e) => setTargetFormat(e.target.value)} borderRadius="15px">
                                                    <option value="image/png">PNG</option>
                                                    <option value="image/jpeg">JPG</option>
                                                    <option value="image/webp">WEBP</option>
                                                    <option value="image/x-icon">ICO</option>
                                                </Select>
                                            </FormControl>

                                            <HStack>
                                                <FormControl>
                                                    <FormLabel>{t('image.width')}</FormLabel>
                                                    <Input type="number" value={width} onChange={(e) => handleWidthChange(e.target.value)} borderRadius="15px" />
                                                </FormControl>
                                                <FormControl>
                                                    <FormLabel>{t('image.height')}</FormLabel>
                                                    <Input type="number" value={height} onChange={(e) => handleHeightChange(e.target.value)} borderRadius="15px" />
                                                </FormControl>
                                            </HStack>

                                            <Checkbox isChecked={keepAspectRatio} onChange={(e) => setKeepAspectRatio(e.target.checked)} colorScheme="brand">
                                                {t('image.keepAspectRatio')}
                                            </Checkbox>

                                            <Button
                                                onClick={handleSimpleConvert}
                                                isLoading={simpleConverting}
                                                colorScheme="brand"
                                                size="lg"
                                                borderRadius="xl"
                                                isDisabled={!simpleFile}
                                                leftIcon={<Icon as={MdDownload} />}
                                            >
                                                {t('image.convertNow')}
                                            </Button>
                                        </VStack>
                                    </Card>
                                </Flex>
                            </TabPanel>

                            {/* --- TAB 2: MOBILE GENERATOR --- */}
                            <TabPanel p="0">
                                <Flex direction={{ base: 'column', lg: 'row' }} gap="40px" justify="center">
                                    {/* Upload Area */}
                                    <Card
                                        bg={cardBg}
                                        p="30px"
                                        boxShadow="lg"
                                        borderRadius="30px"
                                        flex="1"
                                        alignItems="center"
                                        justifyContent="center"
                                        minH="400px"
                                        {...getMobileRoot()}
                                        border="3px dashed"
                                        borderColor={isMobileDrag ? brandColor : dropZoneBorder}
                                        cursor="pointer"
                                        transition="all 0.3s"
                                        _hover={{ borderColor: brandColor, bg: dropZoneBg }}
                                        position="relative"
                                        overflow="hidden"
                                    >
                                        <input {...getMobileInput()} />

                                        {mobilePreview ? (
                                            <VStack spacing={4}>
                                                <Box position="relative">
                                                    <Image src={mobilePreview} alt="App icon preview" boxSize="200px" objectFit="contain" borderRadius="xl" shadow="lg" bg="gray.100" />
                                                    <Icon as={MdCheckCircle} color="green.400" position="absolute" top="-10px" right="-10px" boxSize="30px" bg="white" borderRadius="full" />
                                                </Box>
                                                <VStack spacing={0}>
                                                    <Text fontSize="lg" fontWeight="bold" color={textColor}>{mobileFile?.name}</Text>
                                                    <Text color={grayText}>{(mobileFile?.size! / 1024 / 1024).toFixed(2)} MB</Text>
                                                </VStack>
                                                <Button size="sm" colorScheme="red" variant="ghost" onClick={(e) => { e.stopPropagation(); setMobileFile(null); setMobilePreview(null); }}>
                                                    {t('image.changeImage')}
                                                </Button>
                                            </VStack>
                                        ) : (
                                            <VStack spacing={4}>
                                                <Box p="4" bg="brand.50" borderRadius="full">
                                                    <Icon as={MdLayers} boxSize="50px" color={brandColor} />
                                                </Box>
                                                <Text fontSize="xl" fontWeight="bold" color={textColor}>{t('image.uploadMasterIcon')}</Text>
                                                <Text color={grayText} textAlign="center" maxW="300px">
                                                    {t('image.uploadDesc')}
                                                </Text>
                                            </VStack>
                                        )}
                                    </Card>

                                    {/* Config & Action */}
                                    <VStack flex="0.8" align="stretch" spacing={6}>
                                        <Card bg={cardBg} p="30px" borderRadius="30px" boxShadow="lg">
                                            <Heading size="md" mb="4" color={textColor}>{t('image.configuration')}</Heading>

                                            <VStack align="stretch" spacing={4}>
                                                <FormControl display="flex" alignItems="center">
                                                    <FormLabel mb="0" flex="1">{t('image.background')}</FormLabel>
                                                    <HStack>
                                                        <Checkbox
                                                            isChecked={useTransparentBg}
                                                            onChange={(e) => setUseTransparentBg(e.target.checked)}
                                                            isDisabled={!useTransparentBg && bgColor === 'transparent'}
                                                        >
                                                            {t('image.transparent')}
                                                        </Checkbox>
                                                        {!useTransparentBg && (
                                                            <Input
                                                                type="color"
                                                                w="50px"
                                                                p="0"
                                                                border="none"
                                                                value={bgColor}
                                                                onChange={(e) => setBgColor(e.target.value)}
                                                            />
                                                        )}
                                                    </HStack>
                                                </FormControl>

                                                <Alert status="info" borderRadius="xl">
                                                    <AlertIcon />
                                                    <Box>
                                                        <Text fontSize="sm" fontWeight="bold">{t('image.outputsIncluded')}</Text>
                                                        <Text fontSize="xs" mt="1" whiteSpace="pre-line">
                                                            {t('image.outputsDesc')}
                                                        </Text>
                                                    </Box>
                                                </Alert>
                                            </VStack>
                                        </Card>

                                        <Button
                                            h="70px"
                                            fontSize="xl"
                                            colorScheme="brand"
                                            borderRadius="24px"
                                            onClick={generateIcons}
                                            isLoading={mobileGenerating}
                                            loadingText="Generating Assets..."
                                            isDisabled={!mobileFile}
                                            boxShadow="xl"
                                            _hover={{ transform: "translateY(-2px)", boxShadow: "2xl" }}
                                            rightIcon={<Icon as={MdDownload} />}
                                        >
                                            {t('image.generateAppBundle')}
                                        </Button>
                                    </VStack>
                                </Flex>
                            </TabPanel>
                        </TabPanels>
                    </Tabs>
                </Box>
            </Flex>
        </Box>
    );
}
