import { mode, StyleFunctionProps } from "@chakra-ui/theme-tools";
export const globalStyles = {
  colors: {
    brand: {
      100: "#E1F5FE",
      200: "#B3E5FC",
      300: "#4FC3F7",
      400: "#29B6F6",
      500: "#1D9BF0",
      600: "#00ACEE",
      700: "#0288D1",
      800: "#01579B",
      900: "#003366",
    },
    brandScheme: {
      100: "#E1F5FE",
      200: "#B3E5FC",
      300: "#4FC3F7",
      400: "#29B6F6",
      500: "#1D9BF0",
      600: "#00ACEE",
      700: "#0288D1",
      800: "#01579B",
      900: "#003366",
    },
    brandTabs: {
      100: "#E1F5FE",
      200: "#B3E5FC",
      300: "#4FC3F7",
      400: "#29B6F6",
      500: "#1D9BF0",
      600: "#00ACEE",
      700: "#0288D1",
      800: "#01579B",
      900: "#003366",
    },
    secondaryGray: {
      100: "#E0E5F2",
      200: "#E1E9F8",
      300: "#F4F7FE",
      400: "#E9EDF7",
      500: "#8F9BBA",
      600: "#A3AED0",
      700: "#707EAE",
      800: "#707EAE",
      900: "#1B2559",
    },
    red: {
      100: "#FEEFEE",
      500: "#EE5D50",
      600: "#E31A1A",
    },
    blue: {
      50: "#EFF4FB",
      500: "#1D9BF0",
    },
    orange: {
      100: "#FFF6DA",
      500: "#FFB547",
    },
    green: {
      100: "#E6FAF5",
      500: "#01B574",
    },
    navy: {
      50: "#d0dcfb",
      100: "#aac0fe",
      200: "#a3b9f8",
      300: "#728fea",
      400: "#3652ba",
      500: "#1b3bbb",
      600: "#24388a",
      700: "#1B254B",
      800: "#111c44",
      900: "#0b1437",
    },
    gray: {
      100: "#FAFCFE",
    },
  },
  styles: {
    global: (props: StyleFunctionProps) => ({
      body: {
        overflowX: "hidden",
        bg: mode("secondaryGray.300", "navy.900")(props),
        fontFamily: "'DM Sans', sans-serif",
        letterSpacing: "-0.5px",
      },
      input: {
        color: "gray.700",
      },
      html: {
        fontFamily: "'DM Sans', sans-serif",
      },
    }),
  },
};
