import Image from '/src/components/Image/Image.js';
import Button from '/src/components/Button/Button.js';
import renderComponent from '/src/utils/renderComponent.js';
import waitForElement from '/src/utils/waitForElement.js';
import Component from "/src/components/Component/Component.js";

export class Book extends Component {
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

  async getPage(page) {
    return `
      <div class="my-page">
        <h2>${page.name}</h2>
        <p>${page.description}</p>
        <div>
          ${(await Promise.all(page.images.map(async (image) => {
            return await renderComponent(Image, {
              src: image.imageData,
              alt: page.name,
              mix: { className: 'page-image' }
            })
          }))).join('')}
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
