import { createContext, useContext, useEffect, useReducer } from 'react';

const STORAGE_KEY = 'readingList';

// Reducer: every change to the list goes through here
function readingListReducer(state, action) {
  switch (action.type) {
    case 'ADD_BOOK': {
      const alreadyThere = state.some((book) => book.id === action.book.id);
      if (alreadyThere) return state; // no duplicates
      return [...state, action.book];
    }
    case 'REMOVE_BOOK':
      return state.filter((book) => book.id !== action.id);
    case 'CLEAR_LIST':
      return [];
    default:
      return state;
  }
}

// Restore the saved list when the app starts (empty list if nothing valid is saved)
function loadSavedList() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const ReadingListContext = createContext(null);

export function ReadingListProvider({ children }) {
  const [readingList, dispatch] = useReducer(
    readingListReducer,
    [],
    loadSavedList,
  );

  // Save the list to localStorage every time it changes
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(readingList));
  }, [readingList]);

  const value = {
    readingList,
    count: readingList.length,
    isInList: (id) => readingList.some((book) => book.id === id),
    // Store only what the list needs to display, not the whole book object
    addBook: (book) =>
      dispatch({
        type: 'ADD_BOOK',
        book: { id: book.id, title: book.title, author: book.author },
      }),
    removeBook: (id) => dispatch({ type: 'REMOVE_BOOK', id }),
    clearList: () => dispatch({ type: 'CLEAR_LIST' }),
  };

  return (
    <ReadingListContext.Provider value={value}>
      {children}
    </ReadingListContext.Provider>
  );
}

// Custom hook so components can write: const { count } = useReadingList();
export function useReadingList() {
  const context = useContext(ReadingListContext);

  if (!context) {
    throw new Error('useReadingList must be used inside <ReadingListProvider>');
  }

  return context;
}
