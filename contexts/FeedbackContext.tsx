import React, { createContext, useState, useContext, ReactNode, useCallback } from 'react';

type FeedbackType = 'success' | 'error' | 'info';

interface FeedbackState {
  type: FeedbackType;
  message: string;
}

interface ConfirmationState {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

interface FeedbackContextType {
  showFeedback: (feedback: { type: FeedbackType; message: string }) => void;
  showConfirmation: (options: Omit<ConfirmationState, 'onConfirm' | 'onCancel'>) => Promise<boolean>;
  feedback: FeedbackState | null;
  confirmation: ConfirmationState | null;
  hideFeedback: () => void;
  hideConfirmation: () => void;
}

const FeedbackContext = createContext<FeedbackContextType | undefined>(undefined);

export const FeedbackProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [confirmation, setConfirmation] = useState<ConfirmationState | null>(null);

  const hideFeedback = useCallback(() => setFeedback(null), []);
  const hideConfirmation = useCallback(() => setConfirmation(null), []);

  const showFeedback = useCallback(({ type, message }: { type: FeedbackType; message: string }) => {
    setFeedback({ type, message });
  }, []);

  const showConfirmation = useCallback((options: Omit<ConfirmationState, 'onConfirm' | 'onCancel'>) => {
    return new Promise<boolean>((resolve) => {
      setConfirmation({
        ...options,
        onConfirm: () => {
          hideConfirmation();
          resolve(true);
        },
        onCancel: () => {
          hideConfirmation();
          resolve(false);
        },
      });
    });
  }, [hideConfirmation]);

  return (
    <FeedbackContext.Provider value={{
      feedback,
      confirmation,
      showFeedback,
      showConfirmation,
      hideFeedback,
      hideConfirmation,
    }}>
      {children}
    </FeedbackContext.Provider>
  );
};

export const useFeedback = () => {
  const context = useContext(FeedbackContext);
  if (context === undefined) {
    throw new Error('useFeedback must be used within a FeedbackProvider');
  }
  return context;
};
