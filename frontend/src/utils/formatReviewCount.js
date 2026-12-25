function formatReviewCount(count) {
  return `${count} ${count === 1 ? 'review' : 'reviews'}`;
}

export default formatReviewCount;
