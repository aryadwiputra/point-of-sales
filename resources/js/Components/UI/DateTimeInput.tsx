import type { DateInputProps } from './DateInput';
import DateInput from './DateInput';

export default function DateTimeInput(props: DateInputProps) {
    return <DateInput mode="datetime" {...props} />;
}
