// the chip colour of a feedback, LOA or visitor application status
export const getStatusColor = (status: string) => {
    switch (status) {
        case 'PENDING':
            return 'warning';
        case 'APPROVED':
        case 'RELEASED':
            return 'success';
        case 'DENIED':
        case 'STASHED':
            return 'error';
        default:
            return 'default';
    }
}
