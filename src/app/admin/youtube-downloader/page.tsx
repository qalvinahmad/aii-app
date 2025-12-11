'use client';

import {
    Box,
    Flex,
    Text,
    Button,
    Image,
    Icon,
    useColorModeValue,
    SimpleGrid,
    Spinner,
    useToast,
    Badge,
    Heading,
    Card,
    InputRightElement,
    Progress,
    Alert,
    AlertIcon,
    AlertTitle,
    AlertDescription,
    Textarea,
    VStack,
    HStack,
    Divider,
    Tabs,
    TabList,
    TabPanels,
    Tab,
    TabPanel,
    Input,
    InputGroup,
} from '@chakra-ui/react';
import { useState, useEffect } from 'react';
import { MdSearch, MdMusicNote, MdVideocam, MdDelete, MdCheckCircle, MdError, MdDownload, MdPlaylistAdd, MdMovie, MdDownloading } from 'react-icons/md';

// Type definitions for Electron API
// Local declaration removed. Please use src/types/electron.d.ts

type Format = {
    formatId: string;
    quality: string;
    ext: string;
    filesize?: number;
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
    formats: Format[];
};

type QueueItem = {
    id: string; // unique ID
    url: string;
    status: 'idle' | 'fetching' | 'ready' | 'downloading' | 'completed' | 'error';
    info?: VideoInfo;
    error?: string;
    progress: number;
    selectedFormatId?: string; // If auto-selected
};

