'use client';
import {
    Box,
    Button,
    Flex,
    Icon,
    Text,
    useColorModeValue,
    SimpleGrid,
    useToast,
    Heading,
    Card,
    Input,
    InputGroup,
    InputRightElement,
    Badge,
    Tabs,
    TabList,
    TabPanels,
    Tab,
    TabPanel,
    Textarea,
    VStack,
    Image,
    HStack,
    Progress,
} from '@chakra-ui/react';
import React, { useState, useEffect, useRef } from 'react';
import {
    MdSearch,
    MdCloudDownload,
    MdMusicNote,
    MdVideocam,
    MdCheckCircle,
    MdDownloading,
    MdMovie,
    MdPlaylistAdd,
    MdDelete,
} from 'react-icons/md';
import { useLanguage } from '../../../contexts/LanguageContext';

type VideoFormat = {
    formatId: string;
    ext: string;
    resolution: string;
    filesize: number;
    videoCodec: string;
    audioCodec: string;
    quality: string;
    type: 'video' | 'audio';
    hasAudio: boolean;
    hasVideo: boolean;
};

type VideoInfo = {
    url?: string;
    title: string;
    thumbnail: string;
    duration: number;
    author: string;
    formats: VideoFormat[];
};

type QueueItem = {
    id: string;
    url: string;
    status: 'idle' | 'fetching' | 'ready' | 'downloading' | 'completed' | 'error';
    info?: VideoInfo;
    error?: string;
    progress: number;
    selectedFormatId?: string;
};

