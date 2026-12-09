export interface CardData {
  price: string;
  /** Local date as `YYYY-MM-DD`; cards created before expiry dates existed have none. */
  expiresAt?: string;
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
  /** Sketch descriptions by image name; sketches without a description have no entry. */
  imageDescriptions: Record<string, string>;
  /** Sketch sizes as typed in Admin (e.g. `~6 cm`), by image name; sketches without a size have no entry. */
  imageSizes: Record<string, string>;
  /** Sketches that have already been tattooed; all others are available. */
  unavailableImageNames: string[];
}
