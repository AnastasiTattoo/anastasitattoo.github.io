import waitFor from '/src/utils/waitFor.js';

export const waitForElement = (selector, timeBetweenTries = 100) => {
  return waitFor(
    () => {
      return !!document.querySelector(selector);
    },
    timeBetweenTries,
  );
};

export default waitForElement;
