import getRandomId from '/src/utils/getRandomId.js';

export class EventController {
  events = {};

  reset() {
    this.events = {};
  }

  getRandomEventName = (name = '') => {
    const praperedName = name
    .replaceAll('\n', '').replaceAll(' ', '')
    .replaceAll('<', '').replaceAll('>', '')
    .replaceAll('\'', '').replaceAll('"', '')
    .replaceAll('=', '').slice(0, 20);
    return `${praperedName}_${getRandomId()}`;
  }

  registerEvent = (eventName, event) => {
    if (this.events[eventName]) {
      console.warn(`/src/utils/EventController > registerEvent [LINE 6]: Event "${eventName}" is rewritten.`);
    }

    this.events[eventName] = event;
  };

  removeEvent = (eventName) => {
    if (!this.events[eventName]) {
      console.warn(`/src/utils/EventController > removeEvent [LINE 14]: No event "${eventName}" found.`);
      return;
    }

    delete this.events[eventName];
  }

  callEvent = (eventName, event) => {
    if (!this.events[eventName]) {
      console.warn(`/src/utils/EventController > callEvent [LINE 23]: No event "${eventName}" found.`);
      return;
    }

    this.events[eventName](event);
  };
};

export default EventController;
