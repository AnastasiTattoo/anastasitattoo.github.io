import Book from '/src/components/Book/Book.js';
import RouteComponent from '/src/routes/RouteComponent/RouteComponent.js';
import renderComponent from '/src/utils/renderComponent.js';

export class BookPage extends RouteComponent {
  async render() {
    return `
      <div id="BookPage">
        ${await renderComponent(Book, {
          text: 'anastasi.tattoo',
          mix: { className: 'author-link' },
          href: 'https://www.instagram.com/anastasi.tattoo',
        })}
      </div>
    `;
  }
};

export default BookPage;
