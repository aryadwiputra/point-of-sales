import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import Badge from './Badge';
import type { BadgeTone } from './Badge';

describe('Badge', () => {
    it('renders its label with the selected tone', () => {
        render(<Badge tone="success">Lunas</Badge>);

        const badge = screen.getByText('Lunas');
        expect(badge).toHaveClass('bg-success-100');
        expect(badge).toHaveClass('rounded-full');
    });

    it('falls back to the slate tone', () => {
        render(<Badge tone={"unknown" as BadgeTone}>Draft</Badge>);

        expect(screen.getByText('Draft')).toHaveClass('bg-slate-100');
    });
});
