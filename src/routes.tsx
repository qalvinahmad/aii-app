import { Icon } from '@chakra-ui/react';
import {
  MdCloudDownload,
  MdPictureAsPdf,
  MdImage,
} from 'react-icons/md';

// Admin Imports
import { IRoute } from 'types/navigation';

const routes: IRoute[] = [
  {
    name: 'Youtube Downloader',
    layout: '/admin',
    path: '/youtube-downloader',
    icon: <Icon as={MdCloudDownload} width="20px" height="20px" color="inherit" />,
  },
  {
    name: 'PDF Converter',
    layout: '/admin',
    path: '/pdf-converter',
    icon: <Icon as={MdPictureAsPdf} width="20px" height="20px" color="inherit" />,
  },
  {
    name: 'Image Formatter',
    layout: '/admin',
    path: '/image-formatter',
    icon: <Icon as={MdImage} width="20px" height="20px" color="inherit" />,
  },
];

export default routes;