export default function YoutubeDownloader() {
    const [isElectron, setIsElectron] = useState(false);
    const [ytdlpStatus, setYtdlpStatus] = useState<{ available: boolean; version?: string } | null>(null);

    const textColor = useColorModeValue('secondaryGray.900', 'white');
    const cardBg = useColorModeValue('white', 'navy.800');
    const grayText = useColorModeValue('gray.500', 'gray.400');
    const brandColor = useColorModeValue('brand.500', 'brand.400');
    const inputBg = useColorModeValue('secondaryGray.300', 'navy.900');
    const formatBg = useColorModeValue('gray.50', 'navy.700');

    const toast = useToast();

    // --- SINGLE DOWNLOADER STATE ---
    const [singleUrl, setSingleUrl] = useState('');
    const [singleLoading, setSingleLoading] = useState(false);
    const [singleDownloading, setSingleDownloading] = useState(false);
    const [singleProgress, setSingleProgress] = useState(0);
    const [singleVideoInfo, setSingleVideoInfo] = useState<VideoInfo | null>(null);

    // --- BATCH DOWNLOADER STATE ---
    const [urlsInput, setUrlsInput] = useState('');
    const [queue, setQueue] = useState<QueueItem[]>([]);
    const [processingQueue, setProcessingQueue] = useState(false);
    const [downloadingAll, setDownloadingAll] = useState(false);

    // Check if running in Electron and if yt-dlp is available
    useEffect(() => {
        const checkElectron = async () => {
            if (typeof window !== 'undefined' && window.electronAPI?.isElectron) {
                setIsElectron(true);
                const status = await window.electronAPI.youtube.checkYtDlp();
                setYtdlpStatus(status);
            }
        };
        checkElectron();
    }, []);

    // Listen for download progress from Electron
    useEffect(() => {
        if (isElectron && window.electronAPI) {
            window.electronAPI.youtube.onProgress((data) => {
                // Update Single Download Progress
                if (singleDownloading) {
                    setSingleProgress(data.progress);
                }

                // Update Batch Queue Progress
                // Note: Ideally we need ID to distinguish, allowing overlapped usage
                setQueue(prev => prev.map(item =>
                    item.status === 'downloading' ? { ...item, progress: data.progress } : item
                ));
            });

            return () => {
                window.electronAPI?.youtube.removeProgressListener();
            };
        }
    }, [isElectron, singleDownloading]);

    // --- SINGLE DOWNLOADER FUNCTIONS ---
    const handleSingleSearch = async () => {
        if (!singleUrl) return;

        setSingleLoading(true);
        setSingleVideoInfo(null);

        try {
            let info;
            if (isElectron && window.electronAPI) {
                info = await window.electronAPI.youtube.getInfo(singleUrl);
            } else {
                const response = await fetch('/api/downloader/youtube/info', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ url: singleUrl }),
                });
                const data = await response.json();
                if (!response.ok) throw new Error(data.error || 'Failed to fetch video info');
                info = data;
            }
            setSingleVideoInfo(info);
        } catch (error: any) {
            toast({
                title: 'Error',
                description: error.message,
                status: 'error',
                duration: 5000,
                isClosable: true,
            });
        } finally {
            setSingleLoading(false);
        }
    };

    const handleSingleDownload = async (formatId: string, ext: string) => {
        if (!singleVideoInfo) return;

        if (isElectron && window.electronAPI) {
            setSingleDownloading(true);
            setSingleProgress(0);

            try {
                await window.electronAPI.youtube.download({
                    url: singleUrl,
                    formatId,
                    title: singleVideoInfo.title,
                });
                toast({
                    title: 'Download Complete!',
                    status: 'success',
                    duration: 5000,
                });
            } catch (error: any) {
                console.error(error);
                toast({
                    title: 'Download Error',
                    description: error.message,
                    status: 'error',
                });
            } finally {
                setSingleDownloading(false);
                setSingleProgress(0);
            }
        } else {
            const downloadUrl = `/api/downloader/youtube/download?url=${encodeURIComponent(singleUrl)}&itag=${formatId}&title=${encodeURIComponent(singleVideoInfo.title)}&container=${ext}`;
            window.location.href = downloadUrl;
        }
    };


    // --- BATCH DOWNLOADER FUNCTIONS ---
    const handleBatchProcessInput = async () => {
        if (!urlsInput.trim()) return;

        const links = urlsInput.split('\n').map(l => l.trim()).filter(l => l);
        if (links.length === 0) return;

        const newItems: QueueItem[] = links.map(link => ({
            id: Math.random().toString(36).substr(2, 9),
            url: link,
            status: 'idle',
            progress: 0
        }));

        setQueue(prev => [...prev, ...newItems]);
        setUrlsInput('');

        // Auto-fetch info for new items
        fetchInfoForQueue([...queue, ...newItems]);
    };

    const fetchInfoForQueue = async (currentQueue: QueueItem[]) => {
        setProcessingQueue(true);

        const itemsToProcess = currentQueue.filter(item => item.status === 'idle');

        for (const item of itemsToProcess) {
            setQueue(prev => prev.map(q => q.id === item.id ? { ...q, status: 'fetching' } : q));

            try {
                let info: VideoInfo;
                if (isElectron && window.electronAPI) {
                    info = await window.electronAPI.youtube.getInfo(item.url);
                } else {
                    const response = await fetch('/api/downloader/youtube/info', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ url: item.url }),
                    });
                    const data = await response.json();
                    if (!response.ok) throw new Error(data.error || 'Failed to fetch video info');
                    info = data;
                }
                info.url = item.url;

                const bestFormat = info.formats.find(f => f.hasVideo && f.hasAudio && f.ext === 'mp4')
                    || info.formats.find(f => f.hasVideo && f.hasAudio)
                    || info.formats[0];

                setQueue(prev => prev.map(q => q.id === item.id ? {
                    ...q,
                    status: 'ready',
                    info,
                    selectedFormatId: bestFormat?.formatId
                } : q));

            } catch (error: any) {
                setQueue(prev => prev.map(q => q.id === item.id ? { ...q, status: 'error', error: error.message } : q));
            }
        }
        setProcessingQueue(false);
    };

    const handleBatchDownloadAll = async () => {
        if (downloadingAll) return;
        setDownloadingAll(true);

        const readyItems = queue.filter(q => q.status === 'ready');

        for (const item of readyItems) {
            if (!item.selectedFormatId || !item.info) continue;

            setQueue(prev => prev.map(q => q.id === item.id ? { ...q, status: 'downloading', progress: 0 } : q));

            try {
                if (isElectron && window.electronAPI) {
                    await window.electronAPI.youtube.download({
                        url: item.url,
                        formatId: item.selectedFormatId,
                        title: item.info.title
                    });
                    setQueue(prev => prev.map(q => q.id === item.id ? { ...q, status: 'completed', progress: 100 } : q));
                } else {
                    toast({ title: "Batch download only supported in Desktop App", status: "warning" });
                    break;
                }
            } catch (error: any) {
                setQueue(prev => prev.map(q => q.id === item.id ? { ...q, status: 'error', error: error.message } : q));
            }
        }

        setDownloadingAll(false);
        toast({ title: "Batch processing finished", status: "info" });
    };

    const removeQueueItem = (id: string) => {
        setQueue(prev => prev.filter(q => q.id !== id));
    };


    // --- UTILS ---
    const formatDuration = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    };

    const formatBytes = (bytes?: number) => {
        if (!bytes) return 'Unknown size';
        const mb = bytes / (1024 * 1024);
        return `${mb.toFixed(1)} MB`;
    };

    return (
        <Box pt={{ base: '130px', md: '80px', xl: '80px' }}>
            <Flex direction="column" align="center" justify="center" mb="20px">
                <Heading color={textColor} fontSize="3xl" mb="10px">
                    YouTube Downloader
                </Heading>
                <Text color={grayText} fontSize="md" mb="30px" textAlign="center">
                    Download videos and audio from YouTube in high quality.
                </Text>

                {!isElectron && (
                    <Alert status="warning" mb="20px" borderRadius="16px" maxW="600px">
                        <AlertIcon />
                        <Box>
                            <AlertTitle>Desktop App Recommended</AlertTitle>
                            <AlertDescription>
                                Batch downloading works best in the desktop version.
                            </AlertDescription>
                        </Box>
                    </Alert>
                )}

                {isElectron && ytdlpStatus?.available && (
                    <Badge colorScheme="green" mb="20px" px="4" py="1" borderRadius="full">
                        yt-dlp v{ytdlpStatus.version} ready
                    </Badge>
                )}

                <Box w="100%" maxW="1000px">
                    <Tabs isFitted variant="enclosed" borderRadius="20px" bg={cardBg} boxShadow="0px 10px 40px rgba(0, 172, 238, 0.3)" defaultIndex={0}>
                        <TabList mb="1em" borderBottomWidth="0" p="10px">
                            <Tab _selected={{ color: 'white', bg: brandColor, borderRadius: '10px' }}>
                                <Icon as={MdMovie} mr="2" /> Single Video
                            </Tab>
                            <Tab _selected={{ color: 'white', bg: brandColor, borderRadius: '10px' }}>
                                <Icon as={MdPlaylistAdd} mr="2" /> Batch Download
                            </Tab>
                        </TabList>

                        <TabPanels>
                            <TabPanel>
                                <Card bg={cardBg} p={{ base: "20px", md: "40px" }} borderRadius="30px" boxShadow="none">
                                    <InputGroup size="lg" mb="30px">
                                        <Input
                                            h="60px"
                                            placeholder="Paste YouTube Link here..."
                                            value={singleUrl}
                                            onChange={(e) => setSingleUrl(e.target.value)}
                                            bg={inputBg}
                                            borderRadius="20px"
                                            border="2px solid"
                                            borderColor="transparent"
                                            _focus={{
                                                bg: "white",
                                                border: `2px solid ${brandColor}`,
                                                boxShadow: "0px 0px 0px 4px rgba(29, 155, 240, 0.1)"
                                            }}
                                            _placeholder={{ color: "gray.400", fontSize: "lg" }}
                                            pl="25px"
                                            fontSize="lg"
                                        />
                                        <InputRightElement w="60px" h="100%" p="5px">
                                            <Button
                                                w="100%"
                                                h="100%"
                                                onClick={handleSingleSearch}
                                                isLoading={singleLoading}
                                                colorScheme="brand"
                                                borderRadius="16px"
                                                fontSize="2xl"
                                                boxShadow="md"
                                                _hover={{ transform: "scale(1.05)", boxShadow: "lg" }}
                                            >
                                                <Icon as={MdSearch} />
                                            </Button>
                                        </InputRightElement>
                                    </InputGroup>

                                    {singleVideoInfo && (
                                        <Flex direction={{ base: 'column', md: 'row' }} gap="30px" mt="20px">
                                            <Box flex="1">
                                                <Image src={singleVideoInfo.thumbnail} borderRadius="20px" w="100%" objectFit="cover" shadow="lg" />
                                                <Text mt="4" fontWeight="800" fontSize="2xl" color={textColor} lineHeight="1.2">
                                                    {singleVideoInfo.title}
                                                </Text>
                                                <Text color={grayText} fontSize="md" mt="2" fontWeight="500">
                                                    {singleVideoInfo.author} • {formatDuration(singleVideoInfo.duration)}
                                                </Text>

                                                {singleDownloading && (
                                                    <Box mt="6" bg={formatBg} p="4" borderRadius="16px">
                                                        <Text fontSize="sm" mb="2" fontWeight="600">Downloading...</Text>
                                                        <Progress value={singleProgress} size="sm" colorScheme="brand" borderRadius="full" hasStripe isAnimated />
                                                    </Box>
                                                )}
                                            </Box>

                                            <Box flex="1" maxH="500px" overflowY="auto">
                                                <Heading size="md" mb="5" color={textColor}>Available Formats</Heading>
                                                <SimpleGrid columns={{ base: 1, md: 2 }} spacing="15px">
                                                    {singleVideoInfo.formats.map((format, i) => (
                                                        <Button
                                                            key={i}
                                                            h="auto"
                                                            py="12px"
                                                            variant="outline"
                                                            borderColor="gray.200"
                                                            bg="white"
                                                            borderWidth="1px"
                                                            borderRadius="16px"
                                                            _hover={{ bg: "brand.50", borderColor: "brand.400", boxShadow: "md", transform: "translateY(-2px)" }}
                                                            onClick={() => handleSingleDownload(format.formatId, format.ext)}
                                                            leftIcon={<Icon as={format.hasVideo ? MdVideocam : MdMusicNote} color="brand.500" boxSize={5} />}
                                                            display="flex"
                                                            justifyContent="flex-start"
                                                            transition="all 0.2s"
                                                            _dark={{ bg: "navy.700", borderColor: "navy.600" }}
                                                        >
                                                            <Box textAlign="left">
                                                                <Text fontSize="sm" fontWeight="Bold">{format.quality} ({format.ext})</Text>
                                                                <Text fontSize="xs" color="gray.500">{formatBytes(format.filesize)}</Text>
                                                            </Box>
                                                        </Button>
                                                    ))}
                                                </SimpleGrid>
                                            </Box>
                                        </Flex>
                                    )}
                                </Card>
                            </TabPanel>

                            <TabPanel p={{ base: "20px", md: "40px" }}>
                                <VStack spacing={6} align="stretch">
                                    <Textarea
                                        placeholder="Paste multiple YouTube links (one per line)..."
                                        value={urlsInput}
                                        onChange={(e) => setUrlsInput(e.target.value)}
                                        minH="200px"
                                        bg={inputBg}
                                        border="2px solid"
                                        borderColor="transparent"
                                        _focus={{
                                            bg: "white",
                                            border: `2px solid ${brandColor}`,
                                            boxShadow: "0px 0px 0px 4px rgba(29, 155, 240, 0.1)"
                                        }}
                                        borderRadius="20px"
                                        p="20px"
                                        fontSize="lg"
                                        _dark={{ bg: "navy.900", color: "white" }}
                                    />
                                    <Button
                                        colorScheme="brand"
                                        h="60px"
                                        fontSize="lg"
                                        borderRadius="20px"
                                        onClick={handleBatchProcessInput}
                                        isLoading={processingQueue}
                                        w="full"
                                        boxShadow="lg"
                                        _hover={{ transform: "translateY(-2px)", boxShadow: "xl" }}
                                    >
                                        Analyze {urlsInput.split('\n').filter(u => u.trim()).length > 0 ? `(${urlsInput.split('\n').filter(u => u.trim()).length}) Links` : ''}
                                    </Button>

                                    {/* Batch Queue List (Simplified) */}
                                    {queue.length > 0 && (
                                        <Box mt="4">
                                            <Flex justify="space-between" align="center" mb="2">
                                                <Text fontWeight="bold">Download Queue</Text>
                                                <Button size="sm" onClick={handleBatchDownloadAll} colorScheme="green" isLoading={downloadingAll}>
                                                    Start All Downloads
                                                </Button>
                                            </Flex>
                                            <VStack spacing={2} align="stretch">
                                                {queue.map(item => (
                                                    <Flex key={item.id} bg="gray.50" p="3" borderRadius="12px" align="center" justify="space-between" _dark={{ bg: "navy.700" }}>
                                                        <VStack align="start" spacing={0} maxW="70%">
                                                            <Text fontSize="sm" fontWeight="600" noOfLines={1}>{item.info?.title || item.url}</Text>
                                                            <Text fontSize="xs" color="gray.500">{item.status}</Text>
                                                        </VStack>
                                                        {item.progress > 0 && (
                                                            <Text fontSize="xs" fontWeight="bold" color="brand.500">{Math.round(item.progress)}%</Text>
                                                        )}
                                                        <Icon
                                                            as={item.status === 'completed' ? MdCheckCircle : item.status === 'error' ? MdError : MdDownloading}
                                                            color={item.status === 'completed' ? 'green.500' : item.status === 'error' ? 'red.500' : 'blue.500'}
                                                        />
                                                    </Flex>
                                                ))}
                                            </VStack>
                                        </Box>
                                    )}
                                </VStack>
                            </TabPanel>
                        </TabPanels>
                    </Tabs>
                </Box>
            </Flex>
        </Box>
    );
}
