export interface CardData {
  price: string;
}

export type Cards = Record<string, CardData>;

export interface PageImage {
  name: string;
  imageData: string;
}

/** A book page as stored in Firestore; image data is loaded separately by name. */
export interface Page {
  id: string;
  name: string;
  description: string;
  imageNames: string[];
}
