interface StarRatingProps {
  earned: number;
  size?: number;
}

export function StarRating({ earned, size = 24 }: StarRatingProps) {
  return (
    <div className="star-row" aria-label={`${earned} trên 3 sao`}>
      {[1, 2, 3].map((idx) => {
        const isFilled = idx <= earned;
        return (
          <span key={idx} className="star-item">
            <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
              <path
                d="M16 3L19.9 10.9L28.6 12.2L22.3 18.3L23.8 27L16 22.9L8.2 27L9.7 18.3L3.4 12.2L12.1 10.9L16 3Z"
                fill={isFilled ? '#fde047' : '#e2e8f0'}
                stroke="#1e1b4b"
                strokeWidth="2.8"
                strokeLinejoin="round"
              />
              {isFilled && (
                <path
                  d="M16 7.5L17.9 11.4L22.1 12L19.1 15"
                  stroke="#ffffff"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  opacity="0.85"
                />
              )}
            </svg>
          </span>
        );
      })}
    </div>
  );
}