export default function YoutubeDownloader() {
    const { language, t } = useLanguage();
    const [isElectron, setIsElectron] = useState(false);
    const [isMounted, setIsMounted] = useState(false);

    // Chakra Color Mode
    const textColor = useColorModeValue('secondaryGray.900', 'white');
    const cardBg = useColorModeValue('white', 'navy.800');
    const brandColor = useColorModeValue('brand.500', 'brand.400');
    const inputBg = useColorModeValue('secondaryGray.300', 'navy.900');
    const grayText = useColorModeValue('gray.500', 'gray.400');
    const dropZoneBorder = useColorModeValue('gray.200', 'whiteAlpha.200');

    const toast = useToast();

    // Single Download State
    const [singleUrl, setSingleUrl] = useState('');
    const [singleLoading, setSingleLoading] = useState(false);
    const [singleDownloading, setSingleDownloading] = useState(false);
    const [singleVideoInfo, setSingleVideoInfo] = useState<VideoInfo | null>(null);
    const [downloadingFormatId, setDownloadingFormatId] = useState<string | null>(null);
    const [downloadProgress, setDownloadProgress] = useState<number>(0);

    // Batch Download State
    const [urlsInput, setUrlsInput] = useState('');
    const [queue, setQueue] = useState<QueueItem[]>([]);
    const [processingQueue, setProcessingQueue] = useState(false);

    // Ref for animation cleanup
    const progressRef = useRef<number>(0);
    const animationRef = useRef<number | null>(null);

    useEffect(() => {
        setIsMounted(true);
        setIsElectron(!!window?.electronAPI);

        // Listen for download progress from Electron
        if (window?.electronAPI?.youtube?.onProgress) {
            window.electronAPI.youtube.onProgress((data: { progress: number }) => {
                setDownloadProgress(data.progress);
            });
        }
    }, []);

    const formatDuration = (seconds: number) => {
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = seconds % 60;
        return h > 0 ? `${h}h ${m}m ${s}s` : `${m}m ${s}s`;
    };

    const formatBytes = (bytes: number) => {
        if (!bytes || bytes === 0) return 'N/A';
        const k = 1024;
        const units = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + units[i];
    };

    const handleSingleSearch = async () => {
        if (!singleUrl.trim()) {
            toast({ title: t('youtube.urlLabel') + ' required', status: 'warning' });
            return;
        }

        setSingleLoading(true);
        setSingleVideoInfo(null);
        try {
            if (isElectron && window.electronAPI) {
                const info = await window.electronAPI.youtube.getInfo(singleUrl);
                if (info.error) throw new Error(info.error);
                setSingleVideoInfo(info);
            } else {
                const response = await fetch('/api/downloader/youtube/info', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ url: singleUrl })
                });

                if (!response.ok) {
                    const errorData = await response.json();
                    throw new Error(errorData.error || 'Failed to fetch video info');
                }
                const data = await response.json();
                setSingleVideoInfo(data);
            }
        } catch (error: any) {
            toast({ title: 'Error', description: error.message, status: 'error' });
        } finally {
            setSingleLoading(false);
        }
    };

    const handleSingleDownload = async (formatId: string, ext: string) => {
        if (!singleUrl || !singleVideoInfo) return;
        setSingleDownloading(true);
        setDownloadingFormatId(formatId);
        setDownloadProgress(0);

        try {
            const selectedFormat = singleVideoInfo.formats.find(f => f.formatId === formatId);

            if (isElectron && window.electronAPI) {
                let finalFormatId = formatId;
                if (selectedFormat && selectedFormat.type === 'video' && !selectedFormat.hasAudio) {
                    finalFormatId = `${formatId}+bestaudio`;
                }
                const result = await window.electronAPI.youtube.download({
                    url: singleUrl,
                    formatId: finalFormatId,
                    title: singleVideoInfo.title
                });
                if (result.success) {
                    setDownloadProgress(100);
                    toast({ title: t('youtube.completed'), status: 'success' });
                }
                setSingleDownloading(false);
                setDownloadingFormatId(null);
                setDownloadProgress(0);
            } else {
                // For web, simulate progress while server processes
                const apiUrl = `/api/downloader/youtube/download?url=${encodeURIComponent(singleUrl)}&itag=${formatId}&title=${encodeURIComponent(singleVideoInfo.title)}`;

                // Reset and start progress animation
                progressRef.current = 0;
                setDownloadProgress(0);

                // Very slow progress animation to match real download time
                // Target: ~60 seconds to reach 95%, then show "Finishing..."
                const intervalId = setInterval(() => {
                    if (progressRef.current < 95) {
                        // Very slow base increment: 0.1-0.25% per 100ms
                        const speedFactor = 1 - (progressRef.current / 150);
                        const baseIncrement = 0.08 + Math.random() * 0.15; // Even slower
                        const increment = baseIncrement * speedFactor;
                        progressRef.current = Math.min(progressRef.current + increment, 95);
                        setDownloadProgress(Math.round(progressRef.current));
                    } else {
                        // At 95%, show "Finishing..." status by setting to 99
                        // The UI will check for 99 and show "Finishing..." text
                        progressRef.current = 99;
                        setDownloadProgress(99);
                    }
                }, 100);

                // Trigger download immediately via iframe
                const iframe = document.createElement('iframe');
                iframe.style.display = 'none';
                iframe.src = apiUrl;
                document.body.appendChild(iframe);

                // Maximum animation time: 90 seconds (for very large files)
                setTimeout(() => {
                    clearInterval(intervalId);
                    progressRef.current = 100;
                    setDownloadProgress(100);

                    toast({ title: t('youtube.downloading'), status: 'success', duration: 5000 });

                    // Reset UI after completion
                    setTimeout(() => {
                        setSingleDownloading(false);
                        setDownloadingFormatId(null);
                        setDownloadProgress(0);
                        progressRef.current = 0;
                        if (iframe.parentNode) {
                            document.body.removeChild(iframe);
                        }
                    }, 2000);
                }, 90000); // 90 seconds max animation time
            }
        } catch (error: any) {
            toast({ title: 'Error', status: 'error' });
            setSingleDownloading(false);
            setDownloadingFormatId(null);
            setDownloadProgress(0);
        }
    };

    const sendToJDownloader = async (url: string, title?: string) => {
        try {
            await fetch('http://127.0.0.1:9666/flash/add', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: `urls=${encodeURIComponent(url)}&package=${encodeURIComponent(title || 'YouTube')}`,
                mode: 'no-cors',
            });
            toast({ title: t('youtube.sendToJD'), status: 'success', duration: 5000 });
        } catch (e) {
            if (navigator.clipboard) {
                await navigator.clipboard.writeText(url);
                toast({ title: 'Link copied to clipboard', status: 'warning', duration: 5000 });
            }
        }
    };

    const handleBatchProcessInput = () => {
        const links = urlsInput.split('\n').map(l => l.trim()).filter(l => l.length > 0);
        if (links.length === 0) {
            toast({ title: 'No links found', status: 'warning' });
            return;
        }

        const newQueueItems: QueueItem[] = links.map(url => ({
            id: Math.random().toString(36).substr(2, 9),
            url,
            status: 'idle',
            progress: 0
        }));

        setQueue(prev => [...prev, ...newQueueItems]);
        setUrlsInput('');
        toast({ title: `${links.length} links added`, status: 'success' });
    };

    const removeFromQueue = (id: string) => {
        setQueue(prev => prev.filter(item => item.id !== id));
    };

    const handleBatchDownload = async () => {
        if (queue.length === 0) return;

        const pendingItems = queue.filter(q => q.status !== 'completed');
        if (pendingItems.length === 0) return;

        setProcessingQueue(true);

        for (let i = 0; i < pendingItems.length; i++) {
            const item = pendingItems[i];

            setQueue(prev => prev.map(q =>
                q.id === item.id ? { ...q, status: 'downloading' as const } : q
            ));

            const apiUrl = `/api/downloader/youtube/download?url=${encodeURIComponent(item.url)}&itag=best&title=Video-${i + 1}`;

            const link = document.createElement('a');
            link.href = apiUrl;
            link.download = '';
            link.style.display = 'none';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            await new Promise(resolve => setTimeout(resolve, 3000));

            setQueue(prev => prev.map(q =>
                q.id === item.id ? { ...q, status: 'completed' as const } : q
            ));

            if (i < pendingItems.length - 1) {
                await new Promise(resolve => setTimeout(resolve, 2000));
            }
        }

        setProcessingQueue(false);
        toast({ title: t('youtube.completed'), status: 'success' });
    };

    const downloadQueueItem = async (id: string) => {
        const item = queue.find(q => q.id === id);
        if (!item) return;

        setQueue(prev => prev.map(q =>
            q.id === id ? { ...q, status: 'downloading' as const } : q
        ));

        const apiUrl = `/api/downloader/youtube/download?url=${encodeURIComponent(item.url)}&itag=best&title=YouTubeVideo`;
        window.location.href = apiUrl;

        setTimeout(() => {
            setQueue(prev => prev.map(q =>
                q.id === id ? { ...q, status: 'completed' as const } : q
            ));
        }, 5000);
    };

    const sendBatchToJDownloader = async () => {
        if (queue.length === 0) return;
        const urls = queue.map(item => item.url).join('\n');

        try {
            await fetch('http://127.0.0.1:9666/flash/add', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: `urls=${encodeURIComponent(urls)}&package=${encodeURIComponent('YouTube Batch')}`,
                mode: 'no-cors',
            });
            toast({ title: t('youtube.sendToJD'), status: 'success' });
            setQueue(prev => prev.map(q => ({ ...q, status: 'completed' as const })));
        } catch (e) {
            if (navigator.clipboard) {
                await navigator.clipboard.writeText(urls);
                toast({ title: 'Links copied', status: 'warning' });
            }
        }
    };

    return (
        <Box pt={{ base: '130px', md: '80px', xl: '80px' }}>
            <Flex direction="column" align="center" justify="center" mb="40px">
                {/* Header with Language Badge */}
                <HStack spacing={3} mb="10px">
                    <Heading color={textColor} fontSize="3xl" fontWeight="800">
                        {t('youtube.title')}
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
                <Text color={grayText} fontSize="md" mb="20px">
                    {t('youtube.description')}
                </Text>

                <Box w="100%" maxW="1200px">
                    <Tabs id="youtube-tabs" isFitted variant="soft-rounded" colorScheme="brand">
                        <TabList mb="1em" bg={cardBg} p="10px" borderRadius="20px" boxShadow="lg">
                            <Tab _selected={{ color: 'white', bg: brandColor }}>
                                <Icon as={MdMovie} mr="2" /> {t('youtube.singleVideo')}
                            </Tab>
                            <Tab _selected={{ color: 'white', bg: brandColor }}>
                                <Icon as={MdPlaylistAdd} mr="2" /> {t('youtube.batchDownload')}
                            </Tab>
                        </TabList>

                        <TabPanels>
                            {/* SINGLE VIDEO TAB */}
                            <TabPanel p="0">
                                <Flex direction={{ base: 'column', lg: 'row' }} gap="40px" justify="center">
                                    {/* Input Section */}
                                    <Card bg={cardBg} p="30px" boxShadow="lg" borderRadius="30px" flex="1">
                                        <Text fontSize="lg" fontWeight="bold" mb="4" color={textColor}>
                                            {t('youtube.urlLabel')}
                                        </Text>
                                        <InputGroup size="lg" mb="20px">
                                            <Input
                                                placeholder={t('youtube.urlPlaceholder')}
                                                value={singleUrl}
                                                onChange={(e) => setSingleUrl(e.target.value)}
                                                bg={inputBg}
                                                borderRadius="15px"
                                                border="none"
                                                h="60px"
                                                fontSize="md"
                                            />
                                            <InputRightElement w="70px" h="100%" p="5px">
                                                <Button
                                                    w="100%"
                                                    h="100%"
                                                    onClick={handleSingleSearch}
                                                    isLoading={singleLoading}
                                                    colorScheme="brand"
                                                    borderRadius="12px"
                                                >
                                                    <Icon as={MdSearch} boxSize={6} />
                                                </Button>
                                            </InputRightElement>
                                        </InputGroup>

                                        {singleUrl && (
                                            <Button
                                                w="full"
                                                colorScheme="telegram"
                                                leftIcon={<Icon as={MdCloudDownload} />}
                                                onClick={() => sendToJDownloader(singleUrl, singleVideoInfo?.title)}
                                                borderRadius="15px"
                                                size="lg"
                                                mb="20px"
                                            >
                                                {t('youtube.sendToJD')}
                                            </Button>
                                        )}

                                        {/* Video Info */}
                                        {singleVideoInfo && (
                                            <Box>
                                                <Flex gap={4} mb={4} align="start">
                                                    <Image
                                                        src={singleVideoInfo.thumbnail}
                                                        alt={singleVideoInfo.title}
                                                        borderRadius="xl"
                                                        w="180px"
                                                        h="100px"
                                                        objectFit="cover"
                                                    />
                                                    <Box flex={1}>
                                                        <Text fontWeight="bold" fontSize="md" noOfLines={2}>
                                                            {singleVideoInfo.title}
                                                        </Text>
                                                        <Text fontSize="sm" color={grayText}>
                                                            {singleVideoInfo.author}
                                                        </Text>
                                                        <Badge colorScheme="brand" mt={2}>
                                                            {formatDuration(singleVideoInfo.duration)}
                                                        </Badge>
                                                    </Box>
                                                </Flex>

                                                <Text fontWeight="bold" mb={3}>{t('youtube.selectFormat')}</Text>

                                                <Tabs variant="soft-rounded" size="sm" colorScheme="gray">
                                                    <TabList bg={inputBg} p={1} borderRadius="lg" display="inline-flex" mb={3}>
                                                        <Tab borderRadius="md">{t('youtube.video')}</Tab>
                                                        <Tab borderRadius="md">{t('youtube.audio')}</Tab>
                                                    </TabList>
                                                    <TabPanels>
                                                        <TabPanel px={0}>
                                                            <SimpleGrid columns={{ base: 1, md: 2 }} spacing={2}>
                                                                {singleVideoInfo.formats.filter(f => f.type === 'video').map((format, i) => (
                                                                    <Box
                                                                        key={i}
                                                                        position="relative"
                                                                        borderRadius="lg"
                                                                        overflow="hidden"
                                                                        cursor={singleDownloading ? 'not-allowed' : 'pointer'}
                                                                        onClick={() => !singleDownloading && handleSingleDownload(format.formatId, format.ext)}
                                                                        opacity={singleDownloading && downloadingFormatId !== format.formatId ? 0.5 : 1}
                                                                        transition="all 0.2s"
                                                                        _hover={!singleDownloading ? { transform: 'scale(1.02)' } : {}}
                                                                    >
                                                                        {/* Progress Bar Background */}
                                                                        {downloadingFormatId === format.formatId && (
                                                                            <Box
                                                                                position="absolute"
                                                                                top={0}
                                                                                left={0}
                                                                                h="100%"
                                                                                w={`${downloadProgress}%`}
                                                                                bg="green.400"
                                                                                transition="width 0.3s ease"
                                                                                zIndex={0}
                                                                            />
                                                                        )}

                                                                        {/* Content */}
                                                                        <Flex
                                                                            justify="space-between"
                                                                            align="center"
                                                                            py={2}
                                                                            px={3}
                                                                            bg={downloadingFormatId === format.formatId ? 'transparent' : inputBg}
                                                                            position="relative"
                                                                            zIndex={1}
                                                                            border="2px solid"
                                                                            borderColor={downloadingFormatId === format.formatId ? 'green.400' : 'transparent'}
                                                                            borderRadius="lg"
                                                                            _hover={{ borderColor: !singleDownloading ? brandColor : 'transparent' }}
                                                                        >
                                                                            <VStack align="start" spacing={0}>
                                                                                <Text fontWeight="bold" fontSize="sm" color={downloadingFormatId === format.formatId ? 'white' : textColor}>
                                                                                    {format.quality.replace(' (No Sound)', '')}
                                                                                </Text>
                                                                                <Text fontSize="xs" color={downloadingFormatId === format.formatId ? 'whiteAlpha.800' : grayText}>
                                                                                    {format.ext}
                                                                                </Text>
                                                                            </VStack>

                                                                            {downloadingFormatId === format.formatId ? (
                                                                                <Text fontSize={downloadProgress >= 99 ? "sm" : "lg"} fontWeight="bold" color="white">
                                                                                    {downloadProgress >= 99 ? t('youtube.finishing') : `${Math.round(downloadProgress)}%`}
                                                                                </Text>
                                                                            ) : (
                                                                                <Text fontSize="xs" color={brandColor} fontWeight="bold">
                                                                                    {formatBytes(format.filesize)}
                                                                                </Text>
                                                                            )}
                                                                        </Flex>
                                                                    </Box>
                                                                ))}
                                                            </SimpleGrid>
                                                        </TabPanel>
                                                        <TabPanel px={0}>
                                                            <SimpleGrid columns={{ base: 1, md: 2 }} spacing={2}>
                                                                {singleVideoInfo.formats.filter(f => f.type === 'audio').map((format, i) => (
                                                                    <Box
                                                                        key={i}
                                                                        position="relative"
                                                                        borderRadius="lg"
                                                                        overflow="hidden"
                                                                        cursor={singleDownloading ? 'not-allowed' : 'pointer'}
                                                                        onClick={() => !singleDownloading && handleSingleDownload(format.formatId, format.ext)}
                                                                        opacity={singleDownloading && downloadingFormatId !== format.formatId ? 0.5 : 1}
                                                                        transition="all 0.2s"
                                                                        _hover={!singleDownloading ? { transform: 'scale(1.02)' } : {}}
                                                                    >
                                                                        {/* Progress Bar Background */}
                                                                        {downloadingFormatId === format.formatId && (
                                                                            <Box
                                                                                position="absolute"
                                                                                top={0}
                                                                                left={0}
                                                                                h="100%"
                                                                                w={`${downloadProgress}%`}
                                                                                bg="green.400"
                                                                                transition="width 0.3s ease"
                                                                                zIndex={0}
                                                                            />
                                                                        )}

                                                                        {/* Content */}
                                                                        <Flex
                                                                            justify="space-between"
                                                                            align="center"
                                                                            py={2}
                                                                            px={3}
                                                                            bg={downloadingFormatId === format.formatId ? 'transparent' : inputBg}
                                                                            position="relative"
                                                                            zIndex={1}
                                                                            border="2px solid"
                                                                            borderColor={downloadingFormatId === format.formatId ? 'green.400' : 'transparent'}
                                                                            borderRadius="lg"
                                                                            _hover={{ borderColor: !singleDownloading ? brandColor : 'transparent' }}
                                                                        >
                                                                            <VStack align="start" spacing={0}>
                                                                                <Text fontWeight="bold" fontSize="sm" color={downloadingFormatId === format.formatId ? 'white' : textColor}>
                                                                                    {format.quality}
                                                                                </Text>
                                                                                <Text fontSize="xs" color={downloadingFormatId === format.formatId ? 'whiteAlpha.800' : grayText}>
                                                                                    {format.ext}
                                                                                </Text>
                                                                            </VStack>

                                                                            {downloadingFormatId === format.formatId ? (
                                                                                <Text fontSize={downloadProgress >= 99 ? "sm" : "lg"} fontWeight="bold" color="white">
                                                                                    {downloadProgress >= 99 ? t('youtube.finishing') : `${Math.round(downloadProgress)}%`}
                                                                                </Text>
                                                                            ) : (
                                                                                <Text fontSize="xs" color={brandColor} fontWeight="bold">
                                                                                    {formatBytes(format.filesize)}
                                                                                </Text>
                                                                            )}
                                                                        </Flex>
                                                                    </Box>
                                                                ))}
                                                            </SimpleGrid>
                                                        </TabPanel>
                                                    </TabPanels>
                                                </Tabs>
                                            </Box>
                                        )}
                                    </Card>
                                </Flex>
                            </TabPanel>

                            {/* BATCH DOWNLOAD TAB */}
                            <TabPanel p="0">
                                <Flex direction={{ base: 'column', lg: 'row' }} gap="40px" justify="center">
                                    {/* Input Area */}
                                    <Card bg={cardBg} p="30px" boxShadow="lg" borderRadius="30px" flex="1">
                                        <Text fontSize="lg" fontWeight="bold" mb="4" color={textColor}>
                                            {t('youtube.batchLinks')}
                                        </Text>
                                        <Textarea
                                            placeholder={t('youtube.batchPlaceholder')}
                                            minH="200px"
                                            bg={inputBg}
                                            borderRadius="15px"
                                            border="none"
                                            value={urlsInput}
                                            onChange={(e) => setUrlsInput(e.target.value)}
                                            mb={4}
                                        />
                                        <Button
                                            colorScheme="brand"
                                            onClick={handleBatchProcessInput}
                                            borderRadius="15px"
                                            size="lg"
                                            w="full"
                                            leftIcon={<Icon as={MdPlaylistAdd} />}
                                        >
                                            {t('youtube.addToQueue')}
                                        </Button>
                                    </Card>

                                    {/* Queue Area */}
                                    {queue.length > 0 && (
                                        <Card bg={cardBg} p="30px" boxShadow="lg" borderRadius="30px" flex="1">
                                            <Flex justify="space-between" align="center" mb={4} wrap="wrap" gap={3}>
                                                <Text fontSize="lg" fontWeight="bold" color={textColor}>
                                                    {t('youtube.queue')} ({queue.length})
                                                </Text>
                                                <HStack wrap="wrap" spacing={2}>
                                                    <Button
                                                        size="sm"
                                                        colorScheme="telegram"
                                                        onClick={sendBatchToJDownloader}
                                                        leftIcon={<Icon as={MdCloudDownload} />}
                                                    >
                                                        {t('youtube.sendToJD')}
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        colorScheme="green"
                                                        onClick={handleBatchDownload}
                                                        isLoading={processingQueue}
                                                        leftIcon={<Icon as={MdCloudDownload} />}
                                                    >
                                                        {t('youtube.directDownload')}
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        colorScheme="red"
                                                        variant="ghost"
                                                        onClick={() => setQueue([])}
                                                    >
                                                        {t('youtube.clearAll')}
                                                    </Button>
                                                </HStack>
                                            </Flex>

                                            <VStack spacing={3} align="stretch" maxH="400px" overflowY="auto">
                                                {queue.map((item, index) => (
                                                    <Flex
                                                        key={index}
                                                        bg={inputBg}
                                                        p={3}
                                                        borderRadius="xl"
                                                        align="center"
                                                        justify="space-between"
                                                    >
                                                        <Box flex={1}>
                                                            <Text fontWeight="bold" noOfLines={1} fontSize="sm">
                                                                {item.url}
                                                            </Text>
                                                            <Badge
                                                                colorScheme={
                                                                    item.status === 'completed' ? 'green' :
                                                                        item.status === 'downloading' ? 'blue' : 'gray'
                                                                }
                                                                borderRadius="full"
                                                                px={2}
                                                                fontSize="xs"
                                                                mt={1}
                                                            >
                                                                {item.status === 'idle' ? t('youtube.waiting') :
                                                                    item.status === 'downloading' ? t('youtube.downloading') :
                                                                        item.status === 'completed' ? t('youtube.completed') : item.status}
                                                            </Badge>
                                                        </Box>
                                                        <HStack>
                                                            {item.status !== 'completed' && item.status !== 'downloading' && (
                                                                <Button
                                                                    size="sm"
                                                                    colorScheme="brand"
                                                                    onClick={() => downloadQueueItem(item.id)}
                                                                >
                                                                    {t('youtube.download')}
                                                                </Button>
                                                            )}
                                                            <Button
                                                                size="sm"
                                                                colorScheme="red"
                                                                variant="ghost"
                                                                onClick={() => removeFromQueue(item.id)}
                                                            >
                                                                <Icon as={MdDelete} />
                                                            </Button>
                                                        </HStack>
                                                    </Flex>
                                                ))}
                                            </VStack>
                                        </Card>
                                    )}
                                </Flex>
                            </TabPanel>
                        </TabPanels>
                    </Tabs>
                </Box>
            </Flex>
        </Box>
    );
}
