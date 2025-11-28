/**
 * Reset localStorage and refresh page
 * This clears all stored room data and user data to start fresh
 */
export const resetStorage = () => {
  console.log('🔄 Resetting localStorage...');
  
  // Keys to clear
  const keysToReset = [
    'meetingRoomsData',
    'meetingAppUser',
    'meetingAppToken',
  ];
  
  keysToReset.forEach(key => {
    localStorage.removeItem(key);
    console.log(`✅ Cleared: ${key}`);
  });
  
  console.log('✅ Storage reset complete. Reloading page...');
  
  // Reload the page to reinitialize with default data
  window.location.reload();
};

/**
 * Check if reset is needed
 */
export const checkAndResetIfNeeded = () => {
  const storedRooms = localStorage.getItem('meetingRoomsData');
  if (storedRooms) {
    try {
      const rooms = JSON.parse(storedRooms);
      // If rooms exist but don't match expected initial state, keep them
      // Otherwise they'll be reset on next call to resetStorage()
      console.log('ℹ️ Found stored rooms:', rooms.length);
    } catch (e) {
      console.error('❌ Failed to parse stored rooms:', e);
      resetStorage();
    }
  }
};
