export const errorHandler = async (error, req, res, next) => {    
  
    if (error.response) {
        // The request was made and the server responded with a status code
        switch (error.response.status) {
          case 401:
            return <p>Unauthorized: Please log in.</p>;
          case 404:
            return <p>User not found.</p>;
          case 500:
            return <p>Server error. Please try again later.</p>;
          default:
            return <p>Error: {error.message}</p>;
        }
      } else if (error.request) {
        // The request was made but no response was received
        return <p>Network error. Please check your connection.</p>;
      } else {
        // Something happened in setting up the request
        return <p>Error: {error.message}</p>;
      }
    };