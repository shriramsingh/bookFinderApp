import React from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BookSearchScreen } from './features/books/screens/BookSearchScreen';
import { ErrorBoundary } from './shared/components/ErrorBoundary';
import { ToastHost } from './shared/toast';

export function App(): React.JSX.Element {
  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <StatusBar barStyle="dark-content" />
        <BookSearchScreen />
        <ToastHost />
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}

export default App;
