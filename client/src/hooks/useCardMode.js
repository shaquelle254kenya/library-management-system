import { useEffect } from 'react';

// Gives the whole page the library card look while a card page is open
export default function useCardMode() {
  useEffect(() => {
    document.body.classList.add('card-mode');

    return () => document.body.classList.remove('card-mode');
  }, []);
}
