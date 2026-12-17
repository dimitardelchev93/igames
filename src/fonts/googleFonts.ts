import { Archivo, Archivo_Black, Cousine, Inter, Poppins } from 'next/font/google'

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '700', '800', '900'],
  display: 'swap',
  variable: '--font-poppins',
})

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '700', '900'],
  display: 'swap',
  variable: '--font-inter',
})

const archivoBlack = Archivo_Black({
  subsets: ['latin'],
  weight: '400',
  display: 'swap',
  variable: '--font-archivo-black',
})

const archivo = Archivo({
  subsets: ['latin'],
  weight: '900',
  display: 'swap',
  variable: '--font-archivo',
})

const cousine = Cousine({
  subsets: ['latin'],
  weight: '700',
  display: 'swap',
  variable: '--font-cousine',
})

export const fontVariableClassNames = [poppins, inter, archivoBlack, archivo, cousine]
  .map((font) => font.variable)
  .join(' ')
