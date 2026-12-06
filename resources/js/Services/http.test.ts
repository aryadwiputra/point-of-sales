import { describe, expect, it } from 'vitest';
import { buildUrl } from './http';

describe('buildUrl', () => {
    it('joins base and path', () => {
        expect(buildUrl('/api/v1', '/pos/checkout')).toBe('/api/v1/pos/checkout');
    });

    it('trims duplicate slashes', () => {
        expect(buildUrl('/api/v1/', '/pos/cart/')).toBe('/api/v1/pos/cart/');
    });

    it('handles an empty base', () => {
        expect(buildUrl('', '/pos/cart')).toBe('/pos/cart');
    });
});