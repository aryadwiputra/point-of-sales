import { useTranslation } from 'react-i18next';
import DialogShell from '@/Themes/Modern/Components/UI/Dialog';
import AppearanceForm from './AppearanceForm';

export default function AppearanceDialog({
    open,
    onClose,
}: {
    open: boolean;
    onClose: () => void;
}) {
    const { t } = useTranslation();

    return (
        <DialogShell
            open={open}
            onClose={onClose}
            size="xl"
            title={t('appearance.title')}
            description={t('appearance.subtitle')}
        >
            <div className="m-scroll max-h-[min(34rem,72vh)] overflow-y-auto pr-1">
                <AppearanceForm />
            </div>
        </DialogShell>
    );
}
