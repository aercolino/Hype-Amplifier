// Hyped News Amplifier - (C) Andrea Ercolino, https://mondotondo.com

class RedditAmplifier extends Amplifier {
  constructor(pointsWeight) {
    super(pointsWeight);
    const configuredPointsWeight = pointsWeight == null ? 50 : Number(pointsWeight);
    this.pointsRatio = Number.isFinite(configuredPointsWeight) ? configuredPointsWeight / 100 : 0.5;
    this.pathname = '';
    this.observer = null;
    this.ratingKeys = new WeakMap();
    this.ratingElements = new WeakMap();
  }

  static getRating({score, commentCount, pointsRatio}) {
    const weightedTotal = Math.floor(Math.max(0, score * pointsRatio + commentCount * (1 - pointsRatio)));
    const level = weightedTotal < 100 ? 1 : Math.min(5, Math.floor(Math.log10(weightedTotal)));
    const band = Math.min(9, Math.floor(weightedTotal / (10 ** level)));
    return {
      weightedTotal,
      level,
      stars: (band + 1) / 2,
    };
  }

  processPost(post) {
    const scoreText = post.getAttribute('score');
    const commentCountText = post.getAttribute('comment-count');
    if (scoreText === null || commentCountText === null || !scoreText.trim() || !commentCountText.trim()) return;

    const score = Number(scoreText);
    const commentCount = Number(commentCountText);
    if (!Number.isFinite(score) || !Number.isFinite(commentCount)) return;

    const rating = RedditAmplifier.getRating({score, commentCount, pointsRatio: this.pointsRatio});
    const ratingKey = `${rating.level}:${rating.stars}:${rating.weightedTotal}`;
    let element = this.ratingElements.get(post);
    if (!element?.isConnected) {
      element = post.previousElementSibling?.classList.contains('hna-rating') ?
        post.previousElementSibling :
        null;
    }
    if (this.ratingKeys.get(post) !== ratingKey || !element) {
      for (const existing of post.querySelectorAll('.hna-rating')) existing.remove();
      element?.remove();
      element = document.createElement('div');
      element.className = `hna-rating level-${rating.level}`;
      element.setAttribute('role', 'img');
      element.setAttribute(
          'aria-label',
          `Level ${rating.level}, ${rating.stars} out of 5 stars; weighted total ${rating.weightedTotal}`,
      );
      for (let index = 1; index <= 5; index++) {
        const star = document.createElement('span');
        star.className = 'hna-star';
        star.dataset.fill = index <= Math.floor(rating.stars) ? 'full' : index - rating.stars === 0.5 ? 'half' : 'empty';
        star.setAttribute('aria-hidden', 'true');
        element.append(star);
      }
      this.ratingKeys.set(post, ratingKey);
      this.ratingElements.set(post, element);
    }

    if (post.previousElementSibling !== element) post.before(element);
  }

  start() {
    this.pathname = document.location.pathname;
    this.observer?.disconnect();

    this.observer = new MutationObserver((mutations) => {
      if (document.location.pathname !== this.pathname) {
        this.start();
        return;
      }

      const posts = new Set();
      for (const mutation of mutations) {
        if (mutation.type === 'attributes') {
          if (mutation.target.matches('shreddit-post')) posts.add(mutation.target);
          continue;
        }
        for (const node of mutation.addedNodes) {
          if (!(node instanceof Element)) continue;
          if (node.matches('shreddit-post')) posts.add(node);
          const containingPost = node.closest('shreddit-post');
          if (containingPost) posts.add(containingPost);
          for (const post of node.querySelectorAll('shreddit-post')) posts.add(post);
        }
      }
      for (const post of posts) this.processPost(post);
    });

    this.observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['score', 'comment-count'],
      childList: true,
      subtree: true,
    });

    for (const post of document.querySelectorAll('shreddit-post')) this.processPost(post);
  }
}

chrome.storage.local.get(['points_weight'], function doTheMagic({points_weight: pointsWeight}) {
  const amp = new RedditAmplifier(pointsWeight);
  amp.start();

  chrome.runtime.onMessage.addListener((request) => {
    if (request !== 'runAgain') return;
    amp.start();
  });
});
