// Hyped News Amplifier - (C) Andrea Ercolino, https://mondotondo.com

const MESSAGES_ON_THE_PAGE = 30; // units

class HackerNewsAmplifier extends Amplifier {
  constructor(...args) {
    super(...args);
    this.pathname = '';
    this.messagesWidth = 0;
    this.rows = [];
  }

  amplifyList({pointsCountList, commentsCountList, rows}) {
    this.rows = rows;
    super.amplifyList({pointsCountList, commentsCountList});
  }

  amplifyItem(index, percentage) {
    const title = this.rows[index];
    // We get to the byline like below because we want to skip Y Combinator announcements
    // and bylines are not siblings to titles but cousins!
    const byline = title.parentElement.nextElementSibling.querySelector(':scope .subtext');
    const amplitude = Amplifier.getAmplitude({percentage, maxAmplitude: this.messagesWidth});
    title.style.paddingLeft = `${amplitude}px`;
    byline.style.paddingLeft = `${amplitude}px`;
  }

  static pointsElements() {
    return this.elementsMatchingCount(/^\s*\d+(?:\.\d+)?\s+points?\s*$/i);
  }

  static commentsElements() {
    return this.elementsMatchingCount(/^\s*(?:discuss|\d+(?:\.\d+)?\s+comments?)\s*$/i);
  }

  static elementsMatchingCount(pattern) {
    return Array.from(document.querySelectorAll('.subtext *'))
        .filter((element) => pattern.test(element.textContent));
  }

  static amplifiableElements() {
    // We get to the title like below because we want to skip Y Combinator announcements
    return document.querySelectorAll('.votelinks~.title');
  }

  waitForPage() {
    function pageIsAvailable() {
      const messages = document.querySelectorAll('td:nth-child(3).title');
      return messages.length >= MESSAGES_ON_THE_PAGE;
    }
    return Amplifier.waitForCondition(pageIsAvailable, {
      abortCondition: () => document.location.pathname !== this.pathname,
    });
  }

  amplification() {
    const pointsCountList = Amplifier.countList(HackerNewsAmplifier.pointsElements());
    const commentsCountList = Amplifier.countList(HackerNewsAmplifier.commentsElements());
    const rows = HackerNewsAmplifier.amplifiableElements();
    this.amplifyList({pointsCountList, commentsCountList, rows});
  }

  amplify() {
    try {
      this.amplification();
    } catch (e) {
      console.log('ERROR', e);
    }
  }

  setMessagesWidth() {
    const firstMessage = document.querySelector('td:nth-child(3).title').parentElement;
    const table = firstMessage.parentElement.parentElement;
    table.style.width = '100%'; // force the maximum table width

    const tableWidth = firstMessage.clientWidth;
    const messageNumberWidth = firstMessage.querySelector(':scope .title').clientWidth;
    const upButtonWidth = firstMessage.querySelector(':scope .votelinks').clientWidth;
    this.messagesWidth = tableWidth - upButtonWidth - messageNumberWidth;
  }

  start() {
    this.pathname = document.location.pathname;
    this.waitForPage()
        .then(() => {
          this.setMessagesWidth();
          this.amplify();
        })
        .catch((reason) => {
          console.log(`Failed start for ${this.pathname} because`, reason.message ?? reason);
        });
  }
}


chrome.storage.local.get(['points_weight'], function doTheMagic({points_weight: pointsWeight}) {
  const amp = new HackerNewsAmplifier(pointsWeight);
  amp.start();
});
