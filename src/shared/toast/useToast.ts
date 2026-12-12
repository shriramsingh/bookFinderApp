import { useMemo } from 'react';
import { toast } from './toastBus';

export function useToast() {
  return useMemo(() => toast, []);
}
