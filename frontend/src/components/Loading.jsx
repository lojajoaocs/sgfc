
export default function Loading() {
    return (
        <div className="flex items-center justify-center h-screen">
          <div className="flex flex-col items-center gap-4">
            <span className="loading loading-spinner loading-lg text-primary w-16 h-26"></span>
            <span className="text-sm text-gray-500">Loading data...</span>
          </div>
        </div>
      );
}; 