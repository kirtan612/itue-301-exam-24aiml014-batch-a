const Loading = ({ message = 'Loading...' }) => {
  return (
    <div className="loading-box" role="status" aria-live="polite">
      <div className="spinner" />
      <span>{message}</span>
    </div>
  );
};

export default Loading;
