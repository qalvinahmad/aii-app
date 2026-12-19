'use client';
import { Box, Button, Center, Heading, Text, VStack, Icon, useColorModeValue } from '@chakra-ui/react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import Link from 'next/link';
import { MdArrowForward, MdAutoAwesome } from 'react-icons/md';

export default function Home() {
  const bg = useColorModeValue('white', 'navy.900');
  const textColor = useColorModeValue('secondaryGray.900', 'white');
  const brandGradient = "linear-gradient(135deg, #00ACEE 0%, #1D9BF0 100%)";
  const router = useRouter();

  useEffect(() => {
    router.prefetch('/admin/youtube-downloader');
  }, [router]);

  return (
    <Center h="100vh" bg={bg} position="relative" overflow="hidden">
      {/* Decorative Background Elements */}
      <Box
        position="absolute"
        top="-10%"
        right="-5%"
        w="500px"
        h="500px"
        bg="brand.400"
        opacity="0.1"
        filter="blur(100px)"
        borderRadius="full"
      />
      <Box
        position="absolute"
        bottom="-10%"
        left="-5%"
        w="400px"
        h="400px"
        bg="blue.500"
        opacity="0.1"
        filter="blur(100px)"
        borderRadius="full"
      />

      <VStack spacing={8} zIndex="1" textAlign="center" px="4">
        <Icon as={MdAutoAwesome} w="80px" h="80px" color="brand.500" mb="-4" />

        <VStack spacing={2}>
          <Heading
            fontSize={{ base: '5xl', md: '7xl' }}
            lineHeight="1.1"
            fontWeight="900"
            letterSpacing="-1px"
            bgGradient={brandGradient}
            bgClip="text"
          >
            All Downloader
          </Heading>
          <Text fontSize={{ base: 'lg', md: 'xl' }} color="gray.500" maxW="500px" fontWeight="500">
            The ultimate suite for downloading videos, converting PDFs, and formatting images.
          </Text>
        </VStack>

        <Box pt="4">
          <Link href="/admin/youtube-downloader">
            <Button
              h="64px"
              px="40px"
              fontSize="xl"
              fontWeight="bold"
              colorScheme="brand"
              bgGradient={brandGradient}
              rightIcon={<Icon as={MdArrowForward} w="24px" h="24px" />}
              borderRadius="full"
              boxShadow="0px 20px 40px rgba(29, 155, 240, 0.3)"
              _hover={{
                transform: 'translateY(-2px)',
                boxShadow: '0px 25px 50px rgba(29, 155, 240, 0.4)',
              }}
              _active={{
                transform: 'translateY(1px)',
              }}
              transition="all 0.2s ease"
            >
              Get Started
            </Button>
          </Link>
        </Box>
      </VStack>
    </Center>
  );
}
