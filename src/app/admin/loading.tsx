'use client';

import { Flex, Spinner } from '@chakra-ui/react';

export default function Loading() {
    return (
        <Flex h="100%" w="100%" alignItems="center" justifyContent="center">
            <Spinner size="xl" color="brand.500" />
        </Flex>
    );
}
