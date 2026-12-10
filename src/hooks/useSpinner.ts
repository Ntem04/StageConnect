import { useCallback, useState } from 'react';

export function useSpinner(initialState = false) {
  const [isSpinning, setIsSpinning] = useState<boolean>(initialState);

  const startSpinner = useCallback(() => setIsSpinning(true), []);
  const stopSpinner = useCallback(() => setIsSpinning(false), []);

  const withSpinner = useCallback(async <T,>(task: () => Promise<T>): Promise<T> => {
    setIsSpinning(true);
    try {
      return await task();
    } finally {
      setIsSpinning(false);
    }
  }, []);

  return {
    isSpinning,
    startSpinner,
    stopSpinner,
    withSpinner,
  };
}
