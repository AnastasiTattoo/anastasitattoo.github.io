import { Instrument_Sans, Instrument_Serif, Spline_Sans_Mono } from 'next/font/google';

export const displayFont = Instrument_Serif({ subsets: ['latin'], weight: '400', variable: '--font-display' });
export const sansFont = Instrument_Sans({ subsets: ['latin'], variable: '--font-sans' });
export const monoFont = Spline_Sans_Mono({ subsets: ['latin'], variable: '--font-mono' });

export const fontVariables = [displayFont.variable, sansFont.variable, monoFont.variable].join(' ');
