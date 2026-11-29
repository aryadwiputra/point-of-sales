import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import Checkbox from './Checkbox';
import Field from './Field';
import Input from './Input';
import Select from './Select';

describe('Field', () => {
    it('connects label, error, and hint to the control', () => {
        render(
            <Field label="Email" error="Email wajib diisi" hint="Gunakan email aktif">
                <Input name="email" />
            </Field>,
        );

        const input = screen.getByLabelText(/email/i);
        expect(input).toHaveAttribute('aria-invalid', 'true');
        expect(input).toHaveAttribute('aria-describedby', expect.stringContaining('-error'));
        expect(screen.getByRole('alert')).toHaveTextContent('Email wajib diisi');
    });

    it('keeps a control id supplied by the caller', () => {
        render(
            <Field label="Nama" id="customer-name">
                <Input id="custom-name" />
            </Field>,
        );

        expect(screen.getByLabelText('Nama')).toHaveAttribute('id', 'custom-name');
    });

    it('marks a required label', () => {
        render(
            <Field label="Nama" required>
                <Input />
            </Field>,
        );

        expect(screen.getByText('*')).toHaveAttribute('aria-hidden', 'true');
    });

    it('renders select options', () => {
        render(
            <Field label="Tipe">
                <Select defaultValue="cash">
                    <option value="cash">Tunai</option>
                    <option value="qris">QRIS</option>
                </Select>
            </Field>,
        );

        expect(screen.getByLabelText('Tipe')).toHaveTextContent('Tunai');
    });

    it('passes invalid state to a checkbox without leaking the prop', () => {
        render(
            <Field label="Aktif" error="Wajib dicentang">
                <Checkbox name="active" />
            </Field>,
        );

        const checkbox = screen.getByLabelText('Aktif');
        expect(checkbox).toHaveAttribute('aria-invalid', 'true');
        expect(checkbox).not.toHaveAttribute('invalid');
    });
});