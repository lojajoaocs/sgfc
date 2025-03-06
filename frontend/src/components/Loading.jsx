
export default function Loading ({ fullScreen = false, size = 'large' })  {
  const sizeClasses = {
    small: 'w-8 h-8',
    medium: 'w-12 h-12',
    large: 'w-16 h-16'
  };

  const loader = (
    <div className="flex justify-center items-center h-screen">
      <span className={`loading loading-spinner ${sizeClasses[size]} text-primary`}></span>
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/50 backdrop-blur-sm">
        {loader}
      </div>
    );
  }
};

/*export default function Loading() {
    return (
        <div className="flex items-center justify-center h-screen">
          <div className="flex flex-col items-center gap-4">
            <span className="loading loading-spinner loading-lg text-primary"></span>
            <span className="text-sm text-gray-500">Loading data...</span>
          </div>
        </div>
      );
}; */