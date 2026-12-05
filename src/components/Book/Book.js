import Image from '/src/components/Image/Image.js';
import Button from '/src/components/Button/Button.js';
import renderComponent from '/src/utils/renderComponent.js';
import waitForElement from '/src/utils/waitForElement.js';
import Component from "/src/components/Component/Component.js";

export class Book extends Component {
  imageOverlayCleanup = null;

  async initBook() {
    const bookElement = document.getElementById("book");

    const pageFlip = new St.PageFlip(bookElement, {
      width: 450,
      height: 600,
      size: "fixed",
      usePortrait: false,
      showCover: false,
      flippingTime: 500,
      drawShadow: false,
    });

    await waitForElement(".my-page");
    pageFlip.loadFromHTML(
      document.querySelectorAll(".my-page")
    );

    await waitForElement("#next");
    document.querySelector("#next")?.addEventListener("click", () => {
      pageFlip.flipNext();
    });

    await waitForElement("#prev");
    document.querySelector("#prev")?.addEventListener("click", () => {
      pageFlip.flipPrev();
    });

    pageFlip.on("flip", (event) => {
      console.log("Current page index:", event.data);
    });
  }

  async afterRender() {
    this.initBook();
  }

  async getPageImage(imageData, pageName) {
    return await renderComponent(Image, {
      src: imageData,
      alt: pageName,
      mix: { className: 'page-image' }
    });
  }

  openImageOverlay(imageData, pageName, event) {
    this.closeImageOverlay(false);

    const overlay = document.createElement('div');
    overlay.className = 'image-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', `Expanded image: ${pageName}`);

    const image = document.createElement('img');
    image.src = imageData;
    image.alt = pageName;

    const imageWrapper = document.createElement('div');
    imageWrapper.className = 'image-overlay-wrapper';
    imageWrapper.appendChild(image);
    overlay.appendChild(imageWrapper);

    const closeButton = document.createElement('button');
    closeButton.className = 'image-overlay-close';
    closeButton.type = 'button';
    closeButton.setAttribute('aria-label', 'Close image');
    closeButton.textContent = '×';
    closeButton.addEventListener('click', () => this.closeImageOverlay());

    overlay.append(closeButton, imageWrapper);
    overlay.addEventListener('click', (overlayEvent) => {
      if (overlayEvent.target === overlay) this.closeImageOverlay();
    });

    const handleKeydown = (keydownEvent) => {
      if (keydownEvent.key === 'Escape') {
        this.closeImageOverlay();
      } else if (keydownEvent.key === 'Tab') {
        keydownEvent.preventDefault();
        closeButton.focus();
      }
    };
    const previousBodyOverflow = document.body.style.overflow;
    const trigger = event.currentTarget;

    this.imageOverlayCleanup = (restoreFocus = true) => {
      document.removeEventListener('keydown', handleKeydown);
      document.body.style.overflow = previousBodyOverflow;
      overlay.remove();
      if (restoreFocus && trigger?.isConnected) trigger.focus();
    };

    document.body.style.overflow = 'hidden';
    document.body.appendChild(overlay);
    document.addEventListener('keydown', handleKeydown);
    closeButton.focus();
  }

  closeImageOverlay(restoreFocus = true) {
    if (!this.imageOverlayCleanup) return;

    this.imageOverlayCleanup(restoreFocus);
    this.imageOverlayCleanup = null;
  }

  async getPage(page) {
    return `
      <div class="my-page">
        <h2>${page.name}</h2>
        <p>${page.description}</p>
        <div class="page-images">
          ${(await Promise.all(page.images.map(async (image) => `
            ${await renderComponent(Button, {
              mix: { className: 'image-button' },
              text: await this.getPageImage(image.imageData, page.name),
              stopPropagation: true,
              onClick: (event) => this.openImageOverlay(image.imageData, page.name, event)
            })}
          `))).join('')}
        </div>
      </div>
    `;
  }

  async getPages() {
    const pages = await LESCH.DataBaseController.getPages();
    return (await Promise.all(pages.map(async (page) => await this.getPage(page)))).join('');
  }

  async render() {
    return `
      <div id="book-wrapper">
        <div id="book">
          ${await this.getPages()}
        </div>
      </div>

      <div class="controls">
        ${await renderComponent(Button, { mix: { id: "prev" }, text: "< Prev" })}
        <span id="pageCounter"></span>
        ${await renderComponent(Button, { mix: { id: "next" }, text: "Next >" })}
      </div>
    `;
  }
};

export default Book;
