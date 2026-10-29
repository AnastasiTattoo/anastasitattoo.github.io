import { initializeApp } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-app.js";
import { getFirestore, collection, doc, getDoc, getDocs, addDoc, setDoc, deleteDoc } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";
import { getStorage, ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-storage.js";
import fileToDataURL from '/src/utils/fileToDataURL.js';

export class DataBaseController {
  passwordStorageName = 'PASSWORD_STORAGE';
  cardsCollectionName = 'CARDS_STORAGE';
  pagesCollectionName = 'PAGES_STORAGE';
  imagesCollectionName = 'IMAGES_STORAGE';
  firebaseConfig = {
    apiKey: "AIzaSyAM3OzthV-FTkcoVg-OVEGvRQWQVKuSyPc",
    authDomain: "game-master-f0d4c.firebaseapp.com",
    projectId: "game-master-f0d4c",
    storageBucket: "game-master-f0d4c.appspot.com",
    messagingSenderId: "477885852409",
    appId: "1:477885852409:web:86ece427169b82d4c01028"
  };

  constructor() {
    this.app = initializeApp(this.firebaseConfig);
    this.firestore = getFirestore(this.app);
    this.storage = getStorage(this.app);
  }

  async getPassword() {
    const docRef = doc(this.firestore, this.passwordStorageName, this.passwordStorageName);
    const docData = await getDoc(docRef);

    if (!docData.exists()) return null;
    return docData._document.data.value.mapValue.fields.password.stringValue;
  }

  async getObjectFromStorage(collectionName, documentName) {
    const docRef = doc(this.firestore, collectionName, documentName);
    const docData = await getDoc(docRef);

    if (!docData.exists()) return null;

    const result = {};
    const { fields } = docData._document.data.value.mapValue;
    Object.keys(fields).forEach((key) => {
      const valueResult = {};
      const { fields: valueFields } = fields[key].mapValue ?? {};
      const { values: arrayValues } = fields[key].arrayValue ?? {};
      if (valueFields) {
        Object.keys(valueFields).map((valueKey) => {
          valueResult[valueKey] = valueFields[valueKey].stringValue;
        });
        result[key] = valueResult;
      } else if (arrayValues) {
        result[key] = arrayValues.map((value) => value.stringValue);
      } else {
        result[key] = fields[key].stringValue;
      }
    })

    return result;
  }

  async saveObjectToStorage(collectionName, documentName, data) {
    await setDoc(
      doc(collection(this.firestore, collectionName), documentName),
      data,
    );
  }

  saveImage = async (image) => {
    const { imageData } = image;
    if (!!imageData) return;

    const { name, imageFile } = image;
    const imageDataToSave = await fileToDataURL(imageFile);

    await addDoc(collection(this.firestore, this.imagesCollectionName), {
      name,
      imageData: imageDataToSave,
    });
  };

  getImage = async (imageName) => {
    const snapshot = await getDocs(collection(this.firestore, this.imagesCollectionName));
    const imageSnapshot = snapshot.docs.find((doc) => {
      const image = doc._document.data.value.mapValue.fields.name.stringValue;
      return image === imageName;
    });

    const imageFields = imageSnapshot ? imageSnapshot._document.data.value.mapValue.fields : {};
    return {
      imageData: imageFields.imageData?.stringValue,
      name: imageFields.name?.stringValue,
    };
  };

  removeImage = async (imageName) => {
    const snapshot = await getDocs(collection(this.firestore, this.imagesCollectionName));
    const imageSnapshot = snapshot.docs.find((doc) => {
      const image = doc._document.data.value.mapValue.fields.name.stringValue;
      return image === imageName;
    });

    deleteDoc(doc(this.firestore, this.imagesCollectionName, imageSnapshot.id));
  }

  getCards = async () => await this.getObjectFromStorage(this.cardsCollectionName, this.cardsCollectionName);
  getPage = async (pageId) => {
    const page = await this.getObjectFromStorage(this.pagesCollectionName, pageId);
    const { imageNames } = page;
    const images = imageNames && imageNames.length
      ? await Promise.all(imageNames.map((name) => this.getImage(name)))
      : [];

    return { ...page, images };
  };
  getPages = async () => {
    const snapshot = await getDocs(collection(this.firestore, this.pagesCollectionName));
    return Promise.all(snapshot.docs.map((doc) => this.getPage(doc.id)));
  };

  saveCards = async (data) => await this.saveObjectToStorage(this.cardsCollectionName, this.cardsCollectionName, data);
  savePage = async (pageId, data) => {
    await Promise.all(data.images.map((image) => this.saveImage(image)));

    const dataWithImageNames = {
      ...data,
      imageNames: data.images.map((image) => image.name),
    };
    delete dataWithImageNames.images;

    await this.saveObjectToStorage(this.pagesCollectionName, pageId, dataWithImageNames);
  };

  removePage = async (data) => {
    const snapshot = await getDocs(collection(this.firestore, this.pagesCollectionName));
    const pageSnapshot = snapshot.docs.find((doc) => {
      const page = doc._document.data.value.mapValue.fields.id.stringValue;
      return page === data.id;
    });

    await Promise.all(data.images.map((image) => this.removeImage(image.name)));

    deleteDoc(doc(this.firestore, this.pagesCollectionName, pageSnapshot.id));
  };
}

export default DataBaseController;
