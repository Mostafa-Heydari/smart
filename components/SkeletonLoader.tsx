/**
 * Skeleton Loader Component
 * لوڈنگ state کے دوران placeholder
 */

import React from 'react';

interface SkeletonLoaderProps {
  count?: number;
  type?: 'card' | 'list' | 'text';
  height?: string;
}

const SkeletonLoader: React.FC<SkeletonLoaderProps> = ({ 
  count = 3, 
  type = 'card',
  height = 'h-32'
}) => {
  if (type === 'card') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 rounded-lg p-6 animate-pulse">
            <div className="h-6 bg-gray-300 rounded mb-4"></div>
            <div className="space-y-3">
              <div className="h-4 bg-gray-300 rounded w-3/4"></div>
              <div className="h-4 bg-gray-300 rounded w-1/2"></div>
              <div className="h-4 bg-gray-300 rounded w-2/3"></div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (type === 'list') {
    return (
      <div className="space-y-3">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 rounded-lg p-4 animate-pulse">
            <div className="flex gap-4">
              <div className="h-12 w-12 bg-gray-300 rounded-full"></div>
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-gray-300 rounded w-1/3"></div>
                <div className="h-3 bg-gray-300 rounded w-2/3"></div>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className={`bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 rounded ${height} animate-pulse`}></div>
  );
};

export default React.memo(SkeletonLoader);
