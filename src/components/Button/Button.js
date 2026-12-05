import Component from "/src/components/Component/Component.js";

export class Button extends Component {
  buttonId = '';
  stopPropagation = false;

  async render() {
    const {
      text = '',
      mix: {
        id = '',
        className = '',
      } = {},
      onClick = null,
      stopPropagation = false,
    } = this.props;

    this.stopPropagation = stopPropagation;

    if (onClick) {
      const eventName = LESCH.EventController.getRandomEventName(text);
      LESCH.EventController.registerEvent(eventName, onClick);
      this.buttonId = id || eventName;

      return `
        <button
          type="button"
          id="${this.buttonId}"
          ${className ? `class="${className}"` : ''}
          onclick="LESCH.EventController.callEvent('${eventName}', event)"
        >
          ${text}
        </button>
      `;
    }

    this.buttonId = id ?? '';

    return `
      <button
        type="button"
        id="${this.buttonId}"
        ${className ? `class="${className}"` : ''}
      >
        ${text}
      </button>
    `;
  }

  async afterRender() {
    if (!this.stopPropagation) return;

    const currentButton = document.getElementById(this.buttonId);
    currentButton.addEventListener('click', (e) => e.stopPropagation());
    currentButton.addEventListener('mousedown', (e) => e.stopPropagation());
  }
};

export default Button;
