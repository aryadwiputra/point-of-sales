import { twMerge } from 'tailwind-merge';

export function cn(...values) {
    return twMerge(values.flat().filter(Boolean).join(' '));
}