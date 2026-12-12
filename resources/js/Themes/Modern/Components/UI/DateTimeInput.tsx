import DateInput from '@/Themes/Modern/Components/UI/DateInput';
import type { DateInputProps } from '@/Themes/Modern/Components/UI/DateInput';

export type { DateInputProps };

export default function DateTimeInput(props: DateInputProps) {
    return <DateInput mode="datetime" {...props} />;
}
