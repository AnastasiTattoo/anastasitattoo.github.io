import Button from '/src/components/Button/Button.js';
import RouteComponent from '/src/routes/RouteComponent/RouteComponent.js';
import renderComponent from '/src/utils/renderComponent.js';
import elementFromHTML from '/src/utils/elementFromHTML.js';
import fileToDataURL from '/src/utils/fileToDataURL.js';
import getRandomId from '/src/utils/getRandomId.js';
import { ADMIN_SAVE_NAME } from '/src/utils/constants.js';
import { IMAGE_LOADING_STATE } from './Admin.config.js';

export class Admin extends RouteComponent {
  savedImages = {};
  imageSavingState = IMAGE_LOADING_STATE.IDLE;

  saveAdminSession() {
    const { pwd = '' } = LESCH.History.state || {};
    const savedPassword = window.sessionStorage.getItem(ADMIN_SAVE_NAME);

    window.sessionStorage.setItem(ADMIN_SAVE_NAME, savedPassword || pwd);
  }

  async updateAdminPage() {
    const parent = document.getElementById('AdminPage');
    parent.replaceWith(elementFromHTML(await this.render()));

    await this.afterRender();
  }

  async updateCard(index) {
    const currentRow = document.querySelectorAll('#AdminPage .card-row')[index + 1];
    const currentRowCode = currentRow.getElementsByClassName('card-row-code')[0];
    const currentRowPrice = currentRow.getElementsByClassName('card-row-price')[0];

    if (!currentRowCode.value) return;
    if (!currentRowPrice.value || isNaN(+currentRowPrice.value)) return;

    const newCard = {};
    newCard[currentRowCode.value] = { price: currentRowPrice.value };

    const newCards = { ...this.cards, ...newCard };
    await LESCH.DataBaseController.saveCards(newCards);
    this.updateAdminPage();
  }

  async removeCard(index) {
    const currentRow = document.querySelectorAll('#AdminPage .card-row')[index + 1];
    const currentRowCode = currentRow.getElementsByClassName('card-row-code')[0];

    if (!currentRowCode.value) return;

    const newCards = this.cards;
    delete newCards[currentRowCode.value];

    await LESCH.DataBaseController.saveCards(newCards);
    this.updateAdminPage();
  }

  copyLinkToCard(index) {
    const currentRow = document.querySelectorAll('#AdminPage .card-row')[index + 1];
    const currentRowCode = currentRow.getElementsByClassName('card-row-code')[0];
    if (!currentRowCode.value) return;

    navigator.clipboard.writeText(`https://anastasitattoo.github.io/?page=card&code=${currentRowCode.value}`);
  }

  async renderCards() {
    this.cards = await LESCH.DataBaseController.getCards();
    const codes = Object.keys(this.cards);

    for (let i = 0; i < codes.length; i++) {
      const code = codes[i];
      const { price } = this.cards[code];

      codes[i] = `
        <div class="card-row">
          <input name="card-code-${code}" class="card-row-code" value="${code}" type="number" />
          <input name="card-price-${code}" class="card-row-price" value="${price}" type="number" />
          ${await renderComponent(Button, {
        mix: { className: 'update-row' },
        text: 'Update',
        onClick: () => this.updateCard(i),
      })}
          ${await renderComponent(Button, {
        mix: { className: 'remove-row' },
        text: 'Remove',
        onClick: () => this.removeCard(i),
      })}
          ${await renderComponent(Button, {
        mix: { className: 'copy-row' },
        text: 'Copy Link',
        onClick: () => this.copyLinkToCard(i),
      })}
        </div>
      `;
    }

    return codes.join('\n');
  }

  async addNewCard() {
    const lastRow = document.querySelector('#AdminPage .card-row:last-child');
    const lastRowCode = lastRow.getElementsByClassName('card-row-code')[0];
    const lastRowPrice = lastRow.getElementsByClassName('card-row-price')[0];

    if (!lastRowCode.value || isNaN(+lastRowCode.value)) return;
    if (!lastRowPrice.value || isNaN(+lastRowPrice.value)) return;

    const newCard = {};
    newCard[lastRowCode.value] = { price: lastRowPrice.value };

    const newCards = { ...this.cards, ...newCard };
    await LESCH.DataBaseController.saveCards(newCards);
    this.updateAdminPage();
  }

  async renderNewCardFields() {
    return `
      <div class="card-row">
        <input name="card-code-new" class="card-row-code" value="" type="number" />
        <input name="card-price-new" class="card-row-price" value="" type="number" />
        ${await renderComponent(Button, {
      mix: { className: 'add-new-row' },
      text: 'Add',
      onClick: this.addNewCard.bind(this),
    })}
      </div>
    `;
  }

  async updatePage() {
    this.imageSavingState = IMAGE_LOADING_STATE.LOADING;
    console.log('XXX this.imageSavingState:', this.imageSavingState);

    const pageDialog = document.querySelector('#AdminPageDialog');
    const pageNameInput = document.querySelector('#AdminPageDialog .page-name');
    const pageDescriptionInput = document.querySelector('#AdminPageDialog .page-description');
    const pageId = pageDialog.getAttribute('data-page-id');

    const page = {
      id: pageId,
      name: pageNameInput.value,
      description: pageDescriptionInput.value,
      images: this.savedImages[pageId],
    };

    await LESCH.DataBaseController.savePage(page.id, page);
    this.imageSavingState = IMAGE_LOADING_STATE.IDLE;
    console.log('XXX this.imageSavingState:', this.imageSavingState);
    this.updateAdminPage();
    this.closePageDialog();
  }

