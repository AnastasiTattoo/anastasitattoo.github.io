export const fileToDataURL = (file: File): Promise<string> => new Promise((resolve, reject) => {
  const reader = new FileReader();

  reader.onload = () => resolve(reader.result as string);
  reader.onerror = () => reject(reader.error);

  reader.readAsDataURL(file);
});

export default fileToDataURL;