  async getImageSnippets(images, pageId) {
    const snippets = await Promise.all(images.map(async (image) => `
        <div class="page-image-wrapper">
          <img class="page-image" src="${image.imageData}" alt="${image.name}" data-page-image="${image.name}" />
          ${await renderComponent(Button, {
      mix: { className: 'remove-row' },
      text: 'x',
      onClick: () => {
        this.savedImages[pageId] = this.savedImages[pageId].filter(({ name }) => name !== image.name);
        this.updateDialogImages(pageId);
      },
    })}
        </div>
      `));

    return snippets.join('\n');
  }

  async updateDialogImages(pageId) {
    const images = await Promise.all(this.savedImages[pageId].map(async (image) => {
      const { imageData } = image;
      if (imageData) return image;

      const { name } = image;
      const imageDataToSave = await fileToDataURL(image.imageFile);

      return {
        name: name,
        imageData: imageDataToSave,
      };
    }));

    console.log('XXX images', images);

    const pageImagesContainer = document.querySelector('#AdminPageDialog .page-images');
    pageImagesContainer.innerHTML = await this.getImageSnippets(images, pageId);
  }

  async openPageDialog(page = null) {
    const pageNameInput = document.querySelector('#AdminPageDialog .page-name');
    pageNameInput.value = page?.name ?? '';

    const pageDescriptionInput = document.querySelector('#AdminPageDialog .page-description');
    pageDescriptionInput.value = page?.description ?? '';

    const pageId = page?.id ?? this.pages.length + 1;
    const pageImages = page?.images ?? [];
    this.savedImages[pageId] = pageImages;
    this.updateDialogImages(pageId);

    const pageDialog = document.getElementById('AdminPageDialog');
    pageDialog.setAttribute('data-page-id', pageId);
    pageDialog.setAttribute('open', true);
  }

  closePageDialog() {
    const pageDialog = document.getElementById('AdminPageDialog');
    pageDialog.removeAttribute('open');
  }

  async renderPageDialog() {
    return `
      <dialog id="AdminPageDialog">
        <input name="page-name" class="page-name" type="text" />
        <input name="page-description" class="page-description" type="text" />
        <div class="page-images"></div>
        <input name="page-image-input" class="page-image-input" type="file" accept="image/*" />
        ${await renderComponent(Button, {
      mix: { className: 'save-page' },
      text: 'Save Page',
      onClick: () => this.updatePage(),
    })}
        ${await renderComponent(Button, {
      mix: { className: 'close-page-dialog' },
      text: 'Cancel',
      onClick: () => this.closePageDialog(),
    })}
      </dialog>
    `;
  }

  async initDialogInputListeners() {
    const pageDialog = document.querySelector("#AdminPageDialog");
    const pageImageInput = document.querySelector("#AdminPageDialog .page-image-input");
    pageImageInput.addEventListener("change", async (event) => {
      console.log('XXX pageImageInput.files[0]', pageImageInput.files[0]);

      const imageFile = pageImageInput.files[0];
      if (!imageFile) return;

      const pageId = pageDialog.getAttribute('data-page-id');
      const addedImages = this.savedImages[pageId] ?? [];
      const newImage = { imageFile, name: imageFile.name + `_${getRandomId()}` };

      this.savedImages[pageId] = [...addedImages, newImage];
      this.updateDialogImages(pageId);

      pageImageInput.value = '';
    });
  }

  async removePage(page) {
    await LESCH.DataBaseController.removePage(page);
    this.updateAdminPage();
  }

  async renderPages() {
    const savedPages = await LESCH.DataBaseController.getPages();
    this.pages = savedPages.sort(({ id }, { id: id2 }) => (+id) - (+id2));

    const pages = [];
    for (let i = 0; i < this.pages.length; i++) {
      pages.push(`
        <div class="page-row">
          <p>${this.pages[i].id}</p>
          <i class="page-name">${this.pages[i].name}</i>
          ${await renderComponent(Button, {
        mix: { className: 'update-row' },
        text: 'Update',
        onClick: () => this.openPageDialog(this.pages[i]),
      })}
          ${await renderComponent(Button, {
        mix: { className: 'remove-row' },
        text: 'Remove',
        onClick: () => this.removePage(this.pages[i]),
      })}
        </div>
      `);
    }
    return pages.join('\n');
  }

  async renderNewPageFields() {
    return `
      <div class="page-row">
        ${await renderComponent(Button, {
      mix: { className: 'add-new-row' },
      text: 'Add',
      onClick: () => this.openPageDialog(),
    })}
      </div>
    `;
  }

  async render() {
    this.saveAdminSession();

    return `
      <div id="AdminPage">
        <h1>Admin Panel</h1>
        <h2>Cards</h2>
        <div class="cards-table">
          <div class="card-row">
            <div class="card-row-code">Code</div>
            <div class="card-row-price">Price</div>
          </div>
          ${await this.renderCards()}
          ${await this.renderNewCardFields()}
        </div>
        <h2>Pages</h2>
        <div class="pages-table">
          <div class="page-row">
            <div class="page-row-number">Nr.</div>
            <div class="page-row-name">Name</div>
          </div>
          ${await this.renderPages()}
          ${await this.renderNewPageFields()}
        </div>
        <div class="admin-page-dialog-wrapper">
          ${await this.renderPageDialog()}
        </div>
      </div>
    `;
  }

  async afterRender() {
    this.initDialogInputListeners();
  }
};

export default Admin;
